import type { Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Building } from '../building/Building'
import { RankingScreen } from '../ranking/RankingScreen'
import { ChallengePanel } from './ChallengePanel'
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
  if (game.status === 'finished') return <RankingScreen game={game} room={room} />

  const team = game.teams.find(({ id }) => id === turn.teamId)!

  return (
    <main className="game-screen" style={teamTheme(team.colour)}>
      <Building
        teams={game.teams}
        winningFloor={game.winningFloor}
        activeTeamId={team.id}
      />
      {/* A new key for each question clears what was typed for the last one. */}
      {game.challenge ? (
        <ChallengePanel
          room={room}
          game={game}
          challenge={game.challenge}
          mine={uid !== undefined && room.players?.[uid]?.teamId === team.id}
        />
      ) : (
        <TurnPanel
          key={`${turn.number} ${turn.question?.text}`}
          code={code}
          room={room}
          game={game}
          uid={uid}
        />
      )}
    </main>
  )
}
