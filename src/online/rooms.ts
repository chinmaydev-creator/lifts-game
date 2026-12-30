/**
 * The only file that talks to Firebase. To use another service, rewrite this
 * file and keep the same functions.
 */
import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
} from 'firebase/auth'
import {
  connectDatabaseEmulator,
  get,
  getDatabase,
  onDisconnect,
  onValue,
  ref,
  serverTimestamp,
  set,
  update,
} from 'firebase/database'
import { toPublicGame } from '../game/publicGame'
import type { Game, Question } from '../game/types'
import { freeSeat, isCode, newCode, type PlayerAction, type Room } from './room'

const env = import.meta.env
const useEmulator = !env.VITE_FIREBASE_DATABASE_URL

const app = initializeApp(
  useEmulator
    ? {
        apiKey: 'demo',
        projectId: 'demo-lifts',
        databaseURL: 'https://demo-lifts-default-rtdb.firebaseio.com',
      }
    : {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        databaseURL: env.VITE_FIREBASE_DATABASE_URL,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      },
)
const auth = getAuth(app)
const db = getDatabase(app)

if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectDatabaseEmulator(db, '127.0.0.1', 9000)
}

let clockOffset = 0
onValue(ref(db, '.info/serverTimeOffset'), (snapshot) => {
  clockOffset = snapshot.val() ?? 0
})

/** The time on the server, so every device agrees when a turn ends. */
export function serverNow(): number {
  return Date.now() + clockOffset
}

/** A problem to show to the person, in plain words. */
export class RoomError extends Error {
  name = 'RoomError'
}

let signingIn: Promise<string> | undefined

/**
 * Gives this browser a private id without asking for an account. The browser
 * remembers it, so a refresh keeps your seat or your game.
 */
export function signIn(): Promise<string> {
  signingIn ??= new Promise<string>((resolve, reject) => {
    const stop = onAuthStateChanged(
      auth,
      (user) => {
        if (user) {
          stop()
          resolve(user.uid)
        } else {
          signInAnonymously(auth).catch(reject)
        }
      },
      reject,
    )
  }).catch((error) => {
    signingIn = undefined // let the next call try again
    throw error
  })
  return signingIn
}

export type NewRoom = Pick<Room, 'teams' | 'winningFloor'> & {
  questions: Question[]
}

/** Creates a room with this browser as the organiser, and returns its code. */
export async function createRoom({ questions, ...room }: NewRoom): Promise<string> {
  const hostUid = await signIn()
  // The database refuses a code that is already taken, so try another.
  for (let attempt = 1; ; attempt++) {
    const code = newCode()
    try {
      await update(ref(db), {
        [`rooms/${code}`]: { ...room, hostUid, createdAt: serverTimestamp() },
        [`secrets/${code}/questions`]: JSON.stringify(questions),
      })
      return code
    } catch (error) {
      if (attempt === 3) throw error
    }
  }
}

/** Calls onChange now and after every change. null means no such room. */
export function watchRoom(
  code: string,
  onChange: (room: Room | null) => void,
  onError: (error: Error) => void,
): () => void {
  let latest: Room | null | undefined
  const show = () => {
    if (latest !== undefined) onChange(latest)
  }
  const stop = onValue(
    ref(db, `rooms/${code}`),
    (snapshot) => {
      latest = readRoom(snapshot.val())
      if (unconfirmed === 0) show()
    },
    onError,
  )
  watchers.add(show)
  return () => {
    watchers.delete(show)
    stop()
  }
}

/**
 * Firebase reports our own changes before the server accepts them. Two people
 * tapping the last seat would both see "You're in". So watchers wait until the
 * server has answered.
 */
const watchers = new Set<() => void>()
let unconfirmed = 0

async function save(path: string, changes: Record<string, unknown>) {
  unconfirmed++
  try {
    await update(ref(db, path), changes)
  } finally {
    unconfirmed--
    if (unconfirmed === 0) watchers.forEach((show) => show())
  }
}

/** Games are stored as text, because Firebase drops nulls and empty lists. */
function readRoom(saved: (Omit<Room, 'game'> & { game?: string }) | null): Room | null {
  return saved && { ...saved, game: saved.game && JSON.parse(saved.game) }
}

/** Joins a team, or moves to it from another one. */
export async function joinTeam(code: string, teamId: string, name: string) {
  const uid = await signIn()
  if (!isCode(code)) throw new RoomError('That game code is not right.')
  // Someone may take the seat first, so look again and try the other one.
  for (let attempt = 1; ; attempt++) {
    const room: Room | null = readRoom(
      (await get(ref(db, `rooms/${code}`))).val(),
    )
    if (!room) throw new RoomError('That game no longer exists.')

    const old = room.players?.[uid]
    const seat = old?.teamId === teamId ? old.seat : freeSeat(room, teamId)
    if (!seat) {
      throw new RoomError(`${room.teams[teamId].name} is full. Pick another team.`)
    }
    const changes: Record<string, unknown> = {
      [`players/${uid}`]: { name: name.trim(), teamId, seat },
      [`seats/${teamId}/${seat}`]: uid,
      [`online/${uid}`]: true,
    }
    if (old && old.teamId !== teamId) {
      changes[`seats/${old.teamId}/${old.seat}`] = null
    }
    try {
      await save(`rooms/${code}`, changes)
      return
    } catch (error) {
      if (attempt === 3) throw error
    }
  }
}

/** Empties a player's seat: your own, or anyone's if you are the organiser. */
export async function removePlayer(code: string, room: Room, uid: string) {
  const player = room.players?.[uid]
  if (!player) return
  await save(`rooms/${code}`, {
    [`players/${uid}`]: null,
    [`seats/${player.teamId}/${player.seat}`]: null,
  })
}

/** Sends a player's tap or answer to the organiser. */
export async function sendAction(code: string, action: Omit<PlayerAction, 'sentAt'>) {
  const uid = await signIn()
  await save(`rooms/${code}/actions`, {
    [uid]: { ...action, sentAt: serverTimestamp() },
  })
}

/** Calls onChange with false when the connection drops, and true when it's back. */
export function watchConnection(onChange: (connected: boolean) => void): () => void {
  return onValue(ref(db, '.info/connected'), (snapshot) =>
    onChange(snapshot.val() === true),
  )
}

/** Shows others that this player or organiser is connected. */
export function showOnline(code: string, uid: string): () => void {
  const mine = ref(db, `rooms/${code}/online/${uid}`)
  let connected = false
  let stopped = false
  const show = () => {
    if (connected && !stopped) set(mine, true).catch(() => (stopped = true))
  }
  const stopConnection = watchConnection((now) => {
    connected = now
    // The server clears it when we drop off. Needed again after each drop.
    if (connected) onDisconnect(mine).remove()
    show()
  })
  // Closing a second tab clears it for this one too, so put it back.
  const stopMine = onValue(mine, (snapshot) => {
    if (!snapshot.exists()) show()
  })
  return () => {
    stopped = true
    stopConnection()
    stopMine()
    set(mine, null).catch(() => {})
  }
}

/** What only the organiser can read: the questions and the whole game. */
export async function loadSecrets(code: string) {
  const saved = (await get(ref(db, `secrets/${code}`))).val()
  const questions: Question[] = JSON.parse(saved.questions)
  const game: Game | null = saved.state && { ...JSON.parse(saved.state), questions }
  return { questions, game, closedAt: saved.closedAt as number | undefined }
}

/** Saves the whole game privately, and the part everyone may see. */
export async function saveGame(code: string, game: Game) {
  const { questions: _saved, ...state } = game
  await save('/', {
    [`secrets/${code}/state`]: JSON.stringify(state),
    [`rooms/${code}/game`]: JSON.stringify(toPublicGame(game)),
  })
}

/** Has the server note the time if the organiser's browser goes away. */
export function noteWhenClosed(code: string): () => void {
  const closedAt = ref(db, `secrets/${code}/closedAt`)
  // Runs again after every reconnection, as each note is used only once.
  return onValue(ref(db, '.info/connected'), (snapshot) => {
    if (snapshot.val()) onDisconnect(closedAt).set(serverTimestamp())
  })
}
