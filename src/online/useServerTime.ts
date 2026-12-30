import { useEffect, useState } from 'react'
import type { PublicGame } from '../game/publicGame'
import { serverNow } from './rooms'

type Timed = {
  pausedAt: number | null
  turn: Pick<PublicGame['turn'], 'phaseStartedAt'>
}

/**
 * The time to count down from, updated five times a second. It stands still
 * during a pause, and never starts before the phase does.
 */
export function useGameTime({ pausedAt, turn }: Timed): number {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    const timer = setInterval(() => setNow(serverNow()), 200)
    return () => clearInterval(timer)
  }, [])
  return pausedAt ?? Math.max(now, turn.phaseStartedAt)
}

/** Whole seconds until a time, never below 0. */
export function secondsUntil(time: number, now: number): number {
  return Math.max(0, Math.ceil((time - now) / 1000))
}
