// Aggregation over complete, already reviewed globe output; no coordinates inferred.
const levels=['country','region','city','venue']
const cmp=(a,b)=>a<b?-1:a>b?1:0
const text=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(v)
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const validTime=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(v)&&validDate(v.slice(0,10))&&Number.isFinite(Date.parse(v))
export function geographyGroups(payload,placeAssignments=[],{now=Date.now(),maxGroups=500,maxIdsPerGroup=100,maxItems=500,maxPayloadAgeMinutes=15}={}){
  if(!Number.isFinite(now)||!payload||!Array.isArray(payload.markers)||!Array.isArray(payload.listOnly)||payload.truncated!==false||!Array.isArray(placeAssignments))throw Error('Complete reviewed globe payload required; truncated or unknown input would bias counts')
  if(!Number.isFinite(maxPayloadAgeMinutes)||maxPayloadAgeMinutes<=0||maxPayloadAgeMinutes>15)throw Error('Payload freshness bound must be at most 15 minutes')
  if(!validTime(payload.generatedAt)||Date.parse(payload.generatedAt)>now||now-Date.parse(payload.generatedAt)>maxPayloadAgeMinutes*60000)throw Error('Fresh nonfuture reviewed globe generation required')
  const rows=[...payload.markers,...payload.listOnly]
  if(rows.length>10000||placeAssignments.length>10000)throw Error('Aggregation input budget exceeded')
  for(const n of [maxGroups,maxIdsPerGroup,maxItems])if(!Number.isInteger(n)||n<1||n>1000)throw Error('Invalid output budget')
  const events=new Map(),rejected=[],privateIds=new Set()
  for(const row of rows){
    if(!row||typeof row!=='object')continue
    if(row.visibility==='private'||row.privateVenue||row.sensitiveVenue||row.customLeagueId){if(text(row.canonicalId,200))privateIds.add(row.canonicalId);rejected.push({canonicalId:null,reason:'non_public'});continue}
    if(!text(row.canonicalId,200)||!text(row.title,400)||!text(row.sportRef,200)){rejected.push({canonicalId:null,reason:'invalid_public_identity'});continue}
    if(!['scheduled','live'].includes(row.status)||!['time','date','range'].includes(row.precision)||!validTime(row.observedAt)||Date.parse(row.observedAt)>now+300000||now-Date.parse(row.observedAt)>48*3600000){rejected.push({canonicalId:row.canonicalId,reason:'invalid_or_stale_event'});continue}
    if(!validDate(row.localStartDate)||(row.precision==='time'&&!validTime(row.startsAt))||(row.precision==='range'&&(!validDate(row.localEndDate)||row.localEndDate<row.localStartDate))||(row.status==='live'&&row.precision!=='time')){rejected.push({canonicalId:row.canonicalId,reason:'invalid_event_precision'});continue}
    const start=Date.parse(row.precision==='time'?row.startsAt:row.localStartDate)
    const end=Date.parse(row.precision==='range'?row.localEndDate:row.localStartDate)+86400000
    if(start>now+30*86400000||(row.precision==='time'&&row.status==='scheduled'&&start<now)||(row.precision!=='time'&&end<=now)||(row.status==='live'&&(start>now+300000||start<now-7*86400000))){rejected.push({canonicalId:row.canonicalId,reason:'outside_reviewed_time_window'});continue}
    const event={canonicalId:row.canonicalId,title:row.title,sportRef:row.sportRef,status:row.status,precision:row.precision,startsAt:row.precision==='time'?row.startsAt:null,localStartDate:row.localStartDate,localEndDate:row.precision==='range'?row.localEndDate:null,eventPath:'/events/'+encodeURIComponent(row.canonicalId)}
    const fp=JSON.stringify(event)
    if(events.has(row.canonicalId)){const old=events.get(row.canonicalId);if(old.fp!==fp)old.conflict=true;rejected.push({canonicalId:row.canonicalId,reason:'duplicate_canonical_id'})}
    else events.set(row.canonicalId,{event,fp,conflict:false})
  }
  for(const [id,e]of events)if(e.conflict||privateIds.has(id)){events.delete(id);rejected.push({canonicalId:privateIds.has(id)?null:id,reason:'conflicting_or_private_canonical_id'})}
  for(const rejection of rejected)if(privateIds.has(rejection.canonicalId))rejection.canonicalId=null
  const assignments=new Map(),registry=new Map(),badPlaces=new Set(),assignmentErrors=new Map()
  for(const assignment of placeAssignments){
    if(!assignment||!events.has(assignment.canonicalId))continue
    const id=assignment.canonicalId
    if(assignment.private||assignment.sensitive||!Array.isArray(assignment.paths)||assignment.paths.length>20){assignmentErrors.set(id,'unreviewed_or_private_hierarchy');continue}
    if(!assignments.has(id))assignments.set(id,[])
    for(const path of assignment.paths){
      if(!Array.isArray(path)||path.length<1||path.length>4){assignmentErrors.set(id,'invalid_hierarchy');continue}
      let valid=true,parentId=null
      for(let i=0;i<path.length;i++){
        const place=path[i]
        if(!place||place.kind!==levels[i]||place.verified!==true||!text(place.id,200)||!text(place.label,160)||place.parentId!==parentId||place.private||place.sensitive){valid=false;break}
        parentId=place.id
      }
      if(!valid){assignmentErrors.set(id,'incomplete_or_unverified_hierarchy');continue}
      for(const place of path){const normalized={id:place.id,kind:place.kind,label:place.label,parentId:place.parentId};const fp=JSON.stringify(normalized);if(registry.has(place.id)&&registry.get(place.id).fp!==fp)badPlaces.add(place.id);else registry.set(place.id,{...normalized,fp})}
      assignments.get(id).push(path.map(p=>p.id))
    }
  }
  const ordered=[...events.values()].map(e=>e.event).sort((a,b)=>cmp(a.localStartDate,b.localStartDate)||(a.precision==='time'&&b.precision==='time'?Date.parse(a.startsAt)-Date.parse(b.startsAt):a.precision==='time'?1:b.precision==='time'?-1:0)||cmp(a.canonicalId,b.canonicalId))
  const index=new Map(ordered.map((e,i)=>[e.canonicalId,i])),groups=new Map(),listOnly=[]
  for(const event of ordered){
    const paths=assignments.get(event.canonicalId)||[]
    const reason=assignmentErrors.get(event.canonicalId)||(paths.some(p=>p.some(id=>badPlaces.has(id)))?'conflicting_place_identity':!paths.length?'no_verified_hierarchy':null)
    if(reason){listOnly.push({canonicalId:event.canonicalId,reason});continue}
    for(const path of paths)for(const placeId of path){if(!groups.has(placeId))groups.set(placeId,new Set());groups.get(placeId).add(event.canonicalId)}
  }
  const result=[...groups].map(([id,ids])=>{const p=registry.get(id),all=[...ids].sort((a,b)=>index.get(a)-index.get(b));return {id,kind:p.kind,label:p.label,parentId:p.parentId,uniqueEventCount:ids.size,canonicalIds:all.slice(0,maxIdsPerGroup),idsTruncated:all.length>maxIdsPerGroup,accessibleLabel:p.label+': '+ids.size+' distinct sporting '+(ids.size===1?'event':'events'),geometry:'none'}}).sort((a,b)=>levels.indexOf(a.kind)-levels.indexOf(b.kind)||cmp(a.id,b.id))
  return {uniqueEventCount:ordered.length,groupedEventCount:ordered.length-listOnly.length,groupCount:result.length,groups:result.slice(0,maxGroups),items:ordered.slice(0,maxItems).map(e=>({...e,accessibleLabel:e.title+'; '+e.sportRef+'; '+(e.precision==='time'?e.startsAt:e.localStartDate+'; start time unconfirmed')})),listOnly:listOnly.slice(0,maxItems),rejected,truncated:result.length>maxGroups||ordered.length>maxItems||listOnly.length>maxItems||result.some(g=>g.idsTruncated),countsAreDistinctPerGroupNotAdditive:true,outputBudgets:{maxGroups,maxIdsPerGroup,maxItems}}
}
