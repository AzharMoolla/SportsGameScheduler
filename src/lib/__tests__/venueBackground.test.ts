import { describe, expect, test } from 'vitest'
import { venueBackgroundForPath } from '../venueBackground'

describe('venue background assignments', () => {
  test.each([
    ['/', undefined, '02'], ['/explore', undefined, '04'], ['/sports/soccer', 'soccer', '04'],
    ['/sports/combat', 'combat', '05'], ['/sports/combat/ufc', 'combat', '05'], ['/sports/ufc', undefined, '05'], ['/sports/boxing', undefined, '05'],
    ['/my-schedule', undefined, '06'], ['/calendar', undefined, '06'], ['/exports', undefined, '06'], ['/settings/alerts', undefined, '06'],
    ['/privacy', undefined, '06'], ['/terms', undefined, '06'], ['/about', undefined, '04'], ['/custom-leagues', undefined, '04'],
    ['/my-schedule/', undefined, '06'], ['/exports/', undefined, '06'], ['/sports/combat/', undefined, '05'],
  ])('%s uses the assigned art', (path, sport, background) => {
    expect(venueBackgroundForPath(path, sport)).toBe(background)
  })
})
