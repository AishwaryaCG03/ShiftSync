import { useEffect, useState } from 'react'
import { getActivity } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { useNotifications } from '../feedback/NotificationContext'
import { managerNavigation } from '../navigation'

function ActivityHistoryPage() {
  const [activities, setActivities] = useState(null); const { notify } = useNotifications()
  useEffect(() => { getActivity().then((data) => setActivities(data.activities)).catch((error) => notify(getApiError(error).message, 'error')) }, [notify])
  return <AppShell navigation={managerNavigation} title="Activity history"><p className="text-sm font-semibold text-blue-700">Audit trail</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Recent scheduling activity</h2>{!activities ? <PageLoader label="Loading activity history" /> : activities.length ? <div className="mt-6 space-y-3">{activities.map((item) => <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={item._id}><p className="font-semibold text-slate-900">{item.action}</p><p className="mt-1 text-sm text-slate-600">{item.actor?.fullName || 'System user'} · {new Date(item.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p></article>)}</div> : <div className="mt-6"><EmptyState description="Shift and replacement actions will be recorded here." title="No activity yet" /></div>}</AppShell>
}

export default ActivityHistoryPage
