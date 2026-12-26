// Keep fixture identity independent of provider clients and motorsport title heuristics.
function normalizeText(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export type TeamFixtureIdentity = { id: string; title: string; starts_at: string | null; home_name: string; away_name: string }

export function identicalProviderOpponents(home?: string | null, away?: string | null): boolean {
  return Boolean(home && away && home === away)
}

// Before insertion only: an exact single known-team fixture can own multiple provider IDs.
// Never infer identity from an unknown pairing, a nearby kickoff or just a shared title.
export function exactTeamFixture(candidates: TeamFixtureIdentity[], incoming: { title: string; startsAt: string | null; home: string; away: string }) {
  const home = normalizeText(incoming.home), away = normalizeText(incoming.away)
  const uncertain = /^(?:tbd|tbc|unknown|winner|loser|qualifier)(?:\s|$)/
  if (!incoming.startsAt || !home || !away || home === away || uncertain.test(home) || uncertain.test(away)) return []
  const start = Date.parse(incoming.startsAt)
  if (!Number.isFinite(start)) return []
  return candidates.filter(row => Date.parse(row.starts_at || '') === start &&
    normalizeText(row.title) === normalizeText(incoming.title) && normalizeText(row.home_name) === home && normalizeText(row.away_name) === away)
}
