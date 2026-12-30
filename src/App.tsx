import { useState } from 'react'
import { Button } from './components/Button'
import { Building } from './components/building/Building'
import { JoinScreen } from './components/join/JoinScreen'
import { TeamPicker } from './components/join/TeamPicker'
import { WaitingScreen } from './components/join/WaitingScreen'
import { Lobby } from './components/lobby/Lobby'
import { OrganiserScreen } from './components/organiser/OrganiserScreen'
import { SetupScreen } from './components/setup/SetupScreen'
import { playersIn, type Room } from './online/room'
import { createRoom, joinTeam, removePlayer } from './online/rooms'
import { useGameUrl } from './online/useGameUrl'
import { startGame } from './online/useHostGame'
import { useOnlyTab } from './online/useOnlyTab'
import { useRoom } from './online/useRoom'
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
  // Watching comes first, so the organiser can open the scoreboard in a
  // second tab for a projector.
  if (watching) {
    return room.game ? <WatchGame room={room} /> : <Lobby code={code} room={room} />
  }
  if (uid === room.hostUid) {
    return room.game ? (
      <RunGame code={code} room={room} onNewGame={onOrganise} />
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
  if (room.game) return <WatchGame room={room} />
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

function RunGame(props: { code: string; room: Room; onNewGame: () => void }) {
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

/** The race. Steps 6 and 7 add the question and the ranking. */
function WatchGame({ room }: { room: Room }) {
  const game = room.game!
  return (
    <main>
      <Building
        teams={game.teams}
        winningFloor={game.winningFloor}
        activeTeamId={game.status === 'playing' ? game.turn.teamId : undefined}
      />
    </main>
  )
}
