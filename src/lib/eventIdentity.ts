import type { SupabaseClient } from '@supabase/supabase-js'

const aliases = new Map<string, string>()
let inflight: Promise<void> | undefined
let checkedAt = 0

export function canonicalEventId(id: string): string { return aliases.get(id) ?? id }
export function eventIdentityIds(id: string): string[] {
  const canonical = canonicalEventId(id)
  return [canonical, ...[...aliases].filter(([, target]) => target === canonical).map(([alias]) => alias)]
}

// Public UUID redirects only; never inspect or cache private account data here.
export function loadEventIdentities(db: SupabaseClient): Promise<void> {
  if (checkedAt && Date.now() - checkedAt < 5 * 60_000) return Promise.resolve()
  if (inflight) return inflight
  inflight = (async () => {
    const next = new Map<string, string>()
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from('events').select('id,canonical_event_id').eq('visibility', 'public').not('canonical_event_id', 'is', null).order('id').range(offset, offset + 499).abortSignal(AbortSignal.timeout(10000))
      if (error) throw error
      for (const row of data ?? []) if (row.canonical_event_id) next.set(row.id, row.canonical_event_id)
      if ((data?.length ?? 0) < 500) break
      if (offset >= 9500) throw new Error('Event identity selection is too large')
    }
    aliases.clear()
    for (const [id, target] of next) aliases.set(id, target)
    checkedAt = Date.now()
  })().finally(() => { inflight = undefined })
  return inflight
}
