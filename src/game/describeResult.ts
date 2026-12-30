import type { Turn } from './types'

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
