import { NavLink } from 'react-router-dom'

function DashboardFooter({ showAdminLinks = true }) {
  return (
    <footer className="dashboard-footer">
      <div className="dashboard-footer__main">
        <div className="dashboard-footer__identity">
          <span className="dashboard-footer__mark" aria-hidden="true">CF</span>
          <span className="dashboard-footer__brand-copy">
            <strong>CampusFind Admin</strong>
            <span>Jimma University Lost &amp; Found</span>
          </span>
        </div>
        <nav className="dashboard-footer__nav" aria-label="Footer">
          {showAdminLinks && <NavLink to="/claims">Claims</NavLink>}
          {showAdminLinks && <NavLink to="/approvals">Account approvals</NavLink>}
          <a href={`${import.meta.env.VITE_CLIENT_URL || 'http://localhost:5173'}/`}>Main site</a>
        </nav>
      </div>
      <div className="dashboard-footer__bottom">
        <span>© {new Date().getFullYear()} Jimma University</span>
        <span>Administrative workspace</span>
      </div>
    </footer>
  )
}

export default DashboardFooter
