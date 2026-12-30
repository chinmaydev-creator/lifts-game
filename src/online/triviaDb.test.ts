import { expect, it } from 'vitest'
import { needsOptions, pickTrivia } from './triviaDb'

const result = (question: string, difficulty = 'easy') => ({
  difficulty,
  question: encodeURIComponent(question),
  correct_answer: 'Adi%C3%B3s',
  incorrect_answers: ['Hola', 'Au%20Revoir', 'Salir'],
})

it.each([
  'Which of these cities is in France?',
  'Which of the following is not an Ivy League University?',
  'Which candy is NOT made by Mars?',
  "Which country doesn't have a king?",
])('leaves out "%s"', (text) => expect(needsOptions(text)).toBe(true))

it.each(['How do you say goodbye in Spanish?', 'What does a milliner make and sell?'])(
  'keeps "%s"',
  (text) => expect(needsOptions(text)).toBe(false),
)

it('decodes questions, and skips hard ones and repeats', () => {
  const results = [result('Goodbye?'), result('goodbye? '), result('Tricky?', 'hard'), result('Third?')]
  const picked = pickTrivia(results, 'Languages', [], { amount: 5, hard: false })
  expect(picked.map(({ text }) => text)).toEqual(['Goodbye?', 'Third?'])
  expect(picked[0]).toMatchObject({ category: 'Languages', answer: 'Adiós' })
  expect(picked[0].options).toContain('Au Revoir')
  expect(pickTrivia(results, 'L', picked, { amount: 5, hard: true })).toHaveLength(1)
  expect(pickTrivia(results, 'L', [], { amount: 1, hard: true })).toHaveLength(1)
})
