import { useState, useEffect } from 'react'
import Modal from './Modal'
import { useApp } from '../../context/AppContext'
import { useToast } from '../../context/ToastContext'
import { fmtPrice, fmtNum } from '../../utils/format'

const ANGLE_LABELS = {
  main: 'General',
  front: 'Frente',
  rear: 'Trasera',
  interior: 'Interior',
  wheels: 'Detalle',
}

export default function VehicleDetailModal({ vehicle, onClose, onSchedule }) {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare, brand } = useApp()
  const { show } = useToast()
  const [activeImg, setActiveImg] = useState(vehicle?.images?.main)

  // Reset imagen activa al cambiar de vehículo
  useEffect(() => {
    setActiveImg(vehicle?.images?.main)
  }, [vehicle?.id])

  if (!vehicle) return null
  const open = !!vehicle
  const fav = isFavorite(vehicle.id)
  const cmp = isCompared(vehicle.id)
  const images = vehicle.images || {}

  const whatsapp = () => {
    const text = encodeURIComponent(
      `Hola ${brand?.agencyName || 'AUTOS AM'}, me interesa solicitar más información sobre: ${vehicle.year} ${vehicle.brand} ${vehicle.model}`
    )
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-6xl">
      <button
        onClick={onClose}
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase bg-stone-200 hover:bg-stone-300 text-neutral-800 px-3 py-2 rounded transition self-start"
      >
        <i className="fa-solid fa-arrow-left" /> Volver al catálogo
      </button>

      <div className="flex-1 min-h-0 flex flex-col">
      {/* Ribbon */}
      <div className="border-b-2 border-black pb-2 mb-3 flex flex-wrap justify-between items-center gap-2">
        <div className="flex items-center space-x-2">
          <span
            className="text-white font-extrabold text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 uppercase tracking-wider"
            style={{ backgroundColor: vehicle.badgeColor || '#ba1218' }}
          >
            {vehicle.status}
          </span>
          <span className="bg-black text-badge font-bold text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 uppercase tracking-wider">
            {vehicle.category}
          </span>
        </div>
        <div className="text-[10px] sm:text-xs font-mono font-bold text-neutral-700">
          FICHA VERIFICADA • {(brand?.agencyName || 'AUTOS AM').toUpperCase()}
        </div>
      </div>

      {/* Title + Price */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-4 border-crimson-dark pb-3 mb-4 gap-2">
        <div className="w-full sm:w-auto">
          <h2 className="font-headline text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase text-neutral-900 leading-none">
            {vehicle.brand} {vehicle.model}
          </h2>
          <p className="text-[11px] sm:text-xs font-mono font-bold text-neutral-600 mt-1">
            {vehicle.year} • {vehicle.engine}
          </p>
        </div>
        <div className="bg-crimson text-white px-3 py-2 rounded border-2 border-black text-left sm:text-right self-stretch sm:self-auto flex items-center sm:block justify-between gap-2">
          <span className="text-[9px] sm:text-[10px] font-mono block uppercase tracking-widest text-badge">
            PRECIO {(brand?.agencyName || 'AUTOS AM').toUpperCase()}
          </span>
          <span className="text-xl sm:text-2xl md:text-3xl font-black font-mono leading-none">
            {fmtPrice(vehicle.price, vehicle.currency)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-4 w-full min-w-0">
          <div className="relative bg-neutral-200 border-2 border-black rounded p-1.5 sm:p-2 shadow-inner">
            <img
              src={activeImg || images.main}
              alt={vehicle.model}
              className="w-full h-auto max-h-[300px] sm:max-h-[380px] object-contain mx-auto filter drop-shadow-md transition duration-300"
            />
            {(vehicle.callouts || []).map((c, i) => (
              <div key={i} className="absolute hidden md:block" style={{ top: c.top, left: c.left }}>
                <div className="relative group/callout">
                  <span className="flex h-3.5 w-3.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-crimson border border-white" />
                  </span>
                  <div className="callout-box absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 p-2 rounded text-[11px] font-body z-30 pointer-events-none">
                    <span className="font-bold text-crimson-dark block uppercase">{c.title}</span>
                    <span className="text-neutral-800 leading-tight block">{c.text}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1 font-mono">
              <i className="fa-solid fa-camera text-crimson mr-1" /> Ángulos e inspección:
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {Object.keys(images).map((key) => (
                <button
                  key={key}
                  onClick={() => setActiveImg(images[key])}
                  className={`border rounded overflow-hidden bg-white focus:outline-none transition relative ${
                    activeImg === images[key]
                      ? 'border-crimson ring-2 ring-crimson'
                      : 'border-stone-400 hover:border-crimson'
                  }`}
                >
                  <img src={images[key]} alt={key} className="w-full h-9 sm:h-10 object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[7px] sm:text-[8px] text-white font-mono text-center uppercase py-0.5 truncate">
                    {ANGLE_LABELS[key] || key}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-amber-100 p-3 border-l-4 border-crimson text-xs leading-relaxed text-neutral-800 italic">
            <span className="font-bold uppercase text-crimson-dark not-italic block mb-0.5">
              Reseña del especialista {brand?.agencyName || 'AUTOS AM'}:
            </span>
            <p>{vehicle.description}</p>
          </div>
        </div>

        {/* Spec sheet */}
        <div className="lg:col-span-5 w-full min-w-0 bg-stone-100 border-2 border-black p-4 rounded space-y-3 font-mono text-xs shadow-md">
          <div className="bg-crimson text-white p-2.5 -mx-4 -mt-4 mb-3 border-b-2 border-black flex justify-between items-center">
            <span className="font-masthead text-xl sm:text-2xl uppercase">FICHA TÉCNICA OFICIAL</span>
            <i className="fa-solid fa-clipboard-check text-badge" />
          </div>

          <SpecRow label="Marca y modelo" value={`${vehicle.brand} ${vehicle.model}`} strong />
          <div className="grid grid-cols-2 gap-2 border-b border-stone-300 pb-1.5">
            <SpecRow label="Motor" value={vehicle.engine} noBorder />
            <SpecRow label="Potencia" value={vehicle.power} accent noBorder />
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-stone-300 pb-1.5">
            <SpecRow label="Transmisión" value={vehicle.transmission === 'manual' ? 'Manual' : 'Automática'} noBorder />
            <SpecRow label="Tracción" value={vehicle.drivetrain} noBorder />
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-stone-300 pb-1.5">
            <SpecRow label="Kilometraje" value={`${fmtNum(vehicle.km)} km`} noBorder />
            <SpecRow label="Estado" value={vehicle.condition} success noBorder />
          </div>
          <SpecRow label="Chasis / Detalles" value={vehicle.chassis} />

          {/* Acciones (desktop) */}
          <div className="pt-2 hidden lg:flex flex-col gap-2">
            <button
              onClick={() => onSchedule?.(vehicle)}
              className="bg-crimson hover:bg-crimson-dark text-white font-extrabold py-2.5 px-3 rounded uppercase text-xs tracking-wider transition flex items-center justify-center"
            >
              <i className="fa-solid fa-calendar-check mr-2" /> Agendar cita para este vehículo
            </button>
            <button
              onClick={whatsapp}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-2 px-3 rounded uppercase text-[11px] tracking-wider transition flex items-center justify-center"
            >
              <i className="fa-brands fa-whatsapp mr-2 text-sm" /> Consultar por WhatsApp
            </button>
            <div className="grid grid-cols-2 gap-2">
              <CompareBtn cmp={cmp} onClick={() => { toggleCompare(vehicle.id); show(cmp ? 'Retirado de la comparación' : 'Agregado a la comparación', 'info') }} />
              <FavBtn fav={fav} onClick={() => { toggleFavorite(vehicle.id); show(fav ? 'Quitado de tu garaje' : 'Guardado en tu garaje', fav ? 'info' : 'success') }} />
            </div>
          </div>
        </div>
      </div>

      {/* Barra de acciones fija inferior (mobile / tablet) */}
      <div className="lg:hidden sticky bottom-0 -mx-4 sm:-mx-6 md:-mx-8 mt-4 px-3 sm:px-4 py-2.5 bg-paper/95 backdrop-blur-md border-t-2 border-black z-30 flex items-center gap-2">
        <button
          onClick={whatsapp}
          className="w-11 h-11 shrink-0 bg-emerald-700 text-white rounded flex items-center justify-center text-lg active:scale-95"
          aria-label="WhatsApp"
        >
          <i className="fa-brands fa-whatsapp" />
        </button>
        <button
          onClick={() => { toggleCompare(vehicle.id); show(cmp ? 'Retirado de la comparación' : 'Agregado a la comparación', 'info') }}
          className={`w-11 h-11 shrink-0 rounded flex items-center justify-center text-base active:scale-95 ${cmp ? 'bg-neutral-900 text-badge' : 'bg-stone-300 text-neutral-800'}`}
          aria-label="Comparar"
        >
          <i className="fa-solid fa-scale-balanced" />
        </button>
        <button
          onClick={() => { toggleFavorite(vehicle.id); show(fav ? 'Quitado de tu garaje' : 'Guardado en tu garaje', fav ? 'info' : 'success') }}
          className={`w-11 h-11 shrink-0 rounded flex items-center justify-center text-base active:scale-95 ${fav ? 'bg-crimson text-white' : 'bg-stone-300 text-neutral-800'}`}
          aria-label="Favorito"
        >
          <i className="fa-solid fa-heart" />
        </button>
        <button
          onClick={() => onSchedule?.(vehicle)}
          className="flex-1 bg-crimson hover:bg-crimson-dark active:scale-[0.98] text-white font-extrabold py-3 px-3 rounded uppercase text-xs tracking-wider transition"
        >
          <i className="fa-solid fa-calendar-check mr-1.5" /> Agendar cita
        </button>
      </div>
      </div>
    </Modal>
  )
}

function CompareBtn({ cmp, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`font-bold py-2 px-2 rounded uppercase text-[11px] transition text-center ${
        cmp ? 'bg-neutral-900 text-badge' : 'bg-neutral-800 hover:bg-neutral-900 text-badge'
      }`}
    >
      <i className="fa-solid fa-scale-balanced mr-1" /> {cmp ? 'Quitar' : 'Comparar'}
    </button>
  )
}

function FavBtn({ fav, onClick }) {
  return (
    <button
      onClick={onClick}
      className="bg-badge hover:bg-amber-400 text-black font-extrabold py-2 px-2 rounded uppercase text-[11px] transition text-center border border-amber-500"
    >
      <i className="fa-solid fa-heart mr-1" /> {fav ? 'Guardado' : 'Favoritos'}
    </button>
  )
}

function SpecRow({ label, value, strong, accent, success, noBorder }) {
  return (
    <div className={noBorder ? 'min-w-0' : 'border-b border-stone-300 pb-1.5 min-w-0'}>
      <span className="text-neutral-500 font-bold block text-[10px] uppercase">{label}</span>
      <span
        className={`font-bold break-words ${
          accent ? 'text-crimson' : success ? 'text-green-800' : strong ? 'text-sm text-black' : 'text-neutral-900'
        }`}
      >
        {value}
      </span>
    </div>
  )
}
