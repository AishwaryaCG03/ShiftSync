import { CalendarDays, Clock3, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getEmployeeDashboard } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import { employeeNavigation } from '../navigation'
import { useNotifications } from '../feedback/NotificationContext'
import { formatShiftDateTime } from '../utils/scheduleDates'

function EmployeeDashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const { notify } = useNotifications()
  useEffect(() => { getEmployeeDashboard().then(setDashboard).catch((error) => notify(getApiError(error).message, 'error')) }, [notify])

  return (
    <AppShell navigation={employeeNavigation} title="My workspace">
      <section>
        <p className="text-sm font-semibold text-blue-700">Employee access</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Welcome, {user.fullName}.</h2>
        <p className="mt-4 text-base leading-7 text-slate-600">
          Review your upcoming work, available capacity, and replacement activity in one place.
        </p>
      </section>
      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Next shift', dashboard?.nextShift ? formatShiftDateTime(dashboard.nextShift.startAt) : 'No upcoming shift'], ['Hours this week', dashboard ? `${dashboard.scheduledHoursThisWeek} hours` : '—'], ['Remaining capacity', dashboard ? `${dashboard.remainingWeeklyCapacity} hours` : '—'], ['Incoming requests', dashboard ? dashboard.incomingReplacementRequests : '—']].map(([label, value]) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={label}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 font-semibold text-slate-900">{value}</p></article>)}</section>
      <section className="mt-6 grid gap-4 lg:grid-cols-2"><article className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Quick actions</h3><div className="mt-4 flex flex-wrap gap-3"><Link className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white" to="/employee/schedule"><CalendarDays className="h-4 w-4" />View schedule</Link><Link className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800" to="/employee/request-replacement"><Send className="h-4 w-4" />Request replacement</Link><Link className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800" to="/employee/availability"><Clock3 className="h-4 w-4" />Update availability</Link></div></article><article className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">This week</h3>{dashboard?.weeklySchedule?.length ? <ul className="mt-3 space-y-2 text-sm text-slate-600">{dashboard.weeklySchedule.slice(0, 3).map((shift) => <li key={shift._id}>{shift.shiftType} · {formatShiftDateTime(shift.startAt)}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No scheduled shifts this week.</p>}</article></section>
    </AppShell>
  )
}

export default EmployeeDashboard
