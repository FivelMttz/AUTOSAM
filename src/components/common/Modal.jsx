import { useEffect } from 'react'

export default function Modal({ open, onClose, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-3 overflow-hidden"
      onClick={onClose}
    >
      {/* Cerrar: fijo al viewport, siempre visible */}
      <button
        onClick={onClose}
        aria-label="Cerrar"
        className="fixed top-3 right-3 sm:top-5 sm:right-5 z-[60] bg-black text-white hover:bg-crimson w-10 h-10 rounded-full flex items-center justify-center text-base transition shadow-xl border border-white/20"
      >
        <i className="fa-solid fa-xmark" />
      </button>

      {/* Panel: columna con alto acotado; el hijo gestiona sus zonas de scroll */}
      <div
        className={`magazine-page ${maxWidth} w-full max-w-[100vw] rounded-none sm:rounded-sm p-4 sm:p-6 md:p-8
          animate-fade-in overflow-y-auto overscroll-contain overflow-x-hidden
          h-[100dvh] sm:h-auto sm:my-6 sm:max-h-[calc(100dvh-2rem)]`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
