import { useCallback, useEffect, useMemo, useState } from 'react'
import * as tenantApi from '../services/tenants'
import { monthlyPrice } from '../services/plans'
import { getVehicles } from '../services/api'

/** Hook de datos del directorio de tenants + métricas globales. */
export function useTenants() {
  const [tenants, setTenants] = useState([])
  const [vehicleCounts, setVehicleCounts] = useState({}) // tenantId -> count
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    const [list, vehicles] = await Promise.all([tenantApi.getTenants(), getVehicles()])
    setTenants(list)
    const counts = {}
    for (const v of vehicles) counts[v.tenantId] = (counts[v.tenantId] || 0) + 1
    setVehicleCounts(counts)
    setLoading(false)
    return list
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const validatePayment = useCallback(async (id, meta) => {
    const t = await tenantApi.validatePayment(id, meta)
    await refresh()
    return t
  }, [refresh])

  const setActive = useCallback(async (id, active) => {
    const t = await tenantApi.setTenantActive(id, active)
    await refresh()
    return t
  }, [refresh])

  const setPlan = useCallback(async (id, plan) => {
    const t = await tenantApi.setTenantPlan(id, plan)
    await refresh()
    return t
  }, [refresh])

  const toggleAddon = useCallback(async (id, addonId) => {
    const t = await tenantApi.toggleTenantAddon(id, addonId)
    await refresh()
    return t
  }, [refresh])

  const updateDomain = useCallback(async (id, payload) => {
    const t = await tenantApi.updateTenantDomain(id, payload)
    await refresh()
    return t
  }, [refresh])

  const updateBrand = useCallback(async (id, brand) => {
    const t = await tenantApi.updateTenantBrand(id, brand)
    await refresh()
    return t
  }, [refresh])

  const kpis = useMemo(() => {
    const activeCount = tenants.filter((t) => t.status === 'active').length
    const mrr = tenants.filter((t) => t.paid).reduce((s, t) => s + monthlyPrice(t.plan, t.addons), 0)
    const totalVehicles = Object.values(vehicleCounts).reduce((s, n) => s + n, 0)
    const capacity = tenants.reduce((s, t) => {
      const lim = (t.plan === 'enterprise' ? Infinity : t.plan === 'pro' ? 60 : 25)
      return s + (lim === Infinity ? 0 : lim)
    }, 0)
    const pending = tenants.filter((t) => t.status === 'pending' || (!t.paid && t.status !== 'provisioning')).length
    const addonsActive = tenants.reduce((s, t) => s + (t.addons?.length || 0), 0)
    return { activeCount, mrr, totalVehicles, capacity, pending, addonsActive, total: tenants.length }
  }, [tenants, vehicleCounts])

  return {
    tenants,
    vehicleCounts,
    loading,
    kpis,
    refresh,
    validatePayment,
    setActive,
    setPlan,
    toggleAddon,
    updateDomain,
    updateBrand,
  }
}
