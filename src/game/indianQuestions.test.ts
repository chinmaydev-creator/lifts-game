import { expect, it } from 'vitest'
import { CHALLENGES } from './challenges'
import { CURRENT_AFFAIRS_ID, INDIAN_QUESTIONS } from './indianQuestions'
import {
  addIndianQuestions,
  checkDraft,
  countByCategory,
  generalCategories,
  toQuestion,
  TRIVIA_ID,
} from './questionBank'
import { SAMPLE_QUESTIONS } from './sampleQuestions'

it('has usable questions, with no repeats', () => {
  for (const { category, text, options, answer } of INDIAN_QUESTIONS) {
    const others = options.filter((option) => option !== answer)
    expect(others, text).toHaveLength(3)
    expect(checkDraft({ category, text, answer, others }), text).toBe('')
  }
  const texts = [...INDIAN_QUESTIONS, ...SAMPLE_QUESTIONS].map(({ text }) => text)
  expect(new Set(texts).size).toBe(texts.length)
  expect(new Set(INDIAN_QUESTIONS.map(({ id }) => id)).size).toBe(INDIAN_QUESTIONS.length)
  expect(new Set(CHALLENGES).size).toBe(CHALLENGES.length)
})

it('puts the correct answer in every place about equally', () => {
  const places = INDIAN_QUESTIONS.map(({ options, answer }) => options.indexOf(answer))
  for (const place of [0, 1, 2, 3]) {
    const share = places.filter((other) => other === place).length / places.length
    expect(share).toBeGreaterThan(0.18)
  }
})

it('adds to saved questions once, and replaces old current affairs', () => {
  const mine = toQuestion(
    { category: 'Family', text: 'Who is Chintu?', answer: 'A', others: ['B', 'C', 'D'] },
    'mine',
  )
  const old = { ...mine, id: `${CURRENT_AFFAIRS_ID}99`, text: 'Old news?' }
  const once = addIndianQuestions([mine, old])
  expect(once).toContain(mine)
  expect(once).not.toContain(old)
  expect(once).toHaveLength(INDIAN_QUESTIONS.length + 1)
  expect(addIndianQuestions(once)).toHaveLength(once.length)
})

it('switches off only categories with nothing Indian and nothing of yours', () => {
  const film = { ...SAMPLE_QUESTIONS[0], id: `${TRIVIA_ID}1`, category: 'Film' }
  const all = [...addIndianQuestions(SAMPLE_QUESTIONS), film]
  expect(generalCategories(all)).toEqual(['Science', 'Math', 'Philosophy', 'Film'])
  const added = [...all, { ...film, id: 'mine' }]
  expect(generalCategories(added)).not.toContain('Film')
  expect(countByCategory(all)[0][0]).toBe('Current Affairs')
})
