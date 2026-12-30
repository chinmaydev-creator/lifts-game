import { rankTeams } from '../../game/ranking'
import type { Game } from '../../game/types'
import { playersIn, type Room } from '../../online/room'
import { TeamChip } from '../TeamChip'
import './TeamList.css'

/** Teams in turn order, or in ranking order once the game is over. */
export function TeamList({ game, room }: { game: Game; room: Room }) {
  const finished = game.status === 'finished'
  const ranked = rankTeams(game.teams)
  const teams = finished
    ? ranked
    : game.teams.map((team) => ranked.find(({ id }) => id === team.id)!)

  return (
    <ol className="team-list">
      {teams.map((team) => (
        <li key={team.id}>
          <div>
            <TeamChip
              name={finished ? `${team.rank}. ${team.name}` : team.name}
              colour={team.colour}
              active={!finished && team.id === game.turn.teamId}
            />
            <span className="team-list__floor">Floor {team.floor}</span>
          </div>
          <p>
            {playersIn(room, team.id)
              .map((player) => player.name)
              .join(' and ')}
          </p>
        </li>
      ))}
    </ol>
  )
}
