// Keep survey data read-only and separate from the editable milestone ledger.
export function withSurveys(html, queue) {
  const target = '<!--SURVEYS-->'
  if (!html.includes(target) || !html.includes('/*__SURVEY_STYLES__*/') || html.includes('id="surveys"')) throw Error('Review dashboard insertion point')
  const { batches, batchStates, sportFamilySearchLenses: families, activeRegionalBatches } = queue
  if (queue.counts.countryOrAreaSurveyBatches !== batches.length || new Set(batches.map(b=>b.m49)).size !== batches.length ||
      batches.some(b=>!batchStates.includes(b.status) || !Array.isArray(b.unsearchedFamilyLenses) ||
        [...b.unsearchedFamilyLenses,...(b.unverifiedFamilyLenses??[]),...(b.initialFamilySearchOutcomes??[]).map(o=>o.family)].some(f=>!families.includes(f)))) throw Error('Review country survey data')
  const payload = JSON.stringify({
    rows:batches.map(({name,isoAlpha3,region,status,newExpansionReceipts,unsearchedFamilyLenses,unverifiedFamilyLenses,initialFamilySearchOutcomes})=>
      ({name,isoAlpha3,region,status,passes:newExpansionReceipts.length,gaps:unsearchedFamilyLenses,unverified:unverifiedFamilyLenses,outcomes:initialFamilySearchOutcomes})),
    batchStates, families, active:activeRegionalBatches.filter(b=>b.status==='in_progress').map(b=>b.scope)
  }).replaceAll('<','\\u003c')
  return html.replace('/*__SURVEY_STYLES__*/',()=>styles).replace(target,()=>section+
    '<script>('+mount.toString()+')('+payload+')</script>')
}

const section = `
<section id="surveys" aria-labelledby="survey-title">
<div class="sectionhead"><h2 id="survey-title">Supporting geographic coverage</h2><span class="note">Country surveys support individual sport profiles.</span></div>
<div class="panel">
<div class="geoTop"><div><h3>Baseline surveys</h3><strong id="geoTotal"></strong></div><div id="geoActive"></div></div>
<p><!--COVERAGE_NOTE--></p>
<div id="geoStates"></div>
<div class="geoGrid"><div><h3>Gaps by region</h3><p class="note">Unsearched areas out of each region’s total. Select a region to filter.</p><div id="geoRegions"></div></div>
<div><h3>Sport family gaps</h3><p class="note">An initial search can leave evidence gaps. Verification counts include only areas with recorded gaps.</p>
<label>Region<select id="geoRegion"></select></label>
<label>Work remaining<select id="geoStage"><option value="gaps">Initial searches</option><option value="unverified">Deeper verification</option></select></label>
<label>Sport family<select id="geoFamily"></select></label>
<label>Survey state<select id="geoState"></select></label>
<label>Country or area<input type="search" id="geoName" placeholder="Name or three-letter code"></label></div></div>
<details><summary id="geoCount" aria-live="polite"></summary><div id="geoList"></div></details>
</div></section>`

const styles = `
#surveys .geoTop{display:flex;gap:18px;align-items:center;flex-wrap:wrap;background:var(--pine);color:var(--paper);border-radius:10px;padding:18px;border-bottom:5px solid var(--gold)}
#surveys .geoTop h3{color:#bcf2ce;margin-bottom:6px}#geoTotal{font:26px Display}
#geoActive{flex:1 1 340px;line-height:1.5}#geoActive b{display:block;color:var(--gold)}
#geoStates{display:flex;gap:6px 18px;flex-wrap:wrap;margin:16px 0;font:13px Mono}
.geoGrid{display:grid;grid-template-columns:1fr 1fr;gap:24px;border-block:1px solid var(--rule);padding:18px 0}
#surveys .geoGrid h3{margin:0}#surveys .geoGrid p{margin:6px 0 12px}
#surveys label{display:grid;grid-template-columns:120px minmax(0,1fr);align-items:center;gap:8px;margin-top:8px;font-size:14px}
#surveys :is(input,select){min-width:0;background:white;border-radius:8px;border:1px solid #abc0b1;color:var(--ink);height:42px;padding:0 10px;font:14px Body}
#geoRegions button{background:transparent;border:none;color:inherit;display:grid;width:100%;grid-template-columns:100px 1fr 76px;align-items:center;gap:8px;padding:10px 6px;text-align:left;border-radius:7px}
#geoRegions button:is(:hover,[aria-pressed=true]){background:#d7f1dd}
#geoRegions i{height:9px;border-radius:5px;background:#e7e4da;overflow:hidden}#geoRegions i span{display:block;background:#ce612c;height:100%}
#geoRegions small{font:13px Mono;text-align:right}#surveys summary{padding:16px 0 0;cursor:pointer}
#geoList{max-height:310px;overflow:auto;margin-top:12px}
#geoList details{border-top:1px solid var(--rule);padding:0 0 12px;line-height:1.5}
#surveys summary:hover{text-decoration:underline}
@media(max-width:740px){.geoGrid{grid-template-columns:minmax(0,1fr)}#surveys label{grid-template-columns:1fr}#surveys .panel{padding:12px}}
`

function mount({rows,batchStates,families,active}) {
  const el=id=>document.getElementById('geo'+id)
  const add=(parent,tag,text='')=>{
    const node=document.createElement(tag)
    node.textContent=text
    parent.append(node)
    return node
  }
  const label=s=>s[0].toUpperCase()+s.slice(1).replaceAll('_',' ')
  const regions=[...new Set(rows.map(r=>r.region))].sort()
  const total=state=>rows.filter(r=>r.status===state).length
  el('Total').textContent=total('baseline_surveyed')+' / '+rows.length+' areas'
  add(el('Active'),'b',rows.filter(r=>r.passes>0).length+' areas with discovery records · '+active.length+' regional searches in progress')
  add(el('Active'),'span',active.join(' • '))
  add(el('Active'),'div','Initial discovery does not establish complete coverage.')
  for(const state of batchStates) add(el('States'),'span',label(state)+' · '+total(state))
  const region=el('Region'),family=el('Family'),state=el('State'),search=el('Name')
  region.add(new Option('All regions',''))
  state.add(new Option('All states',''))
  for(const s of batchStates) state.add(new Option(label(s),s))
  for(const name of regions) {
    region.add(new Option(name,name))
    const group=rows.filter(r=>r.region===name)
    const n=group.filter(r=>r.status==='unsearched').length
    const button=add(el('Regions'),'button',name)
    button.dataset.region=name
    add(add(button,'i'),'span').style.width=(100*n/group.length)+'%'
    add(button,'small',n+' / '+group.length)
    button.onclick=()=>{region.value=region.value===name?'':name;update()}
  }
  const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  function update(){
    for(const b of el('Regions').children)b.setAttribute('aria-pressed',String(b.dataset.region===region.value))
    const base=rows.filter(r=>(!region.value||region.value===r.region)&&(!state.value||state.value===r.status)&&
      normalize(r.name+' '+r.isoAlpha3).includes(normalize(search.value.trim())))
    const selected=family.value,stage=el('Stage').value
    const pending=r=>r[stage]??[]
    family.replaceChildren(new Option('All families',''))
    for(const f of families)family.add(new Option(label(f)+' · '+base.filter(r=>pending(r).includes(f)).length+' pending',f))
    family.value=selected
    const matches=base.filter(r=>selected?pending(r).includes(selected):stage==='gaps'||pending(r).length>0)
    el('Count').textContent='Survey register · '+matches.length+' of '+rows.length+' areas'+(stage==='unverified'?' with verification gaps':'')+(selected?' · '+label(selected):'')
    const list=el('List')
    list.replaceChildren()
    if(!matches.length)add(list,'p','No matching surveys. Try clearing a filter.')
    for(const r of matches){
      const item=add(list,'details')
      add(item,'summary',r.name+' · '+label(r.status)+' · '+r.gaps.length+' awaiting initial search'+(r.unverified?' · '+r.unverified.length+' awaiting verification':''))
      add(item,'p',r.region+' · Discovery records · '+r.passes)
      add(item,'p',r.gaps.length?'Awaiting initial search · '+r.gaps.map(label).join(', '):'All sport families have had an initial search.')
      if(!r.unverified) add(item,'p','Deeper verification status unavailable.')
      else if(r.unverified.length) add(item,'p','Awaiting deeper verification · '+r.unverified.map(label).join(', '))
      if(r.outcomes?.length){
        const notes=add(item,'ul')
        for(const outcome of r.outcomes) {
          if(selected && outcome.family!==selected)continue
          const line=add(notes,'li')
          add(line,'strong',label(outcome.family)+' · '+label(outcome.status))
          if(outcome.gap)add(line,'div',outcome.gap)
        }
      }
    }
  }
  for(const control of [region,family,state,search,el('Stage')])control.oninput=update
  update()
}
