import { useEffect, useRef, useState } from 'react'
import { createGame, gameReducer, type GameAction } from '../game/gameReducer'
import type { Game, Team } from '../game/types'
import type { PlayerAction, Room } from './room'
import { loadSecrets, noteWhenClosed, saveGame, serverNow } from './rooms'
import { useConnected } from './useConnected'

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

function toGameAction(teamId: string, { type, value }: PlayerAction): HostAction {
  switch (type) {
    case 'chooseCategory':
      return { type, teamId, category: value }
    case 'submitAnswer':
      return { type, teamId, answer: value }
    case 'decideReveal':
      return { type, teamId, reveal: value === 'yes' }
    case 'chooseOption':
      return { type, teamId, option: value }
  }
}

/** Waits this long after time is up, for answers sent at the last moment. */
const GRACE = 500

/**
 * Runs the game in the organiser's browser: applies the organiser's and the
 * players' actions, watches the clock and saves every change.
 */
export function useHostGame(code: string, room: Room) {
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

  // Without internet, answers can't arrive, so stop the clock.
  const connected = useConnected()
  useEffect(() => {
    if (!connected && latest.current?.turn.deadline) runLatest.current({ type: 'pause' })
  }, [connected])

  // Apply what players sent, oldest first, so the first answer counts.
  const loaded = game !== null
  const handled = useRef(new Map<string, number>())
  useEffect(() => {
    if (!loaded) return
    const fresh = Object.entries(room.actions ?? {})
      .filter(([uid, action]) => handled.current.get(uid) !== action.sentAt)
      .sort(([, a], [, b]) => a.sentAt - b.sentAt)
    for (const [uid, action] of fresh) {
      handled.current.set(uid, action.sentAt)
      const player = room.players?.[uid]
      const { number, phaseStartedAt } = latest.current!.turn
      // Skip anything from an earlier turn or phase, such as an answer held up
      // by bad signal. Clocks can differ by a moment.
      if (!player || action.turn !== number) continue
      if (action.sentAt < phaseStartedAt - 1000) continue
      runLatest.current(
        toGameAction(player.teamId, action),
        Math.max(action.sentAt, phaseStartedAt),
      )
    }
  }, [loaded, room.actions, room.players])

  useEffect(() => {
    const timer = setInterval(() => {
      const { deadline } = latest.current?.turn ?? {}
      if (deadline && serverNow() >= deadline + GRACE) runLatest.current({ type: 'timeUp' })
    }, 200)
    return () => clearInterval(timer)
  }, [])

  return { game, error, run }
}
