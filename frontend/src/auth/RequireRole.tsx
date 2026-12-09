import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../lib/api'
import { useAuth } from './auth-context'

/**
 * Client-side RBAC guard. Redirects to /login when signed out and shows a
 * "no access" message when the user's role is not allowed.
 * The backend enforces the same rules: this only keeps the UI honest.
 */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="p-6 text-slate-500">Loading…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) {
    return <p className="p-6 text-slate-700">You don't have access to this page.</p>
  }
  return children
}
