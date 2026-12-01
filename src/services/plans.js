// ============================================================
// CATÁLOGO DE PLANES Y ADD-ONS (SRS v6.0 — Sección 2 y 4)
// ------------------------------------------------------------
// Define límites por plan y módulos premium de pago mensual.
// El "Plan Base Renta" es el contrato mínimo del SaaS.
// ============================================================

export const PLANS = [
  {
    id: 'base',
    name: 'Plan Base Renta',
    tag: 'Esencial',
    price: 1490,
    currency: 'MXN',
    interval: 'mes',
    limits: { vehicles: 25, photos: 3 },
    includes: ['Vitrina PWA + SSL', '5 Estados operativos', 'Dominio propio opcional'],
  },
  {
    id: 'pro',
    name: 'Plan Digital Pro',
    tag: 'Alto Desempeño',
    recommended: true,
    price: 2980,
    currency: 'MXN',
    interval: 'mes',
    limits: { vehicles: 60, photos: 6 },
    includes: ['Bot WhatsApp 24/7', 'Watermarking IA', 'FB Feed Sync', '6 fotos HD / auto'],
  },
  {
    id: 'enterprise',
    name: 'Suite Enterprise',
    tag: 'Ilimitado',
    price: 4890,
    currency: 'MXN',
    interval: 'mes',
    limits: { vehicles: Infinity, photos: Infinity },
    includes: ['Autos ilimitados', 'Fotos 4K ilimitadas', 'Multi-sucursal RBAC', '6 Add-ons incluidos'],
  },
]

export const ADDONS = [
  {
    id: 'bot_ia',
    name: 'Bot IA Conversacional 24/7 & Citas',
    short: 'Bot IA',
    icon: 'smart_toy',
    price: 350,
    description: 'Respuestas autónomas basadas en inventario real. Agenda y reserva citas con ubicación GPS.',
  },
  {
    id: 'editor_ia',
    name: 'Editor IA & Watermarking',
    short: 'Editor IA',
    icon: 'auto_fix_high',
    price: 420,
    description: 'Mejora fotográfica con IA y marcos corporativos con logo, marca, modelo, precio y contacto.',
  },
  {
    id: 'calculadora',
    name: 'Calculadora Financiera & Cotizador',
    short: 'Calc. Financiera',
    icon: 'calculate',
    price: 390,
    description: 'Calcula enganche, tasa y cuotas. Genera tarjetas financieras en PDF/Imagen.',
  },
  {
    id: 'calendario',
    name: 'Calendario Vehicular & Impresión Anual',
    short: 'Calendario',
    icon: 'calendar_month',
    price: 310,
    description: 'Agenda de pruebas de manejo y mantenimientos. Diseñador de calendarios físicos Ene–Dic.',
  },
  {
    id: 'historias',
    name: 'Motor de Historias Multicanal',
    short: 'Historias 9:16',
    icon: 'auto_awesome',
    price: 360,
    description: 'Tarjetas verticales 9:16 programadas para estados de mensajería e historias de redes.',
  },
  {
    id: 'fb_feed',
    name: 'Publicador FB Feed & Despublicación',
    short: 'FB Sync',
    icon: 'share',
    price: 330,
    description: 'Posts diarios en Facebook y despublicación automática al marcar VENDIDA (< 5 min).',
  },
]

export const ADDON_BY_ID = Object.fromEntries(ADDONS.map((a) => [a.id, a]))

export function getPlan(planId) {
  return PLANS.find((p) => p.id === planId) || PLANS[0]
}

/** Precio mensual total = plan + add-ons activos. */
export function monthlyPrice(planId, addonIds = []) {
  const plan = getPlan(planId)
  const addonsTotal = (addonIds || []).reduce((sum, id) => sum + (ADDON_BY_ID[id]?.price || 0), 0)
  return plan.price + addonsTotal
}

export const PLAN_IDS = PLANS.map((p) => p.id)
