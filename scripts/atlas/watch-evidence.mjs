// Pure staging resolver. No network, playback probe, customer location or writes.
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
const timestamp=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)&&date(value.slice(0,10))&&Number.isFinite(Date.parse(value))
function publicUrl(value){
  try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||[...u.searchParams.keys()].some(k=>/token|secret|key|sig|auth|session|credential|jwt|code|expires/i.test(k)))return null;u.hash='';return u.href}catch{return null}
}
function matchSubject(subject,query){
  if(!subject||!['event','edition','season','competition','directory'].includes(subject.kind))return false
  if(subject.kind==='directory')return query.directoryRef===subject.researchRef
  return Boolean((subject.researchRef&&query[subject.kind+'Ref']===subject.researchRef)||(subject.canonicalId&&query[subject.kind+'Id']===subject.canonicalId))
}
const official=type=>['official_federation','official_event','official_broadcaster','official_rights_holder'].includes(type)
const recent=(value,now,hours)=>timestamp(value)&&Date.parse(value)<=now+300000&&now-Date.parse(value)<=hours*3600000
// Service coverage is a separate, explicit country assertion, never expanded from rights.
function scopeState(evidence,query){
  if(!evidence||!matchSubject(evidence.subject,query)||!Array.isArray(evidence.contentKinds)||!evidence.contentKinds.includes(query.contentKind))return 'unknown'
  const t=evidence.territory||{}
  if(t.excludedMarkets?.includes(query.market)||query.subnationalRegion&&t.excludedSubnationalRegions?.includes(query.subnationalRegion))return 'excluded'
  if(!Array.isArray(t.includedMarkets)||!t.includedMarkets.includes(query.market)||!['none','reviewed'].includes(t.subnationalRestrictions))return 'unknown'
  if((t.includedSubnationalRegions?.length||t.excludedSubnationalRegions?.length)&&!query.subnationalRegion)return 'unknown'
  if(t.includedSubnationalRegions?.length&&!t.includedSubnationalRegions.includes(query.subnationalRegion))return 'unknown'
  return 'included'
}
function validEvidenceWindow(evidence,now){
  const {validFrom,validUntil}=evidence
  return (validFrom==null||timestamp(validFrom)&&now>=Date.parse(validFrom))&&(validUntil==null||timestamp(validUntil)&&now<Date.parse(validUntil))&&(validFrom==null||validUntil==null||Date.parse(validFrom)<Date.parse(validUntil))
}
function serviceState(platform,query,now,maxAge){
  const e=platform.serviceEvidence
  if(!e||e.private===true||e.visibility==='private'||e.status!=='reviewed_available'||e.sourceCheckStatus&&e.sourceCheckStatus!=='success'||publicUrl(e.destinationUrl)!==publicUrl(platform.url)||!official(e.sourceType)||!publicUrl(e.sourceUrl)||!recent(e.observedAt,now,maxAge)||!validEvidenceWindow(e,now)||!['providerRef','serviceRef','packageRef'].every(k=>typeof e[k]==='string'&&e[k].trim()))return 'unknown'
  return scopeState(e,query)
}
function playbackMatches(platform,query,now){
  // Nested proof is bound to this exact destination and service/package identity.
  const e=platform.playbackEvidence,s=platform.serviceEvidence
  return e?.status==='successful_test'&&e.private!==true&&e.visibility!=='private'&&publicUrl(e.destinationUrl)===publicUrl(platform.url)&&['providerRef','serviceRef','packageRef'].every(k=>e[k]===s[k])&&scopeState(e,query)==='included'&&recent(e.verifiedAt,now,24)&&validEvidenceWindow(e,now)
}
function announcementWindow(row,query){
  if(row.announcementStatus!=='official_announcement_verified')return null
  if(row.eventLocalStartDate!=null||row.eventLocalEndDateInclusive!=null){
    if(!date(row.eventLocalStartDate)||!date(row.eventLocalEndDateInclusive)||row.eventLocalEndDateInclusive<row.eventLocalStartDate)return ['held','invalid_edition_dates']
    if(query.contentKind==='live'){
      if(!query.asOfLocalDate)return ['announcement','date_only_edition_no_local_context']
      if(query.asOfLocalDate<row.eventLocalStartDate)return ['announcement_future','official_future_announcement']
      if(query.asOfLocalDate>row.eventLocalEndDateInclusive)return ['expired','live_edition_ended']
    }
  }
  return null
}
export function resolveWatchEvidence(rows,query,options={}){
  const {now=Date.now(),sourceObservedAt=null,maxObservationAgeHours=48}=options
  if(!Array.isArray(rows)||rows.length>1000||!query||!Number.isFinite(now)||!Number.isFinite(maxObservationAgeHours)||maxObservationAgeHours<1||maxObservationAgeHours>2160)throw Error('Invalid bounded watch request')
  if(!['live','replay','highlights','audio'].includes(query.contentKind)||!(/^[A-Z]{2}$/.test(query.market||'')))throw Error('Explicit market and content kind required')
  if(query.asOfLocalDate!=null&&!date(query.asOfLocalDate))throw Error('Invalid local calendar date')
  if(query.subnationalRegion!=null&&(typeof query.subnationalRegion!=='string'||query.subnationalRegion.length>100||!query.subnationalRegion.startsWith(query.market+'-')))throw Error('Invalid subnational region')
  const observations=[],blackouts=new Set(),linkOffers=new WeakMap(),uncertainObservations=new WeakSet()
  const offerKey=p=>JSON.stringify(['providerRef','serviceRef','packageRef'].map(k=>p.serviceEvidence[k]).concat(publicUrl(p.url)))
  const links=platforms=>platforms.map(p=>{const link={name:p.name,url:publicUrl(p.url)};linkOffers.set(link,offerKey(p));return link})
  for(const row of rows){
    if(!row||typeof row!=='object'||row.visibility==='private'||row.private===true){observations.push({observationId:null,state:'held',reason:'non_public_or_invalid'});continue}
    if(!matchSubject(row.subject,query))continue
    const result={observationId:typeof row.observationId==='string'?row.observationId:null,state:'held',reason:null,playbackVerified:false,productionImportEligible:false,sourceUrl:null,platforms:[]}
    let unresolvedOffers=false
    const hold=(state,reason)=>{const observation={...result,state,reason};if(unresolvedOffers)uncertainObservations.add(observation);observations.push(observation)}
    const source=publicUrl(row.sourceUrl)
    if(!source){hold('held','unsafe_source_url');continue}
    result.sourceUrl=source
    if(row.announcementStatus==='historical_excluded_from_current_recommendation'){hold('expired','historical_edition');continue}
    if(!official(row.sourceType)){hold('held','unverified_authority');continue}
    const observed=row.observedAt??sourceObservedAt
    if(!timestamp(observed)||Date.parse(observed)>now+300000||now-Date.parse(observed)>maxObservationAgeHours*3600000){hold('unknown','stale_or_invalid_source_observation');continue}
    if(row.sourceCheckStatus&&row.sourceCheckStatus!=='success'){hold('unknown','source_check_failed');continue}
    const territory=row.territory||{}
    if(territory.excludedMarkets?.includes(query.market)){hold('unavailable','territory_explicitly_excluded');continue}
    const included=Array.isArray(territory.includedMarkets)&&territory.includedMarkets.includes(query.market)
    const worldwide=territory.scope==='worldwide_explicit_announcement'&&row.announcementStatus==='official_announcement_verified'
    if(!included&&!worldwide){hold(row.subject.kind==='directory'?'directory':'unknown','territory_unknown_or_not_evidenced');continue}
    const countries=territory.includedSubnationalRegions
    if(Array.isArray(territory.excludedSubnationalRegions)&&query.subnationalRegion&&territory.excludedSubnationalRegions.includes(query.subnationalRegion)){hold('unavailable','subnational_explicitly_excluded');continue}
    const hasRegionalRules=Array.isArray(countries)&&countries.length||territory.excludedSubnationalRegions?.length
    if(hasRegionalRules&&!query.subnationalRegion){hold('unknown','subnational_context_required');continue}
    if(Array.isArray(countries)&&countries.length&&!countries.includes(query.subnationalRegion)){hold('unknown','subnational_not_evidenced');continue}
    if(row.legalRightsStart!=null||row.legalRightsEnd!=null){
      if(row.legalRightsStart!=null&&!timestamp(row.legalRightsStart)||row.legalRightsEnd!=null&&!timestamp(row.legalRightsEnd)){hold('held','invalid_rights_window');continue}
      if(row.legalRightsStart!=null&&row.legalRightsEnd!=null&&Date.parse(row.legalRightsEnd)<=Date.parse(row.legalRightsStart)){hold('held','reversed_rights_window');continue}
      if(row.legalRightsStart!=null&&now<Date.parse(row.legalRightsStart)){hold('announcement_future','rights_not_started');continue}
      if(row.legalRightsEnd!=null&&now>=Date.parse(row.legalRightsEnd)){hold('expired','rights_expired');continue}
    }
    if(row.validLocalStartDate!=null||row.validLocalEndDateInclusive!=null){
      if(!date(row.validLocalStartDate)||!date(row.validLocalEndDateInclusive)||row.validLocalEndDateInclusive<row.validLocalStartDate){hold('held','invalid_local_validity');continue}
      if(!query.asOfLocalDate){hold('unknown','local_date_context_required');continue}
      if(query.asOfLocalDate>row.validLocalEndDateInclusive){hold('expired','local_date_window_ended');continue}
      if(query.asOfLocalDate<row.validLocalStartDate){hold('announcement_future','local_date_window_not_started');continue}
    }
    if(!Array.isArray(row.contentKinds)||!row.contentKinds.includes(query.contentKind)){hold('unknown','content_kind_not_evidenced');continue}
    const candidates=(row.platforms||[]).filter(p=>typeof p.name==='string'&&p.name&&publicUrl(p.url))
    if(row.blackoutStatus==='blocked'&&row.blackoutContentKind===query.contentKind){
      const editionGate=announcementWindow(row,query)
      if(editionGate){hold(...editionGate);continue}
      // A reviewed single-offer row supplies identity via its nested service
      // proof. Multi-offer notices need a reviewed adapter, never guessed scope.
      if(row.platforms?.length!==1||candidates.length!==1||!['none','reviewed'].includes(territory.subnationalRestrictions)||serviceState(candidates[0],query,now,maxObservationAgeHours)!=='included'){
        hold('held','blackout_offer_scope_unresolved');continue
      }
      blackouts.add(offerKey(candidates[0]))
      hold('unavailable','verified_blackout');continue
    }
    // Observations also expose links: apply country/service scope before every
    // directory or announcement return, not just the verified destination gate.
    const services=candidates.filter(p=>serviceState(p,query,now,maxObservationAgeHours)==='included')
    unresolvedOffers=candidates.some(p=>serviceState(p,query,now,maxObservationAgeHours)==='unknown')
    result.platforms=links(services)
    if(row.subject.kind==='directory'){hold('directory','official_destination_only');continue}
    const editionGate=announcementWindow(row,query)
    if(editionGate){hold(...editionGate);continue}
    const regionalUnknown=!['none','reviewed'].includes(territory.subnationalRestrictions)
    if(regionalUnknown||row.blackoutStatus!=='clear'){hold(row.announcementStatus==='official_announcement_verified'?'announcement':'unknown','local_restrictions_or_blackout_unverified');continue}
    if(!services.length){hold(candidates.length&&candidates.every(p=>serviceState(p,query,now,maxObservationAgeHours)==='excluded')?'unavailable':'unknown','service_availability_not_evidenced_for_context');continue}
    const verified=services.filter(p=>playbackMatches(p,query,now))
    unresolvedOffers=unresolvedOffers||services.some(p=>!playbackMatches(p,query,now))
    // Official announcement routes remain scoped information, not playback proof.
    // Ordinary unknown rows still expose only recently verified playback links.
    result.platforms=links(!verified.length&&row.announcementStatus==='official_announcement_verified'?services:verified)
    if(!verified.length){hold(row.announcementStatus==='official_announcement_verified'?'announcement':'unknown','playback_not_recently_verified_for_content');continue}
    Object.assign(result,{playbackVerified:true,accessCost:['free','subscription','ppv'].includes(row.accessCost)?row.accessCost:'unknown',loginRequired:['yes','no'].includes(row.loginRequired)?row.loginRequired:'unknown'})
    hold('verified_destination','reviewed_evidence_not_an_entitlement_guarantee')
  }
  // Every link gets the same effective decision, including early observations.
  // Internal exact identity is deliberately absent from the public output.
  for(const observation of observations){
    const before=observation.platforms?.length||0
    if(before)observation.platforms=observation.platforms.filter(p=>!blackouts.has(linkOffers.get(p)))
    if(before&&!observation.platforms.length&&observation.state==='verified_destination'){
      observation.state=uncertainObservations.has(observation)?'unknown':'unavailable'
      observation.reason=uncertainObservations.has(observation)?'other_offer_availability_unknown':'verified_blackout'
      observation.playbackVerified=false
    }
  }
  const available=observations.filter(o=>o.state==='verified_destination')
  const unknown=observations.some(o=>['unknown','held'].includes(o.state)||uncertainObservations.has(o))
  return {market:query.market,contentKind:query.contentKind,state:available.length?'verified_destination':observations.some(o=>o.state.startsWith('announcement'))?'announcement':observations.some(o=>o.state==='directory')?'directory':unknown?'unknown':observations.some(o=>o.state==='unavailable')?'unavailable':'unknown',availabilityScope:'reviewed_offers_only',marketWideUnavailable:false,destinations:available,observations,productionImportEligible:false}
}
