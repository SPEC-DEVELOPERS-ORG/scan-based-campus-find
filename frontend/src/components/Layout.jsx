// Page shell: skip link, header (Navbar), main content area and footer.
// Pages render inside <Outlet />.
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'

function Layout() {
  const { pathname } = useLocation()

  // Start each new page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="layout">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <Navbar />
      </header>
      <main id="main" className="site-main container">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>CampusFind: the university lost and found.</p>
        </div>
      </footer>
    </div>
  )
}

export default Layout
