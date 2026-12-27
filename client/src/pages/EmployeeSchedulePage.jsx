import { CalendarDays, List } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import WeeklySchedule from '../components/scheduling/WeeklySchedule'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { getShifts } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import { useNotifications } from '../feedback/NotificationContext'
import { addDays, formatShiftDateTime, weekStart } from '../utils/scheduleDates'
import { employeeNavigation } from '../navigation'

function EmployeeSchedulePage() {
  const [week, setWeek] = useState(() => weekStart())
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('calendar')
  const { notify } = useNotifications()
  const range = useMemo(() => ({ start: week.toISOString(), end: addDays(week, 7).toISOString() }), [week])

  useEffect(() => {
    let active = true
    setLoading(true)
    getShifts(range).then((data) => active && setShifts(data.shifts)).catch((error) => active && notify(getApiError(error).message, 'error')).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [range, notify])

  return (
    <AppShell navigation={employeeNavigation} title="My schedule">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-blue-700">My shifts</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Plan your working week</h2><p className="mt-2 text-sm text-slate-600">Active employees are available by default unless their schedule or availability says otherwise.</p></div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1"><button className={`rounded-md px-3 py-2 text-sm ${view === 'calendar' ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-600'}`} onClick={() => setView('calendar')} type="button"><CalendarDays className="mr-1 inline h-4 w-4" />Calendar</button><button className={`rounded-md px-3 py-2 text-sm ${view === 'list' ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-600'}`} onClick={() => setView('list')} type="button"><List className="mr-1 inline h-4 w-4" />List</button></div>
      </div>
      {loading ? <PageLoader label="Loading your schedule" /> : view === 'calendar' ? <WeeklySchedule onNext={() => setWeek((current) => addDays(current, 7))} onPrevious={() => setWeek((current) => addDays(current, -7))} onToday={() => setWeek(weekStart())} shifts={shifts} week={week} /> : shifts.length ? <div className="overflow-hidden rounded-xl border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3">Shift</th><th className="px-4 py-3">Start</th><th className="px-4 py-3">End</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{shifts.map((shift) => <tr className="border-t border-slate-100" key={shift._id}><td className="px-4 py-3 font-medium">{shift.shiftType}</td><td className="px-4 py-3">{formatShiftDateTime(shift.startAt)}</td><td className="px-4 py-3">{formatShiftDateTime(shift.endAt)}</td><td className="px-4 py-3">{shift.workLocation}</td><td className="px-4 py-3">{shift.status}</td></tr>)}</tbody></table></div> : <EmptyState description="Try another week to review past or upcoming shifts." title="No shifts in this period" />}
    </AppShell>
  )
}

export default EmployeeSchedulePage
