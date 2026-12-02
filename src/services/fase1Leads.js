// ============================================================
// Servicio NUEVO (Fase 1 · Módulo 3.2) — NO modifica api.js existente.
// Consume los endpoints nuevos del expediente único / timeline.
// ============================================================

import { BASE_URL } from './config'

function authHeaders(extra = {}) {
  const token = localStorage.getItem('autos_am_token')
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}

async function getJson(path) {
  const res = await fetch(`${BASE_URL}${path}`, { headers: authHeaders() })
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText)
    throw new Error(`API ${res.status}: ${msg}`)
  }
  return res.json()
}

/** Historial cronológico de visitas de un expediente. */
export function getLeadTimeline(leadId) {
  return getJson(`/leads/${leadId}/timeline`)
}

/** Expediente completo: { lead, visits, totalVisits }. */
export function getLeadExpediente(leadId) {
  return getJson(`/leads/${leadId}/expediente`)
}

/** Busca el expediente por teléfono (10 dígitos). Devuelve { found, lead? }. */
export function findExpedienteByPhone(phone) {
  const clean = String(phone || '').replace(/\D/g, '')
  return getJson(`/leads/expediente/by-phone/${clean}`)
}
