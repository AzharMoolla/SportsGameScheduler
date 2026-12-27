import { fileURLToPath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { inventoryView, withInventory, reviewedRoutes, firstReview, discoverReviews } from './dashboard-inventory.mjs'

const load=part=>JSON.parse(readFileSync(new URL('../../docs/data/atlas-wiki-'+part+'.json',import.meta.url),'utf8'))
const plan=load('research-plan'), base=load('baseline'), recon=load('reconciliation')

test('wiki-v1 counts review units separately from blocked profiles and preserves both match directions',()=>{
  const v=inventoryView(plan,base,recon)
  assert.deepEqual([v.occurrences,v.candidates,v.headings],[2605,2176,134])
  assert.deepEqual([v.routes,v.archive,v.archiveHits,v.wikiHits,v.labels,v.sourceHits],[20,745,347,355,224,121])
  assert.deepEqual([v.ready.length,v.blocked.length,v.requirements.length,v.markets],[128,448,12,40])
  assert.deepEqual([...new Set(v.ready.map(r=>r.type))].map(t=>v.ready.filter(r=>r.type===t).length),[1,105,6,16])
  const html=withInventory('<!--INVENTORY-->',fileURLToPath(new URL('../../',import.meta.url)))
  assert.match(html,/Eligible sport total unknown/)
  assert.match(html,/0 identity reviews accepted/)
  assert.doesNotMatch(html,/576 equivalent|articleUrl|htmlSha256|docs\/data|canonicalSportId|rawHtmlInGit/)
})

test('a duplicate subject, a missing heading or a premature activation blocks rendering',()=>{
  for(const change of [
    p=>{p.reconciliationBatches[1].candidateIds[0]=p.reconciliationBatches[1].candidateIds[1]},
    p=>p.reconciliationBatches.find(b=>b.headingIds).headingIds.pop(),
    p=>{p.conditionalDossierBatches[0].state='ready_offline_review'},
    p=>{p.progress.distinctEligibleSports=2176},
    p=>{p.progress.fullyVerifiedDossiers=1},
    p=>{p.publicGitPublicationEligible=false},
  ]) {
    const p=structuredClone(plan)
    change(p)
    assert.throws(()=>inventoryView(p,base,recon),/Review wiki-v1/)
  }
})

test('batch export discards evidence text and rejects unsafe labels',()=>{
  const p=structuredClone(plan)
  p.reconciliationBatches[0].acceptance='private-marker'
  p.requirements[0].required='private-marker'
  assert.doesNotMatch(JSON.stringify(inventoryView(p,base,recon)),/private-marker/)
  p.conditionalDossierBatches[0].category='</script>'
  assert.throws(()=>inventoryView(p,base,recon),/Review wiki-v1/)
})

test('route receipt closes only APP01 and leaves the frozen queue intact',()=>{
  const raw=readFileSync(new URL('../../docs/data/atlas-wiki-app-crosswalk-review.json',import.meta.url),'utf8')
  const frozen=inventoryView(plan,base,recon)
  const html=withInventory('<!--INVENTORY-->',fileURLToPath(new URL('../../',import.meta.url)))
  const {ready,counts}=reviewedRoutes(raw,plan,frozen,{})
  assert.deepEqual(counts,{routes:20,sport:10,family:8,container:2})
  assert.deepEqual([ready.length,ready[0].id,frozen.ready.length,frozen.ready[0].id],[127,'WIKI-I001',128,'WIKI-APP01'])
  assert.match(html,/1 route review completed · 0 identity reviews accepted · 0 profile reviews accepted/)
  assert.match(html,/href="data\/atlas-wiki-app-crosswalk-review.json"/)
  assert.doesNotMatch(html,/primaryReferences|rejectedIdentitySuggestions|appSourceCommit/)
  assert.throws(()=>reviewedRoutes(raw.replace('route_coverage_reviewed','pending'),plan,frozen,{}),/Review wiki-v1/)
  assert.throws(()=>reviewedRoutes(raw,plan,frozen,{'docs/data/atlas-wiki-baseline.json':'changed'}),/Review wiki-v1/)
})

test('first reviews count occurrences and holds without awarding identity or profile credit',()=>{
  for(const [id,length,occurrences,unresolved,photos] of [['WIKI-I001',25,38,3,1],['WIKI-I002',11,18,1,1],['WIKI-I003',25,44,2,2],['WIKI-I004',2,3,0,1]]){
    const batch=plan.reconciliationBatches.find(b=>b.id===id)
    const receipt=load(id.slice(5).toLowerCase()+'-first-review')
    const hashes=Object.fromEntries(receipt.inputs.map(e=>[e.file,e.sha256]))
    const project=r=>firstReview(r,batch,base,hashes)
    assert.equal(batch.candidateIds.length,length)
    assert.deepEqual(project(receipt),{occurrences,unresolved,photos})
    for(const key of ['completedBatchCredit','acceptedIdentityCredit','researchProfileCredit','publicationEligible','productionEligible','importEligible']){
      assert.throws(()=>project({...receipt,[key]:key.endsWith('Credit')?1:true}),/Review wiki-v1/)
    }
    assert.throws(()=>project({...receipt,records:receipt.records.slice(1)}),/Review wiki-v1/)
    assert.throws(()=>project({...receipt,mediaLeads:[{reuse:'approved'}]}),/Review wiki-v1/)
    const changed=structuredClone(receipt)
    changed.records[0].sourceOccurrences[0]='other'
    assert.throws(()=>project(changed),/Review wiki-v1/)
    for(const fields of [
      {sourceLabel:'Wrong label'},
      {evidenceIds:['missing-source']},
      {existingArchiveCandidateIds:['SP-INVALID']},
      {relatedWikiCandidateIds:['WIKI-unknown']},
      {relatedWikiCandidateIds:[receipt.records[0].candidateId]},
    ]){
      const mismatched=structuredClone(receipt)
      Object.assign(mismatched.records[0],fields)
      assert.throws(()=>project(mismatched),/Review wiki-v1/)
    }
  }
  const html=withInventory('<!--INVENTORY-->',fileURLToPath(new URL('../../',import.meta.url)))
  assert.match(html,/127 open/)
  assert.match(html,/448 blocked/)
  assert.doesNotMatch(html,/pageUrl|sourceOccurrences|evidenceIds|mediaLeads/)
})

test('discover only planned reviews across gaps and reject corrupt or mismatched receipts',t=>{
  const dir=mkdtempSync(join(tmpdir(),'atlas-inventory-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const receipt=load('i001-first-review')
  const hashes=Object.fromEntries(receipt.inputs.map(e=>[e.file,e.sha256]))
  const batch={...plan.reconciliationBatches.find(b=>b.id===receipt.batchId),id:'WIKI-I987'}
  const discover=()=>discoverReviews(dir,{reconciliationBatches:[...plan.reconciliationBatches,batch]},base,hashes)
  const file=join(dir,'atlas-wiki-i987-first-review.json')
  writeFileSync(join(dir,'atlas-wiki-i999-first-review.json'),'invalid outside plan')
  assert.equal(discover().size,0)
  writeFileSync(file,'{')
  assert.throws(discover,/WIKI-I987/)
  writeFileSync(file,JSON.stringify(receipt))
  assert.throws(discover,/WIKI-I987/)
  writeFileSync(file,JSON.stringify({...receipt,batchId:batch.id}))
  assert.deepEqual([...discover()],[[batch.id,{occurrences:38,unresolved:3,photos:1}]])
})
