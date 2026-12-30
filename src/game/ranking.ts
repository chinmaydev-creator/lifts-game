import type { Team } from './types'

export type RankedTeam = Team & { rank: number }

/** Highest floor first. Teams on the same floor share a rank: 1, 2, 2, 4. */
export function rankTeams(teams: Team[]): RankedTeam[] {
  return teams
    .map((team) => ({
      ...team,
      rank: 1 + teams.filter((other) => other.floor > team.floor).length,
    }))
    .sort((a, b) => a.rank - b.rank)
}
