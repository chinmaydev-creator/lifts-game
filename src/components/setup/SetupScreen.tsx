import { useState } from 'react'
import { countByCategory, loadQuestions, saveQuestions } from '../../game/questionBank'
import { RULES } from '../../game/rules'
import type { Question } from '../../game/types'
import type { NewRoom } from '../../online/rooms'
import { TEAM_COLOURS, teamTheme, type TeamColour } from '../../theme/teamColours'
import { Button } from '../Button'
import { CategoryPicker } from './CategoryPicker'
import { FloorPicker } from './FloorPicker'
import { QuestionEditor } from './QuestionEditor'
import { TeamRow, type TeamDraft } from './TeamRow'
import './SetupScreen.css'

type SetupScreenProps = {
  onCreate: (room: NewRoom) => Promise<void>
  onBack: () => void
}

const START: TeamDraft[] = [
  { key: 1, name: 'Team X', colour: 'coral' },
  { key: 2, name: 'Team Y', colour: 'yellow' },
  { key: 3, name: 'Team A', colour: 'blue' },
  { key: 4, name: 'Team B', colour: 'green' },
]

/** The organiser chooses teams, the winning floor and the questions. */
export function SetupScreen({ onCreate, onBack }: SetupScreenProps) {
  const [teams, setTeams] = useState(START)
  const [winningFloor, setWinningFloor] = useState(50)
  const [questions, setQuestions] = useState(loadQuestions)
  const [leftOut, setLeftOut] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  const changeQuestions = (next: Question[]) => {
    setQuestions(next)
    saveQuestions(next)
  }

  if (editing) {
    return (
      <QuestionEditor
        questions={questions}
        onChange={changeQuestions}
        onDone={() => setEditing(false)}
      />
    )
  }

  const unusedColours = (Object.keys(TEAM_COLOURS) as TeamColour[]).filter(
    (colour) => !teams.some((team) => team.colour === colour),
  )
  const chosen = questions.filter(({ category }) => !leftOut.includes(category))

  const addTeam = () =>
    setTeams([
      ...teams,
      {
        key: Math.max(...teams.map((team) => team.key)) + 1,
        name: '',
        colour: unusedColours[0],
      },
    ])

  const create = async () => {
    const names = teams.map((team) => team.name.trim())
    if (names.includes('')) return setError('Give every team a name.')
    if (new Set(names.map((name) => name.toLowerCase())).size < names.length) {
      return setError('Two teams have the same name. Change one of them.')
    }
    if (chosen.length === 0) {
      return setError('Choose at least one category with questions.')
    }
    setCreating(true)
    setError('')
    try {
      await onCreate({
        winningFloor,
        questions: chosen,
        teams: Object.fromEntries(
          teams.map(({ colour }, i) => [`t${i + 1}`, { name: names[i], colour }]),
        ),
      })
    } catch {
      setError('Could not create the game. Check your internet and try again.')
      setCreating(false)
    }
  }

  return (
    <main className="setup-screen" style={teamTheme('blue')}>
      <h1>Set up the game</h1>

      <div className="setup-screen__floor">
        <FloorPicker floor={winningFloor} onChange={setWinningFloor} />
      </div>

      <div className="setup-screen__choices">
        <section>
          <h2>Teams</h2>
          <ul className="setup-screen__teams">
            {teams.map((team, i) => (
              <TeamRow
                key={team.key}
                team={team}
                number={i + 1}
                otherColours={unusedColours}
                onChange={(next) =>
                  setTeams(teams.map((old) => (old.key === team.key ? next : old)))
                }
                onRemove={
                  teams.length > 1
                    ? () => setTeams(teams.filter((old) => old.key !== team.key))
                    : undefined
                }
              />
            ))}
          </ul>
          {teams.length < RULES.maxTeams && (
            <Button onClick={addTeam}>Add team</Button>
          )}
          <p className="setup-screen__hint">
            Players join on their phones, up to {RULES.maxPlayersPerTeam} in a team.
          </p>
        </section>

        <section>
          <h2>Categories</h2>
          <CategoryPicker
            categories={countByCategory(questions)}
            leftOut={leftOut}
            onChange={setLeftOut}
          />
          <Button onClick={() => setEditing(true)}>Edit questions</Button>
        </section>
      </div>

      <div className="setup-screen__actions">
        <p role="alert">{error}</p>
        <Button variant="primary" onClick={create} disabled={creating}>
          {creating ? 'Creating your game…' : 'Create game'}
        </Button>
        <Button onClick={onBack}>Back</Button>
      </div>
    </main>
  )
}
