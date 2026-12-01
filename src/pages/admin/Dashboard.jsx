import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { tenantStorePath, hasOwnStore } from '../../services/store'
import { fmtPrice, fmtDateTime } from '../../utils/format'

export default function Dashboard() {
  const { vehicles, leads, notifications } = useApp()
  const { user } = useAuth()

  const sold = vehicles.filter((v) => v.status === 'Vendido')
  const available = vehicles.filter((v) => v.status === 'Disponible')
  const reserved = vehicles.filter((v) => v.status === 'Reservado')
  const activeValue = [...available, ...reserved].reduce((s, v) => s + Number(v.price), 0)
  const soldValue = sold.reduce((s, v) => s + Number(v.price), 0)
  const newLeads = leads.filter((l) => l.status === 'Nuevo')

  const stats = [
    { label: 'Vehículos publicados', value: available.length + reserved.length, icon: 'fa-car-side', color: 'text-emerald-400' },
    { label: 'Reservados', value: reserved.length, icon: 'fa-clock', color: 'text-amber-400' },
    { label: 'Vendidos', value: sold.length, icon: 'fa-handshake', color: 'text-crimson' },
    { label: 'Leads nuevos', value: newLeads.length, icon: 'fa-user-plus', color: 'text-sky-400' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-masthead text-3xl sm:text-4xl text-white uppercase tracking-wide">Dashboard comercial</h1>
        <p className="text-[10px] sm:text-xs font-mono text-neutral-400 uppercase">
          Control de inventario en tiempo real · {user?.agencyName || 'Autos y Motos de San Luis'}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-neutral-900 border border-neutral-800 rounded p-4">
            <i className={`fa-solid ${s.icon} ${s.color} text-xl`} />
            <div className="font-masthead text-3xl text-white mt-1">{s.value}</div>
            <div className="text-[11px] font-mono uppercase text-neutral-400">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-neutral-900 border border-neutral-800 rounded p-4">
          <h2 className="text-xs font-bold uppercase text-badge mb-3 font-mono">Valor del inventario</h2>
          <div className="space-y-3">
            <ValueRow label="En exhibición (disponible + reservado)" value={fmtPrice(activeValue)} accent="text-emerald-400" />
            <ValueRow label="Vendido acumulado" value={fmtPrice(soldValue)} accent="text-crimson" />
            <ValueRow label="Valor total del inventario" value={fmtPrice(activeValue + soldValue)} accent="text-white" bold />
          </div>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-xs font-bold uppercase text-badge font-mono">Últimos interesados</h2>
            <Link to="/admin/leads" className="text-[10px] text-neutral-400 hover:text-white underline">
              Ver todos
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="text-xs text-neutral-500 font-mono py-6 text-center">Aún no hay leads registrados.</p>
          ) : (
            <ul className="space-y-2">
              {leads.slice(0, 4).map((l) => (
                <li key={l.id} className="flex justify-between items-center bg-neutral-800/60 rounded px-2.5 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">{l.name}</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      {(l.vehicles || []).map((v) => v.name).filter(Boolean).join(', ') || l.vehicleName || '—'}
                    </div>
                  </div>
                  <span className="text-[9px] font-mono text-neutral-500">{fmtDateTime(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to="/admin/inventario" className="btn-primary px-4 py-2 text-xs">
          <i className="fa-solid fa-plus mr-1.5" /> Gestionar inventario
        </Link>
        <Link to={tenantStorePath(user)} className="bg-neutral-800 hover:bg-neutral-700 text-badge font-bold px-4 py-2 rounded text-xs uppercase">
          <i className="fa-solid fa-store mr-1.5" /> {hasOwnStore(user) ? 'Ver mi tienda' : 'Ver tienda global'}
        </Link>
        {newLeads.length > 0 && (
          <span className="bg-crimson/20 text-crimson border border-crimson/40 rounded px-3 py-2 text-xs font-bold font-mono">
            <i className="fa-solid fa-bell mr-1.5" /> {newLeads.length} lead(s) sin contactar
          </span>
        )}
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded p-4">
        <h2 className="text-xs font-bold uppercase text-badge mb-3 font-mono">Actividad reciente</h2>
        {notifications.length === 0 ? (
          <p className="text-xs text-neutral-500 font-mono py-4 text-center">Sin actividad.</p>
        ) : (
          <ul className="space-y-1.5">
            {notifications.slice(0, 6).map((n) => (
              <li key={n.id} className="flex items-center gap-2 text-xs">
                <i className="fa-solid fa-circle text-[6px] text-crimson" />
                <span className="text-neutral-300">{n.body}</span>
                <span className="text-[9px] text-neutral-600 font-mono ml-auto">{fmtDateTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function ValueRow({ label, value, accent, bold }) {
  return (
    <div className="flex justify-between items-center border-b border-neutral-800 pb-2">
      <span className="text-[11px] font-mono text-neutral-400 uppercase">{label}</span>
      <span className={`font-mono ${bold ? 'text-lg font-black' : 'text-sm font-bold'} ${accent}`}>{value}</span>
    </div>
  )
}
