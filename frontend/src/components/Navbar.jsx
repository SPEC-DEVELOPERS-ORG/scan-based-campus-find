// Top navigation. Under 900px the links sit behind a hamburger button,
// from 900px they are always visible. The user menu slot is filled in task F5.
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/items', label: 'Browse items' },
  { to: '/report/found', label: 'Report found' },
  { to: '/report/lost', label: 'Report lost' },
]

function Navbar() {
  const { pathname } = useLocation()
  // The menu is open only for the page it was opened on, so it closes by itself
  // when the user goes to another page.
  const [openPath, setOpenPath] = useState(null)
  const open = openPath === pathname
  const setOpen = (value) => setOpenPath(value ? pathname : null)

  // Close the menu with the Escape key.
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpenPath(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <nav className="navbar container" aria-label="Main">
      <Link to="/" className="navbar__brand">
        CampusFind
      </Link>

      <button
        type="button"
        className="navbar__toggle"
        aria-expanded={open}
        aria-controls="navbar-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="navbar__toggle-icon" aria-hidden="true" />
        <span className="visually-hidden">{open ? 'Close menu' : 'Open menu'}</span>
      </button>

      <div
        id="navbar-menu"
        className={`navbar__menu${open ? ' navbar__menu--open' : ''}`}
      >
        <ul className="navbar__links">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className="navbar__link">
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
        {/* User menu goes here in task F5 (Login/Register or name, My items, Logout). */}
        <div className="navbar__user" />
      </div>
    </nav>
  )
}

export default Navbar
