import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import * as api from '../services/api'
import { loadStore } from '../services/store'

const AppContext = createContext(null)

const FAV_KEY = 'autos_am_favorites_v1'
const CMP_KEY = 'autos_am_compare_v1'

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || []
  } catch {
    return []
  }
}

export function AppProvider({ children }) {
  // ----- Inventario -----
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [store, setStore] = useState({ brand: null, isMain: true, slug: null, error: null })

  // ----- Leads / notificaciones -----
  const [leads, setLeads] = useState([])
  const [notifications, setNotifications] = useState([])

  // ----- UI / preferencias -----
  const [favorites, setFavorites] = useState(() => load(FAV_KEY))
  const [compare, setCompare] = useState(() => load(CMP_KEY))

  // ----- Carga inicial -----
  const refreshVehicles = useCallback(async () => {
    const list = await api.getVehicles()
    setVehicles(list)
    return list
  }, [])

  const refreshLeads = useCallback(async () => {
    const list = await api.getLeads()
    setLeads(list)
    return list
  }, [])

  const refreshNotifications = useCallback(async () => {
    const list = await api.getNotifications()
    setNotifications(list)
    return list
  }, [])

  // Carga de tienda publica (brand + vehiculos visibles). Reutilizable:
  // se ejecuta al montar y cuando cambia la sesion o la URL, para que
  // un tenant siempre vea SU tienda con SUS datos.
  const refreshStore = useCallback(async () => {
    try {
      const st = await loadStore()
      setStore({ brand: st.brand, isMain: st.isMain, slug: st.slug, error: st.error })
      if (st.vehicles) {
        setVehicles(st.vehicles)
      } else {
        await refreshVehicles()
      }
    } catch {
      await refreshVehicles()
    }
  }, [refreshVehicles])

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      await refreshStore()
      await Promise.all([refreshLeads(), refreshNotifications()])
      setLoading(false)
    })()

    // Re-resolver la tienda al cambiar la sesion (login/logout) o al navegar.
    const onSession = () => refreshStore()
    const onPop = () => refreshStore()
    const onNotif = () => refreshNotifications()
    window.addEventListener('autos-am:session', onSession)
    window.addEventListener('popstate', onPop)
    window.addEventListener('autos-am:notification', onNotif)
    return () => {
      window.removeEventListener('autos-am:session', onSession)
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('autos-am:notification', onNotif)
    }
  }, [refreshStore, refreshLeads, refreshNotifications])

  // Persistencia de favoritos / comparación
  useEffect(() => writeFav(favorites), [favorites])
  useEffect(() => writeCmp(compare), [compare])
  const writeFav = (v) => localStorage.setItem(FAV_KEY, JSON.stringify(v))
  const writeCmp = (v) => localStorage.setItem(CMP_KEY, JSON.stringify(v))

  // ----- Mutaciones inventario -----
  const addVehicle = async (data) => {
    const v = await api.createVehicle(data)
    await refreshVehicles()
    return v
  }
  const editVehicle = async (id, patch) => {
    const v = await api.updateVehicle(id, patch)
    await refreshVehicles()
    return v
  }
  const removeVehicle = async (id) => {
    await api.deleteVehicle(id)
    setFavorites((f) => f.filter((x) => x !== id))
    setCompare((c) => c.filter((x) => x !== id))
    await refreshVehicles()
  }
  const changeStatus = async (id, status) => {
    const v = await api.setVehicleStatus(id, status)
    await refreshVehicles()
    return v
  }

  // ----- Leads -----
  const submitLead = async (payload) => {
    const lead = await api.createLead(payload)
    await Promise.all([refreshLeads(), refreshNotifications()])
    return lead
  }
  const setLeadStatus = async (id, status) => {
    await api.updateLeadStatus(id, status)
    await refreshLeads()
  }
  const editLead = async (id, patch) => {
    const lead = await api.updateLead(id, patch)
    await refreshLeads()
    return lead
  }
  const removeLead = async (id) => {
    await api.deleteLead(id)
    await refreshLeads()
  }

  // ----- Notificaciones -----
  const markRead = async (id) => {
    await api.markNotificationRead(id)
    await refreshNotifications()
  }
  const clearNotifs = async () => {
    await api.clearNotifications()
    await refreshNotifications()
  }

  // ----- Favoritos -----
  const toggleFavorite = (id) =>
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const isFavorite = (id) => favorites.includes(id)

  // ----- Comparación (máx 3) -----
  const toggleCompare = (id) =>
    setCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  const isCompared = (id) => compare.includes(id)
  const clearCompare = () => setCompare([])

  // ----- Selectores -----
  const publicVehicles = useMemo(
    () => vehicles.filter((v) => v.status !== 'Vendido'),
    [vehicles]
  )
  const favoritesVehicles = useMemo(
    () => publicVehicles.filter((v) => favorites.includes(v.id)),
    [publicVehicles, favorites]
  )
  const compareVehicles = useMemo(
    () => compare.map((id) => vehicles.find((v) => v.id === id)).filter(Boolean),
    [vehicles, compare]
  )
  const unreadCount = notifications.filter((n) => !n.read).length

  const value = {
    // datos
    store,
    brand: store.brand,
    vehicles,
    publicVehicles,
    favoritesVehicles,
    compareVehicles,
    leads,
    notifications,
    unreadCount,
    loading,
    // favoritos
    favorites,
    toggleFavorite,
    isFavorite,
    // comparación
    compare,
    toggleCompare,
    isCompared,
    clearCompare,
    // acciones inventario
    addVehicle,
    editVehicle,
    removeVehicle,
    changeStatus,
    refreshVehicles,
    refreshStore,
    // leads / notifs
    submitLead,
    setLeadStatus,
    editLead,
    removeLead,
    markRead,
    clearNotifs,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>')
  return ctx
}
