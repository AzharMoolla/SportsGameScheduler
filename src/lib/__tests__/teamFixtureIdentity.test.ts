import { expect, test } from 'vitest'
import { exactTeamFixture } from '../../../supabase/functions/_shared/team-fixture-identity'

const row = { id: 'existing', title: 'Home vs Away', starts_at: '2027-01-01T20:00:00Z', home_name: 'Home', away_name: 'Away' }
const input = { title: row.title, startsAt: row.starts_at, home: 'Home', away: 'Away' }
test('a late provider fixture reuses an exact known-team identity', () => {
  expect(exactTeamFixture([row], input).map(x => x.id)).toEqual(['existing'])
  expect(exactTeamFixture([row], { ...input, startsAt: '2027-01-01T15:00:00-05:00' })).toHaveLength(1)
})
test('nearby kickoffs, reversed teams and unknown brackets are not silently merged', () => {
  expect(exactTeamFixture([row], { ...input, startsAt: '2027-01-01T20:05:00Z' })).toHaveLength(0)
  expect(exactTeamFixture([row], { ...input, home: 'Away', away: 'Home' })).toHaveLength(0)
  expect(exactTeamFixture([{ ...row, title: 'TBD vs TBD', home_name: 'TBD', away_name: 'TBD' }], { ...input, title: 'TBD vs TBD', home: 'TBD', away: 'TBD' })).toHaveLength(0)
  expect(exactTeamFixture([row, { ...row, id: 'ambiguous' }], input)).toHaveLength(2)
})
