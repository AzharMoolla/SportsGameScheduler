import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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

test('viewer day follows exact instants and preserves undated source-calendar labels', () => {
  const tokyo = {...event, canonicalId:'tokyo', startsAt:'2026-12-18T01:00:00Z', timezone:'Asia/Tokyo'}
  const midnight = {...event, canonicalId:'outside-toronto-day', startsAt:'2026-12-18T05:00:00Z'}
  const range = {...event, canonicalId:'untimed', precision:'range', startsAt:null,
    localStartDate:'2026-12-16', localEndDate:'2026-12-18', latitude:null}
  const viewerDay = {date:'2026-12-17', timeZone:'America/Toronto'}
  const result = globePayload([tokyo, midnight, range], {now, viewerDay})
  assert.deepEqual(result.markers.map(row => row.canonicalId), ['tokyo'])
  assert.equal(result.markers[0].localStartDate, '2026-12-18')
  assert.equal(result.listOnly[0].startsAt, null)
  assert.equal(result.listOnly[0].status, 'scheduled')
  assert.equal(result.viewerDay.untimedBasis, 'event_local_label')
  assert.equal(result.rejected[0].reason, 'outside_viewer_day')
})

test('viewer day uses the named timezone across a daylight saving fold', () => {
  const before = Date.parse('2026-11-01T01:00:00Z')
  const first = {...event, canonicalId:'first', observedAt:'2026-11-01T00:00:00Z',
    startsAt:'2026-11-01T01:30:00-04:00', timezone:'America/New_York'}
  const second = {...first, canonicalId:'second', startsAt:'2026-11-01T01:30:00-05:00'}
  const viewerDay = {date:'2026-11-01', timeZone:'America/New_York'}
  assert.deepEqual(globePayload([second, first], {now:before, viewerDay})
    .markers.map(row => row.canonicalId), ['first', 'second'])
  for (const bad of [{...viewerDay,date:'2026-02-30'}, {...viewerDay,date:'2026-11-03'},
    {...viewerDay,timeZone:'Not/AZone'}, {...viewerDay,timeZone:'+03:00'}]) {
    assert.throws(() => globePayload([first], {now:before, viewerDay:bad}))
  }
})

test('Alberta’s permanent offset determines the venue and viewer dates at midnight', () => {
  const before = Date.parse('2027-01-08T05:45:00Z')
  const eventAtMidnight = {...event, observedAt:'2027-01-08T05:30:00Z',
    startsAt:'2027-01-08T06:15:00Z', timezone:'America/Edmonton', localStartDate:'2027-01-08'}
  const viewerDay = {date:'2027-01-08', timeZone:'Canada/Mountain'}
  const {markers, rejected} = globePayload([eventAtMidnight], {now:before, viewerDay})
  assert.deepEqual(rejected, [])
  assert.equal(markers[0].timezone, 'America/Edmonton')
  assert.equal(markers[0].localStartDate, '2027-01-08')
})

test('Alberta fixture checks reuse four canonical IDs and respect their open map gates', () => {
  const crosswalk = JSON.parse(readFileSync(new URL('../../docs/atlas-wiki-venue-event-crosswalk.json', import.meta.url), 'utf8'))
  const observedAt = '2026-12-28T02:50:00Z'
  const inputs = crosswalk.records.flatMap(venue => [
    ...(venue.publicFixtureEvidence?.fixtures ?? []),
    ...(venue.eventSourceVenueMatch ? [venue.eventSourceVenueMatch] : []),
  ].map(fixture => ({
    ...event,
    canonicalId:fixture.eventId,
    startsAt:fixture.startsAt,
    timezone:'America/Edmonton',
    sourceUrl:fixture.venueSource ?? fixture.officialSchedule,
    observedAt,
    placeLabel:venue.name,
    longitude:venue.coordinates.longitude,
    latitude:venue.coordinates.latitude,
    coordinateStatus:venue.displayPointEligible ? 'verified' : 'unverified',
  })))
  const result = globePayload(inputs, {now:Date.parse('2026-12-28T03:00:00Z'), windowHours:24*14})
  assert.equal(inputs.length, 4)
  assert.equal(result.markers.length, 0)
  assert.deepEqual(result.rejected, [])
  assert.equal(new Set(result.listOnly.map(row=>row.canonicalId)).size, 4)
  assert.deepEqual(result.listOnly.map(row=>row.placeLabel), ['Marchant Crane Centrium', 'Rogers Place', 'Rogers Place', 'Rogers Place'])
})
