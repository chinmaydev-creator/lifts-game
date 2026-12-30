import { Button } from './components/Button'
import { JoinScreen } from './components/join/JoinScreen'
import { TeamPicker } from './components/join/TeamPicker'
import { WaitingScreen } from './components/join/WaitingScreen'
import { Lobby } from './components/lobby/Lobby'
import type { Room } from './online/room'
import { createRoom, joinTeam, removePlayer } from './online/rooms'
import { useGameUrl } from './online/useGameUrl'
import { useRoom } from './online/useRoom'
import './App.css'

/** Every new game starts like this until step 5 adds the setup screen. */
const NEW_GAME: Pick<Room, 'teams' | 'winningFloor'> = {
  winningFloor: 50,
  teams: {
    t1: { name: 'Team X', colour: 'coral' },
    t2: { name: 'Team Y', colour: 'yellow' },
    t3: { name: 'Team A', colour: 'blue' },
    t4: { name: 'Team B', colour: 'green' },
  },
}

export default function App() {
  const { code, watching, goTo } = useGameUrl()
  const organise = async () => goTo(await createRoom(NEW_GAME))

  if (!code) return <JoinScreen onOrganise={organise} onEnter={goTo} />
  return (
    <RoomScreen
      key={code}
      code={code}
      watching={watching}
      goTo={goTo}
      onOrganise={organise}
    />
  )
}

type RoomScreenProps = {
  code: string
  watching: boolean
  goTo: (code: string, watching?: boolean) => void
  onOrganise: () => Promise<void>
}

/** Picks the screen for whoever is looking: organiser, player or spectator. */
function RoomScreen({ code, watching, goTo, onOrganise }: RoomScreenProps) {
  const state = useRoom(code)

  if (state.status === 'loading') {
    return <main className="app-message">Finding game {code}…</main>
  }
  if (state.status === 'missing') {
    return (
      <JoinScreen
        initialCode={code}
        error={`There is no game with the code ${code}.`}
        onOrganise={onOrganise}
        onEnter={goTo}
      />
    )
  }
  if (state.status === 'error') {
    return (
      <main className="app-message">
        <p>Could not connect to the game. Check your internet and try again.</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </main>
    )
  }

  const { room, uid } = state
  if (uid === room.hostUid) {
    return (
      <Lobby
        code={code}
        room={room}
        onRemove={(player) => removePlayer(code, room, player)}
      />
    )
  }
  if (watching) return <Lobby code={code} room={room} />
  if (room.players?.[uid]) {
    return (
      <WaitingScreen
        room={room}
        uid={uid}
        onLeave={() => removePlayer(code, room, uid)}
      />
    )
  }
  return (
    <TeamPicker
      room={room}
      onJoin={(teamId, name) => joinTeam(code, teamId, name)}
      onBack={() => goTo('')}
    />
  )
}
