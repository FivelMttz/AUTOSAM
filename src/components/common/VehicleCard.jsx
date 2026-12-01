import { useApp } from '../../context/AppContext'
import { fmtPrice, fmtNum, typeLabel } from '../../utils/format'

export default function VehicleCard({ vehicle, onOpen, onSchedule, cadence = 'catalog' }) {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare } = useApp()
  const fav = isFavorite(vehicle.id)
  const cmp = isCompared(vehicle.id)

  return (
    <div className="bg-paper/90 border-2 border-neutral-800 rounded-sm overflow-hidden hover:shadow-2xl transition duration-300 flex flex-col justify-between group">
      <div>
        {/* Ribbon */}
        <div className="p-2 border-b border-neutral-300 flex justify-between items-center bg-stone-200">
          <span
            className="text-white font-extrabold text-[9px] px-2 py-0.5 uppercase tracking-wider"
            style={{ backgroundColor: vehicle.badgeColor || '#ba1218' }}
          >
            {vehicle.badge || typeLabel(vehicle.type)}
          </span>
          <span className="font-mono text-xs font-black text-crimson">
            {fmtPrice(vehicle.price, vehicle.currency)}
          </span>
        </div>

        {/* Image */}
        <div
          className="relative overflow-hidden h-32 xs:h-36 sm:h-44 bg-neutral-200 cursor-pointer"
          onClick={() => onOpen?.(vehicle)}
        >
          <img
            src={vehicle.images?.main}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            loading="lazy"
          />
          <div className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 bg-black/80 text-badge font-mono text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 font-bold">
            {vehicle.year} | {fmtNum(vehicle.km)} km
          </div>
          <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 bg-black/70 text-white text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 uppercase">
            {typeLabel(vehicle.type)}
          </span>
        </div>

        {/* Body */}
        <div className="p-2.5 sm:p-3.5">
          <h3
            onClick={() => onOpen?.(vehicle)}
            className="font-headline text-sm xs:text-base sm:text-lg font-bold text-neutral-900 leading-tight sm:leading-snug group-hover:text-crimson transition cursor-pointer line-clamp-2"
          >
            {vehicle.year} {vehicle.brand} {vehicle.model}
          </h3>
          <p className="hidden xs:block text-[11px] sm:text-xs text-neutral-600 italic mt-1 line-clamp-2">
            {vehicle.description}
          </p>

          <div className="mt-2 sm:mt-3 pt-2 border-t border-dashed border-stone-400 grid grid-cols-2 gap-1 text-[9px] sm:text-[10px] font-mono">
            <div className="truncate">
              <span className="text-neutral-500">MOTOR:</span>{' '}
              <strong className="text-black">{vehicle.engine?.split(' ')[0]}</strong>
            </div>
            <div className="truncate">
              <span className="text-neutral-500">POT:</span>{' '}
              <strong className="text-crimson">{vehicle.power?.split('@')[0]}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-2 sm:p-3 bg-stone-100 border-t border-neutral-300 flex gap-1 sm:gap-2">
        <button
          onClick={() => onOpen?.(vehicle)}
          className="flex-1 min-w-0 bg-neutral-900 hover:bg-crimson text-white font-bold text-[10px] sm:text-xs py-2 px-1 rounded transition uppercase tracking-wide shadow truncate"
        >
          {cadence === 'catalog' ? 'Ver Ficha' : 'Ver Revista'}
        </button>
        <button
          onClick={() => toggleCompare(vehicle.id)}
          className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded font-mono text-xs font-bold transition ${
            cmp ? 'bg-neutral-900 text-badge' : 'bg-stone-300 text-neutral-800 hover:bg-stone-400'
          }`}
          title="Comparar"
          aria-label="Comparar"
        >
          <i className="fa-solid fa-scale-balanced" />
        </button>
        <button
          onClick={() => toggleFavorite(vehicle.id)}
          className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded font-mono text-xs font-bold transition ${
            fav ? 'bg-crimson text-white' : 'bg-stone-300 text-neutral-800 hover:bg-stone-400'
          }`}
          title="Guardar en garaje"
          aria-label="Favorito"
        >
          <i className="fa-solid fa-heart" />
        </button>
        {onSchedule && (
          <button
            onClick={() => onSchedule(vehicle)}
            className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center bg-badge hover:bg-amber-400 text-black text-xs rounded border border-amber-500 transition"
            title="Agendar cita"
            aria-label="Agendar cita"
          >
            <i className="fa-solid fa-calendar-check" />
          </button>
        )}
      </div>
    </div>
  )
}

