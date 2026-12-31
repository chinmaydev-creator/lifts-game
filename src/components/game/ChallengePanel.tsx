import { listNames } from '../../game/describeResult'
import type { PublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import type { Challenge } from '../../game/types'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import { PointsLabel } from '../PointsLabel'
import './ChallengePanel.css'

type ChallengePanelProps = { game: PublicGame; challenge: Challenge }

/** A challenge for every team, on phones and the scoreboard. */
export function ChallengePanel({ game, challenge }: ChallengePanelProps) {
  const winners = game.teams
    .filter(({ id }) => challenge.winners.includes(id))
    .map(({ name }) => name)

  return (
    <section className="challenge-panel">
      <h2>Challenge for every team</h2>
      <h1>{challenge.text}</h1>
      {challenge.phase === 'done' ? (
        <p className="challenge-panel__news" role="status">
          {winners.length > 0
            ? `${listNames(winners)} did it. Up ${RULES.points.challenge} floors!`
            : 'Nobody managed it this time.'}
        </p>
      ) : (
        <>
          <PointsLabel points={RULES.points.challenge} />
          <ChallengeTimer game={game} challenge={challenge} />
          <p role="status">
            {
              {
                ready: 'Get ready. The organiser starts the timer.',
                running: 'Go! Show the organiser when you’ve done it.',
                judging: 'Time! The organiser is deciding who did it.',
              }[challenge.phase]
            }
          </p>
        </>
      )}
    </section>
  )
}

/** The seconds left, or how long it will be before it starts. */
export function ChallengeTimer({
  game,
  challenge,
}: {
  game: Parameters<typeof useGameTime>[0]
  challenge: Challenge
}) {
  const now = useGameTime(game)
  const { phase, seconds, startedAt, deadline } = challenge
  if (phase === 'judging' || phase === 'done') return null
  const left =
    deadline === null ? seconds : secondsUntil(deadline, Math.max(now, startedAt ?? 0))
  return (
    <p className="challenge-timer">
      <strong>{left}</strong> {deadline === null ? 'seconds' : 'seconds left'}
    </p>
  )
}
