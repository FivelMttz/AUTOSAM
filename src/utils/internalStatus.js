// ============================================================
// Estados operativos internos (Terminal de Gestión)
// Mapean a los 4 estados de la máquina de estados RF-04.
// El estado 'Vendido' se sigue usando para retirar del catálogo.
// ============================================================

export const OPERATIONAL_STATES = {
  garage: {
    key: 'garage',
    label: 'En el Garage',
    hint: 'Resguardo / Depósito',
    icon: 'warehouse',
    // clases tailwind
    ring: 'ring-secondary',
    dot: 'bg-secondary',
    text: 'text-secondary',
    badge: 'bg-secondary-container text-on-secondary-container',
    chip: 'bg-slate-100 text-slate-700',
    chipDot: 'bg-slate-500',
  },
  negocio: {
    key: 'negocio',
    label: 'En el Negocio',
    hint: 'Piso de venta / Exhibición',
    icon: 'storefront',
    ring: 'ring-emerald-600',
    dot: 'bg-emerald-600',
    text: 'text-emerald-700',
    badge: 'bg-emerald-100 text-emerald-800',
    chip: 'bg-emerald-50 text-emerald-700',
    chipDot: 'bg-emerald-500',
  },
  asignado: {
    key: 'asignado',
    label: 'Asignado',
    hint: 'Test drive / Operaciones',
    icon: 'assignment_turned_in',
    ring: 'ring-tertiary-container',
    dot: 'bg-tertiary-container',
    text: 'text-tertiary-container',
    badge: 'bg-blue-100 text-blue-800',
    chip: 'bg-blue-50 text-blue-700',
    chipDot: 'bg-blue-600',
  },
  taller: {
    key: 'taller',
    label: 'En el Taller',
    hint: 'Mantenimiento preventivo',
    icon: 'build',
    ring: 'ring-amber-500',
    dot: 'bg-amber-500',
    text: 'text-amber-700',
    badge: 'bg-amber-100 text-amber-900',
    chip: 'bg-amber-50 text-amber-700',
    chipDot: 'bg-amber-500',
  },
  vendido: {
    key: 'vendido',
    label: 'Vendido',
    hint: 'Retirado del catálogo público',
    icon: 'sell',
    ring: 'ring-error',
    dot: 'bg-error',
    text: 'text-error',
    badge: 'bg-error-container text-on-error-container',
    chip: 'bg-red-50 text-red-700',
    chipDot: 'bg-red-500',
  },
}

export const OPERATIONAL_LIST = Object.values(OPERATIONAL_STATES)

// Mapea el `status` del modelo (Disponible/Reservado/Vendido)
// a una clave operativa, con un campo opcional `operationalStatus`.
export function resolveOperationalKey(vehicle) {
  if (!vehicle) return 'negocio'
  if (vehicle.operationalStatus && OPERATIONAL_STATES[vehicle.operationalStatus]) {
    return vehicle.operationalStatus
  }
  if (vehicle.status === 'Vendido') return 'vendido'
  if (vehicle.status === 'Reservado') return 'asignado'
  return 'negocio'
}

// Deriva el `status` comercial a partir de una clave operativa.
export function commercialStatusFrom(operationalKey) {
  if (operationalKey === 'vendido') return 'Vendido'
  if (operationalKey === 'asignado') return 'Reservado'
  return 'Disponible'
}

export function operationalMeta(vehicle) {
  return OPERATIONAL_STATES[resolveOperationalKey(vehicle)] || OPERATIONAL_STATES.negocio
}
