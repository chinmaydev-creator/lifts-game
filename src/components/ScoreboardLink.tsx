import './Button.css'
import { gameLink } from '../online/useGameUrl'

/** Opens the spectator view in a new tab, to put on a projector. */
export function ScoreboardLink({ code }: { code: string }) {
  return (
    <a
      className="button button--secondary"
      href={`${gameLink(code)}&watch`}
      target="_blank"
      rel="noreferrer"
    >
      Open scoreboard
    </a>
  )
}
