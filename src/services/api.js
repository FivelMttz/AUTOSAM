// ============================================================
// CAPA DE SERVICIOS (API mock -> local)
// ------------------------------------------------------------
// Toda la app consume datos SOLO a través de estas funciones.
// Hoy persisten en localStorage. Para conectar tu backend real:
//   1. Cambia el modo en src/services/config.js a 'remote'.
//   2. Ajusta BASE_URL en config.js.
//   3. Cada función ya tiene preparado el fetch() equivalente.
// El resto de la app NO necesita cambios.
// ============================================================

import { API_MODE, BASE_URL, request } from './config'
import { SEED_VEHICLES } from '../data/seedVehicles'

// ============================================================
// ADAPTADOR backend -> forma que espera la UI
// ------------------------------------------------------------
// El backend devuelve un modelo minimalista { id, brand, model, year,
// price, currency, type, color, status, featured, images:[] }.
// La UI espera además: images:{main,...}, km, engine, power,
// description, badge, transmission, operationalStatus, etc.
// Rellenamos con defaults razonables y, si coincide con el seed,
// usamos sus fotos/ficha para que el catálogo se vea completo.
// ============================================================

// Busca en la semilla un vehículo por marca+modelo+año para reutilizar imágenes/ficha.
function findSeedMatch(v) {
  const norm = (s) => String(s || '').toLowerCase().trim()
  return (
    SEED_VEHICLES.find(
      (s) =>
        norm(s.brand) === norm(v.brand) &&
        norm(s.model).includes(norm(v.model)) &&
        Number(s.year) === Number(v.year)
    ) ||
    SEED_VEHICLES.find((s) => norm(s.brand) === norm(v.brand) && norm(s.model).includes(norm(v.model))) ||
    null
  )
}

const TYPE_IMG = {
  auto: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80',
  moto: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80',
}

// Mapea un vehículo del backend a la forma que consume la UI.
export function mapVehicleFromApi(v) {
  if (!v) return v
  const seed = findSeedMatch(v)
  const type = v.type === 'moto' ? 'moto' : 'auto'
  // images: el back puede traer array de urls; el seed trae objeto {main,...}
  let images = seed?.images
  if (!images) {
    const arr = Array.isArray(v.images) ? v.images.filter(Boolean) : []
    const main = arr[0] || TYPE_IMG[type]
    images = { main, front: arr[1] || main, rear: arr[2] || main, wheels: arr[3] || main, interior: arr[4] || main }
  }
  const operationalStatus =
    v.operationalStatus ||
    (v.status === 'Vendido' ? 'vendido' : v.status === 'Reservado' ? 'asignado' : 'negocio')
  return {
    // defaults de la semilla (si existe) y luego lo real del backend
    ...(seed || {}),
    id: v.id,
    tenantId: v.tenantId ?? null,
    type,
    brand: v.brand,
    model: v.model,
    year: v.year,
    price: v.price,
    currency: v.currency || seed?.currency || 'MXN',
    color: v.color || seed?.color || '',
    status: v.status || 'Disponible',
    featured: v.featured ?? seed?.featured ?? false,
    images,
    // campos que el back no manda -> defaults/seed
    km: v.km ?? seed?.km ?? 0,
    engine: v.engine || seed?.engine || '',
    power: v.power || seed?.power || '',
    transmission: v.transmission || seed?.transmission || '',
    description: v.description || seed?.description || `${v.year} ${v.brand} ${v.model}`,
    badge: v.badge || seed?.badge || '',
    badgeColor: v.badgeColor || seed?.badgeColor || '#ba1214',
    operationalStatus,
    createdAt: v.createdAt || seed?.createdAt || new Date().toISOString(),
  }
}

// Mapea un vehículo de la forma de la UI -> payload del backend.
// Convierte images (objeto) a arreglo, normaliza enums, etc.
export function mapVehicleToApi(v) {
  const arr = []
  if (v.images && typeof v.images === 'object' && !Array.isArray(v.images)) {
    for (const k of ['main', 'front', 'rear', 'wheels', 'interior']) {
      if (v.images[k]) arr.push(v.images[k])
    }
  } else if (Array.isArray(v.images)) {
    arr.push(...v.images.filter(Boolean))
  }
  const normStatus = ['Disponible', 'Reservado', 'Vendido'].includes(v.status) ? v.status : 'Disponible'
  const normType = v.type === 'moto' ? 'moto' : 'auto'
  return {
    brand: v.brand,
    model: v.model,
    year: Number(v.year) || null,
    price: v.price != null ? Number(v.price) : null,
    currency: v.currency || 'MXN',
    type: normType,
    fuelType: v.fuelType || v.engineType || null,
    transmission: v.transmission || null,
    km: v.km != null ? Number(v.km) : null,
    color: v.color || null,
    vin: v.vin || v.chassis || null,
    description: v.description || null,
    images: arr,
    status: normStatus,
    operationalStatus: v.operationalStatus || null,
    featured: !!v.featured,
  }
}

const LS = {
  // v2: incluye campos de la Terminal interna (vin, color, operationalStatus)
  vehicles: 'autos_am_vehicles_v2',
  leads: 'autos_am_leads_v2',
  notifications: 'autos_am_notifications_v2',
  seeded: 'autos_am_seeded_v2',
}

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))

// ---------- Seed ----------
function ensureSeeded() {
  if (!localStorage.getItem(LS.seeded)) {
    write(LS.vehicles, SEED_VEHICLES)
    write(LS.leads, [])
    write(LS.notifications, [])
    localStorage.setItem(LS.seeded, '1')
  }
}

const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

// Tenant al que pertenecen los vehículos de la semilla (el tenant "Autos y Motos San Luis").
const SEED_TENANT_ID = 'ten-slp-2026'

// Rellena campos nuevos (Terminal interna) que la semilla antigua no trae.
// No sobrescribe valores ya existentes del usuario.
function normalizeVehicle(v) {
  const operationalStatus =
    v.operationalStatus ||
    (v.status === 'Vendido' ? 'vendido' : v.status === 'Reservado' ? 'asignado' : 'negocio')
  return {
    vin: v.chassis || '',
    color: '',
    acquisition: '',
    generalDetails: '',
    videoUrl: '',
    tenantId: SEED_TENANT_ID, // Multi-tenant: los vehículos semilla pertenecen a este tenant
    ...v,
    operationalStatus,
    tenantId: v.tenantId || SEED_TENANT_ID,
  }
}

// ============================================================
// VEHÍCULOS
// ============================================================

export async function getVehicles({ onlyPublic = false, tenantId = null } = {}) {
  if (API_MODE === 'remote') {
    const qs = new URLSearchParams()
    if (onlyPublic) qs.set('publicOnly', 'true')
    // El backend aísla por el tenant del JWT; no enviamos el id local.
    const q = qs.toString()
    const data = await request(`/vehicles${q ? `?${q}` : ''}`)
    return (data || []).map(mapVehicleFromApi)
  }
  ensureSeeded()
  await delay()
  let list = read(LS.vehicles, []).map(normalizeVehicle)
  // Aislamiento lógico por Tenant ID (RNF-01)
  if (tenantId) list = list.filter((v) => v.tenantId === tenantId)
  // RF-07: catálogo público oculta los vendidos
  if (onlyPublic) list = list.filter((v) => v.status !== 'Vendido')
  return list
}

export async function getVehicleById(id) {
  if (API_MODE === 'remote') return mapVehicleFromApi(await request(`/vehicles/${id}`))
  ensureSeeded()
  await delay(150)
  const found = read(LS.vehicles, []).find((v) => v.id === id)
  return found ? normalizeVehicle(found) : null
}

export async function createVehicle(data) {
  if (API_MODE === 'remote') return mapVehicleFromApi(await request('/vehicles', { method: 'POST', body: mapVehicleToApi(data) }))
  ensureSeeded()
  await delay()
  const list = read(LS.vehicles, [])
  const vehicle = {
    tenantId: SEED_TENANT_ID,
    ...data,
    id: data.id || uid(data.type === 'moto' ? 'moto' : 'auto'),
    createdAt: new Date().toISOString(),
  }
  list.unshift(vehicle)
  write(LS.vehicles, list)
  return vehicle
}

export async function updateVehicle(id, patch) {
  if (API_MODE === 'remote') return mapVehicleFromApi(await request(`/vehicles/${id}`, { method: 'PUT', body: mapVehicleToApi(patch) }))
  ensureSeeded()
  await delay()
  const list = read(LS.vehicles, [])
  const idx = list.findIndex((v) => v.id === id)
  if (idx === -1) throw new Error('Vehículo no encontrado')
  list[idx] = { ...list[idx], ...patch }
  write(LS.vehicles, list)
  return list[idx]
}

export async function deleteVehicle(id) {
  if (API_MODE === 'remote') return request(`/vehicles/${id}`, { method: 'DELETE' })
  ensureSeeded()
  await delay()
  const list = read(LS.vehicles, []).filter((v) => v.id !== id)
  write(LS.vehicles, list)
  return { ok: true }
}

// RF-07: marcar vendido (o cualquier estado) -> se retira del catálogo público
export async function setVehicleStatus(id, status) {
  if (API_MODE === 'remote') {
    return mapVehicleFromApi(await request(`/vehicles/${id}/status`, { method: 'PATCH', body: { status } }))
  }
  return updateVehicle(id, { status })
}

// ============================================================
// LEADS (SRS Registro y Gestión de Interesados)
// ------------------------------------------------------------
// Modelo enriquecido según el SRS del módulo de leads:
//   origin   -> RF-02 fuente obligatoria del lead
//   vehicles -> RF-03 uno o varios vehículos vinculados
//   status   -> RF-06 Nuevo | En Seguimiento | Cotizado |
//               Venta Cerrada | No Interesado
// Mantiene compatibilidad con vehicleId/vehicleName (catálogo).
// ============================================================

// Fuentes válidas (RF-02). Los canales de "Redes Sociales" se
// agrupan bajo el origen 'redes' con su detalle en originChannel.
export const LEAD_ORIGINS = [
  { value: 'redes', label: 'Redes Sociales', icon: 'share', sub: ['Facebook', 'Instagram', 'WhatsApp', 'TikTok'] },
  { value: 'negocio', label: 'Directo en el Negocio', icon: 'storefront', sub: [] },
  { value: 'otra', label: 'Otra Fuente', icon: 'more_horiz', sub: ['Recomendación', 'Llamada', 'Plática casual'] },
]

export const LEAD_STATUSES = ['Nuevo', 'En Seguimiento', 'Cotizado', 'Venta Cerrada', 'No Interesado']

const normalizeLead = (l) => {
  // Migración: leads antiguos traen status 'Contactado'/'Cerrado' y un solo vehículo.
  let status = l.status
  if (status === 'Contactado') status = 'En Seguimiento'
  if (status === 'Cerrado') status = 'Venta Cerrada'
  const vehicles =
    Array.isArray(l.vehicles) && l.vehicles.length
      ? l.vehicles
      : l.vehicleId
        ? [{ id: l.vehicleId, name: l.vehicleName || '' }]
        : []
  return {
    origin: 'otra',
    originChannel: '',
    notes: l.message || '',
    ...l,
    status: status || 'Nuevo',
    vehicles,
  }
}

export async function getLeads() {
  if (API_MODE === 'remote') {
    try {
      return await request('/leads')
    } catch (e) {
      if (/API (401|403)/.test(e.message)) return [] // sin sesión: catálogo público
      throw e
    }
  }
  ensureSeeded()
  await delay(150)
  return read(LS.leads, [])
    .map(normalizeLead)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export async function createLead(payload) {
  // payload: { name, phone, email, origin, originChannel, vehicles[], notes, status }
  if (API_MODE === 'remote') return request('/leads', { method: 'POST', body: payload })
  ensureSeeded()
  await delay()
  if (!payload.origin) {
    // Criterio de aceptación #1: no se guarda sin origen.
    throw new Error('La fuente u origen del lead es obligatoria')
  }
  const lead = normalizeLead({
    ...payload,
    id: uid('lead'),
    createdAt: new Date().toISOString(),
    status: payload.status || 'Nuevo',
  })
  const leads = read(LS.leads, [])
  leads.unshift(lead)
  write(LS.leads, leads)

  // RF-04: notificación inmediata al vendedor (simulada localmente)
  const vehicleLabel = lead.vehicles?.map((v) => v.name).filter(Boolean).join(', ')
  await pushNotification({
    title: 'Nuevo interesado',
    body: `${lead.name} está interesado en ${vehicleLabel || 'un vehículo'} (${lead.origin})`,
    leadId: lead.id,
  })

  return lead
}

export async function updateLead(id, patch) {
  if (API_MODE === 'remote') return request(`/leads/${id}`, { method: 'PUT', body: patch })
  ensureSeeded()
  await delay(150)
  const leads = read(LS.leads, [])
  const idx = leads.findIndex((l) => l.id === id)
  if (idx === -1) throw new Error('Lead no encontrado')
  if (patch.origin !== undefined && !patch.origin) {
    throw new Error('La fuente u origen del lead es obligatoria')
  }
  leads[idx] = { ...leads[idx], ...patch }
  write(LS.leads, leads)
  return leads[idx]
}

export async function updateLeadStatus(id, status) {
  return updateLead(id, { status })
}

export async function deleteLead(id) {
  if (API_MODE === 'remote') return request(`/leads/${id}`, { method: 'DELETE' })
  ensureSeeded()
  await delay(120)
  const leads = read(LS.leads, []).filter((l) => l.id !== id)
  write(LS.leads, leads)
  return { ok: true }
}

// ============================================================
// NOTIFICACIONES (RF-06)
// ============================================================

export async function getNotifications() {
  if (API_MODE === 'remote') {
    try {
      return await request('/notifications')
    } catch (e) {
      if (/API (401|403)/.test(e.message)) return []
      throw e
    }
  }
  ensureSeeded()
  return read(LS.notifications, [])
}

async function pushNotification(payload) {
  const notif = {
    ...payload,
    id: uid('notif'),
    read: false,
    createdAt: new Date().toISOString(),
  }
  const list = read(LS.notifications, [])
  list.unshift(notif)
  write(LS.notifications, list)
  // Emitimos evento para que la UI reaccione en tiempo real
  window.dispatchEvent(new CustomEvent('autos-am:notification', { detail: notif }))
  return notif
}

export async function markNotificationRead(id) {
  if (API_MODE === 'remote') return request(`/notifications/${id}`, { method: 'PUT' })
  const list = read(LS.notifications, [])
  const idx = list.findIndex((n) => n.id === id)
  if (idx !== -1) {
    list[idx].read = true
    write(LS.notifications, list)
  }
  return list
}

export async function clearNotifications() {
  if (API_MODE === 'remote') return request('/notifications', { method: 'DELETE' })
  write(LS.notifications, [])
}

// ============================================================
// IA DE IMÁGENES (RF-04) — simulación local
// En remoto, hará POST a tu endpoint de IA / storage.
// ============================================================

export async function generateAIImage({ prompt, vehicleType = 'auto' }) {
  if (API_MODE === 'remote') {
    return request('/ai/generate-image', { method: 'POST', body: { prompt, vehicleType } })
  }
  await delay(1200)
  // Placeholder local: devuelve una imagen categorizada.
  // Al conectar el server, reemplaza por la URL real devuelta.
  const pool =
    vehicleType === 'moto'
      ? [
          'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80',
        ]
      : [
          'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
          'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
        ]
  return {
    url: pool[Math.floor(Math.random() * pool.length)],
    prompt,
    generatedAt: new Date().toISOString(),
    note: 'Imagen simulada localmente. Conecta tu servicio de IA en /ai/generate-image.',
  }
}

export { BASE_URL, API_MODE }
