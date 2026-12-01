export const fmtPrice = (n, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n)

export const fmtNum = (n) => new Intl.NumberFormat('es-MX').format(n)

export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })

export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

export const fuelLabel = (t) =>
  ({ boxer: 'Bóxer', v8: 'V8', rotativo: 'Rotativo Wankel', turbo: 'Turbo / 6 Cil.' }[t] || t)

export const typeLabel = (t) => (t === 'moto' ? 'Moto' : 'Auto')

export const statusColor = (s) =>
  ({
    Disponible: 'bg-emerald-700',
    Reservado: 'bg-neutral-800',
    Vendido: 'bg-crimson',
  }[s] || 'bg-neutral-600')
