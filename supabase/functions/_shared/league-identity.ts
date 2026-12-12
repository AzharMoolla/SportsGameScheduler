// Reviewed provider aliases only. Same names in different countries/games are NOT identities.
// Keep the five pairs in the canonical_league_identity migration in sync.
export const LEAGUE_ALIASES: Readonly<Record<string, string>> = {
  '56532587-f612-4f12-9912-126af4ea38a7': 'b17488a4-3f70-42d3-a39a-89475287af54', // NFL
  '79831874-7e55-4cc0-89a0-3007df257d8b': 'e7d30a9d-6cdc-4586-8800-eefd14270142', // MLB
  '7fd390bc-3565-44df-accc-d0709044f842': '38fc07a2-08ea-4fc9-ab02-f72ee1daf464', // NBA
  'dd9ba800-4869-4d79-aa9b-e1adb1f37772': '04bc99e4-9123-4319-b576-c09e6a2b9a20', // NHL
  '73ad74c7-a473-4d0b-921d-7e8771130b63': 'a6d061b4-4500-4040-8988-97d883a7426e', // F1
}

export function canonicalLeagueId(id: string): string { return LEAGUE_ALIASES[id] ?? id }

export function expandLeagueIds(ids: string[]): string[] {
  const canonical = new Set(ids.map(canonicalLeagueId))
  return [...new Set([...canonical, ...Object.keys(LEAGUE_ALIASES).filter(id => canonical.has(LEAGUE_ALIASES[id]))])]
}

export function canonicalFollow<T extends { targetType: string; targetId: string }>(follow: T): T {
  return follow.targetType === 'league' ? { ...follow, targetId: canonicalLeagueId(follow.targetId) } : follow
}
