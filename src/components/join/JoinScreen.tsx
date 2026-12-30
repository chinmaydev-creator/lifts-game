import { useState } from 'react'
import { cleanCode, isCode } from '../../online/room'
import { TextField } from '../TextField'
import { Doors } from './Doors'
import './JoinScreen.css'

type JoinScreenProps = {
  /** A code to start with, when it came from a link. */
  initialCode?: string
  error?: string
  onOrganise: () => Promise<void>
  onEnter: (code: string, watching: boolean) => void
}

/** The first screen: choose to organise, play or watch. */
export function JoinScreen({
  initialCode = '',
  error: initialError = '',
  onOrganise,
  onEnter,
}: JoinScreenProps) {
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState(initialError)
  const [creating, setCreating] = useState(false)

  const enter = (watching: boolean) => {
    if (isCode(code)) {
      onEnter(code, watching)
    } else {
      setError(
        code === ''
          ? 'Type the game code from the organiser’s screen.'
          : 'That code is not right. Check the organiser’s screen.',
      )
    }
  }

  const organise = async () => {
    setCreating(true)
    try {
      await onOrganise()
    } catch {
      setError('Could not create a game. Check your internet and try again.')
      setCreating(false)
    }
  }

  return (
    <Doors>
      <h1 className="join-screen__title">Lifts</h1>
      <TextField
        label="Game code"
        placeholder="Not needed to organise"
        className="join-screen__code"
        autoCapitalize="characters"
        spellCheck={false}
        value={code}
        error={error}
        onChange={(event) => {
          setCode(cleanCode(event.target.value))
          setError('')
        }}
        onKeyDown={(event) => event.key === 'Enter' && enter(false)}
      />
      <div className="join-screen__roles">
        <button type="button" onClick={organise} disabled={creating}>
          <strong>Organiser</strong>
          {creating ? 'Creating your game…' : 'Set up the game and run it'}
        </button>
        <button type="button" onClick={() => enter(false)}>
          <strong>Player</strong>
          Join a team of up to two
        </button>
        <button type="button" onClick={() => enter(true)}>
          <strong>Spectator</strong>
          Watch the lifts and scores
        </button>
      </div>
    </Doors>
  )
}
