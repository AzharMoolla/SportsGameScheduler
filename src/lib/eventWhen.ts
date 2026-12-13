import { formatLongDate, formatTime, type TimeFormatOptions } from './time'

export function eventWhen(event: { startsAt: Date | null; startsAtTbd: boolean; metadata?: Record<string, unknown> }, timezone: string, options: TimeFormatOptions, unconfirmed: string) {
  if (!event.startsAt) return unconfirmed
  if (!event.startsAtTbd) return `${formatLongDate(event.startsAt, timezone, options)} · ${formatTime(event.startsAt, timezone, options)}`
  // A source calendar date is not a midnight instant in the user's timezone.
  const dates = new Intl.DateTimeFormat(options.locale || 'en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  const end = typeof event.metadata?.ends_at === 'string' ? Date.parse(event.metadata.ends_at) - 86400_000 : NaN
  const label = Number.isFinite(end) && end > event.startsAt.getTime()
    ? dates.formatRange(event.startsAt, new Date(end)) : dates.format(event.startsAt)
  return `${label} · ${unconfirmed}`
}
