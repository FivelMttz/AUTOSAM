// ============================================================
// SERVICIO MULTI-TENANT (mock local — SRS v6.0)
// ------------------------------------------------------------
// Gestiona el ciclo de vida de los tenants (agencias):
//  - Registro self-service (RF-01.1)
//  - Aprovisionamiento de subdominio + DNS/SSL simulado (RF-01.3)
//  - Activación condicionada a pago directo (RF-01.4)
//  - Gestión de plan y add-ons (Sección 4)
//  - Consumo de cupo de vehículos vs. plan (Sección 2)
//
// Persiste en localStorage. Para backend real: replicar estas
// funciones con request() (mismo patrón que services/api.js).
// ============================================================

import { API_MODE, request } from './config'
import { SEED_TENANTS, DEFAULT_TENANT_ID } from '../data/seedTenants'
import { getPlan, monthlyPrice } from './plans'

// ============================================================
// ADAPTADOR backend <-> front  (consola del administrador)
// ------------------------------------------------------------
// El backend (Tenant) ya trae casi todos los campos, pero:
//  - status usa 'suspended' (front muestra 'paused')
//  - lastPayment viene plano (lastPaymentAmount/…); el front lo
//    espera como objeto { amount, spei, date }
//  - id es UUID
// Rellenamos defaults de presentación que el backend no maneja.
// ============================================================

// backend -> front
export function mapTenantFromApi(t) {
  if (!t) return t
  const status = t.status === 'suspended' ? 'paused' : t.status
  const lastPayment =
    t.lastPaymentAmount != null
      ? { amount: t.lastPaymentAmount, spei: t.lastPaymentSpei || '', date: t.lastPaymentDate || null, validatedBy: 'manual' }
      : null
  return {
    id: t.id,
    tenantCode: t.tenantCode,
    schemaName: t.schemaName,
    agencyName: t.agencyName,
    legalName: t.legalName || t.agencyName,
    rfc: t.rfc || '',
    owner: t.owner || '',
    billingContact: t.owner || '',
    email: t.email,
    phone: t.phone || '',
    subdomain: t.subdomain,
    baseDomain: t.baseDomain || 'autosam.app',
    customDomain: t.customDomain || '',
    cnameOk: !!t.cnameOk,
    plan: t.plan || 'base',
    addons: t.addons || [],
    status,
    paid: !!t.paid,
    billingCycle: t.billingCycle || 'Mensual',
    region: t.region || 'Latam-East-1',
    tagline: t.tagline || '',
    logoUrl: t.logoUrl || '',
    whatsapp: t.whatsapp || '',
    address: t.address || '',
    brandColor: t.brandColor || '',
    createdAt: t.createdAt,
    lastPayment,
    identityVerified: true,
  }
}

// front -> backend (solo campos que el backend entiende)
export function mapTenantToApi(t) {
  return {
    tenantCode: t.tenantCode,
    agencyName: t.agencyName,
    legalName: t.legalName,
    rfc: t.rfc,
    owner: t.owner,
    email: t.email,
    phone: t.phone,
    subdomain: t.subdomain,
    baseDomain: t.baseDomain || 'autosam.app',
    customDomain: t.customDomain,
    plan: t.plan || 'base',
    addons: t.addons || [],
    schemaName: t.schemaName,
    // GL-8: contraseña del dueño (el backend crea el usuario ADMIN del tenant).
    ...(t.password ? { password: t.password } : {}),
  }
}

const LS = {
  tenants: 'autos_am_tenants_v1',
  seeded: 'autos_am_tenants_seeded_v1',
}

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))

function ensureSeeded() {
  if (!localStorage.getItem(LS.seeded)) {
    write(LS.tenants, SEED_TENANTS)
    localStorage.setItem(LS.seeded, '1')
  }
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/** ID legible tipo TEN-XXX-#### consistente con el mockup. */
function makeTenantCode(city = 'SLP') {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `#TEN-${city.toUpperCase().slice(0, 3)}-${num}`
}

// ============================================================
// LECTURA
// ============================================================

export async function getTenants() {
  if (API_MODE === 'remote') return (await request('/tenants')).map(mapTenantFromApi)
  ensureSeeded()
  await delay(120)
  return read(LS.tenants, [])
}

export async function getTenantById(id) {
  if (API_MODE === 'remote') return mapTenantFromApi(await request(`/tenants/${id}`))
  ensureSeeded()
  await delay(80)
  return read(LS.tenants, []).find((t) => t.id === id) || null
}

export async function getDefaultTenant() {
  const t = await getTenantById(DEFAULT_TENANT_ID)
  return t
}

/** Verifica disponibilidad de subdominio en tiempo real (RF-01.1). */
export async function checkSubdomain(slug) {
  if (API_MODE === 'remote') return request(`/tenants/check-subdomain?slug=${slug}`)
  ensureSeeded()
  await delay(220)
  const clean = slugify(slug)
  const taken = read(LS.tenants, []).some((t) => t.subdomain === clean)
  return { slug: clean, available: !!clean && !taken }
}

// ============================================================
// REGISTRO SELF-SERVICE (RF-01.1 → RF-01.3)
// ============================================================

/**
 * Crea un tenant a partir del formulario comercial + OTP verificado.
 * Queda en estado 'provisioning' y SIN pago validado (paid=false),
 * por lo que el entorno se despliega en modo lectura hasta que el
 * admin central valide el pago directo (RF-01.4).
 */
export async function registerTenant(payload) {
  if (API_MODE === 'remote') return mapTenantFromApi(await request('/tenants', { method: 'POST', body: mapTenantToApi(payload) }))
  ensureSeeded()
  await delay(600)
  const list = read(LS.tenants, [])
  const slug = slugify(payload.subdomain || payload.agencyName)
  if (list.some((t) => t.subdomain === slug)) {
    throw new Error('Ese subdominio ya está ocupado')
  }
  const id = `ten-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const tenant = {
    id,
    tenantCode: makeTenantCode(payload.city),
    schemaName: `schema_tenant_${id.replace(/-/g, '_').slice(0, 16)}`,
    agencyName: payload.agencyName,
    legalName: payload.legalName || payload.agencyName,
    rfc: payload.rfc || '',
    owner: payload.owner,
    billingContact: payload.owner,
    email: payload.email,
    phone: payload.phone,
    subdomain: slug,
    baseDomain: 'autosam.app',
    customDomain: '',
    cnameOk: false,
    plan: payload.plan || 'base',
    addons: payload.addons || [],
    status: 'provisioning',
    paid: false,
    billingCycle: 'Mensual',
    createdAt: new Date().toISOString(),
    lastPayment: null,
    region: 'Latam-East-1',
    identityVerified: !!payload.identityVerified,
  }
  list.unshift(tenant)
  write(LS.tenants, list)
  return tenant
}

/**
 * Simula el aprovisionamiento DNS/SSL (RF-01.3, < 5s).
 * Tras finalizar, el tenant queda 'pending' de validación de pago.
 */
export async function provisionTenant(id) {
  if (API_MODE === 'remote') return mapTenantFromApi(await request(`/tenants/${id}/provision`, { method: 'POST' }))
  ensureSeeded()
  await delay(1600)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  list[idx] = { ...list[idx], status: 'pending', cnameOk: true }
  write(LS.tenants, list)
  return list[idx]
}

// ============================================================
// ACTIVACIÓN / PAGOS (RF-01.4)
// ============================================================

/** El admin central valida el pago directo y activa el entorno. */
export async function validatePayment(id, { amount, spei } = {}) {
  if (API_MODE === 'remote') return mapTenantFromApi(await request(`/tenants/${id}/validate-payment`, { method: 'POST', body: { amount, spei } }))
  ensureSeeded()
  await delay(400)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  const t = list[idx]
  const total = amount ?? monthlyPrice(t.plan, t.addons)
  list[idx] = {
    ...t,
    status: 'active',
    paid: true,
    lastPayment: { amount: total, spei: spei || String(Math.floor(10000 + Math.random() * 89999)), date: new Date().toISOString(), validatedBy: 'manual' },
  }
  write(LS.tenants, list)
  return list[idx]
}

/** Activa / pausa manualmente (switch del directorio). */
export async function setTenantActive(id, active) {
  if (API_MODE === 'remote') return mapTenantFromApi(await request(`/tenants/${id}/status`, { method: 'PUT', body: { active } }))
  ensureSeeded()
  await delay(250)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  list[idx] = { ...list[idx], status: active ? 'active' : 'paused' }
  write(LS.tenants, list)
  return list[idx]
}

/** Reescribe el CNAME / dominio personalizado (RF-01.5). */
export async function updateTenantDomain(id, { customDomain, subdomain }) {
  if (API_MODE === 'remote') {
    // El backend solo gestiona customDomain (el subdominio es único/inmutable).
    return mapTenantFromApi(await request(`/tenants/${id}/domain`, { method: 'PUT', body: { customDomain } }))
  }
  ensureSeeded()
  await delay(300)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  list[idx] = {
    ...list[idx],
    customDomain: customDomain ?? list[idx].customDomain,
    subdomain: subdomain ? slugify(subdomain) : list[idx].subdomain,
    cnameOk: true,
  }
  write(LS.tenants, list)
  return list[idx]
}

/** Actualiza la marca pública del tenant (nombre, logo, contacto, color). */
export async function updateTenantBrand(id, brand) {
  if (API_MODE === 'remote') {
    return mapTenantFromApi(
      await request(`/tenants/${id}/brand`, {
        method: 'PUT',
        body: {
          agencyName: brand.agencyName,
          tagline: brand.tagline,
          logoUrl: brand.logoUrl,
          phone: brand.phone,
          whatsapp: brand.whatsapp,
          address: brand.address,
          brandColor: brand.brandColor,
        },
      })
    )
  }
  ensureSeeded()
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  list[idx] = { ...list[idx], ...brand }
  write(LS.tenants, list)
  return list[idx]
}

// ============================================================
// PLAN & ADD-ONS (Sección 4)
// ============================================================

export async function setTenantPlan(id, plan) {
  if (API_MODE === 'remote') {
    return mapTenantFromApi(await request(`/tenants/${id}/plan`, { method: 'PUT', body: { plan } }))
  }
  ensureSeeded()
  await delay(200)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  list[idx] = { ...list[idx], plan }
  write(LS.tenants, list)
  return list[idx]
}

/** Alterna un add-on de un tenant. */
export async function toggleTenantAddon(id, addonId) {
  if (API_MODE === 'remote') {
    return mapTenantFromApi(await request(`/tenants/${id}/addons`, { method: 'PUT', body: { addonId } }))
  }
  ensureSeeded()
  await delay(200)
  const list = read(LS.tenants, [])
  const idx = list.findIndex((t) => t.id === id)
  if (idx === -1) throw new Error('Tenant no encontrado')
  const addons = new Set(list[idx].addons || [])
  if (addons.has(addonId)) addons.delete(addonId)
  else addons.add(addonId)
  list[idx] = { ...list[idx], addons: [...addons] }
  write(LS.tenants, list)
  return list[idx]
}

// ============================================================
// HELPERS DE PRESENTACIÓN / LÍMITES
// ============================================================

/** Consumo de cupo de vehículos vs. límite del plan. */
export function tenantUsage(tenant, vehicleCount = 0) {
  const plan = getPlan(tenant.plan)
  const limit = plan.limits.vehicles
  const unlimited = limit === Infinity
  const percent = unlimited ? 0 : Math.min(100, Math.round((vehicleCount / limit) * 100))
  return {
    count: vehicleCount,
    limit,
    unlimited,
    percent,
    remaining: unlimited ? Infinity : Math.max(0, limit - vehicleCount),
    atLimit: !unlimited && vehicleCount >= limit,
  }
}

export { DEFAULT_TENANT_ID }

// ============================================================
// CREDENCIALES DE ACCESO DEL TENANT (superadmin)
// ------------------------------------------------------------
// Devuelve los usuarios de acceso del tenant SIN contraseña.
// El alta/edición envía { email, name, password? } y el backend
// re-hashea la contraseña. Nunca se obtiene la contraseña actual.
// ============================================================

export async function getTenantUsers(tenantId) {
  if (API_MODE === 'remote') return request(`/tenants/${tenantId}/users`)
  // local: los usuarios de acceso no se persisten localmente
  return []
}

export async function createTenantUser(tenantId, payload) {
  if (API_MODE === 'remote') return request(`/tenants/${tenantId}/users`, { method: 'POST', body: payload })
  throw new Error('La gestión de credenciales requiere el backend (modo remoto)')
}

export async function updateTenantUser(tenantId, userId, payload) {
  if (API_MODE === 'remote') return request(`/tenants/${tenantId}/users/${userId}`, { method: 'PUT', body: payload })
  throw new Error('La gestión de credenciales requiere el backend (modo remoto)')
}

export async function deleteTenantUser(tenantId, userId) {
  if (API_MODE === 'remote') return request(`/tenants/${tenantId}/users/${userId}`, { method: 'DELETE' })
  throw new Error('La gestión de credenciales requiere el backend (modo remoto)')
}
