// ============================================================
// Componente NUEVO (Fase 1 · Módulo 2.3)
// Subida directa de fotos con vista previa para el Core System.
// ------------------------------------------------------------------
// INDEPENDIENTE: no modifica VehicleForm.jsx ni VehicleRegister.jsx.
// Usa multipart/form-data contra POST /vehicles/{id}/photos.
// El backend comprime, valida el tope del Plan Base (3 fotos) y
// sincroniza images[] en la respuesta del vehículo.
// ============================================================

import { useRef, useState } from 'react'
import { uploadVehiclePhotos } from '../../services/fase1Vehicle'

const MAX_BASE_PHOTOS = 3 // tope del Plan Base (informativo en UI; se valida en backend)

/**
 * @param {object}   props
 * @param {string}   props.vehicleId
 * @param {string[]} props.existingUrls  URLs ya guardadas (images[]).
 * @param {function} props.onUploaded    Callback con el arreglo de fotos nuevas.
 * @param {function} props.onError       Callback (mensaje) ante error.
 */
export default function VehiclePhotoUploader({ vehicleId, existingUrls = [], onUploaded, onError }) {
  const inputRef = useRef(null)
  const [previews, setPreviews] = useState([])
  const [busy, setBusy] = useState(false)

  const pick = (e) => {
    const files = Array.from(e.target.files || [])
    const mapped = files.map((file) => ({ file, url: URL.createObjectURL(file) }))
    setPreviews(mapped)
  }

  const upload = async () => {
    if (!previews.length) return
    setBusy(true)
    try {
      const result = await uploadVehiclePhotos(vehicleId, previews.map((p) => p.file))
      onUploaded?.(result)
      setPreviews([])
      if (inputRef.current) inputRef.current.value = ''
    } catch (e) {
      onError?.(e.message || 'No se pudieron subir las fotos')
    } finally {
      setBusy(false)
    }
  }

  const remaining = Math.max(0, MAX_BASE_PHOTOS - existingUrls.length)

  return (
    <div className="space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold uppercase text-neutral-800">
          <i className="fa-solid fa-camera text-crimson mr-1" /> Fotos del vehículo
        </span>
        <span className="text-[10px] text-neutral-600">
          Plan Base: {existingUrls.length}/{MAX_BASE_PHOTOS} · quedan {remaining}
        </span>
      </div>

      <div className="flex gap-2 flex-wrap items-center">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={pick}
          className="block text-[11px]"
        />
        <button
          type="button"
          onClick={upload}
          disabled={busy || !previews.length}
          className="bg-neutral-900 hover:bg-black text-white font-bold px-3 py-1.5 rounded uppercase disabled:opacity-60"
        >
          <i className={`fa-solid ${busy ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'} mr-1`} />
          {busy ? 'Subiendo…' : 'Subir fotos'}
        </button>
      </div>

      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {previews.map((p, i) => (
            <img key={i} src={p.url} alt="preview" className="h-20 w-full object-cover rounded border border-stone-300" />
          ))}
        </div>
      )}

      {existingUrls.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {existingUrls.map((u, i) => (
            <img key={i} src={u} alt={`foto-${i}`} className="h-20 w-full object-cover rounded border border-stone-300" />
          ))}
        </div>
      )}
    </div>
  )
}
