import { useState, type ReactNode } from 'react'
import { CHALLENGES } from '../../game/challenges'
import { describeChallenge } from '../../game/describeResult'
import { shuffle } from '../../game/questionBank'
import { RULES } from '../../game/rules'
import type { Challenge, Game } from '../../game/types'
import type { HostAction } from '../../online/useHostGame'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import { Button } from '../Button'
import './ChallengeControls.css'

type ControlProps = {
  game: Game
  challenge: Challenge
  teamName: string
  run: (action: HostAction) => void
}

/** Running a team's challenge: pick it, start the timer, say if they did it. */
export function ChallengeControls({ game, challenge, teamName, run }: ControlProps) {
  const { phase } = challenge
  const paused = game.pausedAt !== null
  const cancel = (
    <Button disabled={paused} onClick={() => run({ type: 'cancelChallenge' })}>
      Cancel challenge
    </Button>
  )

  return (
    <section className="challenge-controls">
      <h2>{teamName}’s challenge</h2>
      {phase === 'choosing' ? (
        <Chooser game={game} run={run} cancel={cancel} />
      ) : (
        <>
          <h1>{challenge.text}</h1>
          <Timer game={game} challenge={challenge} />
        </>
      )}

      {phase === 'ready' && (
        <div className="challenge-controls__buttons">
          <Button variant="primary" onClick={() => run({ type: 'startChallenge' })}>
            Start timer
          </Button>
          {cancel}
        </div>
      )}
      {phase === 'running' && (
        <div className="challenge-controls__buttons">
          <Button
            variant="primary"
            disabled={paused}
            onClick={() => run({ type: 'stopChallenge' })}
          >
            Stop the timer
          </Button>
          <Button onClick={() => run({ type: paused ? 'resume' : 'pause' })}>
            {paused ? 'Resume' : 'Pause timer'}
          </Button>
          {cancel}
        </div>
      )}
      {phase === 'judging' && (
        <>
          <p role="status">Did {teamName} do it?</p>
          <div className="challenge-controls__buttons challenge-controls__buttons--pair">
            <Button
              variant="primary"
              onClick={() => run({ type: 'judgeChallenge', done: true })}
            >
              Yes, {RULES.points.challenge} points
            </Button>
            <Button onClick={() => run({ type: 'judgeChallenge', done: false })}>No</Button>
          </div>
        </>
      )}
      {phase === 'done' && (
        <>
          <p role="status">{describeChallenge(game.turn)}</p>
          <Button variant="primary" onClick={() => run({ type: 'nextTurn' })}>
            Next team’s turn
          </Button>
        </>
      )}
    </section>
  )
}

/** Nobody else sees the challenge until it is shown to everyone. */
function Chooser({
  game,
  run,
  cancel,
}: Pick<ControlProps, 'game' | 'run'> & { cancel: ReactNode }) {
  const [list] = useState(() => {
    const unused = CHALLENGES.filter((text) => !game.challengesDone.includes(text))
    return shuffle(unused.length > 0 ? unused : CHALLENGES)
  })
  const [place, setPlace] = useState(0)
  const [text, setText] = useState(list[0])
  const [seconds, setSeconds] = useState<number>(RULES.challengeSeconds[0])

  const another = () => {
    const next = (place + 1) % list.length
    setPlace(next)
    setText(list[next])
  }

  return (
    <form
      className="challenge-controls"
      onSubmit={(event) => {
        event.preventDefault()
        run({ type: 'showChallenge', text, seconds })
      }}
    >
      <label className="challenge-controls__text">
        Use this challenge, or type your own
        <textarea
          rows={3}
          maxLength={200}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <fieldset>
        <legend>Seconds</legend>
        {[...RULES.challengeSeconds].sort((a, b) => a - b).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="seconds"
              checked={seconds === option}
              onChange={() => setSeconds(option)}
            />
            {option}
          </label>
        ))}
      </fieldset>
      <div className="challenge-controls__buttons">
        <Button type="submit" variant="primary" disabled={!text.trim()}>
          Show to everyone
        </Button>
        <Button onClick={another}>Another one</Button>
        {cancel}
      </div>
    </form>
  )
}

function Timer({ game, challenge }: Pick<ControlProps, 'game' | 'challenge'>) {
  const now = useGameTime(game)
  const { deadline } = game.turn
  if (challenge.phase !== 'ready' && challenge.phase !== 'running') return null
  return (
    <p className="challenge-controls__timer">
      <strong>{deadline === null ? challenge.seconds : secondsUntil(deadline, now)}</strong>{' '}
      {deadline === null ? 'seconds' : 'seconds left'}
      {game.pausedAt !== null && ', paused'}
    </p>
  )
}
