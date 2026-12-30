import { fileURLToPath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { inventoryView, withInventory, reviewedRoutes, firstReview, discoverReviews, reviewSummary, dossierView } from './dashboard-inventory.mjs'
import { prioritizeDossierWork } from './dashboard-work.mjs'

const load=part=>JSON.parse(readFileSync(new URL('../../docs/data/atlas-wiki-'+part+'.json',import.meta.url),'utf8'))
const plan=load('research-plan'), base=load('baseline'), recon=load('reconciliation')

test('the same evidence queue brings upcoming first reviews and open profiles forward once', () => {
  const draft = (id, label) => ({ candidateId: id, label, dossier: label + '.md' })
  const [soon, later, expired, verified, noEdition] = [
    draft('a', 'Soon'), draft('b', 'Later'), draft('c', 'Expired'), draft('d', 'Verified'), draft('e', 'Other'),
  ]
  const drafts = [soon, later, expired, verified, noEdition]
  const reviews = [{ ...later, state: 'open' }, { ...verified, state: 'verified' }, { ...noEdition, state: 'open' }]
  const editions = [
    { file: expired.dossier, date: '2026-12-15', through: '2026-12-28' },
    { file: 'opening.json', date: '2026-12-29', through: '2027-01-02', receipt: { sportCandidateId: 'a' } },
    { file: 'league.json', date: '2027-01-03', through: '2027-01-03', receipt: { edition: { sports: [
      { candidateId: 'b' }, { candidateId: 'd' },
    ] } } },
    { file: soon.dossier, date: '2027-01-07', through: '2027-01-07' },
  ]
  const queue = prioritizeDossierWork(drafts, reviews, editions, '2026-12-30')
  assert.deepEqual(queue.map(row => [row.candidateId, row.state, row.nextEdition?.file]), [
    ['a', 'awaiting', 'opening.json'], ['b', 'open', 'league.json'], ['e', 'open', undefined],
  ])
})

test('the next edition follows the covered window across a break in fixtures', () => {
  const profile = { candidateId: 'a', label: 'Table Tennis', dossier: 'table-tennis.md' }
  const league = {
    file: 'league.json', date: '2027-01-09', through: '2027-02-21', receipt: { sportCandidateId: 'a' },
    coveredWindows: [{ date: '2027-01-09', through: '2027-01-11' }, { date: '2027-02-20', through: '2027-02-21' }],
  }
  const cup = { file: profile.dossier, date: '2027-01-20', through: '2027-01-20' }
  assert.equal(prioritizeDossierWork([profile], [], [league, cup], '2027-01-10')[0].nextEdition.date, '2027-01-09')
  assert.equal(prioritizeDossierWork([profile], [], [league, cup], '2027-01-12')[0].nextEdition.file, cup.file)
  assert.equal(prioritizeDossierWork([profile], [], [league, cup], '2027-01-21')[0].nextEdition.date, '2027-02-20')
  assert.deepEqual(prioritizeDossierWork([profile], [], [league, cup], '2027-02-22'), [])
})

test('the public tracker offers one ordered queue with a first-review link for every open entry',()=>{
  const root=fileURLToPath(new URL('../../',import.meta.url))
  const template=readFileSync(new URL('dashboard.template.html',import.meta.url),'utf8')
  const html=withInventory(template,root)
  const work=html.slice(html.indexOf('<section id="work"'),html.indexOf('<details id="atlasRecords"'))
  const scope=load('accepted-research-identities')
  const nested=load('nested-scope-review')
  const holds=load('followup-holds')
  const reused=scope.counts.sameScopeWikiCandidateLinks+
    load('standalone-sport-review').records.filter(row=>row.candidateId!==row.acceptedTargetCandidateId).length
  const remaining=base.candidates.length-scope.records.length-nested.records.length-holds.records.length-reused
  const entries = [...work.matchAll(/<details><summary>See [^<]+ entries and their first reviews<\/summary>([\s\S]*?)<\/details>/g)]
    .map(match=>match[1]).join('')
  assert.equal([...entries.matchAll(/href="data\/atlas-wiki-i\d{3}-first-review\.json"/g)].length,remaining)
  assert.match(work,/<ol class="workQueue">\s*<li><strong>Check live jobs/)
  assert.match(work,/Verify draft profiles for release/)
  assert.doesNotMatch(work,/Objective register|Original workstreams/)
  assert.match(html,/<details id="atlasRecords" class="panel">/)
})

test('wiki-v1 counts review units separately from blocked profiles and preserves both match directions',()=>{
  const v=inventoryView(plan,base,recon)
  assert.deepEqual([v.occurrences,v.candidates,v.headings],[2605,2176,134])
  assert.deepEqual([v.routes,v.archive,v.archiveHits,v.wikiHits,v.labels,v.sourceHits],[20,745,347,355,224,121])
  assert.deepEqual([v.ready.length,v.blocked.length,v.requirements.length,v.markets],[128,448,12,40])
  assert.deepEqual([...new Set(v.ready.map(r=>r.type))].map(t=>v.ready.filter(r=>r.type===t).length),[1,105,6,16])
  const html=withInventory('<!--INVENTORY-->',fileURLToPath(new URL('../../',import.meta.url)))
  assert.match(html,/Eligible sport total unknown/)
  assert.match(html,/Accepted research identities/)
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
  assert.match(html,/1 route review completed · 127 of 127 first reviews recorded/)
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
  assert.doesNotMatch(html,/127 open|448 blocked/)
  assert.match(html,/448<\/b> Planned packs/)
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

test('provisional decisions cover the frozen batches and cannot grant production credit',()=>{
  const heading=load('heading-review'), archive=load('archive-difference-review'), cross=load('cross-batch-review')
  const hashes=Object.fromEntries(heading.inputs.map(i=>[i.file,i.sha256]))
  const reviews=new Set(plan.reconciliationBatches.filter(b=>b.candidateIds).map(b=>b.id))
  const render=changes=>reviewSummary({heading,archive,cross,...changes},plan,base,hashes,reviews)
  const result=render({})
  assert.equal(result.batches.size,22)
  assert.deepEqual(result.differences,archive.counts)
  assert.equal(Object.keys(result.differences).length,7)
  assert.equal(Object.values(result.relationships).reduce((a,b)=>a+b),cross.relationships.length)
  assert.equal(result.acceptedCount,0)
  assert.throws(()=>render({heading:{...heading,completedBatchCredit:1}}))
  assert.throws(()=>render({archive:{...archive,counts:{}}}))
  assert.throws(()=>render({cross:{...cross,productionEligible:true}}))
  const missing=structuredClone(archive)
  missing.batches[0].rows[0].archiveId='unknown'
  assert.throws(()=>render({archive:missing}))
  const c=base.candidates.find(c=>c.id===plan.reconciliationBatches[1].candidateIds[0])
  const record={candidateId:c.id,occurrenceIds:c.occurrences.map(o=>o.occurrenceId),canonicalSportId:null,
    firstReview:'data/atlas-wiki-i001-first-review.json',acceptedFor:'research_profiling',
    dossier:'draft.md',dossierEvidenceState:'draft_reviewed_scope_gaps_open'}
  const accepted={...heading,stage:'accepted_research_identity_subset',records:[record],
    counts:{acceptedResearchIdentities:1,dossiersWithStagedEvidence:1,fullyVerifiedDossiers:0}}
  assert.equal(render({accepted}).acceptedCount,1)
  assert.equal(render({accepted}).staged,1)
  for(const change of [{canonicalSportId:'live'},{acceptedFor:'publication'},{occurrenceIds:[]}]){
    assert.throws(()=>render({accepted:{...accepted,records:[{...record,...change}]}}))
  }
  assert.throws(()=>render({accepted:{...accepted,records:[record,record]}}))
})

test('dossier packs project admitted subjects only and reject missing or unsafe draft links',()=>{
  const [a,b]=plan.conditionalDossierBatches
  const subject=(pack,i,dossier)=>({candidateId:pack.candidateIds[i],plannedDossierBatchId:pack.id,label:'Subject '+i,dossier})
  const file='atlas-dossier-example.md'
  const render=(records)=>dossierView(plan,{records,counts:{fullyVerifiedDossiers:0}},new Set([file]))
  const {rows,counts}=render([subject(a,0,file),subject(b,0,null)])
  assert.deepEqual(rows.map(r=>[r.id,r.pending,r.drafts]),[[b.id,1,[null]],[a.id,0,[file]]])
  assert.equal(counts.packsWithoutAdmittedSubjects,446)
  assert.equal(counts.packsWithDraftWork,1)
  assert.equal(counts.packsWithAllCurrentAdmissionsDrafted,1)
  for(const path of ['../'+file,'atlas-dossier-missing.md','https://example.com/x.md']){
    assert.throws(()=>render([subject(a,0,path)]))
  }
  assert.throws(()=>render([{...subject(a,0,null),plannedDossierBatchId:b.id}]))
  assert.throws(()=>render([subject(a,0,file),subject(b,0,file)]), /same dossier/)
})
