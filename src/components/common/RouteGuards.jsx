import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/** Exige sesión iniciada; si no, redirige a /login recordando el destino. */
export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

/** Exige un rol concreto ('superadmin' | 'tenant'). */
export function RequireRole({ role, children }) {
  const { isAuthenticated, role: currentRole } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (currentRole !== role) {
    // Un tenant no puede entrar a /master y viceversa: lo mandamos a su área.
    return <Navigate to={currentRole === 'superadmin' ? '/master' : '/admin'} replace />
  }
  return children
}
