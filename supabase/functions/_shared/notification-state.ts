// Dispatch re-reads the fixture: a queued notice must still describe its current state.
export function isStaleForKind(kind: string, event: { status: string | null; starts_at: string | null; starts_at_tbd?: boolean }, now = Date.now()): boolean {
  if (event.status === 'finished' || event.status === 'live') return true
  const cancelled = event.status === 'cancelled' || event.status === 'postponed'
  if (kind === 'cancellation' ? !cancelled : cancelled) return true
  if (['reminder', 'time_set'].includes(kind) && (!event.starts_at || event.starts_at_tbd)) return true
  if (!event.starts_at) return false
  const start = new Date(event.starts_at).getTime()
  return !Number.isFinite(start) || now >= start
}
