import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { canonicalLeagueId, expandLeagueIds, LEAGUE_ALIASES } from '../../src/lib/leagueIdentity'

describe('reviewed cross-provider league identities', () => {
  it('keeps the migration and runtime alias registry in sync', () => {
    const sql = readFileSync('supabase/migrations/20261212210001_canonical_league_identity.sql', 'utf8')
    const pairs = [...sql.matchAll(/when '([^']+)'::uuid then '([^']+)'::uuid/g)].map(m => [m[1], m[2]])
    expect(Object.fromEntries(pairs)).toEqual(LEAGUE_ALIASES)
  })
  it('unions old saved feed filters without merging unreviewed same-name leagues', () => {
    for (const [alias, canonical] of Object.entries(LEAGUE_ALIASES)) {
      expect(canonicalLeagueId(alias)).toBe(canonical)
      expect(canonicalLeagueId(canonical)).toBe(canonical)
      expect(new Set(expandLeagueIds([alias, canonical]))).toEqual(new Set([alias, canonical]))
    }
    expect(canonicalLeagueId('other-premier-league')).toBe('other-premier-league')
    expect(expandLeagueIds(['other-premier-league'])).toEqual(['other-premier-league'])
  })
})
