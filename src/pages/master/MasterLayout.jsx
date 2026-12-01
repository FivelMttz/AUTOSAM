import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  { to: '/master', label: 'Resumen Global', end: true },
  { to: '/master/tenants', label: 'Clientes & Tenants' },
  { to: '/master/suscripciones', label: 'Paquetes & Suscripciones' },
  { to: '/master/dns', label: 'Aprovisionamiento DNS' },
  { to: '/master/pagos', label: 'Auditoría & Pagos' },
]

export default function MasterLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen font-jakarta bg-surface text-on-surface">
      {/* Top bar */}
      <header className="fixed top-0 inset-x-0 z-50 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 w-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/master" className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
                <span className="material-symbols-outlined text-[20px]">directions_car</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-extrabold text-on-surface leading-none tracking-tight truncate">Autos AM Digital</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-secondary leading-tight mt-0.5">Cloud SaaS Enterprise</span>
              </div>
            </Link>
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-[10px] font-bold uppercase text-on-surface">
              <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse" /> SuperAdmin Master Console
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-on-surface">Cluster: OK</span>
            </div>
            <Link
              to="/registro"
              className="inline-flex items-center gap-1.5 bg-primary-container hover:bg-primary text-on-primary rounded-lg px-3 py-2 text-[12px] sm:text-[13px] font-bold shadow-sm transition-colors"
              title="Registrar nueva agencia (tenant)"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span className="hidden sm:inline">Registrar Agencia</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]">person</span>
            </button>
            {menuOpen && (
              <div className="absolute top-14 right-3 w-56 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 overflow-hidden z-50">
                <div className="px-3 py-2.5 border-b border-outline-variant/30">
                  <div className="text-[13px] font-bold text-on-surface">{user?.name || 'Admin Master'}</div>
                  <div className="text-[11px] text-secondary truncate">{user?.email}</div>
                </div>
                <Link to="/" className="flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-surface-container">Ver vitrina pública</Link>
                <button
                  onClick={() => { signOut(); navigate('/login') }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-error hover:bg-error-container/40"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Nav */}
        <div className="w-full px-4 sm:px-6 bg-surface-container-lowest/60 border-t border-outline-variant/20">
          <nav className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `py-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 -mb-px ${
                    isActive
                      ? 'text-primary-container border-primary-container'
                      : 'text-on-surface-variant border-transparent hover:text-on-surface'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="pt-[104px] pb-10 px-4 sm:px-6 max-w-[1440px] mx-auto">
        <Outlet />
      </main>

      <footer className="border-t border-outline-variant/30 bg-surface-container-lowest">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-2 text-[12px] text-secondary">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="font-semibold text-on-surface">Cluster Multi-Tenant SLA 99.9% Operativo</span>
            <span className="hidden md:inline text-outline">|</span>
            <span className="hidden md:inline">Latencia media: 18ms</span>
          </div>
          <span>Autos AM Digital SaaS v6.0 · © 2025</span>
        </div>
      </footer>
    </div>
  )
}
