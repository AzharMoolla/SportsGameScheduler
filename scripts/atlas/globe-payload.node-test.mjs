import {test} from 'node:test'
import assert from 'node:assert/strict'
import {globePayload} from './globe-payload.mjs'
const now=Date.parse('2026-12-17T12:00:00Z')
const event={canonicalId:'public-1',visibility:'public',permissionStatus:'permitted',identityStatus:'verified',observedAt:'2026-12-17T11:00:00Z',status:'scheduled',precision:'time',startsAt:'2026-12-17T16:00:00Z',timezone:'UTC',sourceUrl:'https://example.org/1',placePrecision:'venue',placeLabel:'Synthetic venue',latitude:0,longitude:0,coordinateStatus:'verified',coordinateEvidence:'synthetic test evidence'}
test('verified coordinates yield marker; unknown place stays list-only',()=>{
  const result=globePayload([event,{...event,canonicalId:'no-location',latitude:null}],{now})
  assert.equal(result.markers.length,1);assert.equal(result.markers[0].latitude,0);assert.equal(result.listOnly.length,1)
})
test('reject private, stale, unreviewed and repeated records',()=>{
  const result=globePayload([event,event,{...event,canonicalId:'private',visibility:'private'},{...event,canonicalId:'stale',observedAt:'2026-12-10T00:00:00Z'},{...event,canonicalId:'rights',permissionStatus:'unclear'}],{now})
  assert.equal(result.markers.length,1);assert.equal(result.rejected.length,4)
})
test('a date-only scheduled event never becomes live; real live state expires',()=>{
  const date={...event,precision:'date',localStartDate:'2026-12-17',startsAt:null}
  assert.equal(globePayload([date],{now}).markers[0].status,'scheduled')
  assert.equal(globePayload([{...date,status:'live',liveStateObservedAt:'2026-12-17T11:59:00Z'}],{now}).markers.length,0)
  assert.equal(globePayload([{...event,startsAt:'2026-12-17T11:00:00Z',status:'live',liveStateObservedAt:'2026-12-17T11:59:00Z'}],{now}).markers[0].status,'live')
  assert.equal(globePayload([{...event,status:'live',liveStateObservedAt:'2026-12-17T11:00:00Z'}],{now}).markers.length,0)
})
test('malformed time precision and false live dates cannot yield markers',()=>{
  for(const change of [{precision:'banana',localStartDate:'2026-12-17'},{timezone:null},{timezone:'Not/AZone'},{status:'live',startsAt:'1999-01-01T12:00:00Z',liveStateObservedAt:'2026-12-17T11:59:00Z'},{status:'live',startsAt:'2026-12-18T12:00:00Z',liveStateObservedAt:'2026-12-17T11:59:00Z'},{precision:'range',localStartDate:'2026-12-18',localEndDate:'2026-12-17'},{precision:'date',localStartDate:'2026-02-30'}])assert.equal(globePayload([{...event,...change}],{now}).markers.length,0)
  for(const windowHours of [NaN,'24',Infinity])assert.throws(()=>globePayload([event],{now,windowHours}))
})
test('country centroid, invalid coordinate and unverified point stay off map',()=>{
  for(const change of [{placePrecision:'country'},{latitude:91},{coordinateStatus:'unverified'},{coordinateEvidence:null}]){
    const result=globePayload([{...event,...change}],{now})
    assert.equal(result.markers.length,0);assert.equal(result.listOnly.length,1)
  }
})
test('deterministic caps disclose truncation',()=>{
  const result=globePayload([event,{...event,canonicalId:'public-2'}],{now,limit:1})
  assert.equal(result.markers.length,1);assert.equal(result.counts.eligibleMarkers,2);assert.equal(result.truncated,true)
})
test('public output excludes private identifiers and internal evidence; rejects unsafe source links',()=>{
  const result=globePayload([event,{...event,canonicalId:'private-secret-id',visibility:'private'}],{now})
  assert.equal(JSON.stringify(result).includes('private-secret-id'),false)
  assert.equal(JSON.stringify(result).includes('synthetic test evidence'),false)
  for(const change of [{sourceUrl:'javascript:alert(1)'},{observedAt:'December 17, 2026 11:00:00 GMT'},{localStartDate:'2026-12-18'}])assert.equal(globePayload([{...event,...change}],{now}).markers.length,0)
  assert.equal(result.markers[0].localStartDate,'2026-12-17')
})

test('conflicting canonical rows are held in either arrival order; exact repeats collapse',()=>{
  const conflicting={...event,startsAt:'2026-12-17T18:00:00Z'}
  for(const rows of [[event,conflicting],[conflicting,event]]){
    const result=globePayload(rows,{now})
    assert.equal(result.markers.length,0)
    assert.equal(result.listOnly.length,0)
    assert.ok(result.rejected.every(row=>row.reason==='conflicting_canonical_group'))
  }
  assert.equal(globePayload([event,{...event}],{now}).markers.length,1)
  const sensitive={...event,canonicalId:'sensitive-group',privateVenue:true}
  const publicCopy={...event,canonicalId:'sensitive-group'}
  const held=globePayload([publicCopy,sensitive],{now})
  assert.equal(held.markers.length,0)
  assert.equal(JSON.stringify(held).includes('sensitive-group'),false)
})
