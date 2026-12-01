import { useEffect } from 'react'

export default function Toast({ message, type = 'success', onClose, duration = 3500 }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onClose, duration)
    return () => clearTimeout(t)
  }, [message, onClose, duration])

  if (!message) return null
  const colors = {
    success: 'bg-emerald-700 border-emerald-900',
    error: 'bg-crimson border-crimson-dark',
    info: 'bg-neutral-900 border-black',
  }
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-triangle-exclamation',
    info: 'fa-circle-info',
  }
  return (
    <div className="fixed bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-[60] animate-fade-in">
      <div
        className={`${colors[type]} text-white font-mono text-xs font-bold px-4 py-3 rounded shadow-2xl border-l-4 flex items-center gap-2 max-w-md`}
      >
        <i className={`fa-solid ${icons[type]}`} />
        <span>{message}</span>
        <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
          <i className="fa-solid fa-xmark" />
        </button>
      </div>
    </div>
  )
}
