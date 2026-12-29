import { describe, expect, it } from 'vitest'
import { normalizeTheSportsDbStatus } from '../../supabase/functions/_shared/thesportsdb-status'
import { verifiedTheSportsDbTerminalStatus } from '../../supabase/functions/_shared/thesportsdb-result-check'

describe('TheSportsDB fixture statuses', () => {
  it.each(['CANC', ' canc ', 'Cancelled', 'Abandoned'])('recognizes %s as cancelled', status => {
    expect(normalizeTheSportsDbStatus(status, null)).toBe('cancelled')
  })

  it('uses the postponement field when fixture status is blank', () => {
    expect(normalizeTheSportsDbStatus('', 'Yes')).toBe('postponed')
    expect(normalizeTheSportsDbStatus(null, 'Postponed')).toBe('postponed')
    expect(normalizeTheSportsDbStatus('', 'No')).toBe('scheduled')
  })

  it('recognizes the explicit PST provider status with a no-valued legacy flag', () => {
    expect(normalizeTheSportsDbStatus('PST', 'no')).toBe('postponed')
  })

  it('preserves exact known final and live statuses', () => {
    expect(normalizeTheSportsDbStatus('FT', 'Yes')).toBe('finished')
    expect(normalizeTheSportsDbStatus('2nd half', 'No')).toBe('live')
  })
})

describe('recent TheSportsDB result checks', () => {
  const check = {
    event_id: 'event', external_id: '2514070', provider_league_id: '4344', sport_key: 'soccer',
    starts_at: '2026-12-28T20:45:00Z', starts_at_tbd: false, attempted_at: '2026-12-30T13:13:00Z',
  }
  const observation = {
    idEvent: '2514070', idLeague: '4344', dateEvent: '2026-12-28', strTime: '20:45:00', strStatus: 'FT',
  }

  it('accepts only a terminal observation for the same league, ID and confirmed clock', () => {
    expect(verifiedTheSportsDbTerminalStatus(check, [observation])).toBe('finished')
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, strStatus: 'CANC' }])).toBe('cancelled')
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, idLeague: '4547' }])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, idEvent: '2514071' }])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, strTime: '21:00:00' }])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, strTime: null }])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(check, [observation, observation])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(check, [{ ...observation, strStatus: 'Postponed' }])).toBeNull()
  })

  it('can verify a date-only competition day without replacing its stored precision', () => {
    const dateOnly = { ...check, starts_at: '2026-12-28T00:00:00Z', starts_at_tbd: true, sport_key: 'darts' }
    expect(verifiedTheSportsDbTerminalStatus(dateOnly, [observation])).toBe('finished')
    expect(verifiedTheSportsDbTerminalStatus(dateOnly, [{ ...observation, dateEvent: '2026-12-29' }])).toBeNull()
    expect(verifiedTheSportsDbTerminalStatus(dateOnly, [{ ...observation, strStatus: '' }])).toBeNull()
  })
})
