import { createContext, use, useCallback, useEffect, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  // React 19 allows rendering <ToastContext value={...}> directly (no .Provider needed)
  return (
    <ToastContext value={{ showToast }}>
      {children}
      {toast && (
        <div
          key={toast.id}
          className={`toast ${toast.type === 'error' ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </ToastContext>
  )
}

// React 19 `use()` hook reads context (and can also unwrap promises in render!)
export function useToast() {
  const ctx = use(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>')
  }
  return ctx
}
