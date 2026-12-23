import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Items from './pages/Items.jsx'
import ItemDetail from './pages/ItemDetail.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import ReportFound from './pages/ReportFound.jsx'
import ReportLost from './pages/ReportLost.jsx'
import MyAlerts from './pages/MyAlerts.jsx'
import ClaimPage from './pages/ClaimPage.jsx'
import ClaimDetailPage from './pages/ClaimDetailPage.jsx'
import MyItemsPage from './pages/MyItemsPage.jsx'
import MyClaimsPage from './pages/MyClaimsPage.jsx'
import NotFound from './pages/NotFound.jsx'
import QrLinks from './pages/QrLinks.jsx'
import Security from './pages/Security.jsx'
import VerifyEmail from './pages/VerifyEmail.jsx'
import SetPassword from './pages/SetPassword.jsx'
import Spinner from './components/Spinner.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'

// Component preview, only in development (removed from production builds).
const DevComponents = import.meta.env.DEV ? lazy(() => import('./pages/DevComponents.jsx')) : null

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="items" element={<Items />} />
        <Route path="items/:id" element={<ItemDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="verify-email" element={<VerifyEmail />} />
        <Route path="set-password" element={<SetPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route path="my/security" element={<Security />} />
          <Route path="report/found" element={<ReportFound />} />
          <Route path="report/lost" element={<ReportLost />} />
          <Route path="items/:id/claim" element={<ClaimPage />} />
          <Route path="my/items" element={<MyItemsPage />} />
          <Route path="my/claims" element={<MyClaimsPage />} />
          <Route path="my/claims/:id" element={<ClaimDetailPage />} />
          <Route path="my/alerts" element={<MyAlerts />} />
        </Route>
        {DevComponents && (
          <Route
            path="dev/components"
            element={
              <Suspense fallback={<Spinner />}>
                <DevComponents />
              </Suspense>
            }
          />
        )}
        <Route path="qr" element={<QrLinks />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
