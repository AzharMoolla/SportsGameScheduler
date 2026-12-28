import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'
export function inScheduleRange(date: Date, range: 'all' | 'today' | 'weekend' | 'week', nowMs: number, timezone: string, dateOnly = false) {
  if (range === 'all') return true
  const currentZone = effectiveTimeZone(timezone, nowMs)
  const formatterFor = (timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year:'numeric', month:'2-digit', day:'2-digit' })
  const currentFormatter = formatterFor(currentZone)
  const day = (value: Date) => {
    const zone = effectiveTimeZone(timezone, value)
    const formatter = zone === currentZone ? currentFormatter : formatterFor(zone)
    const parts = Object.fromEntries(formatter.formatToParts(value).map(part => [part.type, part.value]))
    return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000
  }
  const today=day(new Date(nowMs)); const eventDay=dateOnly ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000 : day(date)
  if(range==='today') return eventDay===today
  if(range==='week') return eventDay>=today && eventDay<today+7
  const weekday=new Date(today*86400000).getUTCDay()
  const saturday=today+(weekday===0?-1:6-weekday)
  return eventDay>=saturday && eventDay<saturday+2
}

export function isUpcomingScheduleEvent(event: { startsAt: Date | null; startsAtTbd?: boolean; status?: string }, nowMs: number, timezone: string) {
  if (!event.startsAt || ['finished', 'cancelled'].includes(event.status ?? '')) return false
  if (event.startsAtTbd) return inScheduleRange(event.startsAt, 'today', nowMs, timezone, true) || event.startsAt.getTime() > nowMs
  return event.startsAt.getTime() >= nowMs || (event.status === 'live' && event.startsAt.getTime() >= nowMs - 7 * 86400_000)
}
