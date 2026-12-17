import {createHash} from 'node:crypto'

const key = parts => JSON.stringify(parts)
const fingerprint = event => {
  if(!event.sportId||!event.rulesetId||!event.editionId||!event.kind||!event.roundId||!event.localDate||!Array.isArray(event.participantIds)||event.participantIds.length<2||event.participantIds.some(id=>!id||/^tbd$/i.test(id)))return null
  // Ordered participants are deliberate; no sorting or fuzzy name comparisons.
  return key([event.sportId,event.rulesetId,event.editionId,event.kind,event.roundId,event.localDate,...event.participantIds])
}
const namespaceKey = event => event.sourceId && event.sourceEventId ? key([event.sourceId,event.sourceEventId]) : null
function rejects(event){
  if(event.permissionStatus!=='permitted'||event.identityReview!=='approved')return 'source_or_identity_not_approved'
  if(event.visibility!=='public'||event.privateVenue||event.sensitiveVenue)return 'non_public_scope'
  if(!event.sourceId||!event.sourceEventId)return 'missing_stable_source_identity'
  if(!event.sportId||!event.rulesetId||!event.editionId||!event.kind)return 'missing_competition_identity'
  if(!['date','range','time'].includes(event.precision))return 'unknown_precision'
  if(!/^\d{4}-\d{2}-\d{2}$/.test(event.localDate||'')||!Number.isFinite(Date.parse(event.localDate))||new Date(event.localDate).toISOString().slice(0,10)!==event.localDate)return 'invalid_local_date'
  if(event.precision!=='time'&&event.startsAt)return 'date_only_cannot_claim_kickoff'
  if(event.precision==='time'&&(!event.originalTime||!event.timezone||!Number.isFinite(Date.parse(event.startsAt))))return 'unproven_time_or_timezone'
  if(event.kind==='bout'&&event.inheritedParentTime)return 'bout_inherits_parent_time'
  if(event.status==='live'&&!event.liveStateObservedAt)return 'inferred_live_state'
  return null
}
export function preflight(batch, existing=[]){
  const known=new Map(),candidates=new Map(),seen=new Map()
  for(const event of existing){
    const ns=namespaceKey(event)
    if(ns){if(known.has(ns)&&known.get(ns).canonicalId!==event.canonicalId)throw Error('Conflicting existing external mapping');known.set(ns,event)}
    const fp=fingerprint(event)
    if(fp){if(!candidates.has(fp))candidates.set(fp,[]);candidates.get(fp).push(event)}
  }
  return batch.map(event=>{
    const reason=rejects(event)
    if(reason)return {recordId:event.recordId,action:'review',reason}
    const ns=namespaceKey(event)
    if(seen.has(ns))return {recordId:event.recordId,action:'review',reason:'repeated_source_event_in_batch',firstRecordId:seen.get(ns)}
    seen.set(ns,event.recordId)
    const prior=known.get(ns)
    if(prior){
      if(['sportId','rulesetId','editionId','kind','roundId'].some(field=>prior[field]!==event[field])||key(prior.participantIds)!==key(event.participantIds))return {recordId:event.recordId,action:'review',reason:'source_uid_identity_conflict',canonicalId:prior.canonicalId}
      return {recordId:event.recordId,action:'update_existing',canonicalId:prior.canonicalId,reason:'exact_external_mapping',writePermitted:false}
    }
    const fp=fingerprint(event),matches=fp?candidates.get(fp)||[]:[]
    if(matches.length)return {recordId:event.recordId,action:'review',reason:'possible_cross_source_duplicate',candidateCanonicalIds:[...new Set(matches.map(item=>item.canonicalId))]}
    if(!fp)return {recordId:event.recordId,action:'review',reason:'incomplete_cross_source_identity'}
    // Reserve locally, so a second provider within this same batch cannot be
    // proposed as another new event. Nothing here performs a database write.
    const stagingId='atlas-event-'+createHash('sha256').update(fp).digest('hex').slice(0,20)
    candidates.set(fp,[{...event,canonicalId:stagingId}])
    return {recordId:event.recordId,action:'propose_new',stagingId,writePermitted:false,reason:'no_candidate_in_supplied_snapshot'}
  })
}
