import type { PublicGame } from '../../game/publicGame'
import { OptionsStage } from './OptionsStage'
import type { StageProps } from './TurnPanel'

type GuessStageProps = StageProps & { game: PublicGame; myTeamId: string }

/** For the other teams: one tap on the right option earns a few floors. */
export function GuessStage({ game, myTeamId, disabled, onSend }: GuessStageProps) {
  const { guessed, question } = game.turn
  if (!question?.options) return null
  if (guessed.includes(myTeamId)) {
    return <p role="status">Your team’s answer is in. Wait for the result.</p>
  }
  return (
    <div className="turn-panel__stage turn-panel__compact">
      <p>Your team can answer too. You get one try.</p>
      <OptionsStage
        options={question.options}
        disabled={disabled}
        onSend={(_type, option) => onSend('guess', option)}
      />
    </div>
  )
}
