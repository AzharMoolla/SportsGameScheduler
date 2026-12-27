import {scoreNewsworthiness} from '../media-bot/detector.mjs'
import {DAILY_AUDIT_CONFIG,rankRoundupCandidates,roundupFingerprint,selectRoundupEvents} from '../media-bot/roundups.mjs'
const day=86400000
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const clock=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/.test(v)&&date(v.slice(0,10))&&Number.isFinite(Date.parse(v))
const names={NFL:'nfl',NBA:'nba',NHL:'nhl',CFL:'cfl',MLB:'mlb',MLS:'mls','American Major League Soccer':'mls','English Premier League':'premier-league','Formula 1':'formula-1'}
export function normalizeAudienceReviews(reviews){
 return reviews.flatMap(review=>(review.cohorts||[]).map(c=>({...c,denominator:c.denominator||c.population||null,periodLabel:c.periodLabel||c.wave||null,observations:(c.observations||c.entityValues||c.values||[]).map(row=>Array.isArray(row)?{entityId:names[row[0]]||null,label:row[0],value:row[1]}:{entityId:row.entityId||names[row.entity]||null,label:row.entity||row.entityId,value:row.value})})))
}
function cohortErrors(c,{targetMarket,targetGeography,now,maxReviewAgeDays}){
 const reasons=[]
 if(c.permissionStatus!=='approved'||c.commercialUseApproved!==true||!c.permissionEvidence)reasons.push('audience_reuse_not_approved')
 if(c.market!==targetMarket)reasons.push('target_market_mismatch')
 if((c.geographyScope||'national')!==targetGeography)reasons.push('target_geography_mismatch')
 if(!c.id||!c.studyId||!c.metric||!c.denominator||!c.periodLabel)reasons.push('incomplete_cohort_definition')
 try{const url=new URL(c.source);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)reasons.push('invalid_cohort_source')}catch{reasons.push('invalid_cohort_source')}
 if(!c.metric?.endsWith('_percent'))reasons.push('unsupported_metric_for_percentage_rank')
 if(!date(c.periodStart)||!date(c.periodEnd)||c.periodStart>c.periodEnd||Date.parse(c.periodEnd)>now)reasons.push('invalid_measurement_period')
 if(!clock(c.reviewedAt)||Date.parse(c.reviewedAt)>now+300000||now-Date.parse(c.reviewedAt)>maxReviewAgeDays*day)reasons.push('review_missing_stale_or_future')
 if(!clock(c.validUntil)||Date.parse(c.validUntil)<now)reasons.push('cohort_expired_or_expiry_missing')
 const ids=new Set()
 for(const row of c.observations||[]){
  if(!row.entityId)reasons.push('unresolved_observation_entity')
  else if(ids.has(row.entityId))reasons.push('duplicate_or_contradictory_entity_fact')
  else ids.add(row.entityId)
  if(typeof row.value!=='number'||!Number.isFinite(row.value)||row.value<0||row.value>100)reasons.push('invalid_percentage')
 }
 if(!Array.isArray(c.observations)||!c.observations.length)reasons.push('empty_cohort')
 return [...new Set(reasons)]
}
export function audienceSidecars(events,{cohorts=[],identities=[],targetMarket,targetGeography='national',now=Date.now(),maxReviewAgeDays=180}={}){
 if(!targetMarket||!Number.isFinite(now)||!Number.isFinite(maxReviewAgeDays)||maxReviewAgeDays<1)throw Error('Explicit target market and valid review window required')
 const definitions=Array.isArray(identities)?identities:identities.entities||[]
 const aliases=new Map(),conflicts=new Set()
 for(const entity of definitions)for(const row of entity.catalogCandidates||[]){
  const id=row.catalogUuid
  if(aliases.has(id)&&aliases.get(id).researchId!==entity.researchId)conflicts.add(id)
  else aliases.set(id,entity)
 }
 const definition=c=>JSON.stringify([c.studyId,c.metric,c.denominator,c.market,c.geographyScope||'national',c.periodStart,c.periodEnd])
 const duplicateCohorts=new Set(cohorts.filter((c,i)=>cohorts.some((x,j)=>j!==i&&(x.id===c.id||definition(x)===definition(c)))).map(c=>c.id))
 return events.map(event=>{
  const kind=event.announcementKind||(event.sportKey==='combat_sports'?'fight_announcement':event.sportKey==='motorsport'?'race_schedule':'fixture_confirmed')
  const baselineScore=scoreNewsworthiness(event,kind),entity=aliases.get(event.leagueId)
  const identityReasons=[]
  if(!entity||conflicts.has(event.leagueId))identityReasons.push('competition_identity_unresolved_or_conflicting')
  else if(entity.audienceJoinStatus!=='approved')identityReasons.push('competition_audience_join_not_approved')
  if(entity&&entity.sport!==event.sportKey)identityReasons.push('event_competition_sport_conflict')
  const comparisons=cohorts.map(c=>{
   const reasons=[...identityReasons,...cohortErrors(c,{targetMarket,targetGeography,now,maxReviewAgeDays})]
   if(duplicateCohorts.has(c.id))reasons.push('duplicate_or_contradictory_cohort')
   const observation=(c.observations||[]).find(row=>row.entityId===entity?.researchId)
   if(!observation)reasons.push('competition_not_measured_in_cohort')
   const uniqueReasons=[...new Set(reasons)]
   return {cohortId:c.id,studyId:c.studyId||null,metric:c.metric||null,denominator:c.denominator||null,market:c.market||null,geographyScope:c.geographyScope||'national',period:c.periodLabel||null,entityId:entity?.researchId||null,rank:uniqueReasons.length?null:1+c.observations.filter(row=>row.value>observation.value).length,value:uniqueReasons.length?null:observation.value,measuredEntities:c.observations?.length||0,reasons:uniqueReasons}
  })
  return {eventId:event.id||null,leagueId:event.leagueId||null,audienceEntityId:entity?.researchId||null,baselineScore,comparisons,writePermitted:false,selectionChanged:false}
 })
}

export function auditDailyRoundup(snapshot,{cohorts=[],identities=[],targetMarket,targetGeography='national',expectedRevision=null}={}){
 if(snapshot?.schemaVersion!==1||snapshot.selectorConfig!==DAILY_AUDIT_CONFIG){
  throw Error('Unsupported daily snapshot schema or selection configuration')
 }
 if(!clock(snapshot.capturedAt)||!Array.isArray(snapshot.candidates)||!Array.isArray(snapshot.selectedIds)||!Array.isArray(snapshot.publishedIds)){
  throw Error('Dated candidates, captured selection and recorded publication IDs are required')
 }
 const validRevision=revision=>revision===null||(typeof revision==='string'&&/^[a-f0-9]{40}$/i.test(revision))
 if(!validRevision(snapshot.codeRevision)||!validRevision(expectedRevision))throw Error('Invalid capture or expected revision')
 const now=Date.parse(snapshot.capturedAt)
 const end=now+day
 const ids=new Set()
 for(const candidate of snapshot.candidates){
  if(typeof candidate?.id!=='string'||!candidate.id||ids.has(candidate.id)){
   throw Error('Expected exactly one candidate per event ID')
  }
  ids.add(candidate.id)
  const start=Date.parse(candidate.startsAt)
  if(!clock(candidate.startsAt)||start<now||start>end){
   throw Error('Candidate starts outside the captured daily window')
  }
 }
 const {selectedIds,publishedIds}=snapshot
 for(const slate of [selectedIds,publishedIds]){
  if(slate.length>7||new Set(slate).size!==slate.length||slate.some(id=>!ids.has(id))){
   throw Error('The selected and published IDs must match the captured candidate universe')
  }
 }
 const baseline=selectRoundupEvents(snapshot.candidates,'daily')
 const eligible=rankRoundupCandidates(snapshot.candidates,'daily')
 const comparisons=audienceSidecars(eligible,{cohorts,identities,targetMarket,targetGeography,now})
 const baselineIds=baseline.map(event=>event.id)
 const selected=new Set(baselineIds),published=new Set(publishedIds)
 return {
  capturedAt:snapshot.capturedAt,dailyKey:roundupFingerprint('daily',new Date(now)),targetMarket,targetGeography,
  codeRevision:snapshot.codeRevision,selectorConfig:snapshot.selectorConfig,
  sameCodeRevision:snapshot.codeRevision&&expectedRevision?snapshot.codeRevision.toLowerCase()===expectedRevision.toLowerCase():null,
  candidateCount:ids.size,eligibleCount:eligible.length,baselineIds,selectedIds,publishedIds,
  baselineMatchesCaptured:baselineIds.length===selectedIds.length&&baselineIds.every((id,index)=>id===selectedIds[index]),
  baselineMatchesPublished:baselineIds.length===publishedIds.length&&baselineIds.every((id,index)=>id===publishedIds[index]),
  baselineOnly:baselineIds.filter(id=>!published.has(id)),publishedOnly:publishedIds.filter(id=>!selected.has(id)),
  baselineWithComparableEvidence:comparisons.filter(row=>selected.has(row.eventId)&&row.comparisons.some(item=>item.rank!==null)).length,
  comparisons,selectionChanged:false,publicationEligible:false,
 }
}
