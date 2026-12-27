import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getManagerDashboard } from '../api/schedulingApi'
import { getApiError } from '../api/httpClient'
import AppShell from '../components/layout/AppShell'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import { useNotifications } from '../feedback/NotificationContext'
import { managerNavigation } from '../navigation'
import { addDays, formatWeekRange, weekStart } from '../utils/scheduleDates'

function initialWeek() {
  const stored = window.sessionStorage.getItem('shiftsync:selected-week')
  return stored && !Number.isNaN(new Date(stored).getTime()) ? weekStart(new Date(stored)) : weekStart()
}

function statusStyle(status) {
  return {
    'Low workload': 'bg-emerald-100 text-emerald-800',
    'Moderate workload': 'bg-amber-100 text-amber-800',
    'High workload': 'bg-orange-100 text-orange-800',
    'Full capacity': 'bg-rose-100 text-rose-800',
    'Over capacity': 'bg-rose-200 text-rose-900',
  }[status] || 'bg-slate-100 text-slate-700'
}

function WorkloadTooltip({ active, payload }) {
  if (!active || !payload?.[0]) return null
  const item = payload[0].payload
  return <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow"><p className="font-semibold">{item.name} ({item.employeeId})</p><p>{item.scheduledHours} / {item.maximumWeeklyHours} hours</p><p>{item.remainingHours} hours remaining · {item.workloadPercentage}%</p><p>{item.workloadStatus}</p></div>
}

function WorkloadAnalyticsPage() {
  const [week, setWeek] = useState(initialWeek); const [dashboard, setDashboard] = useState(null); const [loading, setLoading] = useState(true); const { notify } = useNotifications()
  const load = useCallback(async () => { setLoading(true); try { setDashboard(await getManagerDashboard({ week: week.toISOString() })) } catch (error) { notify(getApiError(error).message, 'error') } finally { setLoading(false) } }, [notify, week])
  useEffect(() => { load() }, [load])
  useEffect(() => { window.sessionStorage.setItem('shiftsync:selected-week', week.toISOString()) }, [week])
  const chartDomain = useMemo(() => [0, (maximum) => Math.max(100, Math.ceil(maximum / 10) * 10)], [])
  const summary = dashboard?.summary
  return <AppShell navigation={managerNavigation} title="Workload analytics"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-blue-700">Live workload analytics</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Weekly capacity by employee</h2><p className="mt-2 text-sm text-slate-600">{formatWeekRange(week)} · High workload begins at 80% of an employee’s own weekly limit.</p></div><div className="flex gap-2"><Button aria-label="Previous week" className="px-3" onClick={() => setWeek((value) => addDays(value, -7))} variant="secondary"><ChevronLeft className="h-4 w-4" /></Button><Button onClick={() => setWeek(weekStart())} variant="secondary"><RotateCcw className="h-4 w-4" />Today</Button><Button aria-label="Next week" className="px-3" onClick={() => setWeek((value) => addDays(value, 7))} variant="secondary"><ChevronRight className="h-4 w-4" /></Button></div></div>{loading ? <PageLoader label="Loading analytics" /> : <>{<section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[['Scheduled staff hours', `${summary.totalScheduledHours}h`], ['Available capacity', `${summary.totalAvailableCapacity}h`], ['Average workload', `${summary.averageWorkloadPercentage}%`], ['Approaching limit', summary.employeesApproachingLimits], ['No scheduled shifts', summary.employeesWithNoShifts]].map(([label, value]) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={label}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p></article>)}</section>}{summary.totalScheduledHours === 0 ? <div className="mt-6"><EmptyState description={`There are no scheduled shifts for ${formatWeekRange(week)}. Choose Next Week to review upcoming capacity.`} title="No shifts for this week" /></div> : <section className="mt-6 h-96 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><ResponsiveContainer height="100%" width="100%"><BarChart data={dashboard.workloadChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="employeeId" interval={0} /><YAxis domain={chartDomain} tickFormatter={(value) => `${value}%`} /><Tooltip content={<WorkloadTooltip />} /><Bar dataKey="workloadPercentage" fill="#2563eb" name="Workload percentage" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></section>}<section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Shifts</th><th className="px-4 py-3">Hours</th><th className="px-4 py-3">Remaining</th><th className="px-4 py-3">Workload</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{dashboard.workloadChart.map((item) => <tr className="border-t border-slate-100" key={item.employeeId}><td className="px-4 py-3"><p className="font-semibold text-slate-900">{item.name}</p><p className="text-xs text-slate-500">{item.employeeId}</p></td><td className="px-4 py-3">{item.department}</td><td className="px-4 py-3">{item.shiftCount}</td><td className="px-4 py-3">{item.scheduledHours} / {item.maximumWeeklyHours}h</td><td className="px-4 py-3">{item.remainingHours}h</td><td className="min-w-44 px-4 py-3"><div className="flex items-center gap-2"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={item.workloadPercentage > 100 ? 'h-full bg-rose-600' : item.workloadPercentage >= 80 ? 'h-full bg-orange-500' : item.workloadPercentage >= 60 ? 'h-full bg-amber-500' : 'h-full bg-emerald-500'} style={{ width: `${Math.min(item.workloadPercentage, 100)}%` }} /></div><span>{item.workloadPercentage}%</span></div></td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyle(item.workloadStatus)}`}>{item.workloadStatus}</span></td></tr>)}</tbody></table></section></>}</AppShell>
}

export default WorkloadAnalyticsPage
