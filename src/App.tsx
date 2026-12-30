import { useState } from 'react'
import { Button } from './components/Button'
import { Building } from './components/building/Building'
import type { Team } from './game/types'
import { teamTheme } from './theme/teamColours'
import './App.css'

const START: Team[] = [
  { id: 'x', name: 'Team X', colour: 'coral', floor: 35 },
  { id: 'y', name: 'Team Y', colour: 'yellow', floor: 25 },
  { id: 'a', name: 'Team A', colour: 'blue', floor: 20 },
  { id: 'b', name: 'Team B', colour: 'green', floor: 10 },
]
const EXTRA: Team[] = [
  { id: 'c', name: 'Team C', colour: 'violet', floor: 5 },
  { id: 'd', name: 'Team D', colour: 'teal', floor: 0 },
]
const WINNING_FLOOR = 50

/** Step 2 test page. The real game screen replaces this in later steps. */
export default function App() {
  const [teams, setTeams] = useState(START)
  const [turn, setTurn] = useState(2)
  const active = teams[turn % teams.length]

  const move = (floors: number) =>
    setTeams(
      teams.map((team) =>
        team.id === active.id
          ? {
              ...team,
              floor: Math.min(Math.max(team.floor + floors, 0), WINNING_FLOOR),
            }
          : team,
      ),
    )

  const reset = (next: Team[]) => {
    setTeams(next)
    setTurn(0)
  }

  return (
    <main className="test-page" style={teamTheme(active.colour)}>
      <Building
        teams={teams}
        winningFloor={WINNING_FLOOR}
        activeTeamId={active.id}
      />
      <section className="test-page__controls">
        <h1>Move the lifts</h1>
        <p>
          It is <strong>{active.name}</strong>’s turn. These test buttons go away
          once the game rules are in.
        </p>
        <Button variant="primary" onClick={() => move(10)}>
          Up 10 floors
        </Button>
        <Button onClick={() => move(5)}>Up 5 floors</Button>
        <Button onClick={() => move(-5)}>Down 5 floors</Button>
        <Button onClick={() => setTurn(turn + 1)}>Next team’s turn</Button>
        <Button variant="outline" onClick={() => reset([...START, ...EXTRA])}>
          Try six teams
        </Button>
        <Button variant="outline" onClick={() => reset(START)}>
          Reset
        </Button>
      </section>
    </main>
  )
}
