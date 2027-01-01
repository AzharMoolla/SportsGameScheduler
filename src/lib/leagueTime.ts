import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'
export function leagueWallTimestamp(date: string, time: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(?::\d{2})?$/.test(time)) {
    throw new Error('Enter a valid date and time.')
  }
  const iso = date + 'T' + (time.length === 5 ? time + ':00' : time)
  const parsed = new Date(iso + 'Z')
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== iso + '.000Z') {
    throw new Error('Enter a valid date and time.')
  }
  return iso
}

/** Parse a wall-clock time in an IANA timezone, independent of the browser timezone.
 * Reject nonexistent spring-forward times. An ambiguous autumn time uses the earlier occurrence.
 */
export function leagueTimeToUtc(date: string, time: string, timezone: string): Date {
  const target = new Date(leagueWallTimestamp(date, time) + 'Z')
  const formatters = new Map<string, Intl.DateTimeFormat>()
  const wallMs = (value: Date) => {
    const zone = effectiveTimeZone(timezone, value)
    let formatter = formatters.get(zone)
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      formatters.set(zone, formatter)
    }
    const p = Object.fromEntries(formatter.formatToParts(value).map(p => [p.type,p.value]))
    return Date.UTC(Number(p.year), Number(p.month)-1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second))
  }
  const offsets = new Set([-36,-12,0,12,36].map(hours => { const candidate = new Date(target.getTime() + hours * 3600000); return wallMs(candidate) - candidate.getTime() }))
  const matches = [...offsets].map(offset => new Date(target.getTime() - offset)).filter(value => wallMs(value) === target.getTime()).sort((a,b) => a.getTime()-b.getTime())
  if (!matches.length) throw new Error('This time does not exist in the league timezone because the clocks change. Choose another time.')
  return matches[0]
}

export function leagueWallTime(value: string, timezone: string) {
  const date = new Date(value)
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: effectiveTimeZone(timezone, date), year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23' }).formatToParts(date).map(p=>[p.type,p.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}
