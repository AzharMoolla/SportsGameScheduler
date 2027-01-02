import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const require=createRequire(import.meta.url),Ajv=require('ajv')
export const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const validTimestamp=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(v)&&validDate(v.slice(0,10))&&Number.isFinite(Date.parse(v))
const ajv=new Ajv({allErrors:true})
ajv.addFormat('date',validDate);ajv.addFormat('date-time',validTimestamp)
const compile=name=>ajv.compile(JSON.parse(readFileSync(new URL('../../docs/'+name,import.meta.url))))
const sourceCheck=compile('atlas-source.schema.json'),observationCheck=compile('atlas-event-observation.schema.json')
const local=(timestamp,zone)=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(timestamp)).map(p=>[p.type,p.value]))
const localKey=p=>[p.year,p.month,p.day,p.hour,p.minute,p.second].join(':')
export function validateObservation(source,event,{now=Date.now()}={}){
 const errors=[]
 if(!sourceCheck(source))errors.push(...sourceCheck.errors.map(e=>'source '+e.dataPath+' '+e.message))
 if(!observationCheck(event))errors.push(...observationCheck.errors.map(e=>'observation '+e.dataPath+' '+e.message))
 if(errors.length)return {valid:false,errors}
 if(event.source_id!==source.source_id)errors.push('source reference mismatch')
 if(!source.source_document_refs.some(d=>d.document_id===event.source_document_ref))errors.push('source document reference missing')
 const chronology=['observed_at','retrieved_at','parsed_at','staged_at','imported_at'].filter(k=>event[k]!==null)
 for(let i=1;i<chronology.length;i++)if(Date.parse(event[chronology[i]])<Date.parse(event[chronology[i-1]]))errors.push('processing chronology reversed')
 for(const k of ['retrieved_at','observed_at','parsed_at','staged_at','imported_at'])if(event[k]&&Date.parse(event[k])>now+300000)errors.push('processing timestamp in future')
 for(const k of ['last_attempt_at','last_successful_observation_at'])if(source[k]&&Date.parse(source[k])>now+300000)errors.push('source timestamp in future')
 if(source.last_successful_observation_at&&(!source.last_attempt_at||Date.parse(source.last_successful_observation_at)>Date.parse(source.last_attempt_at)))errors.push('source success later than attempt')
 if(event.precision!=='unknown'&&!event.local_start_date)errors.push('known precision needs local date')
 if(event.precision==='range'&&(!event.local_end_date||event.local_end_date<event.local_start_date||!['inclusive','exclusive'].includes(event.end_date_inclusivity)))errors.push('date range invalid')
 if(event.precision==='range'&&event.end_date_inclusivity==='exclusive'&&event.local_end_date===event.local_start_date)errors.push('exclusive date range empty')
 if(event.status==='live'&&(!event.live_state_observed_at||Date.parse(event.live_state_observed_at)>now+300000||now-Date.parse(event.live_state_observed_at)>15*60000))errors.push('live state needs separate recent source observation')
 if(event.precision!=='time'&&(event.starts_at_utc!==null||event.ends_at_utc!==null||event.original_time_text!==null))errors.push('non-timed observation claims clock')
 if(event.precision==='time'){
  if(!event.timezone||!event.timezone_evidence||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(event.original_time_text||'')||!event.starts_at_utc?.endsWith('Z'))errors.push('time lacks source clock, timezone or UTC instant')
  else try{
   const p=local(event.starts_at_utc,event.timezone),clock=event.original_time_text.length===5?event.original_time_text+':00':event.original_time_text
   if([p.year,p.month,p.day].join('-')!==event.local_start_date||[p.hour,p.minute,p.second].join(':')!==clock)errors.push('source local time and UTC disagree')
   const instant=Date.parse(event.starts_at_utc),target=localKey(p)
   let ambiguous=false
   for(let mins=-180;mins<=180;mins+=15)if(mins&&localKey(local(instant+mins*60000,event.timezone))===target)ambiguous=true
   if(ambiguous&&!event.time_disambiguation_evidence)errors.push('ambiguous local clock needs source offset evidence')
  }catch{errors.push('invalid timezone')}
  if(event.ends_at_utc&&Date.parse(event.ends_at_utc)<Date.parse(event.starts_at_utc))errors.push('end before start')
 }
 if(event.publication_gate==='approved'||event.production_eligible){
  if(event.production_eligible&&event.publication_gate!=='approved')errors.push('production eligibility requires approved publication gate')
  if(source.rights_status!=='permitted'||!source.permission_evidence||!source.rights_checked_at||!source.allowed_uses.includes('schedule_publication'))errors.push('publication rights scope missing')
  if(event.identity_status!=='approved'||!event.sport_ref||!event.ruleset_ref||!event.organizer_ref||!event.competition_ref||!event.edition_ref||event.precision==='unknown')errors.push('publication identity or precision unresolved')
 }
 return {valid:errors.length===0,errors}
}
