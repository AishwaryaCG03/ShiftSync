import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'

const NotificationContext = createContext(null)

const styles = {
  error: {
    icon: CircleAlert,
    panel: 'border-rose-200 bg-rose-50 text-rose-900',
  },
  info: {
    icon: Info,
    panel: 'border-blue-200 bg-blue-50 text-blue-900',
  },
  success: {
    icon: CheckCircle2,
    panel: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
}

function Notifications() {
  const { dismiss, notifications } = useNotifications()

  return (
    <div aria-live="polite" className="fixed right-4 top-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3">
      {notifications.map((notification) => {
        const presentation = styles[notification.type] || styles.info
        const Icon = presentation.icon

        return (
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${presentation.panel}`}
            key={notification.id}
            role="status"
          >
            <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1 text-sm font-medium leading-6">{notification.message}</p>
            <button
              aria-label="Dismiss notification"
              className="rounded p-1 hover:bg-black/5"
              onClick={() => dismiss(notification.id)}
              type="button"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([])

  const dismiss = useCallback((id) => {
    setNotifications((current) => current.filter((notification) => notification.id !== id))
  }, [])

  const notify = useCallback(
    (message, type = 'info') => {
      const id = crypto.randomUUID()
      setNotifications((current) => [...current, { id, message, type }])
      window.setTimeout(() => dismiss(id), 6000)
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({ dismiss, notifications, notify }),
    [dismiss, notifications, notify],
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Notifications />
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('useNotifications must be used inside a NotificationProvider.')
  }

  return context
}
