// Signed-in administrator for the dashboard. The login is an HttpOnly cookie shared with the API.
// Only users with role ADMIN are kept: anyone else is signed out again.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api'
import { AuthContext } from './authContext.js'

export const ADMIN_ONLY_MESSAGE = 'This dashboard is for administrators only'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On page load: who is signed in? 401 (or 403) just means nobody, which is normal.
  useEffect(() => {
    let active = true
    authApi
      .me()
      .then((current) => active && setUser(current))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Always clear dashboard state; the backend cookie is cleared when the API is reachable.
    } finally {
      setUser(null)
    }
  }, [])

  // Logs in, loads the user, and refuses anyone who is not an administrator.
  const login = useCallback(async (universityEmail, password, secondFactor = {}) => {
    await authApi.login({ universityEmail, password, ...secondFactor })
    const current = await authApi.me()
    if (current.role !== 'ADMIN') {
      await authApi.logout().catch(() => {})
      const error = new Error(ADMIN_ONLY_MESSAGE)
      error.code = 'NOT_ADMIN'
      throw error
    }
    setUser(current)
    return current
  }, [])

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
