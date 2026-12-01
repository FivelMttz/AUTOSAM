import { useApp } from '../../context/AppContext'
import { fmtPrice, fmtNum } from '../../utils/format'

const ROWS = [
  { key: 'engine', label: 'Motor' },
  { key: 'power', label: 'Potencia', accent: true },
  { key: 'transmission', label: 'Transmisión', format: (v) => (v === 'manual' ? 'Manual' : 'Automática') },
  { key: 'drivetrain', label: 'Tracción' },
  { key: 'km', label: 'Kilometraje', format: (v) => `${fmtNum(v)} km` },
  { key: 'condition', label: 'Estado' },
  { key: 'year', label: 'Año' },
]

export default function ComparisonMatrix({ onOpen }) {
  const { compareVehicles, clearCompare, toggleCompare } = useApp()

  if (compareVehicles.length === 0) {
    return (
      <div className="text-center py-8 font-mono text-neutral-600 bg-amber-50 border border-stone-300 rounded">
        <i className="fa-solid fa-scale-balanced text-2xl mb-2 text-stone-400" />
        <p>Agrega al menos un vehículo usando el botón <span className="font-bold">Comparar</span> en las tarjetas del catálogo.</p>
      </div>
    )
  }

  return (
    <div>
      <p className="md:hidden text-[10px] font-mono text-neutral-500 mb-1">
        <i className="fa-solid fa-arrows-left-right mr-1" /> Desliza horizontalmente para ver todos los vehículos
      </p>
      <div className="overflow-x-auto -mx-1 px-1">
      <table className="w-full font-mono text-xs border-collapse border border-stone-400 bg-amber-50">
        <thead>
          <tr className="bg-stone-200 text-neutral-900 border-b border-black">
              <th className="sticky left-0 z-10 bg-stone-200 p-2 sm:p-3 text-left font-bold uppercase border-r border-stone-300 min-w-[90px]">
                Especificación
              </th>
            {compareVehicles.map((v) => (
                <th key={v.id} className="p-2 sm:p-3 text-left font-bold uppercase border-r border-stone-300 min-w-[130px]">
                  <div className="text-crimson font-headline text-sm sm:text-base">
                    {v.brand} {v.model}
                  </div>
                  <div className="text-[11px] sm:text-xs text-black font-black">{fmtPrice(v.price, v.currency)}</div>
                  <button
                    onClick={() => toggleCompare(v.id)}
                    className="mt-1 text-[10px] text-neutral-500 hover:text-crimson underline"
                  >
                    quitar
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300 text-neutral-800">
            {ROWS.map((row) => (
              <tr key={row.key}>
                <td className="sticky left-0 z-10 bg-stone-100 p-2 sm:p-2.5 font-bold border-r border-stone-300">
                  {row.label}
                </td>
                {compareVehicles.map((v) => {
                  const raw = v[row.key]
                  const val = row.format ? row.format(raw) : raw
                  return (
                    <td
                      key={v.id}
                      className={`p-2 sm:p-2.5 border-r border-stone-300 ${row.accent ? 'font-bold text-crimson' : ''}`}
        >
                      {val}
                    </td>
  )
                })}
              </tr>
            ))}
            <tr>
              <td className="sticky left-0 z-10 bg-stone-100 p-2 sm:p-2.5 font-bold border-r border-stone-300">Acción</td>
              {compareVehicles.map((v) => (
                <td key={v.id} className="p-2 sm:p-2.5 border-r border-stone-300">
                  <button
                    onClick={() => onOpen?.(v)}
                    className="bg-crimson text-white px-2 py-1.5 rounded text-[10px] uppercase font-bold hover:bg-crimson-dark"
                  >
                    Ver Ficha
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="text-right mt-2">
        <button
          onClick={clearCompare}
          className="text-[11px] font-mono font-bold bg-stone-300 hover:bg-stone-400 px-3 py-1.5 rounded uppercase"
        >
          Limpiar comparación
        </button>
      </div>
    </div>
  )
}

