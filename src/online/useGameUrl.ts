import { useEffect, useState } from 'react'
import { cleanCode } from './room'

function read() {
  const params = new URLSearchParams(window.location.search)
  return {
    code: cleanCode(params.get('game') ?? ''),
    watching: params.has('watch'),
  }
}

export function gameLink(code: string): string {
  return `${window.location.origin}${window.location.pathname}?game=${code}`
}

/** Keeps the game code in the address, so links and refreshing both work. */
export function useGameUrl() {
  const [place, setPlace] = useState(read)

  useEffect(() => {
    const update = () => setPlace(read())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])

  const goTo = (code: string, watching = false) => {
    const link = code
      ? gameLink(code) + (watching ? '&watch' : '')
      : window.location.pathname
    window.history.pushState(null, '', link)
    setPlace(read())
  }

  return { ...place, goTo }
}
