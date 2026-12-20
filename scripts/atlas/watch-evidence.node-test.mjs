import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveWatchEvidence} from './watch-evidence.mjs'
const now=Date.parse('2026-12-17T12:00:00Z'),query={eventRef:'event-1',editionRef:'edition-1',market:'CA',contentKind:'live',asOfLocalDate:'2026-12-17'}
function platform(name='Synthetic official',url='https://example.org/live',markets=['CA']){
  const scope={subject:{kind:'event',researchRef:'event-1'},contentKinds:['live'],territory:{includedMarkets:markets,subnationalRestrictions:'none'},destinationUrl:url,providerRef:name,serviceRef:'synthetic-service',packageRef:'synthetic-no-package-required'}
  return {name,url,serviceEvidence:{...structuredClone(scope),status:'reviewed_available',sourceType:'official_broadcaster',sourceUrl:'https://example.org/service-terms',observedAt:'2026-12-17T11:00:00Z'},playbackEvidence:{...structuredClone(scope),status:'successful_test',verifiedAt:'2026-12-17T11:30:00Z'}}
}
const row={observationId:'synthetic',subject:{kind:'event',researchRef:'event-1'},sourceType:'official_event',sourceUrl:'https://example.org/watch',observedAt:'2026-12-17T11:00:00Z',territory:{scope:'explicit_markets',includedMarkets:['CA'],excludedMarkets:[],subnationalRestrictions:'none'},contentKinds:['live'],platforms:[platform()],blackoutStatus:'clear',playbackVerified:true,playbackContentKind:'live',playbackVerifiedAt:'2026-12-17T11:30:00Z',accessCost:'free',loginRequired:'no'}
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
  const alternative={...row,observationId:'other-broadcaster',platforms:[platform('Different broadcaster','https://different.example/live')]}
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

test('exact pinned QA94 CN counterexample requires separate country service proof',()=>{
  const {integrationCounterexample:c}=JSON.parse(readFileSync(new URL('../../docs/atlas-viewer-watch-markets-validation-94.json',import.meta.url)))
  const out=resolveWatchEvidence(c.rows,c.query,c.options)
  assert.equal(out.state,'unknown');assert.equal(out.destinations.length,0)
  assert.equal(out.observations[0].reason,'service_availability_not_evidenced_for_context')
  const scoped=structuredClone(c.rows[0]),p=platform('Platform A','https://example.org/live',['CN'])
  p.serviceEvidence.subject=scoped.subject;p.serviceEvidence.observedAt=scoped.observedAt
  p.playbackEvidence.subject=scoped.subject;p.playbackEvidence.verifiedAt=scoped.observedAt
  scoped.platforms=[p]
  assert.equal(resolveWatchEvidence([scoped],c.query,c.options).state,'verified_destination')
  delete p.playbackEvidence
  assert.equal(resolveWatchEvidence([scoped],c.query,c.options).observations[0].reason,'playback_not_recently_verified_for_content')
  assert.equal(resolveWatchEvidence([scoped],c.query,c.options).destinations.length,0)
})

test('worldwide rights and row playback cannot fill missing G20 service markets',()=>{
  const historical={...row,announcementStatus:'official_announcement_verified',territory:{scope:'worldwide_explicit_announcement',subnationalRestrictions:'none'},platforms:[{name:'Historical platform',url:'https://example.org/live'}]}
  for(const market of ['CN','ID','KR','RU','TR']){
    const out=resolveWatchEvidence([historical],{...query,market},{now})
    assert.equal(out.state,'unknown',market);assert.equal(out.destinations.length,0)
  }
  const noTerritory=structuredClone(row)
  noTerritory.platforms[0].serviceEvidence.territory={scope:'worldwide_explicit_announcement',subnationalRestrictions:'none'}
  assert.equal(resolveWatchEvidence([noTerritory],query,{now}).state,'unknown')
})

test('one rights row filters Sky GB and DAZN DE independently per destination',()=>{
  const shared={...row,territory:{includedMarkets:['GB','DE'],subnationalRestrictions:'none'},platforms:[platform('Sky','https://sky.example/live',['GB']),platform('DAZN','https://dazn.example/live',['DE'])]}
  for(const [market,name] of [['GB','Sky'],['DE','DAZN']]){
    const out=resolveWatchEvidence([shared],{...query,market},{now})
    assert.equal(out.state,'verified_destination')
    assert.deepEqual(out.destinations[0].platforms.map(p=>p.name),[name])
    assert.deepEqual(out.observations[0].platforms.map(p=>p.name),[name])
  }
})

test('future announcements expose only query-scoped service links, retaining source provenance',()=>{
  const future={...row,announcementStatus:'official_announcement_verified',eventLocalStartDate:'2026-12-18',eventLocalEndDateInclusive:'2026-12-18',territory:{includedMarkets:['GB','DE'],subnationalRestrictions:'none'},platforms:[platform('Sky','https://sky.example/live',['GB']),platform('DAZN','https://dazn.example/live',['DE']),{name:'Unscoped research',url:'https://unknown.example/live'}]}
  const out=resolveWatchEvidence([future],{...query,market:'GB'},{now})
  assert.equal(out.state,'announcement');assert.equal(out.destinations.length,0)
  assert.equal(out.observations[0].state,'announcement_future')
  assert.deepEqual(out.observations[0].platforms.map(p=>p.name),['Sky'])
  assert.equal(out.observations[0].sourceUrl,row.sourceUrl)
  future.platforms[0].serviceEvidence.territory.excludedMarkets=['GB']
  assert.deepEqual(resolveWatchEvidence([future],{...query,market:'GB'},{now}).observations[0].platforms,[])
})

test('directory early return withholds unscoped/foreign links and keeps official guide source',()=>{
  const directory={...row,subject:{kind:'directory',researchRef:'guide-96'},territory:{includedMarkets:['GB','DE'],subnationalRestrictions:'none'},platforms:[platform('Sky','https://sky.example/live',['GB']),platform('DAZN','https://dazn.example/live',['DE']),{name:'Unknown',url:'https://unknown.example/live'}]}
  for(const p of directory.platforms)if(p.serviceEvidence)p.serviceEvidence.subject=directory.subject
  const q={...query,directoryRef:'guide-96',market:'GB'}
  const out=resolveWatchEvidence([directory],q,{now})
  assert.equal(out.state,'directory');assert.equal(out.destinations.length,0)
  assert.equal(out.observations[0].sourceUrl,row.sourceUrl)
  assert.deepEqual(out.observations[0].platforms.map(p=>p.name),['Sky'])
  delete directory.platforms[0].serviceEvidence
  assert.deepEqual(resolveWatchEvidence([directory],q,{now}).observations[0].platforms,[])
})

test('missing service regional context hides links in early announcement and directory observations',()=>{
  const p=platform('England service','https://england.example/live',['GB'])
  p.serviceEvidence.territory.includedSubnationalRegions=['GB-ENG']
  for(const kind of ['event','directory']){
    const subject={kind,researchRef:kind==='event'?'event-1':'guide-96'}
    const candidate={...row,subject,announcementStatus:'official_announcement_verified',eventLocalStartDate:'2026-12-18',eventLocalEndDateInclusive:'2026-12-18',territory:{includedMarkets:['GB'],subnationalRestrictions:'none'},platforms:[structuredClone(p)]}
    candidate.platforms[0].serviceEvidence.subject=subject
    const out=resolveWatchEvidence([candidate],{...query,market:'GB',directoryRef:'guide-96'},{now})
    assert.equal(out.state,kind==='event'?'announcement':'directory')
    assert.deepEqual(out.observations[0].platforms,[])
    assert.equal(out.observations[0].sourceUrl,row.sourceUrl)
  }
})

test('shared regional URL keeps country exceptions and explicit exclusions ahead of inclusions',()=>{
  const p=platform('Regional service','https://regional.example/live',['CA','US','FR'])
  p.serviceEvidence.territory.excludedMarkets=['FR']
  const shared={...row,territory:{includedMarkets:['CA','US','FR'],subnationalRestrictions:'none'},platforms:[p]}
  for(const market of ['CA','US'])assert.equal(resolveWatchEvidence([shared],{...query,market},{now}).destinations[0].platforms[0].url,p.url)
  assert.equal(resolveWatchEvidence([shared],{...query,market:'FR'},{now}).state,'unavailable')
  shared.territory.excludedMarkets=['CA']
  assert.equal(resolveWatchEvidence([shared],query,{now}).observations[0].reason,'territory_explicitly_excluded')
})

test('GB-ENG context is required for service restrictions and cannot establish all GB',()=>{
  const p=platform('England service','https://england.example/live',['GB'])
  p.serviceEvidence.territory.includedSubnationalRegions=['GB-ENG']
  p.playbackEvidence.territory.includedSubnationalRegions=['GB-ENG']
  const gb={...row,territory:{includedMarkets:['GB'],subnationalRestrictions:'reviewed'},platforms:[p]}
  assert.equal(resolveWatchEvidence([gb],{...query,market:'GB'},{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([gb],{...query,market:'GB',subnationalRegion:'GB-ENG'},{now}).state,'verified_destination')
  assert.equal(resolveWatchEvidence([gb],{...query,market:'GB',subnationalRegion:'GB-SCT'},{now}).state,'unknown')
  p.serviceEvidence.territory.excludedSubnationalRegions=['GB-ENG']
  assert.equal(resolveWatchEvidence([gb],{...query,market:'GB',subnationalRegion:'GB-ENG'},{now}).state,'unavailable')
  assert.throws(()=>resolveWatchEvidence([gb],{...query,market:'GB',subnationalRegion:'CA-ON'},{now}),/Invalid subnational/)
})

test('successful playback is isolated by country, content, subject, destination and package',()=>{
  const scoped=structuredClone(row)
  scoped.territory.includedMarkets=['CA','US']
  scoped.contentKinds=['live','replay']
  scoped.platforms[0].serviceEvidence.territory.includedMarkets=['CA','US']
  scoped.platforms[0].serviceEvidence.contentKinds=['live','replay']
  assert.equal(resolveWatchEvidence([scoped],{...query,market:'US'},{now}).state,'unknown')
  assert.equal(resolveWatchEvidence([scoped],{...query,contentKind:'replay'},{now}).state,'unknown')
  for(const [key,value] of [['subject',{kind:'event',researchRef:'other-event'}],['destinationUrl','https://example.org/other'],['providerRef','other-provider'],['serviceRef','other-service'],['packageRef','other-package'],['verifiedAt','2026-12-16T11:59:59Z'],['validUntil','2026-12-17T12:00:00Z']]){
    const changed=structuredClone(row);changed.platforms[0].playbackEvidence[key]=value
    assert.equal(resolveWatchEvidence([changed],query,{now}).state,'unknown',key)
  }
  const globalOnly=structuredClone(row);delete globalOnly.platforms[0].playbackEvidence
  assert.equal(resolveWatchEvidence([globalOnly],query,{now}).state,'unknown')
})

test('service evidence has its own source freshness, identity, subject and expiry gates',()=>{
  for(const [key,value] of [['status','unknown'],['sourceCheckStatus','failed'],['visibility','private'],['sourceType','community'],['sourceUrl','https://example.org/?token=SECRET'],['observedAt','2026-12-01T00:00:00Z'],['destinationUrl','https://example.org/other'],['subject',{kind:'event',researchRef:'other-event'}],['serviceRef',''],['packageRef',null],['validFrom','2026-12-18T00:00:00Z'],['validUntil','2026-12-17T12:00:00Z']]){
    const changed=structuredClone(row);changed.platforms[0].serviceEvidence[key]=value
    assert.equal(resolveWatchEvidence([changed],query,{now}).state,'unknown',key)
  }
})

test('CA/US blackouts stay country and content scoped with independent broadcaster survival',()=>{
  for(const market of ['CA','US']){
    const local={...row,territory:{includedMarkets:[market],subnationalRestrictions:'none'},platforms:[platform('League Pass','https://league.example/live',[market])]}
    const blackout={...local,blackoutStatus:'blocked',blackoutContentKind:'live'}
    const alternate={...local,platforms:[platform('Broadcaster','https://broadcaster.example/live',[market])]}
    const otherMarket=market==='CA'?'US':'CA'
    const other={...row,territory:{includedMarkets:[otherMarket],subnationalRestrictions:'none'},platforms:[platform('League Pass','https://league.example/live',[otherMarket])]}
    assert.equal(resolveWatchEvidence([local,blackout,alternate],{...query,market},{now}).destinations[0].platforms[0].name,'Broadcaster')
    assert.equal(resolveWatchEvidence([blackout,other],{...query,market:otherMarket},{now}).state,'verified_destination')
    assert.equal(resolveWatchEvidence([blackout],{...query,market,contentKind:'replay'},{now}).state,'unknown')
  }
})

test('live expiry never grants replay; independently scoped replay evidence can pass',()=>{
  const expiredLive={...row,legalRightsEnd:'2026-12-17T12:00:00Z'}
  assert.equal(resolveWatchEvidence([expiredLive],query,{now}).observations[0].state,'expired')
  assert.equal(resolveWatchEvidence([expiredLive],{...query,contentKind:'replay'},{now}).state,'unknown')
  const replay=structuredClone(row);replay.contentKinds=['replay']
  replay.platforms[0].serviceEvidence.contentKinds=['replay']
  replay.platforms[0].playbackEvidence.contentKinds=['replay']
  assert.equal(resolveWatchEvidence([expiredLive,replay],{...query,contentKind:'replay'},{now}).state,'verified_destination')
})
