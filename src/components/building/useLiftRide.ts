import { useLayoutEffect, useRef, useState } from 'react'
import { floorProgress } from './floors'

/** Time for the doors to close before the lift sets off. */
const DOORS_MS = 450

/** Longer rides take longer, up to a limit. */
const rideMs = (floors: number) => Math.min(800 + 80 * floors, 2600)

/** Pulls away gently and slows down gently. */
const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * Moves a lift to `floor` whenever it changes, counting the floors it passes.
 * Put `car` on the element to move: it gets its height as --progress.
 */
export function useLiftRide(floor: number, winningFloor: number, startFloor: number) {
  const car = useRef<HTMLDivElement>(null)
  const position = useRef(startFloor)
  const [shownFloor, setShownFloor] = useState(startFloor)
  const [arrivedAt, setArrivedAt] = useState(startFloor)

  useLayoutEffect(() => {
    const moveTo = (at: number) => {
      position.current = at
      car.current?.style.setProperty(
        '--progress',
        String(floorProgress(at, winningFloor)),
      )
    }
    const from = position.current
    moveTo(from)

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = still ? 0 : rideMs(Math.abs(floor - from))
    const leavesAt = performance.now() + (still ? 0 : DOORS_MS)

    let frame = 0
    const step = (now: number) => {
      const done = from === floor || now >= leavesAt + duration
      const t = Math.max(0, (now - leavesAt) / duration)
      moveTo(done ? floor : from + (floor - from) * ease(t))
      setShownFloor(Math.round(position.current))
      if (done) setArrivedAt(floor)
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [floor, winningFloor])

  return { car, shownFloor, riding: arrivedAt !== floor }
}
