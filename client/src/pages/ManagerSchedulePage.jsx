import { Pencil, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getApiError } from '../api/httpClient'
import { cancelShift, createShift, getShifts, updateShift } from '../api/schedulingApi'
import { getEmployees } from '../api/usersApi'
import AppShell from '../components/layout/AppShell'
import WeeklySchedule from '../components/scheduling/WeeklySchedule'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import PageLoader from '../components/ui/PageLoader'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'
import { managerNavigation } from '../navigation'
import { addDays, formatShiftDateTime, weekStart } from '../utils/scheduleDates'

const emptyForm = { date: '', department: '', employeeId: '', endAt: '', notes: '', requiredSkills: '', shiftType: 'Morning', startAt: '', workLocation: '' }

function dateInput(value) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(value))
}

function toLocalInput(value) {
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function ShiftForm({ employees, initial, isLoading, onCancel, onSubmit, title }) {
  const [form, setForm] = useState(initial)
  const isCustom = form.shiftType === 'Custom'
  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const submit = (event) => {
    event.preventDefault()
    const payload = { ...form, requiredSkills: form.requiredSkills.split(',').map((value) => value.trim()).filter(Boolean) }
    if (isCustom) {
      payload.startAt = new Date(payload.startAt).toISOString()
      payload.endAt = new Date(payload.endAt).toISOString()
      delete payload.date
    } else {
      delete payload.startAt
      delete payload.endAt
    }
    onSubmit(payload)
  }
  return <form className="space-y-4" onSubmit={submit}><div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold text-slate-900">{title}</h3><button aria-label="Close form" className="rounded-md p-1 text-slate-500 hover:bg-slate-100" onClick={onCancel} type="button"><X className="h-5 w-5" /></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Employee<select className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3" onChange={(event) => { const employee = employees.find((item) => item._id === event.target.value); setForm((current) => ({ ...current, department: employee?.department || current.department, employeeId: event.target.value })) }} required value={form.employeeId}><option value="">Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.fullName} ({employee.employeeId})</option>)}</select></label><label className="text-sm font-medium text-slate-700">Shift type<select className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3" onChange={(event) => set('shiftType', event.target.value)} value={form.shiftType}>{['Morning', 'Afternoon', 'Night', 'Custom'].map((type) => <option key={type} value={type}>{type}</option>)}</select></label>{isCustom ? <><TextField label="Start" onChange={(event) => set('startAt', event.target.value)} required type="datetime-local" value={form.startAt} /><TextField label="End" onChange={(event) => set('endAt', event.target.value)} required type="datetime-local" value={form.endAt} /></> : <TextField label="Date" onChange={(event) => set('date', event.target.value)} required type="date" value={form.date} />}<TextField label="Work location" onChange={(event) => set('workLocation', event.target.value)} required value={form.workLocation} /><TextField label="Required skills (comma separated)" onChange={(event) => set('requiredSkills', event.target.value)} value={form.requiredSkills} /><TextField label="Notes (optional)" onChange={(event) => set('notes', event.target.value)} value={form.notes} /></div><Button isLoading={isLoading} type="submit">Save shift</Button></form>
}

function ManagerSchedulePage() {
  const [week, setWeek] = useState(() => weekStart())
  const [shifts, setShifts] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [formMode, setFormMode] = useState(null)
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const { notify } = useNotifications()
  const range = useMemo(() => ({ start: week.toISOString(), end: addDays(week, 7).toISOString() }), [week])
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [shiftData, employeeData] = await Promise.all([getShifts(range), getEmployees({ limit: 100, status: 'Active' })])
      setShifts(shiftData.shifts)
      setEmployees(employeeData.users)
    } catch (error) { notify(getApiError(error).message, 'error') } finally { setLoading(false) }
  }, [notify, range])
  useEffect(() => { load() }, [load])
  useEffect(() => { window.sessionStorage.setItem('shiftsync:selected-week', week.toISOString()) }, [week])
  const create = async (payload) => {
    setSaving(true)
    try {
      const data = await createShift(payload)
      const employee = employees.find((item) => item._id === payload.employeeId)
      setWeek(weekStart(new Date(data.shift.startAt)))
      notify(`${employee?.fullName || 'Employee'} assigned to ${data.shift.shiftType} on ${formatShiftDateTime(data.shift.startAt)}.`, 'success')
      setFormMode(null)
    } catch (error) { notify(getApiError(error).message, 'error') } finally { setSaving(false) }
  }
  const edit = async (payload) => {
    setSaving(true)
    try {
      const data = await updateShift(selected._id, payload)
      notify(`${data.shift.employee?.fullName || 'Shift'} updated successfully.`, 'success')
      setSelected(null); setFormMode(null); await load()
    } catch (error) { notify(getApiError(error).message, 'error') } finally { setSaving(false) }
  }
  const cancel = async () => {
    try { await cancelShift(cancelTarget._id); notify(`${cancelTarget.employee?.fullName || 'Employee'}’s ${cancelTarget.shiftType} shift was cancelled.`, 'success'); setCancelTarget(null); setSelected(null); await load() } catch (error) { notify(getApiError(error).message, 'error') }
  }
  const selectedForm = selected && { date: dateInput(selected.startAt), department: selected.department, employeeId: selected.employee?._id || selected.employee, endAt: toLocalInput(selected.endAt), notes: selected.notes || '', requiredSkills: selected.requiredSkills?.join(', ') || '', shiftType: selected.shiftType, startAt: toLocalInput(selected.startAt), workLocation: selected.workLocation }
  const isFuture = selected && new Date(selected.startAt) > new Date() && selected.status === 'Scheduled'
  return <AppShell navigation={managerNavigation} title="Team schedule"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">Team schedule</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Assign and review team shifts</h2><p className="mt-2 text-sm text-slate-600">Assignments are checked against skills, availability, workload, overlaps and rest policy.</p></div><Button onClick={() => setFormMode('create')}><Plus className="h-4 w-4" />Create shift</Button></div>{loading ? <PageLoader label="Loading team schedule" /> : <WeeklySchedule onNext={() => setWeek((value) => addDays(value, 7))} onPrevious={() => setWeek((value) => addDays(value, -7))} onSelectShift={setSelected} onToday={() => setWeek(weekStart())} shifts={shifts} showEmployee week={week} />}{selected && <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">Shift details</p><h3 className="mt-1 text-lg font-semibold text-slate-900">{selected.employee?.fullName} <span className="text-sm font-normal text-slate-500">({selected.employee?.employeeId})</span></h3><p className="mt-1 text-sm text-slate-600">{selected.employee?.department} · {selected.employee?.designation}</p></div><button aria-label="Close shift details" className="rounded-md p-1 text-slate-500 hover:bg-slate-100" onClick={() => setSelected(null)} type="button"><X className="h-5 w-5" /></button></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3"><div><dt className="text-slate-500">Shift</dt><dd className="font-medium">{selected.shiftType} · {selected.status}</dd></div><div><dt className="text-slate-500">Time</dt><dd className="font-medium">{formatShiftDateTime(selected.startAt)} – {formatShiftDateTime(selected.endAt)}</dd></div><div><dt className="text-slate-500">Location</dt><dd className="font-medium">{selected.workLocation}</dd></div><div><dt className="text-slate-500">Required skills</dt><dd className="font-medium">{selected.requiredSkills?.join(', ') || 'None'}</dd></div><div><dt className="text-slate-500">Notes</dt><dd className="font-medium">{selected.notes || 'No notes'}</dd></div></dl>{isFuture && <div className="mt-5 flex gap-2"><Button onClick={() => setFormMode('edit')} variant="secondary"><Pencil className="h-4 w-4" />Edit</Button><Button onClick={() => setCancelTarget(selected)} variant="danger">Cancel shift</Button></div>}</section>}{formMode && <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 p-4"><div className="mx-auto mt-8 max-w-xl rounded-xl bg-white p-6 shadow-xl"><ShiftForm employees={employees} initial={formMode === 'edit' ? selectedForm : emptyForm} isLoading={saving} onCancel={() => setFormMode(null)} onSubmit={formMode === 'edit' ? edit : create} title={formMode === 'edit' ? 'Edit future shift' : 'Create shift'} /></div></div>}<ConfirmDialog confirmLabel="Cancel shift" description="The assigned employee will be notified. This cannot be undone." onCancel={() => setCancelTarget(null)} onConfirm={cancel} open={Boolean(cancelTarget)} title="Cancel this future shift?" /></AppShell>
}

export default ManagerSchedulePage
