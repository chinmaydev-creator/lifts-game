import { useEffect, useState } from 'react'
import type { Room } from './room'
import { signIn, watchRoom } from './rooms'

export type RoomState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; room: Room; uid: string }

/** Follows a room live. Give the component a key of the code to change room. */
export function useRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' })

  useEffect(() => {
    let stopWatching: (() => void) | undefined
    let unmounted = false
    const fail = () => {
      if (!unmounted) setState({ status: 'error' })
    }

    signIn().then((uid) => {
      if (unmounted) return
      stopWatching = watchRoom(
        code,
        (room) =>
          setState(room ? { status: 'ready', room, uid } : { status: 'missing' }),
        fail,
      )
    }, fail)

    return () => {
      unmounted = true
      stopWatching?.()
    }
  }, [code])

  return state
}
