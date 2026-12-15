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

/** Roles que pueden operar el panel /admin (agencia). */
const ADMIN_PANEL_ROLES = ['tenant', 'ADMIN', 'VENDEDOR']

/**
 * Exige un rol concreto ('superadmin' | 'tenant').
 * GL-6: 'tenant' admite también a los roles operativos ADMIN y VENDEDOR.
 */
export function RequireRole({ role, children }) {
  const { isAuthenticated, role: currentRole } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  const allowed = role === 'tenant' ? ADMIN_PANEL_ROLES : [role]
  if (!allowed.includes(currentRole)) {
    // Un tenant no puede entrar a /master y viceversa: lo mandamos a su área.
    return <Navigate to={currentRole === 'superadmin' ? '/master' : '/admin'} replace />
  }
  return children
}
