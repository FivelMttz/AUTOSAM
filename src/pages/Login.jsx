import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { DEMO_CREDENTIALS } from '../services/auth'

export default function Login() {
  const { signIn, signInWithGoogle, loading, error } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [localError, setLocalError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setLocalError('')
    try {
      const s = await signIn({ email, password })
      const dest = redirectTo || (s.role === 'superadmin' ? '/master' : '/admin')
      navigate(dest, { replace: true })
    } catch {
      /* error mostrado por estado */
    }
  }

  const quick = (c) => {
    setEmail(c.email)
    setPassword(c.password)
    setLocalError('')
  }

  return (
    <div className="min-h-screen font-jakarta bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex items-center gap-2.5 justify-center mb-6">
          <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[24px]">directions_car</span>
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-xl font-extrabold text-on-surface leading-none uppercase tracking-tight">
              Autos AM Digital
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-secondary leading-tight mt-1">
              Cloud SaaS Enterprise · v6.0
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-on-surface">Iniciar sesión</h1>
            <p className="text-sm text-secondary">Accede a la consola de plataforma o a tu tienda.</p>
          </div>

          <form className="space-y-4" onSubmit={submit}>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-on-surface">Correo corporativo</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[18px]">mail</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@tuagencia.com"
                  className="w-full bg-surface-container-low text-on-surface text-sm pl-10 pr-3 py-2.5 rounded-lg focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-on-surface">Contraseña</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[18px]">lock</span>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-surface-container-low text-on-surface text-sm pl-10 pr-10 py-2.5 rounded-lg focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">{showPw ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            {(localError || error) && (
              <div className="flex items-center gap-2 text-sm text-error bg-error-container/50 px-3 py-2 rounded-lg">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {localError || error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-container hover:bg-primary text-white font-bold py-3 rounded-lg shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[20px]">login</span>
              {loading ? 'Ingresando…' : 'Entrar'}
            </button>
          </form>

          {/* Google (stub) */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-[11px] text-secondary uppercase font-bold">
              <span className="h-px flex-1 bg-outline-variant" /> o <span className="h-px flex-1 bg-outline-variant" />
            </div>
            <button
              type="button"
              onClick={() => signInWithGoogle('demo')}
              className="w-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface font-semibold py-2.5 rounded-lg transition flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">g_translate</span>
              Continuar con Google
              <span className="text-[10px] font-mono text-secondary">(demo)</span>
            </button>
          </div>

          <p className="text-center text-sm text-secondary">
            ¿Aún no tienes tu tienda?{' '}
            <Link to="/registro" className="text-primary font-bold hover:underline">Regístrate aquí</Link>
          </p>
        </div>

        {/* Credenciales demo */}
        <div className="mt-4 bg-surface-container-low rounded-xl p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">Credenciales de demostración</span>
          {DEMO_CREDENTIALS.map((c) => (
            <button
              key={c.email}
              onClick={() => quick(c)}
              className="w-full flex items-center justify-between gap-2 text-left bg-surface-container-lowest hover:bg-surface-container px-3 py-2 rounded-lg transition"
            >
              <span className="min-w-0">
                <span className="block text-[12px] font-bold text-on-surface truncate">{c.label}</span>
                <span className="block text-[11px] font-mono text-secondary truncate">{c.email} · {c.password}</span>
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary shrink-0">content_copy</span>
            </button>
          ))}
        </div>

        <div className="text-center mt-4">
          <Link to="/" className="text-[12px] text-secondary hover:text-primary font-semibold">
            ← Volver al catálogo público
          </Link>
        </div>
      </div>
    </div>
  )
}
