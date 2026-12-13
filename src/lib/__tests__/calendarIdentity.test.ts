import { expect, test } from 'vitest'
import { eventToVevent } from '../../../supabase/functions/_shared/ics'

test('duplicate withdrawal preserves its UID and sequence without cancelling the real game', () => {
  const event = { id: 'old-provider-id', title: 'Home vs Away', starts_at: '2026-12-13T18:00:00Z', updated_at: '2026-12-13T07:00:00Z', version: 2, status: 'cancelled', withdrawn_duplicate: true, url: 'https://silbosports.com/events/retained-id' }
  const withdrawn = eventToVevent(event, { reminderMinutes: [60] })
  expect(withdrawn).toContain('UID:old-provider-id@silbosports')
  expect(withdrawn).toContain('SEQUENCE:2')
  expect(withdrawn).toContain('STATUS:CANCELLED')
  expect(withdrawn).toContain('Duplicate removed: Home vs Away')
  expect(withdrawn).not.toContain('Cancelled: Home vs Away')
  expect(withdrawn).not.toContain('BEGIN:VALARM')
  const current = eventToVevent({ ...event, id: 'retained-id', status: 'scheduled', withdrawn_duplicate: false }, { reminderMinutes: [60] })
  expect(current).toContain('UID:retained-id@silbosports')
  expect(current).not.toContain('STATUS:CANCELLED')
  expect(current).toContain('BEGIN:VALARM')
})
