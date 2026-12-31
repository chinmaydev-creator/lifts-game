import { useState } from 'react'
import { CHALLENGES } from '../../game/challenges'
import { listNames } from '../../game/describeResult'
import { shuffle } from '../../game/questionBank'
import { RULES } from '../../game/rules'
import type { Challenge, Game } from '../../game/types'
import type { HostAction } from '../../online/useHostGame'
import { Button } from '../Button'
import { ChallengeTimer } from '../game/ChallengePanel'
import './ChallengeControls.css'

type ControlProps = { game: Game; run: (action: HostAction) => void }

/** Choosing a challenge. Nobody else sees it until it is shown to everyone. */
export function ChallengeChooser({
  game,
  run,
  onClose,
}: ControlProps & { onClose: () => void }) {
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
        onClose()
      }}
    >
      <h2>Choose a challenge</h2>
      <label className="challenge-controls__text">
        Use this one, or type your own
        <textarea
          rows={3}
          maxLength={200}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <fieldset className="challenge-controls__times">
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
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}

/** Running a challenge: start the timer, then say who did it. */
export function ChallengeControls({
  game,
  challenge,
  run,
}: ControlProps & { challenge: Challenge }) {
  const [did, setDid] = useState<string[]>([])
  const { phase } = challenge
  const winners = game.teams.filter(({ id }) => challenge.winners.includes(id))

  return (
    <section className="challenge-controls">
      <h2>Challenge for every team</h2>
      <h1>{challenge.text}</h1>
      <ChallengeTimer game={game} challenge={challenge} />

      {phase === 'ready' && (
        <div className="challenge-controls__buttons">
          <Button variant="primary" onClick={() => run({ type: 'startChallenge' })}>
            Start timer
          </Button>
          <Button onClick={() => run({ type: 'cancelChallenge' })}>Cancel challenge</Button>
        </div>
      )}
      {phase === 'running' && (
        <div className="challenge-controls__buttons">
          <Button variant="primary" onClick={() => run({ type: 'stopChallenge' })}>
            Stop and choose who did it
          </Button>
          <Button onClick={() => run({ type: 'cancelChallenge' })}>Cancel challenge</Button>
        </div>
      )}
      {phase === 'judging' && (
        <>
          <fieldset className="challenge-controls__teams">
            <legend>Who did it? Each gets {RULES.points.challenge} points.</legend>
            {game.teams.map(({ id, name }) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={did.includes(id)}
                  onChange={(event) =>
                    setDid(
                      event.target.checked ? [...did, id] : did.filter((old) => old !== id),
                    )
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
          <Button
            variant="primary"
            onClick={() => run({ type: 'judgeChallenge', teamIds: did })}
          >
            {did.length > 0 ? 'Give points' : 'Nobody did it'}
          </Button>
        </>
      )}
      {phase === 'done' && (
        <>
          <p role="status">
            {winners.length > 0
              ? `${listNames(winners.map(({ name }) => name))} did it. Up ${RULES.points.challenge} floors!`
              : 'Nobody managed it this time.'}
          </p>
          <Button variant="primary" onClick={() => run({ type: 'nextTurn' })}>
            Next team’s turn
          </Button>
        </>
      )}
    </section>
  )
}
