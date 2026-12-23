// Keeps the signed-in user for the whole app. The login is an HttpOnly cookie, so nothing is stored here
// except the user object returned by the API.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, authApi } from '../api'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [suspended, setSuspended] = useState(false)

  // Ask the server who is signed in. 401 means signed out, which is normal, not an error.
  const refresh = useCallback(async () => {
    try {
      const current = await authApi.me()
      setUser(current)
      setSuspended(false)
    } catch (error) {
      setUser(null)
      setSuspended(error instanceof ApiError && error.status === 403)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial session check on page load; refresh() sets state after the request finishes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh()
  }, [refresh])

  const login = useCallback(async (universityEmail, password, secondFactor = {}) => {
    const signedIn = await authApi.login({ universityEmail, password, ...secondFactor })
    setUser(signedIn)
    setSuspended(false)
    return signedIn
  }, [])

  // Registration requires email verification first; do not try to sign in here.
  const register = useCallback(
    async ({ displayName, universityEmail, password }) => {
      return authApi.register({ displayName, universityEmail, password })
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const updateUser = useCallback((changes) => setUser((current) => current ? { ...current, ...changes } : current), [])

  const value = useMemo(
    () => ({ user, loading, suspended, login, register, logout, refresh, updateUser }),
    [user, loading, suspended, login, register, logout, refresh, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
