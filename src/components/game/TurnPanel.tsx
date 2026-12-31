import { useEffect, useState } from 'react'
import { describeOthers, describeResult } from '../../game/describeResult'
import { canGuess, categoriesOnOffer, challengesLeft } from '../../game/gameReducer'
import type { PublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import { isOnline, type PlayerAction, type Room } from '../../online/room'
import { sendAction } from '../../online/rooms'
import { useConnected } from '../../online/useConnected'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import { PointsLabel } from '../PointsLabel'
import { ActivateOptions } from './ActivateOptions'
import { CategoryStage } from './CategoryStage'
import { GuessStage } from './GuessStage'
import { OptionsStage } from './OptionsStage'
import { QuestionStage } from './QuestionStage'
import { TurnHeader } from './TurnHeader'
import './TurnPanel.css'

type TurnPanelProps = {
  code: string
  room: Room
  game: PublicGame
  uid?: string
}

/** What each stage needs to let a player act. */
export type StageProps = {
  disabled: boolean
  onSend: (type: PlayerAction['type'], value: string) => void
}

/** Allow another try if the organiser hasn't reacted after this long. */
const RETRY_AFTER = 4000

/** The current turn. Only the team whose turn it is gets the buttons. */
export function TurnPanel({ code, room, game, uid }: TurnPanelProps) {
  const { turn, pausedAt } = game
  const { phase, question } = turn
  const myTeamId = uid ? room.players?.[uid]?.teamId : undefined
  const myTurn = myTeamId === turn.teamId
  const guessing = myTeamId !== undefined && !myTurn
  const teamName = game.teams.find(({ id }) => id === turn.teamId)!.name
  const canTap =
    guessing && canGuess(turn) && !turn.guessed.includes(myTeamId)
  const paused = pausedAt !== null
  const connected = useConnected()
  const hostAway = connected && !isOnline(room, room.hostUid)

  // Kept here so a half-typed answer survives the end of the first 30 seconds.
  const [draft, setDraft] = useState('')
  const [sentIn, setSentIn] = useState('')
  const [error, setError] = useState('')
  const sending = sentIn === phase

  useEffect(() => {
    if (!sending) return
    const timer = setTimeout(() => {
      setSentIn('')
      setError('The organiser hasn’t got that yet. Try again.')
    }, RETRY_AFTER)
    return () => clearTimeout(timer)
  }, [sending])

  const send: StageProps['onSend'] = (type, value) => {
    setSentIn(phase)
    setError('')
    sendAction(code, { type, value, turn: turn.number }).catch(() => {
      setSentIn('')
      setError('That didn’t send. Check your internet and try again.')
    })
  }
  const stage: StageProps = { disabled: sending || paused || !connected, onSend: send }

  return (
    <section className="turn-panel">
      <TurnHeader room={room} game={game} />
      <div className="turn-panel__question">
        <Points game={game} guessing={guessing} />
        <h1>{question ? question.text : myTurn ? 'Pick a category' : 'Next question'}</h1>
        {phase === 'result' && (
          <>
            <p className="turn-panel__result" role="status">
              {guessing ? describeGuess(turn, myTeamId) : describeResult(turn)}
            </p>
            <p>
              {guessing && `${teamName}: ${describeResult(turn)} `}
              {describeOthers(
                game.teams.filter(({ id }) => id !== myTeamId),
                turn.othersMoved,
              )}
            </p>
            {turn.answer && <Fact label="Answer given" value={turn.answer} />}
            {question?.answer && (
              <Fact label="Correct answer" value={question.answer} />
            )}
          </>
        )}
        {/* While other teams can still tap, they don't see it. */}
        {(phase === 'marking' || (phase === 'others' && myTurn)) && turn.answer && (
          <Fact label={myTurn ? 'Your answer' : 'Their answer'} value={turn.answer} />
        )}
      </div>

      <div className="turn-panel__stage">
        {hostAway && (
          <p role="status">The organiser has lost connection. The game will wait.</p>
        )}
        {paused && !hostAway && <p role="status">The organiser has paused the game.</p>}
        {phase === 'marking' && <p role="status">The organiser is checking it.</p>}
        {phase === 'others' && myTurn && (
          <p role="status">The other teams have a few seconds left to answer.</p>
        )}
        {guessing && <GuessStage {...stage} game={game} myTeamId={myTeamId} />}
        {myTurn ? (
          <>
            {phase === 'category' && (
              <CategoryStage
                {...stage}
                categories={categoriesOnOffer(game)}
                challengesLeft={challengesLeft(game, turn.teamId)}
              />
            )}
            {(phase === 'question' || phase === 'keepGoing') && (
              <>
                <QuestionStage {...stage} draft={draft} onDraft={setDraft} />
                <ActivateOptions {...stage} game={game} />
              </>
            )}
            {phase === 'options' && question?.options && (
              <OptionsStage {...stage} options={question.options} />
            )}
          </>
        ) : canTap ? null : (
          <Watching room={room} game={game} myTeamId={myTeamId} />
        )}
        <p className="turn-panel__error" role="alert">
          {sending ? '' : error}
        </p>
      </div>
    </section>
  )
}

/** What a correct answer is worth, with the bonus counting down. */
function Points({ game, guessing }: { game: PublicGame; guessing: boolean }) {
  const { turn } = game
  const time = useGameTime(game)
  const { full, bonus, withOptions, others } = RULES.points
  if (guessing && canGuess(turn)) return <PointsLabel points={others} />
  if (['marking', 'others', 'result'].includes(turn.phase)) return null
  const bonusEnds = turn.phaseStartedAt + RULES.seconds.bonus * 1000
  return (
    <PointsLabel
      points={turn.phase === 'options' ? withOptions : full}
      bonus={
        turn.phase === 'question'
          ? { points: bonus, secondsLeft: secondsUntil(bonusEnds, time) }
          : undefined
      }
    />
  )
}

/** How this phone's team did when another team was answering. */
function describeGuess(turn: PublicGame['turn'], teamId: string): string {
  if (turn.outcome === 'skipped') return 'No points this time.'
  if (!turn.guessed.includes(teamId)) return 'No floors for your team.'
  const moved = turn.othersMoved[teamId]
  if (moved === undefined) return 'Your team got it wrong. No floors lost.'
  return `Your team got it! Up ${moved} ${moved === 1 ? 'floor' : 'floors'}.`
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p className="turn-panel__fact">
      {label} <strong>{value}</strong>
    </p>
  )
}

type WatchingProps = { room: Room; game: PublicGame; myTeamId?: string }

/** For everyone else: what the team is doing, and when it's your turn. */
function Watching({ room, game, myTeamId }: WatchingProps) {
  const { teams, turn } = game
  const current = teams.findIndex(({ id }) => id === turn.teamId)
  const mine = teams.findIndex(({ id }) => id === myTeamId)
  const turnsAway = (mine - current + teams.length) % teams.length
  const { name } = teams[current]

  const doing = {
    category: `${name} is picking a category.`,
    question: `${name} is answering.`,
    keepGoing: `${name} is still answering, without the options.`,
    options: `${name} is choosing from the options.`,
    challenge: '',
    marking: '',
    others: `${name} is done. The other teams have a few seconds left.`,
    result: '',
  }[turn.phase]

  return (
    <>
      {/* Players have buttons for these, once per team. */}
      {turn.question?.options && !myTeamId && (
        <ul className="turn-panel__options">
          {turn.question.options.map((option) => (
            <li key={option}>{option}</li>
          ))}
        </ul>
      )}
      {doing && <p role="status">{doing}</p>}
      {myTeamId && (turn.phase === 'question' || turn.phase === 'keepGoing') && (
        <p>
          If they reveal the options, your team can answer too, for {RULES.points.others}{' '}
          points.
        </p>
      )}
      {mine >= 0 && (
        <p className="turn-panel__yours">
          You’re in {room.teams[myTeamId!].name}.{' '}
          {turnsAway === 1 ? 'You’re next.' : `${turnsAway} turns to go.`}
        </p>
      )}
    </>
  )
}
