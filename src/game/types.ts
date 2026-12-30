import type { TeamColour } from '../theme/teamColours'

export type Team = {
  id: string
  name: string
  colour: TeamColour
  floor: number
}

export type Question = {
  id: string
  category: string
  text: string
  options: string[]
  /** Must match one of the options exactly. */
  answer: string
}

/** Where a turn has got to. */
export type Phase =
  | 'category' // choosing a category
  | 'question' // answering without options
  | 'reveal' // deciding whether to see the options
  | 'keepGoing' // said no to options: more time, full points
  | 'options' // choosing one of the options
  | 'marking' // the organiser is checking a typed answer
  | 'result' // the turn is over

export type Outcome = 'correct' | 'wrong' | 'timeout' | 'skipped'

export type Turn = {
  /** 1 for the first turn of the game, then 2, 3… */
  number: number
  teamId: string
  phase: Phase
  /** Times are in milliseconds, like Date.now(). */
  phaseStartedAt: number
  /** When the phase runs out. null when nothing is being timed. */
  deadline: number | null
  question: Question | null
  /** What the team typed or tapped. */
  answer: string | null
  /** Floors this turn is worth if a typed answer is marked correct. */
  pointsAtStake: number
  outcome: Outcome | null
  /** How far the lift really moved. */
  floorsMoved: number
}

export type Game = {
  status: 'playing' | 'finished'
  winningFloor: number
  categories: string[]
  questions: Question[]
  usedQuestionIds: string[]
  /** In turn order. */
  teams: Team[]
  turn: Turn
  pausedAt: number | null
}
