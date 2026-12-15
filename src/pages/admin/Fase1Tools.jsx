// ============================================================
// Página NUEVA (GL-5) — Herramientas del Core System (Fase 1)
// ------------------------------------------------------------------
// Compone las 3 vistas nuevas de Fase 1 SIN modificar Inventory.jsx,
// Leads.jsx, VehicleForm.jsx ni VehicleRegister.jsx:
//   1) Estatus operativo rápido (5 estados)  -> OperationalStatusQuickEdit
//   2) Subida de fotos con vista previa      -> VehiclePhotoUploader
//   3) Expediente / timeline del cliente     -> CustomerTimeline
// Se conecta por la ruta nueva /admin/herramientas en App.jsx.
// ============================================================

import { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import OperationalStatusQuickEdit from '../../components/fase1/OperationalStatusQuickEdit'
import VehiclePhotoUploader from '../../components/fase1/VehiclePhotoUploader'
import CustomerTimeline from '../../components/fase1/CustomerTimeline'
import { findExpedienteByPhone } from '../../services/fase1Leads'

export default function Fase1Tools() {
  const { vehicles, leads } = useApp()
  const { show } = useToast()

  const [vehicleId, setVehicleId] = useState('')
  const [leadPhone, setLeadPhone] = useState('')
  const [leadId, setLeadId] = useState('')
  const [looking, setLooking] = useState(false)
  const [lookupError, setLookupError] = useState('')

  const vehicle = useMemo(
    () => vehicles.find((v) => String(v.id) === String(vehicleId)) || null,
    [vehicles, vehicleId]
  )

  const vehicleLabel = (v) => `${v.year} ${v.brand} ${v.model}`

  const searchExpediente = async () => {
    setLookupError('')
    setLeadId('')
    const clean = leadPhone.replace(/\D/g, '')
    if (clean.length !== 10) {
      setLookupError('Ingresa un teléfono de 10 dígitos.')
      return
    }
    setLooking(true)
    try {
      const res = await findExpedienteByPhone(clean)
      if (res && res.lead) {
        setLeadId(res.lead.id)
      } else {
        setLookupError('No existe un expediente para ese teléfono.')
      }
    } catch (e) {
      setLookupError(e.message || 'No se pudo consultar el expediente.')
    } finally {
      setLooking(false)
    }
  }

  return (
    <div className="space-y-6 pb-24 md:pb-0">
      <div>
        <h1 className="font-masthead text-2xl sm:text-3xl md:text-4xl text-white uppercase tracking-wide">
          Herramientas del Core
        </h1>
        <p className="text-[10px] sm:text-xs font-mono text-neutral-400 uppercase">
          Estatus operativo · Fotos · Expediente único del cliente
        </p>
      </div>

      {/* 1) Estatus operativo rápido (5 estados) */}
      <section className="bg-white text-neutral-900 border border-neutral-800 rounded-lg p-4 space-y-3">
        <h2 className="font-black uppercase tracking-wide text-sm">
          <i className="fa-solid fa-arrows-rotate text-crimson mr-2" />
          Estatus operativo rápido
        </h2>
        <div className="font-mono text-xs">
          <label className="block font-bold uppercase text-[11px] text-neutral-700 mb-1">
            Vehículo
          </label>
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="w-full bg-white border border-neutral-300 rounded px-2 py-2 text-sm text-neutral-900"
          >
            <option value="">— Selecciona un vehículo —</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {vehicleLabel(v)}
              </option>
            ))}
          </select>
        </div>
        {vehicle ? (
          <OperationalStatusQuickEdit
            vehicle={vehicle}
            onUpdated={() => show('Estatus operativo actualizado', 'success')}
            onError={(m) => show(m, 'error')}
          />
        ) : (
          <p className="text-[11px] text-neutral-500 font-mono">
            Selecciona un vehículo para cambiar su estatus operativo (En el Garage, En el negocio, Asignado, En el taller, Vendido).
          </p>
        )}
      </section>

      {/* 2) Subida de fotos */}
      <section className="bg-white text-neutral-900 border border-neutral-800 rounded-lg p-4 space-y-3">
        <h2 className="font-black uppercase tracking-wide text-sm">
          <i className="fa-solid fa-cloud-arrow-up text-crimson mr-2" />
          Fotos del vehículo
        </h2>
        {vehicle ? (
          <VehiclePhotoUploader
            vehicleId={vehicle.id}
            existingUrls={vehicle.images || []}
            onUploaded={() => show('Fotos subidas correctamente', 'success')}
            onError={(m) => show(m, 'error')}
          />
        ) : (
          <p className="text-[11px] text-neutral-500 font-mono">
            Selecciona un vehículo arriba para gestionar sus fotografías (máx. 3 en Plan Base).
          </p>
        )}
      </section>

      {/* 3) Expediente único / Timeline del cliente */}
      <section className="bg-white text-neutral-900 border border-neutral-800 rounded-lg p-4 space-y-3">
        <h2 className="font-black uppercase tracking-wide text-sm">
          <i className="fa-solid fa-clock-rotate-left text-crimson mr-2" />
          Expediente único / Línea de tiempo
        </h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={leadPhone}
            onChange={(e) => setLeadPhone(e.target.value)}
            type="tel"
            inputMode="numeric"
            placeholder="Teléfono del cliente (10 dígitos)"
            className="flex-1 bg-white border border-neutral-300 rounded px-3 py-2 text-sm text-neutral-900 font-mono"
          />
          <button
            type="button"
            onClick={searchExpediente}
            disabled={looking}
            className="bg-neutral-900 hover:bg-black text-white font-bold text-xs uppercase px-4 py-2 rounded disabled:opacity-60"
          >
            <i className={`fa-solid ${looking ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'} mr-1.5`} />
            {looking ? 'Buscando…' : 'Buscar expediente'}
          </button>
        </div>
        {lookupError && (
          <p className="text-[11px] font-mono text-red-700 bg-red-50 border border-red-200 rounded p-2">
            {lookupError}
          </p>
        )}
        {leadId && (
          <div className="border-t border-neutral-200 pt-3">
            <CustomerTimeline leadId={leadId} onError={(m) => show(m, 'error')} />
          </div>
        )}
        {!leadId && !lookupError && leads.length > 0 && (
          <p className="text-[11px] text-neutral-500 font-mono">
            Busca por teléfono para ver el historial cronológico de visitas del cliente.
          </p>
        )}
      </section>
    </div>
  )
}
