import { useEffect, useState } from 'react'
import { serverNow } from './rooms'

/** The server's time, updated five times a second for countdowns. */
export function useServerTime(): number {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), 200)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** Whole seconds until a time, never below 0. */
export function secondsUntil(time: number, now: number): number {
  return Math.max(0, Math.ceil((time - now) / 1000))
}
