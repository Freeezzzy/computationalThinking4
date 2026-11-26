export interface User {
  name: string
  avatarUrl: string | null
}

// Who is logged in. The login itself happens in the backend, which keeps the session in its
// cookies; the frontend only asks the backend and never talks to Supabase.
export function useUser() {
  const apiBase = useRuntimeConfig().public.apiBase
  const api = $fetch.create({ baseURL: apiBase, credentials: 'include' })
  const user = useState<User | null>('user', () => null)

  async function loadUser() {
    user.value = await api<User | null>('/auth/me')
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    user.value = null
  }

  return {
    user: readonly(user),
    loginUrl: `${apiBase}/auth/login`,
    loadUser,
    logout,
  }
}
