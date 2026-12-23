// Dashboard shell. From 900px the sidebar is always visible; below that it becomes a top bar with a menu button.
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const links = [
  { to: '/claims', label: 'Claims' },
  { to: '/locations', label: 'Locations' },
  { to: '/items', label: 'Items' },
  { to: '/approvals', label: 'Account approvals' },
  { to: '/users', label: 'Users' },
]

function Layout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  // The menu is open only for the page it was opened on, so it closes after navigating.
  const [openPath, setOpenPath] = useState(null)
  const open = openPath === pathname

  const onLogout = async () => {
    try {
      await logout()
    } finally {
      window.location.assign(`${import.meta.env.VITE_CLIENT_URL || 'http://localhost:5173'}/`)
    }
  }

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="topbar">
        <span className="topbar__brand">CampusFind Admin</span>
        <button
          type="button"
          className="topbar__toggle"
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          <span className="topbar__icon" aria-hidden="true" />
          <span className="visually-hidden">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </header>

      <aside id="sidebar" className={`sidebar${open ? ' sidebar--open' : ''}`}>
        <p className="sidebar__brand">CampusFind Admin</p>
        <nav aria-label="Main">
          <ul className="sidebar__links">
            {links.map((link) => (
              <li key={link.to}>
                {link.external ? <a href={link.to} className="sidebar__link">{link.label}</a> : <NavLink to={link.to} className="sidebar__link">
                  {link.label}
                </NavLink>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar__footer">
          <p className="sidebar__user">{user.displayName || user.universityEmail}</p>
          <button type="button" className="sidebar__link sidebar__logout" onClick={onLogout}>
            Log out
          </button>
        </div>
      </aside>

      <main id="main" className="content">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
