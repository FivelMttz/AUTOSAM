import { useState } from 'react'
import { useToast } from '../../context/ToastContext'

/**
 * Modal para editar la MARCA pública de un tenant:
 * nombre comercial, tagline, logo, teléfono, WhatsApp, dirección y color.
 * Estos datos son los que muestra la tienda pública del tenant.
 */
export default function TenantBrandModal({ tenant, onSave, onClose, busy }) {
  const { show } = useToast()
  const [form, setForm] = useState({
    agencyName: tenant.agencyName || '',
    tagline: tenant.tagline || '',
    logoUrl: tenant.logoUrl || '',
    phone: tenant.phone || '',
    whatsapp: tenant.whatsapp || '',
    address: tenant.address || '',
    brandColor: tenant.brandColor || '#ba1218',
  })

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.agencyName.trim()) return show('El nombre comercial es obligatorio', 'error')
    try {
      await onSave(form)
      onClose()
    } catch (err) {
      show(err.message?.replace(/^API \d+:\s*/, '') || 'Error al guardar', 'error')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50">
      <form
        onSubmit={submit}
        className="bg-surface-container-lowest rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-4 border-b border-outline-variant/30">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary-container">storefront</span>
            <div>
              <h2 className="text-base font-extrabold text-on-surface">Marca de la tienda</h2>
              <p className="text-[11px] text-secondary">{tenant.subdomain}.{tenant.baseDomain}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-surface-container" aria-label="Cerrar">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-4 space-y-3">
          <Field label="Nombre comercial" required>
            <input value={form.agencyName} onChange={(e) => set('agencyName', e.target.value)} className={inputCls} />
          </Field>

          <Field label="Eslogan / tagline">
            <input value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="Seminuevos certificados en…" className={inputCls} />
          </Field>

          <Field label="Logo (URL de la imagen)">
            <div className="flex items-center gap-2">
              <input value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} placeholder="https://…/logo.png" className={inputCls} />
              {form.logoUrl && (
                <img src={form.logoUrl} alt="preview" className="w-9 h-9 rounded object-cover border border-outline-variant/40 shrink-0" onError={(e) => { e.currentTarget.style.opacity = 0.3 }} />
              )}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Teléfono">
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+52 444 000 0000" className={inputCls} />
            </Field>
            <Field label="WhatsApp">
              <input value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="+52 444 000 0000" className={inputCls} />
            </Field>
          </div>

          <Field label="Dirección / showroom">
            <input value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Av. …, Ciudad, Estado" className={inputCls} />
          </Field>

          <Field label="Color de marca">
            <div className="flex items-center gap-2">
              <input type="color" value={form.brandColor || '#ba1218'} onChange={(e) => set('brandColor', e.target.value)} className="w-10 h-9 rounded border border-outline-variant/40 bg-transparent p-0.5" />
              <input value={form.brandColor} onChange={(e) => set('brandColor', e.target.value)} placeholder="#ba1218" className={inputCls} />
            </div>
          </Field>
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-outline-variant/30">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-lg bg-surface-container text-on-surface text-sm font-bold hover:bg-surface-container-high">
            Cancelar
          </button>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-bold hover:bg-primary disabled:opacity-60 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px]">save</span>
            Guardar marca
          </button>
        </div>
      </form>
    </div>
  )
}

const inputCls =
  'w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/30'

function Field({ label, required, children }) {
  return (
    <div>
      <label className="text-[11px] font-bold text-secondary block mb-1">
        {label} {required && <span className="text-error">*</span>}
      </label>
      {children}
    </div>
  )
}
