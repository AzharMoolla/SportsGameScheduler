import {test} from 'node:test'
import assert from 'node:assert/strict'
import {geographyGroups} from './geography-groups.mjs'
const now=Date.parse('2026-12-17T12:00:00Z')
const event={canonicalId:'a',title:'Public fixture',sportRef:'sport',status:'scheduled',precision:'time',startsAt:'2026-12-17T16:00:00Z',localStartDate:'2026-12-17',observedAt:'2026-12-17T11:00:00Z'}
const path=(venue='v')=>[{id:'CA',kind:'country',label:'Canada',parentId:null,verified:true},{id:'AB',kind:'region',label:'Alberta',parentId:'CA',verified:true},{id:'Nisku',kind:'city',label:'Nisku',parentId:'AB',verified:true},{id:venue,kind:'venue',label:'Synthetic arena '+venue,parentId:'Nisku',verified:true}]
const payload=rows=>({markers:rows,listOnly:[],truncated:false,generatedAt:new Date(now).toISOString()})
test('explicit hierarchy groups without coordinates or overlapping event doublecounts',()=>{
  const out=geographyGroups(payload([event]),[{canonicalId:'a',paths:[path('v1'),path('v2')]}],{now})
  assert.equal(out.uniqueEventCount,1);assert.equal(out.groupedEventCount,1)
  assert.equal(out.groups.find(g=>g.id==='CA').uniqueEventCount,1)
  assert.equal(out.groups.filter(g=>g.kind==='venue').length,2)
  assert(out.groups.every(g=>g.geometry==='none'&&!('latitude'in g)))
})
test('order, duplicates, simultaneous starts and readable labels are deterministic',()=>{
  const b={...event,canonicalId:'b'}
  const assignments=[{canonicalId:'a',paths:[path()]},{canonicalId:'b',paths:[path()]}]
  const x=geographyGroups(payload([b,event,event]),assignments,{now}),y=geographyGroups(payload([event,b]),[...assignments].reverse(),{now})
  assert.deepEqual(x.groups,y.groups);assert.deepEqual(x.items,y.items)
  assert.deepEqual(x.groups[0].canonicalIds,['a','b'])
  assert(x.groups[0].accessibleLabel.includes('2 distinct sporting events'))
})
test('missing or conflicting hierarchy stays list-only; no label inference',()=>{
  const missing=geographyGroups(payload([event]),[],{now})
  assert.equal(missing.groups.length,0);assert.equal(missing.listOnly[0].reason,'no_verified_hierarchy')
  const invalid=path();invalid[2].verified=false
  assert.equal(geographyGroups(payload([event]),[{canonicalId:'a',paths:[invalid]}],{now}).groupedEventCount,0)
  const other={...event,canonicalId:'b'},conflict=path();conflict[0].label='Different country'
  const out=geographyGroups(payload([event,other]),[{canonicalId:'a',paths:[path()]},{canonicalId:'b',paths:[conflict]}],{now})
  assert.equal(out.groupedEventCount,0)
})
test('canonical conflicts/private scope exclude rather than leak',()=>{
  const out=geographyGroups(payload([event,{...event,title:'Conflict'},{...event,canonicalId:'PRIVATE',visibility:'private',privateNote:'SECRET'}]),[],{now})
  assert.equal(out.uniqueEventCount,0);assert(!JSON.stringify(out).includes('PRIVATE'));assert(!JSON.stringify(out).includes('SECRET'))
})
test('caps are explicit; truncated or oversized input rejected; date-only remains unknown-time',()=>{
  assert.throws(()=>geographyGroups({...payload([event]),truncated:true},[],{now}),/truncated/)
  assert.throws(()=>geographyGroups(payload(Array(10001).fill(event)),[],{now}),/budget/)
  const out=geographyGroups(payload([event,{...event,canonicalId:'date',precision:'date',startsAt:null}]),[{canonicalId:'a',paths:[path()]}],{now,maxItems:1,maxGroups:1})
  assert(out.truncated);assert.equal(out.uniqueEventCount,2)
  const date=geographyGroups(payload([{...event,precision:'date',startsAt:null}]),[],{now})
  assert.equal(date.items[0].startsAt,null);assert(date.items[0].accessibleLabel.includes('unconfirmed'))
})
test('reviewed live generation cannot be replayed after its short freshness window',()=>{
  const live={...event,status:'live',startsAt:'2026-12-17T11:00:00Z'}
  const reviewed=payload([live])
  assert.equal(geographyGroups(reviewed,[],{now}).uniqueEventCount,1)
  assert.throws(()=>geographyGroups(reviewed,[],{now:now+16*60000}),/Fresh nonfuture/)
  for(const generatedAt of [undefined,'2026-12-17','2026-02-30T12:00:00Z','2026-12-17T12:00:01Z']){
    assert.throws(()=>geographyGroups({...reviewed,generatedAt},[],{now}),/Fresh nonfuture/)
  }
  for(const truncated of [undefined,null,0])assert.throws(()=>geographyGroups({...reviewed,truncated},[],{now}),/unknown input/)
  assert.throws(()=>geographyGroups(reviewed,[],{now,maxPayloadAgeMinutes:16}),/at most 15/)
  assert.throws(()=>geographyGroups(reviewed,[],{now:now+2*60000,maxPayloadAgeMinutes:1}),/Fresh nonfuture/)
})
