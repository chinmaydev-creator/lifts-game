import { useEffect, useRef, useState } from 'react'
import type { Question } from '../../game/types'
import { fetchTrivia, pickTrivia } from '../../online/triviaDb'

const AMOUNT = 20

type Category = { id: number; name: string }

export type TriviaQueue = {
  add: (category: Category) => void
  /** Categories still being downloaded. */
  waiting: number[]
  message: string
  amount: number
}

/** Downloads tapped categories one after another, as the site requires. */
export function useTriviaQueue(
  getQuestions: () => Question[],
  onAdd: (questions: Question[]) => void,
): TriviaQueue {
  const [waiting, setWaiting] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const queue = useRef<Promise<void>>(Promise.resolve())
  const stop = useRef<AbortController>(undefined)

  useEffect(() => {
    const controller = new AbortController()
    stop.current = controller
    return () => controller.abort()
  }, [])

  const download = async ({ id, name }: Category, signal: AbortSignal) => {
    try {
      const results = await fetchTrivia(id, signal)
      if (signal.aborted) return
      const found = pickTrivia(results, name, getQuestions(), { amount: AMOUNT, hard: false })
      if (found.length > 0) onAdd(found)
      else setMessage(`No questions found for ${name}.`)
    } catch {
      if (signal.aborted) return
      setMessage(`Could not add ${name}. Check your internet and try again.`)
    }
    setWaiting((ids) => ids.filter((other) => other !== id))
  }

  return {
    waiting,
    message,
    amount: AMOUNT,
    add: (category) => {
      const { signal } = stop.current!
      setMessage('')
      setWaiting((ids) => [...ids, category.id])
      queue.current = queue.current.then(() => download(category, signal))
    },
  }
}
