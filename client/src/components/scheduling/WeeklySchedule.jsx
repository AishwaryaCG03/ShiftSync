import { ChevronLeft, ChevronRight, Clock3, MapPin, RotateCcw, UserRound } from 'lucide-react'
import { addDays, formatShiftDateTime, formatWeekRange, shiftColor } from '../../utils/scheduleDates'
import EmptyState from '../ui/EmptyState'
import Button from '../ui/Button'

function dateKey(value) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(value)
}

function WeeklySchedule({ onNext, onPrevious, onSelectShift, onToday, shifts, showEmployee = false, week }) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index))

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">Weekly schedule</h2>
          <p className="mt-1 text-sm font-medium text-slate-700">{formatWeekRange(week)}</p>
          <p className="text-xs text-slate-500">All times are shown in Asia/Kolkata.</p>
        </div>
        <div className="flex gap-2">
          <Button aria-label="Previous week" className="px-3" onClick={onPrevious} variant="secondary"><ChevronLeft className="h-4 w-4" /></Button>
          <Button className="px-3" onClick={onToday} variant="secondary"><RotateCcw className="h-4 w-4" />Today</Button>
          <Button aria-label="Next week" className="px-3" onClick={onNext} variant="secondary"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      {shifts.length === 0 ? (
        <div className="p-6"><EmptyState description={`There are no scheduled shifts for ${formatWeekRange(week)}. Use Next Week to review future work.`} title="No shifts this week" /></div>
      ) : (
        <div className="grid divide-y divide-slate-100 md:grid-cols-7 md:divide-x md:divide-y-0">
          {days.map((day) => {
            const dayShifts = shifts.filter((shift) => dateKey(new Date(shift.startAt)) === dateKey(day))
            return (
              <div className="min-h-44 p-3" key={day.toISOString()}>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }).format(day)}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(day)}</p>
                <div className="mt-3 space-y-2">
                  {dayShifts.map((shift) => (
                    <button aria-label={`View ${shift.shiftType} shift details`} className={`w-full rounded-lg border p-2.5 text-left text-xs shadow-sm transition hover:shadow ${shiftColor(shift.shiftType)}`} key={shift._id} onClick={() => onSelectShift?.(shift)} type="button">
                      {showEmployee && <span className="mb-1 flex items-start gap-1.5 text-slate-900"><UserRound className="mt-0.5 h-3.5 w-3.5" /><span><strong className="block text-sm">{shift.employee?.fullName || 'Unassigned employee'}</strong><span>{shift.employee?.employeeId || 'Employee ID unavailable'}</span></span></span>}
                      <span className="block font-semibold">{shift.shiftType} shift</span>
                      <span className="mt-1 flex items-start gap-1"><Clock3 className="mt-0.5 h-3 w-3 shrink-0" />{formatShiftDateTime(shift.startAt, { weekday: undefined, month: undefined })} – {formatShiftDateTime(shift.endAt, { weekday: undefined, month: undefined })}</span>
                      <span className="mt-1 flex items-center gap-1"><MapPin className="h-3 w-3" />{shift.workLocation}</span>
                      <span className="mt-1 inline-flex rounded-full bg-white/70 px-1.5 py-0.5 font-semibold">{shift.status}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default WeeklySchedule
