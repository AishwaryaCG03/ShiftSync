import { Navigate, useLocation } from 'react-router-dom'
import { getDashboardPath } from '../auth/roles'
import { useAuth } from '../auth/AuthContext'

function RouteLoader() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-slate-200">
      <p className="text-sm font-medium">Restoring your secure session…</p>
    </main>
  )
}

export function PublicOnlyRoute({ children }) {
  const { isRestoring, user } = useAuth()

  if (isRestoring) {
    return <RouteLoader />
  }

  if (!user) {
    return children
  }

  return <Navigate replace to={user.mustChangePassword ? '/change-password' : getDashboardPath(user)} />
}

export function RequireAuth({ children }) {
  const { isRestoring, user } = useAuth()
  const location = useLocation()

  if (isRestoring) {
    return <RouteLoader />
  }

  if (!user) {
    return <Navigate replace state={{ from: location }} to="/login" />
  }

  return children
}

export function RequirePasswordChange({ children }) {
  const { isRestoring, user } = useAuth()

  if (isRestoring) {
    return <RouteLoader />
  }

  if (!user) {
    return <Navigate replace to="/login" />
  }

  if (!user.mustChangePassword) {
    return <Navigate replace to={getDashboardPath(user)} />
  }

  return children
}

export function RequireRole({ role, children }) {
  const { user } = useAuth()

  if (user.mustChangePassword) {
    return <Navigate replace to="/change-password" />
  }

  if (user.role !== role) {
    return <Navigate replace to={getDashboardPath(user)} />
  }

  return children
}
