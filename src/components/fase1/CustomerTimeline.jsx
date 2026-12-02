// ============================================================
// Componente NUEVO (Fase 1 · Módulo 3.2)
// Línea de Tiempo (Timeline) cronológica del cliente.
// ------------------------------------------------------------------
// INDEPENDIENTE: no modifica Leads.jsx ni ningún archivo existente.
// Se conecta desde una ruta/botón nuevo del Core System.
// ============================================================

import { useEffect, useState } from 'react'
import { getLeadTimeline, getLeadExpediente } from '../../services/fase1Leads'

function fmtDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('es-MX', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch {
    return iso
  }
}

const ORIGIN_COLOR = {
  redes: 'bg-blue-600',
  negocio: 'bg-emerald-600',
  otra: 'bg-stone-500',
}

/**
 * @param {object} props
 * @param {string} props.leadId            ID del expediente (lead).
 * @param {object} props.lead              (Opcional) Lead pre-cargado para cabecera.
 * @param {function} props.onError         Callback (mensaje) ante error.
 */
export default function CustomerTimeline({ leadId, lead: presetLead, onError }) {
  const [lead, setLead] = useState(presetLead || null)
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    Promise.all([getLeadTimeline(leadId), lead ? Promise.resolve(null) : getLeadExpediente(leadId)])
      .then(([timeline, exp]) => {
        if (!alive) return
        setVisits(Array.isArray(timeline) ? timeline : [])
        if (exp && exp.lead) setLead(exp.lead)
      })
      .catch((e) => {
        if (!alive) return
        setError(e.message || 'No se pudo cargar la línea de tiempo')
        onError?.(e.message)
      })
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [leadId])

  return (
    <div className="font-mono text-sm">
      <div className="mb-4">
        <h2 className="font-black uppercase tracking-wide text-neutral-900 text-base">
          <i className="fa-solid fa-clock-rotate-left text-crimson mr-2" />
          Línea de tiempo del cliente
        </h2>
        {lead && (
          <p className="text-xs text-neutral-600 mt-1">
            <strong>{lead.name}</strong> · {lead.phone}
            {lead.email ? ` · ${lead.email}` : ''}
            {lead.normalizedPhone ? ` · expediente ${lead.normalizedPhone}` : ''}
          </p>
        )}
      </div>

      {loading && (
        <p className="text-xs text-neutral-500">
          <i className="fa-solid fa-spinner fa-spin mr-1" /> Cargando historial…
        </p>
      )}

      {error && !loading && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">{error}</p>
      )}

      {!loading && !error && visits.length === 0 && (
        <p className="text-xs text-neutral-500">Sin visitas registradas aún.</p>
      )}

      {!loading && visits.length > 0 && (
        <ol className="relative border-l-2 border-stone-300 ml-2 space-y-5">
          {visits.map((v) => (
            <li key={v.id} className="ml-4">
              <span className={`absolute -left-[7px] mt-1 w-3 h-3 rounded-full ${ORIGIN_COLOR[v.origin] || 'bg-stone-500'}`} />
              <div className="text-[11px] text-neutral-500">{fmtDate(v.visitedAt)}</div>
              <div className="font-bold text-neutral-800">
                Visita · {String(v.origin || '').toUpperCase()}
                {v.originChannel ? ` (${v.originChannel})` : ''}
              </div>
              {v.sellerName && (
                <div className="text-xs text-neutral-600">
                  <i className="fa-solid fa-user-tie mr-1" /> Atendió: {v.sellerName}
                </div>
              )}
              {v.notes && <div className="text-xs text-neutral-700 mt-1 whitespace-pre-wrap">{v.notes}</div>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
