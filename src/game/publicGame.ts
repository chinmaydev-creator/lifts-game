import { isTrivia } from './questionBank'
import type { Game, Turn } from './types'

/** The part of a game that everyone may see. Phones and spectators get this. */
export type PublicGame = Omit<Game, 'questions' | 'usedQuestionIds' | 'turn'> & {
  /** Set when the game includes questions from Open Trivia Database. */
  triviaCredit?: true
  turn: Omit<Turn, 'question' | 'pointsAtStake'> & {
    question: PublicQuestion | null
  }
}

export type PublicQuestion = {
  category: string
  text: string
  /** Missing until the team activates them. */
  options?: string[]
  /** Missing until the turn is over. */
  answer?: string
}

/** Leaves out the options and the answer until it is time to show them. */
export function toPublicGame(game: Game): PublicGame {
  const { turn } = game
  const { question, phase } = turn
  return {
    status: game.status,
    winningFloor: game.winningFloor,
    categories: game.categories,
    teams: game.teams,
    pausedAt: game.pausedAt,
    ...(game.questions.some(isTrivia) && { triviaCredit: true }),
    turn: {
      number: turn.number,
      teamId: turn.teamId,
      phase,
      phaseStartedAt: turn.phaseStartedAt,
      deadline: turn.deadline,
      answer: turn.answer,
      outcome: turn.outcome,
      floorsMoved: turn.floorsMoved,
      question: question && {
        category: question.category,
        text: question.text,
        ...(phase === 'options' && { options: question.options }),
        ...(phase === 'result' && { answer: question.answer }),
      },
    },
  }
}
