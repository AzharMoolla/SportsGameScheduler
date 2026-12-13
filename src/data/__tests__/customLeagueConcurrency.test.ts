import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { CustomLeague } from '../../lib/store'
import { upsertRemoteLeague } from '../customLeagues'

const league: CustomLeague = { id: 'concurrency-fixture', name: 'Private test schedule', timezone: 'America/Toronto', sportKey: 'custom', location: '', publicToken: 'unused', shareEnabled: false, includeNotesInShare: false, teams: [], events: [], createdAt: '', updatedAt: 'revision-1' }

describe('community schedule concurrency', () => {
  it('serializes rapid local saves against the revision returned by the preceding write', async () => {
    let release!: (value: { data: { updated_at: string }; error: null }) => void
    const firstResponse = new Promise<{ data: { updated_at: string }; error: null }>(resolve => { release = resolve })
    const revisions: string[] = []
    let calls = 0
    const db = { from: () => {
      const builder = { update: () => builder, eq: (key: string, value: string) => { if (key === 'updated_at') revisions.push(value); return builder }, select: () => builder,
        maybeSingle: () => ++calls === 1 ? firstResponse : Promise.resolve({ data: { updated_at: 'revision-3' }, error: null }) }
      return builder
    } } as unknown as SupabaseClient
    const first = upsertRemoteLeague(db, 'owner', league)
    const second = upsertRemoteLeague(db, 'owner', { ...league, name: 'Newer local edit' })
    release({ data: { updated_at: 'revision-2' }, error: null })
    const results = await Promise.all([first, second])
    expect(revisions).toEqual(['revision-1', 'revision-2'])
    expect(results[1].name).toBe('Newer local edit')
    expect(results[1].updatedAt).toBe('revision-3')
  })
  it('rejects a stale tab instead of retrying an unconditional overwrite', async () => {
    let writes = 0
    const db = { from: () => {
      const builder = { update: () => { writes++; return builder }, eq: () => builder, select: () => builder, maybeSingle: () => Promise.resolve({ data: null, error: null }) }
      return builder
    } } as unknown as SupabaseClient
    await expect(upsertRemoteLeague(db, 'other-owner', league)).rejects.toThrow('changed in another tab or device')
    expect(writes).toBe(1)
  })
})
