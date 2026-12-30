import { useEffect, useRef, useState } from 'react'
import { createGame, gameReducer, type GameAction } from '../game/gameReducer'
import type { Game, Team } from '../game/types'
import { loadSecrets, noteWhenClosed, saveGame, serverNow } from './rooms'

/** An action without the parts this hook fills in. */
type WithoutClock<A> = A extends unknown ? Omit<A, 'now' | 'random'> : never
export type HostAction = WithoutClock<GameAction>

/** Games started on this page that haven't been opened yet. */
const justStarted = new Set<string>()

export async function startGame(
  code: string,
  winningFloor: number,
  teams: Omit<Team, 'floor'>[],
) {
  const { questions } = await loadSecrets(code)
  justStarted.add(code)
  await saveGame(code, createGame({ teams, winningFloor, questions, now: serverNow() }))
}

/**
 * Runs the game in the organiser's browser: applies actions, watches the
 * clock and saves every change.
 */
export function useHostGame(code: string) {
  const [game, setGame] = useState<Game | null>(null)
  const [error, setError] = useState('')
  const latest = useRef<Game | null>(null)

  const run = (action: HostAction, now = serverNow()) => {
    if (!latest.current) return
    const next = gameReducer(latest.current, {
      ...action,
      now,
      random: Math.random(),
    } as GameAction)
    if (next === latest.current) return
    latest.current = next
    setGame(next)
    saveGame(code, next).then(
      () => setError(''),
      () => setError('The last change was not saved. Check your internet.'),
    )
  }
  const runLatest = useRef(run)
  useEffect(() => {
    runLatest.current = run
  })

  useEffect(() => {
    let unmounted = false
    let stopNoting: (() => void) | undefined
    loadSecrets(code).then(
      ({ game: saved, closedAt = 0 }) => {
        if (unmounted || !saved) return
        latest.current = saved
        setGame(saved)
        stopNoting = noteWhenClosed(code)
        // Reopened after closing or refreshing the page. Pause from the moment it
        // closed, so the team doesn't lose any time.
        if (!justStarted.delete(code) && saved.turn.deadline !== null) {
          const inThisPhase = closedAt >= saved.turn.phaseStartedAt
          runLatest.current({ type: 'pause' }, inThisPhase ? closedAt : undefined)
        }
      },
      () => setError('Could not load the game. Check your internet and refresh.'),
    )
    return () => {
      unmounted = true
      stopNoting?.()
      // Left the screen without closing the page, such as with the back button.
      if (latest.current?.turn.deadline) runLatest.current({ type: 'pause' })
    }
  }, [code])

  useEffect(() => {
    const timer = setInterval(() => {
      const { deadline } = latest.current?.turn ?? {}
      if (deadline && serverNow() >= deadline) runLatest.current({ type: 'timeUp' })
    }, 200)
    return () => clearInterval(timer)
  }, [])

  return { game, error, run }
}
