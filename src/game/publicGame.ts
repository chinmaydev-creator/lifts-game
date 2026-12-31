import { canGuess } from './gameReducer'
import { isTrivia } from './questionBank'
import type { Game, Level, Turn } from './types'

/** The part of a game that everyone may see. Phones and spectators get this. */
export type PublicGame = Omit<
  Game,
  'questions' | 'usedQuestionIds' | 'challengesDone' | 'turn'
> & {
  /** Set when the game includes questions from Open Trivia Database. */
  triviaCredit?: true
  turn: Omit<Turn, 'question' | 'pointsAtStake' | 'guesses'> & {
    question: PublicQuestion | null
    /** Which of the other teams have answered, but not what. */
    guessed: string[]
  }
}

export type PublicQuestion = {
  category: string
  text: string
  level: Level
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
    challenge: game.challenge,
    challengesTaken: game.challengesTaken,
    ...(game.questions.some(isTrivia) && { triviaCredit: true }),
    turn: {
      number: turn.number,
      teamId: turn.teamId,
      phase,
      phaseStartedAt: turn.phaseStartedAt,
      deadline: turn.deadline,
      answer: turn.answer,
      // While others can still answer, don't give away whether it was right.
      outcome: phase === 'result' ? turn.outcome : null,
      floorsMoved: turn.floorsMoved,
      othersMoved: turn.othersMoved,
      guessed: Object.keys(turn.guesses),
      question: question && {
        category: question.category,
        text: question.text,
        level: question.level ?? 'medium',
        ...(canGuess(turn) && { options: question.options }),
        ...(phase === 'result' && { answer: question.answer }),
      },
    },
  }
}
