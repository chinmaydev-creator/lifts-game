import type { CSSProperties } from 'react'
import type { Team } from '../../game/types'
import { floorMarks, floorProgress } from './floors'
import { LiftShaft } from './LiftShaft'
import './Building.css'

type BuildingProps = {
  teams: Team[]
  winningFloor: number
  /** Whose turn it is. Leave out before the game starts. */
  activeTeamId?: string
  /** Every lift rides up from the ground when the building appears. */
  rideFromGround?: boolean
}

/** The race: every team's lift, side by side, with a floor scale. */
export function Building({
  teams,
  winningFloor,
  activeTeamId,
  rideFromGround,
}: BuildingProps) {
  const marks = floorMarks(winningFloor)

  return (
    <section className="building">
      <h2 className="building__title">First to floor {winningFloor}</h2>
      <div className="building__body">
        <div className="building__scale" aria-hidden="true">
          {marks.map((floor) => (
            <span
              key={floor}
              className="building__mark"
              style={
                {
                  '--progress': floorProgress(floor, winningFloor),
                } as CSSProperties
              }
            >
              {floor}
            </span>
          ))}
        </div>
        <ul className="building__shafts">
          {teams.map((team) => (
            <LiftShaft
              key={team.id}
              team={team}
              winningFloor={winningFloor}
              marks={marks}
              active={team.id === activeTeamId}
              startFloor={rideFromGround ? 0 : undefined}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}
