import './PointsLabel.css'

type PointsLabelProps = {
  points: number
  /** Extra points for a fast answer. Leave out when there is no bonus. */
  bonus?: { points: number; secondsLeft: number }
}

export function PointsLabel({ points, bonus }: PointsLabelProps) {
  const showBonus = bonus !== undefined && bonus.secondsLeft > 0

  return (
    <div className="points-label">
      <span className="points-label__points">
        <span className="points-label__number">{points}</span> points
      </span>
      {showBonus && (
        <span className="points-label__bonus">
          +{bonus.points} bonus, {bonus.secondsLeft}s left
        </span>
      )}
    </div>
  )
}
