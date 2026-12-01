import { Hono } from 'hono'
import { type Env, requireObjectMember } from './middleware.js'
import { deleteObject, updateObject } from './storage.js'

// REST routes for a single object. Listing and creating objects belongs to a board (see boards.ts).
export const objects = new Hono<Env>()

// Only members of the board the object lies on may change it.
objects.use('/:id', requireObjectMember)

// Only these fields may be changed. Everything else in the body is ignored,
// otherwise a PATCH with "board_id" would move the object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']

objects.patch('/:id', async (c) => {
  const body: Record<string, unknown> = await c.req.json()
  const changes = Object.fromEntries(Object.entries(body).filter(([key]) => EDITABLE.includes(key)))
  const updated = await updateObject(c.req.param('id'), changes)
  if (!updated) return c.json({ error: 'Object not found' }, 404)
  return c.json(updated)
})

objects.delete('/:id', async (c) => {
  const deleted = await deleteObject(c.req.param('id'))
  if (!deleted) return c.json({ error: 'Object not found' }, 404)
  return c.body(null, 204)
})
