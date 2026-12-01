import { useLocation } from 'react-router-dom'
import { useTenants } from '../../hooks/useTenants'
import { TENANT_STATUS } from '../../data/seedTenants'
import { getPlan, monthlyPrice } from '../../services/plans'
import { tenantUsage } from '../../services/tenants'

const fmtMXN = (n) => `$${Number(n || 0).toLocaleString('es-MX')}`

const META = {
  '/master': { title: 'Resumen Global', icon: 'insights', desc: 'Estado general de la plataforma SaaS.' },
  '/master/suscripciones': { title: 'Paquetes & Suscripciones', icon: 'workspace_premium', desc: 'Distribución de planes y add-ons contratados.' },
  '/master/dns': { title: 'Aprovisionamiento DNS', icon: 'dns', desc: 'Subdominios, CNAME y certificados SSL por tenant.' },
  '/master/pagos': { title: 'Auditoría & Pagos', icon: 'receipt_long', desc: 'Pagos directos (SPEI) y su estado de validación.' },
}

export default function MasterSections() {
  const { pathname } = useLocation()
  const { tenants, vehicleCounts, kpis } = useTenants()
  const meta = META[pathname] || META['/master']

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        <span className="material-symbols-outlined text-primary-container text-[28px]">{meta.icon}</span>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight">{meta.title}</h1>
          <p className="text-sm text-secondary">{meta.desc}</p>
        </div>
      </div>

      {pathname === '/master/pagos' && <PagosView tenants={tenants} />}
      {pathname === '/master/dns' && <DnsView tenants={tenants} />}
      {pathname === '/master/suscripciones' && <SuscripcionesView tenants={tenants} />}
      {pathname === '/master' && <ResumenView tenants={tenants} vehicleCounts={vehicleCounts} kpis={kpis} />}
    </div>
  )
}

function ResumenView({ tenants, vehicleCounts, kpis }) {
  const byStatus = Object.values(TENANT_STATUS).map((s) => ({
    ...s,
    count: tenants.filter((t) => t.status === s.key).length,
  }))
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card title="Tenants por estado">
        <div className="space-y-2">
          {byStatus.map((s) => (
            <div key={s.key} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${s.dot}`} /> {s.label}</span>
              <span className="font-bold">{s.count}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Capacidad de la red">
        <div className="space-y-3 text-sm">
          <Row label="Vehículos publicados" value={kpis.totalVehicles} />
          <Row label="Cupo total (planes)" value={kpis.capacity || '∞'} />
          <Row label="MRR recurrente" value={fmtMXN(kpis.mrr)} />
          <Row label="Add-ons activos" value={kpis.addonsActive} />
        </div>
      </Card>
    </div>
  )
}

function SuscripcionesView({ tenants }) {
  const plans = ['base', 'pro', 'enterprise']
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {plans.map((pid) => {
        const list = tenants.filter((t) => t.plan === pid)
        const rev = list.reduce((s, t) => s + monthlyPrice(t.plan, t.addons), 0)
        return (
          <Card key={pid} title={getPlan(pid).name}>
            <div className="text-3xl font-extrabold text-on-surface">{list.length}</div>
            <div className="text-[12px] text-secondary mb-2">tenants en este plan</div>
            <Row label="Ingreso mensual" value={fmtMXN(rev)} />
            <Row label="Precio base" value={`${fmtMXN(getPlan(pid).price)}/m`} />
          </Card>
        )
      })}
    </div>
  )
}

function DnsView({ tenants }) {
  return (
    <Card title="Registros por tenant">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] min-w-[560px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-secondary border-b border-outline-variant/30">
              <th className="py-2">Agencia</th>
              <th className="py-2">Subdominio</th>
              <th className="py-2">CNAME</th>
              <th className="py-2">SSL</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((t) => (
              <tr key={t.id} className="border-b border-outline-variant/20">
                <td className="py-2 font-semibold text-on-surface">{t.agencyName}</td>
                <td className="py-2 font-mono text-secondary">{t.subdomain}.{t.baseDomain}</td>
                <td className="py-2 text-secondary">{t.customDomain || '—'}</td>
                <td className="py-2"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Activo</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function PagosView({ tenants }) {
  return (
    <Card title="Pagos directos (SPEI)">
      <div className="space-y-2">
        {tenants.map((t) => (
          <div key={t.id} className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
            <div>
              <div className="text-[13px] font-bold text-on-surface">{t.agencyName}</div>
              <div className="text-[11px] text-secondary">
                {t.lastPayment ? `SPEI #${t.lastPayment.spei} · ${fmtMXN(t.lastPayment.amount)}` : 'Sin pagos registrados'}
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.paid ? 'bg-emerald-100 text-emerald-800' : 'bg-error-container text-on-error-container'}`}>
              {t.paid ? 'Validado' : 'Pendiente'}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function Card({ title, children }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-sm p-4 space-y-2">
      <h3 className="text-sm font-bold text-on-surface">{title}</h3>
      {children}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-secondary">{label}</span>
      <span className="font-bold text-on-surface">{value}</span>
    </div>
  )
}
