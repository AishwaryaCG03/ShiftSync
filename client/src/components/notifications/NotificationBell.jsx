import { Bell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getNotifications } from '../../api/schedulingApi'
import { useAuth } from '../../auth/AuthContext'

function NotificationBell() {
  const { isAuthenticated, user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const destination = user?.role === 'Manager' ? '/manager/notifications' : '/employee/notifications'
  useEffect(() => {
    if (!isAuthenticated) { setUnreadCount(0); return undefined }
    let active = true
    const refresh = async () => {
      try { const data = await getNotifications(); if (active) setUnreadCount(data.unreadCount) } catch (_error) { if (active) setUnreadCount(0) }
    }
    refresh()
    const interval = window.setInterval(refresh, 30000)
    window.addEventListener('shiftsync:notifications-changed', refresh)
    return () => { active = false; window.clearInterval(interval); window.removeEventListener('shiftsync:notifications-changed', refresh) }
  }, [isAuthenticated])
  return <Link aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" to={destination}><Bell aria-hidden="true" className="h-5 w-5" />{unreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}</Link>
}

export default NotificationBell
