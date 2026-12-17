import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

// Offline only. This script cannot fetch or write to the production database.
export function parseCsv(text) {
  const rows=[];let row=[],field='',quoted=false
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}
    else if(c==='"')quoted=true
    else if(c===','){row.push(field);field=''}
    else if(c==='\n'){row.push(field.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];field=''}
    else field+=c
  }
  if(quoted)throw Error('Unterminated quoted CSV field')
  if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row)}
  const headers=rows.shift()
  return rows.map((values,index)=>{if(values.length!==headers.length)throw Error('CSV column mismatch at row '+(index+2));return Object.fromEntries(headers.map((key,i)=>[key.replace(/^\uFEFF/,''),values[i]]))})
}

export function normalizeUrl(value) {
  const url=new URL(value.trim())
  if(!['http:','https:'].includes(url.protocol))throw Error('Unexpected source protocol')
  // Remove only known campaign parameters. Preserve semantic query values,
  // www, protocol, trailing slash and fragments: fragments may be router IDs.
  for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key)||['fbclid','gclid'].includes(key.toLowerCase()))url.searchParams.delete(key)
  return url.href
}

export function reconcile(records) {
  const groups=new Map()
  for(const record of records){
    const normalized=normalizeUrl(record.url)
    if(!groups.has(normalized))groups.set(normalized,[])
    groups.get(normalized).push(record)
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([url,observations])=>({
    staging_source_id:'atlas-url-'+createHash('sha256').update(url).digest('hex').slice(0,20),
    normalized_url:url,
    observation_count:observations.length,
    semantic_identity_status:'unreviewed',
    permissions_status:'unreviewed',
    redirect_verified:false,
    production_import_eligible:false,
    observations
  }))
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
  const packageRoot=process.argv[2]
  if(!packageRoot)throw Error('Pass extracted 06_SPORTS_ATLAS directory')
  const records=[]
  for(const phase of [2,3]){
    const file=resolve(packageRoot,'phase_'+phase,'data',phase===2?'SILBO_V02_SOURCE_REGISTRY.csv':'SILBO_V03_SOURCE_REGISTRY.csv')
    for(const row of parseCsv(readFileSync(file,'utf8')))records.push({phase,original_source_id:row.source_id,url:row.url,sport:row.sport,organization:row.organization,kind:row.kind,region:row.region,country:row.country,evidence:row.evidence,original_review_status:row.verification,original_rights_status:row.rights,origin_file:file.split(/[\\/]/).slice(-3).join('/')})
  }
  const phaseOne=resolve(packageRoot,'phase_1')
  for(const file of readdirSync(phaseOne).filter(name=>/PART_0[1-6]_.*\.md$/.test(name))){
    for(const line of readFileSync(resolve(phaseOne,file),'utf8').split(/\r?\n/)){
      const cols=line.split('|').map(part=>part.trim())
      if(!/^[A-Z]+-SRC-\d+$/.test(cols[1]||''))continue
      if(!/^https?:\/\//.test(cols[4]||''))throw Error('Phase 1 source URL shape changed')
      records.push({phase:1,original_source_id:cols[1],url:cols[4],sport:cols[3],organization:cols[2],kind:cols[5],region:cols[6],country:null,evidence:cols[7],original_review_status:cols[8],original_rights_status:'unreviewed',origin_file:'phase_1/'+file})
    }
  }
  for(const phase of [1,2,3]){
    const ids=records.filter(r=>r.phase===phase).map(r=>r.original_source_id)
    if(new Set(ids).size!==ids.length)throw Error('Duplicate original IDs within phase '+phase)
  }
  const sources=reconcile(records)
  const aliases=new Map()
  for(const s of sources){const u=new URL(s.normalized_url);const key=u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')+u.search+u.hash;if(!aliases.has(key))aliases.set(key,[]);aliases.get(key).push(s.staging_source_id)}
  const output={schemaVersion:1,method:'offline conservative URL grouping; no fetch/rights/redirect verification',phaseCounts:Object.fromEntries([1,2,3].map(p=>[p,records.filter(r=>r.phase===p).length])),observationCount:records.length,uniqueUrlCount:sources.length,duplicateObservationCount:records.length-sources.length,reviewOnlyAliasCandidates:[...aliases.values()].filter(ids=>ids.length>1),sources}
  writeFileSync(resolve(import.meta.dirname,'../../docs/data/atlas-sources-reconciled.json'),JSON.stringify(output,null,2)+'\n')
  console.log(JSON.stringify({phaseCounts:output.phaseCounts,observations:records.length,uniqueUrls:sources.length,duplicateObservations:output.duplicateObservationCount,aliasCandidates:output.reviewOnlyAliasCandidates.length}))
}
