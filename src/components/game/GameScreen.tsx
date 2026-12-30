import { rankTeams } from '../../game/ranking'
import type { Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Building } from '../building/Building'
import { TurnPanel } from './TurnPanel'
import './GameScreen.css'

type GameScreenProps = {
  code: string
  room: Room
  /** The player holding this phone. Leave out for spectators. */
  uid?: string
}

/** The game for players and spectators: the race, and the current turn. */
export function GameScreen({ code, room, uid }: GameScreenProps) {
  const game = room.game!
  const { turn } = game
  const finished = game.status === 'finished'
  const winner = rankTeams(game.teams)[0]
  const team = finished ? winner : game.teams.find(({ id }) => id === turn.teamId)!

  return (
    <main className="game-screen" style={teamTheme(team.colour)}>
      <Building
        teams={game.teams}
        winningFloor={game.winningFloor}
        activeTeamId={team.id}
      />
      {finished ? (
        // Step 7 replaces this with the full ranking screen.
        <section className="game-screen__end">
          <h1>{team.name} finished on top</h1>
          <p>Floor {team.floor}</p>
        </section>
      ) : (
        // A new key for each question clears what was typed for the last one.
        <TurnPanel
          key={`${turn.teamId} ${turn.question?.text}`}
          code={code}
          room={room}
          game={game}
          uid={uid}
        />
      )}
    </main>
  )
}
