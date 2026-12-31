import { useState } from 'react'
import type { Game, Phase } from '../../game/types'
import type { HostAction } from '../../online/useHostGame'
import { Button } from '../Button'
import { ChallengeChooser } from './ChallengeControls'
import './OrganiserBar.css'

type OrganiserBarProps = { game: Game; run: (action: HostAction) => void }

const CAN_MARK: Phase[] = ['question', 'keepGoing', 'options', 'marking']

/** The organiser's buttons for the current turn. */
export function OrganiserBar({ game, run }: OrganiserBarProps) {
  const [choosing, setChoosing] = useState(false)
  const paused = game.pausedAt !== null
  const { phase, deadline } = game.turn

  if (phase === 'result') {
    if (choosing) {
      return (
        <ChallengeChooser game={game} run={run} onClose={() => setChoosing(false)} />
      )
    }
    return (
      <div className="organiser-bar">
        <Button
          variant="primary"
          className="organiser-bar__big"
          onClick={() => run({ type: 'nextTurn' })}
        >
          Next team’s turn
        </Button>
        <Button className="organiser-bar__big" onClick={() => setChoosing(true)}>
          Give a challenge
        </Button>
      </div>
    )
  }

  if (phase === 'others') {
    return (
      <div className="organiser-bar">
        <Button
          variant="primary"
          className="organiser-bar__big"
          disabled={paused}
          onClick={() => run({ type: 'closeGuesses' })}
        >
          Show the result now
        </Button>
        <Button
          className="organiser-bar__big"
          onClick={() => run({ type: paused ? 'resume' : 'pause' })}
        >
          {paused ? 'Resume' : 'Pause timer'}
        </Button>
      </div>
    )
  }

  const canMark = CAN_MARK.includes(phase) && !paused
  return (
    <div className="organiser-bar">
      <Button
        variant="primary"
        className="organiser-bar__big"
        disabled={!canMark}
        onClick={() => run({ type: 'markAnswer', correct: true })}
      >
        Correct
      </Button>
      <Button
        className="organiser-bar__big"
        disabled={!canMark}
        onClick={() => run({ type: 'markAnswer', correct: false })}
      >
        Wrong
      </Button>
      <Button
        disabled={deadline === null}
        onClick={() => run({ type: paused ? 'resume' : 'pause' })}
      >
        {paused ? 'Resume' : 'Pause timer'}
      </Button>
      <Button disabled={paused} onClick={() => run({ type: 'skipTurn' })}>
        Skip turn
      </Button>
    </div>
  )
}
