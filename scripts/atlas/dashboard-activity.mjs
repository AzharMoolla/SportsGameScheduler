import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Reviewed public text only. Re-review revisions before adding another digest.
// Do not follow reference pointers, render packet paths or embed raw run records.
const reviewed = 'aace81d89e43e922c993642ee6ff5f3d80e35d8b1f50b7ea006d62435838f38d'
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const stamp = value => new Date(value).toISOString().slice(0,16).replace('T',' ')+' UTC'

export function activitySnapshot(raw, run) {
  const normalized = raw.replaceAll('\r\n','\n')
  if (createHash('sha256').update(normalized).digest('hex') !== reviewed)
    throw Error('Review updated public reconciliation before dashboard export')
  const packet = JSON.parse(normalized)
  const urls = run.current.sourceUrlGroups
  if (!Number.isSafeInteger(urls) || urls < 0) throw Error('Invalid source count')
  const rows = packet.rows.map(row => ({
    id:row.id, title:row.title, question:row.remainingQuestion, trigger:row.meaningfulRefreshTrigger,
    research:row.relatedLatestReceipts.filter(r=>r.kind.endsWith('producer')).length,
    reviews:row.relatedLatestReceipts.filter(r=>r.kind.endsWith('independent_qa')).length,
  }))
  return {
    rows, urls, asOf:stamp(packet.asOfUtc), runAsOf:stamp(run.current.updatedAt),
    research:rows.reduce((n,r)=>n+r.research,0), reviews:rows.reduce((n,r)=>n+r.reviews,0),
    batches:run.batches.length,
    accepted:run.batches.filter(b=>b.status.startsWith('accepted_')).length,
    reviewing:run.batches.filter(b=>b.status.endsWith('in_progress')).length
  }
}

const count = value => {
  if(value == null) return 'Unknown'
  if(!Number.isSafeInteger(value) || value < 0) throw Error('Invalid research total')
  return value.toLocaleString('en-US')
}

export function renderCurrent(data, objectives) {
  const {time, prior, closed, total, sources, inputs, delta, documents, bytes, duplicates,
    imports, links, countries, groups, pending} = data
  if(![prior,closed,total].every(n=>Number.isSafeInteger(n)&&n>=0)||total !== prior + closed) throw Error('Research activity total does not reconcile')
  const map = groups.map(group=>{
    const controls = group.ids.map(id=>{
      if(typeof id!=='string'||!/^[A-Z]\d\d$/.test(id))throw Error('Invalid milestone')
      const row = objectives.find(r=>r.id===id)
      if(!row)throw Error('Unknown milestone')
      return `<button type="button" data-milestone="${id}" title="${escape(row.title).replaceAll('"','&quot;')}">${id}</button>`
    }).join('')
    return `<article><b class="activityNumber">${count(group.activities?.length)}</b><strong>${escape(group.name)}</strong>
      <p>${escape(group.note)}</p><p class="note">Activities · ${group.activities?.join(", ")}</p>${controls}</article>`
  }).join('')
  return {time:stamp(time),body:`<div class="activityBand">
    <div><b>${count(total)}</b> Activities logged<small>${count(prior)} earlier + ${count(closed)} this run · research, review, storage and engineering</small></div>
    <div><b>${count(sources)}</b> Source URL groups<small>${count(inputs)} selected inputs · ${count(delta)} groups added this run</small></div>
    <div><b>${count(documents)}</b> Archived documents<small>${count(bytes)} bytes · ${count(duplicates)} duplicates added on replay</small></div>
  </div>
  <div class="activityFacts">
    <span><b>${count(imports)}</b> imports into the event catalogue</span><span><b>${count(links)}</b> approved viewing links</span><span><b>${count(countries)}</b> country baselines complete</span>
  </div>
  <p>These two runs cover only part of the research history. Count each deliverable once, regardless of how many activities support it. URL groups include research leads and policy pages.</p>
${(pending??[]).map(line=>'<p class="note">'+escape(line)+'</p>').join('')}
  <details id="researchCurrent"><summary>Latest run only · ${closed} activities across ${groups.length} groups</summary>
    <p class="note">Select an objective number to see its status and evidence in the register.</p>
    <div class="activityMap">${map}</div>
  </details>`}
}

const readiness = new Map([
  ['readiness_review_required','Readiness review needed'],
  ['waiting_for_trigger','Waiting for new evidence'],
  ['blocked','Blocked'],
  ['external_design_review','Design review needed'],
  ['prerequisite_acceptance_review_required','Prerequisites need review']
])

// Only project audited counts and controlled states. Never export register prose or references.
export function researchScope(register, ids, total) {
  const {progress:p, history:h, coverageSummary:c, workItems, storageVerification:db}=register
  if(register.publicGitPublicationEligible!==true || register.inventoryCoverage?.complete!==false || p.acceptedCompleteFollowupCount!==null ||
    p.allRemainingWorldwideResearchTotal!==null || p.worldwideCompletionPercent!==null ||
    p.allRemainingWorldwideResearchEstimate!==null || !p.acceptanceReconciliationPending)
    throw Error('Review changed research accounting before export')
  const states=new Map(workItems.map(item=>[item.id,readiness.get(item.executionState)]))
  if(states.size!==workItems.length || states.size!==p.knownNamedFollowupDefinitions ||
    new Set(ids).size!==states.size || ids.some(id=>!states.get(id)) ||
    workItems.some(r=>!r.countOnce || r.aliasOf || r.outputAcceptance!=='requires_contract_specific_review'))
    throw Error('Reconcile changed follow-up definitions')
  const roles=h.primaryRoleCounts
  if(h.uniqueRecentIds!==total || h.recentActivityRows!==total ||
    Object.values(roles).reduce((a,b)=>a+b,0)!==total)throw Error('Review activity history totals')
  const other=total-roles.producer_research-roles.independent_qa
  const repeats=register.repetitionFindings
  const confirmed=repeats.confirmedUnnecessaryReacquisition.map(r=>count(r.activityId)).join(', ')
  const possible=repeats.candidateAvoidableRepeat.map(r=>count(r.activityId)).join(', ')
  return {
    states, partial:new Set(workItems.filter(r=>r.existingActivityEvidence?.length).map(r=>r.id)), time:stamp(register.generatedAt),
    intro:`<div class="scopeLead"><div><b>${states.size}</b> named follow-ups</div>
      <p><strong>How much is left worldwide? Unknown.</strong><br>Country surveys and newer findings still need a task breakdown. The number of accepted follow-ups is under review.</p></div>
      <p>Check each item for readiness. Reviewing evidence, resolving a question and approving publication are separate decisions.</p>`,
    coverage:`${count(c.initialCountryReceipts)} of ${count(c.countryOrAreaTargets)} countries and areas have initial records. ${count(c.acceptedCountryBaselines)} baseline surveys are complete. Track ${count(c.sportingJurisdictionTargets)} sporting jurisdictions separately.`,
    history:`<p>Two recent runs recorded ${count(roles.producer_research)} research activities, ${count(roles.independent_qa)} independent reviews and ${count(other)} supporting activities. Reviews, retries and storage support the original work. They add no separate research completions.</p>
      <p><strong>Repeated work</strong> · Confirmed unnecessary fetch in activity ${confirmed||'—'}. Possible repeat in ${possible||'—'}. The full extent is unknown.</p>
      <p>${count(db.exactDuplicateDocumentRows)} exact duplicate documents. Different documents can still contain the same facts.</p>`
  }
}

export function renderActivity(data, current) {
  const {rows, research, reviews, urls, batches, accepted, reviewing, asOf, runAsOf} = data
  const scope=current?.scope
  const without = rows.filter(r=>!r.research&&!r.reviews).length
  return `<section id="research" aria-labelledby="researchTitle">
  <div class="sectionhead"><h2 id="researchTitle">Research scope</h2><span class="note">${current ? 'Register · ' + (scope?.time ?? current.time) : 'Earlier run · ' + runAsOf}</span></div>
  <div class="panel">
    ${scope?.intro ?? ''}
${current ? '' : `<div class="activityBand">
      <div><b>${batches}</b> Batches logged<small>${accepted} marked accepted · ${reviewing} in progress</small></div>
      <div><b>${research+reviews}</b> Records reviewed<small>${research} research records · ${reviews} independent reviews</small></div>
      <div><b>${urls.toLocaleString('en-US')}</b> Source URL groups<small>Tracks sources only. Multiple URLs can refer to one source.</small></div>
    </div>`}
    <details id="researchHolds"><summary>${rows.length} research questions · NEXT36</summary>
      <p>All ${rows.length} follow-up objectives were open at review. These records added <strong>0 milestones, 0 points and 0 country baselines</strong>.</p>
      <p class="note">Earlier review · ${asOf} · ${research+reviews} records · ${rows.length-without} objectives with related records · ${without} without</p>
      <div class="activityFilters">
        <input type="search" aria-label="Search research questions" placeholder="Search a sport, place or question">
        <select aria-label="Related research records"><option value="">All questions</option><option value="yes">With records</option><option value="no">Without records</option></select>
        <span role="status">${rows.length} shown</span>
      </div>
      <div class="activityList">${rows.map(r=>`<details data-records="${r.research+r.reviews?'yes':'no'}">
        <summary><span>${r.id}</span> ${escape(r.title)} <span>· ${scope?.states.get(r.id) ?? ''}</span></summary>
        <p class="note">${r.research+r.reviews ? r.research+' research · '+r.reviews+' independent review' : 'No later record in this snapshot'}</p>
        <p>${escape(r.question)}</p><p><strong>Revisit when</strong> · ${escape(r.trigger)}</p>
      </details>`).join('')}</div>
    </details>
    ${current?.plan ?? ''}
    <nav class="scopeNav" aria-label="Related records"><a href="#programme">Programme outcomes ↓</a><a href="#surveys">Geographic coverage ↓</a><a href="#history">Activity history ↓</a></nav>
  </div>
  </section>
  <script>document.addEventListener('DOMContentLoaded',${filterQuestions.toString()})</script>`
}

function filterQuestions() {
  for(const button of document.querySelectorAll('#history [data-milestone]')){
    button.onclick=()=>{
      document.getElementById('reset').click()
      const field=document.getElementById('search')
      field.value=button.dataset.milestone
      field.dispatchEvent(new Event('input'))
      document.getElementById('register').scrollIntoView()
      field.focus({preventScroll:true})
    }
  }
  const panel=document.getElementById('researchHolds')
  const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  const input=panel.querySelector('input'), select=panel.querySelector('select')
  function filter(){
    let count=0
    for(const row of panel.querySelectorAll('[data-records]')){
      row.hidden=Boolean(select.value && row.dataset.records!==select.value) || !key(row.textContent).includes(key(input.value.trim()))
      if(!row.hidden)count++
    }
    panel.querySelector('[role=status]').textContent=count ? count+' shown' : 'No matches'
  }
  input.oninput=select.onchange=filter
}

export function withActivity(template, root, objectives) {
  const snapshot=resolve(root,'docs/atlas-next-research-reconciliation-133.json')
  if(!existsSync(snapshot)) return template.replace('<!--RESEARCH-->','')
  const run=JSON.parse(readFileSync(resolve(root,'docs/atlas-six-hour-status-20261220.json'),'utf8'))
  const data=activitySnapshot(readFileSync(snapshot,'utf8'),run)
  const current=readCurrent(root, objectives, data.rows)
  return template.replace('<!--RESEARCH-->',()=>renderActivity(data,current))
    .replace('<!--COVERAGE_NOTE-->',()=>current.scope.coverage)
    .replace('<!--HISTORY-->',()=>`<section id="history">
      <div class="sectionhead"><h2>Activity history</h2><span class="note">Two recent runs · ${current.time}</span></div>
      <div class="panel">${current.body}${current.scope.history}</div></section>`)
}

// Display copy is local. Free text, paths and raw research records never enter this view.
const topics = new Map([
  ['calendars',['Calendars and dates','Goalball, dragon boat and shogi. Tournament dates can still lack individual fixture times.']],
  ['viewing',['Where to watch','F1, indoor bowls and French table tennis. A broadcast announcement alone cannot confirm playback.']],
  ['guides',['Guides and rules','Goalball, tchoukball and naginata. Check which rules apply to each edition.']],
  ['photos',['Photo references','Creator and licence research only. Images still need visual and rights review.']],
  ['audience',['Audience and participation','Participation surveys and page views measure different things. Audience size can remain unknown.']],
  ['source-review',['Source permissions','Source terms, access restrictions and questions about reuse.']],
  ['storage-quality',['Storage and engineering','Document versions, duplicate checks, backups and interface testing.']],
  ['geography',['Globe locations','Municipality research for Morbegno and Caorle. A town centre cannot locate an event.']]
])
const labels = new Map([[306,'Trugo fixtures'],[307,'Trugo guide'],[308,'Trugo review'],[309,'Trugo photo metadata'],[310,'Sport affinity planning']])

export function currentSnapshot(s) {
  if(s.schemaVersion!==1 || s.publicGitPublicationEligible!==true || s.privateArchive?.allStorageRowsResearchOnly!==true)
    throw Error('Expected reviewed public research summary')
  const {activities:a,sourceIndex:index,privateArchive:db,countryViewing:view}=s
  const seen=new Set(), category=new Set()
  function add(id){
    if(!Number.isSafeInteger(id)||id<1||seen.has(id)) throw Error('Invalid or duplicate activity ID')
    seen.add(id)
    return id
  }
  const groups=s.groups.map(g=>{
    if(!topics.has(g.id)||category.has(g.id))throw Error('Review changed research group')
    category.add(g.id)
    const [name,note]=topics.get(g.id)
    return {name,note,ids:g.objectives,activities:g.activityIds.map(add)}
  })
  const last=s.checkpoint.closedThroughActivity
  if(!Number.isSafeInteger(last)||seen.size!==a.currentPassClosed||[...seen].some(n=>n>last||n<=last-seen.size))
    throw Error('Closed activity mapping is incomplete')
  const describe=(name,items)=>{
    if(items==null)return name+' · Unknown'
    if(!items.length)return ''
    return name+' · '+items.map(({id})=>[add(id),labels.get(id)].filter(Boolean).join(' ')).join(', ')
  }
  const pending=[describe('Awaiting acceptance',s.reviewPending),describe('In progress',s.inProgress)].filter(Boolean)
  return {
    time:s.generatedAt, prior:a.priorPassClosed, closed:a.currentPassClosed, total:a.combinedClosed,
    sources:index.urlGroups, inputs:index.selectedInputs, delta:index.deltaThisPass, documents:db.documents,
    bytes:db.contentBytes, duplicates:db.exactReplayInsertedRows, imports:db.canonicalImports,
    countries:view.completeBaselines, links:view.verifiedConsumerWatchLinks, groups, pending
  }
}

const tasks = [
  ['Define each sport and format','Keep leagues, disciplines and rule variants distinct.'],
  ['Record the evidence','Track the source, edition, permissions and review date for each claim.'],
  ['Choose comparable traits','Define how to compare play, scoring and pace using published rules.'],
  ['Baseball and cricket','Compare batting, fielding and scoring across formats. Test each direction separately.'],
  ['Rugby and American football','Compare rugby union and rugby league separately against a named American football ruleset.'],
  ['Polo and water polo','Investigate team play and goals alongside differences in movement, equipment and playing conditions.'],
  ['Include lesser-known sports','Apply the same evidence standard beyond the three pilots.'],
  ['Explain each suggestion','Use only explicit follows or preferences. Show shared traits and meaningful differences.'],
  ['Test discovery boundaries','Keep recommendations separate from random draws, event scheduling and viewing rights.'],
  ['Evaluate offline','Measure which suggestions reviewers can justify and when evidence is insufficient.'],
  ['Handle feedback','Plan how dismissals and corrections affect later suggestions. Never follow a sport automatically.'],
  ['Review before release','Check sources, versions and permissions before any product integration.']
]

export function renderPlan(plan, states, partial) {
  const rows=plan.subbatches
  if(rows.length!==tasks.length||rows.some((row,i)=>row.id!=='REC310-'+String(i+1).padStart(2,'0')||
    row.status!=='planned_not_executed'||row.earnedPoints!==0||
    row.dependencies.some(id=>!rows.slice(0,i).some(prev=>prev.id===id))))throw Error('Review changed sport discovery plan')
  const blocks=['Research foundations','Three comparisons to test','Discovery design','Evaluation and review']
  return `<details id="sportDiscovery"><summary>${rows.length} planned sport recommendation tasks · REC310</summary>
    <p>Could following one sport help someone discover another? The three pairings remain open questions. Partial evidence does not establish a match or complete a task.</p>
    <p class="note">A shared name, popularity or geography alone cannot establish a match. Each direction needs its own evidence. A link between two sports does not extend automatically to a third.</p>
    <div class="activityMap">${blocks.map((heading,i)=>`<article>
      <strong>${heading}</strong>
      ${rows.slice(i*3,i*3+3).map((r,j)=>{
        const [title,description]=tasks[i*3+j]
        return `<div class="planItem"><span class="note">${r.id} · ${states?.get(r.id) ?? 'Planned'}${partial?.has(r.id)?' · Partial evidence':''}</span><br><strong>${title}</strong><p>${description}</p></div>`
      }).join('')}</article>`).join('')}</div>
  </details>`
}

function readCurrent(root, objectives, questions) {
  const path=resolve(root,'docs/data/atlas-current-activity-summary-20261220.json')
  if(!existsSync(path))throw Error('Missing reviewed activity summary. Keep the existing dashboard until the summary is available.')
  const snapshot=currentSnapshot(JSON.parse(readFileSync(path,'utf8')))
  const current=renderCurrent(snapshot,objectives)
  const plan=resolve(root,'docs/atlas-sport-affinity-plan-310.json')
  const planning=JSON.parse(readFileSync(plan,'utf8'))
  const register=JSON.parse(readFileSync(resolve(root,'docs/data/atlas-research-work-register.json'),'utf8'))
  current.scope=researchScope(register,[...questions,...planning.subbatches].map(r=>r.id),snapshot.total)
  current.plan=renderPlan(planning,current.scope.states,current.scope.partial)
  return current
}
