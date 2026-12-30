import type { PublicGame } from '../../game/publicGame'
import { rankTeams, type RankedTeam } from '../../game/ranking'
import { playersIn, type Room } from '../../online/room'
import { teamTheme } from '../../theme/teamColours'
import { Button } from '../Button'
import { Building } from '../building/Building'
import './RankingScreen.css'

type RankingScreenProps = {
  game: Pick<PublicGame, 'teams' | 'winningFloor' | 'triviaCredit'>
  room: Room
  /** Only the organiser can start another game. */
  onNewGame?: () => void
}

/** The end of the game: the final lifts and every team in order. */
export function RankingScreen({ game, room, onNewGame }: RankingScreenProps) {
  const ranked = rankTeams(game.teams)
  const winners = ranked.filter(({ rank }) => rank === 1)

  return (
    <main className="ranking-screen" style={teamTheme(winners[0].colour)}>
      <Building
        teams={game.teams}
        winningFloor={game.winningFloor}
        activeTeamId={winners.length === 1 ? winners[0].id : undefined}
        rideFromGround
      />
      <section className="ranking-screen__panel">
        <h1>{headline(winners, game.winningFloor)}</h1>
        <ol className="ranking-screen__list">
          {ranked.map((team) => (
            <li key={team.id} style={teamTheme(team.colour)}>
              <span className="ranking-screen__rank">{team.rank}</span>
              <span className="ranking-screen__swatch" aria-hidden="true" />
              <div>
                <strong>{team.name}</strong>
                <p>
                  {playersIn(room, team.id)
                    .map((player) => player.name)
                    .join(' and ')}
                </p>
              </div>
              <span>Floor {team.floor}</span>
            </li>
          ))}
        </ol>
        {onNewGame && (
          <Button variant="primary" onClick={onNewGame}>
            New game
          </Button>
        )}
        {game.triviaCredit && (
          <p className="ranking-screen__credit">
            Some questions are from{' '}
            <a href="https://opentdb.com" target="_blank" rel="noreferrer">
              Open Trivia Database
            </a>
            ,{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
            .
          </p>
        )}
      </section>
    </main>
  )
}

function headline(winners: RankedTeam[], winningFloor: number): string {
  if (winners.length > 1) {
    const names = winners.map(({ name }) => name)
    return `It’s a tie: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  }
  const [{ name, floor }] = winners
  return floor === winningFloor ? `${name} reached the top` : `${name} finished highest`
}
