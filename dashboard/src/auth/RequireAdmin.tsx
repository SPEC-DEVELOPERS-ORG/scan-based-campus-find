import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from './auth-context'

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-6 text-slate-500">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}
