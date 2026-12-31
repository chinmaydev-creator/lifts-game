import { CURRENT_AFFAIRS_ID, INDIAN_QUESTIONS, PACK_VERSION } from './indianQuestions'
import { SAMPLE_QUESTIONS } from './sampleQuestions'
import type { Level, Question } from './types'

/** The organiser's questions are saved in their browser between games. */
const KEY = 'lifts-questions'

const PACK_KEY = 'lifts-questions-pack'

export function loadQuestions(): Question[] {
  try {
    const saved = localStorage.getItem(KEY)
    const questions: Question[] = saved ? JSON.parse(saved) : SAMPLE_QUESTIONS
    if (saved && localStorage.getItem(PACK_KEY) === PACK_VERSION) return questions
    const updated = addIndianQuestions(questions)
    saveQuestions(updated)
    localStorage.setItem(PACK_KEY, PACK_VERSION)
    return updated
  } catch {
    return addIndianQuestions(SAMPLE_QUESTIONS)
  }
}

/**
 * Adds our Indian questions first, and swaps old current affairs for new. Our
 * questions saved before levels existed get theirs.
 */
export function addIndianQuestions(questions: Question[]): Question[] {
  const ours = new Map(
    [...INDIAN_QUESTIONS, ...SAMPLE_QUESTIONS].map((question) => [question.text, question]),
  )
  const kept = questions
    .filter(({ id }) => !id.startsWith(CURRENT_AFFAIRS_ID))
    .map((question) => ({ ...question, level: question.level ?? ours.get(question.text)?.level ?? 'medium' }))
  const have = new Set(kept.flatMap(({ id, text }) => [id, text]))
  const added = INDIAN_QUESTIONS.filter(({ id, text }) => !have.has(id) && !have.has(text))
  return [...added, ...kept]
}

/**
 * Categories with nothing Indian in them and nothing the organiser wrote.
 * They start switched off.
 */
export function generalCategories(questions: Question[]): string[] {
  const isGeneral = (question: Question) =>
    isTrivia(question) || /^(science|math|philosophy)-\d+$/.test(question.id)
  const special = new Set(
    questions.filter((question) => !isGeneral(question)).map(({ category }) => category),
  )
  return countByCategory(questions)
    .map(([category]) => category)
    .filter((category) => !special.has(category))
}

export function saveQuestions(questions: Question[]) {
  localStorage.setItem(KEY, JSON.stringify(questions))
}

/** The database accepts 500,000 characters of questions for one game. */
const MAX_SIZE = 480_000

/**
 * Picks the questions to send with a game: a random mix from every category,
 * so a big collection still fits and games differ.
 */
export function pickForGame(questions: Question[]): Question[] {
  const mixed = shuffle(questions)
  for (let most = 60; most > 1; most = Math.floor(most * 0.8)) {
    const counts = new Map<string, number>()
    const picked = mixed.filter(({ category }) => {
      const count = (counts.get(category) ?? 0) + 1
      counts.set(category, count)
      return count <= most
    })
    if (JSON.stringify(picked).length <= MAX_SIZE) return picked
  }
  throw new Error('Too many categories for one game')
}

/** Starts the id of every question from Open Trivia Database, to give credit. */
export const TRIVIA_ID = 'opentdb-'
export const isTrivia = ({ id }: Question) => id.startsWith(TRIVIA_ID)

/** The longest text allowed in each part of a question. */
export const LENGTHS = { category: 30, text: 300, option: 80 }

export type QuestionDraft = {
  category: string
  text: string
  answer: string
  others: string[]
  level?: Level
}

/** Returns what is wrong with a draft, or '' if it is ready to save. */
export function checkDraft(draft: QuestionDraft): string {
  const { category, text, answer, others } = tidy(draft)
  if (!category) return 'Add a category.'
  if (!text) return 'Add the question.'
  if (!answer) return 'Add the correct answer.'
  if (others.some((option) => !option)) return 'Add all three wrong options.'
  if (category.length > LENGTHS.category) {
    return `Keep the category under ${LENGTHS.category} characters.`
  }
  if (text.length > LENGTHS.text) {
    return `Keep the question under ${LENGTHS.text} characters.`
  }
  if ([answer, ...others].some((option) => option.length > LENGTHS.option)) {
    return `Keep every option under ${LENGTHS.option} characters.`
  }
  const options = [answer, ...others].map((option) => option.toLowerCase())
  if (new Set(options).size < options.length) return 'Make all four options different.'
  return ''
}

/** Mixes the options once, so the correct answer isn't always first. */
export function toQuestion(draft: QuestionDraft, id: string): Question {
  const { category, text, answer, others, level = 'medium' } = tidy(draft)
  return { id, category, text, options: shuffle([answer, ...others]), answer, level }
}

export function shuffle<T>(items: T[]): T[] {
  const mixed = [...items]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j], mixed[i]]
  }
  return mixed
}

function tidy(draft: QuestionDraft): QuestionDraft {
  return {
    ...draft,
    category: draft.category.trim(),
    text: draft.text.trim(),
    answer: draft.answer.trim(),
    others: draft.others.map((option) => option.trim()),
  }
}

/** Category names with how many questions each has. */
export function countByCategory(questions: Question[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const { category } of questions) {
    counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  return [...counts]
}
