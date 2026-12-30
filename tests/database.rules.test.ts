import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { get, ref, serverTimestamp, set, update } from 'firebase/database'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment
const ROOM = 'rooms/AB2CD'

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lifts',
    database: { rules: readFileSync('database.rules.json', 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearDatabase()
  await set(at('host', ROOM), newRoom('host'))
})

const at = (uid: string, path: string) =>
  ref(env.authenticatedContext(uid).database(), path)
const newRoom = (hostUid: string) => ({
  hostUid,
  createdAt: serverTimestamp(),
  winningFloor: 50,
  teams: {
    t1: { name: 'Team X', colour: 'coral' },
    t2: { name: 'Team Y', colour: 'yellow' },
  },
})
/** Everything written when `uid` takes a seat. */
const sit = (uid: string, teamId = 't1', seat = 's1') => ({
  [`players/${uid}`]: { name: 'Asha', teamId, seat },
  [`seats/${teamId}/${seat}`]: uid,
})
const join = (uid: string, teamId?: string, seat?: string) =>
  update(at(uid, ROOM), sit(uid, teamId, seat))

describe('rooms', () => {
  it('can be created by a signed-in organiser', () =>
    assertSucceeds(set(at('b', 'rooms/ZZZZZ'), newRoom('b'))))
  it('cannot be created for someone else', () =>
    assertFails(set(at('b', 'rooms/ZZZZZ'), newRoom('host'))))
  it('cannot be created with a bad code', () =>
    assertFails(set(at('b', 'rooms/hello'), newRoom('b'))))
  it('cannot replace a room, even your own', async () => {
    await assertFails(set(at('b', ROOM), newRoom('b')))
    await assertFails(set(at('host', ROOM), newRoom('host')))
  })
  it('cannot hold extra data', () =>
    assertFails(set(at('b', 'rooms/ZZZZZ'), { ...newRoom('b'), junk: 'x' })))
  it('can be read with the code, but not listed', async () => {
    await assertSucceeds(get(at('b', ROOM)))
    await assertFails(get(at('b', 'rooms')))
    await assertFails(get(ref(env.unauthenticatedContext().database(), ROOM)))
  })
  it('cannot have its settings changed by players', async () => {
    await assertFails(set(at('a', `${ROOM}/winningFloor`), 1))
    await assertFails(set(at('a', `${ROOM}/hostUid`), 'a'))
    await assertFails(set(at('a', `${ROOM}/teams/t1/name`), 'Mine'))
  })
})

describe('seats', () => {
  it('lets two players join a team', async () => {
    await assertSucceeds(join('a'))
    await assertSucceeds(join('b', 't1', 's2'))
  })
  it('has no third seat', () => assertFails(join('c', 't1', 's3')))
  it('cannot be taken from someone', async () => {
    await join('a')
    await assertFails(join('b'))
  })
  it('must match the player entry', async () => {
    await assertFails(set(at('a', `${ROOM}/seats/t1/s1`), 'a'))
    await assertFails(
      set(at('a', `${ROOM}/players/a`), { name: 'Asha', teamId: 't1', seat: 's1' }),
    )
  })
  it('cannot be two at once', async () => {
    await join('a')
    await assertFails(join('a', 't1', 's2'))
    await assertFails(join('a', 't2', 's1'))
  })
  it('can be swapped for one in another team', async () => {
    await join('a')
    await assertSucceeds(
      update(at('a', ROOM), { ...sit('a', 't2'), 'seats/t1/s1': null }),
    )
  })
  it('does not exist in unknown teams or rooms', async () => {
    await assertFails(join('a', 't5'))
    await assertFails(update(at('a', 'rooms/ZZZZZ'), sit('a')))
  })
  it('needs a name of 1 to 20 letters', async () => {
    for (const name of ['', '   ', 'x'.repeat(21)]) {
      await assertFails(
        update(at('a', ROOM), {
          ...sit('a'),
          'players/a': { name, teamId: 't1', seat: 's1' },
        }),
      )
    }
  })
})

describe('leaving', () => {
  const leave = { 'players/a': null, 'seats/t1/s1': null }
  beforeEach(() => join('a'))

  it('can be done by the player', () => assertSucceeds(update(at('a', ROOM), leave)))
  it('can be done by the organiser', () =>
    assertSucceeds(update(at('host', ROOM), leave)))
  it('cannot be forced by another player', () =>
    assertFails(update(at('b', ROOM), leave)))
  it('must clear both the seat and the player', async () => {
    await assertFails(set(at('a', `${ROOM}/players/a`), null))
    await assertFails(set(at('a', `${ROOM}/seats/t1/s1`), null))
  })
  it('does not let the organiser rename a player', () =>
    assertFails(set(at('host', `${ROOM}/players/a/name`), 'Bob')))
})
