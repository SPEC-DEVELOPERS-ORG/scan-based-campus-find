import { useEffect, useState, type ReactNode } from 'react'
import { api, tokenStore, type User } from '../lib/api'
import { AuthContext } from './auth-context'

// The dashboard is for admins only. Other roles are turned away at login.
const DASHBOARD_ROLES = ['ADMIN']

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => tokenStore.get() !== null)

  useEffect(() => {
    if (!tokenStore.get()) return
    api<{ user: User }>('/auth/me')
      .then(({ user }) => (DASHBOARD_ROLES.includes(user.role) ? setUser(user) : tokenStore.clear()))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  const value = {
    user,
    loading,
    login: async (email: string, password: string) => {
      const res = await api<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      if (!DASHBOARD_ROLES.includes(res.user.role)) {
        throw new Error('This account does not have dashboard access.')
      }
      tokenStore.set(res.token)
      setUser(res.user)
    },
    logout: () => {
      tokenStore.clear()
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
