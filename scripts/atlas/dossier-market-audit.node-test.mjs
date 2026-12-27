import assert from 'node:assert/strict'
import test from 'node:test'
import { dossierMarketAudit, sharedMarketAudit } from './dossier-market-audit.mjs'

const countries = ['AR', 'CA', 'GB', 'NG', 'US']

test('groups and compact columns account for each territory once', () => {
  const result = dossierMarketAudit([
    '## Final', '| Code | Status | Code | Status |', '| --- | --- | --- | --- |',
    '| CA | exact listing | NG GB | open |', '| AR US | open |', '', '## Different edition',
    '| Markets | Historical signal |', '| --- | --- |', '| All 5 initial markets | unresolved |',
  ].join('\n'), countries)
  assert.equal(result.coverage, 'panel_accounted_for')
  assert.deepEqual(result.tables.map(table => table.explicitlyNamed), [5, 0])
})

test('named market and exact panel complement stay distinct from entitlement', () => {
  const rows = ['| Market or scope | State |', '| --- | --- |', '| NG | Unknown |']
  const markdown = rows.concat('| Other 4 initial markets | Unknown |').join('\n')
  const { coverage, tables } = dossierMarketAudit(markdown, countries)
  assert.equal(coverage, 'panel_accounted_for')
  assert.equal(tables[0].explicitlyNamed, 1)
  assert.equal(dossierMarketAudit(markdown.replace('Other 4', 'Other 3'), countries).coverage, 'needs_review')
})

test('keeps conflicting, outside-panel and absent labels visible', () => {
  const markdown = [
    '| Markets | State |', '| --- | --- |', '| NG CA | On demand |', '| CA XY | Local coverage |',
    '| Northern Europe | Potential lead |',
  ].join('\n')
  const { coverage, tables } = dossierMarketAudit(markdown, countries)
  assert.equal(coverage, 'needs_review')
  assert.deepEqual(tables[0].duplicates, ['CA'])
  assert.deepEqual(tables[0].outsidePanel, ['XY'])
  assert.deepEqual(tables[0].unknownLabels, ['Northern Europe'])
  assert.deepEqual(tables[0].uncovered, ['AR', 'GB', 'US'])
  assert.equal(dossierMarketAudit('Regional coverage only', countries).coverage, 'no_recognized_matrix')
})

test('shared markets remain at the linked edition scope', () => {
  const docs = {
    'atlas-dossier-boulder.md': [
      '## Shared edition', '| Markets | State |', '| --- | --- |', '| AR CA GB NG US | Unverified |',
    ].join('\n'),
    'atlas-paralympics-bundle.json': JSON.stringify({ marketMatrix: countries.map(market => ({ market })) }),
  }
  const read = file => docs[file]
  assert.equal(sharedMarketAudit({
    dossier: 'atlas-dossier-boulder.md', heading: 'Shared edition', scope: 'edition',
  }, read, countries), true)
  assert.equal(sharedMarketAudit({
    dossier: 'atlas-dossier-boulder.md', heading: 'Other edition', scope: 'edition',
  }, read, countries), false)
  assert.equal(sharedMarketAudit({ bundle: 'atlas-paralympics-bundle.json', scope: 'edition' }, read, countries), true)
  assert.throws(() => sharedMarketAudit({ bundle: 'atlas-paralympics-bundle.json', scope: 'event' }, read, countries))
})
