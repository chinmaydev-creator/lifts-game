import { useEffect, useState, type ComponentProps } from 'react'
import { Button } from './components/Button'
import { ConnectionStatus } from './components/ConnectionStatus'
import { GameScreen } from './components/game/GameScreen'
import { JoinScreen } from './components/join/JoinScreen'
import { TeamPicker } from './components/join/TeamPicker'
import { WaitingScreen } from './components/join/WaitingScreen'
import { Lobby } from './components/lobby/Lobby'
import { OrganiserScreen } from './components/organiser/OrganiserScreen'
import { SetupScreen } from './components/setup/SetupScreen'
import { playersIn, type Room } from './online/room'
import { createRoom, joinTeam, removePlayer, showOnline } from './online/rooms'
import { useGameUrl } from './online/useGameUrl'
import { startGame } from './online/useHostGame'
import { useOnlyTab } from './online/useOnlyTab'
import { useRoom, type RoomState } from './online/useRoom'
import './App.css'

export default function App() {
  const { code, watching, goTo } = useGameUrl()
  const [settingUp, setSettingUp] = useState(false)

  const setUp = () => {
    goTo('')
    setSettingUp(true)
  }

  if (code) {
    return (
      <RoomScreen
        key={code}
        code={code}
        watching={watching}
        goTo={goTo}
        onOrganise={setUp}
      />
    )
  }
  if (settingUp) {
    return (
      <SetupScreen
        onBack={() => setSettingUp(false)}
        onCreate={async (room) => {
          goTo(await createRoom(room))
          setSettingUp(false)
        }}
      />
    )
  }
  return <JoinScreen onOrganise={setUp} onEnter={goTo} />
}

type RoomScreenProps = {
  code: string
  watching: boolean
  goTo: (code: string, watching?: boolean) => void
  onOrganise: () => void
}

/** Follows one game, and shows others that we're connected. */
function RoomScreen(props: RoomScreenProps) {
  const { code, watching } = props
  const state = useRoom(code)

  const inGame =
    state.status === 'ready' &&
    (state.uid === state.room.hostUid || state.uid in (state.room.players ?? {}))
  const onlineAs = inGame && !watching ? state.uid : undefined
  useEffect(() => {
    if (onlineAs) return showOnline(code, onlineAs)
  }, [code, onlineAs])

  return (
    <>
      <ConnectionStatus />
      <RoomContent {...props} state={state} />
    </>
  )
}

/** Picks the screen for whoever is looking: organiser, player or spectator. */
function RoomContent({
  code,
  watching,
  goTo,
  onOrganise,
  state,
}: RoomScreenProps & { state: RoomState }) {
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
  // Watching comes first, so the organiser can open the scoreboard in a
  // second tab for a projector.
  if (watching) {
    return room.game ? <GameScreen code={code} room={room} /> : <Lobby code={code} room={room} />
  }
  if (uid === room.hostUid) {
    return room.game ? (
      <RunGame
        code={code}
        room={room}
        onNewGame={onOrganise}
        onRemove={(player) => removePlayer(code, room, player)}
      />
    ) : (
      <Lobby
        code={code}
        room={room}
        onRemove={(player) => removePlayer(code, room, player)}
        onStart={() => startGame(code, room.winningFloor, teamsToPlay(room))}
      />
    )
  }
  if (!room.players?.[uid]) {
    return (
      <TeamPicker
        room={room}
        onJoin={(teamId, name) => joinTeam(code, teamId, name)}
        onBack={() => goTo('')}
      />
    )
  }
  if (room.game) return <GameScreen code={code} room={room} uid={uid} />
  return (
    <WaitingScreen
      room={room}
      uid={uid}
      onLeave={() => removePlayer(code, room, uid)}
    />
  )
}

/** The teams that have players. The others are left out of the game. */
function teamsToPlay(room: Room) {
  return Object.entries(room.teams)
    .filter(([id]) => playersIn(room, id).length > 0)
    .map(([id, team]) => ({ id, ...team }))
}

function RunGame(props: ComponentProps<typeof OrganiserScreen>) {
  if (!useOnlyTab(props.code)) {
    return (
      <main className="app-message">
        This game is running in another tab. Use that one, or close it to
        continue here.
      </main>
    )
  }
  return <OrganiserScreen {...props} />
}
