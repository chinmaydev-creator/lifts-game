import type { Team, Turn } from './types'

/** How a turn ended, such as "Correct! Up 15 floors." */
export function describeResult({
  outcome,
  floorsMoved,
}: Pick<Turn, 'outcome' | 'floorsMoved'>): string {
  const moved = Math.abs(floorsMoved)
  const floors = `${moved} ${moved === 1 ? 'floor' : 'floors'}`
  if (outcome === 'skipped') return 'Turn skipped. The lift stays put.'
  if (outcome === 'correct') return `Correct! Up ${floors}.`
  const reason = outcome === 'timeout' ? 'Out of time.' : 'Wrong.'
  return moved ? `${reason} Down ${floors}.` : `${reason} The lift stays put.`
}

/** Which other teams got it too, or '' if none did. */
export function describeOthers(teams: Team[], othersMoved: Turn['othersMoved']): string {
  const names = teams.filter(({ id }) => id in othersMoved).map(({ name }) => name)
  return names.length > 0 ? `${listNames(names)} got it too.` : ''
}

/** "Owls", "Owls and Tigers" or "Owls, Tigers and Lions". */
export function listNames(names: string[]): string {
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : (names[0] ?? '')
}

/** How a challenge ended, such as "Challenge done! Up 15 floors." */
export function describeChallenge({
  outcome,
  floorsMoved,
}: Pick<Turn, 'outcome' | 'floorsMoved'>): string {
  if (outcome !== 'correct') return 'Not this time. The lift stays put.'
  return `Challenge done! Up ${floorsMoved} ${floorsMoved === 1 ? 'floor' : 'floors'}.`
}
