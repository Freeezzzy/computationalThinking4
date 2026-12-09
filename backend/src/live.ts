import { randomUUID } from 'node:crypto'
import type { Context } from 'hono'
import type { WSContext, WSEvents } from 'hono/ws'
import type { Env } from './middleware.js'
import { type BoardObject, deleteObject, insertObject, type Member, updateObject } from './storage.js'

// A command describes one change to the objects of a board.
// Whoever makes the change applies it right away and sends it here;
// the backend passes it on to everyone else on the board and saves it.
type Command =
  | { type: 'create'; object: BoardObject }
  | { type: 'update'; id: string; changes: Record<string, unknown> }
  | { type: 'delete'; id: string }

// Someone on the board, once per open tab. Where their mouse is, what they see
// and what they have selected is only passed on, never saved.
type Peer = { id: string; user: Member; cursor?: unknown; view?: unknown; selectedId?: unknown }
type Presence = { type: 'presence'; changes: Partial<Pick<Peer, 'cursor' | 'view' | 'selectedId'>> }

// Only these fields may be changed. Everything else is dropped,
// otherwise an update with "board_id" would move the object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']
const PRESENCE = ['cursor', 'view', 'selectedId']

function pick(fields: unknown, allowed: string[]) {
  return Object.fromEntries(Object.entries(fields ?? {}).filter(([key]) => allowed.includes(key)))
}

// Returns undefined for anything that is not a valid message.
function parse(data: string): Command | Presence | undefined {
  let message
  try {
    message = JSON.parse(data)
  } catch {
    return undefined
  }
  if (message?.type === 'create' && typeof message.object?.id === 'string') return message
  if (message?.type === 'delete' && typeof message.id === 'string') return message
  if (message?.type === 'update' && typeof message.id === 'string') return { type: 'update', id: message.id, changes: pick(message.changes, EDITABLE) }
  if (message?.type === 'presence') return { type: 'presence', changes: pick(message.changes, PRESENCE) }
  return undefined
}

// One room per board: every open connection to that board, and who is behind it.
const rooms = new Map<string, Map<WSContext, Peer>>()

function roomOf(boardId: string) {
  if (!rooms.has(boardId)) rooms.set(boardId, new Map())
  return rooms.get(boardId)!
}

function broadcast(room: Map<WSContext, Peer>, message: object, except: WSContext) {
  const text = JSON.stringify(message)
  for (const ws of room.keys()) if (ws !== except) ws.send(text)
}

// Who is on a board right now, for the overview. Each person once, even with several tabs.
export function onlineUserIds(boardId: string) {
  return [...new Set([...(rooms.get(boardId)?.values() ?? [])].map(peer => peer.user.id))]
}

// Dragging or typing sends a command per pixel or letter. They go to the others right away,
// but are only saved once nothing changed on that object for SAVE_DELAY.
const SAVE_DELAY = 300
const pendingChanges = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

async function save(boardId: string, command: Command) {
  if (command.type === 'create') await insertObject(boardId, command.object)
  if (command.type === 'delete') {
    clearTimeout(pendingChanges.get(command.id)?.timer)
    pendingChanges.delete(command.id)
    await deleteObject(boardId, command.id)
  }
  if (command.type === 'update') {
    const pending = pendingChanges.get(command.id)
    clearTimeout(pending?.timer)
    const changes = { ...pending?.changes, ...command.changes }
    const timer = setTimeout(() => {
      pendingChanges.delete(command.id)
      updateObject(boardId, command.id, changes).catch(console.error)
    }, SAVE_DELAY)
    pendingChanges.set(command.id, { changes, timer })
  }
}

// The handshake is a normal request, so login and membership were checked before this runs.
export function live(c: Context<Env>): WSEvents {
  const boardId = c.req.param('id')!
  const peer: Peer = { id: randomUUID(), user: c.get('user') }

  return {
    // Whoever comes in learns who is already there; everyone else learns who came.
    onOpen(_event, ws) {
      const room = roomOf(boardId)
      ws.send(JSON.stringify({ type: 'peers', peers: [...room.values()] }))
      broadcast(room, { type: 'join', peer }, ws)
      room.set(ws, peer)
    },
    onMessage(event, ws) {
      const message = parse(String(event.data))
      if (!message) return
      if (message.type === 'presence') {
        Object.assign(peer, message.changes)
        broadcast(roomOf(boardId), { type: 'presence', id: peer.id, changes: message.changes }, ws)
        return
      }
      broadcast(roomOf(boardId), message, ws)
      save(boardId, message).catch(console.error)
    },
    onClose(_event, ws) {
      const room = roomOf(boardId)
      room.delete(ws)
      broadcast(room, { type: 'leave', id: peer.id }, ws)
      if (room.size === 0) rooms.delete(boardId)
    },
  }
}
