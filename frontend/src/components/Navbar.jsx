// Top navigation. Under 900px the links sit behind a hamburger button,
// from 900px they are always visible. The account area is the UserMenu component.
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import UserMenu from './UserMenu.jsx'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/items', label: 'Browse items' },
  { to: '/report/found', label: 'Report found' },
  { to: '/report/lost', label: 'Report lost' },
]

// Style of each link; the current page is highlighted.
const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center rounded-lg px-3 font-medium no-underline transition ${
    isActive ? 'text-[var(--color-primary)] font-bold underline decoration-2 underline-offset-8' : 'text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]'
  }`

// One line of the hamburger icon.
const bar = 'absolute left-0 h-0.5 w-5 rounded bg-current transition'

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
    <nav
      className="container flex min-h-16 flex-wrap items-center justify-between min-[1100px]:flex-nowrap min-[1100px]:gap-6"
      aria-label="Main"
    >
      <Link to="/" className="flex min-h-11 min-w-0 items-center gap-3 py-2 no-underline">
        {/* Official logo file: frontend/public/ju-logo.png */}
        <img src="/ju-logo.png" alt="" className="h-14 w-12 object-contain" />
        <span className="border-l-2 border-[#063277] pl-3 font-serif text-xl font-bold text-[#063277]">
          Jimma University
        </span>
      </Link>

      <button
        type="button"
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 text-slate-700 min-[1100px]:hidden"
        aria-expanded={open}
        aria-controls="navbar-menu"
        onClick={() => setOpen(!open)}
      >
        <span className="relative block h-3.5 w-5" aria-hidden="true">
          <span className={`${bar} ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
          <span className={`${bar} top-1.5 ${open ? 'opacity-0' : ''}`} />
          <span className={`${bar} ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
        </span>
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
      </button>

      <div
        id="navbar-menu"
        className={`${open ? 'block' : 'hidden'} basis-full pb-4 min-[1100px]:flex min-[1100px]:flex-1 min-[1100px]:basis-auto min-[1100px]:items-center min-[1100px]:justify-between min-[1100px]:pb-0`}
      >
        <ul className="m-0 list-none p-0 min-[1100px]:flex min-[1100px]:gap-1">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className={linkClass}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-2 empty:hidden min-[1100px]:mt-0">
          <UserMenu />
        </div>
      </div>
    </nav>
  )
}

export default Navbar
