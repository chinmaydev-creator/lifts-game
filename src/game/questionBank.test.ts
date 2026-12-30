import { expect, it } from 'vitest'
import { checkDraft, countByCategory, toQuestion } from './questionBank'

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
