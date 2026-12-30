import { describe, expect, it } from 'vitest'
import { categoriesOnOffer, createGame, gameReducer, type GameAction } from './gameReducer'
import { rankTeams } from './ranking'
import { SAMPLE_QUESTIONS } from './sampleQuestions'
import type { Game } from './types'

const TEAMS = [
  { id: 'x', name: 'Team X', colour: 'coral' },
  { id: 'y', name: 'Team Y', colour: 'yellow' },
] as const

/** Runs a game with its own clock, so tests can say "8 seconds later". */
class TestGame {
  now = 1_000_000
  game: Game

  constructor(winningFloor = 50, startFloor = 20) {
    this.game = createGame({
      teams: [...TEAMS],
      winningFloor,
      questions: SAMPLE_QUESTIONS,
      now: this.now,
    })
    this.game.teams.forEach((team) => (team.floor = startFloor))
  }

  do(action: GameAction) {
    this.game = gameReducer(this.game, action)
    return this
  }
  wait(seconds: number) {
    this.now += seconds * 1000
    return this
  }
  timeUp(random = 0) {
    return this.do({ type: 'timeUp', now: this.now, random })
  }
  category(category = 'Science', teamId = 'x', random = 0) {
    return this.do({ type: 'chooseCategory', teamId, category, now: this.now, random })
  }
  type(answer = 'Mars', teamId = 'x') {
    return this.do({ type: 'submitAnswer', teamId, answer, now: this.now })
  }
  mark(correct: boolean) {
    return this.do({ type: 'markAnswer', correct, now: this.now })
  }
  activate(teamId = 'x') {
    return this.do({ type: 'activateOptions', teamId, now: this.now })
  }
  option(option: string, teamId = 'x') {
    return this.do({ type: 'chooseOption', teamId, option, now: this.now })
  }
  next() {
    return this.do({ type: 'nextTurn', now: this.now })
  }
  toKeepGoing() {
    return this.category().wait(30).timeUp()
  }

  get phase() {
    return this.game.turn.phase
  }
  floor(teamId = 'x') {
    return this.game.teams.find((team) => team.id === teamId)!.floor
  }
}

describe('choosing a category', () => {
  it('asks a question from the chosen category', () => {
    const t = new TestGame().category('Math')
    expect(t.phase).toBe('question')
    expect(t.game.turn.question?.category).toBe('Math')
  })

  it('picks a random category after 15 seconds, not before', () => {
    const t = new TestGame().wait(14.9).timeUp(0.99)
    expect(t.phase).toBe('category')
    t.wait(0.1).timeUp(0.99)
    expect(t.phase).toBe('question')
    expect(t.game.turn.question?.category).toBe('Philosophy')
  })

  it('does not repeat a question until the category runs out', () => {
    const t = new TestGame(1000)
    const asked: string[] = []
    for (let i = 0; i < 6; i++) {
      t.category('Math', t.game.turn.teamId, 0.5)
      asked.push(t.game.turn.question!.id)
      t.do({ type: 'skipTurn', now: t.now }).next()
    }
    expect(new Set(asked.slice(0, 5)).size).toBe(5)
    expect(asked[5]).toMatch(/^math-/)
  })
})

describe('typed answers', () => {
  it('gives 15 floors within 10 seconds', () => {
    expect(new TestGame().category().wait(10).type().mark(true).floor()).toBe(35)
  })

  it('gives 10 floors after 10 seconds', () => {
    expect(new TestGame().category().wait(10.1).type().mark(true).floor()).toBe(30)
  })

  it('counts the bonus from when it was sent, not when it was marked', () => {
    expect(new TestGame().category().wait(9).type().wait(60).mark(true).floor()).toBe(35)
  })

  it('takes 5 floors when marked wrong', () => {
    const t = new TestGame().category().wait(5).type('Venus').mark(false)
    expect(t.floor()).toBe(15)
    expect(t.game.turn.outcome).toBe('wrong')
  })

  it('keeps only the first answer a team sends', () => {
    const t = new TestGame().category().type('Mars').type('Venus')
    expect(t.game.turn.answer).toBe('Mars')
  })

  it('ignores blank answers', () => {
    expect(new TestGame().category().type('   ').phase).toBe('question')
  })

  it('does not time out while the organiser is marking', () => {
    expect(new TestGame().category().type().wait(500).timeUp().phase).toBe('marking')
  })
})

describe('answers said out loud', () => {
  it('can be marked before anything is typed', () => {
    expect(new TestGame().category().wait(5).mark(true).floor()).toBe(35)
    expect(new TestGame().category().wait(20).mark(true).floor()).toBe(30)
    expect(new TestGame().category().mark(false).floor()).toBe(15)
    expect(new TestGame().toKeepGoing().mark(true).floor()).toBe(30)
    expect(new TestGame().category().wait(10).activate().mark(true).floor()).toBe(25)
  })

  it('cannot be marked when no answer is expected', () => {
    expect(new TestGame().mark(true).phase).toBe('category')
    expect(new TestGame().category().mark(true).mark(true).floor()).toBe(35)
  })
})

describe('activating the options', () => {
  it('unlocks them 10 seconds into the question', () => {
    expect(new TestGame().category().wait(9.9).activate().phase).toBe('question')
    expect(new TestGame().category().wait(10).activate().phase).toBe('options')
  })

  it('does not count time spent paused', () => {
    const t = new TestGame().category().wait(5)
    t.do({ type: 'pause', now: t.now }).wait(60).do({ type: 'resume', now: t.now })
    expect(t.wait(4).activate().phase).toBe('question')
    expect(t.wait(1).activate().phase).toBe('options')
  })

  it('only listens to the team whose turn it is', () => {
    expect(new TestGame().category().wait(15).activate('y').phase).toBe('question')
  })

  it('does nothing outside a question', () => {
    expect(new TestGame().wait(12).activate().phase).toBe('category')
    expect(new TestGame().category().wait(12).type().activate().phase).toBe('marking')
  })

  it('gives 30 seconds and 5 floors for the right option', () => {
    const t = new TestGame().category().wait(12).activate()
    expect(t.wait(29).option('Mars').floor()).toBe(25)
  })

  it('takes 5 floors for the wrong option', () => {
    expect(new TestGame().category().wait(12).activate().option('Venus').floor()).toBe(15)
  })

  it('gives 30 more seconds and full points to a team that keeps going', () => {
    const t = new TestGame().toKeepGoing()
    expect(t.phase).toBe('keepGoing')
    expect(t.wait(5).type().mark(true).floor()).toBe(30)
  })

  it('can still be done after the first 30 seconds', () => {
    expect(new TestGame().toKeepGoing().activate().phase).toBe('options')
    expect(new TestGame().toKeepGoing().wait(29).activate().phase).toBe('options')
  })

  it('takes 5 floors on running out of time, with or without options', () => {
    for (const t of [
      new TestGame().toKeepGoing(),
      new TestGame().category().wait(12).activate(),
    ]) {
      t.wait(30).timeUp()
      expect(t.game.turn.outcome).toBe('timeout')
      expect(t.floor()).toBe(15)
    }
  })
})

describe('many categories', () => {
  const categories = Array.from({ length: 24 }, (_, i) => `C${i}`)
  const offer = (number: number) => categoriesOnOffer({ categories, turn: { number } })

  it('offers four different ones each turn, and all of them over time', () => {
    const seen = new Set<string>()
    for (let turn = 1; turn <= 60; turn++) {
      expect(new Set(offer(turn)).size).toBe(4)
      expect(offer(turn)).toEqual(offer(turn))
      if (turn % 2) offer(turn).forEach((name) => seen.add(name)) // one team of two
    }
    expect(seen.size).toBe(24)
  })

  it('only accepts, and randomly picks, one that is on offer', () => {
    const questions = categories.map((category, i) => ({
      ...SAMPLE_QUESTIONS[0], id: `q${i}`, category,
    }))
    const game = createGame({ teams: [...TEAMS], winningFloor: 50, questions, now: 0 })
    const hidden = categories.find((name) => !offer(1).includes(name))!
    const choose = (category: string) =>
      gameReducer(game, { type: 'chooseCategory', teamId: 'x', category, now: 1, random: 0 })
    expect(choose(hidden)).toBe(game)
    expect(choose(offer(1)[2]).turn.question?.category).toBe(offer(1)[2])
    const late = gameReducer(game, { type: 'timeUp', now: 15_000, random: 0.99 })
    expect(offer(1)).toContain(late.turn.question?.category)
  })
})

describe('turns', () => {
  it('goes round every team in order', () => {
    const t = new TestGame().category().type().mark(true).next()
    expect(t.game.turn.teamId).toBe('y')
    expect(t.game.turn.number).toBe(2)
    t.category('Math', 'y').type('30', 'y').mark(true).next()
    expect(t.game.turn.teamId).toBe('x')
  })

  it('ignores a team acting out of turn', () => {
    const t = new TestGame().category('Math', 'y')
    expect(t.phase).toBe('category')
    t.category().type('Mars', 'y')
    expect(t.phase).toBe('question')
  })

  it('ignores an answer that arrives too late', () => {
    expect(new TestGame().category().wait(30).type().phase).toBe('question')
  })

  it('skips a turn without moving the lift', () => {
    const t = new TestGame().category().do({ type: 'skipTurn', now: 0 })
    expect(t.game.turn.outcome).toBe('skipped')
    expect(t.floor()).toBe(20)
  })
})

describe('pausing', () => {
  it('stops the clock and gives all the time back', () => {
    const t = new TestGame().category().wait(8)
    t.do({ type: 'pause', now: t.now }).wait(100).timeUp().type()
    expect(t.phase).toBe('question')
    t.do({ type: 'resume', now: t.now }).wait(2).type().mark(true)
    expect(t.floor()).toBe(35) // 8 + 2 seconds: still in time for the bonus
  })
})

describe('floors and winning', () => {
  it('never goes below floor 0', () => {
    const t = new TestGame(50, 3).category().type().mark(false)
    expect(t.floor()).toBe(0)
    expect(t.game.turn.floorsMoved).toBe(-3)
  })

  it('ends the game at the winning floor, never above it', () => {
    const t = new TestGame(50, 45).category().type().mark(true)
    expect(t.floor()).toBe(50)
    expect(t.game.status).toBe('finished')
    expect(t.next().game.turn.teamId).toBe('x')
  })

  it('lets the organiser end the game at any time, even when paused', () => {
    const t = new TestGame()
    t.do({ type: 'pause', now: t.now }).do({ type: 'endGame' })
    expect(t.game.status).toBe('finished')
  })

  it('ranks teams by floor, and ties share a place', () => {
    const floors = [10, 50, 30, 30]
    const teams = floors.map((floor, i) => ({ ...TEAMS[0], id: String(i), floor }))
    expect(rankTeams(teams).map((team) => [team.id, team.rank])).toEqual([
      ['1', 1],
      ['2', 2],
      ['3', 2],
      ['0', 4],
    ])
  })
})

describe('starting a game', () => {
  const start = (change: object) => () =>
    createGame({ teams: [...TEAMS], winningFloor: 50, questions: SAMPLE_QUESTIONS, now: 0, ...change })

  it.each([
    ['no teams', { teams: [] }],
    ['winning floor 0', { winningFloor: 0 }],
    ['no categories', { categories: [] }],
    ['a category without questions', { categories: ['Cricket'] }],
  ])('refuses %s', (_, change) => {
    expect(start(change)).toThrow()
  })
})

describe('sample questions', () => {
  it.each(SAMPLE_QUESTIONS)('$id has four different options and a valid answer', (q) => {
    expect(new Set(q.options).size).toBe(4)
    expect(q.options).toContain(q.answer)
  })

  it('has no repeated ids', () => {
    expect(new Set(SAMPLE_QUESTIONS.map((q) => q.id)).size).toBe(SAMPLE_QUESTIONS.length)
  })
})
