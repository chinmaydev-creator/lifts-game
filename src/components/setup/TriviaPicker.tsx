import { useEffect, useRef, useState } from 'react'
import type { Question } from '../../game/types'
import { fetchTrivia, pickTrivia, TRIVIA_CATEGORIES } from '../../online/triviaDb'
import { Button } from '../Button'
import './AddQuestions.css'

type AddProps = { questions: Question[]; onAdd: (questions: Question[]) => void }

const AMOUNTS = [10, 20, 40]

/** Downloads ready-made questions from Open Trivia Database. */
export function TriviaPicker({ questions, onAdd }: AddProps) {
  const [chosen, setChosen] = useState<number[]>([])
  const [amount, setAmount] = useState(20)
  const [hard, setHard] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const stop = useRef<AbortController>(undefined)
  useEffect(() => () => stop.current?.abort(), [])

  const get = async () => {
    const controller = new AbortController()
    stop.current = controller
    setBusy(true)
    const all = [...questions]
    const added = () => all.length - questions.length
    const wanted = TRIVIA_CATEGORIES.filter(({ id }) => chosen.includes(id))
    const left = [...chosen]
    try {
      for (const [i, { id, name }] of wanted.entries()) {
        setStatus(`Getting ${name}, ${i + 1} of ${wanted.length}…`)
        const results = await fetchTrivia(id, controller.signal)
        const found = pickTrivia(results, name, all, { amount, hard })
        all.push(...found)
        if (found.length > 0) onAdd(found)
        left.splice(left.indexOf(id), 1)
        setChosen([...left])
      }
      setStatus(
        added() > 0
          ? `Added ${added()} questions.`
          : 'No new questions there. Try other categories.',
      )
    } catch {
      if (controller.signal.aborted) return
      setStatus(
        `${added() > 0 ? `Added ${added()} questions, then the` : 'The'} download stopped. Check your internet and try again.`,
      )
    }
    setBusy(false)
  }

  return (
    <div className="add-questions">
      <fieldset className="add-questions__categories" disabled={busy}>
        <legend>Pick categories</legend>
        {TRIVIA_CATEGORIES.map(({ id, name }) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={chosen.includes(id)}
              onChange={(event) =>
                setChosen(
                  event.target.checked
                    ? [...chosen, id]
                    : chosen.filter((other) => other !== id),
                )
              }
            />
            {name}
          </label>
        ))}
      </fieldset>
      <div className="add-questions__settings">
        <label>
          Up to{' '}
          <select
            value={amount}
            disabled={busy}
            onChange={(event) => setAmount(Number(event.target.value))}
          >
            {AMOUNTS.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>{' '}
          in each
        </label>
        <label>
          <input
            type="checkbox"
            checked={hard}
            disabled={busy}
            onChange={(event) => setHard(event.target.checked)}
          />
          Include hard ones
        </label>
      </div>
      <Button variant="primary" disabled={busy || chosen.length === 0} onClick={get}>
        {busy ? 'Getting questions…' : 'Get questions'}
      </Button>
      <p role="status">{status}</p>
      <p className="question-editor__hint">
        Takes about 5 seconds a category. Questions from{' '}
        <a href="https://opentdb.com" target="_blank" rel="noreferrer">
          Open Trivia Database
        </a>
        ,{' '}
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 4.0
        </a>
        .
      </p>
    </div>
  )
}
