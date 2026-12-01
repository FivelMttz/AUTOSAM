import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { fmtPrice } from '../../utils/format'

export default function AppointmentForm({ vehicles = [], initialVehicleId, onDone, compact }) {
  const { submitLead, brand } = useApp()
  const { show } = useToast()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    vehicleId: initialVehicleId || vehicles[0]?.id || '',
    message: '',
  })
  const [sending, setSending] = useState(false)

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.vehicleId) {
      show('Selecciona un vehículo de interés', 'error')
      return
    }
    const vehicle = vehicles.find((v) => v.id === form.vehicleId)
    setSending(true)
    try {
      await submitLead({
        name: form.name,
        phone: form.phone,
        email: form.email,
        // RF-04: captura desde el catálogo digital público -> origen Redes Sociales
        origin: 'redes',
        originChannel: 'Catálogo Web',
        vehicles: vehicle
          ? [{ id: form.vehicleId, name: `${vehicle.year} ${vehicle.brand} ${vehicle.model}` }]
          : [],
        vehicleId: form.vehicleId,
        vehicleName: vehicle ? `${vehicle.year} ${vehicle.brand} ${vehicle.model}` : '',
        notes: form.message,
        message: form.message,
      })
      show(`¡Solicitud enviada! Un asesor de ${brand?.agencyName || 'AUTOS AM'} te contactará pronto.`, 'success')
      setForm({ name: '', phone: '', email: '', vehicleId: vehicles[0]?.id || '', message: '' })
      onDone?.()
    } catch (err) {
      show('Ocurrió un error al enviar. Intenta de nuevo.', 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 font-mono text-xs">
      <div>
        <label className="block font-bold text-neutral-800 uppercase mb-1">Nombre completo:</label>
        <input
          name="name"
          value={form.name}
          onChange={onChange}
          required
          placeholder="Ej. Roberto Gómez"
          className="input-field"
        />
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <div>
          <label className="block font-bold text-neutral-800 uppercase mb-1">Teléfono:</label>
          <input
            name="phone"
            value={form.phone}
            onChange={onChange}
            required
            type="tel"
            placeholder="+52 444 123 4567"
            className="input-field"
          />
        </div>
        <div>
          <label className="block font-bold text-neutral-800 uppercase mb-1">Correo electrónico:</label>
          <input
            name="email"
            value={form.email}
            onChange={onChange}
            required
            type="email"
            placeholder="roberto@ejemplo.com"
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="block font-bold text-neutral-800 uppercase mb-1">Vehículo de interés:</label>
        <select name="vehicleId" value={form.vehicleId} onChange={onChange} className="input-field">
          <option value="">— Selecciona un vehículo —</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.year} {v.brand} {v.model} — {fmtPrice(v.price, v.currency)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block font-bold text-neutral-800 uppercase mb-1">Comentario o consulta:</label>
        <textarea
          name="message"
          value={form.message}
          onChange={onChange}
          rows={compact ? 2 : 3}
          placeholder="¿Deseas consultar financiamiento o cotización especial?"
          className="input-field"
        />
      </div>

      <button
        type="submit"
        disabled={sending}
        className="w-full btn-primary py-3 text-sm shadow disabled:opacity-60"
      >
        <i className={`fa-solid ${sending ? 'fa-spinner fa-spin' : 'fa-paper-plane'} mr-2`} />
        {sending ? 'Enviando…' : `Confirmar cita con ${brand?.agencyName || 'AUTOS AM'}`}
      </button>
    </form>
  )
}
