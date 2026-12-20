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
export function resolveWatchEvidence(rows,query,options={}){
  const {now=Date.now(),sourceObservedAt=null,maxObservationAgeHours=48}=options
  if(!Array.isArray(rows)||rows.length>1000||!query||!Number.isFinite(now)||!Number.isFinite(maxObservationAgeHours)||maxObservationAgeHours<1||maxObservationAgeHours>2160)throw Error('Invalid bounded watch request')
  if(!['live','replay','highlights','audio'].includes(query.contentKind)||!(/^[A-Z]{2}$/.test(query.market||'')))throw Error('Explicit market and content kind required')
  if(query.asOfLocalDate!=null&&!date(query.asOfLocalDate))throw Error('Invalid local calendar date')
  if(query.subnationalRegion!=null&&(typeof query.subnationalRegion!=='string'||query.subnationalRegion.length>100||!query.subnationalRegion.startsWith(query.market+'-')))throw Error('Invalid subnational region')
  const observations=[],blackouts=[]
  for(const row of rows){
    if(!row||typeof row!=='object'||row.visibility==='private'||row.private===true){observations.push({observationId:null,state:'held',reason:'non_public_or_invalid'});continue}
    if(!matchSubject(row.subject,query))continue
    const result={observationId:typeof row.observationId==='string'?row.observationId:null,state:'held',reason:null,playbackVerified:false,productionImportEligible:false,sourceUrl:null,platforms:[]}
    const hold=(state,reason)=>{observations.push({...result,state,reason})}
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
      if(row.legalRightsStart&&!timestamp(row.legalRightsStart)||row.legalRightsEnd&&!timestamp(row.legalRightsEnd)){hold('held','invalid_rights_window');continue}
      if(row.legalRightsStart&&row.legalRightsEnd&&Date.parse(row.legalRightsEnd)<=Date.parse(row.legalRightsStart)){hold('held','reversed_rights_window');continue}
      if(row.legalRightsStart&&now<Date.parse(row.legalRightsStart)){hold('announcement_future','rights_not_started');continue}
      if(row.legalRightsEnd&&now>=Date.parse(row.legalRightsEnd)){hold('expired','rights_expired');continue}
    }
    if(row.validLocalStartDate!=null||row.validLocalEndDateInclusive!=null){
      if(!date(row.validLocalStartDate)||!date(row.validLocalEndDateInclusive)||row.validLocalEndDateInclusive<row.validLocalStartDate){hold('held','invalid_local_validity');continue}
      if(!query.asOfLocalDate){hold('unknown','local_date_context_required');continue}
      if(query.asOfLocalDate>row.validLocalEndDateInclusive){hold('expired','local_date_window_ended');continue}
      if(query.asOfLocalDate<row.validLocalStartDate){hold('announcement_future','local_date_window_not_started');continue}
    }
    if(row.blackoutStatus==='blocked'&&row.blackoutContentKind===query.contentKind){
      // League Pass blackout does not imply a different broadcaster is blocked.
      const names=(row.platforms||[]).filter(p=>publicUrl(p.url)&&typeof p.name==='string').map(p=>p.name)
      if(!names.length){hold('held','blackout_platform_scope_unknown');continue}
      blackouts.push(...names)
      hold('unavailable','verified_blackout');continue
    }
    if(!Array.isArray(row.contentKinds)||!row.contentKinds.includes(query.contentKind)){hold('unknown','content_kind_not_evidenced');continue}
    const candidates=(row.platforms||[]).filter(p=>typeof p.name==='string'&&p.name&&publicUrl(p.url))
    // Observations also expose links: apply country/service scope before every
    // directory or announcement return, not just the verified destination gate.
    const services=candidates.filter(p=>serviceState(p,query,now,maxObservationAgeHours)==='included')
    result.platforms=services.map(p=>({name:p.name,url:publicUrl(p.url)}))
    if(row.subject.kind==='directory'){hold('directory','official_destination_only');continue}
    if(row.announcementStatus==='official_announcement_verified'){
      if(row.eventLocalStartDate&&(!date(row.eventLocalStartDate)||!date(row.eventLocalEndDateInclusive)||row.eventLocalEndDateInclusive<row.eventLocalStartDate)){hold('held','invalid_edition_dates');continue}
      if(query.contentKind==='live'&&row.eventLocalStartDate){
        if(!query.asOfLocalDate){hold('announcement','date_only_edition_no_local_context');continue}
        if(query.asOfLocalDate<row.eventLocalStartDate){hold('announcement_future','official_future_announcement');continue}
        if(query.asOfLocalDate>row.eventLocalEndDateInclusive){hold('expired','live_edition_ended');continue}
      }
    }
    const regionalUnknown=!['none','reviewed'].includes(territory.subnationalRestrictions)
    if(regionalUnknown||row.blackoutStatus!=='clear'){hold(row.announcementStatus==='official_announcement_verified'?'announcement':'unknown','local_restrictions_or_blackout_unverified');continue}
    if(!services.length){hold(candidates.length&&candidates.every(p=>serviceState(p,query,now,maxObservationAgeHours)==='excluded')?'unavailable':'unknown','service_availability_not_evidenced_for_context');continue}
    const verified=services.filter(p=>playbackMatches(p,query,now))
    result.platforms=verified.map(p=>({name:p.name,url:publicUrl(p.url)}))
    if(!verified.length){hold(row.announcementStatus==='official_announcement_verified'?'announcement':'unknown','playback_not_recently_verified_for_content');continue}
    observations.push({...result,state:'verified_destination',reason:'reviewed_evidence_not_an_entitlement_guarantee',playbackVerified:true,accessCost:['free','subscription','ppv'].includes(row.accessCost)?row.accessCost:'unknown',loginRequired:['yes','no'].includes(row.loginRequired)?row.loginRequired:'unknown'})
  }
  const available=observations.filter(o=>o.state==='verified_destination').map(o=>({...o,platforms:o.platforms.filter(p=>!blackouts.includes(p.name))})).filter(o=>o.platforms.length)
  return {market:query.market,contentKind:query.contentKind,state:available.length?'verified_destination':observations.some(o=>o.state.startsWith('announcement'))?'announcement':observations.some(o=>o.state==='directory')?'directory':observations.some(o=>o.state==='unavailable')?'unavailable':'unknown',destinations:available,observations,productionImportEligible:false}
}
