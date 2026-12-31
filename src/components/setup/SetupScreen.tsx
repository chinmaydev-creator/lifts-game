import { useRef, useState } from 'react'
import {
  countByCategory,
  generalCategories,
  loadQuestions,
  pickForGame,
  saveQuestions,
} from '../../game/questionBank'
import { RULES } from '../../game/rules'
import type { Question } from '../../game/types'
import type { NewRoom } from '../../online/rooms'
import { TEAM_COLOURS, teamTheme, type TeamColour } from '../../theme/teamColours'
import { Button } from '../Button'
import { CategoryPicker } from './CategoryPicker'
import { FloorPicker } from './FloorPicker'
import { QuestionEditor } from './QuestionEditor'
import { TeamRow, type TeamDraft } from './TeamRow'
import { useTriviaQueue } from './useTriviaQueue'
import './SetupScreen.css'

type SetupScreenProps = {
  onCreate: (room: NewRoom) => Promise<void>
  onBack: () => void
}

const START: TeamDraft[] = [{ key: 1, name: 'Team A', colour: 'coral' }]

/** The organiser chooses teams, the winning floor and the questions. */
export function SetupScreen({ onCreate, onBack }: SetupScreenProps) {
  const [teams, setTeams] = useState(START)
  const [winningFloor, setWinningFloor] = useState(50)
  const [questions, setQuestions] = useState(loadQuestions)
  const [leftOut, setLeftOut] = useState(() => generalCategories(questions))
  const [editing, setEditing] = useState<'write' | 'import' | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  // Downloads finish later, so they need the list as it is by then.
  const latest = useRef(questions)
  const changeQuestions = (next: Question[]) => {
    latest.current = next
    setQuestions(next)
    saveQuestions(next)
  }

  const trivia = useTriviaQueue(
    () => latest.current,
    (more) => changeQuestions([...latest.current, ...more]),
  )
  const adding = trivia.waiting.length > 0

  if (editing) {
    return (
      <QuestionEditor
        questions={questions}
        importing={editing === 'import'}
        onChange={changeQuestions}
        onDone={() => setEditing(null)}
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

  const change = (key: number, part: Partial<TeamDraft>) =>
    setTeams(teams.map((team) => (team.key === key ? { ...team, ...part } : team)))

  /** Taking another team's colour gives that team this one's. */
  const recolour = ({ key, colour: old }: TeamDraft, colour: TeamColour) =>
    setTeams(
      teams.map((team) => {
        if (team.key === key) return { ...team, colour }
        return team.colour === colour ? { ...team, colour: old } : team
      }),
    )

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
        questions: pickForGame(chosen),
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
                onRename={(name) => change(team.key, { name })}
                onRecolour={(colour) => recolour(team, colour)}
                onRemove={
                  teams.length > 1
                    ? () => setTeams(teams.filter((old) => old.key !== team.key))
                    : undefined
                }
              />
            ))}
          </ul>
          {teams.length < RULES.maxTeams && (
            <button type="button" className="setup-screen__add" onClick={addTeam}>
              Add team
            </button>
          )}
          <p className="setup-screen__hint">
            Players join on their phones, up to {RULES.maxPlayersPerTeam} in a team.
          </p>
        </section>

        <section>
          <h2>Your own questions</h2>
          <div className="setup-screen__own">
            <button type="button" onClick={() => setEditing('write')}>
              <strong>Write questions</strong>
              Add, change or delete them one at a time
            </button>
            <button type="button" onClick={() => setEditing('import')}>
              <strong>Import a list</strong>
              From Google Sheets, Excel or a CSV file
            </button>
          </div>
        </section>

        <section>
          <h2>Categories</h2>
          <CategoryPicker
            categories={countByCategory(questions)}
            leftOut={leftOut}
            onChange={setLeftOut}
            trivia={trivia}
          />
        </section>
      </div>

      <div className="setup-screen__actions">
        <p role="alert">{error}</p>
        <Button variant="primary" onClick={create} disabled={creating || adding}>
          {creating ? 'Creating your game…' : adding ? 'Adding questions…' : 'Create game'}
        </Button>
        <Button onClick={onBack}>Back</Button>
      </div>
    </main>
  )
}
