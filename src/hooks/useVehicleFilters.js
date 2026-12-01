import { useMemo, useState } from 'react'

const DEFAULTS = {
  search: '',
  type: 'all', // all | auto | moto
  category: 'all',
  transmission: 'all',
  engine: 'all',
  maxPrice: null, // null = sin límite (no oculta ningún vehículo)
  sort: 'featured',
}

export default function useVehicleFilters(vehicles) {
  const [filters, setFilters] = useState(DEFAULTS)

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))
  const reset = () => setFilters(DEFAULTS)

  // Techo de precio real del inventario (para el slider y para no ocultar nada).
  const priceCeiling = useMemo(() => {
    const max = vehicles.reduce((m, v) => Math.max(m, v.price || 0), 0)
    if (max <= 0) return 0
    // redondear hacia arriba a un múltiplo "bonito" para el slider
    const step = max <= 100000 ? 10000 : max <= 500000 ? 50000 : 100000
    return Math.ceil(max / step) * step
  }, [vehicles])

  const results = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    let list = vehicles.filter((v) => {
      const matchSearch =
        !q ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.engine?.toLowerCase().includes(q)
      const matchType = filters.type === 'all' || v.type === filters.type
      const matchCat = filters.category === 'all' || v.category === filters.category
      const matchTrans = filters.transmission === 'all' || v.transmission === filters.transmission
      const matchEngine = filters.engine === 'all' || v.engineType === filters.engine
      const matchPrice = filters.maxPrice == null || v.price <= filters.maxPrice
      return matchSearch && matchType && matchCat && matchTrans && matchEngine && matchPrice
    })

    switch (filters.sort) {
      case 'price-asc':
        list = [...list].sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        list = [...list].sort((a, b) => b.price - a.price)
        break
      case 'year-desc':
        list = [...list].sort((a, b) => b.year - a.year)
        break
      case 'year-asc':
        list = [...list].sort((a, b) => a.year - b.year)
        break
      case 'featured':
      default:
        list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    }
    return list
  }, [vehicles, filters])

  const activeCount = useMemo(() => {
    let n = 0
    if (filters.search) n++
    if (filters.type !== 'all') n++
    if (filters.category !== 'all') n++
    if (filters.transmission !== 'all') n++
    if (filters.engine !== 'all') n++
    if (filters.maxPrice != null) n++
    if (filters.sort !== 'featured') n++
    return n
  }, [filters])

  return { filters, setFilter, reset, results, activeCount, priceCeiling }
}
