import type { User } from '@supabase/supabase-js'
import { supabase } from './database.js'

// Every login copies name and avatar from Google into the profile,
// so other users can find this user by email and see who is on a board.
export async function saveProfile(user: User) {
  const { error } = await supabase.from('profiles').upsert({
    id: user.id,
    email: user.email,
    name: user.user_metadata.full_name ?? user.email,
    avatar_url: user.user_metadata.avatar_url ?? null,
  })
  if (error) throw error
}

// What the frontend shows of a board member.
export type Member = { name: string; avatarUrl: string | null }

export function toMember(profile: { name: string; avatar_url: string | null }): Member {
  return { name: profile.name, avatarUrl: profile.avatar_url }
}

// Only users who have logged in at least once have a profile and can be found.
export async function findProfileByEmail(email: string) {
  const { data, error } = await supabase.from('profiles').select('id, name, avatar_url').eq('email', email).maybeSingle()
  if (error) throw error
  return data ?? undefined
}
