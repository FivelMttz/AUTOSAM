import { useState, useEffect } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { tenantStorePath, hasOwnStore } from '../../services/store'

// Rutas con tema claro (Terminal Material 3)
const LIGHT_ROUTES = ['/admin/catalogo', '/admin/registrar']

const LINKS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: 'fa-gauge-high' },
  { to: '/admin/catalogo', label: 'Catálogo', icon: 'fa-table-cells-large' },
  { to: '/admin/inventario', label: 'Inventario', icon: 'fa-car-side' },
  { to: '/admin/registrar', end: true, label: 'Registrar', icon: 'fa-square-plus' },
  { to: '/admin/leads', label: 'Interesados', icon: 'fa-user-plus' },
]

export default function AdminLayout() {
  const { leads, publicVehicles, notifications, unreadCount, markRead, clearNotifs } = useApp()
  const { user, isSuperAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [panelOpen, setPanelOpen] = useState(false)
  const [now, setNow] = useState(new Date())
  const location = useLocation()
  const light = LIGHT_ROUTES.some((r) => location.pathname.startsWith(r))

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const newLeads = leads.filter((l) => l.status === 'Nuevo').length

  return (
    <div className={`min-h-screen text-neutral-200 ${light ? 'bg-background' : 'bg-neutral-950'}`}>
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-neutral-900 border-b-2 border-crimson">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="bg-crimson text-white font-extrabold px-2.5 py-1 rounded text-sm tracking-wider max-w-[60vw] sm:max-w-none truncate">
              <i className="fa-solid fa-user-shield mr-1.5" /> {user?.agencyName || 'AUTOS AM'}
            </span>
            <span className="text-xs font-mono text-badge hidden sm:inline truncate">
              {isSuperAdmin ? 'CONSOLA DE PLATAFORMA' : 'PANEL DEL VENDEDOR'}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wide transition ${
                    isActive ? 'bg-crimson text-white' : 'text-neutral-300 hover:bg-neutral-800'
                  }`
                }
              >
                <i className={`fa-solid ${l.icon} mr-1.5`} />
                {l.label}
                {l.to === '/admin/leads' && newLeads > 0 && (
                  <span className="ml-1.5 bg-badge text-black rounded-full text-[9px] px-1.5 font-black">{newLeads}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-neutral-400 hidden lg:inline">
              {now.toLocaleString('es-MX', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
            </span>
            <button
              onClick={() => setPanelOpen((v) => !v)}
              className="relative px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 rounded border border-neutral-700 text-amber-300"
              title="Notificaciones"
            >
              <i className="fa-solid fa-bell" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-crimson text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {isSuperAdmin && (
              <Link
                to="/master"
                className="hidden sm:inline px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-amber-300 rounded text-xs font-bold uppercase"
                title="Consola SuperAdmin"
              >
                <i className="fa-solid fa-server mr-1" /> Master
              </Link>
            )}
            <Link
              to={tenantStorePath(user)}
              className="px-2.5 py-1.5 bg-badge hover:bg-amber-300 text-black rounded text-xs font-bold uppercase flex items-center gap-1.5"
              title={hasOwnStore(user) ? `Ir a la tienda de ${user?.agencyName || 'mi agencia'}` : 'Ver la tienda principal'}
            >
              <i className="fa-solid fa-store" />
              <span className="hidden sm:inline">{hasOwnStore(user) ? 'Mi tienda' : 'Tienda global'}</span>
            </Link>
            <button
              onClick={() => { signOut(); navigate('/login') }}
              className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 rounded text-xs font-bold"
              title={user?.name ? `Salir (${user.name})` : 'Cerrar sesión'}
            >
              <i className="fa-solid fa-right-from-bracket" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="md:hidden flex border-t border-neutral-800">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex-1 text-center py-2 text-[10px] font-bold uppercase ${
                  isActive ? 'text-badge bg-neutral-800' : 'text-neutral-400'
                }`
              }
            >
              <i className={`fa-solid ${l.icon} block mb-0.5`} />
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Notifications panel */}
      {panelOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setPanelOpen(false)}>
          <div className="absolute top-14 right-2 sm:right-6 w-80 max-h-[70vh] overflow-y-auto bg-neutral-900 border border-neutral-700 rounded shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center px-3 py-2 border-b border-neutral-700">
              <span className="font-bold text-xs uppercase text-badge">Notificaciones</span>
              <button onClick={clearNotifs} className="text-[10px] text-neutral-400 hover:text-white underline">
                Limpiar
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="p-4 text-xs text-neutral-500 text-center font-mono">Sin notificaciones</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={`w-full text-left px-3 py-2 border-b border-neutral-800 hover:bg-neutral-800 ${n.read ? 'opacity-50' : ''}`}
                >
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-crimson" />}
                    {n.title}
                  </div>
                  <div className="text-[11px] text-neutral-400">{n.body}</div>
                  <div className="text-[9px] text-neutral-600 font-mono mt-0.5">
                    {new Date(n.createdAt).toLocaleString('es-MX')}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
        <Outlet context={{ publicVehicles, leads }} />
      </main>
    </div>
  )
}
