import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '../components/AppShell'
import { useAuth } from '../context/AuthContext'

/** Only signed-in users get past this. Everyone else is sent to /login. */
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children ?? <Outlet />
}

/** Login / register pages: signed-in users go straight to the app. */
export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (user) return <Navigate to={location.state?.from || '/app'} replace />
  return children ?? <Outlet />
}
