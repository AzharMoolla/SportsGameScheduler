import {createHash} from 'node:crypto'

const key = parts => JSON.stringify(parts)
const fingerprint = event => {
  if(!event.sportId||!event.rulesetId||!event.editionId||!event.kind||!event.roundId||!event.localDate||!Array.isArray(event.participantIds)||event.participantIds.length<2||event.participantIds.some(id=>!id||/^tbd$/i.test(id)))return null
  // Ordered participants are deliberate; no sorting or fuzzy name comparisons.
  return key([event.sportId,event.rulesetId,event.editionId,event.kind,event.roundId,event.localDate,...event.participantIds])
}
const namespaceKey = event => event.sourceId && event.sourceEventId ? key([event.sourceId,event.sourceEventId]) : null
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
const candidateKey = event => Array.isArray(event.participantIds) ? key([
  event.sportId,event.rulesetId,event.editionId,event.kind,event.roundId,[...event.participantIds].sort(),
]) : null
function rejects(event,now){
  if(event.permissionStatus!=='permitted'||event.identityReview!=='approved')return 'source_or_identity_not_approved'
  if(event.visibility!=='public'||event.privateVenue||event.sensitiveVenue)return 'non_public_scope'
  if(!event.sourceId||!event.sourceEventId)return 'missing_stable_source_identity'
  if(!event.sportId||!event.rulesetId||!event.editionId||!event.kind)return 'missing_competition_identity'
  if(!['date','range','time'].includes(event.precision))return 'unknown_precision'
  if(!['scheduled','live','finished','cancelled','postponed','tentative'].includes(event.status))return 'invalid_event_status'
  if(!validDate(event.localDate))return 'invalid_local_date'
  if(event.precision==='range'&&(!validDate(event.localEndDate)||event.localEndDate<event.localDate))return 'invalid_date_range'
  if(Array.isArray(event.participantIds)&&new Set(event.participantIds).size!==event.participantIds.length)return 'repeated_participant_identity'
  if(event.precision!=='time'&&event.startsAt)return 'date_only_cannot_claim_kickoff'
  if(event.precision==='time'){
    if(!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(event.originalTime||'')||!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/.test(event.startsAt||'')||!validDate(event.startsAt.slice(0,10))||!Number.isFinite(Date.parse(event.startsAt)))return 'unproven_time_or_timezone'
    try{
      const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:event.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(event.startsAt)).map(p=>[p.type,p.value]))
      if(!event.timezone||[parts.year,parts.month,parts.day].join('-')!==event.localDate||[parts.hour,parts.minute].join(':')!==event.originalTime.slice(0,5)||(event.originalTime.length===8&&parts.second!==event.originalTime.slice(-2)))return 'unproven_time_or_timezone'
      const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:event.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
      const localSignature=formatter.format(new Date(event.startsAt))
      let ambiguous=false
      for(let minutes=-180;minutes<=180;minutes+=15)if(minutes!==0&&formatter.format(new Date(Date.parse(event.startsAt)+minutes*60_000))===localSignature)ambiguous=true
      if(ambiguous&&!event.offsetDisambiguationEvidence)return 'ambiguous_local_time'
    }catch{return 'unproven_time_or_timezone'}
  }
  if(event.kind==='bout'&&event.inheritedParentTime)return 'bout_inherits_parent_time'
  const liveAt=Date.parse(event.liveStateObservedAt)
  if(event.status==='live'&&(!Number.isFinite(liveAt)||liveAt>now+5*60_000||now-liveAt>15*60_000))return 'inferred_live_state'
  return null
}
export function preflight(batch, existing=[], {now=Date.now()}={}){
  const known=new Map(),candidates=new Map(),seen=new Map()
  function indexCandidate(event, fp) {
    const identity = candidateKey(event)
    if (!candidates.has(identity)) candidates.set(identity, new Map())
    const datesAndOrders = candidates.get(identity)
    if (!datesAndOrders.has(fp)) datesAndOrders.set(fp, [])
    datesAndOrders.get(fp).push(event)
  }
  for(const event of existing){
    const ns=namespaceKey(event)
    if(ns){if(known.has(ns)&&known.get(ns).canonicalId!==event.canonicalId)throw Error('Conflicting existing external mapping');known.set(ns,event)}
    const fp=fingerprint(event)
    if (fp) indexCandidate(event, fp)
  }
  return batch.map(event=>{
    const reason=rejects(event,now)
    if(reason)return {recordId:event.recordId,action:'review',reason}
    const ns=namespaceKey(event)
    if(seen.has(ns))return {recordId:event.recordId,action:'review',reason:'repeated_source_event_in_batch',firstRecordId:seen.get(ns)}
    seen.set(ns,event.recordId)
    const prior=known.get(ns)
    if(prior){
      if(['sportId','rulesetId','editionId','kind','roundId'].some(field=>prior[field]!==event[field])||key(prior.participantIds)!==key(event.participantIds))return {recordId:event.recordId,action:'review',reason:'source_uid_identity_conflict',canonicalId:prior.canonicalId}
      return {recordId:event.recordId,action:'update_existing',canonicalId:prior.canonicalId,reason:'exact_external_mapping',writePermitted:false}
    }
    const fp=fingerprint(event), possible = candidates.get(candidateKey(event))
    const matches = possible ? [...possible.values()].flat() : []
    if(matches.length)return {recordId:event.recordId,action:'review',reason:'possible_cross_source_duplicate',candidateCanonicalIds:[...new Set(matches.map(item=>item.canonicalId))]}
    if(!fp)return {recordId:event.recordId,action:'review',reason:'incomplete_cross_source_identity'}
    // Reserve locally, so a second provider within this same batch cannot be
    // proposed as another new event. Nothing here performs a database write.
    const stagingId='atlas-event-'+createHash('sha256').update(fp).digest('hex').slice(0,20)
    indexCandidate({...event,canonicalId:stagingId}, fp)
    return {recordId:event.recordId,action:'propose_new',stagingId,writePermitted:false,reason:'no_candidate_in_supplied_snapshot'}
  })
}
