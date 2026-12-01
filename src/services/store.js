// ============================================================
// TIENDA PÚBLICA POR TENANT
// ------------------------------------------------------------
// Resuelve qué tienda mostrar según el host/puerto:
//
//  - <slug>.autosam.app           -> tienda del tenant <slug>
//  - <slug>.localhost             -> tienda del tenant <slug> (dev)
//  - cualquier host + ?tenant=slug -> tienda del tenant <slug>
//  - localhost / IP / dominio raíz -> TIENDA PRINCIPAL (admin)
//                                     = todos los vehículos
//
// La tienda principal es "la del administrador": muestra el
// inventario global de todos los tenants.
// ============================================================

import { API_MODE, request } from './config'
import { mapVehicleFromApi } from './api'

// Dominios raíz conocidos donde el primer label NO es un tenant.
const ROOT_DOMAINS = ['autosam.app', 'autosam.com', 'autosam.mx']

// Extrae el slug de tenant desde el host o desde ?tenant=.
export function resolveTenantSlug() {
  // 0) PRIORIDAD: si hay un tenant logueado, SIEMPRE su propia tienda.
  // Impide que un tenant acceda a la tienda global (u otra) quitando
  // el ?tenant= o visitando "/".
  try {
    const raw = localStorage.getItem('autos_am_session_v1')
    const session = raw ? JSON.parse(raw) : null
    if (session && session.role === 'tenant' && session.subdomain) {
      return String(session.subdomain).toLowerCase()
    }
  } catch (e) {}

  // 1) ?tenant=slug (útil en dev y para pruebas directas)
  try {
    const q = new URLSearchParams(window.location.search)
    const qp = q.get('tenant')
    if (qp) return qp.trim().toLowerCase()
  } catch {}

  // 2) Subdominio: <slug>.autosam.app
  const host = window.location.hostname.toLowerCase() // sin puerto
  // localhost / IP -> tienda principal
  if (host === 'localhost' || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return null
  }
  // <slug>.localhost -> tenant (dev con subdominio local)
  if (host.endsWith('.localhost')) {
    return host.slice(0, host.length - '.localhost'.length).split('.')[0] || null
  }
  for (const root of ROOT_DOMAINS) {
    if (host === root) return null // dominio raíz -> tienda principal
    if (host.endsWith(`.${root}`)) {
      const slug = host.slice(0, host.length - root.length - 1)
      if (slug && !slug.includes('.')) return slug
    }
  }
  const parts = host.split('.')
  // Genérico: 3+ labels -> el primero es el subdominio/tenant
  if (parts.length >= 3) return parts[0]
  // 2 labels (midominio.com) -> tienda principal
  return null
}

// Nombre por defecto de la tienda principal (la del administrador).
// Ruta a la tienda publica segun el usuario en sesion.
// tenant -> /?tenant=<subdomain> ; superadmin -> / (global)
export function tenantStorePath(user) {
  if (user && user.role === 'tenant' && user.subdomain) {
    return '/?tenant=' + encodeURIComponent(user.subdomain)
  }
  return '/'
}

export function hasOwnStore(user) {
  if (!user) return false
  return user.role === 'tenant' && !!user.subdomain
}

export const MAIN_BRAND = {
  id: null,
  agencyName: 'AUTOS AM',
  tagline: 'Revista y catálogo exclusivo de automóviles y motocicletas',
  logoUrl: null,
  phone: '+52 (444) 812-3456',
  whatsapp: '+52 (444) 987-6543',
  address: 'Av. del Motor #1988, San Luis Potosí, México',
  brandColor: '#ba1218',
  subdomain: null,
  isMain: true,
}

/**
 * Carga la tienda pública según el host/puerto.
 * @returns {{ brand: object, vehicles: array|null, slug: string|null, isMain: boolean, error: string|null }}
 */
export async function loadStore() {
  const slug = resolveTenantSlug()

  // Tienda principal (sin slug): marca "AUTOS AM" + todos los vehículos.
  if (!slug) {
    if (API_MODE === 'remote') {
      const all = await request('/vehicles?publicOnly=true').catch(() => [])
      return { brand: MAIN_BRAND, vehicles: (all || []).map(mapVehicleFromApi), slug: null, isMain: true, error: null }
    }
    return { brand: MAIN_BRAND, vehicles: null, slug: null, isMain: true, error: null }
  }

  // Tienda de un tenant concreto.
  if (API_MODE === 'remote') {
    try {
      const data = await request(`/public/store/${encodeURIComponent(slug)}`)
      return {
        brand: { ...data.tenant, isMain: false },
        vehicles: (data.vehicles || []).map(mapVehicleFromApi),
        slug,
        isMain: false,
        error: null,
      }
    } catch (e) {
      return {
        brand: { ...MAIN_BRAND, agencyName: 'Tienda no encontrada' },
        vehicles: [],
        slug,
        isMain: false,
        error: `No existe una tienda para "${slug}".`,
      }
    }
  }

  return { brand: { ...MAIN_BRAND, agencyName: slug }, vehicles: [], slug, isMain: false, error: null }
}
