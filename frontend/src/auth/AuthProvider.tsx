import { useEffect, useState, type ReactNode } from 'react'
import { api, tokenStore, type User } from '../lib/api'
import { AuthContext } from './auth-context'

interface AuthResponse {
  user: User
  token: string
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => tokenStore.get() !== null)

  // Restore the session from a saved token on first load.
  useEffect(() => {
    if (!tokenStore.get()) return
    api<{ user: User }>('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  function accept({ user, token }: AuthResponse) {
    tokenStore.set(token)
    setUser(user)
  }

  const value = {
    user,
    loading,
    login: async (email: string, password: string) =>
      accept(await api<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })),
    register: async (name: string, email: string, password: string) =>
      accept(
        await api<AuthResponse>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        }),
      ),
    logout: () => {
      tokenStore.clear()
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
