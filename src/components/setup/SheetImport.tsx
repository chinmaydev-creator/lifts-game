import { useState } from 'react'
import { COLUMNS, importQuestions, type ImportResult } from '../../game/importQuestions'
import type { Question } from '../../game/types'
import { Button } from '../Button'
import './AddQuestions.css'

type SheetImportProps = {
  questions: Question[]
  onAdd: (questions: Question[]) => void
}

const EXAMPLE =
  'data:text/csv;charset=utf-8,' +
  encodeURIComponent(
    [
      COLUMNS.join(','),
      'Rivers,"Which river is known as the ""Sorrow of Bihar""?",Kosi,Damodar,Brahmaputra,Mahanadi,medium',
      'Cricket,Who captained India to the 1983 World Cup?,Kapil Dev,Sunil Gavaskar,Ravi Shastri,Mohinder Amarnath,easy',
    ].join('\n'),
  )

/** Adds questions copied from Google Sheets or Excel, or from a CSV file. */
export function SheetImport({ questions, onAdd }: SheetImportProps) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)

  const add = (source: string) => {
    const next = importQuestions(source, questions)
    setResult(next)
    if (next.questions.length > 0) {
      onAdd(next.questions)
      setText('')
    }
  }

  return (
    <div className="add-questions">
      <ol className="add-questions__steps">
        <li>
          Make a sheet with these columns: {COLUMNS.join(', ')}. The level is easy, medium
          or hard, and you can leave it out.{' '}
          <a href={EXAMPLE} download="lifts-questions.csv">
            Download an example
          </a>
        </li>
        <li>Select the cells, copy them and paste them here.</li>
      </ol>
      <textarea
        aria-label="Paste cells from your sheet"
        rows={5}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setResult(null)
        }}
      />
      <Button variant="primary" disabled={!text.trim()} onClick={() => add(text)}>
        Add these questions
      </Button>
      <label className="add-questions__file">
        Or choose a CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (event) => {
            const input = event.target
            const file = input.files?.[0]
            if (file) add(await file.text())
            input.value = '' // so the same file can be chosen again
          }}
        />
      </label>
      <div role="status">{result && <Summary {...result} />}</div>
    </div>
  )
}

const SHOWN = 5

function Summary({ questions, problems, duplicates }: ImportResult) {
  return (
    <>
      <p>
        {questions.length > 0
          ? `Added ${questions.length} ${questions.length === 1 ? 'question' : 'questions'}.`
          : 'No questions added.'}
        {duplicates > 0 && ` Skipped ${duplicates} you already have.`}
      </p>
      {problems.length > 0 && (
        <>
          <p>These rows need fixing:</p>
          <ul>
            {problems.slice(0, SHOWN).map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
            {problems.length > SHOWN && <li>and {problems.length - SHOWN} more</li>}
          </ul>
        </>
      )}
    </>
  )
}
