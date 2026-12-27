// Pure reviewed-snapshot prototype; no endpoint, persistence, geocoder or follows.
import {createHash} from 'node:crypto'
import {globePayload} from './globe-payload.mjs'
export const MAX_DISCOVERY_INPUT=10000
const isRecord=value=>value&&typeof value==='object'&&!Array.isArray(value)
const isPublic=event=>event.visibility==='public'&&!event.customLeagueId&&!event.privateVenue&&!event.sensitiveVenue
export function uniformIndex(size,next32){
  if(!Number.isInteger(size)||size<1||size>MAX_DISCOVERY_INPUT)throw Error('Invalid draw size')
  const ceiling=Math.floor(0x100000000/size)*size
  for(let attempts=0;attempts<1024;attempts++){const value=next32();if(!Number.isInteger(value)||value<0||value>0xffffffff)throw Error('Invalid random word');if(value<ceiling)return value%size}
  throw Error('Random generator rejection budget exceeded')
}
function generator(seed){
  if(!['string','number'].includes(typeof seed)||String(seed).length<1||String(seed).length>200||(typeof seed==='number'&&!Number.isSafeInteger(seed)))throw Error('A bounded replay seed is required')
  let counter=0
  return ()=>createHash('sha256').update(JSON.stringify([seed,counter++])).digest().readUInt32BE(0)
}
export function discoveryPool(events,{now=Date.now(),windowHours=24,sourceAvailable=true,sportRefs=[],excludedIds=[]}={}){
  if(!Array.isArray(events)||events.length>MAX_DISCOVERY_INPUT)throw Error('Discovery snapshot exceeds bounded input; refuse biased truncation')
  if(!Number.isFinite(now)||!Number.isFinite(windowHours)||windowHours<1||windowHours>720)throw Error('Invalid discovery window')
  for(const values of [sportRefs,excludedIds])if(!Array.isArray(values)||values.length>MAX_DISCOVERY_INPUT||values.some(v=>typeof v!=='string'||!v||v.length>200))throw Error('Invalid caller filter')
  if(typeof sourceAvailable!=='boolean')throw Error('Invalid source availability')
  if(!sourceAvailable)return {state:'source_unavailable',events:[],rejected:[],inputCount:events.length,truncated:false}
  const groups=new Map(),rejected=[],wanted=new Set(sportRefs),excluded=new Set(excludedIds)
  const protectedIds=new Set(events.filter(event=>isRecord(event)&&!isPublic(event)&&typeof event.canonicalId==='string')
    .map(event=>event.canonicalId))
  for(const event of events){
    if(!isRecord(event)){rejected.push({canonicalId:null,reason:'invalid_record'});continue}
    if(!isPublic(event)||protectedIds.has(event.canonicalId)){rejected.push({canonicalId:null,reason:'non_public'});continue}
    const publicId=typeof event.canonicalId==='string'?event.canonicalId:null
    if(typeof event.canonicalId!=='string'||!event.canonicalId||event.canonicalId.length>200||typeof event.sportRef!=='string'||!event.sportRef||event.sportRef.length>200){rejected.push({canonicalId:publicId,reason:'missing_identity'});continue}
    if(event.certainty!=='confirmed'){rejected.push({canonicalId:publicId,reason:'unconfirmed'});continue}
    const gated=globePayload([event],{now,windowHours,limit:1})
    const row=gated.markers[0]||gated.listOnly[0]
    if(!row){rejected.push({canonicalId:publicId,reason:gated.rejected[0]?.reason||'ineligible'});continue}
    if(wanted.size&&!wanted.has(row.sportRef)){rejected.push({canonicalId:publicId,reason:'sport_filter'});continue}
    if(excluded.has(row.canonicalId)){rejected.push({canonicalId:publicId,reason:'session_excluded'});continue}
    // Coordinates do not alter inclusion: this pool includes list-only events too.
    const selected={canonicalId:row.canonicalId,sportRef:row.sportRef,title:row.title,status:row.status,precision:row.precision,startsAt:row.startsAt,localStartDate:row.localStartDate,localEndDate:row.localEndDate,timezone:row.timezone,sourceUrl:row.sourceUrl,observedAt:row.observedAt,eventPath:row.eventPath,placeLabel:row.placeLabel,placePrecision:row.placePrecision}
    const fingerprint=JSON.stringify(selected)
    if(!groups.has(row.canonicalId))groups.set(row.canonicalId,{row:selected,fingerprint,conflict:false})
    else{const prior=groups.get(row.canonicalId);if(prior.fingerprint!==fingerprint)prior.conflict=true;rejected.push({canonicalId:publicId,reason:'duplicate_canonical_id'})}
  }
  const eligible=[]
  for(const [canonicalId,entry]of groups)if(entry.conflict)rejected.push({canonicalId,reason:'conflicting_canonical_rows'});else eligible.push(entry.row)
  eligible.sort((a,b)=>a.canonicalId<b.canonicalId?-1:a.canonicalId>b.canonicalId?1:0)
  return {state:eligible.length?'ready':'empty',events:eligible,rejected,inputCount:events.length,truncated:false}
}
export function pickDiscovery(pool,{seed,mode='true_random'}={}){
  if(!pool||!Array.isArray(pool.events)||pool.events.length>MAX_DISCOVERY_INPUT||!['ready','empty','source_unavailable'].includes(pool.state))throw Error('Use a reviewed discovery pool')
  if(!['true_random','sport_balanced_surprise'].includes(mode))throw Error('Unknown discovery mode')
  const next32=generator(seed)
  if(pool.state!=='ready'||!pool.events.length)return {state:pool.state==='source_unavailable'?'source_unavailable':'empty',event:null,mode,seed,eligibleCount:0,truncated:false}
  let candidates=pool.events,selectedSport=null
  if(mode==='sport_balanced_surprise'){
    const sports=[...new Set(pool.events.map(e=>e.sportRef))].sort()
    selectedSport=sports[uniformIndex(sports.length,next32)]
    candidates=pool.events.filter(e=>e.sportRef===selectedSport)
  }
  return {state:'selected',event:candidates[uniformIndex(candidates.length,next32)],mode,seed,eligibleCount:pool.events.length,selectedSport,weighting:mode==='true_random'?'Uniform over every eligible canonical event':'Uniform sport, then uniform eligible event within that sport',truncated:false}
}
