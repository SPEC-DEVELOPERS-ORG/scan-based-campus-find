// Navbar account area. Signed out: Log in and Register links. Signed in: name with a dropdown
// (My items, My claims, My alerts, Log out). There is no admin link: admins use the dashboard.
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function UserMenu() {
  const { user, loading, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (loading) return null

  if (!user) {
    return (
      <div className="user-actions">
        <Link to="/login" className="btn btn--secondary">
          Log in
        </Link>
        <Link to="/register" className="btn btn--primary">
          Register
        </Link>
      </div>
    )
  }

  const onLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  // key={pathname}: the dropdown closes by itself after the user goes to another page.
  return (
    <details className="user-menu" key={pathname}>
      <summary className="user-menu__summary">{user.displayName || user.universityEmail}</summary>
      <ul className="user-menu__panel">
        {user.role === 'ADMIN' && (
          <li>
            <a href={`${import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174'}/approvals`} className="navbar__link">
              Admin account approvals
            </a>
          </li>
        )}
        <li>
          <Link to="/my/items" className="navbar__link">
            My items
          </Link>
        </li>
        <li>
          <Link to="/my/claims" className="navbar__link">
            My claims
          </Link>
        </li>
        <li>
          <Link to="/my/alerts" className="navbar__link">
            My alerts
          </Link>
        </li>
        <li>
          <button type="button" className="navbar__link user-menu__logout" onClick={onLogout}>
            Log out
          </button>
        </li>
      </ul>
    </details>
  )
}

export default UserMenu
