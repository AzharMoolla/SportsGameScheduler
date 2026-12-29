import { describe, expect, it } from 'vitest'
import { normalizeTheSportsDbStatus } from '../../supabase/functions/_shared/thesportsdb-status'

describe('TheSportsDB fixture statuses', () => {
  it.each(['CANC', ' canc ', 'Cancelled', 'Abandoned'])('recognizes %s as cancelled', status => {
    expect(normalizeTheSportsDbStatus(status, null)).toBe('cancelled')
  })

  it('uses the postponement field when fixture status is blank', () => {
    expect(normalizeTheSportsDbStatus('', 'Yes')).toBe('postponed')
    expect(normalizeTheSportsDbStatus(null, 'Postponed')).toBe('postponed')
    expect(normalizeTheSportsDbStatus('', 'No')).toBe('scheduled')
  })

  it('preserves exact known final and live statuses', () => {
    expect(normalizeTheSportsDbStatus('FT', 'Yes')).toBe('finished')
    expect(normalizeTheSportsDbStatus('2nd half', 'No')).toBe('live')
  })
})
