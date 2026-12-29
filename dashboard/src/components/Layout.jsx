// Dashboard shell. From 900px the sidebar is always visible; below that it becomes a top bar with a menu button.
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import DashboardFooter from './DashboardFooter.jsx'

const links = [
  { to: '/claims', label: 'Claims', icon: 'claims' },
  { to: '/items', label: 'Items', icon: 'items' },
  { to: '/locations', label: 'Locations', icon: 'locations' },
  { to: '/approvals', label: 'Account approvals', icon: 'approvals' },
  { to: '/users', label: 'Users', icon: 'users' },
]

const iconPaths = {
  claims: <><path d="M8 3.5h8l4 4V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1h3Z" /><path d="M16 3.5v5h5M8 13h8M8 17h5" /></>,
  items: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21M8 5.3l8 4.5" /></>,
  locations: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.3" /></>,
  approvals: <><path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" /><path d="m9 11.5 2 2 4-4" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19v-1.5A4.5 4.5 0 0 1 8 13h2a4.5 4.5 0 0 1 4.5 4.5V19ZM16 5.5a3 3 0 0 1 0 5.8M17 13.5a4 4 0 0 1 3.5 4V19" /></>,
}

function BrandMark() {
  return <span className="sidebar__mark" aria-hidden="true">CF</span>
}

function NavIcon({ name }) {
  return <svg className="sidebar__nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>
}

function initials(user) {
  const name = user?.displayName?.trim()
  if (name) return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return (user?.universityEmail?.[0] || 'A').toUpperCase()
}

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
        <span className="topbar__identity"><BrandMark /><span className="topbar__brand">CampusFind <span>Admin</span></span></span>
        <button
          type="button"
          className="topbar__toggle"
          aria-expanded={open}
          aria-controls="sidebar"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          <span className="topbar__icon" aria-hidden="true" />
          <span className="visually-hidden">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </header>

      <aside id="sidebar" className={`sidebar${open ? ' sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <BrandMark />
          <div className="sidebar__brand-copy"><span className="sidebar__brand-name">CampusFind</span><span className="sidebar__brand-caption">ADMIN PORTAL</span></div>
        </div>
        <nav aria-label="Main">
          <p className="sidebar__section-label">WORKSPACE</p>
          <ul className="sidebar__links">
            {links.map((link) => (
              <li key={link.to}>
                {link.external ? <a href={link.to} className="sidebar__link"><NavIcon name={link.icon} /><span>{link.label}</span></a> : <NavLink to={link.to} className="sidebar__link" onClick={() => setOpenPath(null)}>
                  <NavIcon name={link.icon} /><span>{link.label}</span>
                </NavLink>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar__footer">
          <div className="sidebar__profile">
            <span className="sidebar__avatar" aria-hidden="true">{initials(user)}</span>
            <span className="sidebar__profile-copy"><span className="sidebar__user">{user.displayName || user.universityEmail}</span><span className="sidebar__role">Administrator</span></span>
          </div>
          <button type="button" className="sidebar__logout" onClick={onLogout}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="workspace">
        <main id="main" className="content">
          <Outlet />
        </main>
        <DashboardFooter />
      </div>
    </div>
  )
}

export default Layout
