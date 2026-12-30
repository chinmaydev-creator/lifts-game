import { useState } from 'react'
import {
  checkDraft,
  countByCategory,
  toQuestion,
  type QuestionDraft,
} from '../../game/questionBank'
import type { Question } from '../../game/types'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { TextField } from '../TextField'
import './QuestionEditor.css'

type QuestionEditorProps = {
  questions: Question[]
  onChange: (questions: Question[]) => void
  onDone: () => void
}

const blank = (category = ''): QuestionDraft => ({
  category,
  text: '',
  answer: '',
  others: ['', '', ''],
})

/** Add, change and delete questions. They are saved in this browser. */
export function QuestionEditor({ questions, onChange, onDone }: QuestionEditorProps) {
  const [draft, setDraft] = useState(blank)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const categories = countByCategory(questions)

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
    })
    window.scrollTo({ top: 0 })
  }

  const remove = (id: string) => {
    onChange(questions.filter((question) => question.id !== id))
    if (id === editingId) reset()
  }

  return (
    <main className="question-editor" style={teamTheme('blue')}>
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
          maxLength={30}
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
          maxLength={300}
          value={draft.text}
          onChange={(event) => change({ text: event.target.value })}
        />
        <TextField
          label="Correct answer"
          maxLength={80}
          value={draft.answer}
          onChange={(event) => change({ answer: event.target.value })}
        />
        {draft.others.map((option, i) => (
          <TextField
            key={i}
            label={`Wrong option ${i + 1}`}
            maxLength={80}
            value={option}
            onChange={(event) =>
              change({ others: draft.others.with(i, event.target.value) })
            }
          />
        ))}
        <p className="question-editor__error" role="alert">
          {error}
        </p>
        <Button type="submit" variant="primary">
          {editingId ? 'Save changes' : 'Add question'}
        </Button>
        {editingId && <Button onClick={() => reset()}>Cancel</Button>}
      </form>

      <section>
        <p className="question-editor__hint">
          Your questions are saved in this browser. Players can’t see this list.
        </p>
        {categories.map(([category, count]) => (
          <div key={category} className="question-editor__category">
            <h2>
              {category} <span>({count})</span>
            </h2>
            <ul>
              {questions
                .filter((question) => question.category === category)
                .map((question) => (
                  <li key={question.id}>
                    <p>
                      {question.text} <strong>{question.answer}</strong>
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
          </div>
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
