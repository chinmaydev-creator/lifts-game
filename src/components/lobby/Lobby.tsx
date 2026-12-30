import { useState } from 'react'
import { gameLink } from '../../online/useGameUrl'
import { playersIn, SEATS, type Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { Building } from '../building/Building'
import './Lobby.css'

type LobbyProps = {
  code: string
  room: Room
  /** Only the organiser can remove players. Leave out for spectators. */
  onRemove?: (uid: string) => Promise<void>
}

/** Shows the game code and who has joined, before the game starts. */
export function Lobby({ code, room, onRemove }: LobbyProps) {
  const [message, setMessage] = useState('')
  const teams = Object.entries(room.teams).map(([id, team]) => ({ id, ...team }))
  const joined = Object.keys(room.players ?? {}).length

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(gameLink(code))
      setMessage('Link copied.')
    } catch {
      setMessage(`Copy this link: ${gameLink(code)}`)
    }
  }

  const remove = async (uid: string) => {
    try {
      await onRemove?.(uid)
      setMessage('')
    } catch {
      setMessage('Could not remove that player. Check your internet and try again.')
    }
  }

  return (
    <main className="lobby">
      <Building
        teams={teams.map((team) => ({ ...team, floor: 0 }))}
        winningFloor={room.winningFloor}
      />
      <section className="lobby__panel">
        <h1 className="lobby__heading">Game code</h1>
        <p className="lobby__code" aria-label={[...code].join(' ')}>
          {code}
        </p>
        <div className="lobby__share">
          <Button onClick={copyLink}>Copy link to join</Button>
          <p role="status">{message}</p>
        </div>

        <h2>
          {joined === 0
            ? 'Waiting for players'
            : `${joined} ${joined === 1 ? 'player' : 'players'} joined`}
        </h2>
        <ul className="lobby__teams">
          {teams.map((team) => {
            const players = playersIn(room, team.id)
            return (
              <li key={team.id} className="lobby__team" style={teamTheme(team.colour)}>
                <h3>{team.name}</h3>
                {players.map((player) => (
                  <p key={player.uid} className="lobby__player">
                    <span>{player.name}</span>
                    {onRemove && (
                      <button
                        type="button"
                        aria-label={`Remove ${player.name}`}
                        onClick={() => remove(player.uid)}
                      >
                        Remove
                      </button>
                    )}
                  </p>
                ))}
                {SEATS.slice(players.length).map((seat) => (
                  <p key={seat} className="lobby__empty">
                    Free seat
                  </p>
                ))}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
