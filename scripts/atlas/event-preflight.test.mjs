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
  assert.equal(preflight([{...base,sourceId:'source-b',participantIds:['away','home']}],existing)[0].action,'propose_new')
  assert.equal(preflight([{...base,sourceId:'source-b',roundId:'round-2'}],existing)[0].action,'propose_new')
})
test('no invented time, participants, live state or public scope',()=>{
  for(const change of [{precision:'unknown'},{startsAt:'2027-01-01T00:00:00Z'},{localDate:'2027-02-30'},{kind:'bout',inheritedParentTime:true},{status:'live'},{visibility:'private'},{privateVenue:true},{permissionStatus:'unreviewed'},{participantIds:['TBD','away']}])assert.equal(preflight([{...base,...change}])[0].action,'review')
})
test('conflicting identity on exact UID fails and replay is deterministic',()=>{
  assert.equal(preflight([{...base,sportId:'different'}],[{...base,canonicalId:'saved'}])[0].reason,'source_uid_identity_conflict')
  assert.deepEqual(preflight([base]),preflight([base]))
})
