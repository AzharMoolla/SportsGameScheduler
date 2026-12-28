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
  assert.deepEqual(states.map(r=>r.observations[0]?.state||r.state),['announcement_future','directory','unknown','expired','expired','held'])
  console.log('Actual research states:',states.map(r=>r.observations[0]?.state||r.state).join(', '))
})

test('dated Movistar listings do not grant German home-market or replay availability', () => {
  const bundle = JSON.parse(readFileSync(new URL('../../docs/atlas-lf-endesa-round16-2027-bundle.json', import.meta.url)))
  const observedAt = '2026-12-28T10:40:00Z'
  const observedNow = Date.parse(observedAt)
  const fixtures = bundle.fixtures
  assert.equal(fixtures.length, 8)
  for (const fixture of fixtures) {
    const listing = fixture.watch.find(item => item.provider === 'Movistar Plus+')
    assert.ok(listing?.publisherProgrammeId)
    const subject = {kind:'event',researchRef:'feb:' + fixture.nativeId}
    const offer = {
      observationId: 'movistar:' + listing.publisherProgrammeId,
      subject, sourceType:'official_broadcaster', sourceUrl:listing.programmeUrl, observedAt,
      territory:{includedMarkets:['ES'],subnationalRestrictions:'unknown'},
      contentKinds:['live'], announcementStatus:'official_announcement_verified',
      eventLocalStartDate:'2027-01-03',eventLocalEndDateInclusive:'2027-01-03',
    }
    const request = {eventRef:subject.researchRef,market:'ES',contentKind:'live',asOfLocalDate:'2026-12-28'}
    const announced = resolveWatchEvidence([offer],request,{now:observedNow})
    assert.equal(announced.observations[0].state,'announcement_future')
    assert.deepEqual(announced.destinations,[])
    const abroad = resolveWatchEvidence([offer],{...request,market:'DE'},{now:observedNow})
    assert.equal(abroad.observations[0].reason,'territory_unknown_or_not_evidenced')
    const replay = resolveWatchEvidence([offer],{...request,contentKind:'replay'},{now:observedNow})
    assert.equal(replay.observations[0].reason,'content_kind_not_evidenced')
  }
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

test('QA103 exact cases repair identity/aggregate failures and retain eleven controls',()=>{
  const packet=JSON.parse(readFileSync(new URL('../../docs/atlas-watch-blackout-scope-103.json',import.meta.url)))
  for(const c of packet.cases){
    const actual=resolveWatchEvidence(c.input.rows,c.input.query,c.input.options)
    const urls=actual.destinations.flatMap(o=>o.platforms.map(p=>p.url))
    assert.equal(actual.availabilityScope,'reviewed_offers_only',c.id)
    assert.equal(actual.marketWideUnavailable,false,c.id)
    if(c.classification==='preservation_control'){
      assert.equal(actual.state,c.output.state,c.id)
      assert.equal(actual.destinations.length,c.output.destinations.length,c.id)
    }else if(['equal-name-distinct-offer','missing-identity-blackout'].includes(c.id)){
      assert.equal(actual.state,'verified_destination',c.id)
      assert.deepEqual(urls,['https://offer-b.example/live'],c.id)
    }else if(c.id==='renamed-same-offer'){
      assert.equal(actual.state,'unavailable');assert.deepEqual(urls,[])
      assert(!actual.observations.some(o=>o.state==='verified_destination'))
    }else if(c.id==='mixed-country-blocked-row'){
      assert.equal(actual.state,'verified_destination')
      assert.equal(actual.observations[0].reason,'blackout_offer_scope_unresolved')
      assert.deepEqual(urls,['https://offer-ca.example/live'])
    }else{
      assert.equal(actual.state,'unknown',c.id);assert.deepEqual(urls,[],c.id)
    }
  }
})

test('offer identity binds provider service package and destination, never display label',()=>{
  const a=platform('Shared','https://shared.example/live'),blackout={...row,platforms:[a],blackoutStatus:'blocked',blackoutContentKind:'live'}
  for(const field of ['providerRef','serviceRef','packageRef','destinationUrl']){
    const b=structuredClone(a)
    if(field==='destinationUrl')b.url='https://shared.example/other'
    for(const proof of [b.serviceEvidence,b.playbackEvidence])proof[field]=field==='destinationUrl'?b.url:'distinct-'+field
    const out=resolveWatchEvidence([blackout,{...row,platforms:[b]}],query,{now})
    assert.equal(out.state,'verified_destination',field)
    assert.equal(out.destinations[0].platforms[0].url,b.url,field)
  }
  const renamed=structuredClone(a);renamed.name='Another label'
  for(const rows of [[blackout,{...row,platforms:[renamed]}],[{...row,platforms:[renamed]},blackout]]){
    const out=resolveWatchEvidence(rows,query,{now})
    assert.equal(out.state,'unavailable');assert.equal(out.destinations.length,0)
    assert(out.observations.every(o=>!o.platforms.length))
  }
})

test('blackout requires current official single-offer subject content and country proof',()=>{
  const black={...structuredClone(row),blackoutStatus:'blocked',blackoutContentKind:'live'}
  const mutations=[
    r=>delete r.platforms[0].serviceEvidence,
    r=>r.platforms.push(platform('Ambiguous second','https://second.example/live')),
    r=>r.platforms[0].serviceEvidence.sourceType='community',
    r=>r.platforms[0].serviceEvidence.sourceCheckStatus='failed',
    r=>r.platforms[0].serviceEvidence.observedAt='2026-12-01T00:00:00Z',
    r=>r.platforms[0].serviceEvidence.validUntil='2026-12-17T12:00:00Z',
    r=>r.platforms[0].serviceEvidence.subject={kind:'event',researchRef:'other'},
    r=>r.platforms[0].serviceEvidence.contentKinds=['replay'],
    r=>r.platforms[0].serviceEvidence.territory.includedMarkets=['US'],
    r=>r.platforms[0].serviceEvidence.territory.includedSubnationalRegions=['CA-ON'],
    r=>r.territory.subnationalRestrictions='unknown',
  ]
  for(const mutate of mutations){const changed=structuredClone(black);mutate(changed)
    const out=resolveWatchEvidence([changed,row],query,{now})
    assert.equal(out.state,'verified_destination')
    assert.equal(out.observations[0].reason,'blackout_offer_scope_unresolved')
  }
  const noContent=structuredClone(black);noContent.contentKinds=['replay']
  assert.equal(resolveWatchEvidence([noContent,row],query,{now}).state,'verified_destination')
})

test('blackout removes announcement and directory links with source provenance intact',()=>{
  for(const kind of ['event','directory']){
    const subject={kind,researchRef:kind==='event'?'event-1':'guide-105'}
    const a=platform('Display A','https://same.example/live'),b=platform('Display A','https://other.example/live')
    for(const p of [a,b]){p.serviceEvidence.subject=subject;p.playbackEvidence.subject=subject}
    // Same offer with a different label in a source-backed early observation.
    const renamed=structuredClone(a);renamed.name='Renamed A'
    const early={...row,subject,platforms:[renamed,b],announcementStatus:'official_announcement_verified',eventLocalStartDate:'2026-12-18',eventLocalEndDateInclusive:'2026-12-18'}
    const black={...row,subject,platforms:[a],blackoutStatus:'blocked',blackoutContentKind:'live'}
    const q={...query,directoryRef:'guide-105'}
    for(const rows of [[early,black],[black,early]]){
      const out=resolveWatchEvidence(rows,q,{now}),observation=out.observations.find(o=>o.observationId===early.observationId&&o.state!=='unavailable')
      assert.equal(out.destinations.length,0)
      assert.equal(observation.state,kind==='event'?'announcement_future':'directory')
      assert.deepEqual(observation.platforms,[{name:b.name,url:b.url}])
      assert.equal(observation.sourceUrl,row.sourceUrl)
      assert.equal(observation.playbackVerified,false)
    }
    const onlyBlocked=resolveWatchEvidence([{...early,platforms:[renamed]},black],q,{now})
    assert(onlyBlocked.observations.every(o=>!o.platforms.length))
    assert.equal(onlyBlocked.destinations.length,0)
  }
})

test('blocked verified offer plus unresolved sibling never becomes blanket unavailable',()=>{
  const a=platform(),black={...row,blackoutStatus:'blocked',blackoutContentKind:'live'}
  const unknown={name:'Unknown sibling',url:'https://unknown.example/live'}
  const untested=platform('Untested','https://untested.example/live');delete untested.playbackEvidence
  for(const sibling of [unknown,untested]){
    const out=resolveWatchEvidence([black,{...row,platforms:[a,sibling]}],query,{now})
    assert.equal(out.state,'unknown');assert.equal(out.destinations.length,0)
    assert.equal(out.observations[1].state,'unknown')
    assert.equal(out.observations[1].playbackVerified,false)
    assert.equal(out.marketWideUnavailable,false)
  }
})

test('QA105 exact edition-window failures cannot become current live blackouts',()=>{
  const qa=JSON.parse(readFileSync(new URL('../../docs/atlas-watch-offer-scope-validation-105.json',import.meta.url)))
  for(const f of qa.findings){
    const {rows,query,options}=f.input,out=resolveWatchEvidence(rows,query,options)
    assert.equal(out.state,'verified_destination',f.id)
    assert.deepEqual(out.destinations,f.clearOnly.destinations,f.id)
    assert(!out.observations.some(o=>o.reason==='verified_blackout'),f.id)
    const gated=out.observations.find(o=>o.observationId==='blocked-a')
    assert.equal(gated.state,f.normalAnnouncement.observations[0].state,f.id)
    assert.equal(gated.reason,f.normalAnnouncement.observations[0].reason,f.id)
    assert.equal(gated.sourceUrl,rows[0].sourceUrl)
  }
})

test('date-only blackout edition requires local context and valid complete dates',()=>{
  const black={...structuredClone(row),blackoutStatus:'blocked',blackoutContentKind:'live',announcementStatus:'official_announcement_verified',eventLocalStartDate:'2026-12-17',eventLocalEndDateInclusive:'2026-12-17'}
  assert.equal(resolveWatchEvidence([black,row],query,{now}).state,'unavailable')
  const noContext={...query};delete noContext.asOfLocalDate
  const out=resolveWatchEvidence([black,row],noContext,{now})
  assert.equal(out.state,'verified_destination')
  assert.equal(out.observations[0].reason,'date_only_edition_no_local_context')
  assert.equal(out.destinations[0].platforms[0].url,row.platforms[0].url)
  for(const change of [{eventLocalStartDate:null},{eventLocalEndDateInclusive:null},{eventLocalStartDate:'2026-12-18',eventLocalEndDateInclusive:'2026-12-17'}]){
    const actual=resolveWatchEvidence([{...black,...change},row],query,{now})
    assert.equal(actual.state,'verified_destination')
    assert.equal(actual.observations[0].reason,'invalid_edition_dates')
  }
})

test('supplied nonnull legal bounds reject malformed types on clear and blackout rows',()=>{
  for(const field of ['legalRightsStart','legalRightsEnd']){
    for(const value of ['',0,false,NaN,[],{},true,1]){
      for(const blocked of [false,true]){
        const changed={...row,[field]:value,blackoutStatus:blocked?'blocked':'clear',blackoutContentKind:'live'}
        const alone=resolveWatchEvidence([changed],query,{now})
        assert.equal(alone.observations[0].reason,'invalid_rights_window',`${field} ${String(value)} ${blocked}`)
        assert.equal(alone.destinations.length,0)
        const withClear=resolveWatchEvidence([changed,row],query,{now})
        assert.equal(withClear.state,'verified_destination')
        assert.equal(withClear.destinations.length,1)
      }
    }
  }
})

test('optional legal bounds retain null absence ordering and exclusive end semantics',()=>{
  const black={...row,blackoutStatus:'blocked',blackoutContentKind:'live'}
  for(const values of [{},{legalRightsStart:null},{legalRightsEnd:null},{legalRightsStart:null,legalRightsEnd:null},{legalRightsStart:'2026-12-17T12:00:00Z'},{legalRightsEnd:'2026-12-17T12:00:01Z'}]){
    assert.equal(resolveWatchEvidence([{...black,...values},row],query,{now}).state,'unavailable')
    assert.equal(resolveWatchEvidence([{...row,...values}],query,{now}).state,'verified_destination')
  }
  for(const [values,reason] of [
    [{legalRightsStart:'2026-12-17T12:00:01Z'},'rights_not_started'],
    [{legalRightsEnd:'2026-12-17T12:00:00Z'},'rights_expired'],
    [{legalRightsStart:'2026-12-17T12:00:00Z',legalRightsEnd:'2026-12-17T12:00:00Z'},'reversed_rights_window'],
    [{legalRightsStart:'2026-12-18T12:00:00Z',legalRightsEnd:'2026-12-17T12:00:00Z'},'reversed_rights_window'],
  ]){
    for(const base of [row,black]){
      const out=resolveWatchEvidence([{...base,...values},row],query,{now})
      assert.equal(out.observations[0].reason,reason)
      assert.equal(out.destinations.length,1)
    }
  }
})

test('contract140 retains current announcement routes and preserves all other audit139 outputs',()=>{
  const audit=JSON.parse(readFileSync(new URL('../../docs/atlas-announced-route-audit-139.json',import.meta.url)))
  const changed=new Set(['current-announcement-no-playback','current-announcement-stale-playback'])
  for(const c of audit.cases){
    const out=resolveWatchEvidence(c.input.rows,c.input.query,c.input.options),expected=structuredClone(c.output)
    if(changed.has(c.id))expected.observations[0].platforms=c.input.rows[0].platforms.map(p=>({name:p.name,url:p.url}))
    assert.deepEqual(out,expected,c.id)
    assert.deepEqual(out.destinations,[],c.id)
    for(const observation of out.observations){
      assert.notEqual(observation.playbackVerified,true,c.id)
      assert(!Object.hasOwn(observation,'accessCost'),c.id)
      assert(!Object.hasOwn(observation,'loginRequired'),c.id)
    }
  }
})

test('contract140 exact-offer blackouts remove renamed current routes in either order while alternatives survive',()=>{
  const audit=JSON.parse(readFileSync(new URL('../../docs/atlas-announced-route-audit-139.json',import.meta.url)))
  const fixture=audit.cases.find(c=>c.id==='current-announcement-no-playback').input
  for(const alternativeKind of ['none','package','destination']){
    const announced=structuredClone(fixture.rows[0]),black=structuredClone(announced)
    black.observationId='synthetic-blackout-140';black.blackoutStatus='blocked';black.blackoutContentKind='live'
    announced.platforms[0].name='Renamed same offer'
    if(alternativeKind!=='none'){
      const alternative=structuredClone(announced.platforms[0]);alternative.name='Independent alternative'
      if(alternativeKind==='package')alternative.serviceEvidence.packageRef='synthetic-alternate-package-140'
      else{alternative.url='https://example.org/synthetic-140/alternate';alternative.serviceEvidence.destinationUrl=alternative.url}
      announced.platforms.push(alternative)
    }
    for(const rows of [[announced,black],[black,announced]]){
      const out=resolveWatchEvidence(rows,fixture.query,fixture.options)
      const observation=out.observations.find(o=>o.observationId===announced.observationId)
      assert.equal(out.state,'announcement');assert.deepEqual(out.destinations,[])
      assert.equal(observation.playbackVerified,false)
      assert.equal(observation.sourceUrl,announced.sourceUrl)
      assert.deepEqual(observation.platforms,announced.platforms.slice(1).map(p=>({name:p.name,url:p.url})),alternativeKind)
      assert(!Object.hasOwn(observation,'accessCost'));assert(!Object.hasOwn(observation,'loginRequired'))
    }
  }
})

test('contract140 announcement retention keeps service identity, legal, content, freshness and URL gates',()=>{
  const audit=JSON.parse(readFileSync(new URL('../../docs/atlas-announced-route-audit-139.json',import.meta.url)))
  const fixture=audit.cases.find(c=>c.id==='current-announcement-no-playback').input
  const mutations=[
    r=>r.platforms[0].serviceEvidence.subject.researchRef='different-event',
    r=>r.platforms[0].serviceEvidence.contentKinds=['replay'],
    r=>r.platforms[0].serviceEvidence.packageRef=null,
    r=>r.platforms[0].serviceEvidence.providerRef='',
    r=>r.platforms[0].serviceEvidence.serviceRef='',
    r=>r.platforms[0].serviceEvidence.destinationUrl='https://example.org/different',
    r=>r.platforms[0].serviceEvidence.validUntil='2026-12-20T12:00:00Z',
    r=>r.platforms[0].serviceEvidence.sourceCheckStatus='failed',
    r=>r.platforms[0].serviceEvidence.sourceUrl='https://example.org/?token=synthetic',
    r=>r.platforms[0].url='https://example.org/?session=synthetic',
    r=>r.sourceUrl='https://example.org/?token=synthetic',
    r=>r.legalRightsStart='invalid',
    r=>r.legalRightsEnd='2026-12-20T12:00:00Z',
    r=>r.contentKinds=['replay'],
    r=>r.validLocalStartDate='2026-12-18',
  ]
  for(const [index,mutate] of mutations.entries()){
    const changed=structuredClone(fixture);mutate(changed.rows[0])
    const out=resolveWatchEvidence(changed.rows,changed.query,changed.options)
    assert.deepEqual(out.destinations,[],String(index))
    assert(out.observations.every(o=>!o.platforms?.length),String(index))
    assert(out.observations.every(o=>o.playbackVerified!==true),String(index))
  }
  const verified=structuredClone(fixture),p=verified.rows[0].platforms[0]
  p.playbackEvidence={...structuredClone(p.serviceEvidence),status:'successful_test',verifiedAt:'2026-12-20T11:30:00Z'}
  const out=resolveWatchEvidence(verified.rows,verified.query,verified.options)
  assert.equal(out.state,'verified_destination');assert.equal(out.destinations.length,1)
  assert.equal(out.destinations[0].playbackVerified,true)
  // Existing early held-date behavior is unchanged by this contract decision.
  const invalid=structuredClone(fixture);invalid.rows[0].eventLocalEndDateInclusive='invalid'
  const held=resolveWatchEvidence(invalid.rows,invalid.query,invalid.options)
  assert.equal(held.observations[0].state,'held')
  assert.equal(held.observations[0].reason,'invalid_edition_dates')
  assert.deepEqual(held.observations[0].platforms,fixture.rows[0].platforms.map(p=>({name:p.name,url:p.url})))
  assert.deepEqual(held.destinations,[]);assert.equal(held.observations[0].playbackVerified,false)
})

test('contract140 preserves all seventeen source105 exact replay outputs',()=>{
  const source=JSON.parse(readFileSync(new URL('../../docs/atlas-watch-offer-scope-105.json',import.meta.url)))
  const cases=JSON.parse(readFileSync(new URL('../../docs/atlas-watch-blackout-scope-103.json',import.meta.url))).cases
  assert.equal(source.qa103Replays.length,17)
  for(const replay of source.qa103Replays){
    const c=cases.find(c=>c.id===replay.inputReference.caseId)
    assert(c,replay.id)
    assert.deepEqual(resolveWatchEvidence(c.input.rows,c.input.query,c.input.options),replay.output,replay.id)
  }
})
