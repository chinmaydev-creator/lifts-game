import type { CSSProperties } from 'react'
import type { PublicGame } from '../../game/publicGame'
import type { Level } from '../../game/types'
import { playersIn, type Room } from '../../online/room'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import './TurnHeader.css'

/** "Hard question" */
const levelName = (level: Level) => `${level[0].toUpperCase()}${level.slice(1)} question`

/** The team, its players, and the countdown with a bar. */
export function TurnHeader({ room, game }: { room: Room; game: PublicGame }) {
  const time = useGameTime(game)
  const { teamId, deadline, phaseStartedAt } = game.turn
  const team = game.teams.find(({ id }) => id === teamId)!
  const left =
    deadline === null
      ? 0
      : Math.min(Math.max((deadline - time) / (deadline - phaseStartedAt), 0), 1)

  return (
    <header className="turn-header">
      <div>
        <h2>{team.name}</h2>
        <p>
          {playersIn(room, teamId)
            .map((player) => player.name)
            .join(' and ')}
          {game.turn.question && ` · ${levelName(game.turn.question.level)}`}
        </p>
      </div>
      {deadline !== null && (
        <>
          <p className="turn-header__seconds">
            {secondsUntil(deadline, time)}
            <span className="visually-hidden"> seconds left</span>
          </p>
          <div className="turn-header__bar" aria-hidden="true">
            <div style={{ '--left': left } as CSSProperties} />
          </div>
        </>
      )}
    </header>
  )
}
