import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as auth from '../services/auth'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => auth.getSession())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onSession = (e) => setSession(e.detail || null)
    window.addEventListener('autos-am:session', onSession)
    return () => window.removeEventListener('autos-am:session', onSession)
  }, [])

  const signIn = useCallback(async (creds) => {
    setLoading(true)
    setError('')
    try {
      const s = await auth.login(creds)
      setSession(s)
      return s
    } catch (e) {
      setError(e.message || 'No se pudo iniciar sesión')
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const signInWithGoogle = useCallback(async (credential) => {
    setLoading(true)
    setError('')
    try {
      const s = await auth.loginWithGoogle(credential)
      setSession(s)
      return s
    } finally {
      setLoading(false)
    }
  }, [])

  const signOut = useCallback(() => {
    auth.logout()
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session,
      isAuthenticated: !!session,
      role: session?.role || null,
      isSuperAdmin: session?.role === 'superadmin',
      isTenant: session?.role === 'tenant',
      // GL-6: VENDEDOR accede al panel /admin igual que el antiguo rol tenant.
      isSeller: session?.role === 'VENDEDOR',
      isStaff: ['superadmin', 'tenant', 'ADMIN', 'VENDEDOR'].includes(session?.role),
      tenantId: session?.tenantId || null,
      loading,
      error,
      signIn,
      signInWithGoogle,
      signOut,
    }),
    [session, loading, error, signIn, signInWithGoogle, signOut]
  )

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
