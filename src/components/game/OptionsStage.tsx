import { Button } from '../Button'
import type { StageProps } from './TurnPanel'

export function OptionsStage({
  options,
  disabled,
  onSend,
}: StageProps & { options: string[] }) {
  return (
    <div className="turn-panel__choices turn-panel__choices--pairs">
      {options.map((option) => (
        <Button
          key={option}
          disabled={disabled}
          onClick={() => onSend('chooseOption', option)}
        >
          {option}
        </Button>
      ))}
    </div>
  )
}
