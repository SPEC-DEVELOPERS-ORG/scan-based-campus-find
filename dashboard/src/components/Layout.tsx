import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/auth-context'

const link = ({ isActive }: { isActive: boolean }) =>
  `block rounded px-3 py-2 text-sm ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white'}`

export function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="flex w-56 flex-col bg-slate-900 p-4">
        <p className="mb-6 px-3 font-semibold text-white">Campus Find Admin</p>
        <nav className="space-y-1">
          <NavLink to="/" end className={link}>
            Locations
          </NavLink>
          <NavLink to="/users" className={link}>
            Users
          </NavLink>
        </nav>
        <div className="mt-auto px-3 text-sm text-slate-400">
          <p className="truncate">{user?.email}</p>
          <button onClick={logout} className="mt-1 hover:text-white">
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  )
}
