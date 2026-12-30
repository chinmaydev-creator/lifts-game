import { expect, it } from 'vitest'
import { cleanCode, freeSeat, isCode, newCode, playersIn, type Room } from './room'

const room: Room = {
  hostUid: 'host',
  createdAt: 0,
  winningFloor: 50,
  teams: { t1: { name: 'Team X', colour: 'coral' }, t2: { name: 'Team Y', colour: 'yellow' } },
  players: { a: { name: 'Asha', teamId: 't1', seat: 's2' } },
  seats: { t1: { s2: 'a' } },
}

it('makes codes that are valid', () => {
  for (let i = 0; i < 500; i++) expect(isCode(newCode())).toBe(true)
})

it('tidies typed codes', () => {
  expect(cleanCode(' ab-2cd9')).toBe('AB2CD')
  expect(isCode('AB2C')).toBe(false)
  expect(isCode('AB0CD')).toBe(false)
})

it('finds free seats and players', () => {
  expect(freeSeat(room, 't1')).toBe('s1')
  expect(freeSeat({ ...room, seats: { t1: { s1: 'b', s2: 'a' } } }, 't1')).toBeUndefined()
  expect(playersIn(room, 't1')).toEqual([{ uid: 'a', name: 'Asha', online: false }])
  expect(playersIn(room, 't2')).toEqual([])
})
