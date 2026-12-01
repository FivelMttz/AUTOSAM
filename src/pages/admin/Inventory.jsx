import { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { fmtPrice, fmtNum, statusColor, typeLabel } from '../../utils/format'
import { STATUSES } from '../../data/seedVehicles'
import VehicleForm from './VehicleForm'
import Modal from '../../components/common/Modal'

export default function Inventory() {
  const { vehicles, changeStatus, removeVehicle } = useApp()
  const { show } = useToast()
  const [editing, setEditing] = useState(null) // vehicle | 'new' | null
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = useMemo(
    () =>
      vehicles.filter((v) => {
        const q = query.toLowerCase()
        const matchQ = !q || `${v.brand} ${v.model} ${v.year}`.toLowerCase().includes(q)
        const matchStatus = statusFilter === 'all' || v.status === statusFilter
        return matchQ && matchStatus
      }),
    [vehicles, query, statusFilter]
  )

  const onStatusChange = async (v, status) => {
    await changeStatus(v.id, status)
    show(
      status === 'Vendido'
        ? `"${v.brand} ${v.model}" marcado como VENDIDO y retirado del catálogo`
        : `Estado actualizado a ${status}`,
      status === 'Vendido' ? 'info' : 'success'
    )
  }

  const onDelete = async () => {
    if (!confirmDelete) return
    await removeVehicle(confirmDelete.id)
    show('Vehículo eliminado del inventario', 'info')
    setConfirmDelete(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-3">
        <div>
          <h1 className="font-masthead text-3xl sm:text-4xl text-white uppercase tracking-wide">Inventario</h1>
          <p className="text-[10px] sm:text-xs font-mono text-neutral-400 uppercase">
            Alta, edición y control de estado · RF-07
          </p>
        </div>
        <button onClick={() => setEditing('new')} className="btn-primary px-4 py-2.5 text-xs w-full sm:w-auto">
          <i className="fa-solid fa-plus mr-1.5" /> Nuevo vehículo
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar marca, modelo o año…"
            className="w-full bg-neutral-900 border border-neutral-700 rounded text-xs font-mono text-white p-2 pr-8 focus:outline-none focus:border-crimson"
          />
          <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-2.5 text-neutral-500 text-xs" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-neutral-900 border border-neutral-700 rounded text-xs font-mono text-white p-2 focus:outline-none focus:border-crimson"
        >
          <option value="all">Todos los estados</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className="text-xs font-mono text-neutral-400">{filtered.length} resultado(s)</span>
      </div>

      {/* Vista tarjetas (móvil) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 && (
          <p className="p-6 text-center text-neutral-500 text-xs font-mono bg-neutral-900 border border-neutral-800 rounded">
            No hay vehículos en el inventario.
          </p>
        )}
        {filtered.map((v) => (
          <div key={v.id} className="bg-neutral-900 border border-neutral-800 rounded p-3 space-y-2.5">
            <div className="flex gap-2.5">
              <img src={v.images?.main} alt="" className="w-16 h-12 object-cover rounded shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-white text-sm leading-tight">
                  {v.year} {v.brand} {v.model}
                </div>
                <div className="text-[10px] text-neutral-500 truncate">{v.engine}</div>
                <div className="flex items-center gap-2 mt-1 text-[11px] font-mono">
                  <span className="text-badge font-bold">{fmtPrice(v.price, v.currency)}</span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-neutral-400">{fmtNum(v.km)} km</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-neutral-800">
              <select
                value={v.status}
                onChange={(e) => onStatusChange(v, e.target.value)}
                className={`flex-1 text-white text-[11px] font-bold uppercase rounded px-2 py-2 border-0 focus:outline-none ${statusColor(v.status)}`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="text-black">
                    {s}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setEditing(v)}
                className="w-10 h-10 bg-neutral-700 hover:bg-neutral-600 rounded text-white"
                aria-label="Editar"
              >
                <i className="fa-solid fa-pen" />
              </button>
              <button
                onClick={() => setConfirmDelete(v)}
                className="w-10 h-10 bg-crimson/80 hover:bg-crimson rounded text-white"
                aria-label="Eliminar"
              >
                <i className="fa-solid fa-trash" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Table (desktop) */}
      <div className="hidden md:block overflow-x-auto bg-neutral-900 border border-neutral-800 rounded">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="text-left text-neutral-400 uppercase border-b border-neutral-800 bg-neutral-900">
              <th className="p-3">Vehículo</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">Precio</th>
              <th className="p-3">Km</th>
              <th className="p-3">Estado</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-neutral-500">
                  No hay vehículos en el inventario.
                </td>
              </tr>
            )}
            {filtered.map((v) => (
              <tr key={v.id} className="border-b border-neutral-800/70 hover:bg-neutral-800/40">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <img src={v.images?.main} alt="" className="w-12 h-9 object-cover rounded" />
                    <div>
                      <div className="font-bold text-white">
                        {v.year} {v.brand} {v.model}
                      </div>
                      <div className="text-[10px] text-neutral-500">{v.engine}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-neutral-300">{typeLabel(v.type)}</td>
                <td className="p-3 text-badge font-bold">{fmtPrice(v.price, v.currency)}</td>
                <td className="p-3 text-neutral-300">{fmtNum(v.km)}</td>
                <td className="p-3">
                  <select
                    value={v.status}
                    onChange={(e) => onStatusChange(v, e.target.value)}
                    className={`text-white text-[10px] font-bold uppercase rounded px-2 py-1 border-0 focus:outline-none ${statusColor(v.status)}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s} className="text-black">
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => setEditing(v)}
                      className="px-2 py-1 bg-neutral-700 hover:bg-neutral-600 rounded text-white"
                      title="Editar"
                    >
                      <i className="fa-solid fa-pen" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete(v)}
                      className="px-2 py-1 bg-crimson/80 hover:bg-crimson rounded text-white"
                      title="Eliminar"
                    >
                      <i className="fa-solid fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Editor */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} maxWidth="max-w-3xl">
          <h2 className="font-headline text-2xl font-bold uppercase text-neutral-900 mb-4">
            {editing === 'new' ? 'Publicar nuevo vehículo' : `Editar: ${editing.brand} ${editing.model}`}
          </h2>
          <VehicleForm
            initial={editing === 'new' ? null : editing}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <Modal open onClose={() => setConfirmDelete(null)} maxWidth="max-w-sm">
          <h2 className="font-headline text-xl font-bold uppercase text-neutral-900 mb-2">Confirmar eliminación</h2>
          <p className="text-xs font-mono text-neutral-700 mb-4">
            ¿Eliminar permanentemente <strong>{confirmDelete.year} {confirmDelete.brand} {confirmDelete.model}</strong> del
            inventario? Esta acción no se puede deshacer.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(null)} className="bg-stone-300 hover:bg-stone-400 px-4 py-2 rounded font-bold uppercase text-xs">
              Cancelar
            </button>
            <button onClick={onDelete} className="bg-crimson hover:bg-crimson-dark text-white px-4 py-2 rounded font-bold uppercase text-xs">
              Eliminar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
