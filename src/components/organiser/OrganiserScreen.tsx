import { useState } from 'react'
import { pointsNow } from '../../game/gameReducer'
import { describeOthers, describeResult, listNames } from '../../game/describeResult'
import { toPublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import type { Game } from '../../game/types'
import type { Room } from '../../online/room'
import { useHostGame } from '../../online/useHostGame'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { PointsLabel } from '../PointsLabel'
import { RankingScreen } from '../ranking/RankingScreen'
import { ScoreboardLink } from '../ScoreboardLink'
import { ChallengeControls } from './ChallengeControls'
import { OrganiserBar } from './OrganiserBar'
import { TeamList } from './TeamList'
import './OrganiserScreen.css'

type OrganiserScreenProps = {
  code: string
  room: Room
  onNewGame: () => void
  onRemove: (uid: string) => Promise<void>
}

/** Where the organiser runs the game. It shows the correct answer. */
export function OrganiserScreen({
  code,
  room,
  onNewGame,
  onRemove,
}: OrganiserScreenProps) {
  const [removeError, setRemoveError] = useState('')
  const { game, error, run } = useHostGame(code, room)

  if (!game) {
    return <main className="organiser-screen">{error || 'Loading the game…'}</main>
  }

  if (game.status === 'finished') {
    return <RankingScreen game={toPublicGame(game)} room={room} onNewGame={onNewGame} />
  }

  const { turn } = game
  const team = game.teams.find(({ id }) => id === turn.teamId)!

  return (
    <main className="organiser-screen" style={teamTheme(team.colour)}>
      <section className="organiser-screen__turn">
        {game.challenge ? (
          <ChallengeControls
            game={game}
            challenge={game.challenge}
            teamName={team.name}
            run={run}
          />
        ) : (
          <>
            <TurnHeader game={game} teamName={team.name} />
            <TurnDetails game={game} teamName={team.name} />
            <OrganiserBar game={game} run={run} />
          </>
        )}
        <p className="organiser-screen__error" role="alert">
          {error || removeError}
        </p>
      </section>

      <aside className="organiser-screen__side">
        <h2>Turn order</h2>
        <TeamList
          game={game}
          room={room}
          onRemove={(uid) =>
            onRemove(uid).then(
              () => setRemoveError(''),
              () => setRemoveError('Could not remove that player. Try again.'),
            )
          }
        />
        <ScoreboardLink code={code} />
        <Button
          variant="outline"
          onClick={() => {
            if (window.confirm('End the game for everyone?')) run({ type: 'endGame' })
          }}
        >
          End game and show ranking
        </Button>
        <p className="organiser-screen__code">
          Game code <strong>{code}</strong>
        </p>
      </aside>
    </main>
  )
}

type TurnProps = { game: Game; teamName: string }

function TurnHeader({ game, teamName }: TurnProps) {
  const { turn, pausedAt } = game
  const time = useGameTime(game)
  const points = pointsNow(turn, time)
  const bonusLeft =
    turn.phase === 'question'
      ? secondsUntil(turn.phaseStartedAt + RULES.seconds.bonus * 1000, time)
      : 0

  return (
    <header className="organiser-screen__header">
      <div>
        <h1>{teamName}</h1>
        {turn.phase === 'marking' ? (
          <PointsLabel points={points} />
        ) : (
          points > 0 && (
            <PointsLabel
              points={turn.phase === 'question' ? RULES.points.full : points}
              bonus={{ points: RULES.points.bonus, secondsLeft: bonusLeft }}
            />
          )
        )}
      </div>
      {turn.deadline !== null && (
        <p className="organiser-screen__timer">
          <strong>{secondsUntil(turn.deadline, time)}</strong>{' '}
          {pausedAt === null ? 'seconds left' : 'seconds left, paused'}
        </p>
      )}
    </header>
  )
}

function TurnDetails({ game, teamName }: TurnProps) {
  const { turn } = game
  const guessed = game.teams.filter(({ id }) => id in turn.guesses).map(({ name }) => name)
  return (
    <div className="organiser-screen__details">
      <p className="organiser-screen__status" role="status">
        {describe(game, teamName)}
      </p>
      {turn.question && (
        <>
          <h2>{turn.question.text}</h2>
          <p>
            Correct answer <strong>{turn.question.answer}</strong>
          </p>
        </>
      )}
      {guessed.length > 0 && turn.phase !== 'result' && (
        <p>{listNames(guessed)} answered too.</p>
      )}
      {turn.answer && (
        <p>
          Their answer <strong>{turn.answer}</strong>
        </p>
      )}
    </div>
  )
}

/** What is happening now, in one sentence. */
function describe({ turn, teams }: Game, teamName: string): string {
  switch (turn.phase) {
    case 'category':
      return `${teamName} is choosing a category or a challenge.`
    case 'question':
      return `${turn.question?.category}, ${turn.question?.level ?? 'medium'}. Waiting for their answer.`
    case 'keepGoing':
      return 'They’re answering without the options.'
    case 'options':
      return 'Everyone can see the options.'
    case 'marking':
      return 'They’ve answered. Is it right?'
    case 'challenge': // shown by ChallengeControls
      return ''
    case 'result':
      return `${describeResult(turn)} ${describeOthers(teams, turn.othersMoved)}`.trim()
    case 'others':
      return `${teamName} got it ${turn.outcome === 'correct' ? 'right' : 'wrong'}. Waiting for the other teams.`
  }
}
