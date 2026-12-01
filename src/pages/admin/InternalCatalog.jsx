import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { fmtPrice, fmtNum } from '../../utils/format'
import {
  OPERATIONAL_LIST,
  operationalMeta,
  resolveOperationalKey,
  commercialStatusFrom,
} from '../../utils/internalStatus'
import VehicleDetailModal from '../../components/common/VehicleDetailModal'
import Modal from '../../components/common/Modal'

const PAGE_SIZE = 8

export default function InternalCatalog() {
  const { vehicles, editVehicle, removeVehicle } = useApp()
  const { user } = useAuth()
  const { show } = useToast()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // all | garage | negocio | asignado | taller | vendido
  const [view, setView] = useState('grid') // grid | table
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return vehicles.filter((v) => {
      const matchStatus = statusFilter === 'all' || resolveOperationalKey(v) === statusFilter
      const haystack = `${v.brand} ${v.model} ${v.year} ${v.vin || ''} ${v.chassis || ''} ${v.color || ''}`.toLowerCase()
      const matchQ = !q || haystack.includes(q)
      return matchStatus && matchQ
    })
  }, [vehicles, query, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const counts = useMemo(() => {
    const base = { all: vehicles.length }
    for (const s of OPERATIONAL_LIST) base[s.key] = 0
    for (const v of vehicles) base[resolveOperationalKey(v)] += 1
    return base
  }, [vehicles])

  const onStatusChange = async (v, key) => {
    const commercial = commercialStatusFrom(key)
    await editVehicle(v.id, { status: commercial, operationalStatus: key })
    show(
      key === 'vendido'
        ? `"${v.brand} ${v.model}" retirado del catálogo (Vendido)`
        : `Estado operativo: ${operationalMeta({ operationalStatus: key }).label}`,
      key === 'vendido' ? 'info' : 'success'
    )
  }

  const onDelete = async () => {
    if (!confirmDelete) return
    await removeVehicle(confirmDelete.id)
    show('Vehículo eliminado del inventario', 'info')
    setConfirmDelete(null)
  }

  const resetFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setPage(1)
  }

  return (
    <div className="font-jakarta">
      {/* Masthead editorial: CATÁLOGO INTERNO */}
      <div className="border-b-4 border-black pb-3 mb-5 sm:mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-masthead text-6xl xs:text-7xl sm:text-8xl md:text-9xl text-crimson leading-[0.85] tracking-tight select-none break-words">
              CATÁLOGO INTERNO
            </h1>
            <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest text-neutral-800 font-mono -mt-1">
              Terminal de gestión · {user?.agencyName || 'Autos y Motos de San Luis'}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-black text-white px-3 py-1.5 rounded shadow-sm self-start md:self-end shrink-0">
            <i className="fa-solid fa-warehouse text-red-500" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Acceso restringido · RF-01 — RF-07
            </span>
          </div>
        </div>
      </div>

      {/* Banner KPI + alta */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center justify-between flex-1 max-w-sm">
          <div className="flex flex-col">
            <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold">Inventario total</span>
            <span className="text-xl font-bold text-on-surface">
              {vehicles.length} <span className="text-sm font-normal text-secondary">unidades</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] uppercase font-bold">{counts.negocio} en negocio</span>
          </div>
        </div>
        <Link
          to="/admin/registrar"
          className="inline-flex items-center justify-center gap-2 bg-primary-container hover:bg-primary text-white font-semibold py-2.5 px-5 rounded-lg shadow-sm transition text-sm w-full sm:w-auto"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Cargar Nuevo Vehículo
        </Link>
      </div>

      {/* Buscador + filtros */}
      <div className="bg-surface-container-lowest rounded-xl p-4 md:p-5 shadow-sm mb-5 space-y-3">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[22px]">search</span>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar por marca, modelo, VIN, chasis o color..."
            className="w-full bg-surface-container-low text-on-surface placeholder:text-secondary pl-11 pr-3 py-3 rounded-lg text-sm focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container transition"
          />
        </div>
        {/* Pills de estado: scroll horizontal en móvil, wrap en desktop */}
        <div className="-mx-1 px-1 flex gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible">
          <FilterPill active={statusFilter === 'all'} onClick={() => { setStatusFilter('all'); setPage(1) }}>
            Todos <span className="opacity-60">({counts.all})</span>
          </FilterPill>
          {OPERATIONAL_LIST.map((s) => (
            <FilterPill
              key={s.key}
              active={statusFilter === s.key}
              onClick={() => { setStatusFilter(s.key); setPage(1) }}
            >
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${s.chipDot}`} /> {s.label}{' '}
              <span className="opacity-60">({counts[s.key]})</span>
            </FilterPill>
          ))}
        </div>
      </div>

      {/* Título sección + toggle vista */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base sm:text-lg font-bold uppercase text-on-surface tracking-tight">Catálogo General</h2>
          <span className="text-xs font-semibold text-secondary">{filtered.length} UNIDADES</span>
        </div>
        <div className="flex items-center gap-1 bg-surface-container rounded-lg p-1">
          <button
            onClick={() => setView('grid')}
            className={`px-2.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1 transition ${
              view === 'grid' ? 'bg-primary-container text-white' : 'text-secondary hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">grid_view</span>
            <span className="hidden sm:inline">Tarjetas</span>
          </button>
          <button
            onClick={() => setView('table')}
            className={`px-2.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1 transition ${
              view === 'table' ? 'bg-primary-container text-white' : 'text-secondary hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">table_rows</span>
            <span className="hidden sm:inline">Tabla</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-surface-container-lowest rounded-xl">
          <span className="material-symbols-outlined text-4xl text-secondary-fixed-dim">directions_car</span>
          <p className="text-sm font-semibold text-on-surface mt-2">No hay vehículos que coincidan.</p>
          <button onClick={resetFilters} className="mt-3 text-xs font-bold uppercase text-primary-container hover:underline">
            Limpiar filtros
          </button>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {pageItems.map((v) => (
            <CatalogCard
              key={v.id}
              vehicle={v}
              onView={() => setDetail(v)}
              onEdit={() => navigate(`/admin/registrar?id=${v.id}`)}
              onStatus={onStatusChange}
              onDelete={() => setConfirmDelete(v)}
            />
          ))}
        </div>
      ) : (
        <CatalogTable
          vehicles={pageItems}
          onView={setDetail}
          onEdit={(v) => navigate(`/admin/registrar?id=${v.id}`)}
          onStatus={onStatusChange}
          onDelete={setConfirmDelete}
        />
      )}

      {/* Paginación */}
      {filtered.length > PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
          <div className="text-sm text-secondary">
            Mostrando{' '}
            <span className="font-semibold text-on-surface">
              {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, filtered.length)}
            </span>{' '}
            de <span className="font-semibold text-on-surface">{filtered.length}</span> unidades
          </div>
          <div className="flex items-center gap-1">
            <PageBtn disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              <span className="material-symbols-outlined text-[16px]">chevron_left</span> Anterior
            </PageBtn>
            <span className="px-3 py-1 rounded-lg bg-inverse-surface text-inverse-on-surface text-xs font-bold">
              {currentPage}
            </span>
            <span className="text-secondary text-xs px-1">/ {totalPages}</span>
            <PageBtn disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Siguiente <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </PageBtn>
          </div>
        </div>
      )}

      {/* Modal detalle */}
      {detail && (
        <VehicleDetailModal
          vehicle={detail}
          onClose={() => setDetail(null)}
          onSchedule={() => {
            setDetail(null)
            show('Esta ficha no agenda citas desde el panel interno.', 'info')
          }}
        />
      )}

      {/* Confirmar eliminación */}
      {confirmDelete && (
        <Modal open onClose={() => setConfirmDelete(null)} maxWidth="max-w-sm">
          <h2 className="font-bold text-lg uppercase text-neutral-900 mb-2">Confirmar eliminación</h2>
          <p className="text-sm text-neutral-700 mb-4">
            ¿Eliminar permanentemente{' '}
            <strong>
              {confirmDelete.year} {confirmDelete.brand} {confirmDelete.model}
            </strong>{' '}
            del inventario? Esta acción no se puede deshacer.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(null)} className="bg-stone-300 hover:bg-stone-400 px-4 py-2 rounded font-bold uppercase text-xs">
              Cancelar
            </button>
            <button onClick={onDelete} className="bg-primary-container hover:bg-primary text-white px-4 py-2 rounded font-bold uppercase text-xs">
              Eliminar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function FilterPill({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
        active
          ? 'bg-inverse-surface text-inverse-on-surface shadow-sm'
          : 'bg-surface-container-lowest text-secondary hover:bg-surface-container border border-transparent'
      }`}
    >
      {children}
    </button>
  )
}

function PageBtn({ disabled, onClick, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-secondary hover:bg-surface-container text-xs font-semibold flex items-center gap-1 disabled:opacity-40 transition"
    >
      {children}
    </button>
  )
}

function CatalogCard({ vehicle, onView, onEdit, onStatus, onDelete }) {
  const meta = operationalMeta(vehicle)
  const [openStatus, setOpenStatus] = useState(false)

  return (
    <article className="relative flex flex-col bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 group">
      <div className="relative w-full aspect-[16/10] overflow-hidden rounded-t-xl bg-surface-container">
        <img
          src={vehicle.images?.main}
          alt={`${vehicle.brand} ${vehicle.model}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className={`absolute top-2 right-2 px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm ${meta.chip}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${meta.chipDot}`} /> {meta.label}
        </div>
        <div className="absolute bottom-2 left-2 flex items-center gap-1">
          <span className="px-1.5 py-0.5 rounded bg-inverse-surface/80 text-inverse-on-surface text-[11px] flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">
              {vehicle.type === 'moto' ? 'two_wheeler' : 'directions_car'}
            </span>
            {vehicle.type === 'moto' ? 'Moto' : 'Auto'}
          </span>
        </div>
      </div>
      <div className="p-3 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] uppercase tracking-wider text-secondary font-bold block">
                Marca: <span className="text-primary">{vehicle.brand}</span>
              </span>
              <h3 className="text-base font-bold text-on-surface leading-tight truncate">{vehicle.model}</h3>
            </div>
            <span className="text-[11px] font-bold text-primary px-2 py-0.5 rounded bg-surface-container shrink-0">
              Año {vehicle.year}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-secondary bg-surface-container-low/60 px-2 py-1 rounded mt-2">
            <span className="material-symbols-outlined text-[16px]">palette</span>
            <span className="truncate">
              <span className="font-semibold text-on-surface">Color:</span> {vehicle.color || '—'} •{' '}
              {fmtNum(vehicle.km)} km
            </span>
          </div>
          <div className="text-sm font-black text-primary mt-2">{fmtPrice(vehicle.price, vehicle.currency)}</div>
        </div>
        <div className="flex items-center justify-between pt-1 relative">
          <span className="text-[11px] uppercase text-secondary font-bold">ID: {shortId(vehicle.id)}</span>
          <div className="flex items-center gap-1">
            <IconBtn title="Ver ficha" onClick={onView} icon="visibility" hover="hover:bg-primary hover:text-white" />
            <IconBtn title="Modificar estado" onClick={() => setOpenStatus((v) => !v)} icon="sync_alt" />
            <IconBtn title="Editar" onClick={onEdit} icon="edit" />
            <IconBtn title="Eliminar" onClick={onDelete} icon="delete" hover="hover:bg-error hover:text-white" />
          </div>
          {openStatus && (
            <div className="absolute right-0 bottom-full mb-1 w-44 bg-surface-container-lowest rounded-lg shadow-xl border border-surface-container z-20 overflow-hidden">
              {OPERATIONAL_LIST.map((s) => (
                <button
                  key={s.key}
                  onClick={() => {
                    onStatus(vehicle, s.key)
                    setOpenStatus(false)
                  }}
                  className={`w-full text-left px-3 py-2 text-xs font-semibold flex items-center gap-2 hover:bg-surface-container transition ${
                    s.key === resolveOperationalKey(vehicle) ? 'bg-surface-container-low' : ''
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${s.chipDot}`} /> {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

function IconBtn({ title, onClick, icon, hover = 'hover:bg-surface-container' }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-lg bg-surface-container text-on-surface transition-colors ${hover}`}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  )
}

function CatalogTable({ vehicles, onView, onEdit, onStatus, onDelete }) {
  return (
    <div className="overflow-x-auto bg-surface-container-lowest rounded-xl shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low text-secondary text-[11px] uppercase tracking-wide">
            <th className="py-3 px-3">Vehículo</th>
            <th className="py-3 px-3">VIN / Chasis</th>
            <th className="py-3 px-3">Año / Km</th>
            <th className="py-3 px-3">Estado</th>
            <th className="py-3 px-3">Precio</th>
            <th className="py-3 px-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="text-[13px] text-on-surface">
          {vehicles.map((v) => {
            const meta = operationalMeta(v)
            return (
              <tr key={v.id} className="hover:bg-surface-container-low/60 transition-colors border-t border-surface-container">
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2">
                    <img src={v.images?.main} alt="" className="w-12 h-9 object-cover rounded shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {v.brand} {v.model}
                      </div>
                      <div className="text-[11px] text-secondary truncate">{v.engine}</div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-3 font-mono text-[11px] text-secondary">{v.vin || v.chassis || '—'}</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {v.year} • {fmtNum(v.km)} km
                </td>
                <td className="py-2.5 px-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${meta.chip}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.chipDot}`} /> {meta.label}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-bold text-primary whitespace-nowrap">{fmtPrice(v.price, v.currency)}</td>
                <td className="py-2.5 px-3">
                  <div className="flex justify-end gap-1">
                    <IconBtn title="Ver ficha" onClick={() => onView(v)} icon="visibility" hover="hover:bg-primary hover:text-white" />
                    <IconBtn title="Editar" onClick={() => onEdit(v)} icon="edit" />
                    <IconBtn title="Eliminar" onClick={() => onDelete(v)} icon="delete" hover="hover:bg-error hover:text-white" />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function shortId(id) {
  if (!id) return '—'
  const parts = String(id).split('-')
  return '#' + (parts[parts.length - 1] || id).slice(-4).toUpperCase()
}
