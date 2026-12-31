import { useEffect, useRef, useState } from 'react'
import {
  LENGTHS,
  checkDraft,
  countByCategory,
  toQuestion,
  type QuestionDraft,
} from '../../game/questionBank'
import { LEVELS, type Question } from '../../game/types'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { Chips } from '../Chips'
import { TextField } from '../TextField'
import { SheetImport } from './SheetImport'
import { TriviaPicker } from './TriviaPicker'
import './QuestionEditor.css'

type QuestionEditorProps = {
  questions: Question[]
  /** Open at importing a list, rather than writing a question. */
  importing?: boolean
  onChange: (questions: Question[]) => void
  onDone: () => void
}

const blank = (category = ''): QuestionDraft => ({
  category,
  text: '',
  answer: '',
  others: ['', '', ''],
  level: 'medium',
})

/** Add, change and delete questions. They are saved in this browser. */
export function QuestionEditor({
  questions,
  importing = false,
  onChange,
  onDone,
}: QuestionEditorProps) {
  const [draft, setDraft] = useState(blank)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const categories = countByCategory(questions)
  // A long list starts closed, so categories are easy to find.
  const [fewQuestions] = useState(questions.length <= 40)

  // Downloads add to the list over time, so always start from the latest one.
  const latest = useRef(questions)
  useEffect(() => {
    latest.current = questions
  }, [questions])
  const add = (more: Question[]) => {
    latest.current = [...latest.current, ...more]
    onChange(latest.current)
  }

  const change = (part: Partial<QuestionDraft>) => {
    setDraft({ ...draft, ...part })
    setError('')
  }
  const reset = (category?: string) => {
    setDraft(blank(category))
    setEditingId(null)
    setError('')
  }

  const save = () => {
    const problem = checkDraft(draft)
    if (problem) return setError(problem)
    const question = toQuestion(draft, editingId ?? crypto.randomUUID())
    onChange(
      editingId
        ? questions.map((old) => (old.id === editingId ? question : old))
        : [...questions, question],
    )
    reset(question.category) // ready for another in the same category
  }

  const edit = (question: Question) => {
    setEditingId(question.id)
    setError('')
    setDraft({
      category: question.category,
      text: question.text,
      answer: question.answer,
      others: question.options.filter((option) => option !== question.answer),
      level: question.level ?? 'medium',
    })
    window.scrollTo({ top: 0 })
  }

  const remove = (id: string) => {
    onChange(questions.filter((question) => question.id !== id))
    if (id === editingId) reset()
  }

  return (
    <main
      className={`question-editor ${importing ? 'question-editor--importing' : ''}`}
      style={teamTheme('blue')}
    >
      <header>
        <h1>Questions</h1>
        <Button onClick={onDone}>Back to setup</Button>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <h2>{editingId ? 'Change question' : 'Add a question'}</h2>
        <TextField
          label="Category"
          list="question-categories"
          maxLength={LENGTHS.category}
          value={draft.category}
          onChange={(event) => change({ category: event.target.value })}
        />
        <datalist id="question-categories">
          {categories.map(([category]) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        <TextField
          label="Question"
          maxLength={LENGTHS.text}
          value={draft.text}
          onChange={(event) => change({ text: event.target.value })}
        />
        <TextField
          label="Correct answer"
          maxLength={LENGTHS.option}
          value={draft.answer}
          onChange={(event) => change({ answer: event.target.value })}
        />
        {draft.others.map((option, i) => (
          <TextField
            key={i}
            label={`Wrong option ${i + 1}`}
            maxLength={LENGTHS.option}
            value={option}
            onChange={(event) =>
              change({ others: draft.others.with(i, event.target.value) })
            }
          />
        ))}
        <Chips
          label="Level"
          options={LEVELS}
          value={draft.level ?? 'medium'}
          onChange={(level) => change({ level })}
        />
        <p className="question-editor__error" role="alert">
          {error}
        </p>
        <Button type="submit" variant="primary">
          {editingId ? 'Save changes' : 'Add question'}
        </Button>
        {editingId && <Button onClick={() => reset()}>Cancel</Button>}
      </form>

      <section>
        <details className="question-editor__add" open={importing}>
          <summary>Import from Google Sheets or Excel</summary>
          <SheetImport questions={questions} onAdd={add} />
        </details>
        <details className="question-editor__add">
          <summary>Get ready-made questions</summary>
          <TriviaPicker questions={questions} onAdd={add} />
        </details>
        <p className="question-editor__hint">
          Your questions are saved in this browser. Players can’t see this list.
        </p>
        {categories.map(([category, count]) => (
          <details key={category} className="question-editor__category" open={fewQuestions}>
            <summary>
              {category} <span>({count})</span>
            </summary>
            <ul>
              {questions
                .filter((question) => question.category === category)
                .map((question) => (
                  <li key={question.id}>
                    <p>
                      {question.text} <strong>{question.answer}</strong>{' '}
                      <span>{question.level ?? 'medium'}</span>
                    </p>
                    <button
                      type="button"
                      aria-label={`Edit: ${question.text}`}
                      onClick={() => edit(question)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete: ${question.text}`}
                      onClick={() => remove(question.id)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
            </ul>
            <button
              type="button"
              className="question-editor__delete"
              onClick={() => {
                if (window.confirm(`Delete all ${count} questions in ${category}?`)) {
                  onChange(questions.filter((question) => question.category !== category))
                  reset()
                }
              }}
            >
              Delete all in {category}
            </button>
          </details>
        ))}
        {questions.length > 0 && (
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm(`Delete all ${questions.length} questions?`)) {
                onChange([])
                reset()
              }
            }}
          >
            Delete all questions
          </Button>
        )}
      </section>
    </main>
  )
}
