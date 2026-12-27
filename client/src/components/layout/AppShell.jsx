import { LogOut, Menu, PanelLeftClose, UserRound } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { getApiError } from '../../api/httpClient'
import { useNotifications } from '../../feedback/NotificationContext'
import NotificationBell from '../notifications/NotificationBell'

function initials(fullName = '') {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function AppShell({ children, navigation, title }) {
  const { logout, user } = useAuth()
  const { notify } = useNotifications()
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)

    try {
      await logout()
      notify('You have been signed out on every device.', 'success')
      navigate('/login', { replace: true })
    } catch (error) {
      const details = getApiError(error, 'Unable to sign out. Please try again.')

      if (details.code === 'CSRF_INVALID') {
        notify('Your security token was renewed. Please choose Sign out again.', 'info')
      } else {
        notify(details.message, 'error')
      }
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800 bg-slate-950 px-4 py-5 text-slate-200 transition-transform lg:translate-x-0 ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-2">
          <NavLink className="flex items-center gap-3 font-bold tracking-tight text-white" to={navigation[0]?.to || '/'}>
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-500 text-sm">SS</span>
            ShiftSync
          </NavLink>
          <button
            aria-label="Close navigation"
            className="rounded-md p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
            onClick={() => setIsMenuOpen(false)}
            type="button"
          >
            <PanelLeftClose aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="mt-10 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-blue-500 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`
                }
                key={item.to}
                end={item.end !== false}
                onClick={() => setIsMenuOpen(false)}
                to={item.to}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto border-t border-slate-800 px-2 pt-5">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-800 text-xs font-bold text-slate-200">
              {initials(user?.fullName) || <UserRound aria-hidden="true" className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
              <p className="truncate text-xs text-slate-400">{user?.role}</p>
            </div>
          </div>
          <button
            className="mt-4 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-60"
            disabled={isLoggingOut}
            onClick={handleLogout}
            type="button"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            {isLoggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </aside>

      {isMenuOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setIsMenuOpen(false)}
          type="button"
        />
      )}

      <div className="min-h-screen lg:pl-72">
        <header className="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setIsMenuOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-700">ShiftSync</p>
              <h1 className="text-base font-semibold text-slate-900">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3"><NotificationBell /><div className="hidden text-right sm:block"><p className="text-sm font-medium text-slate-800">{user?.fullName}</p><p className="text-xs text-slate-500">{user?.email}</p></div></div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  )
}

export default AppShell
