import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import AdminRoute from './routes/AdminRoute.jsx'
import Approvals from './pages/Approvals.jsx'
import Claims from './pages/Claims.jsx'
import Items from './pages/Items.jsx'
import Locations from './pages/Locations.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import Users from './pages/Users.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AdminRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/claims" replace />} />
          <Route path="claims" element={<Claims />} />
          <Route path="locations" element={<Locations />} />
          <Route path="items" element={<Items />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="users" element={<Users />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
