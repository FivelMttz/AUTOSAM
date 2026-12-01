import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { CATEGORIES, STATUSES } from '../../data/seedVehicles'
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
  chassis: '',
  description: '',
  images: { main: '', front: '', rear: '', interior: '', wheels: '' },
}

export default function VehicleForm({ initial, onDone, onCancel }) {
  const { addVehicle, editVehicle } = useApp()
  const { show } = useToast()
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(initial || {}) }))
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const setImage = (key, value) => setForm((f) => ({ ...f, images: { ...f.images, [key]: value } }))

  const runAI = async () => {
    if (!aiPrompt.trim()) {
      show('Escribe una descripción para generar la imagen', 'error')
      return
    }
    setAiBusy(true)
    try {
      const res = await generateAIImage({ prompt: aiPrompt, vehicleType: form.type })
      setImage('main', res.url)
      show('Imagen generada por IA (simulada localmente)', 'success')
    } catch {
      show('No se pudo generar la imagen', 'error')
    } finally {
      setAiBusy(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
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
        badge: form.badge || (form.type === 'moto' ? 'Moto' : 'Auto'),
      }
      if (initial?.id) {
        await editVehicle(initial.id, payload)
        show('Vehículo actualizado', 'success')
      } else {
        await addVehicle(payload)
        show('Vehículo publicado en el catálogo', 'success')
      }
      onDone?.()
    } catch {
      show('Error al guardar el vehículo', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 font-mono text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="Tipo">
          <select value={form.type} onChange={(e) => set('type', e.target.value)} className="input-field">
            <option value="auto">Auto</option>
            <option value="moto">Moto</option>
          </select>
        </Field>
        <Field label="Marca *">
          <input value={form.brand} onChange={(e) => set('brand', e.target.value)} className="input-field" placeholder="Porsche" />
        </Field>
        <Field label="Modelo *">
          <input value={form.model} onChange={(e) => set('model', e.target.value)} className="input-field" placeholder="911 Carrera" />
        </Field>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="Año">
          <input type="number" value={form.year} onChange={(e) => set('year', e.target.value)} className="input-field" />
        </Field>
        <Field label="Precio (USD)">
          <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} className="input-field" />
        </Field>
        <Field label="Kilometraje">
          <input type="number" value={form.km} onChange={(e) => set('km', e.target.value)} className="input-field" />
        </Field>
        <Field label="Estado de venta">
          <select value={form.status} onChange={(e) => set('status', e.target.value)} className="input-field">
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Field label="Categoría">
          <select value={form.category} onChange={(e) => set('category', e.target.value)} className="input-field">
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Transmisión">
          <select value={form.transmission} onChange={(e) => set('transmission', e.target.value)} className="input-field">
            <option value="manual">Manual</option>
            <option value="automatica">Automática</option>
          </select>
        </Field>
        <Field label="Motor (tipo)">
          <select value={form.engineType} onChange={(e) => set('engineType', e.target.value)} className="input-field">
            <option value="boxer">Bóxer</option>
            <option value="v8">V8</option>
            <option value="rotativo">Rotativo</option>
            <option value="turbo">Turbo / 6 Cil.</option>
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Motor (descripción)">
          <input value={form.engine} onChange={(e) => set('engine', e.target.value)} className="input-field" placeholder="3.2L Bóxer 6 Cilindros" />
        </Field>
        <Field label="Potencia">
          <input value={form.power} onChange={(e) => set('power', e.target.value)} className="input-field" placeholder="231 CV @ 5.900 rpm" />
        </Field>
        <Field label="Tracción">
          <input value={form.drivetrain} onChange={(e) => set('drivetrain', e.target.value)} className="input-field" placeholder="Trasera (RWD)" />
        </Field>
        <Field label="Chasis">
          <input value={form.chassis} onChange={(e) => set('chassis', e.target.value)} className="input-field" placeholder="Monocasco" />
        </Field>
        <Field label="Estado / Conservación">
          <input value={form.condition} onChange={(e) => set('condition', e.target.value)} className="input-field" placeholder="Excelente" />
        </Field>
        <Field label="Etiqueta (badge)">
          <input value={form.badge} onChange={(e) => set('badge', e.target.value)} className="input-field" placeholder="Nuevo ingreso" />
        </Field>
      </div>

      <Field label="Descripción">
        <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} className="input-field" />
      </Field>

      <div className="flex items-center gap-2">
        <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} id="featured" />
        <label htmlFor="featured" className="font-bold uppercase text-neutral-800">
          Destacar en portada
        </label>
      </div>

      {/* Imágenes + IA (RF-04) */}
      <div className="bg-amber-100/60 border border-amber-300 rounded p-3 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase text-neutral-800">
            <i className="fa-solid fa-wand-magic-sparkles text-crimson mr-1" /> Imágenes del vehículo
          </span>
          <span className="text-[10px] text-neutral-600">RF-04 · Generación asistida por IA</span>
        </div>

        <div className="flex gap-2">
          <input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe la foto: 'Porsche 911 targa rojo, tres cuartos frontal, taller'"
            className="input-field flex-1"
          />
          <button
            type="button"
            onClick={runAI}
            disabled={aiBusy}
            className="bg-neutral-900 hover:bg-black text-badge font-bold px-3 rounded uppercase whitespace-nowrap disabled:opacity-60"
          >
            <i className={`fa-solid ${aiBusy ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'} mr-1`} />
            {aiBusy ? 'Generando…' : 'Generar IA'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.keys(form.images).map((key) => (
            <Field key={key} label={key}>
              <input
                value={form.images[key]}
                onChange={(e) => setImage(key, e.target.value)}
                className="input-field text-[10px]"
                placeholder="https://…"
              />
            </Field>
          ))}
        </div>

        {form.images.main && (
          <img src={form.images.main} alt="preview" className="h-24 object-cover rounded border border-stone-400" />
        )}
      </div>

      <div className="flex gap-2 justify-end pt-2 border-t border-stone-300">
        <button type="button" onClick={onCancel} className="bg-stone-300 hover:bg-stone-400 px-4 py-2 rounded font-bold uppercase">
          Cancelar
        </button>
        <button type="submit" disabled={saving} className="btn-primary px-5 py-2 disabled:opacity-60">
          <i className={`fa-solid ${saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'} mr-1.5`} />
          {initial?.id ? 'Guardar cambios' : 'Publicar vehículo'}
        </button>
      </div>
    </form>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block font-bold text-neutral-800 uppercase mb-1 text-[10px]">{label}</label>
      {children}
    </div>
  )
}
