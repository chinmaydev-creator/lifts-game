import { useState } from 'react'
import { freeSeat, NAME_LENGTH, playersIn, type Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { TextField } from '../TextField'
import { Doors } from './Doors'
import './TeamPicker.css'

type TeamPickerProps = {
  room: Room
  onJoin: (teamId: string, name: string) => Promise<void>
  onBack: () => void
}

/** A player types their name, then taps a team with a free seat. */
export function TeamPicker({ room, onJoin, onBack }: TeamPickerProps) {
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState('')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  // Teams that were empty at the start aren't in the game.
  const teams = Object.entries(room.teams).filter(
    ([id]) => !room.game || room.game.teams.some((team) => team.id === id),
  )

  const join = async (teamId: string) => {
    if (name.trim() === '') {
      setNameError('Type your name first.')
      return
    }
    setJoining(true)
    setError('')
    try {
      await onJoin(teamId, name)
    } catch (problem) {
      setError(
        problem instanceof Error && problem.name === 'RoomError'
          ? problem.message
          : 'Could not join. Check your internet and try again.',
      )
      setJoining(false)
    }
  }

  return (
    <Doors>
      <h1>Pick your team</h1>
      <TextField
        label="Your name"
        maxLength={NAME_LENGTH}
        value={name}
        error={nameError}
        onChange={(event) => {
          setName(event.target.value)
          setNameError('')
        }}
      />
      <div className="team-picker__teams">
        {teams.map(([id, team]) => {
          const names = playersIn(room, id).map((player) => player.name)
          const full = !freeSeat(room, id)
          return (
            <button
              key={id}
              type="button"
              className="team-picker__team"
              style={teamTheme(team.colour)}
              disabled={full || joining}
              onClick={() => join(id)}
            >
              <strong>{team.name}</strong>
              <span>
                {names.length === 0 ? 'No players yet' : names.join(' and ')}
                {full && ' (full)'}
              </span>
            </button>
          )
        })}
      </div>
      <p className="team-picker__error" role="alert">
        {error}
      </p>
      <Button onClick={onBack}>Back</Button>
    </Doors>
  )
}
