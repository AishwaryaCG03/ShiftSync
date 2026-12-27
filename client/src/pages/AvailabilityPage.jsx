import { CalendarOff, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createAvailability, deleteAvailability, getAvailability } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'
import { employeeNavigation } from '../navigation'
import { formatShiftDateTime } from '../utils/scheduleDates'

function AvailabilityPage() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({ date: '', endAt: '', isAllDay: true, note: '', startAt: '' })
  const { notify } = useNotifications()

  const load = async () => {
    setLoading(true)
    try { setRecords((await getAvailability()).availability) } catch (error) { notify(getApiError(error).message, 'error') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const submit = async (event, acknowledgeShiftConflicts = false) => {
    event?.preventDefault()
    setSaving(true)
    const payload = form.isAllDay ? { date: form.date, isAllDay: true, note: form.note, acknowledgeShiftConflicts } : { startAt: new Date(form.startAt).toISOString(), endAt: new Date(form.endAt).toISOString(), isAllDay: false, note: form.note, acknowledgeShiftConflicts }
    try {
      await createAvailability(payload)
      notify('Availability saved. Existing shifts were not changed.', 'success')
      setForm({ date: '', endAt: '', isAllDay: true, note: '', startAt: '' })
      load()
    } catch (error) {
      const details = getApiError(error)
      if (details.code === 'ASSIGNED_SHIFT_CONFLICT' && window.confirm('This conflicts with an assigned shift. Save it without cancelling that shift?')) return submit(null, true)
      notify(details.message, 'error')
    } finally { setSaving(false) }
  }

  const remove = async () => {
    try { await deleteAvailability(pendingDelete._id); notify('Availability record removed.', 'success'); setPendingDelete(null); load() } catch (error) { notify(getApiError(error).message, 'error') }
  }

  return <AppShell navigation={employeeNavigation} title="My availability">
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section><p className="text-sm font-semibold text-blue-700">Availability policy</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Tell your Manager when you are unavailable</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">You are considered available by default while active. Adding a record will prevent new conflicting assignments; it never cancels an existing shift.</p>
        {loading ? <PageLoader label="Loading availability" /> : records.length ? <div className="mt-6 space-y-3">{records.map((record) => <article className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={record._id}><div><p className="font-semibold text-slate-900">{record.isAllDay ? 'All day unavailable' : 'Unavailable period'}</p><p className="mt-1 text-sm text-slate-600">{formatShiftDateTime(record.startAt)} – {formatShiftDateTime(record.endAt)}</p>{record.note && <p className="mt-2 text-sm text-slate-500">{record.note}</p>}</div><button aria-label="Remove availability record" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" onClick={() => setPendingDelete(record)} type="button"><Trash2 className="h-4 w-4" /></button></article>)}</div> : <div className="mt-6"><EmptyState description="Add a date or time range when you cannot work. Assigned shifts stay in place." icon={CalendarOff} title="No unavailability recorded" /></div>}</section>
      <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-semibold text-slate-900">Add unavailable time</h3><form className="mt-4 space-y-4" onSubmit={submit}><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input checked={form.isAllDay} onChange={(event) => setForm({ ...form, isAllDay: event.target.checked })} type="checkbox" />All day</label>{form.isAllDay ? <TextField label="Date" onChange={(event) => setForm({ ...form, date: event.target.value })} required type="date" value={form.date} /> : <><TextField label="Start" onChange={(event) => setForm({ ...form, startAt: event.target.value })} required type="datetime-local" value={form.startAt} /><TextField label="End" onChange={(event) => setForm({ ...form, endAt: event.target.value })} required type="datetime-local" value={form.endAt} /></>}<TextField label="Note (optional)" onChange={(event) => setForm({ ...form, note: event.target.value })} value={form.note} /><Button className="w-full" isLoading={saving} type="submit">Save availability</Button></form></aside>
    </div>
    <ConfirmDialog confirmLabel="Remove record" description="This will make the period available again for future scheduling." onCancel={() => setPendingDelete(null)} onConfirm={remove} open={Boolean(pendingDelete)} title="Remove availability?" />
  </AppShell>
}

export default AvailabilityPage
