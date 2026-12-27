const { APPLICATION_TIME_ZONE } = require('../constants/scheduling')

// India has a single, fixed UTC+05:30 offset and does not observe daylight saving
// time. Dates remain UTC in MongoDB; this helper only translates UI-local inputs.
const KOLKATA_OFFSET_MINUTES = 330
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000
const DAY_IN_MILLISECONDS = 24 * HOUR_IN_MILLISECONDS

function assertDate(value, label = 'Date') {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`${label} must be a valid date.`)
  }

  return date
}

function parseLocalDate(dateValue) {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(String(dateValue || ''))

  if (!match) {
    throw new TypeError('Date must use YYYY-MM-DD format.')
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const test = new Date(Date.UTC(year, month - 1, day))

  if (test.getUTCFullYear() !== year || test.getUTCMonth() !== month - 1 || test.getUTCDate() !== day) {
    throw new TypeError('Date is not valid.')
  }

  return { year, month, day }
}

function parseLocalTime(timeValue) {
  const match = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(String(timeValue || ''))

  if (!match) {
    throw new TypeError('Time must use 24-hour HH:mm format.')
  }

  return { hour: Number(match[1]), minute: Number(match[2]) }
}

function localDateTimeToUtc(dateValue, timeValue = '00:00') {
  const { year, month, day } = parseLocalDate(dateValue)
  const { hour, minute } = parseLocalTime(timeValue)

  return new Date(Date.UTC(year, month - 1, day, hour, minute) - KOLKATA_OFFSET_MINUTES * 60 * 1000)
}

function getKolkataParts(dateValue) {
  const date = assertDate(dateValue)
  const local = new Date(date.getTime() + KOLKATA_OFFSET_MINUTES * 60 * 1000)

  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
    weekday: local.getUTCDay(),
  }
}

function formatKolkataDate(dateValue) {
  const { year, month, day } = getKolkataParts(dateValue)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function addLocalDays(dateValue, amount) {
  const { year, month, day } = parseLocalDate(dateValue)
  const value = new Date(Date.UTC(year, month - 1, day + amount))
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`
}

function startOfKolkataWeek(dateValue) {
  const { weekday } = getKolkataParts(dateValue)
  // JavaScript Sunday is 0; ShiftSync weeks start on Monday.
  const daysSinceMonday = (weekday + 6) % 7
  const weekDate = addLocalDays(formatKolkataDate(dateValue), -daysSinceMonday)
  return localDateTimeToUtc(weekDate)
}

function getKolkataWeekBounds(dateValue) {
  const start = startOfKolkataWeek(dateValue)
  return {
    start,
    end: new Date(start.getTime() + 7 * DAY_IN_MILLISECONDS),
  }
}

function rangesOverlap(firstStart, firstEnd, secondStart, secondEnd) {
  const firstStartAt = assertDate(firstStart, 'Start date').getTime()
  const firstEndAt = assertDate(firstEnd, 'End date').getTime()
  const secondStartAt = assertDate(secondStart, 'Start date').getTime()
  const secondEndAt = assertDate(secondEnd, 'End date').getTime()

  return firstStartAt < secondEndAt && secondStartAt < firstEndAt
}

function hoursOverlappingRange(startAt, endAt, rangeStart, rangeEnd) {
  const overlapStart = Math.max(assertDate(startAt).getTime(), assertDate(rangeStart).getTime())
  const overlapEnd = Math.min(assertDate(endAt).getTime(), assertDate(rangeEnd).getTime())
  return Math.max(0, overlapEnd - overlapStart) / HOUR_IN_MILLISECONDS
}

function splitHoursByKolkataWeek(startAt, endAt) {
  const start = assertDate(startAt, 'Shift start')
  const end = assertDate(endAt, 'Shift end')

  if (end <= start) {
    throw new TypeError('Shift end must be after shift start.')
  }

  const periods = []
  let cursor = start

  while (cursor < end) {
    const { start: weekStart, end: weekEnd } = getKolkataWeekBounds(cursor)
    const periodEnd = end < weekEnd ? end : weekEnd
    periods.push({
      weekStart,
      weekEnd,
      hours: (periodEnd.getTime() - cursor.getTime()) / HOUR_IN_MILLISECONDS,
    })
    cursor = periodEnd
  }

  return periods
}

module.exports = {
  APPLICATION_TIME_ZONE,
  DAY_IN_MILLISECONDS,
  HOUR_IN_MILLISECONDS,
  KOLKATA_OFFSET_MINUTES,
  addLocalDays,
  assertDate,
  formatKolkataDate,
  getKolkataParts,
  getKolkataWeekBounds,
  hoursOverlappingRange,
  localDateTimeToUtc,
  parseLocalDate,
  parseLocalTime,
  rangesOverlap,
  splitHoursByKolkataWeek,
  startOfKolkataWeek,
}
