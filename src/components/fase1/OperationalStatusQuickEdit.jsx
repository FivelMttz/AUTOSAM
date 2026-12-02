// ============================================================
// Componente NUEVO (Fase 1 · Módulo 2.2)
// Actualización rápida del estatus operativo (5 estados excluyentes).
// ------------------------------------------------------------------
// INDEPENDIENTE: no modifica Inventory.jsx ni ningún otro archivo
// existente. Puede montarse en cualquier vista nueva del Core System.
// ============================================================

import { useState } from 'react'
import { OPERATIONAL_KEYS, OPERATIONAL_LABELS, setOperationalStatus } from '../../services/fase1Vehicle'
import { resolveOperationalKey } from '../../utils/internalStatus'

const DOT = {
  garage: 'bg-slate-500',
  negocio: 'bg-emerald-600',
  asignado: 'bg-blue-600',
  taller: 'bg-amber-500',
  vendido: 'bg-red-600',
}

/**
 * @param {object}   props
 * @param {object}   props.vehicle   Vehículo proveniente de la API.
 * @param {function} props.onUpdated Callback opcional con el vehículo actualizado.
 * @param {function} props.onError   Callback opcional (mensaje) ante error.
 */
export default function OperationalStatusQuickEdit({ vehicle, onUpdated, onError }) {
  const [current, setCurrent] = useState(() => resolveOperationalKey(vehicle))
  const [busy, setBusy] = useState(null)

  const change = async (key) => {
    if (key === current || busy) return
    setBusy(key)
    try {
      const updated = await setOperationalStatus(vehicle.id, key)
      setCurrent(key)
      onUpdated?.(updated)
    } catch (e) {
      onError?.(e.message || 'No se pudo actualizar el estatus')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="font-mono text-xs">
      <div className="flex items-center gap-1.5 flex-wrap">
        {OPERATIONAL_KEYS.map((key) => {
          const active = key === current
          return (
            <button
              key={key}
              type="button"
              onClick={() => change(key)}
              disabled={!!busy}
              className={[
                'px-2.5 py-1 rounded border font-bold uppercase tracking-wide transition',
                active
                  ? 'bg-neutral-900 text-white border-neutral-900'
                  : 'bg-white text-neutral-700 border-stone-300 hover:border-neutral-500',
                busy && !active ? 'opacity-50' : '',
              ].join(' ')}
              title={OPERATIONAL_LABELS[key]}
            >
              <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${DOT[key]}`} />
              {OPERATIONAL_LABELS[key]}
              {busy === key && <i className="fa-solid fa-spinner fa-spin ml-1.5" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
