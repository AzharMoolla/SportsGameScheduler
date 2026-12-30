import { reconcileApiSportsEvents, reconciliationObservation } from './apisports-reconcile.ts'

const fixture = {
  id: 42,
  date: '2026-12-26T18:00:00.000Z',
  status: { short: 'FT' },
  league: { id: 19, name: 'League' },
  teams: { home: { id: 1, name: 'Home' }, away: { id: 2, name: 'Away' } },
  scores: { home: 79, away: 62 },
}

Deno.test('Exact-ID recovery retains the final date and native team identities', () => {
  const observation = reconciliationObservation('basketball', 'basketball:42', [fixture])
  if (observation?.source_starts_at !== fixture.date || observation.status !== 'finished'
    || observation.provider_league_id !== 'basketball:19' || observation.home_provider_id !== 'basketball:1'
    || observation.away_provider_id !== 'basketball:2' || observation.result?.home_score !== 79) {
    throw new Error('Expected the observed final and its identity evidence')
  }
})

Deno.test('Exact-ID recovery accepts a future Not Started listing with an explicit clock', () => {
  const future = new Date(Date.now() + 86_400_000).toISOString()
  const row = { ...fixture, date: future, status: { short: 'NS' }, scores: {} }
  if (reconciliationObservation('basketball', 'basketball:42', [row])?.source_starts_at !== future) {
    throw new Error('A moved fixture must retain its reported future start')
  }
  const pending = { ...row, status: { short: 'TBD' } }
  if (reconciliationObservation('basketball', 'basketball:42', [pending])) {
    throw new Error('An unknown status does not establish a revised start')
  }
  if (reconciliationObservation('basketball', 'basketball:42', [row, row])) {
    throw new Error('A repeated provider ID must be held for review')
  }
})

Deno.test('Exact-ID recovery closes a scored handball award without a replacement start', () => {
  const awarded = { ...fixture, status: { short: 'AW', long: 'Awarded' }, scores: { home: 12, away: 0 } }
  const observation = reconciliationObservation('handball', 'handball:42', [awarded])
  if (observation?.status !== 'finished' || observation.source_starts_at !== null
    || observation.result?.home_score !== 12 || observation.result?.away_score !== 0
    || observation.result?.ending !== 'awarded') {
    throw new Error('An awarded result should close the game without retiming it')
  }
})

Deno.test('Midpoint recovery claims only expiring fixtures and skips provider calls when empty', async () => {
  const procedures: string[] = []
  const db = {
    rpc(name: string) {
      procedures.push(name)
      return Promise.resolve({ data: [], error: null })
    },
  } as unknown as Parameters<typeof reconcileApiSportsEvents>[0]

  await reconcileApiSportsEvents(db, 'test-key', Date.now() + 100_000, true)
  await reconcileApiSportsEvents(db, 'test-key', Date.now() + 100_000)
  if (procedures.join(',') !== 'claim_expiring_apisports_reconciliations,claim_event_reconciliations') {
    throw new Error('The midpoint and ordinary jobs must use different claim scopes')
  }
})
