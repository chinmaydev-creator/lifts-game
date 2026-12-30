import { useEffect, useState } from 'react'
import { watchConnection } from './rooms'

/** Short drops fix themselves, so only report ones longer than this. */
const DELAY = 1500

/** False once the connection has been down for a moment. */
export function useConnected(): boolean {
  const [connected, setConnected] = useState(true)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = watchConnection((now) => {
      clearTimeout(timer)
      if (now) setConnected(true)
      else timer = setTimeout(() => setConnected(false), DELAY)
    })
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [])

  return connected
}
