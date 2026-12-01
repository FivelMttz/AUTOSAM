import { CATEGORIES } from '../../data/seedVehicles'
import { fmtPrice } from '../../utils/format'

export default function FiltersDashboard({ filters, setFilter, reset, activeCount, brand, priceCeiling = 0 }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-amber-100/70 p-4 border border-stone-400 rounded">
        {/* Search */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">
            Buscar palabra clave:
          </label>
          <div className="relative">
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              placeholder="Ej. Porsche, Turbo, V8..."
              className="input-field pr-8"
            />
            <i className="fa-solid fa-magnifying-glass absolute right-2.5 top-2.5 text-neutral-500 text-xs" />
          </div>
        </div>

        {/* Type auto/moto */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">
            Tipo de vehículo:
          </label>
          <select
            value={filters.type}
            onChange={(e) => setFilter('type', e.target.value)}
            className="input-field"
          >
            <option value="all">Autos y Motos</option>
            <option value="auto">Solo Autos</option>
            <option value="moto">Solo Motos</option>
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">
            Carrocería / Estilo:
          </label>
          <select
            value={filters.category}
            onChange={(e) => setFilter('category', e.target.value)}
            className="input-field"
          >
            <option value="all">Todas las carrocerías</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Transmission */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">
            Transmisión:
          </label>
          <select
            value={filters.transmission}
            onChange={(e) => setFilter('transmission', e.target.value)}
            className="input-field"
          >
            <option value="all">Todas</option>
            <option value="manual">Manual</option>
            <option value="automatica">Automática</option>
          </select>
        </div>

        {/* Engine */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">Motor:</label>
          <select
            value={filters.engine}
            onChange={(e) => setFilter('engine', e.target.value)}
            className="input-field"
          >
            <option value="all">Todos los motores</option>
            <option value="boxer">Bóxer</option>
            <option value="v8">V8</option>
            <option value="rotativo">Rotativo Wankel</option>
            <option value="turbo">Turbo / 6 Cil.</option>
          </select>
        </div>

        {/* Price */}
        <div className="lg:col-span-2">
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">
            Precio máximo:{' '}
            <span className="text-crimson">
              {filters.maxPrice == null ? 'Sin límite' : fmtPrice(filters.maxPrice)}
            </span>
          </label>
          <input
            type="range"
            min="0"
            max={priceCeiling || 5000}
            step={priceCeiling > 500000 ? 10000 : priceCeiling > 100000 ? 5000 : 2500}
            value={filters.maxPrice == null ? (priceCeiling || 0) : filters.maxPrice}
            onChange={(e) => {
              const val = Number(e.target.value)
              // si llega al tope, equivale a "sin límite"
              setFilter('maxPrice', val >= priceCeiling ? null : val)
            }}
            className="w-full accent-crimson mt-2"
          />
        </div>

        {/* Sort */}
        <div>
          <label className="block text-xs font-bold text-neutral-800 font-mono uppercase mb-1">Ordenar por:</label>
          <select
            value={filters.sort}
            onChange={(e) => setFilter('sort', e.target.value)}
            className="input-field"
          >
            <option value="featured">Destacados {brand?.agencyName || "AUTOS AM"}</option>
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
            <option value="year-desc">Año: más reciente</option>
            <option value="year-asc">Año: más clásico</option>
          </select>
        </div>
      </div>

      <div className="flex justify-between items-center">
        {activeCount > 0 ? (
          <span className="text-xs font-mono text-neutral-600">
            <i className="fa-solid fa-filter text-crimson mr-1" />
            {activeCount} filtro(s) activo(s)
          </span>
        ) : (
          <span className="text-xs font-mono text-neutral-500">Sin filtros activos</span>
        )}
        <button
          onClick={reset}
          className="bg-stone-300 hover:bg-stone-400 text-black px-3 py-1.5 rounded font-bold uppercase text-xs transition flex items-center"
        >
          <i className="fa-solid fa-arrow-rotate-left mr-1.5" /> Restablecer filtros
        </button>
      </div>
    </div>
  )
}
