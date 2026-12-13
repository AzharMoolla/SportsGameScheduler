import { expect, it } from 'vitest'
import { approvedSportsImage } from '../../src/lib/mediaRights'

it('uses a reviewed local portrait for provider capitalization and rejects unreviewed artwork', () => {
  expect(approvedSportsImage('https://unreviewed.example/driver.png', 'Max VERSTAPPEN')).toBe('/assets/portraits/max-verstappen-morio-2017.jpg')
  expect(approvedSportsImage(null, 'Lewis HAMILTON')).toBe('/assets/portraits/lewis-hamilton-morio-2016.jpg')
  expect(approvedSportsImage('https://unreviewed.example/team.png', 'Another team')).toBeNull()
})
