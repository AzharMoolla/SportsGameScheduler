import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time.ts'

// Pure data projection for the Design chat.
export function globePayload(events,{now=Date.now(),windowHours=24,limit=500,viewerDay}={}){
  if(!Number.isFinite(now)||!Number.isFinite(windowHours)||windowHours<1||windowHours>24*30||!Number.isInteger(limit)||limit<1||limit>500)throw Error('Invalid bounded globe request')
  const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
  const validTimestamp=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/.test(value)&&validDate(value.slice(0,10))&&Number.isFinite(Date.parse(value))
  const dateFormatters = new Map()
  function localDateIn(timestamp, timeZone) {
    const zone = effectiveTimeZone(timeZone, timestamp)
    if (!dateFormatters.has(zone)) {
      dateFormatters.set(zone, new Intl.DateTimeFormat('en-CA', {timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit'}))
    }
    const parts = Object.fromEntries(dateFormatters.get(zone).formatToParts(timestamp).map(part => [part.type, part.value]))
    return [parts.year, parts.month, parts.day].join('-')
  }
  const horizon = now + windowHours * 3600_000
  if (viewerDay !== undefined) {
    const {date, timeZone} = viewerDay ?? {}
    if (!validDate(date) || typeof timeZone !== 'string' || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(timeZone)) {
      throw Error('Viewer day requires an ISO date and named timezone')
    }
    const today = localDateIn(now, timeZone)
    const lastDay = localDateIn(horizon, timeZone)
    if (date < today || date > lastDay) throw Error('Viewer day is outside the globe window')
  }
  const markers=[],listOnly=[],rejected=[]
  // A conflicting repeated canonical ID must not publish whichever row happened
  // to arrive first. Identical repeats collapse; conflicting facts hold the group.
  const groups=new Map()
  const fields=['visibility','customLeagueId','privateVenue','sensitiveVenue','permissionStatus','identityStatus','observedAt','sourceUrl','status','precision','startsAt','timezone','localStartDate','localEndDate','liveStateObservedAt','sportRef','title','placeLabel','placePrecision','coordinateStatus','latitude','longitude']
  for(const event of events){
    if(!event.canonicalId)continue
    const signature=JSON.stringify([...fields.map(key=>event[key]??null),Boolean(event.coordinateEvidence)])
    const group=groups.get(event.canonicalId)||{signatures:new Set(),allPublic:true}
    group.signatures.add(signature)
    group.allPublic&&=event.visibility==='public'&&!event.customLeagueId&&!event.privateVenue&&!event.sensitiveVenue
    groups.set(event.canonicalId,group)
  }
  const seen=new Set()
  for(const event of events){
    let reason=null
    const publicScope=event.visibility==='public'&&!event.customLeagueId&&!event.privateVenue&&!event.sensitiveVenue
    const group=groups.get(event.canonicalId)
    if(!publicScope)reason='non_public'
    if(!reason&&group?.signatures.size>1)reason='conflicting_canonical_group'
    if(!reason&&(!event.canonicalId||seen.has(event.canonicalId)))reason='missing_or_repeated_canonical_id'
    else if(!reason)seen.add(event.canonicalId)
    if(!reason&&(event.permissionStatus!=='permitted'||event.identityStatus!=='verified'))reason='unreviewed'
    const observed=Date.parse(event.observedAt)
    if(!reason&&(!validTimestamp(event.observedAt)||observed>now+5*60_000||now-observed>48*3600_000))reason='stale_or_invalid_observation'
    if(!reason)try{const url=new URL(event.sourceUrl);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)reason='invalid_source_url'}catch{reason='invalid_source_url'}
    if(!reason&&!['scheduled','live'].includes(event.status))reason='not_upcoming_or_live'
    if(!reason&&!['date','range','time'].includes(event.precision))reason='invalid_precision'
    const timed=event.precision==='time',start=Date.parse(timed?event.startsAt:event.localStartDate)
    const end=event.precision==='range'?Date.parse(event.localEndDate)+86400_000:start+86400_000
    if(!reason&&!timed&&(!validDate(event.localStartDate)||(event.precision==='range'&&(!validDate(event.localEndDate)||event.localEndDate<event.localStartDate))))reason='invalid_date'
    let localStartDate=event.localStartDate||null
    if(!reason&&timed){
      if (!event.timezone || !validTimestamp(event.startsAt)) reason = 'invalid_time'
      else try {
        const derived = localDateIn(start, event.timezone)
        if (event.localStartDate && event.localStartDate !== derived) reason = 'local_date_mismatch'
        else localStartDate = derived
      } catch { reason = 'invalid_timezone' }
    }
    const outsideRollingWindow = timed ? start > horizon || (event.status !== 'live' && start < now)
      : !viewerDay && (start > horizon || end <= now)
    if (!reason && (!Number.isFinite(start) || (!timed && !Number.isFinite(end)) || outsideRollingWindow)) {
      reason = 'outside_window_or_invalid_date'
    }
    if (!reason && viewerDay) {
      const matchesDay = timed ? localDateIn(start, viewerDay.timeZone) === viewerDay.date
        : localStartDate <= viewerDay.date && (event.precision === 'range' ? event.localEndDate : localStartDate) >= viewerDay.date
      if (!matchesDay) reason = 'outside_viewer_day'
    }
    // Never infer live from date/time. Pulse eligibility needs its own fresh
    // status observation, and only exact-time events can carry it.
    const liveObserved=Date.parse(event.liveStateObservedAt)
    const live=event.status==='live'&&timed&&start<=now+5*60_000&&start>=now-7*86400_000&&validTimestamp(event.liveStateObservedAt)&&liveObserved<=now+5*60_000&&now-liveObserved<=15*60_000
    if(!reason&&event.status==='live'&&!live)reason='unverified_live_state'
    if(reason){rejected.push({canonicalId:publicScope&&group?.allPublic?event.canonicalId||null:null,reason});continue}
    const output={canonicalId:event.canonicalId,sportRef:event.sportRef,title:event.title,status:live?'live':'scheduled',precision:event.precision,startsAt:timed?event.startsAt:null,localStartDate,localEndDate:event.localEndDate||null,timezone:timed?event.timezone:null,observedAt:event.observedAt,sourceAgeSeconds:Math.max(0,Math.floor((now-observed)/1000)),sourceUrl:event.sourceUrl,eventPath:'/events/'+encodeURIComponent(event.canonicalId),placeLabel:event.placeLabel||'Location unconfirmed',placePrecision:event.placePrecision||'unknown',sortAt:start}
    const located=['venue','city'].includes(event.placePrecision)&&event.coordinateStatus==='verified'&&typeof event.latitude==='number'&&event.latitude>=-90&&event.latitude<=90&&typeof event.longitude==='number'&&event.longitude>=-180&&event.longitude<=180&&event.coordinateEvidence
    if(located)markers.push({...output,latitude:event.latitude,longitude:event.longitude,coordinateStatus:'verified'})
    else listOnly.push({...output,locationReason:'no_verified_point_at_stated_precision'})
  }
  const sort=(a,b)=>a.sortAt-b.sortAt||a.canonicalId.localeCompare(b.canonicalId)
  const clean=row=>{const {sortAt,...rest}=row;return rest}
  return {generatedAt:new Date(now).toISOString(),windowHours,
    ...(viewerDay ? { viewerDay:{date:viewerDay.date,timeZone:viewerDay.timeZone,untimedBasis:'event_local_label'} } : {}), markers:markers.sort(sort).slice(0,limit).map(clean),listOnly:listOnly.sort(sort).slice(0,limit).map(clean),rejected,counts:{eligibleMarkers:markers.length,eligibleListOnly:listOnly.length,rejected:rejected.length},truncated:markers.length>limit||listOnly.length>limit,maxRowsPerCollection:limit}
}
