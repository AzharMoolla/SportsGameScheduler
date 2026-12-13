import { beforeEach, expect, test, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'

beforeEach(() => vi.resetModules())

function client() {
  const calls: unknown[][] = []
  const db = { from: (table: string) => {
    let select = ''
    const builder = {
      select: (value: string) => { select = value; return builder },
      eq: (...args: unknown[]) => { calls.push(args); return builder },
      not: (...args: unknown[]) => { calls.push(args); return builder },
      order: () => builder, range: () => builder, abortSignal: () => builder,
      upsert: (value: unknown) => { calls.push(['upsert', value]); return builder },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null, data: table === 'events' && select.includes('canonical_event_id') ? [{ id: 'alias', canonical_event_id: 'canonical' }] : [{ target_type: 'event', target_id: 'canonical', intent: 'watch' }] }).then(resolve),
    }
    return builder
  } } as unknown as SupabaseClient
  return { db, calls }
}

test('only public aliases are loaded and legacy UUIDs resolve in both directions', async () => {
  const { db, calls } = client()
  const identity = await import('../eventIdentity')
  await identity.loadEventIdentities(db)
  expect(identity.canonicalEventId('alias')).toBe('canonical')
  expect(identity.canonicalEventId('unrelated')).toBe('unrelated')
  expect(identity.eventIdentityIds('alias')).toEqual(['canonical', 'alias'])
  expect(calls).toContainEqual(['visibility', 'public'])
  expect(calls).toContainEqual(['canonical_event_id', 'is', null])
})

test('alias and canonical follows normalize to one local identity', async () => {
  const { db } = client()
  const identity = await import('../eventIdentity')
  const { canonicalFollow } = await import('../leagueIdentity')
  await identity.loadEventIdentities(db)
  expect(canonicalFollow({ targetType: 'event', targetId: 'alias' })).toEqual({ targetType: 'event', targetId: 'canonical' })
  expect(canonicalFollow({ targetType: 'competitor', targetId: 'alias' }).targetId).toBe('alias')
})
