import { NAME_LENGTH } from '../../online/room'
import { teamTheme, type TeamColour } from '../../theme/teamColours'
import { ColourPicker } from './ColourPicker'
import './TeamRow.css'

export type TeamDraft = { key: number; name: string; colour: TeamColour }

type TeamRowProps = {
  team: TeamDraft
  number: number
  onRename: (name: string) => void
  onRecolour: (colour: TeamColour) => void
  /** Leave out when this is the only team. */
  onRemove?: () => void
}

/** One team in the setup screen: its colour, name and a way to remove it. */
export function TeamRow({ team, number, onRename, onRecolour, onRemove }: TeamRowProps) {
  return (
    <li className="team-row" style={teamTheme(team.colour)}>
      <ColourPicker
        label={`Colour of team ${number}`}
        colour={team.colour}
        onChange={onRecolour}
      />
      <input
        aria-label={`Name of team ${number}`}
        placeholder="Team name"
        maxLength={NAME_LENGTH}
        value={team.name}
        /* A team you just added is ready to be named. */
        autoFocus={team.name === ''}
        onChange={(event) => onRename(event.target.value)}
      />
      {onRemove && (
        <button
          type="button"
          className="team-row__remove"
          aria-label={`Remove team ${number}`}
          title="Remove team"
          onClick={onRemove}
        >
          ×
        </button>
      )}
    </li>
  )
}
