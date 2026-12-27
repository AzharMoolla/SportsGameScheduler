import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { affinityShortlist } from './affinity-shortlist.mjs'

const docs = new URL('../../docs/', import.meta.url)
const read = filename => readFileSync(new URL(filename, docs), 'utf8')
const dataset = JSON.parse(read('data/atlas-editorial-affinity.json'))
const registry = JSON.parse(read('data/atlas-wiki-accepted-research-identities.json'))

test('every editorial comparison has two distinct admitted subjects and local evidence', () => {
  const admitted = new Map(registry.records.map(row => [row.candidateId, row]))
  const ids = new Set(), pairs = new Set()
  for (const bridge of dataset.bridges) {
    assert.equal(bridge.subjects.length, 2)
    const key = [...bridge.subjects].sort().join(' ')
    assert.ok(!pairs.has(key) && !ids.has(bridge.id))
    pairs.add(key)
    ids.add(bridge.id)
    assert.ok(bridge.sharedTrait && bridge.difference)
    for (const id of bridge.subjects) {
      const dossier = admitted.get(id)?.dossier
      assert.ok(dossier && bridge.evidenceRefs.includes(dossier))
    }
    for (const ref of bridge.evidenceRefs) assert.ok(read(ref).length)
  }
  assert.equal(dataset.productionEligible, false)
  assert.equal(dataset.publicationEligible, false)
})

test('multiple distinct favorites produce a ranked candidate with each reason', () => {
  const baseball = 'WIKI-6499a6369ed23b93'
  const cricket = 'WIKI-19cf6ecd6aedee8a'
  const softball = 'WIKI-6205a7de4ea2381c'
  const favorites = [baseball, cricket, baseball]
  const [result] = affinityShortlist(dataset.bridges, favorites, { limit: 1 })
  assert.equal(result.sportId, softball)
  assert.equal(result.matchingLikedSports, 2)
  assert.deepEqual(result.comparisons.map(row => row.likedSportId), [cricket, baseball])
  assert.deepEqual(affinityShortlist(dataset.bridges, favorites), affinityShortlist(dataset.bridges, [...favorites].reverse()))
  assert.ok(affinityShortlist(dataset.bridges, [baseball]).some(row => row.sportId === cricket))
  assert.deepEqual(affinityShortlist(dataset.bridges, ['unknown-sport']), [])
})
