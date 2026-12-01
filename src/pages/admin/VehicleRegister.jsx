import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { CATEGORIES } from '../../data/seedVehicles'
import {
  OPERATIONAL_LIST,
  resolveOperationalKey,
  commercialStatusFrom,
} from '../../utils/internalStatus'
import { generateAIImage } from '../../services/api'

const EMPTY = {
  type: 'auto',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  price: 0,
  currency: 'USD',
  category: 'deportivo',
  status: 'Disponible',
  operationalStatus: 'negocio',
  badge: '',
  badgeColor: '#ba1218',
  featured: false,
  transmission: 'manual',
  engineType: 'turbo',
  engine: '',
  power: '',
  drivetrain: '',
  km: 0,
  condition: '',
  chassis: '', // se usa como VIN / Núm. cuadro
  color: '',
  description: '',
  acquisition: '',
  generalDetails: '',
  videoUrl: '',
  images: { main: '', front: '', rear: '', interior: '', wheels: '' },
}

const TYPE_OPTIONS = [
  { key: 'auto', label: 'Automóvil', icon: 'directions_car' },
  { key: 'moto', label: 'Motocicleta', icon: 'two_wheeler' },
  { key: 'util', label: 'Utilitario', icon: 'local_shipping' },
]

const REQUIRED = ['brand', 'model', 'year', 'acquisition', 'operationalStatus', 'images.main']

export default function VehicleRegister() {
  const { addVehicle, editVehicle, vehicles, loading } = useApp()
  const { show } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editId = params.get('id')

  const [form, setForm] = useState(EMPTY)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // Carga inicial al editar
  useEffect(() => {
    if (loaded) return
    if (!editId) {
      setLoaded(true)
      return
    }
    const v = vehicles.find((x) => x.id === editId)
    if (v) {
      setForm({
        ...EMPTY,
        ...v,
        images: { ...EMPTY.images, ...(v.images || {}) },
        operationalStatus: resolveOperationalKey(v),
        chassis: v.chassis || v.vin || '',
        color: v.color || '',
        acquisition: v.acquisition || '',
        generalDetails: v.generalDetails || '',
        videoUrl: v.videoUrl || '',
      })
      setLoaded(true)
    } else if (!loading) {
      // Terminó la carga y no se encontró el vehículo (p. ej. fue eliminado)
      setLoaded(true)
    }
  }, [editId, vehicles, loading, loaded])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const setImage = (key, value) => setForm((f) => ({ ...f, images: { ...f.images, [key]: value } }))

  const completion = useMemo(() => {
    const filled = REQUIRED.filter((k) => {
      if (k === 'images.main') return !!form.images.main
      return form[k] !== '' && form[k] !== null && form[k] !== undefined
    }).length
    return { filled, total: REQUIRED.length }
  }, [form])

  const photos = ['main', 'front', 'rear', 'interior', 'wheels'].filter((k) => form.images[k])

  const runAI = async () => {
    if (!aiPrompt.trim()) {
      show('Describe la foto para generarla con IA', 'error')
      return
    }
    setAiBusy(true)
    try {
      const res = await generateAIImage({ prompt: aiPrompt, vehicleType: form.type === 'moto' ? 'moto' : 'auto' })
      const slot = form.images.main ? 'front' : 'main'
      setImage(slot, res.url)
      show(`Imagen generada (${slot === 'main' ? 'portada' : slot})`, 'success')
    } catch {
      show('No se pudo generar la imagen', 'error')
    } finally {
      setAiBusy(false)
    }
  }

  const submit = async () => {
    if (!form.brand || !form.model) {
      show('Marca y modelo son obligatorios', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        price: Number(form.price),
        km: Number(form.km),
        status: commercialStatusFrom(form.operationalStatus),
        vin: form.chassis,
        badge: form.badge || (form.type === 'moto' ? 'Moto' : 'Auto'),
      }
      if (editId) {
        await editVehicle(editId, payload)
        show('Vehículo actualizado correctamente', 'success')
      } else {
        await addVehicle(payload)
        show('Vehículo registrado y publicado en el catálogo', 'success')
      }
      navigate('/admin/inventario')
    } catch {
      show('Error al guardar el vehículo', 'error')
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setForm(EMPTY)
    setAiPrompt('')
  }

  return (
    <div className="font-jakarta pb-44 sm:pb-32">
      {/* Breadcrumb + metadata */}
      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-4 sm:p-5 mb-4 sm:mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-secondary font-semibold">
              <Link to="/admin/inventario" className="hover:text-primary transition">
                Inventario Interno
              </Link>
              <span className="text-secondary-fixed-dim">/</span>
              <span className="text-primary-container font-bold">{editId ? 'Editar Vehículo' : 'Alta de Vehículos'}</span>
              <span className="hidden sm:inline text-secondary-fixed-dim">•</span>
              <span className="hidden sm:inline font-mono text-[11px]">RF-01 — RF-04</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-on-surface tracking-tight">
              {editId ? 'Editar Vehículo' : 'Registro de Nuevo Vehículo'}
            </h1>
            <p className="text-[13px] sm:text-sm text-secondary max-w-3xl">
              Ingresa los atributos técnicos, estatus operativo y multimedia de inspección para auditoría digital.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-surface-container-low p-2 rounded-lg justify-between sm:justify-start sm:self-start">
            <div className="flex flex-col sm:text-right">
              <span className="text-[11px] text-secondary uppercase font-semibold">Integridad</span>
              <span className="text-sm font-bold text-on-surface">
                {completion.filled} / {completion.total} obligatorios
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary-container shrink-0">
              <span className="material-symbols-outlined text-[22px]">verified_user</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Columna izquierda */}
        <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-6">
          {/* Datos esenciales */}
          <Card accent="primary" title="Datos Esenciales de la Unidad" hint="* Campos requeridos">
            {/* Tipo */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-on-surface">
                Tipo de Vehículo <span className="text-primary">*</span>
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-surface-container-low rounded-lg">
                {TYPE_OPTIONS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => set('type', t.key)}
                    className={`py-2.5 rounded-md text-sm font-semibold flex items-center justify-center gap-1.5 transition ${
                      form.type === t.key
                        ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                        : 'text-secondary hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{t.icon}</span>
                    <span className="hidden xs:inline">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Marca / Modelo / Año */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <Input
                  label="Marca del Fabricante"
                  required
                  tag="RF-01"
                  value={form.brand}
                  onChange={(e) => set('brand', e.target.value)}
                  placeholder="ej. Porsche, Yamaha, Ford"
                  icon="sell"
                />
              </div>
              <div className="md:col-span-4">
                <Input
                  label="Modelo"
                  required
                  tag="RF-01"
                  value={form.model}
                  onChange={(e) => set('model', e.target.value)}
                  placeholder="ej. Cayman S, FZ25"
                  icon="commute"
                />
              </div>
              <div className="md:col-span-3">
                <Input
                  label="Año"
                  required
                  tag="Fab."
                  type="number"
                  min="1970"
                  max="2026"
                  value={form.year}
                  onChange={(e) => set('year', e.target.value)}
                  icon="calendar_today"
                />
              </div>
            </div>

            {/* Specs secundarias */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-surface-container-low rounded-lg">
              <MiniField label="VIN / Núm. Cuadro">
                <input
                  value={form.chassis}
                  onChange={(e) => set('chassis', e.target.value)}
                  placeholder="WP0AB298…"
                  className="w-full font-mono text-sm font-semibold text-on-surface bg-surface-container-lowest px-2.5 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-primary-container"
                />
              </MiniField>
              <MiniField label="Kilometraje">
                <input
                  type="number"
                  value={form.km}
                  onChange={(e) => set('km', e.target.value)}
                  placeholder="0"
                  className="w-full text-sm font-semibold text-on-surface bg-surface-container-lowest px-2.5 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-primary-container"
                />
              </MiniField>
              <MiniField label="Color Exterior">
                <input
                  value={form.color}
                  onChange={(e) => set('color', e.target.value)}
                  placeholder="Blanco Carrara"
                  className="w-full text-sm font-semibold text-on-surface bg-surface-container-lowest px-2.5 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-primary-container"
                />
              </MiniField>
            </div>

            {/* Precio / categoría / transmisión */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Input label="Precio (USD)" type="number" value={form.price} onChange={(e) => set('price', e.target.value)} />
              <Select
                label="Categoría"
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
                options={CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
              />
              <Select
                label="Transmisión"
                value={form.transmission}
                onChange={(e) => set('transmission', e.target.value)}
                options={[
                  { value: 'manual', label: 'Manual' },
                  { value: 'automatica', label: 'Automática' },
                ]}
              />
              <Select
                label="Destacado"
                value={form.featured ? 'yes' : 'no'}
                onChange={(e) => set('featured', e.target.value === 'yes')}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Sí, portada' },
                ]}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input label="Motor (descripción)" value={form.engine} onChange={(e) => set('engine', e.target.value)} placeholder="3.2L Bóxer 6 Cilindros" />
              <Input label="Potencia" value={form.power} onChange={(e) => set('power', e.target.value)} placeholder="231 CV @ 5.900 rpm" />
            </div>
          </Card>

          {/* Condiciones y trazabilidad */}
          <Card accent="tertiary" title="Condiciones, Trazabilidad y Adquisición">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-bold text-on-surface">
                  Descripción de Adquisición e Ingreso <span className="text-primary">*</span>
                </label>
                <span className="text-[11px] text-secondary">{form.acquisition.length} / 500</span>
              </div>
              <textarea
                value={form.acquisition}
                onChange={(e) => set('acquisition', e.target.value.slice(0, 500))}
                rows={4}
                placeholder="Origen, título automotor, inspección previa y documentación registral…"
                className="w-full bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-container resize-none leading-relaxed"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-bold text-on-surface">
                  Detalles Generales y Observaciones <span className="text-[11px] text-secondary font-normal">(Opcional)</span>
                </label>
              </div>
              <textarea
                value={form.generalDetails}
                onChange={(e) => set('generalDetails', e.target.value)}
                rows={3}
                placeholder="Accesorios, estado de cubiertas, detalles estéticos…"
                className="w-full bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-container resize-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-on-surface">Descripción comercial (catálogo)</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={2}
                placeholder="Texto que verá el cliente en el catálogo público…"
                className="w-full bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-container resize-none"
              />
            </div>
          </Card>
        </div>

        {/* Columna derecha */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-6">
          {/* Máquina de estados */}
          <Card accent="primary" title="Estatus Operativo" chip="RF-04">
            <p className="text-sm text-secondary -mt-1">
              Selecciona la condición física y comercial de la unidad. El estado "Vendido" lo retira del catálogo público.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {OPERATIONAL_LIST.filter((s) => s.key !== 'vendido').map((s) => {
                const active = form.operationalStatus === s.key
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => set('operationalStatus', s.key)}
                    className={`text-left p-3 rounded-xl h-24 flex flex-col justify-between transition-all ${
                      active
                        ? `bg-surface-container-lowest shadow-md ring-2 ${s.ring}`
                        : 'bg-surface-container-low hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className={`material-symbols-outlined text-[22px] ${active ? s.text : 'text-secondary'}`}>
                        {s.icon}
                      </span>
                      {active ? (
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${s.badge}`}>
                          Activo
                        </span>
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full bg-secondary-fixed-dim" />
                      )}
                    </div>
                    <div>
                      <span className={`block text-sm font-bold ${active ? s.text : 'text-on-surface'}`}>{s.label}</span>
                      <span className="text-[11px] text-secondary">{s.hint}</span>
                    </div>
                  </button>
                )
              })}
            </div>
            {/* Vendido (toggle) */}
            <label className="flex items-center gap-2 p-3 rounded-lg bg-surface-container-low cursor-pointer">
              <input
                type="checkbox"
                checked={form.operationalStatus === 'vendido'}
                onChange={(e) => set('operationalStatus', e.target.checked ? 'vendido' : 'negocio')}
                className="w-4 h-4 accent-red-700"
              />
              <span className="text-sm font-semibold text-on-surface">Marcar como Vendido</span>
              <span className="text-[11px] text-secondary">— se oculta del catálogo</span>
            </label>
          </Card>

          {/* Multimedia */}
          <Card accent="primary" title="Inspección Multimedia" chip="RF-02 / RF-03">
            {/* Generación IA */}
            <div className="flex gap-2">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Describe la foto para generarla con IA…"
                className="flex-1 bg-surface-container-low text-on-surface text-sm px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
              <button
                type="button"
                onClick={runAI}
                disabled={aiBusy}
                className="bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold px-3 rounded-lg uppercase disabled:opacity-60 flex items-center gap-1 whitespace-nowrap"
              >
                <span className={`material-symbols-outlined text-[18px] ${aiBusy ? 'animate-spin' : ''}`}>
                  {aiBusy ? 'autorenew' : 'auto_awesome'}
                </span>
                IA
              </button>
            </div>

            {/* Slots de imágenes */}
            <div className="grid grid-cols-3 gap-2.5">
              {['main', 'front', 'rear', 'interior', 'wheels'].map((key) => (
                <PhotoSlot
                  key={key}
                  label={key === 'main' ? 'Portada' : key}
                  url={form.images[key]}
                  onChange={(val) => setImage(key, val)}
                />
              ))}
            </div>
            <p className="text-[11px] text-secondary">
              {photos.length} imagen(es). La portada (<strong>main</strong>) es obligatoria.
            </p>

            {/* Video */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-on-surface">
                Video de Prueba / Marcha <span className="text-[11px] text-secondary font-normal">(Opcional · URL)</span>
              </label>
              <div className="flex items-center gap-2 bg-surface-container-low p-2 rounded-lg">
                <span className="material-symbols-outlined text-[22px] text-primary-container">videocam</span>
                <input
                  value={form.videoUrl}
                  onChange={(e) => set('videoUrl', e.target.value)}
                  placeholder="https://youtube.com/… o ruta del video"
                  className="flex-1 bg-transparent text-sm text-on-surface focus:outline-none"
                />
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Barra inferior fija */}
      <aside className="fixed bottom-0 left-0 w-full z-30 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container shadow-[0_-4px_20px_rgba(0,0,0,0.06)] py-2.5 px-3 sm:py-3 sm:px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 justify-center sm:justify-start order-first sm:order-none">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${completion.filled === completion.total ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="text-[13px] sm:text-sm font-bold text-on-surface">
              {completion.filled === completion.total ? 'Validación OK' : 'Faltan campos obligatorios'}
              <span className="sm:hidden text-secondary font-normal"> ({completion.filled}/{completion.total})</span>
            </span>
          </div>
          <div className="flex items-stretch gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={discard}
              title="Descartar"
              className="flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-2.5 rounded-lg text-secondary hover:text-on-surface text-[13px] sm:text-sm font-bold hover:bg-surface-container transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              <span className="hidden xs:inline">Descartar</span>
            </button>
            <Link
              to="/admin/inventario"
              className="flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-[13px] sm:text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span className="hidden xs:inline">Cancelar</span>
            </Link>
            <button
              type="button"
              onClick={submit}
              disabled={saving}
              className="flex-[2] sm:flex-none justify-center px-3 sm:px-5 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-white text-[13px] sm:text-sm font-bold shadow-md transition flex items-center gap-1.5 sm:gap-2 disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[20px]">
                {saving ? 'autorenew' : 'add_task'}
              </span>
              <span className="truncate">{saving ? 'Guardando…' : editId ? 'Guardar' : 'Publicar'}</span>
              <span className="hidden sm:inline">{editId ? ' cambios' : ' vehículo'}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}

/* --- UI helpers --- */

const ACCENT_BAR = {
  primary: 'bg-primary-container',
  tertiary: 'bg-tertiary',
}

function Card({ accent = 'primary', title, chip, hint, children }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm flex flex-col gap-3.5 sm:gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`w-1.5 h-6 rounded-full shrink-0 ${ACCENT_BAR[accent] || ACCENT_BAR.primary}`} />
          <h2 className="text-[15px] sm:text-base font-bold text-on-surface truncate">{title}</h2>
        </div>
        {chip && (
          <span className="text-[10px] font-mono text-secondary uppercase bg-surface-container px-2 py-0.5 rounded">
            {chip}
          </span>
        )}
        {hint && <span className="text-[10px] font-bold text-primary uppercase tracking-wider">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function Input({ label, required, tag, icon, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-bold text-on-surface flex items-center justify-between">
        <span>
          {label} {required && <span className="text-primary">*</span>}
        </span>
        {tag && <span className="text-[10px] text-secondary font-normal">{tag}</span>}
      </label>
      <div className="relative">
        <input
          {...props}
          className="w-full bg-surface-container-low text-on-surface text-sm px-3 py-2.5 rounded-lg focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container transition"
        />
        {icon && (
          <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary-fixed-dim text-[18px]">
            {icon}
          </span>
        )}
      </div>
    </div>
  )
}

function Select({ label, options = [], ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-bold text-on-surface">{label}</label>
      <select
        {...props}
        className="w-full bg-surface-container-low text-on-surface text-sm px-3 py-2.5 rounded-lg focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container transition"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function MiniField({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] text-secondary uppercase font-semibold">{label}</span>
      {children}
    </div>
  )
}

function PhotoSlot({ label, url, onChange }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const commit = () => {
    const value = draft.trim()
    if (value) onChange(value)
    setEditing(false)
    setDraft('')
  }

  return (
    <div className="relative group rounded-lg overflow-hidden shadow-sm aspect-video bg-surface-container">
      {url ? (
        <>
          <img src={url} alt={label} className="w-full h-full object-cover" />
          {label.toLowerCase() === 'portada' && (
            <span className="absolute top-1.5 left-1.5 bg-inverse-surface/90 text-inverse-on-surface text-[9px] uppercase font-bold px-1.5 py-0.5 rounded">
              Portada
            </span>
          )}
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-error text-on-error flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
            title="Quitar"
          >
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(url || '')
              setEditing(true)
            }}
            className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
            title="Cambiar URL"
          >
            <span className="material-symbols-outlined text-[14px]">edit</span>
          </button>
        </>
      ) : editing ? (
        <input
          autoFocus
          value={draft}
          placeholder="Pega la URL y pulsa Enter"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') {
              setEditing(false)
              setDraft('')
            }
          }}
          className="w-full h-full text-[10px] p-1.5 bg-surface-container-lowest focus:outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft('')
            setEditing(true)
          }}
          className="w-full h-full flex flex-col items-center justify-center text-secondary hover:bg-surface-container transition"
        >
          <span className="material-symbols-outlined text-[22px]">add_a_photo</span>
          <span className="text-[9px] uppercase font-bold mt-0.5">{label}</span>
        </button>
      )}
    </div>
  )
}
