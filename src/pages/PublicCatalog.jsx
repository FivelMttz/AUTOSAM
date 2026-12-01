import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { resolveTenantSlug } from '../services/store'
import useVehicleFilters from '../hooks/useVehicleFilters'
import FiltersDashboard from '../components/common/FiltersDashboard'
import VehicleCard from '../components/common/VehicleCard'
import VehicleDetailModal from '../components/common/VehicleDetailModal'
import ComparisonMatrix from '../components/common/ComparisonMatrix'
import AppointmentForm from '../components/common/AppointmentForm'
import { fmtPrice } from '../utils/format'

const SECTIONS = [
  { id: 'section-cover', label: 'Portada', icon: 'fa-book-open' },
  { id: 'section-filters', label: 'Búsqueda & Filtros', icon: 'fa-sliders' },
  { id: 'section-catalog', label: 'Catálogo', icon: 'fa-grip' },
  { id: 'section-compare', label: 'Supercomparativa', icon: 'fa-scale-balanced' },
  { id: 'section-contact', label: 'Citas / Contacto', icon: 'fa-calendar-check' },
]

export default function PublicCatalog() {
  const { publicVehicles, loading, favorites, compareVehicles, vehicles, brand, store, refreshStore } = useApp()
  const { filters, setFilter, reset, results, activeCount, priceCeiling } = useVehicleFilters(publicVehicles)
  const [detail, setDetail] = useState(null)
  const [scheduleLead, setScheduleLead] = useState(null)

  // Sincroniza la tienda al entrar: si el slug resuelto (sesion/URL) no
  // coincide con el cargado en contexto, vuelve a resolver para mostrar
  // los datos correctos del tenant (evita ver datos viejos/globales).
  useEffect(() => {
    const resolved = resolveTenantSlug()
    const current = store?.slug ?? null
    if (resolved !== current) {
      refreshStore()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.slug])

  // Titulo de la pestana segun la tienda.
  useEffect(() => {
    const name = brand?.agencyName || 'AUTOS AM'
    document.title = brand && !store?.isMain
      ? name + ' · Tienda oficial'
      : 'AUTOS AM · Catálogo general'
  }, [brand, store])

  const featured = publicVehicles.find((v) => v.featured) || publicVehicles[0]
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  const scheduleVehicle = (vehicle) => {
    setDetail(null)
    setScheduleLead(vehicle.id)
    setTimeout(() => scrollTo('section-contact'), 50)
  }

  return (
    <div className="py-2 px-2 sm:px-4 md:px-8 min-h-screen pb-28 md:pb-24">
      {/* BANNER DE TIENDA (sin enlace a la tienda principal) */}
      {store && !store.isMain ? (
        <div
          className="max-w-7xl mx-auto mb-2 rounded px-3 py-1.5 text-center text-[11px] font-mono font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2"
          style={{ backgroundColor: brand?.brandColor || '#ba1218' }}
        >
          {brand?.logoUrl && (
            <img src={brand.logoUrl} alt={brand.agencyName} className="w-5 h-5 rounded object-cover" />
          )}
          Tienda oficial de {brand?.agencyName}
        </div>
      ) : (
        <div className="max-w-7xl mx-auto mb-2 rounded px-3 py-1.5 text-center text-[11px] font-mono font-bold uppercase tracking-wider bg-neutral-900 text-amber-300 flex items-center justify-center gap-2">
          <i className="fa-solid fa-globe" /> Catálogo general · todos los vehículos de la red
        </div>
      )}
      {/* STICKY NAV */}
      <header className="sticky top-1 sm:top-2 z-40 max-w-7xl mx-auto mb-3 sm:mb-4">
        <div className="flex justify-between items-center bg-neutral-900/95 text-amber-100 p-2 sm:p-3 rounded shadow-2xl border border-neutral-700 backdrop-blur-md gap-2">
          <a href="#section-cover" className="flex items-center space-x-2 min-w-0">
            <span className="bg-red-700 text-white font-extrabold px-2 sm:px-2.5 py-1 rounded text-xs sm:text-sm tracking-wider flex items-center shrink-0">
              {brand?.logoUrl ? (
                <img src={brand.logoUrl} alt={brand.agencyName} className="w-5 h-5 sm:w-6 sm:h-6 rounded object-cover mr-1.5 sm:mr-2" />
              ) : (
                <i className="fa-solid fa-car-side mr-1.5 sm:mr-2" />
              )}
              <span className="truncate max-w-[45vw] sm:max-w-none">{brand?.agencyName || 'AUTOS AM'}</span>
            </span>
            <span className="text-xs text-amber-300 font-mono hidden lg:inline truncate max-w-[28vw]">| {store && !store.isMain ? (brand?.agencyName || "TIENDA OFICIAL").toUpperCase() : "REVISTA & SHOWROOM"}</span>
          </a>
          <nav className="hidden md:flex items-center space-x-6 text-xs font-bold uppercase tracking-wider">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="hover:text-amber-400 transition">
                <i className={`fa-solid ${s.icon} mr-1`} /> {s.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => scrollTo('section-garage')}
              className="relative px-2.5 py-2 md:px-2.5 md:py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 rounded text-xs text-amber-300 font-mono flex items-center transition"
              title="Garaje de favoritos"
            >
              <i className="fa-solid fa-heart text-red-500 md:mr-1.5" />
              <span className="hidden md:inline">Garaje ({favorites.length})</span>
              {favorites.length > 0 && (
                <span className="md:hidden absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black rounded-full min-w-[15px] h-[15px] flex items-center justify-center px-1">
                  {favorites.length}
                </span>
              )}
            </button>
            <button
              onClick={() => scrollTo('section-compare')}
              className="relative px-2.5 py-2 md:px-2.5 md:py-1.5 bg-red-700 hover:bg-red-600 rounded text-xs text-white font-bold uppercase flex items-center transition shadow"
              title="Supercomparativa"
            >
              <i className="fa-solid fa-scale-balanced md:mr-1.5" />
              <span className="hidden md:inline">Comparar ({compareVehicles.length})</span>
              {compareVehicles.length > 0 && (
                <span className="md:hidden absolute -top-1 -right-1 bg-amber-400 text-black text-[9px] font-black rounded-full min-w-[15px] h-[15px] flex items-center justify-center px-1">
                  {compareVehicles.length}
                </span>
              )}
            </button>
            <Link
              to="/admin"
              className="px-2.5 py-2 md:px-2.5 md:py-1.5 bg-amber-400 hover:bg-amber-300 text-black rounded text-xs font-bold uppercase flex items-center transition"
              title="Panel del vendedor"
            >
              <i className="fa-solid fa-user-shield" />
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto space-y-5 sm:space-y-10">
        {/* COVER */}
        <section id="section-cover" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <Masthead brand={brand} store={store} />
          {featured && (
            <div className="bg-gradient-to-r from-stone-900 to-neutral-800 text-white rounded p-4 sm:p-6 border-2 border-black relative overflow-hidden shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
                <div className="lg:col-span-7">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="bg-amber-400 text-black font-extrabold text-xs px-2.5 py-0.5 uppercase tracking-wider">
                      Portada del mes
                    </span>
                    <span className="bg-red-700 text-white font-bold text-xs px-2.5 py-0.5 uppercase">
                      {featured.badge}
                    </span>
                  </div>
                  <h2 className="font-headline text-2xl xs:text-3xl sm:text-5xl font-black uppercase text-amber-300 leading-tight">
                    {featured.year} {featured.brand} {featured.model}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-300 font-mono mt-2 leading-relaxed line-clamp-3">
                    {featured.description}
                  </p>
                  <div className="mt-4 flex flex-col xs:flex-row xs:flex-wrap xs:items-center gap-3">
                    <button
                      onClick={() => setDetail(featured)}
                      className="bg-red-700 hover:bg-red-600 text-white font-black text-xs px-4 py-3 xs:py-2.5 rounded uppercase tracking-wider transition shadow active:scale-[0.98]"
                    >
                      <i className="fa-solid fa-book-open mr-2" /> Abrir ficha técnica completa
                    </button>
                    <span className="text-2xl font-mono font-black text-amber-400">
                      {fmtPrice(featured.price, featured.currency)}
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-5 order-first lg:order-none">
                  <img
                    src={featured.images.main}
                    alt={featured.model}
                    className="w-full h-44 xs:h-52 sm:h-56 object-contain filter drop-shadow-2xl"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* FILTERS */}
        <section id="section-filters" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <SectionTitle
            icon="fa-sliders"
            title="Búsqueda y filtros por características"
            subtitle="Encuentra el auto o la moto que buscas por tipo, época, transmisión o precio"
            badge={`${results.length} vehículos encontrados`}
          />
          <FiltersDashboard
            filters={filters}
            setFilter={setFilter}
            reset={reset}
            activeCount={activeCount}
            brand={brand}
            priceCeiling={priceCeiling}
          />
        </section>

        {/* CATALOG */}
        <section id="section-catalog" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <SectionTitle
            icon="fa-grip"
            title="Catálogo de exhibición"
            subtitle={`Selección revisada y garantizada por ${brand?.agencyName || 'AUTOS AM'}`}
          />
          {loading ? (
            <Loading />
          ) : results.length === 0 ? (
            <EmptyState onReset={reset} />
          ) : (
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {results.map((v) => (
                <VehicleCard
                  key={v.id}
                  vehicle={v}
                  onOpen={setDetail}
                  onSchedule={scheduleVehicle}
                  cadence="catalog"
                />
              ))}
            </div>
          )}
        </section>

        {/* COMPARE */}
        <section id="section-compare" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <SectionTitle
            icon="fa-scale-balanced"
            title="Supercomparativa editorial"
            subtitle="Compara frente a frente potencia, rendimiento y especificaciones de hasta 3 vehículos"
          />
          <ComparisonMatrix onOpen={setDetail} />
        </section>

        {/* GARAGE */}
        <section id="section-garage" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <SectionTitle
            icon="fa-heart"
            title="Mi garaje de favoritos"
            subtitle="Vehículos guardados para consulta o agendamiento directo"
          />
          {favorites.length === 0 ? (
            <div className="text-center py-8 font-mono text-neutral-600 bg-amber-50 border border-dashed border-stone-400 rounded">
              <i className="fa-solid fa-bookmark text-2xl mb-2 text-stone-400" />
              <p>Aún no has guardado vehículos. Presiona el corazón en cualquier modelo.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {vehicles
                .filter((v) => favorites.includes(v.id))
                .map((v) => (
                  <VehicleCard key={v.id} vehicle={v} onOpen={setDetail} onSchedule={scheduleVehicle} />
                ))}
            </div>
          )}
        </section>

        {/* CONTACT */}
        <section id="section-contact" className="magazine-page rounded p-4 sm:p-6 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="border-b-2 border-black pb-2">
                <span className="bg-red-700 text-white font-extrabold text-[10px] px-2 py-0.5 uppercase tracking-wider">
                  Showroom & Asesoría
                </span>
                <h2 className="font-headline text-3xl font-bold uppercase text-neutral-900 mt-1">
                  Agenda tu prueba de manejo
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-neutral-800 font-mono">
                Contamos con taller propio de inspección y sala de exhibición privada. Déjanos tus datos
                para coordinar una cita con un especialista en autos y motos.
              </p>
              <div className="bg-amber-100 p-4 border border-amber-300 rounded space-y-3 font-mono text-xs">
                <InfoRow icon="fa-location-dot" label="Showroom" value={brand?.address || 'Av. del Motor #1988, San Luis Potosí, México'} />
                <InfoRow icon="fa-phone" label="Teléfono de atención" value={brand?.phone || '+52 (444) 812-3456'} />
                <InfoRow icon="fa-brands fa-whatsapp" label="WhatsApp inmediato" value={brand?.whatsapp || brand?.phone || '+52 (444) 987-6543'} accent />
              </div>
            </div>
            <div className="lg:col-span-6 bg-stone-100 p-5 rounded border-2 border-black shadow">
              <h3 className="font-headline text-xl font-bold uppercase text-neutral-900 border-b border-stone-400 pb-2 mb-3">
                Formulario de solicitud de cita
              </h3>
              <AppointmentForm
                key={scheduleLead || 'default'}
                vehicles={publicVehicles}
                initialVehicleId={scheduleLead}
              />
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM APP BAR (mobile only) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bottom-app-bar">
        <div className="grid grid-cols-5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => scrollTo(s.id)}
              className="flex flex-col items-center justify-center gap-0.5 py-2 text-[9px] font-bold uppercase tracking-wide text-neutral-300 active:bg-white/5"
            >
              <i className={`fa-solid ${s.icon} text-base`} />
              <span className="leading-none">{s.label.split(' ')[0].replace('&', '').slice(0, 9)}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Detail Modal */}
      {detail && (
        <VehicleDetailModal
          vehicle={detail}
          onClose={() => setDetail(null)}
          onSchedule={scheduleVehicle}
        />
      )}
    </div>
  )
}

function Masthead({ brand, store }) {
  return (
    <div className="border-b-4 border-black pb-4 mb-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-2 border-black pb-2 mb-3 gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-800">
          <span className="bg-black text-white px-2 py-0.5">{store && !store.isMain ? "Tienda oficial" : "Edición de colección #1988"}</span>
          <span>•</span>
          <span className="text-red-700">{brand?.agencyName || 'AUTOS AM'} · selección verificada</span>
        </div>
        <div className="flex items-center space-x-2 bg-white px-3 py-1 border border-neutral-400 shadow-sm">
          <div className="text-[9px] leading-tight font-mono text-right">
            <div className="font-bold text-black">REGISTRO DE INVENTARIO</div>
            <div className="text-neutral-600">{(brand?.agencyName || 'AUTOS Y MOTOS DE SAN LUIS').toUpperCase()}</div>
          </div>
          <i className="fa-solid fa-barcode text-2xl text-neutral-900" />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-4">
        <div className="w-full lg:w-auto flex items-center gap-4">
          {brand?.logoUrl && (
            <img src={brand.logoUrl} alt={brand.agencyName} className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border-2 border-black shadow hidden sm:block" />
          )}
          <div>
          <h1 className="font-masthead text-5xl xs:text-6xl sm:text-8xl md:text-9xl text-crimson leading-none tracking-tight select-none break-words">
            {brand?.agencyName || 'AUTOS AM'}
          </h1>
          <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest text-neutral-800 font-mono -mt-1">
            {brand?.tagline || 'Revista y catálogo exclusivo de automóviles y motocicletas'}
          </p>
          </div>
        </div>
        <div className="bg-amber-400 border-2 border-black p-3 rounded shadow-md max-w-xs w-full lg:w-auto">
          <span className="bg-black text-white text-[9px] font-mono px-2 py-0.5 font-bold uppercase block mb-1">
            Cómo utilizar esta edición
          </span>
          <p className="text-xs font-bold text-neutral-900 leading-snug">
            Haz clic en cualquier vehículo para abrir su <strong>ficha técnica de revista</strong> con fotos
            multiángulo y evaluación de estado.
          </p>
        </div>
      </div>
    </div>
  )
}

function SectionTitle({ icon, title, subtitle, badge }) {
  return (
    <div className="border-b-2 border-black pb-3 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
      <div>
        <h2 className="font-masthead text-2xl xs:text-3xl sm:text-4xl text-neutral-900 uppercase tracking-wide leading-tight">
          <i className={`fa-solid ${icon} text-red-700 mr-2`} /> {title}
        </h2>
        <p className="text-[10px] sm:text-xs font-bold text-neutral-600 font-mono uppercase">{subtitle}</p>
      </div>
      {badge && (
        <div className="bg-red-700 text-white font-mono text-xs font-bold px-3 py-1.5 rounded shadow">
          {badge}
        </div>
      )}
    </div>
  )
}

function InfoRow({ icon, label, value, accent }) {
  return (
    <div className="flex items-center space-x-3 text-neutral-900">
      <i className={`fa-solid ${icon} ${accent ? 'text-green-700 text-lg' : 'text-red-700 text-base'}`} />
      <div>
        <strong>{label}:</strong>
        <div>{value}</div>
      </div>
    </div>
  )
}

function Loading() {
  return (
    <div className="text-center py-12 font-mono text-neutral-600">
      <i className="fa-solid fa-spinner fa-spin text-2xl mb-2" />
      <p>Cargando inventario…</p>
    </div>
  )
}

function EmptyState({ onReset }) {
  return (
    <div className="col-span-full text-center py-12 font-mono text-neutral-600 bg-amber-50 p-6 border border-dashed border-stone-400">
      <i className="fa-solid fa-car-side text-3xl mb-2 text-stone-400" />
      <p className="font-bold">No se encontraron vehículos con esos filtros.</p>
      <button
        onClick={onReset}
        className="mt-3 bg-crimson text-white text-xs px-3 py-1.5 rounded uppercase font-bold"
      >
        Limpiar filtros
      </button>
    </div>
  )
}
