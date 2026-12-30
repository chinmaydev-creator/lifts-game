import type { Game } from '../../game/types'
import { playersIn, type Room } from '../../online/room'
import { TeamChip } from '../TeamChip'
import './TeamList.css'

type TeamListProps = {
  game: Game
  room: Room
  onRemove: (uid: string) => void
}

/** Teams in turn order, with their players and who has dropped off. */
export function TeamList({ game, room, onRemove }: TeamListProps) {
  return (
    <ol className="team-list">
      {game.teams.map((team) => (
        <li key={team.id}>
          <div>
            <TeamChip
              name={team.name}
              colour={team.colour}
              active={team.id === game.turn.teamId}
            />
            <span className="team-list__floor">Floor {team.floor}</span>
          </div>
          {playersIn(room, team.id).map((player) => (
            <p key={player.uid}>
              {player.name}
              {!player.online && (
                <>
                  {' (offline) '}
                  <button
                    type="button"
                    aria-label={`Remove ${player.name}`}
                    onClick={() => onRemove(player.uid)}
                  >
                    Remove
                  </button>
                </>
              )}
            </p>
          ))}
        </li>
      ))}
    </ol>
  )
}
