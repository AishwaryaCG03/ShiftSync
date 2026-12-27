import { CalendarDays, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getManagerDashboard } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import { managerNavigation } from '../navigation'
import { useNotifications } from '../feedback/NotificationContext'

function ManagerDashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const { notify } = useNotifications()
  useEffect(() => { getManagerDashboard().then(setDashboard).catch((error) => notify(getApiError(error).message, 'error')) }, [notify])

  return (
    <AppShell navigation={managerNavigation} title="Manager workspace">
      <section>
        <p className="text-sm font-semibold text-blue-700">Manager access</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Welcome, {user.fullName}.</h2>
        <p className="mt-4 text-base leading-7 text-slate-600">
          Monitor real workforce capacity, upcoming work, and replacement approvals.
        </p>
      </section>
      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[['Active employees', dashboard?.summary.activeEmployees], ['Scheduled today', dashboard?.summary.scheduledToday], ['Shifts this week', dashboard?.summary.totalShiftsThisWeek], ['Pending approvals', dashboard?.summary.pendingApprovals], ['Near capacity', dashboard?.summary.employeesApproachingLimits]].map(([label, value]) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={label}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold text-slate-900">{value ?? '—'}</p></article>)}</section>
      <section className="mt-6 grid gap-4 lg:grid-cols-2"><article className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Quick actions</h3><div className="mt-4 flex flex-wrap gap-3"><Link className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white" to="/manager/employees"><UserPlus className="h-4 w-4" />Add employee</Link><Link className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold" to="/manager/schedule"><CalendarDays className="h-4 w-4" />Team schedule</Link></div></article><article className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Today’s schedule</h3>{dashboard?.todaySchedule?.length ? <ul className="mt-3 space-y-2 text-sm text-slate-600">{dashboard.todaySchedule.slice(0, 4).map((shift) => <li key={shift._id}>{shift.employee?.fullName} · {shift.shiftType}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No shifts scheduled today.</p>}</article></section>
    </AppShell>
  )
}

export default ManagerDashboard
