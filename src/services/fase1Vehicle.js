// ============================================================
// Servicio NUEVO (Fase 1 · Módulo 2) — NO modifica api.js existente.
// ------------------------------------------------------------------
// Operaciones del Core System que no existían en la capa anterior:
//   - Actualización rápida del estatus operativo (5 estados).
//   - Subida de fotos (multipart/form-data).
// Reutiliza la misma autenticación por Bearer token y BASE_URL del
// cliente existente, de modo que el flujo visual actual no cambia.
// ============================================================

import { BASE_URL } from './config'

function authHeaders(extra = {}) {
  const token = localStorage.getItem('autos_am_token')
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}

async function jsonRequest(path, { method = 'PATCH', body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText)
    throw new Error(`API ${res.status}: ${msg}`)
  }
  return res.status === 204 ? null : res.json()
}

// Claves históricas (compatibles con src/utils/internalStatus.js existente).
export const OPERATIONAL_KEYS = ['garage', 'negocio', 'asignado', 'taller', 'vendido']

// Etiquetas legibles del Core System (5 estados excluyentes).
export const OPERATIONAL_LABELS = {
  garage: 'En el Garage',
  negocio: 'En el negocio',
  asignado: 'Asignado',
  taller: 'En el taller',
  vendido: 'Vendido',
}

/**
 * Actualiza el estatus operativo de un vehículo (5 estados).
 * @param {string} vehicleId
 * @param {'garage'|'negocio'|'asignado'|'taller'|'vendido'} key
 */
export async function setOperationalStatus(vehicleId, key) {
  if (!OPERATIONAL_KEYS.includes(key)) {
    throw new Error(`Estatus operativo inválido: ${key}`)
  }
  return jsonRequest(`/vehicles/${vehicleId}/operational-status`, {
    method: 'PATCH',
    body: { operationalStatus: key },
  })
}

/**
 * Sube una o varias fotos de un vehículo (multipart/form-data).
 * El backend comprime, valida el tope del Plan Base (3 fotos) y
 * sincroniza `images[]` en la respuesta del vehículo.
 * @param {string} vehicleId
 * @param {File[]} files
 */
export async function uploadVehiclePhotos(vehicleId, files) {
  const list = Array.from(files || [])
  if (!list.length) throw new Error('No hay archivos para subir')
  const fd = new FormData()
  for (const f of list) fd.append('files', f)
  const res = await fetch(`${BASE_URL}/vehicles/${vehicleId}/photos`, {
    method: 'POST',
    headers: authHeaders(), // NO fijar Content-Type: el navegador pone el boundary
    body: fd,
  })
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText)
    throw new Error(`API ${res.status}: ${msg}`)
  }
  return res.json()
}

/** Elimina una foto concreta. */
export async function deleteVehiclePhoto(vehicleId, photoId) {
  return jsonRequest(`/vehicles/${vehicleId}/photos/${photoId}`, { method: 'DELETE' })
}
