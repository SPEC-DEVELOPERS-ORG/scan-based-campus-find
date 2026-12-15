// Lets only ADMIN users through. Everyone else is sent to /login.
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/useAuth.js'

function AdminRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session" />
  if (!user || user.role !== 'ADMIN') return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export default AdminRoute
