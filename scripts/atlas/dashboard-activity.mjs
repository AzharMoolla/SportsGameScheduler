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

export function renderActivity(data) {
  const {rows, research, reviews, urls, batches, accepted, reviewing, asOf, runAsOf} = data
  const without = rows.filter(r=>!r.research&&!r.reviews).length
  return `<section id="research" aria-labelledby="researchTitle">
  <div class="sectionhead"><h2 id="researchTitle">Research activity</h2><span class="note">Research log · ${runAsOf}</span></div>
  <div class="panel">
    <div class="activityBand">
      <div><b>${batches}</b> Batches logged<small>${accepted} marked accepted · ${reviewing} under review</small></div>
      <div><b>${research+reviews}</b> Records reviewed<small>${research} research records · ${reviews} independent reviews</small></div>
      <div><b>${urls.toLocaleString('en-US')}</b> Source URL groups<small>Tracks sources only. Multiple URLs can refer to one source.</small></div>
    </div>
    <p>All ${rows.length} follow-up objectives remain open. These records added <strong>0 milestones, 0 points and 0 country baselines</strong>.</p>
    <details id="researchHolds"><summary>Open questions and reasons to revisit · ${rows.length}</summary>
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

export function withActivity(template, root) {
  const snapshot=resolve(root,'docs/atlas-next-research-reconciliation-133.json')
  if(!existsSync(snapshot)) return template.replace('<!--RESEARCH-->','')
  const run=JSON.parse(readFileSync(resolve(root,'docs/atlas-six-hour-status-20261220.json'),'utf8'))
  const data=activitySnapshot(readFileSync(snapshot,'utf8'),run)
  return template.replace('<!--RESEARCH-->',()=>renderActivity(data))
}
