// ============================================================
// CONFIGURACIÓN DE LA API
// ------------------------------------------------------------
// API_MODE:
//   'local'  -> usa localStorage (por defecto, para trabajo local).
//   'remote' -> usa fetch contra BASE_URL (tu servidor real).
//
// Para conectar tu backend, cambia a 'remote' y define BASE_URL,
// por ejemplo: 'https://api.autosam.mx' o 'http://localhost:4000/api'
// ============================================================

export const API_MODE = 'remote' // conectado al backend local

export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Cliente HTTP genérico con manejo de errores y token opcional.
export async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const token = localStorage.getItem('autos_am_token')
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText)
    throw new Error(`API ${res.status}: ${msg}`)
  }
  return res.status === 204 ? null : res.json()
}
