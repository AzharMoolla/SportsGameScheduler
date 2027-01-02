import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planRefresh} from './refresh-plan.mjs'
const now=Date.parse('2026-12-17T12:00:00Z'),options={now,runLimit:4,dayRemaining:10,hostRemaining:{'example.org':10},providerRemaining:{official:10}}
const base={sourceId:'a',normalizedUrl:'https://example.org/a',permission:'permitted',access:'allowed',sourceRemaining:3,providerId:'official',lastObservedAt:'2026-12-01T00:00:00Z',lastAttemptAt:null,failures:0,volatility:'medium',minimumIntervalMinutes:60,longtail:false}
const s=(id,change={})=>({...base,sourceId:id,normalizedUrl:'https://example.org/'+id,...change})
test('due longtail gets bounded reservation against near-event dominance',()=>{
 const pool=[s('a',{nearEventAt:'2026-12-17T18:00:00Z'}),s('b',{changed:true}),s('c',{changed:true}),s('d',{changed:true}),s('tail',{longtail:true})]
 const r=planRefresh(pool,options);assert.equal(r.selected.length,4);assert.equal(r.longtailSelected,1);assert.equal(r.modelCalls,0)
})
test('URL aliases deduplicate and blocked rights are not inherited',()=>{
 const r=planRefresh([s('denied',{permission:'denied',normalizedUrl:base.normalizedUrl}),base,s('alias',{normalizedUrl:base.normalizedUrl+'#calendar'})],options)
 assert.equal(r.selected.length,1);assert.deepEqual(r.selected[0].aliases,['a','alias']);assert.equal(r.networkRequestsMade,0)
})
test('backoff rotates failed source without refreshing observation',()=>{
 const failed=s('failed',{failures:3,lastAttemptAt:'2026-12-17T11:30:00Z'}),before=JSON.stringify(failed)
 const r=planRefresh([failed,s('healthy')],options);assert.equal(r.selected[0].sourceId,'healthy');assert.equal(r.skipped[0].reason,'backoff');assert.equal(JSON.stringify(failed),before)
 assert.equal(planRefresh([s('retry',{retryAfter:'2026-12-18T00:00:00Z'})],options).selected.length,0)
})
test('run, source, host, provider and day quotas fail closed',()=>{
 for(const o of [{dayRemaining:0},{hostRemaining:{'example.org':0}},{providerRemaining:{official:0}},{hostRemaining:{}},{providerRemaining:{} }])assert.equal(planRefresh([base],{...options,...o}).selected.length,0)
 assert.equal(planRefresh([s('zero',{sourceRemaining:0})],options).selected.length,0)
 const r=planRefresh([base,s('b')],{...options,dayRemaining:1});assert.equal(r.selected.length,1);assert.equal(r.remaining.day,0)
})
test('jitter applies only daily due window and cannot exceed daily quota',()=>{
 const recent=s('daily',{lastObservedAt:'2026-12-16T12:01:00Z',lastAttemptAt:'2026-12-16T12:01:00Z',minimumIntervalMinutes:60})
 assert.equal(planRefresh([recent],options).selected.length,1)
 assert.equal(planRefresh([recent],{...options,dayRemaining:0}).selected.length,0)
 assert.equal(planRefresh([{...recent,minimumIntervalMinutes:1440}],options).selected.length,0)
 const hourly={...recent,volatility:'high',minimumIntervalMinutes:60,lastObservedAt:'2026-12-17T11:01:00Z',lastAttemptAt:'2026-12-17T11:01:00Z'}
 assert.equal(planRefresh([hourly],options).selected.length,0)
})
test('conditional validators remain attached to exact reviewed source',()=>{
 const r=planRefresh([s('a',{validators:{etag:'"rev1"',lastModified:'Wed, 16 Dec 2026 12:00:00 GMT'}})],options)
 assert.equal(r.selected[0].headers['If-None-Match'],'"rev1"');assert.equal(r.selected[0].lastObservedAt,base.lastObservedAt)
 assert.equal(planRefresh([s('bad',{lastObservedAt:'bad'})],options).selected.length,0)
 assert.equal(planRefresh([s('bad',{lastObservedAt:'2026-02-30T00:00:00Z'})],options).selected.length,0)
 assert.deepEqual(planRefresh([base,s('alias',{normalizedUrl:base.normalizedUrl})],options).selected,planRefresh([s('alias',{normalizedUrl:base.normalizedUrl}),base],options).selected)
})

test('a second alias cannot bypass the source owner cadence, backoff or exhausted budget', () => {
 const alias = s('mirror', {normalizedUrl:base.normalizedUrl+'#event'})
 for (const [owner,reason] of [
  [{...base,lastObservedAt:'2026-12-17T11:00:00Z'},'not_due'],
  [{...base,retryAfter:'2026-12-17T13:00:00Z'},'backoff'],
  [{...base,sourceRemaining:0},'source_budget_exhausted_or_unknown'],
 ]) {
  const plan = planRefresh([alias,owner],options)
  assert.deepEqual(plan.selected,[])
  assert.ok(plan.skipped.some(item=>item.sourceId===owner.sourceId&&item.reason===reason))
  assert.ok(plan.skipped.some(item=>item.sourceId===alias.sourceId&&item.ownerSourceId===owner.sourceId))
 }
})
