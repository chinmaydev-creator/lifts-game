import { useEffect, useState } from 'react'
import { describeResult } from '../../game/describeResult'
import { categoriesOnOffer } from '../../game/gameReducer'
import type { PublicGame } from '../../game/publicGame'
import { RULES } from '../../game/rules'
import { isOnline, type PlayerAction, type Room } from '../../online/room'
import { sendAction } from '../../online/rooms'
import { useConnected } from '../../online/useConnected'
import { secondsUntil, useGameTime } from '../../online/useServerTime'
import { PointsLabel } from '../PointsLabel'
import { ActivateOptions } from './ActivateOptions'
import { CategoryStage } from './CategoryStage'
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
        <Points game={game} />
        <h1>{question ? question.text : myTurn ? 'Pick a category' : 'Next question'}</h1>
        {phase === 'result' && (
          <>
            <p className="turn-panel__result" role="status">
              {describeResult(turn)}
            </p>
            {turn.answer && <Fact label="Answer given" value={turn.answer} />}
            {question?.answer && (
              <Fact label="Correct answer" value={question.answer} />
            )}
          </>
        )}
        {phase === 'marking' && turn.answer && (
          <Fact label={myTurn ? 'Your answer' : 'Their answer'} value={turn.answer} />
        )}
      </div>

      <div className="turn-panel__stage">
        {hostAway && (
          <p role="status">The organiser has lost connection. The game will wait.</p>
        )}
        {paused && !hostAway && <p role="status">The organiser has paused the game.</p>}
        {phase === 'marking' && <p role="status">The organiser is checking it.</p>}
        {myTurn ? (
          <>
            {phase === 'category' && (
              <CategoryStage {...stage} categories={categoriesOnOffer(game)} />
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
        ) : (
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
function Points({ game }: { game: PublicGame }) {
  const { turn } = game
  const time = useGameTime(game)
  if (turn.phase === 'marking' || turn.phase === 'result') return null
  const { full, bonus, withOptions } = RULES.points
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
    marking: '',
    result: '',
  }[turn.phase]

  return (
    <>
      {turn.question?.options && (
        <ul className="turn-panel__options">
          {turn.question.options.map((option) => (
            <li key={option}>{option}</li>
          ))}
        </ul>
      )}
      {doing && <p role="status">{doing}</p>}
      {mine >= 0 && (
        <p className="turn-panel__yours">
          You’re in {room.teams[myTeamId!].name}.{' '}
          {turnsAway === 1 ? 'You’re next.' : `${turnsAway} turns to go.`}
        </p>
      )}
    </>
  )
}
