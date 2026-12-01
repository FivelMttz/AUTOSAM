import { createContext, useCallback, useContext, useState } from 'react'
import Toast from '../components/common/Toast'

const ToastCtx = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const show = useCallback((message, type = 'success') => {
    setToast({ message, type })
  }, [])
  const close = useCallback(() => setToast({ message: '', type: toast.type }), [toast.type])

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <Toast message={toast.message} type={toast.type} onClose={close} />
    </ToastCtx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastCtx)
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return ctx
}
