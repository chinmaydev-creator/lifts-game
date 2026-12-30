import { optionsUnlockAt } from '../../game/gameReducer'
import type { PublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import type { StageProps } from './TurnPanel'
import './ActivateOptions.css'

/**
 * Four covered options with a button to uncover them. The real options aren't
 * on the phone yet, so there is nothing to peek at.
 */
export function ActivateOptions({
  game,
  disabled,
  onSend,
}: StageProps & { game: PublicGame }) {
  const time = useGameTime(game)
  const wait = secondsUntil(optionsUnlockAt(game.turn) ?? 0, time)

  return (
    <div className="activate-options">
      {[1, 2, 3, 4].map((option) => (
        <span key={option} className="activate-options__cover" aria-hidden="true" />
      ))}
      <button
        type="button"
        disabled={disabled || wait > 0}
        onClick={() => onSend('activateOptions', 'yes')}
      >
        {wait > 0 ? (
          <>
            Options in <strong>{wait}s</strong>
          </>
        ) : (
          <>
            <strong>Activate</strong> options for {RULES.points.withOptions}&nbsp;points
          </>
        )}
      </button>
    </div>
  )
}
