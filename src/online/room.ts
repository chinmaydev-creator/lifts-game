import type { PublicGame } from '../game/publicGame'
import type { TeamColour } from '../theme/teamColours'

/** A game people can join with a code. This is what the database holds. */
export type Room = {
  hostUid: string
  createdAt: number
  winningFloor: number
  teams: Record<string, RoomTeam>
  /** By user id. Missing until someone joins. */
  players?: Record<string, RoomPlayer>
  /** Who sits where: team id, then seat, then user id. */
  seats?: Record<string, Partial<Record<Seat, string>>>
  /** Who is connected right now, by user id. */
  online?: Record<string, true>
  /** The last thing each player did, by user id. */
  actions?: Record<string, PlayerAction>
  /** Missing until the organiser starts. */
  game?: PublicGame
}

export type RoomTeam = { name: string; colour: TeamColour }
export type RoomPlayer = { name: string; teamId: string; seat: Seat }

/** A tap or answer from a phone. The organiser's browser decides if it counts. */
export type PlayerAction = {
  type:
    | 'chooseCategory'
    | 'takeChallenge'
    | 'submitAnswer'
    | 'activateOptions'
    | 'chooseOption'
    | 'guess'
  /** The category, answer or option. For the ones with no value, 'yes'. */
  value: string
  /** Which turn it was meant for, in case it arrives late. */
  turn: number
  /** Set by the server, so a phone can't pretend it was quicker. */
  sentAt: number
}

export const ANSWER_LENGTH = 100

/** Two seats per team. database.rules.json has the same limit. */
export const SEATS = ['s1', 's2'] as const
export type Seat = (typeof SEATS)[number]

export const NAME_LENGTH = 20
export const CODE_LENGTH = 5

/** No I, O, 0 or 1: they are easy to mix up when read from a screen. */
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
  return [...bytes].map((byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('')
}

/** Tidies a typed code: " ab-2cd" becomes "AB2CD". */
export function cleanCode(typed: string): string {
  return typed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)
}

export function isCode(code: string): boolean {
  return (
    code.length === CODE_LENGTH &&
    [...code].every((letter) => CODE_LETTERS.includes(letter))
  )
}

export function freeSeat(room: Room, teamId: string): Seat | undefined {
  return SEATS.find((seat) => !room.seats?.[teamId]?.[seat])
}

export function isOnline(room: Room, uid: string): boolean {
  return room.online?.[uid] === true
}

/** A team's players in seat order. */
export function playersIn(room: Room, teamId: string) {
  return SEATS.flatMap((seat) => {
    const uid = room.seats?.[teamId]?.[seat]
    const player = uid && room.players?.[uid]
    return uid && player
      ? [{ uid, name: player.name, online: isOnline(room, uid) }]
      : []
  })
}
