import { RULES } from './rules'
import {
  LEVELS,
  type Challenge,
  type Game,
  type Level,
  type Outcome,
  type Phase,
  type Question,
  type Team,
  type Turn,
} from './types'

/**
 * Everything that can happen in a game.
 * `now` is the current time and `random` is a number from 0 up to 1. They are
 * passed in, not read here, so the same actions always give the same game.
 */
export type GameAction =
  // Sent by the team whose turn it is
  | { type: 'chooseCategory'; teamId: string; category: string; now: number; random: number }
  | { type: 'takeChallenge'; teamId: string; now: number }
  | { type: 'submitAnswer'; teamId: string; answer: string; now: number }
  | { type: 'activateOptions'; teamId: string; now: number }
  | { type: 'chooseOption'; teamId: string; option: string; now: number }
  // Sent by the other teams
  | { type: 'guess'; teamId: string; option: string; now: number }
  // Sent by the organiser
  | { type: 'markAnswer'; correct: boolean; now: number }
  | { type: 'skipTurn'; now: number }
  | { type: 'nextTurn'; now: number }
  /** Stop waiting for the other teams. */
  | { type: 'closeGuesses'; now: number }
  | { type: 'showChallenge'; text: string; seconds: number }
  | { type: 'startChallenge'; now: number }
  | { type: 'stopChallenge'; now: number }
  | { type: 'cancelChallenge'; now: number }
  | { type: 'judgeChallenge'; done: boolean; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'endGame' }
  // Sent by the clock
  | { type: 'timeUp'; now: number; random: number }

type NewGame = {
  teams: Omit<Team, 'floor'>[]
  winningFloor: number
  questions: Question[]
  /** Leave out to use every category that has questions. */
  categories?: string[]
  now: number
}

export function createGame({
  teams,
  winningFloor,
  questions,
  categories = [...new Set(questions.map((question) => question.category))],
  now,
}: NewGame): Game {
  if (teams.length < 1 || teams.length > RULES.maxTeams) {
    throw new Error(`A game needs 1 to ${RULES.maxTeams} teams`)
  }
  if (!Number.isInteger(winningFloor) || winningFloor < 1) {
    throw new Error('The winning floor must be a whole number above 0')
  }
  if (categories.length === 0) {
    throw new Error('Choose at least one category')
  }
  for (const category of categories) {
    if (!questions.some((question) => question.category === category)) {
      throw new Error(`There are no questions for ${category}`)
    }
  }
  return {
    status: 'playing',
    winningFloor,
    categories,
    questions,
    usedQuestionIds: [],
    teams: teams.map((team) => ({ ...team, floor: 0 })),
    turn: startTurn(1, teams[0].id, now),
    pausedAt: null,
    challenge: null,
    challengesDone: [],
    challengesTaken: {},
  }
}

/** Applies one action. An action that isn't allowed now changes nothing. */
export function gameReducer(game: Game, action: GameAction): Game {
  if (game.status === 'finished') return game
  if (action.type === 'endGame') {
    return { ...game, status: 'finished', pausedAt: null }
  }
  if (game.pausedAt !== null) {
    return action.type === 'resume' ? resume(game, action.now) : game
  }

  const { turn } = game
  // Apart from guesses, players can only act on their own turn, in time.
  if (
    'teamId' in action &&
    action.type !== 'guess' &&
    (action.teamId !== turn.teamId || isTimeUp(turn, action.now))
  ) {
    return game
  }

  switch (action.type) {
    case 'chooseCategory':
      if (turn.phase !== 'category') return game
      if (!categoriesOnOffer(game).includes(action.category)) return game
      return askQuestion(game, action.category, action.now, action.random)

    case 'takeChallenge': {
      if (turn.phase !== 'category' || challengesLeft(game, turn.teamId) === 0) return game
      return {
        ...game,
        challengesTaken: countChallenge(game, 1),
        challenge: { text: '', seconds: 0, phase: 'choosing' },
        turn: enterPhase(turn, 'challenge', action.now),
      }
    }

    case 'submitAnswer': {
      const answer = action.answer.trim()
      if (turn.phase !== 'question' && turn.phase !== 'keepGoing') return game
      if (answer === '') return game
      return {
        ...game,
        turn: {
          ...enterPhase(turn, 'marking', action.now),
          answer,
          pointsAtStake: pointsNow(turn, action.now),
        },
      }
    }

    case 'activateOptions': {
      const unlocksAt = optionsUnlockAt(turn)
      if (unlocksAt === null || action.now < unlocksAt) return game
      return { ...game, turn: enterPhase(turn, 'options', action.now) }
    }

    case 'chooseOption': {
      if (turn.phase !== 'options' || !turn.question) return game
      if (!turn.question.options.includes(action.option)) return game
      const answered = { ...game, turn: { ...turn, answer: action.option } }
      return action.option === turn.question.answer
        ? finishQuestion(answered, 'correct', RULES.points.withOptions, action.now)
        : finishQuestion(answered, 'wrong', -RULES.points.penalty, action.now)
    }

    case 'guess': {
      if (!canGuess(turn) || action.teamId === turn.teamId) return game
      if (turn.phase === 'others' && isTimeUp(turn, action.now)) return game
      if (!game.teams.some(({ id }) => id === action.teamId)) return game
      if (action.teamId in turn.guesses) return game // one try each
      if (!turn.question?.options.includes(action.option)) return game
      const guesses = { ...turn.guesses, [action.teamId]: action.option }
      const next = { ...game, turn: { ...turn, guesses } }
      return turn.phase === 'others' && allGuessed(next) ? finishTurn(next, action.now) : next
    }

    case 'closeGuesses':
      return turn.phase === 'others' ? finishTurn(game, action.now) : game

    case 'markAnswer': {
      // Also allowed before anything is typed, for answers said out loud.
      const points = pointsNow(turn, action.now)
      if (points === 0) return game
      return action.correct
        ? finishQuestion(game, 'correct', points, action.now)
        : finishQuestion(game, 'wrong', -RULES.points.penalty, action.now)
    }

    case 'skipTurn':
      if (turn.phase === 'result') return game
      return finishTurn(
        { ...game, turn: { ...turn, outcome: 'skipped', pointsAtStake: 0, guesses: {} } },
        action.now,
      )

    case 'nextTurn': {
      if (turn.phase !== 'result') return game
      const current = game.teams.findIndex((team) => team.id === turn.teamId)
      const next = game.teams[(current + 1) % game.teams.length]
      return {
        ...game,
        challenge: null,
        turn: startTurn(turn.number + 1, next.id, action.now),
      }
    }

    case 'showChallenge':
    case 'startChallenge':
    case 'stopChallenge':
    case 'cancelChallenge':
    case 'judgeChallenge':
      return challengeReducer(game, action)

    case 'pause':
      return { ...game, pausedAt: action.now }

    case 'resume':
      return game

    case 'timeUp':
      if (!isTimeUp(turn, action.now)) return game
      return handleTimeUp(game, action.now, action.random)
  }
}

function handleTimeUp(game: Game, now: number, random: number): Game {
  switch (game.turn.phase) {
    case 'category':
      return askQuestion(game, pick(categoriesOnOffer(game), random), now, random)
    case 'question':
      return { ...game, turn: enterPhase(game.turn, 'keepGoing', now) }
    case 'keepGoing':
    case 'options':
      return finishQuestion(game, 'timeout', -RULES.points.penalty, now)
    case 'others':
      return finishTurn(game, now)
    case 'challenge':
      return challengeReducer(game, { type: 'stopChallenge', now })
    default:
      return game
  }
}

/** How long each phase lasts. Phases that are missing aren't timed. */
const PHASE_SECONDS: Partial<Record<Phase, number>> = {
  category: RULES.seconds.category,
  question: RULES.seconds.question,
  keepGoing: RULES.seconds.extra,
  options: RULES.seconds.extra,
  others: RULES.seconds.others,
}

function enterPhase(turn: Turn, phase: Phase, now: number): Turn {
  const seconds = PHASE_SECONDS[phase]
  return {
    ...turn,
    phase,
    phaseStartedAt: now,
    deadline: seconds === undefined ? null : now + seconds * 1000,
  }
}

function startTurn(number: number, teamId: string, now: number): Turn {
  const blank: Turn = {
    number,
    teamId,
    phase: 'category',
    phaseStartedAt: now,
    deadline: null,
    question: null,
    answer: null,
    pointsAtStake: 0,
    outcome: null,
    floorsMoved: 0,
    guesses: {},
    othersMoved: {},
  }
  return enterPhase(blank, 'category', now)
}

/**
 * The categories to pick from this turn. With many categories, each turn gets
 * a different few. It depends only on the turn, so every screen agrees.
 */
export function categoriesOnOffer({
  categories,
  turn,
}: {
  categories: string[]
  turn: Pick<Turn, 'number'>
}): string[] {
  const left = [...categories]
  if (left.length <= RULES.categoriesPerTurn) return left
  let seed = turn.number
  return Array.from({ length: RULES.categoriesPerTurn }, () => {
    seed = (seed * 48271 + 11) % 2147483647
    return left.splice(seed % left.length, 1)[0]
  })
}

/** Easy in the bottom third of the building, hard in the top third. */
export function levelFor(floor: number, winningFloor: number): Level {
  const third = Math.floor((floor / winningFloor) * LEVELS.length)
  return LEVELS[Math.min(third, LEVELS.length - 1)]
}

/** The questions closest to a level, so a category never runs dry. */
function nearestTo(level: Level, questions: Question[]): Question[] {
  const distance = (question: Question) =>
    Math.abs(LEVELS.indexOf(question.level ?? 'medium') - LEVELS.indexOf(level))
  const nearest = Math.min(...questions.map(distance))
  return questions.filter((question) => distance(question) === nearest)
}

/**
 * Picks a question to suit how high the team is. It is one the game hasn't used
 * yet, until they run out.
 */
function askQuestion(game: Game, category: string, now: number, random: number): Game {
  const all = game.questions.filter((question) => question.category === category)
  const unused = all.filter(({ id }) => !game.usedQuestionIds.includes(id))
  const { floor } = game.teams.find(({ id }) => id === game.turn.teamId)!
  const level = levelFor(floor, game.winningFloor)
  const question = pick(nearestTo(level, unused.length > 0 ? unused : all), random)
  return {
    ...game,
    usedQuestionIds: [...new Set([...game.usedQuestionIds, question.id])],
    turn: { ...enterPhase(game.turn, 'question', now), question },
  }
}

/** Whether the other teams can answer. Once the options are revealed, or the team is done. */
export function canGuess({ phase }: Pick<Turn, 'phase'>): boolean {
  return phase === 'options' || phase === 'others'
}

function allGuessed({ teams, turn }: Game): boolean {
  return teams.every(({ id }) => id === turn.teamId || id in turn.guesses)
}

/**
 * The team has answered or run out of time. The other teams get a few seconds
 * with the options before anyone sees the answer, unless they've had their chance.
 */
function finishQuestion(game: Game, outcome: Outcome, points: number, now: number): Game {
  const { turn } = game
  const next = { ...game, turn: { ...turn, outcome, pointsAtStake: points } }
  const hadFullTime = outcome === 'timeout' && turn.phase === 'options'
  if (hadFullTime || allGuessed(next)) {
    return finishTurn(next, now)
  }
  return { ...next, turn: enterPhase(next.turn, 'others', now) }
}

/** Moves every lift that earned it, and shows the result. */
function finishTurn(game: Game, now: number): Game {
  const { turn } = game
  const points: Record<string, number> = { [turn.teamId]: turn.pointsAtStake }
  for (const [teamId, option] of Object.entries(turn.guesses)) {
    if (option === turn.question?.answer) points[teamId] = RULES.points.others
  }
  const { [turn.teamId]: floorsMoved, ...othersMoved } = movesFor(game, points)
  return {
    ...moveLifts(game, points),
    turn: { ...enterPhase(turn, 'result', now), floorsMoved, othersMoved },
  }
}

/** How far each lift really moves, as it can't pass the top or the ground. */
function movesFor({ teams, winningFloor }: Game, points: Record<string, number>) {
  return Object.fromEntries(
    teams
      .filter(({ id }) => id in points)
      .map(({ id, floor }) => [
        id,
        Math.min(Math.max(floor + points[id], 0), winningFloor) - floor,
      ]),
  )
}

/** Moves lifts, and ends the game if one reaches the winning floor. */
function moveLifts(game: Game, points: Record<string, number>): Game {
  const moves = movesFor(game, points)
  const teams = game.teams.map((team) => ({
    ...team,
    floor: team.floor + (moves[team.id] ?? 0),
  }))
  const won = teams.some(({ floor }) => floor === game.winningFloor)
  return { ...game, teams, status: won ? 'finished' : 'playing' }
}

/** How many more challenges a team can take in this game. */
export function challengesLeft(
  { challengesTaken }: Pick<Game, 'challengesTaken'>,
  teamId: string,
): number {
  return RULES.challengesPerTeam - (challengesTaken[teamId] ?? 0)
}

function countChallenge({ challengesTaken, turn }: Game, change: number) {
  return { ...challengesTaken, [turn.teamId]: (challengesTaken[turn.teamId] ?? 0) + change }
}

type OrganiserChallengeAction = Extract<
  GameAction,
  {
    type:
      | 'showChallenge'
      | 'startChallenge'
      | 'stopChallenge'
      | 'cancelChallenge'
      | 'judgeChallenge'
  }
>

/** The organiser's part of a challenge. Each step only follows the last one. */
function challengeReducer(game: Game, action: OrganiserChallengeAction): Game {
  const { challenge, turn } = game
  if (!challenge || turn.phase !== 'challenge') return game
  const enter = (phase: Challenge['phase']): Challenge => ({ ...challenge, phase })

  switch (action.type) {
    case 'showChallenge': {
      const text = action.text.trim()
      if (challenge.phase !== 'choosing' || !text) return game
      return {
        ...game,
        challengesDone: [...game.challengesDone, text],
        challenge: { text, seconds: action.seconds, phase: 'ready' },
      }
    }
    case 'startChallenge':
      if (challenge.phase !== 'ready') return game
      return {
        ...game,
        challenge: enter('running'),
        turn: {
          ...turn,
          phaseStartedAt: action.now,
          deadline: action.now + challenge.seconds * 1000,
        },
      }
    case 'stopChallenge':
      if (challenge.phase !== 'running') return game
      return { ...game, challenge: enter('judging'), turn: { ...turn, deadline: null } }
    case 'cancelChallenge':
      // The team picks again, and this one doesn't count.
      return {
        ...game,
        challenge: null,
        challengesTaken: countChallenge(game, -1),
        turn: enterPhase(turn, 'category', action.now),
      }
    case 'judgeChallenge': {
      if (challenge.phase !== 'judging') return game
      const { done, now } = action
      return finishTurn(
        {
          ...game,
          challenge: enter('done'),
          turn: {
            ...turn,
            outcome: done ? 'correct' : 'wrong',
            pointsAtStake: done ? RULES.points.challenge : 0,
          },
        },
        now,
      )
    }
  }
}

/** Moves the clock forward by the length of the pause, so no time is lost. */
function resume(game: Game, now: number): Game {
  const pausedFor = now - game.pausedAt!
  const { turn } = game
  return {
    ...game,
    pausedAt: null,
    turn: {
      ...turn,
      phaseStartedAt: turn.phaseStartedAt + pausedFor,
      deadline: turn.deadline === null ? null : turn.deadline + pausedFor,
    },
  }
}

/** When the team may activate the options, or null if it can't this phase. */
export function optionsUnlockAt({
  phase,
  phaseStartedAt,
}: Pick<Turn, 'phase' | 'phaseStartedAt'>): number | null {
  if (phase === 'question') return phaseStartedAt + RULES.seconds.unlockOptions * 1000
  return phase === 'keepGoing' ? phaseStartedAt : null
}

/** What a correct answer is worth right now. 0 when no answer is expected. */
export function pointsNow(turn: Turn, now: number): number {
  const { full, bonus, withOptions } = RULES.points
  switch (turn.phase) {
    case 'question': {
      const quick = now - turn.phaseStartedAt <= RULES.seconds.bonus * 1000
      return quick ? full + bonus : full
    }
    case 'keepGoing':
      return full
    case 'options':
      return withOptions
    case 'marking':
      return turn.pointsAtStake
    default:
      return 0
  }
}

function isTimeUp(turn: Turn, now: number): boolean {
  return turn.deadline !== null && now >= turn.deadline
}

function pick<T>(items: T[], random: number): T {
  return items[Math.floor(random * items.length)]
}
