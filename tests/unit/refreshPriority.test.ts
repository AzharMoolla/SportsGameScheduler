import { expect, it } from 'vitest'
import { prioritizeObservations } from '../../supabase/functions/_shared/refresh-priority'

it('uses a bounded pass for approaching stale fixtures before recent observations and archives', () => {
  const rows = [
    { id: 'archive', start: '2026-10-01', checked: null },
    { id: 'recent', start: '2026-12-15', checked: '2026-12-13' },
    { id: 'stale', start: '2026-12-28', checked: '2026-12-10' },
    { id: 'new', start: '2026-12-16', checked: null },
    { id: 'distant', start: '2027-06-01', checked: null },
  ]
  const ordered = prioritizeObservations(rows, r => r.start, r => r.checked, Date.parse('2026-12-14'))
  expect(ordered.slice(0, 2).map(r => r.id)).toEqual(['new', 'stale'])
  expect(ordered.map(r => r.id)).toEqual(['new', 'stale', 'recent', 'archive', 'distant'])
  expect(rows[0].id).toBe('archive')
})
