export const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
export const isDate = (value: string) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false
  const parsed = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

export function currentCalendarDate () {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function currentCalendarMonth () {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit' }).format(new Date())
}

export function defaultCalendarMonth (events: Array<{ start_day: string, end_day: string }>, today: string) {
  const currentMonth = today.slice(0, 7)
  const { length } = monthDays(currentMonth)
  const lastDay = `${currentMonth}-${String(length).padStart(2, '0')}`

  if (events.some(event => event.end_day >= `${currentMonth}-01` && event.start_day <= lastDay)) return currentMonth
  return events.find(event => event.end_day >= today)?.start_day.slice(0, 7) || currentMonth
}

export function monthDays (month: string) {
  const first = new Date(`${month}-01T12:00:00Z`)
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const offset = (first.getUTCDay() + 6) % 7
  return { first, length, offset }
}

export function shiftMonth (month: string, amount: number) {
  const date = new Date(`${month}-01T12:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + amount)
  return date.toISOString().slice(0, 7)
}

export function dateLabel (day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

export function safeHttpUrl (value: string | null | undefined) {
  if (!value) return null
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null
  } catch {
    return null
  }
}

export function safeHttpsUrl (value: string | null | undefined) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname ? url.toString() : null
  } catch {
    return null
  }
}

export function isDirectImageUrl (value: string) {
  return /\.(?:avif|gif|jpe?g|png|webp)$/i.test(new URL(value).pathname)
}
