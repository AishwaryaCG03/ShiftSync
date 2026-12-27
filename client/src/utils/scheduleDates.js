export function formatShiftDateTime(value, options = {}) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    hour: '2-digit',
    hour12: true,
    minute: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    ...options,
  }).format(new Date(value))
}

export function weekStart(date = new Date()) {
  const result = new Date(date)
  const day = result.getDay()
  result.setDate(result.getDate() - ((day + 6) % 7))
  result.setHours(0, 0, 0, 0)
  return result
}

export function addDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function formatWeekRange(start) {
  const end = addDays(start, 6)
  const formatter = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata', year: 'numeric' })
  return `${formatter.format(start)} – ${formatter.format(end)}`
}

export function shiftColor(shiftType) {
  return {
    Morning: 'border-blue-200 bg-blue-50 text-blue-800',
    Afternoon: 'border-amber-200 bg-amber-50 text-amber-800',
    Night: 'border-purple-200 bg-purple-50 text-purple-800',
    Custom: 'border-teal-200 bg-teal-50 text-teal-800',
  }[shiftType] || 'border-slate-200 bg-slate-50 text-slate-700'
}

export function toDateTimeLocal(value) {
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}
