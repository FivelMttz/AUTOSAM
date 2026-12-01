import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import {
  getTenantUsers,
  createTenantUser,
  updateTenantUser,
  deleteTenantUser,
} from '../../services/tenants'

/**
 * Modal de gestión de CREDENCIALES de acceso de un tenant.
 * El superadmin puede:
 *  - Ver los usuarios (email / nombre / rol) — nunca la contraseña.
 *  - Crear un usuario de acceso (email + contraseña).
 *  - Editar email/nombre y RESETEAR la contraseña.
 *  - Eliminar el usuario de acceso.
 */
export default function TenantCredentialsModal({ tenant, onClose }) {
  const { show } = useToast()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  // formulario
  const [editingId, setEditingId] = useState(null) // null => creando
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const list = await getTenantUsers(tenant.id)
      setUsers(list || [])
    } catch (e) {
      show(`No se pudieron cargar las credenciales: ${e.message}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant.id])

  const openCreate = () => {
    setEditingId(null)
    setEmail('')
    setName('')
    setPassword('')
    setShowPwd(false)
    setFormOpen(true)
  }

  const openEdit = (u) => {
    setEditingId(u.id)
    setEmail(u.email)
    setName(u.name)
    setPassword('') // nunca se muestra la contraseña actual
    setShowPwd(false)
    setFormOpen(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return show('El email es obligatorio', 'error')
    if (!editingId && (!password || password.length < 6)) {
      return show('La contraseña debe tener al menos 6 caracteres', 'error')
    }
    setBusy(true)
    try {
      if (editingId) {
        const payload = { email: email.trim(), name: name.trim() }
        if (password) payload.password = password
        await updateTenantUser(tenant.id, editingId, payload)
        show('Credenciales actualizadas', 'success')
      } else {
        await createTenantUser(tenant.id, { email: email.trim(), name: name.trim(), password })
        show('Usuario de acceso creado', 'success')
      }
      setFormOpen(false)
      await load()
    } catch (err) {
      const msg = err.message?.replace(/^API \d+:\s*/, '') || 'Error'
      show(msg, 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (u) => {
    if (!window.confirm(`¿Eliminar el acceso de "${u.email}"? El cliente ya no podrá iniciar sesión.`)) return
    setBusy(true)
    try {
      await deleteTenantUser(tenant.id, u.id)
      show('Acceso eliminado', 'success')
      await load()
    } catch (err) {
      show(err.message?.replace(/^API \d+:\s*/, '') || 'Error', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50">
      <div className="bg-surface-container-lowest rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/30">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary-container">key</span>
            <div>
              <h2 className="text-base font-extrabold text-on-surface">Credenciales de acceso</h2>
              <p className="text-[11px] text-secondary">{tenant.agencyName} · {tenant.subdomain}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-surface-container" aria-label="Cerrar">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Lista de usuarios */}
        <div className="p-4 space-y-2">
          {loading ? (
            <p className="text-sm text-secondary py-6 text-center">Cargando credenciales…</p>
          ) : users.length === 0 ? (
            <div className="text-center py-6 text-secondary text-sm">
              Este tenant aún no tiene un usuario de acceso.
            </div>
          ) : (
            users.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low">
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-on-surface truncate">{u.name}</div>
                  <div className="text-[12px] text-secondary truncate">{u.email}</div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary-container text-secondary font-bold uppercase">{u.role}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(u)}
                    title="Editar / resetear contraseña"
                    className="p-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                  <button
                    onClick={() => remove(u)}
                    title="Eliminar acceso"
                    disabled={busy}
                    className="p-1.5 rounded bg-error-container/40 hover:bg-error-container text-on-error-container disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))
          )}

          {!formOpen && (
            <button
              onClick={openCreate}
              className="w-full py-2 rounded-lg border border-dashed border-outline-variant/60 text-primary text-sm font-bold hover:bg-surface-container-low flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              Nuevo usuario de acceso
            </button>
          )}
        </div>

        {/* Formulario */}
        {formOpen && (
          <form onSubmit={submit} className="p-4 border-t border-outline-variant/30 space-y-3 bg-surface-container-low/40">
            <div className="text-[11px] uppercase tracking-wider font-bold text-secondary">
              {editingId ? 'Editar credenciales' : 'Nuevo usuario de acceso'}
            </div>
            <div>
              <label className="text-[11px] font-bold text-secondary block mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@agencia.com"
                className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/30"
                required
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-secondary block mb-1">Nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre del responsable"
                className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/30"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-secondary block mb-1">
                {editingId ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'}
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingId ? '••••••' : 'Mínimo 6 caracteres'}
                  className="w-full px-3 py-2 pr-10 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/30"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary"
                  title={showPwd ? 'Ocultar' : 'Mostrar'}
                >
                  <span className="material-symbols-outlined text-[18px]">{showPwd ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <p className="text-[10px] text-secondary mt-1">
                Por seguridad no se muestra la contraseña actual. Si defines una nueva, el cliente deberá usarla.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-3 py-2 rounded-lg bg-surface-container text-on-surface text-sm font-bold hover:bg-surface-container-high"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-bold hover:bg-primary disabled:opacity-60 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                {editingId ? 'Guardar cambios' : 'Crear acceso'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
