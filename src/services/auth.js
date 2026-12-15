// ============================================================
// AUTENTICACIÓN (mock local — preparada para Google OAuth)
// ------------------------------------------------------------
// Roles:
//   'superadmin' -> consola /master (dueño de la plataforma)
//   'tenant'     -> PWA /admin del tenant (agencia suscriptora)
//
// Hoy valida credenciales contra una tabla mock en memoria.
// Más adelante: reemplazar login() por Google Identity Services
// (ver loginWithGoogle) y emitir/validar JWT (RNF-01).
// ============================================================

import { API_MODE, request } from './config'

const SESSION_KEY = 'autos_am_session_v1'

// Credenciales de demostración (NO usar en producción).
const DEMO_USERS = [
  {
    id: 'user-master',
    email: 'root@autosam.cloud',
    password: 'admin123',
    name: 'Admin Master',
    role: 'superadmin',
    tenantId: null,
  },
  {
    id: 'user-tenant',
    email: 'direccion@autossanluis.com',
    password: 'demo123',
    name: 'Carlos Mendoza',
    role: 'tenant',
    tenantId: 'ten-slp-2026',
  },
]

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms))

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else localStorage.removeItem(SESSION_KEY)
  // Compatibilidad con services/config: guarda token para fetch remoto
  if (session?.token) localStorage.setItem('autos_am_token', session.token)
  else localStorage.removeItem('autos_am_token')
  window.dispatchEvent(new CustomEvent('autos-am:session', { detail: session }))
  return session
}

export function logout() {
  saveSession(null)
}

/**
 * Login con email + contraseña.
 * @returns {{ id, email, name, role, tenantId, token }}
 */
export async function login({ email, password }) {
  if (API_MODE === 'remote') {
    const res = await request('/auth/login', { method: 'POST', body: { email, password } })
    // El backend responde { token, user:{ id,email,name,role,tenantId } }.
    // Lo aplanamos a la forma de sesión que usa la UI.
    const u = res.user || {}
    const session = {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      tenantId: u.tenantId ?? null,
      subdomain: u.subdomain ?? null,
      agencyName: u.agencyName ?? null,
      token: res.token,
    }
    return saveSession(session)
  }
  await delay()
  const found = DEMO_USERS.find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase().trim() && u.password === password
  )
  if (!found) throw new Error('Credenciales incorrectas')
  const { password: _pw, ...safe } = found
  const session = { ...safe, token: `mock.${btoa(found.email)}.${Date.now()}` }
  return saveSession(session)
}

/**
 * Placeholder para Google Sign-In.
 * Cuando conectes Google Identity Services, recibirás un credential JWT
 * de Google; envíalo al backend para validarlo y emitir tu propia sesión.
 */
export async function loginWithGoogle(googleCredential) {
  if (API_MODE === 'remote') {
    const res = await request('/auth/google', { method: 'POST', body: { credential: googleCredential } })
    return saveSession(res)
  }
  // Mock: inicia como tenant por defecto.
  await delay(300)
  const session = {
    id: 'user-google',
    email: 'google@demo.com',
    name: 'Usuario Google (demo)',
    role: 'tenant',
    tenantId: 'ten-slp-2026',
    token: `mock.google.${Date.now()}`,
    provider: 'google',
  }
  return saveSession(session)
}

// GL-1: las credenciales demo SOLO existen en desarrollo, nunca en el bundle de prod.
export const DEMO_CREDENTIALS = import.meta.env.DEV
  ? [
      { label: 'SuperAdmin (plataforma)', email: 'root@autosam.cloud', password: 'admin123', role: 'superadmin' },
      { label: 'Tenant (Autos & Motos San Luis)', email: 'direccion@autossanluis.com', password: 'demo123', role: 'tenant' },
    ]
  : []
