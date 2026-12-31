import type { TeamColour } from '../theme/teamColours'

export type Team = {
  id: string
  name: string
  colour: TeamColour
  floor: number
}

export const LEVELS = ['easy', 'medium', 'hard'] as const
export type Level = (typeof LEVELS)[number]

export type Question = {
  id: string
  category: string
  text: string
  options: string[]
  /** Must match one of the options exactly. */
  answer: string
  /** Counts as medium when missing. */
  level?: Level
}

/** Where a turn has got to. */
export type Phase =
  | 'category' // choosing a category, or a challenge
  | 'challenge' // doing a challenge in place of a question
  | 'question' // answering without options
  | 'keepGoing' // still without options: more time, full points
  | 'options' // choosing one of the options
  | 'marking' // the organiser is checking a typed answer
  | 'others' // the team is done, the other teams have a few seconds left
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
  /** The option each of the other teams tapped, by team id. */
  guesses: Record<string, string>
  /** How far the lifts of the other teams moved, by team id. */
  othersMoved: Record<string, number>
}

/** A task the team chose in place of a question. The turn has its timer. */
export type Challenge = {
  /** Empty until the organiser picks one. */
  text: string
  seconds: number
  phase:
    | 'choosing' // the organiser is picking one
    | 'ready' // everyone can read it, the timer hasn't started
    | 'running'
    | 'judging' // the organiser is deciding if they did it
    | 'done'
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
  /** Set from when a team takes a challenge until the next turn. */
  challenge: Challenge | null
  /** So the same challenge isn't suggested twice. */
  challengesDone: string[]
  /** How many challenges each team has taken, by team id. */
  challengesTaken: Record<string, number>
}
