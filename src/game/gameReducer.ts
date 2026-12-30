import { RULES } from './rules'
import type { Game, Outcome, Phase, Question, Team, Turn } from './types'

/**
 * Everything that can happen in a game.
 * `now` is the current time and `random` is a number from 0 up to 1. They are
 * passed in, not read here, so the same actions always give the same game.
 */
export type GameAction =
  // Sent by the team whose turn it is
  | { type: 'chooseCategory'; teamId: string; category: string; now: number; random: number }
  | { type: 'submitAnswer'; teamId: string; answer: string; now: number }
  | { type: 'activateOptions'; teamId: string; now: number }
  | { type: 'chooseOption'; teamId: string; option: string; now: number }
  // Sent by the organiser
  | { type: 'markAnswer'; correct: boolean; now: number }
  | { type: 'skipTurn'; now: number }
  | { type: 'nextTurn'; now: number }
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
  // Players can only act on their own turn, before the time runs out.
  if (
    'teamId' in action &&
    (action.teamId !== turn.teamId || isTimeUp(turn, action.now))
  ) {
    return game
  }

  switch (action.type) {
    case 'chooseCategory':
      if (turn.phase !== 'category') return game
      if (!categoriesOnOffer(game).includes(action.category)) return game
      return askQuestion(game, action.category, action.now, action.random)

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
        ? finishTurn(answered, 'correct', RULES.points.withOptions, action.now)
        : finishTurn(answered, 'wrong', -RULES.points.penalty, action.now)
    }

    case 'markAnswer': {
      // Also allowed before anything is typed, for answers said out loud.
      const points = pointsNow(turn, action.now)
      if (points === 0) return game
      return action.correct
        ? finishTurn(game, 'correct', points, action.now)
        : finishTurn(game, 'wrong', -RULES.points.penalty, action.now)
    }

    case 'skipTurn':
      if (turn.phase === 'result') return game
      return finishTurn(game, 'skipped', 0, action.now)

    case 'nextTurn': {
      if (turn.phase !== 'result') return game
      const current = game.teams.findIndex((team) => team.id === turn.teamId)
      const next = game.teams[(current + 1) % game.teams.length]
      return { ...game, turn: startTurn(turn.number + 1, next.id, action.now) }
    }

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
      return finishTurn(game, 'timeout', -RULES.points.penalty, now)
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

/** Picks a question the game hasn't used yet, or any once they run out. */
function askQuestion(game: Game, category: string, now: number, random: number): Game {
  const all = game.questions.filter((question) => question.category === category)
  const unused = all.filter(({ id }) => !game.usedQuestionIds.includes(id))
  const question = pick(unused.length > 0 ? unused : all, random)
  return {
    ...game,
    usedQuestionIds: [...new Set([...game.usedQuestionIds, question.id])],
    turn: { ...enterPhase(game.turn, 'question', now), question },
  }
}

/** Moves the lift, and ends the game if it reaches the winning floor. */
function finishTurn(game: Game, outcome: Outcome, points: number, now: number): Game {
  const before = game.teams.find((team) => team.id === game.turn.teamId)!.floor
  const after = Math.min(Math.max(before + points, 0), game.winningFloor)
  return {
    ...game,
    status: after === game.winningFloor ? 'finished' : 'playing',
    teams: game.teams.map((team) =>
      team.id === game.turn.teamId ? { ...team, floor: after } : team,
    ),
    turn: {
      ...enterPhase(game.turn, 'result', now),
      outcome,
      floorsMoved: after - before,
    },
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
