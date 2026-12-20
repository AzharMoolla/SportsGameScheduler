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
    <div><b>${count(total)}</b> Closed activities<small>${count(prior)} earlier + ${count(closed)} this run · research, review, storage and engineering</small></div>
    <div><b>${count(sources)}</b> Source URL groups<small>${count(inputs)} selected inputs · ${count(delta)} groups added this run</small></div>
    <div><b>${count(documents)}</b> Archived documents<small>${count(bytes)} bytes · ${count(duplicates)} duplicates added on replay</small></div>
  </div>
  <div class="activityFacts">
    <span><b>${count(imports)}</b> imports into the event catalogue</span><span><b>${count(links)}</b> approved viewing links</span><span><b>${count(countries)}</b> country baselines complete</span>
  </div>
  <p>These activities support the programme. Only verified objectives earn points. URL groups include research leads and policy pages.</p>
  ${(pending??[]).map(line=>'<p class="note">'+escape(line)+'</p>').join('')}
  <details id="researchCurrent"><summary>Where the work goes · ${closed} activities across ${groups.length} groups</summary>
    <p class="note">Select an objective number to see its status and evidence in the register.</p>
    <div class="activityMap">${map}</div>
  </details>`}
}

export function renderActivity(data, current) {
  const {rows, research, reviews, urls, batches, accepted, reviewing, asOf, runAsOf} = data
  const without = rows.filter(r=>!r.research&&!r.reviews).length
  return `<section id="research" aria-labelledby="researchTitle">
  <div class="sectionhead"><h2 id="researchTitle">Research activity</h2><span class="note">${current ? 'Updated ' + current.time : 'Earlier run · ' + runAsOf}</span></div>
  <div class="panel">
    ${current ? current.body : `<div class="activityBand">
      <div><b>${batches}</b> Batches logged<small>${accepted} marked accepted · ${reviewing} in progress</small></div>
      <div><b>${research+reviews}</b> Records reviewed<small>${research} research records · ${reviews} independent reviews</small></div>
      <div><b>${urls.toLocaleString('en-US')}</b> Source URL groups<small>Tracks sources only. Multiple URLs can refer to one source.</small></div>
    </div>`}
    <details id="researchHolds"><summary>Earlier review · ${asOf} · ${research+reviews} records · ${rows.length} questions</summary>
      <p>All ${rows.length} follow-up objectives were open at review. These records added <strong>0 milestones, 0 points and 0 country baselines</strong>.</p>
      <p class="note">Review snapshot · ${asOf} · ${rows.length-without} objectives with related records · ${without} without</p>
      <div class="activityFilters">
        <input type="search" aria-label="Search research questions" placeholder="Search a sport, place or question">
        <select aria-label="Related research records"><option value="">All open questions</option><option value="yes">With records</option><option value="no">Without records</option></select>
        <span role="status">${rows.length} shown</span>
      </div>
      <div class="activityList">${rows.map(r=>`<details data-records="${r.research+r.reviews?'yes':'no'}">
        <summary><span>${r.id}</span> ${escape(r.title)}</summary>
        <p class="note">${r.research+r.reviews ? r.research+' research · '+r.reviews+' independent review' : 'No later record in this snapshot'}</p>
        <p>${escape(r.question)}</p><p><strong>Revisit when</strong> · ${escape(r.trigger)}</p>
      </details>`).join('')}</div>
    </details>
  </div>
  </section>
  <script>(${filterQuestions.toString()})()</script>`
}

function filterQuestions() {
  for(const button of document.querySelectorAll('#research [data-milestone]')){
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
  const current=readCurrent(root, objectives)
  return template.replace('<!--RESEARCH-->',()=>renderActivity(data,current))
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

export function renderPlan(plan) {
  const rows=plan.subbatches
  if(rows.length!==tasks.length||rows.some((row,i)=>row.id!=='REC310-'+String(i+1).padStart(2,'0')||
    row.status!=='planned_not_executed'||row.earnedPoints!==0||
    row.dependencies.some(id=>!rows.slice(0,i).some(prev=>prev.id===id))))throw Error('Review changed sport discovery plan')
  const blocks=['Research foundations','Three comparisons to test','Discovery design','Evaluation and review']
  return `<details id="sportDiscovery"><summary>Planned research · sport recommendations · ${rows.length} tasks</summary>
    <p>Could following one sport help someone discover another? All three pairings are open questions. No matches have been approved and this plan earns zero programme points.</p>
    <p class="note">A shared name, popularity or geography alone cannot establish a match. Each direction needs its own evidence. A link between two sports does not extend automatically to a third.</p>
    <div class="activityMap">${blocks.map((heading,i)=>`<article>
      <strong>${heading}</strong>
      ${rows.slice(i*3,i*3+3).map((r,j)=>{
        const [title,description]=tasks[i*3+j]
        return `<div class="planItem"><span class="note">${r.id}</span><br><strong>${title}</strong><p>${description}</p></div>`
      }).join('')}</article>`).join('')}</div>
  </details>`
}

function readCurrent(root, objectives) {
  const path=resolve(root,'docs/data/atlas-current-activity-summary-20261220.json')
  if(!existsSync(path))throw Error('Missing reviewed activity summary. Keep the existing dashboard until the summary is available.')
  const current=renderCurrent(currentSnapshot(JSON.parse(readFileSync(path,'utf8'))),objectives)
  const plan=resolve(root,'docs/atlas-sport-affinity-plan-310.json')
  if(existsSync(plan))current.body+=renderPlan(JSON.parse(readFileSync(plan,'utf8')))
  return current
}
