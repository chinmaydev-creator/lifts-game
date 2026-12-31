import { checkDraft, toQuestion, type QuestionDraft } from './questionBank'
import { LEVELS, type Question } from './types'

/** The columns of an imported sheet, in order. */
export const COLUMNS = [
  'Category',
  'Question',
  'Correct answer',
  'Wrong option 1',
  'Wrong option 2',
  'Wrong option 3',
  'Level',
]

export type ImportResult = {
  questions: Question[]
  /** What was left out and why, such as "Row 3: Add the question." */
  problems: string[]
  duplicates: number
}

/** Reads cells copied from a spreadsheet, or a CSV file. */
export function importQuestions(text: string, existing: Question[]): ImportResult {
  const result: ImportResult = { questions: [], problems: [], duplicates: 0 }
  const seen = new Set(existing.map((question) => sameText(question.text)))
  // Use a category's first spelling, so "bollywood" joins "Bollywood".
  const names = new Map(existing.map(({ category }) => [sameText(category), category]))

  parseCells(text).forEach((cells, i) => {
    if (cells.every((cell) => !cell.trim())) return
    if (i === 0 && sameText(cells[0]) === 'category') return

    const [category = '', question = '', answer = '', ...others] = cells
    const draft: QuestionDraft = {
      category,
      text: question,
      answer,
      others: [0, 1, 2].map((n) => others[n] ?? ''),
    }
    const typed = sameText(others[3] ?? '')
    draft.level = LEVELS.find((level) => level === typed)
    const badLevel = typed && !draft.level && 'Use easy, medium or hard as the level.'
    const problem = checkDraft(draft) || badLevel
    if (problem) {
      result.problems.push(`Row ${i + 1}: ${problem}`)
      return
    }
    if (seen.has(sameText(question))) {
      result.duplicates++
      return
    }
    seen.add(sameText(question))
    const key = sameText(category)
    if (!names.has(key)) names.set(key, category.trim())
    result.questions.push(
      toQuestion({ ...draft, category: names.get(key)! }, crypto.randomUUID()),
    )
  })
  return result
}

/** For comparing questions and categories, ignoring capitals and spacing. */
export function sameText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Splits text into rows of cells. Copied cells use tabs, CSV files commas. */
function parseCells(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const separator = source.split('\n', 1)[0].includes('\t') ? '\t' : ','
  const rows: string[][] = [['']]
  let quoted = false

  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    const row = rows[rows.length - 1]
    const cell = row.length - 1
    if (quoted) {
      if (char !== '"') row[cell] += char
      else if (source[i + 1] === '"') row[cell] += source[i++] // "" means "
      else quoted = false
    } else if (char === '"' && row[cell] === '') quoted = true
    else if (char === separator) row.push('')
    else if (char === '\n') rows.push([''])
    else row[cell] += char
  }
  return rows
}
