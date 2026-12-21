import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {groupOccurrences,matchLabels,normalizeLabel} from './wiki-inventory.mjs'

test('plain labels keep contextual identity and ruleset qualifiers are not erased',()=>{
  const rows=['Dance','Skating'].map(section=>({label:'Standard',sectionPath:[section],listParents:[],links:[]}))
  assert.equal(groupOccurrences(rows).length,2)
  assert.notEqual(normalizeLabel('Rugby union'),normalizeLabel('Rugby league'))
  assert.notEqual(normalizeLabel('Hockey'),normalizeLabel('Ice hockey'))
})

test('baseline partition and research plan preserve every source item without awarding completion',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../../docs/data/'+name,import.meta.url),'utf8'))
  const baseline=read('atlas-wiki-baseline.json'),plan=read('atlas-wiki-research-plan.json')
  const ids=baseline.candidates.map(c=>c.id)
  const scheduled=plan.reconciliationBatches.filter(b=>b.kind==='inventory_identity_and_reuse').flatMap(b=>b.candidateIds)
  assert.equal(new Set(ids).size,ids.length)
  assert.deepEqual([...scheduled].sort(),[...ids].sort())
  assert.equal(new Set(scheduled).size,scheduled.length)
  assert.equal(baseline.candidates.flatMap(c=>c.occurrences).length,baseline.extraction.listOccurrences)
  for(const title of ['Cricket','Baseball','Banana Ball','Tennis','Badminton'])assert.ok(baseline.candidates.some(c=>c.articleTitle===title),title)
  assert.equal(plan.inventoryHeadings.length,baseline.headings.length)
  const headingIds=plan.reconciliationBatches.filter(b=>b.kind==='heading_only_scope_review').flatMap(b=>b.headingIds)
  assert.deepEqual([...headingIds].sort(),plan.inventoryHeadings.map(h=>h.id).sort())
  for(const input of plan.inputs){
    const bytes=readFileSync(new URL('../../'+input.file,import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),input.sha256)
  }
  assert.equal(plan.progress.distinctEligibleSports,null)
  assert.equal(plan.progress.completedBatchCount,0)
  assert.ok(plan.conditionalDossierBatches.every(b=>b.state==='blocked_identity_and_reuse_review'))
  assert.ok(plan.viewingMarkets.initialCountryCodes.includes('NG'))
})
