import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preflight} from './event-preflight.mjs'
const base={recordId:'one',sourceId:'source-a',sourceEventId:'1',permissionStatus:'permitted',identityReview:'approved',visibility:'public',sportId:'sport',rulesetId:'rules',editionId:'2027',kind:'match',roundId:'round-1',localDate:'2027-01-01',precision:'date',participantIds:['home','away'],status:'scheduled'}
test('repeat import and reschedule retain existing canonical identity',()=>{
  const existing=[{...base,canonicalId:'saved-event'}]
  const row=preflight([{...base,localDate:'2027-01-02'}],existing)[0]
  assert.equal(row.action,'update_existing');assert.equal(row.canonicalId,'saved-event');assert.equal(row.writePermitted,false)
})
test('same batch replay and second provider cannot both propose a new event',()=>{
  const rows=preflight([base,{...base,recordId:'repeat'},{...base,recordId:'other',sourceId:'source-b'}])
  assert.equal(rows[0].action,'propose_new');assert.equal(rows[1].reason,'repeated_source_event_in_batch');assert.equal(rows[2].reason,'possible_cross_source_duplicate')
})
test('parent tournament, bouts, reversed teams and doubleheaders remain distinct',()=>{
  const existing=[{...base,canonicalId:'saved-event'}]
  for(const change of [{kind:'bout'},{participantIds:['away','home']},{roundId:'round-2'},{rulesetId:'different-rules'}]){
    assert.equal(preflight([{...base,...change}],existing)[0].reason,'source_uid_identity_conflict')
  }
  assert.equal(preflight([{...base,sourceId:'source-b',participantIds:['away','home']}],existing)[0].reason,'possible_cross_source_duplicate')
  assert.equal(preflight([{...base,sourceId:'source-b',roundId:'round-2'}],existing)[0].action,'propose_new')
})
test('no invented time, participants, live state or public scope',()=>{
  for(const change of [{precision:'unknown'},{startsAt:'2027-01-01T00:00:00Z'},{localDate:'2027-02-30'},{kind:'bout',inheritedParentTime:true},{status:'live'},{visibility:'private'},{privateVenue:true},{permissionStatus:'unreviewed'},{participantIds:['TBD','away']}])assert.equal(preflight([{...base,...change}])[0].action,'review')
})
test('conflicting identity on exact UID fails and replay is deterministic',()=>{
  assert.equal(preflight([{...base,sportId:'different'}],[{...base,canonicalId:'saved'}])[0].reason,'source_uid_identity_conflict')
  assert.deepEqual(preflight([base]),preflight([base]))
})
test('cross-provider reschedule is a review candidate and bad time/range data fails',()=>{
  assert.equal(preflight([{...base,sourceId:'source-b',localDate:'2027-01-02'}],[{...base,canonicalId:'saved'}])[0].reason,'possible_cross_source_duplicate')
  for(const change of [{precision:'range'},{precision:'time',originalTime:'invented',timezone:'Not/AZone',startsAt:'2027-01-01'},{status:'live',liveStateObservedAt:'not-a-date'},{participantIds:['home','home']},{status:'invalid'}])assert.equal(preflight([{...base,...change}])[0].action,'review')
  const time={...base,precision:'time',originalTime:'19:00',timezone:'Asia/Tokyo',startsAt:'2027-01-01T10:00:00Z'}
  assert.equal(preflight([time])[0].action,'propose_new')
  assert.equal(preflight([{...time,timezone:'Not/AZone'}])[0].action,'review')
  assert.equal(preflight([{...time,originalTime:'18:00'}])[0].action,'review')
})
test('live observations expire and malformed ISO calendar dates cannot normalize into a valid date',()=>{
  const now=Date.parse('2027-03-02T12:00:00Z')
  for(const liveStateObservedAt of ['2000-01-01T00:00:00Z','2099-01-01T00:00:00Z'])assert.equal(preflight([{...base,status:'live',liveStateObservedAt}],[],{now})[0].action,'review')
  assert.equal(preflight([{...base,precision:'time',localDate:'2027-03-02',originalTime:'12:00',timezone:'UTC',startsAt:'2027-02-30T12:00:00Z'}])[0].action,'review')
  const fold={...base,precision:'time',localDate:'2026-11-01',originalTime:'01:30',timezone:'America/New_York',startsAt:'2026-11-01T05:30:00Z'}
  assert.equal(preflight([fold])[0].reason,'ambiguous_local_time')
  assert.equal(preflight([{...fold,offsetDisambiguationEvidence:'Source explicitly specifies EDT UTC-04:00'}])[0].action,'propose_new')
})

test('cross-provider matching retains every matching canonical ID in original group order', () => {
  const saved = [
    {...base, canonicalId:'first', sourceEventId:'1'},
    {...base, canonicalId:'second', sourceEventId:'2', localDate:'2027-01-02', participantIds:['away','home']},
    {...base, canonicalId:'third', sourceEventId:'3'},
    {...base, canonicalId:'different-round', sourceEventId:'4', roundId:'round-2'},
  ]
  const [result] = preflight([{...base, sourceId:'another-source', localDate:'2027-01-03'}], saved)
  assert.equal(result.reason, 'possible_cross_source_duplicate')
  assert.deepEqual(result.candidateCanonicalIds, ['first','third','second'])
})
