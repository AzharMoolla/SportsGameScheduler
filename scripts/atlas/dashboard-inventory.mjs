import { candidateProgress, profileQueue } from './wiki-queue.mjs'
import { renderWorkQueue } from './dashboard-work.mjs'
import { dossierReleaseQueue } from './dossier-review.mjs'
import { audienceCohortRanks } from './audience-cohort-ranks.mjs'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const facets = {
  identity:'Names, aliases and formats', overview_history:'Overview and history',
  rules_regulations:'Rules and regulations', learning:'Terminology, positions and equipment',
  competitions:'Competitions', calendars:'Schedules and dates', venues:'Venues',
  people_trophies:'Athletes and trophies', viewing:'Regional viewing', popularity:'Popularity',
  media:'Photo references and permissions', connections:'Related sports'
}
const kinds = {
  app_family_and_container_crosswalk:['App routes','routeIds','Compare sport families and schedule containers. Preserve existing route IDs.'],
  inventory_identity_and_reuse:['Candidate identities','candidateIds','Check every occurrence and linked subject. Flag aliases, splits and reusable evidence.'],
  heading_only_scope_review:['Section headings','headingIds','Check whether a heading names a separate sport or groups other entries.'],
  existing_archive_difference_review:['Archive differences','archiveIds','Check spelling, aliases and disciplines before proposing an extension.'],
  dossier:['Provisional profiles','candidateIds','Wait for identity review, admission and evidence reuse checks. Merge duplicate subjects first.']
}
function check(ok) {
  if(!ok)throw Error('Review wiki-v1 scope or changed acceptance states before rebuilding the tracker')
}
function label(value) {
  check(typeof value==='string' && value.length>0 && value.length<=90 && !/[<>@:\\]|\/\/|www\.|[\u0000-\u001f]/i.test(value))
  return value
}
export function inventoryView(plan,base,recon) {
  const p=plan.progress, c=recon.counts
  check([plan,base,recon].every(d=>d.schemaVersion===1 && d.scopeVersion==='wiki-v1' && d.publicGitPublicationEligible===true))
  check(base.source.revision==='1392518512' && plan.source.revision===base.source.revision)
  check(p.distinctEligibleSports===null && p.identityReviewsAccepted===0 && p.dossierReviewsAccepted===0 &&
    p.fullyVerifiedDossiers===0 && p.completedBatchCount===0 && p.batchDefinitionsAreDistinctSports===false)
  check(base.candidates.length===p.sourceReviewCandidates && base.candidates.reduce((n,r)=>n+r.occurrences.length,0)===p.sourceListOccurrences)
  check(base.headings.length===plan.inventoryHeadings.length && plan.inventoryHeadings.length===p.headingContexts && base.headings.every((h,i)=>h.label===plan.inventoryHeadings[i]?.label) && base.headings.length===p.headingContexts)
  const matches=rows=>rows.filter(r=>r.wikiCandidateIds.length).length
  const archiveHits=matches(recon.archiveCandidates), sourceHits=matches(recon.sourceEvidenceLabels)
  const wikiHits=base.candidates.filter(r=>r.existingArchiveIds.length).length
  check(recon.appRoutes.length===c.appRoutes && recon.archiveCandidates.length===c.archiveCandidates &&
    archiveHits===c.archiveWithExactWikiCandidate && c.archiveCandidates-archiveHits===c.archiveWithoutExactWikiCandidate &&
    wikiHits===c.wikiCandidatesWithExactArchiveLabel && base.candidates.length-wikiHits===c.wikiCandidatesWithoutExactArchiveLabel &&
    sourceHits===c.sourceRegistryLabelsWithExactWikiCandidate && recon.sourceEvidenceLabels.length===c.sourceRegistryLabels)
  const markets=plan.viewingMarkets, codes=markets.initialCountryCodes
  const union=new Set([...markets.g20CountryCodes,...markets.existingSupportedCatalogueCodes])
  check(union.size===codes.length && new Set(codes).size===codes.length && codes.every(code=>union.has(code)&&/^[A-Z]{2}$/.test(code)))
  const subjects=[recon.appRoutes,base.candidates,plan.inventoryHeadings,recon.archiveCandidates.filter(r=>!r.wikiCandidateIds.length),base.candidates]
  const lookup=subjects.map(rows=>new Map(rows.map(r=>[r.id,label(r.label)])))
  const used=lookup.map(()=>new Set()), ids=new Set()
  function batch(row,blocked) {
    const kind=blocked?'dossier':row.kind
    const index=Object.keys(kinds).indexOf(kind)
    check(index>=0 && typeof row.id==='string' && (blocked||index!==4) && /^WIKI-(APP\d{2}|(?:HR|I|X|D)\d{3})$/.test(row.id) && !ids.has(row.id))
    ids.add(row.id)
    check(row.state===(blocked?'blocked_identity_and_reuse_review':'ready_offline_review') && row.earnedPoints===0)
    const [type,key,reason]=kinds[kind]
    const names=row[key].map(id=>{
      check(lookup[index].has(id)&&!used[index].has(id))
      used[index].add(id)
      return lookup[index].get(id)
    })
    check(names.length>0)
    return {id:row.id,type,category:row.category?label(row.category):type,names,reason}
  }
  const ready=plan.reconciliationBatches.map(row=>batch(row,false))
  const blocked=plan.conditionalDossierBatches.map(row=>batch(row,true))
  check(ready.length===p.reconciliationBatchDefinitions && blocked.length===p.conditionalDossierBatchDefinitions)
  check(used.every((s,i)=>s.size===subjects[i].length))
  const requirements=plan.requirements.map(r=>facets[r.id])
  check(requirements.length===12 && requirements.every(t=>typeof t==='string') && new Set(requirements).size===12)
  return {ready,blocked,requirements,markets:codes.length,occurrences:p.sourceListOccurrences,
    candidates:base.candidates.length,headings:base.headings.length,routes:recon.appRoutes.length,
    archive:recon.archiveCandidates.length,archiveHits,sourceHits,labels:recon.sourceEvidenceLabels.length,wikiHits}
}

// The signed-off route review advances only the working queue. Keep the frozen plan immutable.
const digest=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex')

export function reviewedRoutes(raw, plan, view, inputs) {
  check(digest(raw)==='c0e480dbbe6953f146c6e767798490af86ff1bb5309a26c9c2c2f9509d89b48b')
  const receipt=JSON.parse(raw)
  check(receipt.batchId==='WIKI-APP01' && receipt.scopeVersion===plan.scopeVersion &&
    receipt.sourceRevision===plan.source.revision && receipt.publicGitPublicationEligible===true &&
    receipt.stage==='route_coverage_reviewed' && receipt.inventoryIdentityCompletionCredit===0 &&
    receipt.researchProfileCredit===0)
  for(const [file,hash] of Object.entries(inputs))check(receipt.evidence.some(e=>e.file===file && e.sha256===hash))
  const routeIds=plan.reconciliationBatches.find(b=>b.id===receipt.batchId)?.routeIds
  const records=new Map(receipt.records.map(r=>[r.routeId,r.scope]))
  check(routeIds?.length===view.routes && records.size===view.routes && routeIds.every(id=>records.has(id)))
  const ready=view.ready.filter(row=>row.id!==receipt.batchId)
  check(ready.length===view.ready.length-1 && ready[0]?.id==='WIKI-I001')
  return {ready,counts:receipt.counts}
}

// A first review records evidence only. Keep these batches in the open queue.
export function firstReview(receipt,batch,base,inputs) {
  check(receipt.schemaVersion===1 && receipt.scopeVersion===base.scopeVersion &&
    receipt.sourceRevision===base.source.revision && receipt.batchId===batch.id &&
    receipt.stage==='provisional_first_review' && receipt.publicGitPublicationEligible===true &&
    receipt.productionEligible===false && receipt.importEligible===false && receipt.publicationEligible===false &&
    receipt.completedBatchCredit===0 && receipt.acceptedIdentityCredit===0 && receipt.researchProfileCredit===0)
  for(const part of ['baseline','research-plan']){
    const file='docs/data/atlas-wiki-'+part+'.json'
    check(receipt.inputs.some(e=>e.file===file && e.sha256===inputs[file]))
  }
  const remaining=new Set(batch.candidateIds)
  let occurrences=0,unresolved=0
  for(const record of receipt.records){
    check(remaining.delete(record.candidateId) && record.canonicalSportId===null)
    const candidate=base.candidates.find(c=>c.id===record.candidateId)
    check(record.sourceLabel===candidate.label)
    check(Array.isArray(record.evidenceIds) && record.evidenceIds.every(id=>
      Object.hasOwn(receipt.sources,id) && /^https:\/\//.test(receipt.sources[id])))
    const archiveIds=new Set(record.existingArchiveCandidateIds)
    check(archiveIds.size===record.existingArchiveCandidateIds.length &&
      archiveIds.size===candidate.existingArchiveIds.length &&
      candidate.existingArchiveIds.every(id=>archiveIds.has(id)))
    if(record.relatedWikiCandidateIds!==undefined){
      check(Array.isArray(record.relatedWikiCandidateIds) &&
        new Set(record.relatedWikiCandidateIds).size===record.relatedWikiCandidateIds.length &&
        record.relatedWikiCandidateIds.every(id=>id!==candidate.id && base.candidates.some(row=>row.id===id)))
    }
    const ids=new Set(record.sourceOccurrences)
    check(ids.size===record.sourceOccurrences.length && ids.size===candidate.occurrences.length &&
      candidate.occurrences.every(o=>ids.has(o.occurrenceId)))
    occurrences+=ids.size
    if(['scope_hold','split_required'].includes(record.decision))unresolved++
    else check(['family_context','context_candidate','discipline_candidate','format_candidate','sport_candidate'].includes(record.decision))
  }
  check(!remaining.size && receipt.mediaLeads.every(m=>m.reuse==='permission_unverified'))
  return {occurrences,unresolved,photos:receipt.mediaLeads.length}
}

export function discoverReviews(directory,plan,base,inputs) {
  const files=new Set(readdirSync(directory))
  const reviews=new Map()
  for(const batch of plan.reconciliationBatches){
    if(batch.kind!=='inventory_identity_and_reuse')continue
    check(/^WIKI-I[0-9]{3}$/.test(batch.id))
    const file='atlas-wiki-'+batch.id.slice(5).toLowerCase()+'-first-review.json'
    if(!files.has(file))continue
    try{
      const receipt=JSON.parse(readFileSync(resolve(directory,file),'utf8'))
      reviews.set(batch.id,firstReview(receipt,batch,base,inputs))
    }catch{
      throw new Error('Invalid or unreadable first review for '+batch.id+' in '+file)
    }
  }
  return reviews
}

const headingsMap={
  classification:'Classification',sport_or_discipline_scope:'Sport or discipline',governed_family:'Governed family',
  editorial_remainder:'Editorial grouping',compound_or_ambiguous_scope:'Compound or ambiguous scope'
}
const archiveMap={
  spelling_alias_candidate:'Possible spelling variant',alias_candidate:'Possible alias',related_scope:'Related scope',
  homonym_risk:'Possible homonym',outside_baseline_lead:'Outside baseline',archive_quality_hold:'Archive quality hold',
  distinct_from_candidate:'Distinct from candidate'
}
const relationMap={
  repeated_scope:'Repeated scope',alias_candidate:'Possible alias',related_scope:'Related scope',
  equipment_context:'Equipment context',distinct_fiction_reference:'Fiction reference',heading_context:'Heading context',
  unresolved_homonym:'Unresolved homonym'
}

export function reviewSummary({heading,archive,cross,accepted},plan,base,inputs,reviews){
  function validate(data,stage){
    check(data.schemaVersion===1 && data.scopeVersion===plan.scopeVersion && data.sourceRevision===base.source.revision &&
      data.stage===stage && data.publicGitPublicationEligible===true && data.productionEligible===false &&
      data.importEligible===false && data.publicationEligible===false)
    for(const part of ['baseline','research-plan']){
      const file='docs/data/atlas-wiki-'+part+'.json'
      check(inputs[file] && data.inputs.some(i=>i.file===file && i.sha256===inputs[file]))
    }
    if(stage!=='accepted_research_identity_subset')
      check(data.completedBatchCredit===0 && data.acceptedIdentityCredit===0 && data.researchProfileCredit===0)
  }
  validate(heading,'heading_scope_first_review')
  validate(archive,'archive_difference_first_review')
  validate(cross,'cross_batch_scope_first_review')
  const batches=new Map(), origins=new Map()
  for(const b of plan.reconciliationBatches)
    if(reviews.has(b.id))for(const id of b.candidateIds)origins.set(id,'atlas-wiki-'+b.id.slice(5).toLowerCase()+'-first-review.json')
  function aggregate(data,key,labels){
    const groups=plan.reconciliationBatches.filter(b=>b[key])
    check(groups.length===data.batchCount && groups.length===data.batches.length)
    const counts={}
    for(const group of groups){
      const batch=data.batches.find(b=>b.batchId===group.id)
      check(batch && batch.rows.length===group[key].length)
      const byId=new Map()
      for(const row of batch.rows){
        const isArchive=key==='archiveIds'
        const kind=isArchive?row.kind:row.disposition
        check(Object.hasOwn(labels,kind))
        if(isArchive)check(row.canonicalSportId===null)
        byId.set(isArchive?row.archiveId:row.id,labels[kind])
        counts[kind]=(counts[kind]||0)+1
      }
      const statuses=group[key].map(id=>byId.get(id))
      check(statuses.every(Boolean))
      batches.set(group.id,statuses)
    }
    if(key==='archiveIds')check(Object.keys(data.counts).length===Object.keys(counts).length &&
      Object.entries(counts).every(([k,n])=>data.counts[k]===n))
    return counts
  }
  const headings=aggregate(heading,'headingIds',headingsMap)
  const differences=aggregate(archive,'archiveIds',archiveMap)
  const total=counts=>Object.values(counts).reduce((a,b)=>a+b,0)
  check(total(headings)===heading.headingCount && total(differences)===archive.archiveCount)
  const relationships={}
  for(const {kind,subjects} of cross.relationships){
    check(Object.hasOwn(relationMap,kind) && subjects.length>=2 &&
      subjects.every(s=>origins.has(s.candidateId) && origins.get(s.candidateId)===s.receipt))
    relationships[kind]=(relationships[kind]||0)+1
  }
  const identities=new Set()
  let staged=0
  if(accepted!==undefined){
    validate(accepted,'accepted_research_identity_subset')
    for(const r of accepted.records){
      const candidate=base.candidates.find(c=>c.id===r.candidateId)
      check(candidate && !identities.has(candidate.id) && r.acceptedFor==='research_profiling' &&
        r.canonicalSportId===null && origins.has(candidate.id) && r.firstReview==='data/'+origins.get(candidate.id) &&
        r.occurrenceIds.length===candidate.occurrences.length && candidate.occurrences.every(o=>r.occurrenceIds.includes(o.occurrenceId)))
      identities.add(candidate.id)
      if(r.dossierEvidenceState==='draft_reviewed_scope_gaps_open' && r.dossier)staged++
      else check(r.dossierEvidenceState==='pending' && r.dossier===null)
    }
    check(accepted.counts.acceptedResearchIdentities===identities.size &&
      accepted.counts.dossiersWithStagedEvidence===staged)
  }
  return {batches,headings,differences,relationships,acceptedCount:identities.size,staged}
}

function breakdown(title,counts,labels,file){
  const rows=Object.entries(counts).map(([key,n])=>'<li>'+labels[key]+' · '+n+'</li>').join('')
  return '<details><summary>'+title+'</summary><ul class="facetList">'+rows+'</ul><p><a href="data/atlas-wiki-'+file+'-review.json">Open '+file.replaceAll('-',' ')+' receipt (JSON)</a></p></details>'
}

export function dossierView(plan,accepted,files){
  const {counts,packs}=profileQueue(plan,accepted)
  const rows=packs.filter(p=>p.subjects.length).map(pack=>{
    const drafts=pack.subjects.map(s=>{
      if(s.dossier===null)return null
      check(typeof s.dossier==='string' && /^atlas-dossier-[a-z0-9-]+\.md$/.test(s.dossier) && files.has(s.dossier))
      return s.dossier
    })
    return {id:pack.id,category:label(pack.category),names:pack.subjects.map(s=>label(s.label)),drafts,pending:pack.pending}
  })
  rows.sort((a,b)=>Number(!a.pending)-Number(!b.pending))
  return {counts,rows}
}

export function withInventory(template,root) {
  const inputs={}
  const read=part=>{
    const file='docs/data/atlas-wiki-'+part+'.json'
    const raw=readFileSync(resolve(root,file),'utf8')
    inputs[file]=digest(raw)
    return JSON.parse(raw)
  }
  const plan=read('research-plan')
  const base=read('baseline')
  const view=inventoryView(plan,base,read('reconciliation'))
  const raw=readFileSync(resolve(root,'docs/data/atlas-wiki-app-crosswalk-review.json'),'utf8')
  const {ready,counts}=reviewedRoutes(raw,plan,view,inputs)
  const reviews=discoverReviews(resolve(root,'docs/data'),plan,base,inputs)
  for(const row of ready)if(reviews.has(row.id))row.review=reviews.get(row.id)
  const hasAccepted=readdirSync(resolve(root,'docs/data')).includes('atlas-wiki-accepted-research-identities.json')
  const heading=read('heading-review'), difference=read('archive-difference-review'), cross=read('cross-batch-review')
  const accepted=hasAccepted?read('accepted-research-identities'):undefined
  const summary=reviewSummary({heading,archive:difference,cross,accepted},plan,base,inputs,reviews)
  const {counts:q,rows:packs}=accepted?dossierView(plan,accepted,new Set(readdirSync(resolve(root,'docs')))):{rows:[]}
  const holds=accepted?read('followup-holds').records:[]
  const release=accepted?dossierReleaseQueue(plan,accepted,file=>readFileSync(resolve(root,'docs',file),'utf8')):undefined
  const audience=audienceCohortRanks(JSON.parse(readFileSync(resolve(root,'docs/data/atlas-popularity.json'),'utf8')))
  const scope=accepted && candidateProgress(base, [...reviews.keys()].map(id=>read(id.slice(5).toLowerCase()+'-first-review')),
    accepted, read('standalone-sport-review'), read('nested-scope-review'), 'first_review_only', holds)
  const recorded=reviews.size+summary.batches.size
  for(const row of ready)if(summary.batches.has(row.id))row.statuses=summary.batches.get(row.id)
  const reviewed=ready.filter(row=>row.review)
  if(accepted){
    const admitted=new Map(accepted.records.map(r=>[r.candidateId,r.plannedDossierBatchId]))
    const planned=new Map(plan.reconciliationBatches.map(b=>[b.id,b]))
    for(const row of reviewed)row.admissions=planned.get(row.id).candidateIds.map(id=>admitted.get(id)||null)
  }
  const num=n=>n.toLocaleString('en-US')
  const {requirements,markets,occurrences,candidates,headings,routes,archive,archiveHits,sourceHits,labels,wikiHits}=view
  const payload=JSON.stringify([ready,packs]).replaceAll('<','\\u003c')
  const html=`<section id="inventory" aria-labelledby="inventoryTitle">
  <div class="sectionhead"><h2 id="inventoryTitle">Release inventory</h2><span class="note">wiki-v1 · Frozen Wikipedia list · Revision 1392518512</span></div>
  <div class="panel">
    <div class="activityBand">
      <div><b>${num(reviewed.reduce((n,r)=>n+r.names.length,0))} / ${num(candidates)}</b> Candidates reviewed once<small>${reviews.size} batches · ${num(reviewed.reduce((n,r)=>n+r.review.occurrences,0))} of ${num(occurrences)} list entries</small></div>
      <div><b>${hasAccepted?summary.acceptedCount:'—'}</b> Accepted research identities<small>${hasAccepted?summary.staged+' with draft dossier evidence':'Awaiting research identity receipt'}</small></div>
      <div><b>${release?.summary.fullyVerified??0}</b> Verified sport profiles<small>0 production IDs approved · Eligible sport total unknown</small></div>
    </div>
    ${scope?'<p>'+num(scope.stages.firstReviewOnly)+' first review only · '+num(scope.stages.followupUnresolved)+' unresolved after follow-up · '+num(scope.stages.reusesAdmittedProfile)+' reuse a profile · '+num(scope.stages.retainedWithinParentScope)+' retained under a parent. <a href="data/atlas-wiki-followup-holds.json">Open follow-up holds</a></p>':''}
    <p>First reviews flag possible aliases, related sports and unresolved cases. Acceptance for research allows a draft profile. Publication needs a separate review.</p>
${hasAccepted?'<p><a href="data/atlas-wiki-accepted-research-identities.json">Open research identity receipt (JSON)</a></p>':''}
    ${breakdown(headings+' headings · '+heading.batchCount+' provisional batches',summary.headings,headingsMap,'heading')}
    ${breakdown(difference.archiveCount+' archive differences · '+difference.batchCount+' provisional batches',summary.differences,archiveMap,'archive-difference')}
    ${breakdown(cross.relationships.length+' cross-batch decisions · Provisional',summary.relationships,relationMap,'cross-batch')}
    <details><summary>Existing records · ${routes} app routes retained</summary>
      <p>Exact names help locate evidence. A match cannot establish a complete profile, and a different spelling can hide an existing sport.</p>
      <ul><li>Archive · ${archiveHits} of ${archive} labels match a candidate, ${archive-archiveHits} have a provisional comparison.</li>
      <li>List · ${wikiHits} of ${num(candidates)} candidates match an archive label, ${num(candidates-wikiHits)} have no exact match.</li>
      <li>Source registry · ${sourceHits} of ${labels} labels match a candidate.</li></ul>
    </details>
    <details><summary>Profile requirements · ${requirements.length} topics · ${markets} initial viewing markets</summary>
      <ul class="facetList">${requirements.map(t=>'<li>'+t+'</li>').join('')}</ul>
      <p>The initial markets combine G20 countries and existing catalogue countries. Listing a provider does not verify viewing rights.</p>
    </details>
    <p class="note">Source · Wikipedia contributors, <a href="https://en.wikipedia.org/w/index.php?oldid=1392518512&amp;title=List_of_sports">List of sports</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Names grouped for review.</p>
  </div>
  <div class="sectionhead" id="batches"><h2>Research records</h2><span class="note">1 route review completed · ${recorded} of ${ready.length} first reviews recorded</span></div>
  <div class="panel">
    <details id="routeReceipt"><summary>WIKI-APP01 · Complete · ${counts.routes} of ${routes} routes reviewed</summary>
      <p>${counts.sport} individual sport routes · ${counts.family} grouped routes · ${counts.container} containers</p>
      <p>This closes one of the ${view.ready.length} inventory batches. Candidate identities and sport profiles require their own reviews.</p>
      <p><a href="data/atlas-wiki-app-crosswalk-review.json">Open WIKI-APP01 review receipt (JSON)</a></p>
    </details>
    <div class="queueSwitch"><button aria-pressed="true">First reviews · ${recorded} / ${ready.length}</button><button aria-pressed="false">Dossier packs · ${q?q.packsWithDraftWork+' need drafts':'Awaiting receipt'}</button></div>
    <p id="queueHint"></p>
    <div id="packStats" hidden>${q?`<div class="activityBand">
      <div><b>${q.subjectsWithoutDrafts}</b> Subjects awaiting drafts<small>${summary.staged} drafts across ${q.acceptedSubjects} admitted subjects</small></div>
      <div><b>${q.packsWithDraftWork}</b> Packs needing drafts<small>${q.packsWithAllCurrentAdmissionsDrafted} have drafts for every current admission</small></div>
      <div><b>${q.conditionalPacks}</b> Planned packs<small>${q.packsWithoutAdmittedSubjects} have no admissions yet and stay off the list</small></div>
    </div>`:''}</div>
    <div class="activityFilters"><input type="search" aria-label="Find a batch" placeholder="Sport, status or batch ID"><select aria-label="Filter batches"></select><select hidden id="draftFilter" aria-label="Dossier status"><option value="">All admitted packs</option><option value="pending">Needs drafts</option><option value="drafts">Contains drafts</option><option value="done">All current subjects drafted</option></select><button class="btn secondary" id="queueReset">Clear</button></div>
    <div id="batchRows"></div>
    <div class="queuePages"><span role="status"></span><button class="btn secondary">Previous</button><button class="btn secondary">Next</button></div>
  </div>
  <nav class="scopeNav" aria-label="Supporting records"><a href="#research">Earlier follow-ups ↓</a><a href="#programme">Programme ↓</a><a href="#surveys">Coverage ↓</a><a href="#history">Activity history ↓</a></nav>
  </section><script>(${mountInventory.toString()})(${payload})</script>`
  return template.replace('<!--INVENTORY-->',()=>html)
    .replace('<!--WORK-->',()=>scope?renderWorkQueue(scope,accepted,holds,release,plan,new Date().toISOString().slice(0,10),audience.cohorts.length):'')
}


function mountInventory(queues) {
  const panel=document.getElementById('inventory')
  const [review,profiles]=panel.querySelectorAll('.queueSwitch button')
  const [prev,next]=panel.querySelectorAll('.queuePages button')
  const input=panel.querySelector('input'), filter=panel.querySelector('select')
  const list=panel.querySelector('#batchRows'), pageSize=6
  const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  const draftFilter=panel.querySelector('#draftFilter')
  function matchesDraft(row){
    if(!mode || !draftFilter.value)return true
    if(draftFilter.value==='pending')return row.pending>0
    if(draftFilter.value==='drafts')return row.drafts.some(Boolean)
    return row.pending===0
  }
  const nextReview=queues[0].find(row=>/^WIKI-I[0-9]{3}$/.test(row.id) && !row.review)
  let mode=0,page=0
  function render() {
    const query=key(input.value.trim())
    const matches=queues[mode].filter(r=>matchesDraft(r)&&(!filter.value||filter.value===(mode?r.category:r.type))&&
      key([r.id,r.category,r.type,...r.names,...(r.statuses||[])].join(' ')).includes(query))
    const start=page*pageSize
    list.replaceChildren()
    for(const row of matches.slice(start,start+pageSize)){
      const item=document.createElement('details')
      const summary=document.createElement('summary')
      for(const value of [row.id,row.category,mode?(row.pending?row.pending+' pending':'Drafted'):row.names.length+' '+(row.review?'candidates':row.names.length===1?'item':'items')]){
        const span=document.createElement('span')
        span.textContent=value
        summary.append(span)
      }
      const instruction=document.createElement('p'),names=document.createElement('p')
      instruction.textContent=row.reason
      if(row.drafts){
        instruction.textContent=(row.names.length-row.pending)+' of '+row.names.length+' admitted subjects drafted. Verification pending.'
        for(const [index,name] of row.names.entries()){
          const file=row.drafts[index]
          const line=document.createElement(file?'a':'span')
          if(file)line.href=file
          line.textContent=name+(file?' · Open draft (Markdown)':' · Needs draft')
          names.append(line,document.createElement('br'))
        }
      }else if(row.statuses){
        const status=document.createElement('small')
        status.className='firstReview'
        status.textContent='Provisional review recorded'
        summary.children[1].append(status)
        const link=document.createElement('a')
        link.href='data/atlas-wiki-'+(row.id.startsWith('WIKI-HR')?'heading':'archive-difference')+'-review.json'
        link.textContent='Open review receipt (JSON)'
        instruction.append(' ',link)
        for(const [index,name] of row.names.entries()){
          const line=document.createElement('span')
          line.textContent=name+' — '+row.statuses[index]
          names.append(line,document.createElement('br'))
        }
      }else if(row.admissions){
        const count=row.admissions.filter(Boolean).length
        instruction.textContent=count+' of '+row.names.length+' accepted for research since first review.'
        for(const [index,name] of row.names.entries()){
          const pack=row.admissions[index]
          names.append(name+(pack?' · Accepted for research · '+pack:' · No admission recorded'),document.createElement('br'))
        }
      }else names.textContent=row.names.join(' · ')
      item.append(summary,instruction,names)
      if(row.review){
        const {occurrences,unresolved,photos}=row.review
        const status=document.createElement('small')
        status.className='firstReview'
        status.textContent='First review recorded · '+occurrences+' list occurrences · '+unresolved+' unresolved at first review'
        summary.children[1].append(status)
        const note=document.createElement('p')
        const link=document.createElement('a')
        link.href='data/atlas-wiki-'+row.id.slice(5).toLowerCase()+'-first-review.json'
        link.textContent='Open '+row.id+' receipt (JSON)'
        note.append(link)
        item.append(note)
        const media=document.createElement('small')
        media.className='reviewMedia'
        media.textContent=photos+' photo lead'+(photos===1?'':'s')+' · Permission unverified'
        summary.children[1].append(media)
      }
      list.append(item)
    }
    if(!matches.length)list.textContent='No matching batches. Try a shorter name or clear the filter.'
    panel.querySelector('[role=status]').textContent=matches.length?
      (start+1)+'–'+Math.min(start+pageSize,matches.length)+' of '+matches.length:'0 matches'
    prev.disabled=page===0
    next.disabled=start+pageSize>=matches.length
  }
  function reset(){page=0;render()}
  function selectMode(i){
    mode=i
    review.setAttribute('aria-pressed',String(!i))
    profiles.setAttribute('aria-pressed',String(Boolean(i)))
    draftFilter.hidden=!i
    draftFilter.value=''
    panel.querySelector('#packStats').hidden=!i
    panel.querySelector('#queueHint').textContent=i?
      'Only admitted research subjects appear here. Expand a pack to see pending subjects and open draft evidence.':
      !nextReview ? 'First reviews flag issues for later identity decisions. Expand a batch to see the original findings.' :
      `Next first review · ${nextReview.id} · ${nextReview.category}. Batches with a first review still need identity decisions. Expand a reviewed batch for its receipt.`
    const options=queues[i].map(r=>i?r.category:r.type)
    filter.replaceChildren(new Option(i?'All categories':'All review types',''))
    for(const name of new Set(options))filter.add(new Option(name+' ('+options.filter(n=>n===name).length+')',name))
    input.placeholder=i?'Sport, category or WIKI-D ID':'Sport, status or batch ID'
    input.value=''
    reset()
  }
  review.onclick=()=>selectMode(0)
  profiles.onclick=()=>selectMode(1)
  input.oninput=filter.onchange=draftFilter.onchange=reset
  panel.querySelector('#queueReset').onclick=()=>{input.value='';filter.value='';draftFilter.value='';reset();input.focus()}
  prev.onclick=()=>{page--;render()}
  next.onclick=()=>{page++;render()}
  selectMode(queues[1].length?1:0)
}
