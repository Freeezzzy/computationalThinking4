import { DUPLICATE_KEY, supabase } from './database.js'
import { toMember } from './profile-storage.js'

export type Board = { id: string; name: string }

// Only the boards the user is a member of, each with all of its members.
// "mine" joins the memberships only to filter by the user; "members" lists everyone.
export async function listBoardsOf(userId: string) {
  const { data, error } = await supabase
    .from('boards')
    .select('id, name, mine:board_members!inner(), members:board_members(profiles(name, avatar_url))')
    .eq('mine.user_id', userId)
    .order('created_at')
  if (error) throw error
  // Every membership points to exactly one profile, so "profiles" is an object, not a list.
  type Row = { id: string; name: string; members: { profiles: { name: string; avatar_url: string | null } }[] }
  return (data as unknown as Row[]).map(board => ({
    id: board.id,
    name: board.name,
    members: board.members.map(member => toMember(member.profiles)),
  }))
}

export async function isMember(boardId: string, userId: string) {
  const { data, error } = await supabase
    .from('board_members')
    .select('board_id')
    .eq('board_id', boardId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data !== null
}

// Returns false when the user already is a member of this board.
export async function addMember(boardId: string, userId: string) {
  const { error } = await supabase.from('board_members').insert({ board_id: boardId, user_id: userId })
  if (error?.code === DUPLICATE_KEY) return false
  if (error) throw error
  return true
}

export async function boardExists(id: string) {
  const { data, error } = await supabase.from('boards').select('id').eq('id', id).maybeSingle()
  if (error) throw error
  return data !== null
}

// Whoever creates a board is its first member. Returns undefined when a board with this id already exists.
export async function insertBoard(board: Board, userId: string) {
  const { data, error } = await supabase.from('boards').insert(board).select('id, name').single()
  if (error?.code === DUPLICATE_KEY) return undefined
  if (error) throw error
  await addMember(board.id, userId)
  return data as Board
}

export async function renameBoard(id: string, name: string) {
  const { data, error } = await supabase.from('boards').update({ name }).eq('id', id).select('id, name').maybeSingle()
  if (error) throw error
  return (data ?? undefined) as Board | undefined
}

// The database also deletes all objects of the board (on delete cascade).
export async function deleteBoard(id: string) {
  const { data, error } = await supabase.from('boards').delete().eq('id', id).select('id')
  if (error) throw error
  return data.length > 0
}
