import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'
import { PLANS, ADDONS, ADDON_BY_ID } from '../services/plans'
import { checkSubdomain, registerTenant, provisionTenant, slugify } from '../services/tenants'
import { sendOtp, verifyOtp } from '../services/otp'

const DNS_STEPS = [
  { key: 'tenant', label: 'Validación de Tenant ID', meta: '120ms' },
  { key: 'dns', label: 'Registros DNS A & CNAME', meta: '1.4s' },
  { key: 'ssl', label: "Certificado SSL/TLS 1.3", meta: '1.8s' },
  { key: 'schema', label: 'Aislamiento Esquema PostgreSQL', meta: '0.9s' },
]

export default function RegistroTenant() {
  const navigate = useNavigate()
  const { show } = useToast()

  // Form
  const [form, setForm] = useState({
    agencyName: '',
    owner: '',
    email: '',
    phone: '',
    password: '',
    city: '',
    legalName: '',
    rfc: '',
    plan: 'base',
    addons: [],
  })
  const [subdomain, setSubdomain] = useState('')
  const [subStatus, setSubStatus] = useState('idle') // idle | checking | available | taken
  const [showPw, setShowPw] = useState(false)

  // OTP
  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', ''])
  const [otpBusy, setOtpBusy] = useState(false)
  const [devCode, setDevCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const otpRefs = useRef([])

  // Deploy
  const [deploying, setDeploying] = useState(false)
  const [deployDone, setDeployDone] = useState(false)
  const [stepStatus, setStepStatus] = useState({}) // key -> 'done' | 'active'
  const [createdTenant, setCreatedTenant] = useState(null)

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Auto-slug desde nombre de agencia (si el usuario no lo editó manualmente)
  const [slugTouched, setSlugTouched] = useState(false)
  useEffect(() => {
    if (!slugTouched) setSubdomain(slugify(form.agencyName))
  }, [form.agencyName, slugTouched])

  // Live check de subdominio (debounce)
  useEffect(() => {
    const slug = slugify(subdomain)
    if (!slug) {
      setSubStatus('idle')
      return
    }
    setSubStatus('checking')
    const id = setTimeout(async () => {
      try {
        const res = await checkSubdomain(slug)
        setSubStatus(res.available ? 'available' : 'taken')
      } catch {
        setSubStatus('idle')
      }
    }, 450)
    return () => clearTimeout(id)
  }, [subdomain])

  // Countdown OTP
  useEffect(() => {
    if (countdown <= 0) return
    const id = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000)
    return () => clearInterval(id)
  }, [countdown])

  const formValid =
    form.agencyName.trim() &&
    form.owner.trim() &&
    form.email.trim() &&
    form.phone.trim() &&
    form.password.length >= 6 &&
    subStatus === 'available'

  // ---- OTP ----
  const handleSendOtp = async () => {
    if (!form.phone.trim()) {
      show('Ingresa tu teléfono institucional primero', 'error')
      return
    }
    setOtpBusy(true)
    try {
      const res = await sendOtp(form.phone.trim())
      setOtpSent(true)
      setDevCode(res.devCode || '')
      setCountdown(45)
      show('Código de verificación enviado (demo)', 'success')
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch {
      show('No se pudo enviar el código', 'error')
    } finally {
      setOtpBusy(false)
    }
  }

  const setDigit = (idx, val) => {
    const v = val.replace(/\D/g, '').slice(-1)
    setOtpDigits((prev) => {
      const next = [...prev]
      next[idx] = v
      return next
    })
    if (v && idx < 5) otpRefs.current[idx + 1]?.focus()
  }

  const onOtpKey = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus()
    }
  }

  const handleVerifyOtp = async () => {
    const code = otpDigits.join('')
    if (code.length !== 6) {
      show('Ingresa el código de 6 dígitos', 'error')
      return
    }
    setOtpBusy(true)
    try {
      const ok = await verifyOtp(form.phone.trim(), code)
      if (ok) {
        setOtpVerified(true)
        show('Identidad verificada correctamente', 'success')
      } else {
        show('Código incorrecto o expirado', 'error')
      }
    } finally {
      setOtpBusy(false)
    }
  }

  // ---- Deploy ----
  const runDeploy = async () => {
    if (!formValid) {
      show('Completa el formulario y verifica tu identidad', 'error')
      return
    }
    if (!otpVerified) {
      show('Debes verificar tu identidad por mensajería (OTP)', 'error')
      return
    }
    setDeploying(true)
    setDeployDone(false)
    setStepStatus({})
    try {
      const tenant = await registerTenant({
        agencyName: form.agencyName,
        owner: form.owner,
        email: form.email,
        phone: form.phone,
        password: form.password,
        subdomain: slugify(subdomain),
        city: form.city,
        legalName: form.legalName,
        rfc: form.rfc,
        plan: form.plan,
        addons: form.addons,
        identityVerified: true,
      })
      // Animación del provisioner DNS mientras se aprovisiona
      for (const step of DNS_STEPS) {
        setStepStatus((s) => ({ ...s, [step.key]: 'active' }))
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, 550))
        setStepStatus((s) => ({ ...s, [step.key]: 'done' }))
      }
      const provisioned = await provisionTenant(tenant.id)
      setCreatedTenant(provisioned)
      setDeployDone(true)
      show('Entorno aprovisionado. Pendiente de validación de pago.', 'success')
    } catch (e) {
      show(e.message || 'Error al aprovisionar el entorno', 'error')
    } finally {
      setDeploying(false)
    }
  }

  return (
    <div className="min-h-screen font-jakarta bg-background">
      {/* Header */}
      <header className="bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[20px]">directions_car</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[15px] font-extrabold text-on-surface leading-none tracking-tight">Autos AM Digital</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-secondary leading-tight mt-0.5">Cloud SaaS Enterprise</span>
            </div>
          </Link>
          <Link to="/login" className="text-sm font-bold text-on-surface-variant hover:text-on-surface px-3 py-2 rounded-lg hover:bg-surface-container transition flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px]">login</span>
            <span className="hidden xs:inline">Iniciar sesión</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Intro */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant mb-3">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-ping" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Aprovisionamiento &lt; 5s Automático</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
            Crea tu tienda &amp; despliegue instantáneo
          </h1>
          <p className="text-sm sm:text-base text-secondary max-w-2xl mt-1">
            Registra tu agencia y aprovisiona tu subdominio HTTPS, esquema aislado y PWA multitenant en tiempo real.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: form + OTP */}
          <div className="lg:col-span-7 space-y-4">
            {/* STEP 1 */}
            <section className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
              <StepHeader num="1" title="Formulario Comercial Corporativo" subtitle="RF-01.1 — Alta de Tenant" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Nombre de Agencia Comercial" required icon="storefront">
                  <input value={form.agencyName} onChange={(e) => set('agencyName', e.target.value)} placeholder="Ej. Dalila Motors" className={inputCls} />
                </Field>
                <Field label="Responsable / Administrador" required icon="badge">
                  <input value={form.owner} onChange={(e) => set('owner', e.target.value)} placeholder="Nombre completo" className={inputCls} />
                </Field>
                <Field label="Correo Corporativo" required icon="mail">
                  <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="admin@tuagencia.com" className={inputCls} />
                </Field>
                <Field label="Teléfono WhatsApp" required icon="chat">
                  <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+52 000 000 0000" className={inputCls} />
                </Field>
                <Field label="Ciudad / Plaza" icon="location_city">
                  <input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="San Luis Potosí" className={inputCls} />
                </Field>
                <Field label="RFC (Facturación)" icon="receipt">
                  <input value={form.rfc} onChange={(e) => set('rfc', e.target.value)} placeholder="Opcional" className={inputCls} />
                </Field>
              </div>

              <Field label="Contraseña Segura Maestra">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[18px]">lock</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className={`${inputCls} pr-10`}
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-on-surface">
                    <span className="material-symbols-outlined text-[18px]">{showPw ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </Field>

              {/* Subdomain */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-bold text-on-surface">
                  Asignación de Subdominio Cloud Dedicado <span className="text-primary">*</span>
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex-1 flex items-center bg-surface-container-low rounded-lg px-3 py-1.5 focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary-container">
                    <span className="text-sm text-secondary select-none">https://</span>
                    <input
                      value={subdomain}
                      onChange={(e) => { setSlugTouched(true); setSubdomain(e.target.value) }}
                      placeholder="tu-agencia"
                      className="flex-1 bg-transparent text-primary font-bold text-base px-1.5 py-0.5 outline-none lowercase min-w-0"
                    />
                    <span className="text-sm text-on-surface font-semibold select-none whitespace-nowrap">.autosam.app</span>
                  </div>
                  <SubdomainBadge status={subStatus} />
                </div>
              </div>
            </section>

            {/* STEP 2 — OTP */}
            <section className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
              <StepHeader
                num="2"
                title="Verificación Obligatoria de Identidad (OTP)"
                subtitle="RF-01.2 — Validación telefónica anti-fraude"
                right={
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded bg-secondary-container text-on-secondary-container">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" /> WhatsApp / SMS
                  </span>
                }
              />
              <div className="bg-surface-container-low rounded-lg p-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-sm text-on-surface">
                    {otpSent ? 'Código transmitido a ' : 'Recibirás un código de 6 dígitos en '}
                    <strong>{form.phone || '—'}</strong>
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-secondary">
                    <span className="material-symbols-outlined text-[16px]">schedule</span>
                    {otpSent ? (countdown > 0 ? `Reenviar en ${countdown}s` : 'Puedes reenviar') : 'Sin enviar'}
                  </span>
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpBusy}
                    className="w-full sm:w-auto bg-inverse-surface text-inverse-on-surface font-bold text-sm px-4 py-2.5 rounded-lg hover:bg-on-surface transition flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                    {otpBusy ? 'Enviando…' : 'Enviar código de verificación'}
                  </button>
                ) : (
                  <>
                    <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2">
                      {otpDigits.map((d, i) => (
                        <input
                          key={i}
                          ref={(el) => (otpRefs.current[i] = el)}
                          value={d}
                          onChange={(e) => setDigit(i, e.target.value)}
                          onKeyDown={(e) => onOtpKey(i, e)}
                          maxLength={1}
                          inputMode="numeric"
                          disabled={otpVerified}
                          className="w-10 h-12 xs:w-12 xs:h-14 text-center text-lg xs:text-xl font-bold rounded-lg bg-surface-container-lowest shadow-sm outline-none focus:ring-2 focus:ring-primary-container text-on-surface disabled:opacity-60"
                        />
                      ))}
                    </div>

                    {devCode && !otpVerified && (
                      <p className="text-[11px] text-tertiary font-mono">
                        Demo — código enviado: <strong>{devCode}</strong>
                      </p>
                    )}

                    {otpVerified ? (
                      <div className="flex items-center gap-2 text-tertiary bg-surface-container-lowest px-3 py-2 rounded-lg">
                        <span className="material-symbols-outlined text-[18px]">verified_user</span>
                        <span className="text-[12px] font-bold">Identidad verificada con éxito</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpBusy}
                        className="w-full sm:w-auto bg-primary-container text-on-primary font-bold text-sm px-4 py-2.5 rounded-lg hover:bg-primary transition flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[18px]">task_alt</span>
                        {otpBusy ? 'Verificando…' : 'Verificar código'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* ACTION */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={runDeploy}
                disabled={deploying || deployDone || !formValid || !otpVerified}
                className="w-full bg-primary-container text-on-primary py-3.5 px-6 rounded-lg font-bold tracking-wide shadow-md hover:bg-primary transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className={`material-symbols-outlined text-[20px] ${deploying ? 'animate-spin' : ''}`}>
                  {deploying ? 'refresh' : deployDone ? 'check_circle' : 'rocket_launch'}
                </span>
                {deploying ? 'Aprovisionando entorno…' : deployDone ? '¡Entorno aprovisionado!' : 'Desplegar Subdominio & Entorno Seguro'}
              </button>
              <div className="bg-surface-container-low rounded-lg p-3 flex items-start gap-2">
                <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">policy</span>
                <p className="text-[12px] text-on-surface-variant">
                  <strong className="text-primary">RF-01.4:</strong> el entorno se despliega en modo catálogo. La carga de vehículos se habilita tras validar el pago directo mensual por la administración central.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: DNS console + plan */}
          <div className="lg:col-span-5 space-y-4">
            {/* DNS console */}
            <div className="bg-inverse-surface text-inverse-on-surface rounded-xl p-4 sm:p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary-container inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-surface-container inline-block opacity-40" />
                  <span className="w-2.5 h-2.5 rounded-full bg-tertiary-fixed inline-block opacity-40" />
                  <span className="ml-2 font-mono text-[10px] font-bold uppercase text-surface-variant tracking-widest">AM-DNS // LATAM</span>
                </div>
                <span className="font-mono text-[10px] text-tertiary-fixed font-bold">
                  {deployDone ? 'LATENCY 4.22s' : deployDone ? '' : 'READY'}
                </span>
              </div>
              <div className="space-y-2.5 font-mono text-[12px]">
                {DNS_STEPS.map((s) => {
                  const st = stepStatus[s.key]
                  return (
                    <div key={s.key} className="flex items-start gap-2">
                      <span className={`material-symbols-outlined text-[18px] ${st === 'done' ? 'text-tertiary-fixed-dim' : st === 'active' ? 'text-tertiary-fixed-dim animate-spin' : 'text-surface-variant/40'}`}>
                        {st === 'done' ? 'check_circle' : st === 'active' ? 'autorenew' : 'radio_button_unchecked'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={st ? 'text-inverse-on-surface font-semibold' : 'text-surface-variant'}>{s.label}</span>
                          <span className="text-surface-variant text-[10px]">{st === 'done' ? s.meta : '—'}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="bg-white/10 rounded-lg p-2.5">
                <span className="text-[10px] text-surface-variant font-bold uppercase tracking-wider">Subdominio</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim">lock</span>
                  <span className="font-mono font-bold text-sm text-inverse-on-surface truncate">
                    {(subdomain || 'tu-agencia')}.autosam.app
                  </span>
                </div>
              </div>
            </div>

            {/* Plan selector */}
            <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-on-surface">Selección de Plan</h3>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-surface-container-high text-tertiary uppercase">Facturación mensual</span>
              </div>
              <div className="space-y-2">
                {PLANS.map((p) => {
                  const active = form.plan === p.id
                  return (
                    <label
                      key={p.id}
                      className={`block relative rounded-xl p-3 border cursor-pointer transition-all ${active ? 'border-primary-container bg-primary-container/[0.03] shadow-sm' : 'border-outline-variant/40 hover:bg-surface-container-low'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="plan"
                            checked={active}
                            onChange={() => set('plan', p.id)}
                            className="mt-1 w-4 h-4 accent-[#d90429]"
                          />
                          <div>
                            <span className="text-sm font-bold text-on-surface">{p.name}</span>
                            <p className="text-[11px] text-secondary leading-tight">{p.tag}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-extrabold text-primary leading-none">${p.price.toLocaleString()}</span>
                          <span className="block text-[10px] text-secondary font-bold">MXN / mes</span>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-outline-variant/30 grid grid-cols-2 gap-1 text-[10px] text-on-surface-variant">
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px] text-primary">directions_car</span>{p.limits.vehicles === Infinity ? 'Ilimitados' : `${p.limits.vehicles} autos`}</span>
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px] text-tertiary">photo_library</span>{p.limits.photos === Infinity ? 'Fotos ilimit.' : `${p.limits.photos} fotos`}</span>
                      </div>
                    </label>
                  )
                })}
              </div>

              {/* Add-ons */}
              <div className="pt-2 border-t border-outline-variant/30">
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">Add-ons opcionales</span>
                <div className="grid grid-cols-1 gap-1.5 mt-1.5">
                  {ADDONS.map((a) => {
                    const on = form.addons.includes(a.id)
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => set('addons', on ? form.addons.filter((x) => x !== a.id) : [...form.addons, a.id])}
                        className={`flex items-center justify-between gap-2 text-left px-2.5 py-2 rounded-lg border transition ${on ? 'border-primary-container bg-primary-container/[0.04]' : 'border-outline-variant/40 hover:bg-surface-container-low'}`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className={`material-symbols-outlined text-[18px] ${on ? 'text-primary' : 'text-secondary'}`}>{a.icon}</span>
                          <span className="text-[12px] font-semibold text-on-surface truncate">{a.short}</span>
                        </span>
                        <span className="text-[11px] font-bold text-on-surface-variant shrink-0">${ADDON_BY_ID[a.id].price}/m</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Success card */}
            {deployDone && createdTenant && (
              <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 shadow-sm border-l-4 border-primary-container space-y-3 animate-fade-in">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">rocket_launch</span>
                  <h3 className="text-base font-bold text-on-surface">¡Tu tienda está lista (modo catálogo)!</h3>
                </div>
                <div className="font-mono text-[12px] space-y-1 bg-surface-container-low rounded-lg p-3">
                  <div className="flex justify-between"><span className="text-secondary">Subdominio</span><span className="font-bold text-on-surface">{createdTenant.subdomain}.autosam.app</span></div>
                  <div className="flex justify-between"><span className="text-secondary">Tenant ID</span><span className="font-bold text-on-surface">{createdTenant.tenantCode}</span></div>
                  <div className="flex justify-between"><span className="text-secondary">Estado</span><span className="font-bold text-primary">Pendiente de pago (RF-01.4)</span></div>
                </div>
                <p className="text-[12px] text-secondary">
                  La carga de vehículos se habilitará cuando el equipo central valide tu pago directo.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Link to="/login" className="flex-1 text-center bg-primary-container text-on-primary font-bold py-2.5 rounded-lg hover:bg-primary transition">
                    Ir a mi consola
                  </Link>
                  <a
                    href={`https://${createdTenant.subdomain}.autosam.app`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center bg-surface-container text-on-surface font-bold py-2.5 rounded-lg hover:bg-surface-container-high transition"
                  >
                    Ver mi vitrina
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

const inputCls =
  'w-full bg-surface-container-low text-on-surface text-sm pl-10 pr-3 py-2.5 rounded-lg outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container transition'

function Field({ label, required, icon, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-bold text-on-surface">
        {label} {required && <span className="text-primary">*</span>}
      </label>
      <div className="relative">
        {icon && <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[18px] pointer-events-none">{icon}</span>}
        {children}
      </div>
    </div>
  )
}

function StepHeader({ num, title, subtitle, right }) {
  return (
    <div className="flex items-center justify-between gap-2 pb-1">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-primary-container text-on-primary text-sm font-bold flex items-center justify-center shrink-0">{num}</span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-on-surface leading-tight">{title}</h2>
          <p className="text-[11px] text-secondary leading-tight">{subtitle}</p>
        </div>
      </div>
      {right}
    </div>
  )
}

function SubdomainBadge({ status }) {
  if (status === 'checking')
    return <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high text-secondary text-[12px] font-bold"><span className="material-symbols-outlined text-[18px] animate-spin">autorenew</span>Verificando</span>
  if (status === 'available')
    return <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high text-tertiary text-[12px] font-bold"><span className="material-symbols-outlined text-[18px]">check_circle</span>Disponible</span>
  if (status === 'taken')
    return <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-error-container text-on-error-container text-[12px] font-bold"><span className="material-symbols-outlined text-[18px]">cancel</span>Ocupado</span>
  return <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high text-secondary text-[12px] font-bold"><span className="material-symbols-outlined text-[18px]">schedule</span>Sin verificar</span>
}
