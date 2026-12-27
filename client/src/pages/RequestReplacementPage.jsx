import { Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createReplacementRequest, getShifts } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'
import { employeeNavigation } from '../navigation'
import { formatShiftDateTime } from '../utils/scheduleDates'

function RequestReplacementPage() {
  const [shifts, setShifts] = useState([])
  const [shiftId, setShiftId] = useState('')
  const [reason, setReason] = useState('')
  const [priority, setPriority] = useState('Normal')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { notify } = useNotifications()
  useEffect(() => { getShifts({ start: new Date().toISOString() }).then((data) => { const upcoming = data.shifts.filter((shift) => shift.status === 'Scheduled'); setShifts(upcoming); setShiftId(upcoming[0]?._id || '') }).catch((error) => notify(getApiError(error).message, 'error')).finally(() => setLoading(false)) }, [notify])
  const submit = async (event) => { event.preventDefault(); setSaving(true); try { const data = await createReplacementRequest({ shiftId, reason, priority }); notify(data.candidateSummary.eligibleCount ? 'Replacement request sent.' : 'Request saved with no eligible candidates; your Manager has been notified.', data.candidateSummary.eligibleCount ? 'success' : 'info'); setReason('') } catch (error) { notify(getApiError(error).message, 'error') } finally { setSaving(false) } }
  return <AppShell navigation={employeeNavigation} title="Request replacement"><div className="max-w-2xl"><p className="text-sm font-semibold text-blue-700">Shift replacement</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Request cover for an upcoming shift</h2><p className="mt-2 text-sm leading-6 text-slate-600">The system checks availability, skills, workload and rest time before offering your request. Your shift remains assigned to you until a Manager approves a replacement.</p>{loading ? <PageLoader label="Loading eligible shifts" /> : shifts.length ? <form className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm" onSubmit={submit}><label className="block text-sm font-medium text-slate-700">Shift<select className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3" onChange={(event) => setShiftId(event.target.value)} required value={shiftId}>{shifts.map((shift) => <option key={shift._id} value={shift._id}>{shift.shiftType} — {formatShiftDateTime(shift.startAt)} — {shift.workLocation}</option>)}</select></label><TextField className="mt-4" label="Reason" minLength="5" onChange={(event) => setReason(event.target.value)} required value={reason} /><fieldset className="mt-4"><legend className="text-sm font-medium text-slate-700">Priority</legend><label className="mr-5 mt-2 inline-flex gap-2 text-sm"><input checked={priority === 'Normal'} onChange={() => setPriority('Normal')} type="radio" />Normal</label><label className="inline-flex gap-2 text-sm"><input checked={priority === 'Emergency'} onChange={() => setPriority('Emergency')} type="radio" />Emergency</label></fieldset><Button className="mt-6" isLoading={saving} type="submit"><Send className="h-4 w-4" />Submit request</Button></form> : <div className="mt-6"><EmptyState description="Only upcoming scheduled shifts can be submitted for replacement." title="No eligible shifts" /></div>}</div></AppShell>
}

export default RequestReplacementPage
