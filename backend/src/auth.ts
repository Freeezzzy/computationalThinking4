import { createServerClient, parseCookieHeader } from '@supabase/ssr'
import { Hono, type Context } from 'hono'
import { setCookie } from 'hono/cookie'
import { saveProfile } from './profile-storage.js'

const FRONTEND_URL = 'http://localhost:3000'
const CALLBACK_URL = 'http://localhost:3001/auth/callback'

// A Supabase client for one request. It keeps the session in the cookies of this request,
// so the login happens entirely in the backend and the browser never sees a token.
function supabaseFor(c: Context) {
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: { httpOnly: true, sameSite: 'lax' },
    cookies: {
      getAll: () => parseCookieHeader(c.req.header('Cookie') ?? '').map(({ name, value }) => ({ name, value: value ?? '' })),
      setAll: cookies => cookies.forEach(({ name, value, options }) => setCookie(c, name, value, options as Parameters<typeof setCookie>[3])),
    },
  })
}

// Login with Google: the browser goes to /auth/login, Google sends it back to /auth/callback,
// and from there it returns to the frontend with the session cookies set.
export const auth = new Hono()

auth.get('/login', async (c) => {
  const { data, error } = await supabaseFor(c).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: CALLBACK_URL, skipBrowserRedirect: true },
  })
  if (error) return c.json({ error: error.message }, 500)
  return c.redirect(data.url)
})

auth.get('/callback', async (c) => {
  const code = c.req.query('code')
  if (code) {
    const { data } = await supabaseFor(c).auth.exchangeCodeForSession(code)
    if (data.user) await saveProfile(data.user)
  }
  return c.redirect(FRONTEND_URL)
})

// The id of the user who sent this request, or undefined without a login.
export async function currentUserId(c: Context) {
  const { data: { user } } = await supabaseFor(c).auth.getUser()
  return user?.id
}

// The user who is logged in, or null.
auth.get('/me', async (c) => {
  const { data: { user } } = await supabaseFor(c).auth.getUser()
  if (!user) return c.json(null)
  return c.json({
    name: user.user_metadata.full_name ?? user.email,
    avatarUrl: user.user_metadata.avatar_url ?? null,
  })
})

auth.post('/logout', async (c) => {
  await supabaseFor(c).auth.signOut()
  return c.body(null, 204)
})
