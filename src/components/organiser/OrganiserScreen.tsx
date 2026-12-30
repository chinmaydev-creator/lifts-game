import { pointsNow } from '../../game/gameReducer'
import { rankTeams } from '../../game/ranking'
import { RULES } from '../../game/rules'
import type { Game } from '../../game/types'
import type { Room } from '../../online/room'
import { useHostGame } from '../../online/useHostGame'
import { secondsUntil, useServerTime } from '../../online/useServerTime'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { PointsLabel } from '../PointsLabel'
import { OrganiserBar } from './OrganiserBar'
import { TeamList } from './TeamList'
import './OrganiserScreen.css'

type OrganiserScreenProps = { code: string; room: Room; onNewGame: () => void }

/** Where the organiser runs the game. It shows the correct answer. */
export function OrganiserScreen({ code, room, onNewGame }: OrganiserScreenProps) {
  const { game, error, run } = useHostGame(code)

  if (!game) {
    return <main className="organiser-screen">{error || 'Loading the game…'}</main>
  }

  const { turn } = game
  const team = game.teams.find(({ id }) => id === turn.teamId)!
  const finished = game.status === 'finished'
  const winners = rankTeams(game.teams).filter(({ rank }) => rank === 1)

  return (
    <main
      className="organiser-screen"
      style={teamTheme(finished ? winners[0].colour : team.colour)}
    >
      <section className="organiser-screen__turn">
        {finished ? (
          <>
            <h1>
              {winners.length === 1
                ? `${winners[0].name} wins!`
                : `It’s a tie: ${winners.map(({ name }) => name).join(', ')}`}
            </h1>
            <Button variant="primary" onClick={onNewGame}>
              New game
            </Button>
          </>
        ) : (
          <>
            <TurnHeader game={game} teamName={team.name} />
            <TurnDetails game={game} teamName={team.name} />
            <OrganiserBar game={game} run={run} />
          </>
        )}
        <p className="organiser-screen__error" role="alert">
          {error}
        </p>
      </section>

      <aside className="organiser-screen__side">
        <h2>{finished ? 'Final ranking' : 'Turn order'}</h2>
        <TeamList game={game} room={room} />
        {!finished && (
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm('End the game for everyone?')) run({ type: 'endGame' })
            }}
          >
            End game and show ranking
          </Button>
        )}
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
  const now = useServerTime()
  const time = pausedAt ?? now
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
      {turn.answer && (
        <p>
          Their answer <strong>{turn.answer}</strong>
        </p>
      )}
    </div>
  )
}

/** What is happening now, in one sentence. */
function describe({ turn }: Game, teamName: string): string {
  switch (turn.phase) {
    case 'category':
      return `${teamName} is choosing a category.`
    case 'question':
      return `${turn.question?.category}. Waiting for their answer.`
    case 'reveal':
      return 'They can choose to see the options.'
    case 'keepGoing':
      return 'They’re answering without the options.'
    case 'options':
      return 'They can see the options.'
    case 'marking':
      return 'They’ve answered. Is it right?'
    case 'result': {
      const moved = Math.abs(turn.floorsMoved)
      const floors = `${moved} ${moved === 1 ? 'floor' : 'floors'}`
      if (turn.outcome === 'skipped') return 'Turn skipped. The lift stays put.'
      if (turn.outcome === 'correct') return `Correct! Up ${floors}.`
      const reason = turn.outcome === 'timeout' ? 'Out of time.' : 'Wrong.'
      return moved ? `${reason} Down ${floors}.` : `${reason} The lift stays put.`
    }
  }
}
