// Navbar account area. Signed out: Log in and Register links. Signed in: name with a dropdown
// (My items, My claims, My alerts, Log out). There is no admin link: admins use the dashboard.
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

// The buttons bring their own background, so they read well on a light or a dark navbar.
const pill = 'inline-flex min-h-11 items-center justify-center rounded-full px-5 font-semibold no-underline shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'
const item = 'flex min-h-11 w-full items-center rounded-lg px-3 text-left font-medium text-slate-800! no-underline hover:bg-[var(--color-primary-soft)] hover:text-[#063277]!'

const MENU = [
  { to: '/my/items', label: 'My items' },
  { to: '/my/claims', label: 'My claims' },
  { to: '/my/alerts', label: 'My alerts' },
]

function UserMenu() {
  const { user, loading, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (loading) return null

  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/login" className={`${pill} border border-slate-300 bg-white text-[#063277]!`}>
          Log in
        </Link>
        <Link to="/register" className={`${pill} bg-[var(--color-accent)] text-slate-900! hover:bg-[var(--color-accent-hover)]`}>
          Register
        </Link>
      </div>
    )
  }

  const onLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  const name = user.displayName || user.universityEmail

  // key={pathname}: the dropdown closes by itself after the user goes to another page.
  return (
    <details className="group relative" key={pathname}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-slate-300 bg-white py-1 pr-4 pl-1 font-semibold text-slate-900 shadow-sm hover:shadow-md [&::-webkit-details-marker]:hidden">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#063277] text-white uppercase" aria-hidden="true">
          {name?.charAt(0)}
        </span>
        <span className="max-w-40 truncate">{name}</span>
        <span className="ml-auto h-2 w-2 shrink-0 rotate-45 border-r-2 border-b-2 border-slate-500 transition group-open:rotate-[225deg]" aria-hidden="true" />
      </summary>

      <ul className="m-0 mt-2 list-none rounded-2xl border border-slate-200 bg-white p-2 shadow-xl min-[1100px]:absolute min-[1100px]:right-0 min-[1100px]:z-30 min-[1100px]:w-64">
        <li className="mb-1 border-b border-slate-200 px-3 pt-1 pb-2">
          <span className="block text-sm break-all text-slate-500">{user.universityEmail}</span>
        </li>
        {user.role === 'ADMIN' && (
          <li>
            <a href={`${import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174'}/approvals`} className={item}>
              Admin account approvals
            </a>
          </li>
        )}
        {MENU.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={item}>
              {link.label}
            </Link>
          </li>
        ))}
        <li className="mt-1 border-t border-slate-200 pt-1">
          <button type="button" className="flex min-h-11 w-full cursor-pointer items-center rounded-lg border-0 bg-transparent px-3 text-left font-semibold text-red-700 hover:bg-red-50" onClick={onLogout}>
            Log out
          </button>
        </li>
      </ul>
    </details>
  )
}

export default UserMenu
