import { expect, it } from 'vitest'
import { importQuestions } from './importQuestions'
import { SAMPLE_QUESTIONS } from './sampleQuestions'

const row = (...cells: string[]) => cells.join('\t')
const HEAD = row('Category', 'Question', 'Correct answer', 'Wrong option 1', 'Wrong option 2', 'Wrong option 3')
const KOSI = row('Rivers', '"The ""Sorrow of Bihar""?"', 'Kosi', 'Damodar', 'Brahmaputra', 'Mahanadi')

it('reads cells copied from a sheet, with or without headings', () => {
  for (const text of [`${HEAD}\r\n${KOSI}\r\n`, KOSI]) {
    const { questions, problems } = importQuestions(text, [])
    expect(problems).toEqual([])
    expect(questions).toHaveLength(1)
    expect(questions[0]).toMatchObject({
      category: 'Rivers', text: 'The "Sorrow of Bihar"?', answer: 'Kosi',
    })
    expect(questions[0].options).toHaveLength(4)
  }
})

it('reads CSV files with commas and new lines inside quotes', () => {
  const csv = '\uFEFFArt,"Who, in 1503,\nbegan it?","da Vinci, Leonardo",A,B,C\n'
  const { questions } = importQuestions(csv, [])
  expect(questions[0]).toMatchObject({
    text: 'Who, in 1503,\nbegan it?', answer: 'da Vinci, Leonardo',
  })
})

it('keeps good rows, explains bad ones and skips repeats', () => {
  const text = [HEAD, KOSI, row('Rivers', 'Q?', 'A', 'B', 'C'), '', KOSI].join('\n')
  const result = importQuestions(text, [])
  expect(result.questions).toHaveLength(1)
  expect(result.problems).toEqual(['Row 3: Add all three wrong options.'])
  expect(result.duplicates).toBe(1)
})

it('joins an existing category whatever its capitals', () => {
  const { questions } = importQuestions(row('bollywood', 'New?', 'A', 'B', 'C', 'D'), SAMPLE_QUESTIONS)
  expect(questions[0].category).toBe('Bollywood')
})

it('reads an optional level, and explains a wrong one', () => {
  const row = (text: string, level: string) => `Family,${text},A,B,C,D${level}`
  const { questions, problems } = importQuestions(
    [row('One?', ',Hard'), row('Two?', ''), row('Three?', ',tough')].join('\n'),
    [],
  )
  expect(questions.map(({ level }) => level)).toEqual(['hard', 'medium'])
  expect(problems).toEqual(['Row 3: Use easy, medium or hard as the level.'])
})
