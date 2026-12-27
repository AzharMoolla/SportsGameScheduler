import {test} from 'node:test'
import assert from 'node:assert/strict'
import {discoveryPool,pickDiscovery,uniformIndex,MAX_DISCOVERY_INPUT} from './random-discovery.mjs'
const now=Date.parse('2026-12-17T12:00:00Z')
const event={canonicalId:'one',sportRef:'sport-a',title:'Synthetic public event',visibility:'public',certainty:'confirmed',permissionStatus:'permitted',identityStatus:'verified',observedAt:'2026-12-17T11:00:00Z',status:'scheduled',precision:'time',startsAt:'2026-12-17T16:00:00Z',timezone:'UTC',sourceUrl:'https://example.org/event'}
test('replay and input reorder are deterministic across the full eligible pool',()=>{
  const rows=Array.from({length:600},(_,i)=>({...event,canonicalId:'id'+i}))
  const a=discoveryPool(rows,{now}),b=discoveryPool([...rows].reverse(),{now})
  assert.equal(a.events.length,600)
  assert.deepEqual(pickDiscovery(a,{seed:'replay'}),pickDiscovery(b,{seed:'replay'}))
})
test('unbiased integer draw rejects the incomplete modulo tail',()=>{
  const words=[0xffffffff,13]
  assert.equal(uniformIndex(10,()=>words.shift()),3)
})
test('deduplication and private/review/freshness/status gates are enforced',()=>{
  const rows=[event,event,{...event,canonicalId:'private-id',visibility:'private',privateNote:'SECRET'},{...event,canonicalId:'old',observedAt:'2026-12-10T12:00:00Z'},{...event,canonicalId:'unknown',precision:'unknown'},{...event,canonicalId:'cancelled',status:'cancelled'},{...event,canonicalId:'date-observation',observedAt:'2026-12-17'},{...event,canonicalId:'sensitive',sensitiveVenue:true},{...event,canonicalId:'unconfirmed',certainty:'provisional'}]
  const pool=discoveryPool(rows,{now})
  assert.equal(pool.events.length,1);assert.equal(pool.rejected.length,8)
  assert(!JSON.stringify(pool).includes('SECRET'));assert(!JSON.stringify(pool).includes('private-id'))
  assert.equal(discoveryPool([event,{...event,title:'Conflicting title'}],{now}).events.length,0)
})
test('date-only remains date-only; real live state must be freshly observed',()=>{
  const date={...event,canonicalId:'date',precision:'date',startsAt:null,localStartDate:'2026-12-17'}
  const pool=discoveryPool([date,{...event,status:'live',startsAt:'2026-12-17T11:00:00Z',liveStateObservedAt:'2026-12-17T11:59:00Z'}],{now})
  assert.equal(pool.events.length,2);assert.equal(pool.events.find(e=>e.canonicalId==='date').startsAt,null)
  assert.equal(discoveryPool([{...date,status:'live',liveStateObservedAt:'2026-12-17T11:59:00Z'}],{now}).events.length,0)
})
test('a private or sensitive duplicate holds the entire canonical group in either order',()=>{
  const unrelated={...event,canonicalId:'unrelated'}
  for(const scope of [{visibility:'private'},{customLeagueId:'private-league'},{privateVenue:true},{sensitiveVenue:true}]){
    const publicRow={...event,canonicalId:'mixed-scope-event'}
    const protectedRow={...publicRow,...scope}
    for(const rows of [[publicRow,protectedRow],[protectedRow,publicRow]]){
      const pool=discoveryPool([...rows,unrelated],{now})
      assert.deepEqual(pool.events.map(row=>row.canonicalId),['unrelated'])
      assert.deepEqual(pool.rejected,Array(2).fill({canonicalId:null,reason:'non_public'}))
      assert.ok(!JSON.stringify(pool).includes(publicRow.canonicalId))
    }
  }
})
test('session exclusion, filters, source outage and invalid input are explicit',()=>{
  assert.equal(discoveryPool([event],{now,excludedIds:['one']}).state,'empty')
  assert.equal(discoveryPool([event],{now,sportRefs:['different']}).state,'empty')
  const absent=discoveryPool([event],{now,sourceAvailable:false})
  assert.equal(pickDiscovery(absent,{seed:1}).state,'source_unavailable')
  assert.throws(()=>discoveryPool(Array(MAX_DISCOVERY_INPUT+1).fill(event),{now}),/truncation/)
  assert.throws(()=>pickDiscovery(discoveryPool([event],{now}),{seed:1,mode:'popularity'}),/Unknown/)
  assert.throws(()=>pickDiscovery(discoveryPool([event],{now}),{}),/seed/)
  assert.throws(()=>discoveryPool([event],{now,windowHours:NaN}))
})
test('90/10 pool yields approximately 90/10 true random and 50/50 sport-balanced draws',()=>{
  const pool=discoveryPool(Array.from({length:100},(_,i)=>({...event,canonicalId:'item'+i,sportRef:i<90?'dominant':'thin'})),{now})
  const counts={true_random:0,sport_balanced_surprise:0}
  for(const mode of Object.keys(counts))for(let seed=0;seed<10000;seed++)if(pickDiscovery(pool,{seed,mode}).event.sportRef==='thin')counts[mode]++
  assert(counts.true_random>=850&&counts.true_random<=1150,JSON.stringify(counts))
  assert(counts.sport_balanced_surprise>=4750&&counts.sport_balanced_surprise<=5250,JSON.stringify(counts))
  console.log('Deterministic fairness counts / 10000:',JSON.stringify(counts))
})
