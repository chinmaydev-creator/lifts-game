import { sameText } from '../game/importQuestions'
import { checkDraft, toQuestion, TRIVIA_ID } from '../game/questionBank'
import { LEVELS, type Question } from '../game/types'

/** Open Trivia Database, opentdb.com. Free to use with credit, no key needed. */
const API = 'https://opentdb.com/api.php'

/** Its rule is one request every 5 seconds. */
const GAP = 5300
/** Most questions per request. Small categories need a smaller request. */
const SIZES = [50, 25, 10]

export const TRIVIA_CATEGORIES = [
  { id: 9, name: 'General Knowledge' },
  { id: 11, name: 'Film' },
  { id: 12, name: 'Music' },
  { id: 14, name: 'Television' },
  { id: 21, name: 'Sports' },
  { id: 22, name: 'Geography' },
  { id: 23, name: 'History' },
  { id: 17, name: 'Science & Nature' },
  { id: 18, name: 'Computers' },
  { id: 19, name: 'Math' },
  { id: 27, name: 'Animals' },
  { id: 10, name: 'Books' },
  { id: 20, name: 'Mythology' },
  { id: 24, name: 'Politics' },
  { id: 25, name: 'Art' },
  { id: 26, name: 'Celebrities' },
  { id: 28, name: 'Vehicles' },
  { id: 30, name: 'Gadgets' },
  { id: 15, name: 'Video Games' },
  { id: 16, name: 'Board Games' },
  { id: 29, name: 'Comics' },
  { id: 32, name: 'Cartoons' },
  { id: 31, name: 'Anime & Manga' },
  { id: 13, name: 'Musicals & Theatre' },
]

export type TriviaResult = {
  difficulty: string
  question: string
  correct_answer: string
  incorrect_answers: string[]
}

/**
 * Questions that make no sense until the options are shown, such as "Which of
 * these is a fruit?" or "Which country is NOT in Asia?"
 */
export function needsOptions(text: string): boolean {
  return (
    /\b(these|those|following|below|except|which (one )?of)\b/i.test(text) ||
    /\b(which|what|who)\b.*\b(not|never|\w+n['’]t)\b/i.test(text)
  )
}

/** Keeps the questions that suit this game and aren't in the list yet. */
export function pickTrivia(
  results: TriviaResult[],
  category: string,
  existing: Question[],
  { amount, hard }: { amount: number; hard: boolean },
): Question[] {
  const seen = new Set(existing.map((question) => sameText(question.text)))
  const picked: Question[] = []
  for (const result of results) {
    if (picked.length === amount) break
    const draft = {
      category,
      text: decodeURIComponent(result.question),
      answer: decodeURIComponent(result.correct_answer),
      others: result.incorrect_answers.map(decodeURIComponent),
      level: LEVELS.find((level) => level === result.difficulty),
    }
    if (result.difficulty === 'hard' && !hard) continue
    if (needsOptions(draft.text) || checkDraft(draft)) continue
    if (seen.has(sameText(draft.text))) continue
    seen.add(sameText(draft.text))
    picked.push(toQuestion(draft, `${TRIVIA_ID}${crypto.randomUUID()}`))
  }
  return picked
}

/** Downloads one category's questions, in a random order. */
export async function fetchTrivia(id: number, signal: AbortSignal): Promise<TriviaResult[]> {
  let retries = 2
  for (let size = 0; size < SIZES.length; ) {
    await waitForGap(signal)
    const url = `${API}?amount=${SIZES[size]}&category=${id}&type=multiple&encode=url3986`
    const response = await fetch(url, { signal })
    const body = response.ok ? await response.json() : null
    if (body?.response_code === 0) return body.results
    if (body?.response_code === 1) size++ // not that many in this category
    else if (retries-- === 0) throw new Error(`Trivia request failed: ${response.status}`)
  }
  return []
}

let nextCall = 0

async function waitForGap(signal: AbortSignal) {
  const wait = nextCall - Date.now()
  nextCall = Math.max(Date.now(), nextCall) + GAP
  if (wait > 0) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, wait)
      signal.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(signal.reason)
      })
    })
  }
  signal.throwIfAborted()
}
