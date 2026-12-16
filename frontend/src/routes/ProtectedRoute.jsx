// Wrap pages that need a signed-in student. Signed-out users go to /login and come back afterwards.
// Usage in App.jsx: <Route element={<ProtectedRoute />}> ...child routes... </Route>
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/useAuth.js'

function ProtectedRoute() {
  const { user, loading, suspended } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session" />

  if (suspended) {
    return (
      <Alert type="error" title="Account suspended">
        Your account has been suspended. Please contact the lost and found desk.
      </Alert>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export default ProtectedRoute
