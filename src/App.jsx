import { Routes, Route, Navigate } from 'react-router-dom'
import PublicCatalog from './pages/PublicCatalog'
import Login from './pages/Login'
import RegistroTenant from './pages/RegistroTenant'
import MasterLayout from './pages/master/MasterLayout'
import MasterDashboard from './pages/master/MasterDashboard'
import MasterSections from './pages/master/MasterSections'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Inventory from './pages/admin/Inventory'
import Leads from './pages/admin/Leads'
import InternalCatalog from './pages/admin/InternalCatalog'
import VehicleRegister from './pages/admin/VehicleRegister'
import Fase1Tools from './pages/admin/Fase1Tools'
import { RequireRole } from './components/common/RouteGuards'

export default function App() {
  return (
    <Routes>
      {/* Público */}
      <Route path="/" element={<PublicCatalog />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<RegistroTenant />} />

      {/* Consola SuperAdmin (plataforma / SaaS) */}
      <Route
        path="/master"
        element={
          <RequireRole role="superadmin">
            <MasterLayout />
          </RequireRole>
        }
      >
        <Route index element={<MasterSections />} />
        <Route path="tenants" element={<MasterDashboard />} />
        <Route path="suscripciones" element={<MasterSections />} />
        <Route path="dns" element={<MasterSections />} />
        <Route path="pagos" element={<MasterSections />} />
      </Route>

      {/* PWA del tenant (agencia suscriptora) */}
      <Route
        path="/admin"
        element={
          <RequireRole role="tenant">
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="inventario" element={<Inventory />} />
        <Route path="catalogo" element={<InternalCatalog />} />
        <Route path="registrar" element={<VehicleRegister />} />
        <Route path="leads" element={<Leads />} />
        <Route path="herramientas" element={<Fase1Tools />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
