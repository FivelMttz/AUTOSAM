import { useMemo, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import { useTenants } from '../../hooks/useTenants'
import { TENANT_STATUS } from '../../data/seedTenants'
import { PLANS, ADDONS, getPlan, monthlyPrice } from '../../services/plans'
import { tenantUsage } from '../../services/tenants'
import TenantCredentialsModal from './TenantCredentialsModal'
import TenantBrandModal from './TenantBrandModal'

const fmtMXN = (n) => `$${Number(n || 0).toLocaleString('es-MX')}`

export default function MasterDashboard() {
  const { show } = useToast()
  const {
    tenants,
    vehicleCounts,
    loading,
    kpis,
    validatePayment,
    setActive,
    setPlan,
    toggleAddon,
    updateDomain,
    updateBrand,
  } = useTenants()

  const [query, setQuery] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [credsTenant, setCredsTenant] = useState(null)
  const [brandTenant, setBrandTenant] = useState(null)
  const [busy, setBusy] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tenants.filter((t) => {
      const matchQ =
        !q ||
        [t.agencyName, t.owner, t.email, t.tenantCode, t.subdomain, t.customDomain]
          .filter(Boolean)
          .some((f) => f.toLowerCase().includes(q))
      const matchPlan = planFilter === 'all' || t.plan === planFilter
      const matchStatus = statusFilter === 'all' || t.status === statusFilter
      return matchQ && matchPlan && matchStatus
    })
  }, [tenants, query, planFilter, statusFilter])

  const selected = tenants.find((t) => t.id === selectedId) || filtered[0] || null

  const doValidate = async (t) => {
    setBusy(true)
    try {
      await validatePayment(t.id)
      show(`Pago validado. "${t.agencyName}" activado.`, 'success')
    } finally {
      setBusy(false)
    }
  }

  const doToggleActive = async (t, active) => {
    setBusy(true)
    try {
      await setActive(t.id, active)
      show(active ? 'Tenant activado' : 'Tenant suspendido', active ? 'success' : 'info')
    } finally {
      setBusy(false)
    }
  }

  const doToggleAddon = async (t, addonId) => {
    setBusy(true)
    try {
      await toggleAddon(t.id, addonId)
      show('Add-on actualizado', 'success')
    } catch (e) {
      show(`No se pudo actualizar el add-on: ${e.message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const doRewriteCname = async (t) => {
    const domain = window.prompt('Dominio personalizado (CNAME) para esta agencia:', t.customDomain || '')
    if (domain === null) return
    await updateDomain(t.id, { customDomain: domain.trim() })
    show('CNAME actualizado', 'success')
  }

  const doChangePlan = async (t, planId) => {
    if (planId === t.plan) return
    setBusy(true)
    try {
      await setPlan(t.id, planId)
      show(`Plan actualizado a "${getPlan(planId).name}"`, 'success')
    } catch (e) {
      show(`No se pudo cambiar el plan: ${e.message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const doSaveBrand = async (t, brand) => {
    setBusy(true)
    try {
      await updateBrand(t.id, brand)
      show('Marca de la tienda actualizada', 'success')
    } finally {
      setBusy(false)
    }
  }

  const doExport = () => {
    const rows = filtered.map((t) => ({
      tenantCode: t.tenantCode,
      agencia: t.agencyName,
      responsable: t.owner,
      email: t.email,
      telefono: t.phone,
      subdominio: `${t.subdomain}.${t.baseDomain}`,
      plan: getPlan(t.plan).name,
      addons: (t.addons || []).join('|'),
      estado: t.status,
      pagado: t.paid ? 'Sí' : 'No',
      mensualidad: monthlyPrice(t.plan, t.addons),
    }))
    const headers = Object.keys(rows[0] || { tenantCode: '', agencia: '' })
    const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tenants-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    show(`Reporte exportado (${rows.length} tenants)`, 'success')
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-secondary">
            <span>Control Maestro SaaS</span>
            <span>/</span>
            <span className="text-primary-container font-bold">Clientes &amp; Tenants SRS v6.0</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight mt-0.5">
            Directorio Central de Tenants &amp; Agencias
          </h1>
        </div>
        <button
          onClick={doExport}
          className="self-start lg:self-auto px-4 py-2 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container shadow-sm flex items-center gap-2 text-sm font-semibold transition"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary">download</span>
          Exportar Reporte
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <KpiCard label="Tenants Activos" value={kpis.activeCount} icon="corporate_fare" tone="secondary" footer={`${kpis.total} totales`} />
        <KpiCard label="MRR Recurrente" value={fmtMXN(kpis.mrr)} icon="payments" tone="emerald" footer="Suma de planes + add-ons" />
        <KpiCard
          label="Vehículos en Red"
          value={`${kpis.totalVehicles}`}
          icon="directions_car"
          tone="surface"
          footer={kpis.capacity ? `${Math.round((kpis.totalVehicles / kpis.capacity) * 100)}% ocupación` : 'Sin cupo definido'}
        />
        <KpiCard label="Por Validar (RF-01.4)" value={`${kpis.pending}`} icon="pending_actions" tone="primary" footer="Auditoría SPEI" highlight />
        <KpiCard label="Add-ons Activos" value={kpis.addonsActive} icon="extension" tone="tertiary" footer="IA & multicanal" />
      </div>

      {/* Filtros */}
      <div className="bg-surface-container-lowest rounded-xl p-3 sm:p-4 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[20px]">search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por agencia, responsable, email, CNAME o Tenant ID…"
              className="w-full pl-10 pr-3 py-2.5 bg-surface-container-low text-sm text-on-surface placeholder:text-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-container/30"
            />
          </div>
          <div className="lg:col-span-3 flex items-center gap-2">
            <label className="text-[11px] font-bold text-secondary whitespace-nowrap">Plan:</label>
            <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className="w-full px-3 py-2 bg-surface-container-low text-sm rounded-lg focus:outline-none">
              <option value="all">Todos los paquetes</option>
              {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="lg:col-span-3 flex items-center gap-2">
            <label className="text-[11px] font-bold text-secondary whitespace-nowrap">Estatus:</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 bg-surface-container-low text-sm rounded-lg focus:outline-none">
              <option value="all">Todos los estados</option>
              {Object.values(TENANT_STATUS).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Split: tabla + inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Tabla */}
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 flex items-center justify-between bg-surface-container-low/60">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[20px]">view_list</span>
              <span className="text-sm font-bold text-on-surface">Listado Operativo de Tenants</span>
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-secondary text-[11px]">{filtered.length} de {tenants.length}</span>
            </div>
            <span className="hidden sm:flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-secondary text-sm">Cargando tenants…</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-surface-container-low text-secondary text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Agencia &amp; Subdominio</th>
                    <th className="py-2.5 px-3">Responsable</th>
                    <th className="py-2.5 px-3">Plan &amp; Add-ons</th>
                    <th className="py-2.5 px-3">Cupo</th>
                    <th className="py-2.5 px-3">Estatus</th>
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="text-[13px]">
                  {filtered.map((t) => {
                    const meta = TENANT_STATUS[t.status] || TENANT_STATUS.active
                    const usage = tenantUsage(t, vehicleCounts[t.id] || 0)
                    const isSel = selected?.id === t.id
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedId(t.id)}
                        className={`cursor-pointer border-t border-outline-variant/20 transition-colors ${
                          isSel ? 'bg-primary-fixed/15' : t.status === 'pending' ? 'bg-error-container/15 hover:bg-error-container/25' : 'hover:bg-surface-container-low'
                        }`}
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className={`w-2.5 h-9 rounded-full shrink-0 ${t.status === 'pending' ? 'bg-error' : 'bg-primary-container'}`} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-on-surface truncate">{t.agencyName}</span>
                                <span className="text-[10px] px-1.5 rounded bg-surface-container-highest text-secondary shrink-0">{t.tenantCode}</span>
                              </div>
                              <div className="text-[12px] text-secondary truncate">{t.subdomain}.{t.baseDomain}</div>
                              <div className="text-[11px] flex items-center gap-1 text-tertiary truncate">
                                <span className="material-symbols-outlined text-[13px]">{t.customDomain ? (t.cnameOk ? 'link' : 'warning') : 'lock'}</span>
                                {t.customDomain ? `${t.customDomain} ${t.cnameOk ? '(CNAME OK)' : '(pendiente)'}` : 'Subdominio SSL'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="min-w-0">
                            <div className="font-semibold text-on-surface truncate">{t.owner}</div>
                            <div className="text-[11px] text-on-surface-variant truncate">{t.email}</div>
                            <div className="text-[11px] text-secondary">{t.phone}</div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-on-surface text-[12px]">{getPlan(t.plan).name}</div>
                          <div className="flex flex-wrap gap-1 mt-0.5 max-w-[160px]">
                            {(t.addons || []).slice(0, 3).map((id) => (
                              <span key={id} className="px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed-variant text-[10px] font-semibold">
                                {id === 'bot_ia' ? 'Bot IA' : id === 'editor_ia' ? 'Editor IA' : id === 'fb_feed' ? 'FB Sync' : id === 'calculadora' ? 'Calc.' : id === 'calendario' ? 'Calend.' : id === 'historias' ? 'Historias' : id}
                              </span>
                            ))}
                          </div>
                          <div className="text-[11px] text-primary font-bold mt-0.5">{fmtMXN(monthlyPrice(t.plan, t.addons))}/m</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="w-24">
                            <div className="flex justify-between text-[11px] mb-0.5">
                              <span className="font-bold text-on-surface">{usage.count} / {usage.unlimited ? '∞' : usage.limit}</span>
                            </div>
                            <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${usage.unlimited ? 'bg-emerald-600' : usage.atLimit ? 'bg-error' : 'bg-primary-container'}`} style={{ width: `${usage.unlimited ? 100 : usage.percent}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.chip}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {meta.label}
                          </span>
                          {t.status === 'pending' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); doValidate(t) }}
                              disabled={busy}
                              className="mt-1 w-full px-2 py-1 rounded bg-primary-container text-on-primary text-[10px] font-bold hover:bg-primary flex items-center justify-center gap-1 disabled:opacity-60"
                            >
                              <span className="material-symbols-outlined text-[12px]">task_alt</span> Validar RF-01.4
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <IconBtn title="Credenciales de acceso" icon="manage_accounts" onClick={(e) => { e.stopPropagation(); setCredsTenant(t) }} />
                            <IconBtn title="Copiar subdominio" icon="link" onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(`${t.subdomain}.${t.baseDomain}`); show('Subdominio copiado', 'success') }} />
                            <IconBtn title="Ver facturación" icon="receipt_long" onClick={(e) => { e.stopPropagation(); setSelectedId(t.id) }} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Inspector */}
        <div className="lg:col-span-4">
          {selected && (
            <Inspector
              tenant={selected}
              usage={tenantUsage(selected, vehicleCounts[selected.id] || 0)}
              onToggleActive={() => doToggleActive(selected, selected.status !== 'active')}
              onValidate={() => doValidate(selected)}
              onToggleAddon={(id) => doToggleAddon(selected, id)}
              onChangePlan={(planId) => doChangePlan(selected, planId)}
              onRewriteCname={() => doRewriteCname(selected)}
              onEditBrand={() => setBrandTenant(selected)}
              busy={busy}
              show={show}
            />
          )}
        </div>
      </div>

      {credsTenant && (
        <TenantCredentialsModal tenant={credsTenant} onClose={() => setCredsTenant(null)} />
      )}

      {brandTenant && (
        <TenantBrandModal
          tenant={brandTenant}
          busy={busy}
          onSave={(brand) => doSaveBrand(brandTenant, brand)}
          onClose={() => setBrandTenant(null)}
        />
      )}
    </div>
  )
}

function KpiCard({ label, value, icon, tone, footer, highlight }) {
  const toneMap = {
    primary: 'bg-error-container text-on-error-container',
    emerald: 'bg-emerald-50 text-emerald-700',
    tertiary: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    secondary: 'bg-secondary-container/60 text-secondary',
    surface: 'bg-surface-container-high text-on-surface',
  }
  return (
    <div className={`bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col justify-between ${highlight ? 'border-l-4 border-primary-container' : ''}`}>
      <div className="flex items-start justify-between">
        <div className="flex flex-col min-w-0">
          <span className={`text-[10px] uppercase tracking-wider font-semibold ${highlight ? 'text-primary' : 'text-secondary'}`}>{label}</span>
          <span className={`text-lg sm:text-xl font-extrabold tracking-tight mt-0.5 truncate ${highlight ? 'text-primary-container' : 'text-on-surface'}`}>{value}</span>
        </div>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneMap[tone] || toneMap.surface}`}>
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </div>
      </div>
      <span className="text-[10px] text-secondary mt-2">{footer}</span>
    </div>
  )
}

function IconBtn({ title, icon, onClick }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="p-1.5 rounded bg-surface-container text-on-surface hover:bg-surface-container-high hover:text-primary-container transition-colors"
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  )
}

function Inspector({ tenant, usage, onToggleActive, onValidate, onToggleAddon, onChangePlan, onEditBrand, onRewriteCname, busy, show }) {
  const meta = TENANT_STATUS[tenant.status] || TENANT_STATUS.active
  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-sm p-4 space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
          <span className="text-[11px] uppercase tracking-wider text-secondary font-bold">Inspector de Tenant</span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-primary-container text-on-primary font-bold">{tenant.tenantCode}</span>
      </div>

      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-secondary text-[24px]">storefront</span>
        </div>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-on-surface truncate">{tenant.agencyName}</h2>
          <span className="text-[12px] text-secondary block truncate">{tenant.legalName}</span>
          <span className="text-[11px] text-secondary block">RFC: {tenant.rfc || '—'}</span>
        </div>
      </div>

      {/* DB isolation */}
      <div className="bg-surface-container-low/60 p-2.5 rounded-lg space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-secondary font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-tertiary-container">database</span> Esquema DB
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Aislado OK</span>
        </div>
        <code className="block font-mono text-[11px] bg-surface-container-lowest px-2 py-1 rounded text-on-surface-variant break-all">{tenant.schemaName}</code>
      </div>

      {/* Consumption */}
      <div className="space-y-2">
        <span className="text-[10px] uppercase tracking-wider text-secondary font-bold">Consumo de Infraestructura</span>
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-on-surface">Inventario: {usage.count} / {usage.unlimited ? '∞' : usage.limit} autos</span>
            <span className="font-bold">{usage.unlimited ? '∞' : `${usage.percent}%`}</span>
          </div>
          <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${usage.atLimit ? 'bg-error' : 'bg-primary-container'}`} style={{ width: `${usage.unlimited ? 100 : usage.percent}%` }} />
          </div>
        </div>
      </div>

      {/* Plan & add-ons */}
      <div className="space-y-2">
        <span className="text-[10px] uppercase tracking-wider text-secondary font-bold">Plan &amp; Add-ons</span>
        <div className="flex items-center justify-between text-[12px] bg-surface-container-low rounded-lg px-2.5 py-2">
          <span className="font-bold text-on-surface">{getPlan(tenant.plan).name}</span>
          <span className="font-bold text-primary">{fmtMXN(monthlyPrice(tenant.plan, tenant.addons))}/m</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PLANS.map((p) => (
            <button
              key={p.id}
              onClick={() => onChangePlan(p.id)}
              disabled={busy}
              className={`text-[10px] font-bold px-2 py-1.5 rounded-lg border transition ${tenant.plan === p.id ? 'border-primary-container bg-primary-container/[0.05] text-primary' : 'border-outline-variant/40 text-secondary hover:bg-surface-container-low'}`}
            >
              {p.tag}
            </button>
          ))}
        </div>
      </div>

      {/* Add-ons (toggle real) */}
      <div className="space-y-2">
        <span className="text-[10px] uppercase tracking-wider text-secondary font-bold">Add-ons contratados</span>
        <div className="grid grid-cols-2 gap-1.5">
          {ADDONS.map((a) => {
            const on = (tenant.addons || []).includes(a.id)
            return (
              <button
                key={a.id}
                onClick={() => onToggleAddon(a.id)}
                disabled={busy}
                title={`${a.name} · $${a.price}/m`}
                className={`text-[10px] font-bold px-2 py-1.5 rounded-lg border transition text-left disabled:opacity-60 ${on ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-outline-variant/40 text-secondary hover:bg-surface-container-low'}`}
              >
                <span className="material-symbols-outlined text-[13px] align-middle mr-0.5">{on ? 'check_circle' : 'add_circle'}</span>
                {a.short}
              </button>
            )
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-1">
        {tenant.status === 'pending' ? (
          <button onClick={onValidate} disabled={busy} className="w-full py-2.5 rounded-lg bg-primary-container text-on-primary font-bold text-sm hover:bg-primary flex items-center justify-center gap-2 disabled:opacity-60">
            <span className="material-symbols-outlined text-[18px]">task_alt</span> Validar Pago &amp; Activar
          </button>
        ) : (
          <button onClick={onToggleActive} disabled={busy} className="w-full py-2.5 rounded-lg bg-inverse-surface text-inverse-on-surface font-bold text-sm hover:bg-on-surface flex items-center justify-center gap-2 disabled:opacity-60">
            <span className="material-symbols-outlined text-[18px]">{tenant.status === 'active' ? 'pause_circle' : 'play_circle'}</span>
            {tenant.status === 'active' ? 'Suspender tenant' : 'Reactivar tenant'}
          </button>
        )}
        <button onClick={onEditBrand} className="w-full py-2 px-2.5 rounded-lg bg-primary-container/90 hover:bg-primary-container text-on-primary font-bold text-[12px] flex items-center justify-center gap-1.5 transition">
          <span className="material-symbols-outlined text-[16px]">storefront</span> Editar marca de la tienda
        </button>
        <button onClick={onRewriteCname} className="w-full py-2 px-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-[12px] flex items-center justify-center gap-1.5 transition">
          <span className="material-symbols-outlined text-[16px]">dns</span> Reescribir CNAME
        </button>
      </div>
    </div>
  )
}
