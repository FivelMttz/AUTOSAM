// ============================================================
// VERIFICACIÓN DE IDENTIDAD POR OTP (RF-01.2)
// ------------------------------------------------------------
// Genera y "envía" (simulado) un código de 6 dígitos al número
// institucional del registro. En producción, este servicio
// enviará el código vía WhatsApp/SMS y validará contra backend.
// ============================================================

import { API_MODE, request } from './config'

const STORE = 'autos_am_otp_v1'
const TTL_MS = 5 * 60 * 1000 // el código expira en 5 minutos

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms))

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {}
  } catch {
    return {}
  }
}
function writeAll(map) {
  localStorage.setItem(STORE, JSON.stringify(map))
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

/**
 * Envía (simula) un código OTP al teléfono indicado.
 * @returns {{ phone, devCode }} devCode solo visible en modo local/demo.
 */
export async function sendOtp(phone) {
  if (API_MODE === 'remote') return request('/auth/otp/send', { method: 'POST', body: { phone } })
  await delay(600)
  const code = genCode()
  const map = readAll()
  map[phone] = { code, expiresAt: Date.now() + TTL_MS }
  writeAll(map)
  // En demo devolvemos el código para mostrarlo en la UI.
  return { phone, devCode: code, expiresAt: map[phone].expiresAt }
}

/**
 * Verifica el código OTP.
 * @returns {boolean}
 */
export async function verifyOtp(phone, code) {
  if (API_MODE === 'remote') return request('/auth/otp/verify', { method: 'POST', body: { phone, code } })
  await delay(400)
  const entry = readAll()[phone]
  if (!entry) return false
  if (Date.now() > entry.expiresAt) return false
  return entry.code === String(code).trim()
}
