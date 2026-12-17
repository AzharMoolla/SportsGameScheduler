import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveWatchEvidence} from './watch-evidence.mjs'
const now=Date.parse('2026-12-17T12:00:00Z'),query={eventRef:'event-1',editionRef:'edition-1',market:'CA',contentKind:'live',asOfLocalDate:'2026-12-17'}
const row={observationId:'synthetic',subject:{kind:'event',researchRef:'event-1'},sourceType:'official_event',sourceUrl:'https://example.org/watch',observedAt:'2026-12-17T11:00:00Z',territory:{scope:'explicit_markets',includedMarkets:['CA'],excludedMarkets:[],subnationalRestrictions:'none'},contentKinds:['live'],platforms:[{name:'Synthetic official',url:'https://example.org/live'}],blackoutStatus:'clear',playbackVerified:true,playbackContentKind:'live',playbackVerifiedAt:'2026-12-17T11:30:00Z',accessCost:'free',loginRequired:'no'}
test('positive reviewed evidence stays scoped; date-only validity uses explicit local calendar',()=>{
  assert.equal(resolveWatchEvidence([row],query,{now}).state,'verified_destination')
  const dated={...row,validLocalStartDate:'2026-12-16',validLocalEndDateInclusive:'2026-12-17'}
  assert.equal(resolveWatchEvidence([dated],query,{now}).state,'verified_destination')
  assert.equal(resolveWatchEvidence([dated],{...query,asOfLocalDate:'2026-12-18'},{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([dated],{...query,asOfLocalDate:undefined},{now}).observations[0].reason,'local_date_context_required')
  assert.equal(resolveWatchEvidence([row],{...query,eventRef:'different',editionRef:'different'},{now}).observations.length,0)
})
test('blackout and expiry take precedence without renewing source timestamps',()=>{
  const blackout={...row,observationId:'blackout',blackoutStatus:'blocked',blackoutContentKind:'live',playbackVerified:false}
  const out=resolveWatchEvidence([row,blackout],query,{now})
  assert.equal(out.state,'unavailable');assert.equal(out.destinations.length,0)
  const alternative={...row,observationId:'other-broadcaster',platforms:[{name:'Different broadcaster',url:'https://different.example/live'}]}
  assert.equal(resolveWatchEvidence([row,blackout,alternative],query,{now}).destinations[0].platforms[0].name,'Different broadcaster')
  assert.equal(resolveWatchEvidence([{...row,legalRightsEnd:'2026-12-17T12:00:00Z'}],query,{now}).observations[0].state,'expired')
  assert.equal(resolveWatchEvidence([{...row,observedAt:'2026-12-01T00:00:00Z'}],query,{now}).observations[0].reason,'stale_or_invalid_source_observation')
  assert.equal(resolveWatchEvidence([{...row,observedAt:'2026-12-17'}],query,{now}).state,'unknown')
})
test('unknown territory, replay and subnational uncertainty never inherit live access',()=>{
  assert.equal(resolveWatchEvidence([{...row,territory:{includedMarkets:[]}}],query,{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([row],{...query,contentKind:'replay'},{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([{...row,territory:{...row.territory,subnationalRestrictions:'unknown'}}],query,{now}).state,'unknown')
  const regional={...row,territory:{...row.territory,includedSubnationalRegions:['CA-ON']}}
  assert.equal(resolveWatchEvidence([regional],query,{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([regional],{...query,subnationalRegion:'CA-ON'},{now}).state,'verified_destination')
})
test('safe links and output whitelist exclude credentials/private location',()=>{
  assert.equal(resolveWatchEvidence([{...row,sourceUrl:'https://example.org?token=secret'}],query,{now}).state,'unknown')
  const out=resolveWatchEvidence([{...row,privateAddress:'SECRET',userLatitude:53,sessionToken:'TOKEN'}],query,{now})
  assert(!JSON.stringify(out).includes('SECRET'));assert(!JSON.stringify(out).includes('TOKEN'));assert(!JSON.stringify(out).includes('userLatitude'))
  assert.equal(resolveWatchEvidence([{...row,visibility:'private'}],query,{now}).observations[0].observationId,null)
})
test('six actual research observations remain future announcements or held',()=>{
  const ledger=JSON.parse(readFileSync(new URL('../../docs/atlas-viewing-research-01.json',import.meta.url)))
  const states=ledger.rows.map(r=>resolveWatchEvidence([r],{...query,eventRef:null,editionRef:r.subject.researchRef,directoryRef:r.subject.researchRef},{now,sourceObservedAt:ledger.observedAt}))
  assert(states.every(r=>r.destinations.length===0&&r.productionImportEligible===false))
  assert.equal(states[0].state,'announcement')
  assert(states[0].observations.some(o=>o.state==='announcement_future'))
  console.log('Actual research states:',states.map(r=>r.observations[0]?.state||r.state).join(', '))
})
