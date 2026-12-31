import { Button } from '../Button'
import { RULES } from '../../game/rules'
import type { StageProps } from './TurnPanel'

type CategoryStageProps = StageProps & {
  categories: string[]
  challengesLeft: number
}

export function CategoryStage({
  categories,
  challengesLeft,
  disabled,
  onSend,
}: CategoryStageProps) {
  return (
    <div className="turn-panel__stage turn-panel__compact">
      <div className="turn-panel__choices turn-panel__choices--pairs">
        {categories.map((category) => (
          <Button
            key={category}
            disabled={disabled}
            onClick={() => onSend('chooseCategory', category)}
          >
            {category}
          </Button>
        ))}
      </div>
      {challengesLeft > 0 && (
        <Button
          variant="primary"
          disabled={disabled}
          onClick={() => onSend('takeChallenge', 'yes')}
        >
          Challenge for {RULES.points.challenge} points, {challengesLeft} left
        </Button>
      )}
      <p className="turn-panel__hint">
        No pick? You get a random category.
      </p>
    </div>
  )
}
