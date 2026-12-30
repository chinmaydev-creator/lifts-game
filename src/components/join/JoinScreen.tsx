import { useState } from 'react'
import { cleanCode, isCode } from '../../online/room'
import { TextField } from '../TextField'
import { Doors } from './Doors'
import { HomeLift } from './HomeLift'
import './JoinScreen.css'

/** Where the two lifts beside the title stop. They pass each other. */
const LEFT_STOPS = [6, 21, 12, 27]
const RIGHT_STOPS = [23, 9, 26, 3]

type JoinScreenProps = {
  /** A code to start with, when it came from a link. */
  initialCode?: string
  error?: string
  onOrganise: () => void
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

  return (
    <Doors>
      <HomeLift side="left" stops={LEFT_STOPS} />
      <HomeLift side="right" stops={RIGHT_STOPS} />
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
        <button type="button" onClick={onOrganise}>
          <strong>Organiser</strong>
          Set up the game and run it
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
