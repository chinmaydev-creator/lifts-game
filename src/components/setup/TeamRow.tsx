import { NAME_LENGTH } from '../../online/room'
import { teamTheme, type TeamColour } from '../../theme/teamColours'
import './TeamRow.css'

export type TeamDraft = { key: number; name: string; colour: TeamColour }

type TeamRowProps = {
  team: TeamDraft
  number: number
  /** Colours no team is using yet. */
  otherColours: TeamColour[]
  onChange: (team: TeamDraft) => void
  /** Leave out when this is the only team. */
  onRemove?: () => void
}

/** One team in the setup screen: its name, colour and a way to remove it. */
export function TeamRow({
  team,
  number,
  otherColours,
  onChange,
  onRemove,
}: TeamRowProps) {
  return (
    <li className="team-row" style={teamTheme(team.colour)}>
      <input
        aria-label={`Name of team ${number}`}
        placeholder="Team name"
        maxLength={NAME_LENGTH}
        value={team.name}
        /* A team you just added is ready to be named. */
        autoFocus={team.name === ''}
        onChange={(event) => onChange({ ...team, name: event.target.value })}
      />
      <select
        aria-label={`Colour of team ${number}`}
        value={team.colour}
        onChange={(event) =>
          onChange({ ...team, colour: event.target.value as TeamColour })
        }
      >
        {[team.colour, ...otherColours].map((colour) => (
          <option key={colour} value={colour}>
            {colour[0].toUpperCase() + colour.slice(1)}
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label={`Remove team ${number}`}
        disabled={!onRemove}
        onClick={onRemove}
      >
        Remove
      </button>
    </li>
  )
}
