import { Ban } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cancelReplacementRequest, getMyReplacementRequests } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import StatusBadge from '../components/scheduling/StatusBadge'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { useNotifications } from '../feedback/NotificationContext'
import { employeeNavigation } from '../navigation'
import { formatShiftDateTime } from '../utils/scheduleDates'

function MyReplacementRequestsPage() {
  const [requests, setRequests] = useState([]); const [loading, setLoading] = useState(true); const [selected, setSelected] = useState(null); const [cancelling, setCancelling] = useState(false); const { notify } = useNotifications()
  const load = () => { setLoading(true); getMyReplacementRequests().then((data) => setRequests(data.requests)).catch((error) => notify(getApiError(error).message, 'error')).finally(() => setLoading(false)) }
  useEffect(load, [])
  const cancel = async () => { setCancelling(true); try { await cancelReplacementRequest(selected._id); notify('Replacement request cancelled.', 'success'); setSelected(null); load() } catch (error) { notify(getApiError(error).message, 'error') } finally { setCancelling(false) } }
  return <AppShell navigation={employeeNavigation} title="My requests"><p className="text-sm font-semibold text-blue-700">Your replacement requests</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Track requests and approvals</h2>{loading ? <PageLoader label="Loading your requests" /> : requests.length ? <div className="mt-6 space-y-3">{requests.map((request) => <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={request._id}><div><div className="flex items-center gap-2"><p className="font-semibold text-slate-900">{request.originalShift?.shiftType || 'Shift replacement'}</p><StatusBadge status={request.status} /></div><p className="mt-1 text-sm text-slate-600">{formatShiftDateTime(request.originalShift?.startAt)} · {request.priority}</p><p className="mt-2 text-sm text-slate-500">{request.reason}</p></div>{['Pending', 'Awaiting Approval'].includes(request.status) && <Button onClick={() => setSelected(request)} variant="secondary"><Ban className="h-4 w-4" />Cancel request</Button>}</article>)}</div> : <div className="mt-6"><EmptyState description="Requests you submit from My Schedule will appear here." title="No replacement requests" /></div>}<ConfirmDialog confirmLabel="Cancel request" description="This removes the open replacement offer. Your original shift stays assigned to you." isLoading={cancelling} onCancel={() => setSelected(null)} onConfirm={cancel} open={Boolean(selected)} title="Cancel replacement request?" /></AppShell>
}

export default MyReplacementRequestsPage
