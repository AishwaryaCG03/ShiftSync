import { Check, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getIncomingReplacementRequests, respondToReplacementRequest } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { useNotifications } from '../feedback/NotificationContext'
import { employeeNavigation } from '../navigation'
import { formatShiftDateTime } from '../utils/scheduleDates'

function IncomingRequestsPage() {
  const [requests, setRequests] = useState([]); const [loading, setLoading] = useState(true); const [acting, setActing] = useState(''); const { notify } = useNotifications()
  const load = () => { setLoading(true); getIncomingReplacementRequests().then((data) => setRequests(data.requests)).catch((error) => notify(getApiError(error).message, 'error')).finally(() => setLoading(false)) }
  useEffect(load, [])
  const respond = async (id, response) => { setActing(`${id}-${response}`); try { await respondToReplacementRequest(id, response); notify(response === 'Accepted' ? 'Acceptance submitted for Manager approval.' : 'Replacement offer declined.', 'success'); load() } catch (error) { notify(getApiError(error).message, 'error') } finally { setActing('') } }
  return <AppShell navigation={employeeNavigation} title="Incoming requests"><div><p className="text-sm font-semibold text-blue-700">Replacement offers</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Incoming replacement requests</h2><p className="mt-2 text-sm text-slate-600">Accept only if you can cover the entire shift. A Manager confirms every final assignment.</p>{loading ? <PageLoader label="Loading requests" /> : requests.length ? <div className="mt-6 space-y-4">{requests.map((request) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={request._id}><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="font-semibold text-slate-900">{request.priority} request</p><p className="mt-1 text-sm text-slate-600">{request.originalShift?.shiftType} · {formatShiftDateTime(request.originalShift?.startAt)} · {request.originalShift?.workLocation}</p><p className="mt-2 text-xs text-slate-500">Required skills: {request.originalShift?.requiredSkills?.join(', ') || 'None'}</p></div><div className="flex gap-2"><Button isLoading={acting === `${request._id}-Accepted`} onClick={() => respond(request._id, 'Accepted')}><Check className="h-4 w-4" />Accept</Button><Button isLoading={acting === `${request._id}-Rejected`} onClick={() => respond(request._id, 'Rejected')} variant="secondary"><X className="h-4 w-4" />Decline</Button></div></div></article>)}</div> : <div className="mt-6"><EmptyState description="New offers will appear here when you are an eligible candidate." title="No incoming requests" /></div>}</div></AppShell>
}

export default IncomingRequestsPage
