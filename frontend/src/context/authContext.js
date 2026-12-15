import { createContext } from 'react'

// Value: { user, loading, suspended, login, register, logout, refresh }. Use the useAuth hook.
export const AuthContext = createContext(null)
