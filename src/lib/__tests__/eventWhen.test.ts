import { expect, test } from 'vitest'
import { eventWhen } from '../eventWhen'

test('date-only tournaments keep the published dates and exclusive end across user timezones', () => {
  const event = { startsAt: new Date('2027-01-10T00:00:00Z'), startsAtTbd: true, metadata: { ends_at: '2027-02-01T00:00:00Z' } }
  const label = eventWhen(event, 'America/Toronto', { locale: 'en-US' }, 'Time TBD')
  expect(label).toContain('January 10')
  expect(label).toContain('31')
  expect(label).toContain('2027')
  expect(label).toContain('Time TBD')
  expect(eventWhen(event, 'Pacific/Auckland', { locale: 'en-US' }, 'Time TBD')).toBe(label)
  expect(label).not.toMatch(/PM|AM|February/)
})
test('confirmed kickoffs convert to the selected timezone while missing times remain unconfirmed', () => {
  expect(eventWhen({ startsAt: new Date('2026-12-14T00:00:00Z'), startsAtTbd: false }, 'America/Toronto', { locale: 'en-US', hour12: true }, 'Time TBD')).toContain('7:00 PM')
  expect(eventWhen({ startsAt: null, startsAtTbd: true }, 'America/Toronto', {}, 'Time TBD')).toBe('Time TBD')
})
