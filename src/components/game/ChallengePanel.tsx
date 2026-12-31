import { describeChallenge } from '../../game/describeResult'
import type { PublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import type { Challenge } from '../../game/types'
import type { Room } from '../../online/room'
import { PointsLabel } from '../PointsLabel'
import { TurnHeader } from './TurnHeader'
import './ChallengePanel.css'

type ChallengePanelProps = {
  room: Room
  game: PublicGame
  challenge: Challenge
  /** Whether this phone's team is doing it. */
  mine: boolean
}

/** One team's challenge, on phones and the scoreboard. Everyone can watch. */
export function ChallengePanel({ room, game, challenge, mine }: ChallengePanelProps) {
  const { turn, teams, pausedAt } = game
  const { name } = teams.find(({ id }) => id === turn.teamId)!
  const news = {
    choosing: 'The organiser is choosing the challenge.',
    ready: mine
      ? 'Get ready. The organiser starts the timer.'
      : `${name} is getting ready.`,
    running: mine
      ? 'Go! Show the organiser when you’ve done it.'
      : `Only ${name} plays this one. Cheer them on!`,
    judging: 'Time! The organiser is deciding.',
    done: '',
  }[challenge.phase]

  return (
    <section className="challenge-panel">
      <TurnHeader room={room} game={game} />
      <h2>{mine ? 'Your challenge' : `${name}’s challenge`}</h2>
      {challenge.text && <h1>{challenge.text}</h1>}
      {challenge.phase === 'done' ? (
        <p className="challenge-panel__news" role="status">
          {describeChallenge(turn)}
        </p>
      ) : (
        <>
          <PointsLabel points={RULES.points.challenge} />
          <p role="status">
            {pausedAt === null ? news : 'The organiser has paused the game.'}
          </p>
        </>
      )}
    </section>
  )
}
