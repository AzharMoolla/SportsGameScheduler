import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function affinityShortlist(bridges, likedSportIds, { limit = 5 } = {}) {
  if (!Array.isArray(likedSportIds) || !Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('Expected liked sport IDs and a shortlist limit from 1 to 20')
  }
  const liked = new Set(likedSportIds)
  const candidates = new Map()
  for (const bridge of bridges) {
    const matches = bridge.subjects.filter(id => liked.has(id))
    if (matches.length !== 1) continue
    const target = bridge.subjects.find(id => !liked.has(id))
    const match = {
      likedSportId: matches[0],
      comparisonId: bridge.id,
      sharedTrait: bridge.sharedTrait,
      difference: bridge.difference,
      evidenceRefs: bridge.evidenceRefs,
    }
    if (!candidates.has(target)) candidates.set(target, new Map())
    candidates.get(target).set(match.likedSportId, match)
  }
  return [...candidates]
    .map(([sportId, matches]) => ({
      sportId,
      matchingLikedSports: matches.size,
      comparisons: [...matches.values()].sort((a, b) => a.likedSportId.localeCompare(b.likedSportId)),
    }))
    .sort((a, b) => b.matchingLikedSports - a.matchingLikedSports || a.sportId.localeCompare(b.sportId))
    .slice(0, limit)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dataset = JSON.parse(readFileSync(new URL('../../docs/data/atlas-editorial-affinity.json', import.meta.url), 'utf8'))
  const result = affinityShortlist(dataset.bridges, process.argv.slice(2))
  console.log(JSON.stringify({ state: dataset.state, candidates: result }, null, 2))
}
