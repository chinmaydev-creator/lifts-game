import type { CSSProperties } from 'react'
import type { Team } from '../../game/types'
import { teamTheme } from '../../theme/teamColours'
import { floorProgress } from './floors'
import { Lift } from './Lift'
import { useLiftRide } from './useLiftRide'
import './LiftShaft.css'

type LiftShaftProps = {
  team: Team
  winningFloor: number
  marks: number[]
  active: boolean
  /** Where the lift is when it first appears. Its own floor if left out. */
  startFloor?: number
}

/** One team's column: floor lines, the cable, the lift and the team name. */
export function LiftShaft({
  team,
  winningFloor,
  marks,
  active,
  startFloor = team.floor,
}: LiftShaftProps) {
  const { car, shownFloor, riding } = useLiftRide(team.floor, winningFloor, startFloor)
  const progress = (floor: number) =>
    ({ '--progress': floorProgress(floor, winningFloor) }) as CSSProperties

  return (
    <li
      className={active ? 'lift-shaft lift-shaft--active' : 'lift-shaft'}
      style={teamTheme(team.colour)}
    >
      <div className="lift-shaft__column" aria-hidden="true">
        {marks.map((floor) => (
          <span key={floor} className="lift-shaft__line" style={progress(floor)} />
        ))}
        <div className="lift-shaft__car" ref={car}>
          <Lift floor={shownFloor} doorsOpen={active && !riding} />
        </div>
      </div>
      <span className="lift-shaft__name">{team.name}</span>
      <span className="visually-hidden">
        , floor {team.floor} of {winningFloor}
        {active && ', playing now'}
      </span>
    </li>
  )
}
