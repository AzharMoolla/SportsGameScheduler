import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const [juniors, unitedCup] = ['world-juniors', 'united-cup'].map(name => {
  const file = new URL(`../../docs/atlas-${name}-globe-preview.json`, import.meta.url)
  return JSON.parse(readFileSync(file)).projected
})

// Combine the independent rehearsal rows for response sizing only.
const original = {
  ...juniors,
  listOnly: unitedCup.listOnly,
  counts: { eligibleMarkers: juniors.markers.length, eligibleListOnly: unitedCup.listOnly.length, rejected: 0 }
}
const sportRefs = ['hockey', 'athletics', 'water-polo', 'kabaddi', 'football', 'cricket', 'handball', 'biathlon', 'polo', 'futsal']
const label = (text, length) => createHash('sha256').update(text).digest('hex').slice(0, length)

// Deterministic sample data avoids unrealistically shrinking copies of one row.
function syntheticResponse(rowCount) {
  const markers = Array.from({ length: rowCount }, (_, index) => {
    const source = original.markers[index % original.markers.length]
    const canonicalId = label(`fixture:${index}`, 32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
    const startsAt = new Date(Date.UTC(2026, 11, 29, 8) + index * 172000).toISOString()
    const organizerId = label(`org:${index % 45}`, 10)
    const programmeId = label(`programme:${index}`, 16)
    return {
      ...source,
      canonicalId,
      sportRef: sportRefs[index % sportRefs.length],
      title: `Club ${label(`club:${index}`, 12)} versus Club ${label(`away:${index}`, 12)}`,
      startsAt,
      localStartDate: startsAt.slice(0, 10),
      timezone: 'Etc/UTC',
      sourceUrl: `https://association-${organizerId}.example/schedule/official-programme/${programmeId}`,
      eventPath: `/events/${canonicalId}`,
      placeLabel: `Public Venue ${label(`venue:${index % 89}`, 12)}`,
      latitude: Number((20 + Math.cos(index) * 54).toFixed(6)),
      longitude: Number((Math.sin(index) * 160).toFixed(6))
    }
  })
  return { ...original, markers, listOnly: [], counts: { eligibleMarkers: rowCount, eligibleListOnly: 0, rejected: 0 } }
}

const scenarios = [
  ['7 checked', original],
  ...[50, 100, 250, 500].map(rows => [`${rows} synthetic`, syntheticResponse(rows)])
]
for (const [caseName, payload] of scenarios) {
  const serialized = Buffer.from(JSON.stringify(payload))
  const gzipBytes = gzipSync(serialized).length
  console.log(JSON.stringify({
    case: caseName,
    jsonBytes: serialized.length,
    gzipBytes,
    monthly100kGzipGB: gzipBytes * 100_000 / 1e9,
    monthly1mGzipGB: gzipBytes * 1_000_000 / 1e9,
    monthly1mAt2PercentOriginGzipGB: gzipBytes * 20_000 / 1e9
  }))
}
