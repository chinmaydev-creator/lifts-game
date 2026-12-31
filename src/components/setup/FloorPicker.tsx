import './FloorPicker.css'

type FloorPickerProps = { floor: number; onChange: (floor: number) => void }

const STEP = 5
const HIGHEST = 1000

/** The winning floor: type it, or use the lift buttons. */
export function FloorPicker({ floor, onChange }: FloorPickerProps) {
  return (
    <section className="floor-picker">
      <label htmlFor="winning-floor">Winning floor</label>
      <div className="floor-picker__row">
        <button
          type="button"
          aria-label={`Down ${STEP} floors`}
          disabled={floor <= STEP}
          onClick={() => onChange(Math.max(floor - STEP, STEP))}
        >
          ↓
        </button>
        <input
          id="winning-floor"
          inputMode="numeric"
          value={floor}
          onChange={(event) => {
            const typed = Number(event.target.value.replace(/\D/g, ''))
            onChange(Math.min(typed, HIGHEST))
          }}
          onBlur={() => floor < 1 && onChange(STEP)}
        />
        <button
          type="button"
          aria-label={`Up ${STEP} floors`}
          disabled={floor >= HIGHEST}
          onClick={() => onChange(Math.min(floor + STEP, HIGHEST))}
        >
          ↑
        </button>
      </div>
      <p>The first lift to get here wins. Questions get harder on the way up.</p>
    </section>
  )
}
