import { Hono } from 'hono'
import { currentUserId } from './auth.js'
import { addMember, deleteBoard, insertBoard, isMember, listBoardsOf, renameBoard } from './board-storage.js'
import { findProfileByEmail, toMember } from './profile-storage.js'

// REST routes for the boards. The objects of a board live under /boards/:boardId/objects.
// Listing, creating and sharing boards need a login; renaming and deleting do not check anyone yet.
export const boards = new Hono()

const NOT_LOGGED_IN = { error: 'Not logged in' }

function isValidName(name: unknown): name is string {
  return typeof name === 'string' && name.trim() !== ''
}

boards.get('/', async (c) => {
  const userId = await currentUserId(c)
  if (!userId) return c.json(NOT_LOGGED_IN, 401)
  return c.json(await listBoardsOf(userId))
})

boards.post('/', async (c) => {
  const userId = await currentUserId(c)
  if (!userId) return c.json(NOT_LOGGED_IN, 401)
  const { id, name } = await c.req.json()
  if (typeof id !== 'string') return c.json({ error: 'Board needs an id' }, 400)
  if (!isValidName(name)) return c.json({ error: 'Board needs a name' }, 400)
  const board = await insertBoard({ id, name }, userId)
  if (!board) return c.json({ error: 'A board with this id already exists' }, 409)
  return c.json(board, 201)
})

// Only members can add someone, and only someone who has logged in at least once.
boards.post('/:id/members', async (c) => {
  const userId = await currentUserId(c)
  if (!userId) return c.json(NOT_LOGGED_IN, 401)
  const boardId = c.req.param('id')
  if (!(await isMember(boardId, userId))) return c.json({ error: 'Board not found' }, 404)
  const { email } = await c.req.json()
  if (typeof email !== 'string') return c.json({ error: 'Member needs an email' }, 400)
  const profile = await findProfileByEmail(email.trim().toLowerCase())
  if (!profile) return c.json({ error: 'No user with this email' }, 404)
  if (!(await addMember(boardId, profile.id))) return c.json({ error: 'Already a member' }, 409)
  return c.json(toMember(profile), 201)
})

boards.patch('/:id', async (c) => {
  const { name } = await c.req.json()
  if (!isValidName(name)) return c.json({ error: 'Board needs a name' }, 400)
  const board = await renameBoard(c.req.param('id'), name)
  if (!board) return c.json({ error: 'Board not found' }, 404)
  return c.json(board)
})

boards.delete('/:id', async (c) => {
  const deleted = await deleteBoard(c.req.param('id'))
  if (!deleted) return c.json({ error: 'Board not found' }, 404)
  return c.body(null, 204)
})
