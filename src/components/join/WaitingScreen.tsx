import { useState } from 'react'
import { playersIn, type Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { Lift } from '../building/Lift'
import './WaitingScreen.css'

type WaitingScreenProps = {
  room: Room
  uid: string
  onLeave: () => Promise<void>
}

/** What a player sees after joining, until the game starts. */
export function WaitingScreen({ room, uid, onLeave }: WaitingScreenProps) {
  const [error, setError] = useState('')
  const { teamId } = room.players![uid]
  const team = room.teams[teamId]
  const partner = playersIn(room, teamId).find((player) => player.uid !== uid)

  return (
    <main className="waiting-screen" style={teamTheme(team.colour)}>
      <div className="waiting-screen__lift" aria-hidden="true">
        <Lift floor={0} doorsOpen />
      </div>
      <h1>You’re in {team.name}</h1>
      <p>
        {partner
          ? `You’re playing with ${partner.name}.`
          : 'One more player can join your team.'}
      </p>
      <p className="waiting-screen__status">Waiting for the organiser to start.</p>
      <Button
        onClick={() =>
          onLeave().catch(() =>
            setError('Could not leave the team. Check your internet and try again.'),
          )
        }
      >
        Change team
      </Button>
      <p role="alert">{error}</p>
    </main>
  )
}
