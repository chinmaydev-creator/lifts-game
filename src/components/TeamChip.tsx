import { teamTheme, type TeamColour } from '../theme/teamColours'
import './TeamChip.css'

type TeamChipProps = {
  name: string
  colour: TeamColour
  /** Shows the floor number inside the coloured lift. */
  floor?: number
  /** True while it is this team's turn. */
  active?: boolean
}

export function TeamChip({ name, colour, floor, active = false }: TeamChipProps) {
  return (
    <span
      className={active ? 'team-chip team-chip--active' : 'team-chip'}
      style={teamTheme(colour)}
    >
      {floor === undefined ? (
        <span className="team-chip__swatch" aria-hidden="true" />
      ) : (
        <span className="team-chip__floor">
          <span className="visually-hidden">Floor </span>
          {floor}
        </span>
      )}
      <span className="team-chip__name">{name}</span>
    </span>
  )
}
