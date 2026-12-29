// Page shell: skip link, header (Navbar), main content area and footer.
// Pages render inside <Outlet />.
import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'

function Layout() {
  const { pathname } = useLocation()

  // Start each new page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-3 focus:text-white"
        href="#main"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <Navbar />
      </header>
      <main id="main" className="container flex-1 py-6">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__main">
            <div className="site-footer__identity">
              <span className="site-footer__mark" aria-hidden="true">CF</span>
              <div>
                <p className="site-footer__name">CampusFind</p>
                <p className="site-footer__subtitle">Jimma University Lost &amp; Found</p>
              </div>
            </div>
            <p className="site-footer__message">Helping the campus community reconnect people with their belongings.</p>
            <nav className="site-footer__nav" aria-label="Footer">
              <Link to="/items">Browse items</Link>
              <Link to="/report/found">Report found</Link>
              <Link to="/report/lost">Report lost</Link>
            </nav>
          </div>
          <div className="site-footer__bottom">
            <span>© {new Date().getFullYear()} Jimma University</span>
            <span>CampusFind · Lost &amp; Found</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout
