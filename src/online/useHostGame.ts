import { useEffect, useRef, useState } from 'react'
import { createGame, gameReducer, type GameAction } from '../game/gameReducer'
import { shuffle } from '../game/questionBank'
import type { Game, Team } from '../game/types'
import { playersIn, type PlayerAction, type Room } from './room'
import { loadSecrets, noteWhenClosed, saveGame, serverNow } from './rooms'
import { useConnected } from './useConnected'

/** An action without the parts this hook fills in. */
type WithoutClock<A> = A extends unknown ? Omit<A, 'now' | 'random'> : never
export type HostAction = WithoutClock<GameAction>

/** Games started on this page. Opening one needs no download. */
const justStarted = new Map<string, Game>()

const RETRY_AFTER = 2000

export async function startGame(
  code: string,
  winningFloor: number,
  teams: Omit<Team, 'floor'>[],
) {
  const { questions } = await loadSecrets(code)
  const game = createGame({
    teams,
    winningFloor,
    questions,
    // Mixed, so the categories offered each turn differ from game to game.
    categories: shuffle([...new Set(questions.map(({ category }) => category))]),
    now: serverNow(),
  })
  justStarted.set(code, game)
  await saveGame(code, game)
}

function toGameAction(teamId: string, { type, value }: PlayerAction): HostAction {
  switch (type) {
    case 'chooseCategory':
      return { type, teamId, category: value }
    case 'submitAnswer':
      return { type, teamId, answer: value }
    case 'activateOptions':
      return { type, teamId }
    case 'chooseOption':
    case 'guess':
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

  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    clearTimeout(leaving.current)
    let unmounted = false
    let stopNoting: (() => void) | undefined
    let retry: ReturnType<typeof setTimeout> | undefined

    const open = (saved: Game) => {
      latest.current = saved
      setGame(saved)
      setError('')
      stopNoting = noteWhenClosed(code)
    }
    const load = async () => {
      try {
        const { game: saved, closedAt = 0 } = await loadSecrets(code)
        if (unmounted || !saved) return
        open(saved)
        // Reopened after closing or refreshing the page. Pause from the moment it
        // closed, so the team doesn't lose any time.
        if (saved.turn.deadline !== null) {
          const inThisPhase = closedAt >= saved.turn.phaseStartedAt
          runLatest.current({ type: 'pause' }, inThisPhase ? closedAt : undefined)
        }
      } catch {
        if (unmounted) return
        setError('Could not load the game. Trying again…')
        retry = setTimeout(load, RETRY_AFTER)
      }
    }

    const started = justStarted.get(code)
    if (started) open(started)
    else load()

    return () => {
      unmounted = true
      clearTimeout(retry)
      stopNoting?.()
      // Left the screen without closing the page, such as with the back button.
      // React's development mode leaves and returns at once, so wait a moment.
      leaving.current = setTimeout(() => {
        justStarted.delete(code)
        if (latest.current?.turn.deadline) runLatest.current({ type: 'pause' })
      })
    }
  }, [code])

  // Without internet, answers can't arrive, so stop the clock.
  const connected = useConnected()
  const loaded = game !== null
  useEffect(() => {
    if (!connected && loaded && latest.current?.turn.deadline) {
      runLatest.current({ type: 'pause' })
    }
  }, [connected, loaded])

  // Apply what players sent, oldest first, so the first answer counts.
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
      // A guess counts in any phase of the same turn.
      const late = action.sentAt < phaseStartedAt - 1000
      if (late && action.type !== 'guess') continue
      runLatest.current(
        toGameAction(player.teamId, action),
        Math.max(action.sentAt, phaseStartedAt),
      )
    }
  }, [loaded, room.actions, room.players])

  // Don't wait for teams with nobody connected.
  useEffect(() => {
    if (game?.turn.phase !== 'others') return
    const { teamId, guesses } = game.turn
    const waiting = game.teams.some(
      ({ id }) =>
        id !== teamId && !(id in guesses) && playersIn(room, id).some(({ online }) => online),
    )
    if (!waiting) runLatest.current({ type: 'closeGuesses' })
  }, [game, room])

  useEffect(() => {
    const timer = setInterval(() => {
      const { challenge, turn } = latest.current ?? {}
      const deadline = challenge ? challenge.deadline : turn?.deadline
      if (deadline && serverNow() >= deadline + GRACE) runLatest.current({ type: 'timeUp' })
    }, 200)
    return () => clearInterval(timer)
  }, [])

  return { game, error, run }
}
