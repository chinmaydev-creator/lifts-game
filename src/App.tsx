import { useState } from 'react'
import { Button } from './components/Button'
import { PointsLabel } from './components/PointsLabel'
import { TeamChip } from './components/TeamChip'
import { TEAM_COLOURS, teamTheme, type TeamColour } from './theme/teamColours'
import './App.css'

const colours = Object.keys(TEAM_COLOURS) as TeamColour[]

/** Step 1 preview page. The real screens replace this in later steps. */
export default function App() {
  const [active, setActive] = useState<TeamColour>('blue')

  return (
    <main className="preview" style={teamTheme(active)}>
      <h1>Lifts building blocks</h1>

      <section>
        <h2>Active team colour</h2>
        <p>Pick a colour. Everything below follows it.</p>
        <div className="preview__row">
          {colours.map((colour) => (
            <Button
              key={colour}
              aria-pressed={colour === active}
              variant={colour === active ? 'primary' : 'secondary'}
              onClick={() => setActive(colour)}
            >
              {colour}
            </Button>
          ))}
        </div>
      </section>

      <section>
        <h2>Button</h2>
        <div className="preview__row">
          <Button variant="primary">Reveal options for 5 points</Button>
          <Button>Keep going for 10 points</Button>
          <Button variant="outline">End game</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
      </section>

      <section>
        <h2>TeamChip</h2>
        <div className="preview__row">
          {colours.map((colour, i) => (
            <TeamChip
              key={colour}
              name={`Team ${i + 1}`}
              colour={colour}
              floor={35 - i * 5}
              active={colour === active}
            />
          ))}
        </div>
        <div className="preview__row">
          <TeamChip name="Without a floor" colour={active} />
        </div>
      </section>

      <section>
        <h2>PointsLabel</h2>
        <PointsLabel points={10} bonus={{ points: 5, secondsLeft: 4 }} />
        <PointsLabel points={5} />
      </section>
    </main>
  )
}
