import { Bell, CheckCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { useNotifications } from '../feedback/NotificationContext'
import { employeeNavigation } from '../navigation'

function relativeTime(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

function NotificationsPage({ navigation = employeeNavigation }) {
  const [data, setData] = useState({ notifications: [], unreadCount: 0 }); const [loading, setLoading] = useState(true); const [filter, setFilter] = useState('All'); const { notify } = useNotifications(); const { user } = useAuth(); const navigate = useNavigate()
  const load = useCallback(async () => { setLoading(true); try { setData(await getNotifications(filter === 'Unread' ? { unread: true } : {})) } catch (error) { notify(getApiError(error).message, 'error') } finally { setLoading(false) } }, [filter, notify])
  useEffect(() => { load() }, [load])
  const markAll = async () => { try { await markAllNotificationsRead(); window.dispatchEvent(new Event('shiftsync:notifications-changed')); await load() } catch (error) { notify(getApiError(error).message, 'error') } }
  const open = async (item) => { try { if (!item.readAt) await markNotificationRead(item._id); window.dispatchEvent(new Event('shiftsync:notifications-changed')); const base = user?.role === 'Manager' ? '/manager' : '/employee'; if (item.references?.replacementRequest) navigate(`${base}${user?.role === 'Manager' ? '/approvals' : '/my-requests'}`); else if (item.references?.shift) navigate(`${base}${user?.role === 'Manager' ? '/schedule' : '/schedule'}`); else await load() } catch (error) { notify(getApiError(error).message, 'error') } }
  const heading = user?.role === 'Manager' ? 'Team notifications' : 'My notifications'
  return <AppShell navigation={navigation} title="Notifications"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">Notifications</p><h2 className="mt-1 text-2xl font-bold text-slate-950">{heading}</h2><p className="mt-2 text-sm text-slate-600">{data.unreadCount} unread notification{data.unreadCount === 1 ? '' : 's'}.</p></div><Button disabled={!data.unreadCount} onClick={markAll} variant="secondary"><CheckCheck className="h-4 w-4" />Mark all read</Button></div><div className="mt-5 flex gap-2"><button className={`rounded-full px-3 py-1.5 text-sm font-semibold ${filter === 'All' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-slate-200'}`} onClick={() => setFilter('All')} type="button">All</button><button className={`rounded-full px-3 py-1.5 text-sm font-semibold ${filter === 'Unread' ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-slate-200'}`} onClick={() => setFilter('Unread')} type="button">Unread</button></div>{loading ? <PageLoader label="Loading notifications" /> : data.notifications.length ? <div className="mt-6 space-y-3">{data.notifications.map((item) => <button className={`block w-full rounded-xl border p-4 text-left shadow-sm ${item.readAt ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50'}`} key={item._id} onClick={() => open(item)} type="button"><div className="flex gap-3"><Bell className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" /><div><p className="font-semibold text-slate-900">{item.title}</p><p className="mt-1 text-sm text-slate-600">{item.message}</p><p className="mt-2 text-xs text-slate-500">{relativeTime(item.createdAt)} · {new Date(item.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p></div></div></button>)}</div> : <div className="mt-6"><EmptyState description={filter === 'Unread' ? 'You have no unread notifications.' : 'New successful scheduling and replacement actions will appear here.'} title="No notifications yet" /></div>}</AppShell>
}

export default NotificationsPage
