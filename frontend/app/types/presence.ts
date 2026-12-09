import type { Member } from './board'
import type { Command, Rect } from './canvas-object'

export interface Point {
  x: number
  y: number
}

// Someone else on the board, once per open tab. Positions are in canvas coordinates,
// so they mean the same spot on the board no matter how each person scrolled or zoomed.
export interface Peer {
  id: string
  user: Member
  cursor?: Point
  // The part of the board they see right now.
  view?: Rect
  selectedId?: string | null
}

export type PresenceChanges = Partial<Pick<Peer, 'cursor' | 'view' | 'selectedId'>>

// What goes over the live connection, in each direction.
export type ClientMessage = Command | { type: 'presence'; changes: PresenceChanges }
export type ServerMessage =
  | Command
  | { type: 'peers'; peers: Peer[] }
  | { type: 'join'; peer: Peer }
  | { type: 'leave'; id: string }
  | { type: 'presence'; id: string; changes: PresenceChanges }
