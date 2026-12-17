import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateObservation} from './observation-validate.mjs'
const stamp='2027-01-01T12:00:00Z',now=Date.parse(stamp)
const source={source_id:'s',source_url:'https://example.org',canonical_url:null,organizer_ref:'org',competition_refs:['comp'],source_kind:'official_schedule',jurisdiction:'CA',language:'en',ruleset_refs:['rules'],rights_status:'permitted',permission_evidence:'https://example.org/terms#schedule',allowed_uses:['schedule_publication'],rights_checked_at:stamp,robots_evidence:'https://example.org/robots.txt',access_status:'200',parser_version:'1',format:'html',cadence_policy:'daily capped',last_attempt_at:stamp,last_successful_observation_at:stamp,next_review_at:null,source_document_refs:[{document_id:'doc',source_url:'https://example.org',content_hash:'a'.repeat(64),evidence_pointer:'calendar row 1'}]}
const event={observation_id:'obs',source_id:'s',source_document_ref:'doc',source_event_id:'1',canonical_event_id:null,identity_status:'approved',sport_ref:'sport',ruleset_ref:'rules',organizer_ref:'org',competition_ref:'comp',edition_ref:'2027',kind:'match',parent_event_ref:null,round_or_session_ref:'round',category:{},original_date_text:'January 1 2027',original_time_text:null,precision:'date',local_start_date:'2027-01-01',local_end_date:null,end_date_inclusivity:'not_applicable',timezone:null,timezone_evidence:null,starts_at_utc:null,ends_at_utc:null,venue_ref:null,place_precision:'unknown',coordinates_evidence:null,participants:[],participant_status:'unknown',status:'scheduled',status_evidence:'source row',payload_hash:'b'.repeat(64),parser_version:'1',material_revision:{},publication_gate:'approved',rejection_reasons:[],source_published_at:null,retrieved_at:stamp,observed_at:stamp,parsed_at:stamp,staged_at:stamp,imported_at:null,revision_status:'verified',production_eligible:false}
const check=(change={},src=source)=>validateObservation(src,{...event,...change},{now})
test('date-only, real timed and cancellation observations validate',()=>{
 assert.equal(check().valid,true)
 assert.equal(check({status:'cancelled',material_revision:{status:['scheduled','cancelled']}}).valid,true)
 assert.equal(check({precision:'time',original_time_text:'21:00',timezone:'Asia/Tokyo',timezone_evidence:'source zone label',starts_at_utc:stamp}).valid,true)
})
test('invalid date, clock, timezone and source document fail',()=>{
 for(const row of [{local_start_date:'2027-02-30'},{source_document_ref:'missing'},{precision:'time',original_time_text:'invented',starts_at_utc:stamp},{precision:'time',original_time_text:'12:00',timezone:'Not/AZone',timezone_evidence:'source',starts_at_utc:stamp},{precision:'range'},{starts_at_utc:stamp}])assert.equal(check(row).valid,false)
})
test('source, rights, evidence and impossible chronology fail',()=>{
 for(const src of [{...source,source_id:''},{...source,permission_evidence:''},{...source,rights_status:'unreviewed'},{...source,allowed_uses:['research']}])assert.equal(check({},src).valid,false)
 for(const row of [{status_evidence:''},{parsed_at:'2026-12-01T00:00:00Z'},{retrieved_at:'2099-01-01T00:00:00Z'},{source_id:'wrong'}])assert.equal(check(row).valid,false)
})
test('range inclusivity, UTC normalization and DST ambiguity are explicit',()=>{
 assert.equal(check({precision:'range',local_end_date:'2027-01-03',end_date_inclusivity:'inclusive'}).valid,true)
 assert.equal(check({precision:'time',original_time_text:'12:00',timezone:'UTC',timezone_evidence:'source',local_start_date:'2027-03-02',starts_at_utc:'2027-02-30T12:00:00Z'}).valid,false)
 const fold={precision:'time',original_time_text:'01:30',timezone:'America/New_York',timezone_evidence:'source',local_start_date:'2026-11-01',starts_at_utc:'2026-11-01T05:30:00Z'}
 assert.equal(check(fold).valid,false);assert.equal(check({...fold,time_disambiguation_evidence:'source explicitly EDT UTC-04:00'}).valid,true)
})
test('source timestamps, exclusive range and separate live observation are bounded',()=>{
 assert.equal(check({}, {...source,last_attempt_at:'2099-01-01T00:00:00Z'}).valid,false)
 assert.equal(check({}, {...source,last_successful_observation_at:'2099-01-01T00:00:00Z'}).valid,false)
 assert.equal(check({precision:'range',local_end_date:event.local_start_date,end_date_inclusivity:'exclusive'}).valid,false)
 assert.equal(check({status:'live'}).valid,false)
 assert.equal(check({status:'live',live_state_observed_at:'2000-01-01T00:00:00Z'}).valid,false)
 assert.equal(check({status:'live',live_state_observed_at:stamp}).valid,true)
 assert.equal(check({status:'cancelled',status_evidence:''}).valid,false)
})
