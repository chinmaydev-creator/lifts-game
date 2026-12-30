import { Button } from '../Button'
import type { StageProps } from './TurnPanel'

type CategoryStageProps = StageProps & { categories: string[] }

export function CategoryStage({ categories, disabled, onSend }: CategoryStageProps) {
  return (
    <>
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
      <p className="turn-panel__hint">
        No pick before time runs out? You get a random category.
      </p>
    </>
  )
}
