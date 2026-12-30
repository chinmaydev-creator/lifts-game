import { useEffect, useState } from 'react'

/**
 * True once this is the only tab running the game. Two tabs would both run
 * the clock and get out of step. When the other tab closes, this one takes over.
 */
export function useOnlyTab(code: string): boolean {
  const [mine, setMine] = useState(!navigator.locks)

  useEffect(() => {
    if (!navigator.locks) return
    const waiting = new AbortController()
    let release = () => {}
    navigator.locks
      .request(`lifts-${code}`, { signal: waiting.signal }, () => {
        setMine(true)
        return new Promise<void>((resolve) => (release = resolve))
      })
      .catch(() => {}) // stopped waiting because the screen closed
    return () => {
      waiting.abort()
      release()
      setMine(false)
    }
  }, [code])

  return mine
}
