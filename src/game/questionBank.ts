import { SAMPLE_QUESTIONS } from './sampleQuestions'
import type { Question } from './types'

/** The organiser's questions are saved in their browser between games. */
const KEY = 'lifts-questions'

export function loadQuestions(): Question[] {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? JSON.parse(saved) : SAMPLE_QUESTIONS
  } catch {
    return SAMPLE_QUESTIONS
  }
}

export function saveQuestions(questions: Question[]) {
  localStorage.setItem(KEY, JSON.stringify(questions))
}

export type QuestionDraft = {
  category: string
  text: string
  answer: string
  others: string[]
}

/** Returns what is wrong with a draft, or '' if it is ready to save. */
export function checkDraft(draft: QuestionDraft): string {
  const { category, text, answer, others } = tidy(draft)
  if (!category) return 'Add a category.'
  if (!text) return 'Add the question.'
  if (!answer) return 'Add the correct answer.'
  if (others.some((option) => !option)) return 'Add all three wrong options.'
  const options = [answer, ...others].map((option) => option.toLowerCase())
  if (new Set(options).size < options.length) return 'Make all four options different.'
  return ''
}

/** Mixes the options once, so the correct answer isn't always first. */
export function toQuestion(draft: QuestionDraft, id: string): Question {
  const { category, text, answer, others } = tidy(draft)
  const options = [answer, ...others]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return { id, category, text, options, answer }
}

function tidy(draft: QuestionDraft): QuestionDraft {
  return {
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
