import { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/common/Modal'
import { fmtDateTime } from '../../utils/format'
import { LEAD_ORIGINS, LEAD_STATUSES } from '../../services/api'

const ORIGIN_META = Object.fromEntries(LEAD_ORIGINS.map((o) => [o.value, o]))

const STATUS_STYLE = {
  'Nuevo': 'bg-crimson text-white',
  'En Seguimiento': 'bg-amber-500 text-black',
  'Cotizado': 'bg-sky-600 text-white',
  'Venta Cerrada': 'bg-emerald-700 text-white',
  'No Interesado': 'bg-neutral-700 text-neutral-300',
}

const ORIGIN_STYLE = {
  redes: 'bg-indigo-600 text-white',
  negocio: 'bg-badge text-black',
  otra: 'bg-neutral-700 text-neutral-200',
}

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  origin: '',
  originChannel: '',
  vehicles: [],
  notes: '',
  status: 'Nuevo',
}

const normalizePhone = (raw) => (raw || '').replace(/\D/g, '').replace(/^52(\d{10})$/, '$1')
const isValidPhone = (raw) => normalizePhone(raw).length === 10

export default function Leads() {
  const { leads, vehicles, setLeadStatus, submitLead, editLead, removeLead } = useApp()
  const { show } = useToast()

  const [search, setSearch] = useState('')
  const [fOrigin, setFOrigin] = useState('all')
  const [fStatus, setFStatus] = useState('all')
  const [fVehicle, setFVehicle] = useState('all')
  const [fFrom, setFFrom] = useState('')
  const [fTo, setFTo] = useState('')

  const [filtersOpen, setFiltersOpen] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const activeVehicles = useMemo(
    () => vehicles.filter((v) => v.status !== 'Vendido'),
    [vehicles]
  )

  const vehicleLabel = (v) => `${v.year} ${v.brand} ${v.model}`

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const qDigits = q.replace(/\D/g, '')
    return leads.filter((l) => {
      const matchQ =
        !q ||
        (l.name || '').toLowerCase().includes(q) ||
        (qDigits && (l.phone || '').replace(/\D/g, '').includes(qDigits)) ||
        (l.vehicles || []).some((v) => (v.name || '').toLowerCase().includes(q))
      const matchOrigin = fOrigin === 'all' || l.origin === fOrigin
      const matchStatus = fStatus === 'all' || l.status === fStatus
      const matchVehicle = fVehicle === 'all' || (l.vehicles || []).some((v) => v.id === fVehicle)
      const created = new Date(l.createdAt).getTime()
      const matchFrom = !fFrom || created >= new Date(fFrom + 'T00:00:00').getTime()
      const matchTo = !fTo || created <= new Date(fTo + 'T23:59:59').getTime()
      return matchQ && matchOrigin && matchStatus && matchVehicle && matchFrom && matchTo
    })
  }, [leads, search, fOrigin, fStatus, fVehicle, fFrom, fTo])

  const kpis = useMemo(() => {
    const total = leads.length
    const redes = leads.filter((l) => l.origin === 'redes').length
    const negocio = leads.filter((l) => l.origin === 'negocio').length
    const cerradas = leads.filter((l) => l.status === 'Venta Cerrada').length
    return { total, redes, negocio, cerradas }
  }, [leads])

  const activeFilterCount =
    (fOrigin !== 'all' ? 1 : 0) +
    (fStatus !== 'all' ? 1 : 0) +
    (fVehicle !== 'all' ? 1 : 0) +
    (fFrom ? 1 : 0) +
    (fTo ? 1 : 0)

  const anyFilter = search || activeFilterCount > 0

  const resetFilters = () => {
    setSearch('')
    setFOrigin('all')
    setFStatus('all')
    setFVehicle('all')
    setFFrom('')
    setFTo('')
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  const openEdit = (lead) => {
    setEditing(lead)
    setForm({
      name: lead.name || '',
      phone: lead.phone || '',
      email: lead.email || '',
      origin: lead.origin || '',
      originChannel: lead.originChannel || '',
      vehicles: lead.vehicles || [],
      notes: lead.notes || lead.message || '',
      status: lead.status || 'Nuevo',
    })
    setFormError('')
    setModalOpen(true)
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const toggleVehicle = (v) => {
    setForm((f) => {
      const has = f.vehicles.some((x) => x.id === v.id)
      return {
        ...f,
        vehicles: has
          ? f.vehicles.filter((x) => x.id !== v.id)
          : [...f.vehicles, { id: v.id, name: vehicleLabel(v) }],
      }
    })
  }

  const save = async () => {
    setFormError('')
    if (form.name.trim().length < 3) {
      setFormError('El nombre debe tener al menos 3 caracteres.')
      return
    }
    if (!isValidPhone(form.phone)) {
      setFormError('El teléfono debe tener 10 dígitos.')
      return
    }
    if (!form.origin) {
      setFormError('La Fuente / Origen del lead es obligatoria.')
      return
    }
    if (form.vehicles.length === 0) {
      setFormError('Selecciona al menos un vehículo de interés.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: normalizePhone(form.phone),
        email: form.email.trim(),
        origin: form.origin,
        originChannel: form.originChannel,
        vehicles: form.vehicles,
        notes: form.notes.trim(),
        message: form.notes.trim(),
        status: form.status,
      }
      if (editing) {
        await editLead(editing.id, payload)
        show(`Lead de ${payload.name} actualizado`, 'success')
      } else {
        await submitLead(payload)
        show(`Lead de ${payload.name} registrado`, 'success')
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(err.message || 'No se pudo guardar el lead.')
    } finally {
      setSaving(false)
    }
  }

  const quickStatus = async (lead, status) => {
    await setLeadStatus(lead.id, status)
    show(`Lead de ${lead.name} → ${status}`, 'info')
  }

  const del = async (lead) => {
    if (!window.confirm(`¿Eliminar el lead de ${lead.name}?`)) return
    await removeLead(lead.id)
    show('Lead eliminado', 'info')
  }

  return (
    <div className="space-y-4 pb-24 md:pb-0 max-w-full overflow-x-hidden">
      {/* Header + acción (desktop) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-masthead text-2xl sm:text-3xl md:text-4xl text-white uppercase tracking-wide">
            Interesados / Leads
          </h1>
          <p className="text-[10px] sm:text-xs font-mono text-neutral-400 uppercase">
            Captura y seguimiento de prospectos · SRS v1.0
          </p>
        </div>
        <button
          onClick={openCreate}
          className="hidden md:flex bg-crimson hover:bg-crimson-dark text-white text-xs font-bold uppercase px-4 py-2.5 rounded shadow items-center gap-2"
        >
          <i className="fa-solid fa-user-plus" /> Registrar interesado
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        <Kpi label="Leads" short="Total" value={kpis.total} icon="fa-address-book" />
        <Kpi label="Redes" short="Redes" value={kpis.redes} icon="fa-share-nodes" tone="indigo" />
        <Kpi label="Negocio" short="Piso" value={kpis.negocio} icon="fa-store" tone="amber" />
        <Kpi label="Cerradas" short="Ventas" value={kpis.cerradas} icon="fa-handshake" tone="emerald" />
      </div>

      {/* Buscador sticky + filtros */}
      <div className="sticky top-[104px] md:top-0 z-20 w-full py-2 bg-neutral-950/95 backdrop-blur border-b border-neutral-800 space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-xs" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type="search"
              inputMode="search"
              placeholder="Buscar nombre, teléfono o vehículo…"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-lg text-white text-sm pl-9 pr-3 py-2.5 min-h-[44px] focus:outline-none focus:border-crimson"
            />
          </div>
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className={`relative shrink-0 px-3 rounded-lg border min-h-[44px] min-w-[44px] flex items-center justify-center ${
              activeFilterCount > 0 || filtersOpen
                ? 'bg-crimson border-crimson text-white'
                : 'bg-neutral-800 border-neutral-700 text-neutral-300'
            }`}
            aria-label="Filtros"
          >
            <i className="fa-solid fa-sliders" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-badge text-black text-[9px] font-black rounded-full min-w-4 h-4 px-1 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Panel de filtros colapsable en móvil, siempre visible en desktop */}
        <div className={`${filtersOpen ? 'block' : 'hidden'} md:block`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 min-w-0">
            <FilterSelect label="Origen" value={fOrigin} onChange={setFOrigin}>
              <option value="all">Todos</option>
              {LEAD_ORIGINS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </FilterSelect>

            <FilterSelect label="Estatus" value={fStatus} onChange={setFStatus}>
              <option value="all">Todos</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </FilterSelect>

            <FilterSelect label="Vehículo" value={fVehicle} onChange={setFVehicle}>
              <option value="all">Todos</option>
              {activeVehicles.map((v) => (
                <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>
              ))}
            </FilterSelect>

            <div className="grid grid-cols-2 gap-2">
              <DateInput label="Desde" value={fFrom} onChange={setFFrom} />
              <DateInput label="Hasta" value={fTo} onChange={setFTo} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-neutral-500">
            <span className="text-white font-bold">{filtered.length}</span> de {leads.length} leads
          </span>
          {anyFilter && (
            <button onClick={resetFilters} className="text-[11px] font-bold uppercase text-badge hover:underline flex items-center gap-1">
              <i className="fa-solid fa-filter-circle-xmark" /> Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Listado */}
      {filtered.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded p-8 sm:p-10 text-center font-mono text-neutral-500">
          <i className="fa-solid fa-inbox text-3xl mb-2" />
          <p className="text-sm">{anyFilter ? 'Ningún lead coincide con los filtros.' : 'Aún no hay leads registrados.'}</p>
          {!anyFilter && (
            <button onClick={openCreate} className="mt-3 md:hidden bg-crimson text-white text-xs font-bold uppercase px-4 py-2 rounded">
              <i className="fa-solid fa-user-plus mr-1.5" /> Registrar el primero
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3 min-w-0">
          {filtered.map((l) => {
            const origin = ORIGIN_META[l.origin] || ORIGIN_META.otra
            return (
              <div key={l.id} className="bg-neutral-900 border border-neutral-800 rounded-lg p-3.5 space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-white text-sm truncate">{l.name}</div>
                    <div className="text-[10px] font-mono text-neutral-500">{fmtDateTime(l.createdAt)}</div>
                  </div>
                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${STATUS_STYLE[l.status] || STATUS_STYLE['Nuevo']}`}>
                    {l.status}
                  </span>
                </div>

                <span className={`inline-flex text-[9px] font-bold uppercase px-2 py-0.5 rounded items-center gap-1 ${ORIGIN_STYLE[l.origin] || ORIGIN_STYLE.otra}`}>
                  <i className={`fa-solid ${origin.icon}`} />
                  {origin.label}
                  {l.originChannel ? ` · ${l.originChannel}` : ''}
                </span>

                <div className="text-xs font-mono text-neutral-300 space-y-1 border-t border-neutral-800 pt-2">
                  <div className="flex items-start gap-1.5">
                    <i className="fa-solid fa-car mt-0.5 text-badge" />
                    <div className="min-w-0">
                      {(l.vehicles || []).length ? (
                        (l.vehicles || []).map((v) => (
                          <div key={v.id} className="truncate">{v.name || '—'}</div>
                        ))
                      ) : (
                        <span>—</span>
                      )}
                    </div>
                  </div>
                  <a href={`tel:${l.phone}`} className="flex items-center gap-1.5 hover:text-white min-h-[28px]">
                    <i className="fa-solid fa-phone text-neutral-500" /> {l.phone}
                  </a>
                  {l.email && (
                    <a href={`mailto:${l.email}`} className="flex items-center gap-1.5 truncate hover:text-white min-h-[28px]">
                      <i className="fa-solid fa-envelope text-neutral-500" /> <span className="truncate">{l.email}</span>
                    </a>
                  )}
                  {(l.notes || l.message) && (
                    <div className="text-neutral-400 italic pt-1 line-clamp-2">“{l.notes || l.message}”</div>
                  )}
                </div>

                <div className="flex gap-1.5 pt-1">
                  <a
                    href={`https://wa.me/52${normalizePhone(l.phone)}?text=${encodeURIComponent(
                      `Hola ${l.name}, le contactamos de AUTOS AM sobre ${(l.vehicles || []).map((v) => v.name).join(', ') || 'su vehículo de interés'}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold uppercase py-2.5 rounded min-h-[44px] flex items-center justify-center gap-1"
                  >
                    <i className="fa-brands fa-whatsapp" /> WhatsApp
                  </a>
                  <button
                    onClick={() => openEdit(l)}
                    className="px-3 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Editar lead"
                  >
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button
                    onClick={() => del(l)}
                    className="px-3 py-2.5 bg-neutral-800 hover:bg-red-900 text-neutral-300 rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Eliminar lead"
                  >
                    <i className="fa-solid fa-trash" />
                  </button>
                </div>

                <select
                  value={l.status}
                  onChange={(e) => quickStatus(l, e.target.value)}
                  className="w-full bg-neutral-800 border border-neutral-700 text-white text-xs rounded px-2 py-2.5 min-h-[44px] focus:outline-none"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
      )}

      {/* FAB (móvil) */}
      <button
        onClick={openCreate}
        className="md:hidden fixed bottom-5 right-4 z-30 bg-crimson text-white rounded-full shadow-2xl w-14 h-14 flex items-center justify-center active:scale-95 transition"
        aria-label="Registrar interesado"
      >
        <i className="fa-solid fa-user-plus text-lg" />
      </button>

      {/* Modal alta / edición (mobile-first, pantalla completa en móvil) */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="max-w-xl">
        <div className="text-neutral-900 w-full min-w-0">
          <div className="shrink-0">
            <h2 className="font-masthead text-2xl uppercase tracking-wide mb-0.5">
              {editing ? 'Editar interesado' : 'Registrar interesado'}
            </h2>
            <p className="text-[10px] font-mono uppercase text-neutral-500 mb-3">
              {editing ? `Folio ${editing.id}` : 'RF-01 · RF-02 · RF-03'}
            </p>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); save() }}
            className="font-mono text-xs"
          >
            <div className="space-y-3">
              <Field label="Nombre completo" required>
                <input
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="Ej. Roberto Gómez"
                  autoComplete="name"
                  className="input-field"
                />
              </Field>

              <div className="grid grid-cols-1 gap-3">
                <Field label="Teléfono / WhatsApp (10 dígitos)" required>
                  <input
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="4441234567"
                    className="input-field"
                  />
                </Field>
                <Field label="Correo electrónico (opcional)">
                  <input
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="roberto@ejemplo.com"
                    className="input-field"
                  />
                </Field>
              </div>

              {/* RF-02 Origen obligatorio */}
              <Field label="Origen / Fuente" required>
                <div className="grid grid-cols-3 gap-1.5">
                  {LEAD_ORIGINS.map((o) => (
                    <button
                      type="button"
                      key={o.value}
                      onClick={() => { set('origin', o.value); set('originChannel', '') }}
                      className={`px-1 py-2.5 rounded border text-[10px] leading-tight font-bold uppercase flex flex-col items-center justify-center gap-1 min-h-[56px] transition ${
                        form.origin === o.value
                          ? 'border-crimson bg-crimson text-white'
                          : 'border-neutral-300 bg-white text-neutral-700 active:bg-neutral-100'
                      }`}
                    >
                      <i className={`fa-solid ${o.icon} text-base`} />
                      <span className="text-center">{o.value === 'negocio' ? 'Negocio' : o.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
                {form.origin && ORIGIN_META[form.origin].sub.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {ORIGIN_META[form.origin].sub.map((sub) => (
                      <button
                        type="button"
                        key={sub}
                        onClick={() => set('originChannel', form.originChannel === sub ? '' : sub)}
                        className={`px-2.5 py-2 rounded-lg text-[11px] font-bold min-h-[40px] ${
                          form.originChannel === sub ? 'bg-neutral-900 text-white' : 'bg-neutral-200 text-neutral-700 active:bg-neutral-300'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </Field>

              {/* RF-03 Vehículos (multi) */}
              <Field label="Vehículo(s) de interés" required>
                <div className="max-h-44 md:max-h-40 overflow-y-auto border border-neutral-300 rounded divide-y divide-neutral-200">
                  {activeVehicles.length === 0 && (
                    <p className="p-3 text-neutral-500">No hay vehículos activos en inventario.</p>
                  )}
                  {activeVehicles.map((v) => {
                    const checked = form.vehicles.some((x) => x.id === v.id)
                    return (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => toggleVehicle(v)}
                        className={`w-full flex items-center gap-2.5 px-3 py-3 text-left min-h-[48px] active:bg-neutral-100 ${checked ? 'bg-neutral-100' : ''}`}
                      >
                        <span className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-crimson border-crimson text-white' : 'border-neutral-400'}`}>
                          {checked && <i className="fa-solid fa-check text-[10px]" />}
                        </span>
                        <span className="text-[12px] text-neutral-800">
                          {vehicleLabel(v)}
                          <span className="text-neutral-400 ml-1">· {v.type === 'moto' ? 'Moto' : 'Auto'}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {form.vehicles.length > 0 && (
                  <p className="mt-1 text-[10px] text-neutral-500">{form.vehicles.length} vehículo(s) seleccionado(s)</p>
                )}
              </Field>

              <Field label="Notas / Observaciones (opcional)">
                <textarea
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  rows={2}
                  placeholder="Enganche disponible, auto a cambio, etc."
                  className="input-field resize-none"
                />
              </Field>

              <Field label="Estatus del lead" required>
                <select value={form.status} onChange={(e) => set('status', e.target.value)} className="input-field">
                  {LEAD_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>

              {formError && (
                <div className="flex items-center gap-2 bg-red-100 text-red-800 px-3 py-2 rounded text-[12px]">
                  <i className="fa-solid fa-circle-exclamation" /> {formError}
                </div>
              )}
            </div>

            {/* Footer sticky de acciones (siempre accesible en móvil) */}
            <div className="sticky bottom-0 z-10 bg-white pt-3 mt-3 border-t border-neutral-200 flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 bg-neutral-200 active:bg-neutral-300 text-neutral-800 font-bold uppercase py-3 rounded-lg min-h-[48px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-crimson active:bg-crimson-dark text-white font-bold uppercase py-3 rounded-lg min-h-[48px] disabled:opacity-60"
              >
                <i className={`fa-solid ${saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'} mr-1.5`} />
                {saving ? 'Guardando…' : editing ? 'Guardar' : 'Registrar'}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  )
}

function Kpi({ label, short, value, icon, tone }) {
  const tones = {
    indigo: 'text-indigo-400',
    amber: 'text-badge',
    emerald: 'text-emerald-400',
    default: 'text-neutral-300',
  }
  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-2 sm:p-3">
      <div className="flex items-center justify-between">
        <span className={`text-base sm:text-lg font-black ${tones[tone] || tones.default}`}>{value}</span>
        <i className={`fa-solid ${icon} text-neutral-600 text-xs sm:text-sm`} />
      </div>
      <div className="text-[9px] font-mono uppercase text-neutral-500 mt-0.5 truncate">
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{label}</span>
      </div>
    </div>
  )
}

function FilterSelect({ label, value, onChange, children }) {
  return (
    <div className="min-w-0">
      <label className="block text-[9px] font-mono uppercase text-neutral-500 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 max-w-full bg-neutral-800 border border-neutral-700 rounded-lg text-white text-[12px] px-2 py-2.5 min-h-[44px] focus:outline-none focus:border-crimson"
      >
        {children}
      </select>
    </div>
  )
}

function DateInput({ label, value, onChange }) {
  return (
    <div className="min-w-0">
      <label className="block text-[9px] font-mono uppercase text-neutral-500 mb-1">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 max-w-full bg-neutral-800 border border-neutral-700 rounded-lg text-white text-[12px] px-2 py-2.5 min-h-[44px] focus:outline-none focus:border-crimson"
      />
    </div>
  )
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block font-bold text-neutral-800 uppercase mb-1 text-[11px]">
        {label} {required && <span className="text-crimson">*</span>}
      </label>
      {children}
    </div>
  )
}
