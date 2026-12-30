import { expect, it } from 'vitest'
import { checkDraft, countByCategory, pickForGame, toQuestion } from './questionBank'

const draft = {
  category: ' Rivers ',
  text: 'Which river is the "Sorrow of Bihar"?',
  answer: 'Kosi ',
  others: ['Damodar', 'Brahmaputra', 'Mahanadi'],
}

it('turns a draft into a question', () => {
  const question = toQuestion(draft, 'q1')
  expect(question).toMatchObject({ id: 'q1', category: 'Rivers', answer: 'Kosi' })
  expect([...question.options].sort()).toEqual(['Brahmaputra', 'Damodar', 'Kosi', 'Mahanadi'])
})

it('explains what is missing', () => {
  expect(checkDraft(draft)).toBe('')
  expect(checkDraft({ ...draft, category: ' ' })).toMatch('category')
  expect(checkDraft({ ...draft, answer: '' })).toMatch('correct answer')
  expect(checkDraft({ ...draft, others: ['Damodar', '', 'Mahanadi'] })).toMatch('three wrong')
  expect(checkDraft({ ...draft, others: ['kosi', 'Damodar', 'Mahanadi'] })).toMatch('different')
})

it('counts questions per category', () => {
  const q = toQuestion(draft, 'q1')
  expect(countByCategory([q, q])).toEqual([['Rivers', 2]])
})

it('picks a mix that fits in one game from a huge collection', () => {
  const huge = Array.from({ length: 6000 }, (_, i) =>
    toQuestion({ ...draft, category: `Category ${i % 30}`, text: `${i} ${'x'.repeat(280)}` }, `q${i}`),
  )
  const picked = pickForGame(huge)
  expect(JSON.stringify(picked).length).toBeLessThan(500_000)
  const counts = countByCategory(picked).map(([, count]) => count)
  expect(counts).toHaveLength(30)
  expect(new Set(counts).size).toBe(1)
  expect(counts[0]).toBeGreaterThan(10)
})
