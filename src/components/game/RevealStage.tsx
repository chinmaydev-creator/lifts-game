import { RULES } from '../../game/rules'
import { Button } from '../Button'
import type { StageProps } from './TurnPanel'

export function RevealStage({ disabled, onSend }: StageProps) {
  const { withOptions, full } = RULES.points
  return (
    <>
      <div className="turn-panel__choices">
        <Button
          variant="primary"
          disabled={disabled}
          onClick={() => onSend('decideReveal', 'yes')}
        >
          Reveal options for {withOptions} points
        </Button>
        <Button disabled={disabled} onClick={() => onSend('decideReveal', 'no')}>
          Keep going for {full} points
        </Button>
      </div>
      <p className="turn-panel__hint">
        You get {RULES.seconds.extra} more seconds either way.
      </p>
    </>
  )
}
