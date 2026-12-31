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

  // During a challenge every team plays, so each phone shows its own colour.
  const myTeamId = uid ? room.players?.[uid]?.teamId : undefined
  const activeId = game.challenge ? myTeamId : turn.teamId
  const team = game.teams.find(({ id }) => id === activeId)

  return (
    <main className="game-screen" style={teamTheme(team?.colour ?? 'blue')}>
      <Building
        teams={game.teams}
        winningFloor={game.winningFloor}
        activeTeamId={activeId}
      />
      {/* A new key for each question clears what was typed for the last one. */}
      {game.challenge ? (
        <ChallengePanel game={game} challenge={game.challenge} />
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
