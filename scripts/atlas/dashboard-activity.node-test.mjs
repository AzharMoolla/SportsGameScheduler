import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { researchScope, activitySnapshot, renderActivity, renderCurrent, currentSnapshot, renderPlan } from './dashboard-activity.mjs'

const path = new URL('../../docs/atlas-next-research-reconciliation-133.json',import.meta.url)
test('unreviewed input cannot reach the dashboard',()=>{
  assert.throws(()=>activitySnapshot('{}',{}),/Review updated/)
})
test('public hold register is separate from scored milestones and excludes raw run data',{skip:!existsSync(path)},()=>{
  const raw=readFileSync(path,'utf8')
  const run={current:{sourceUrlGroups:1913,updatedAt:'2026-12-20T11:38:17Z'},batches:[
    {status:'accepted_partial',producer:'sensitive-marker'},{status:'fresh_research_in_progress',qa:'sensitive-marker'}
  ]}
  const data=activitySnapshot(raw,run)
  assert.equal(data.rows.length,28)
  assert.equal(data.rows.filter(r=>!r.reviews&&!r.research).length,2)
  assert.deepEqual([data.research,data.reviews,data.accepted,data.reviewing],[27,27,1,1])
  const html=renderActivity(data)
  assert.match(html,/1 marked accepted · 1 in progress/)
  assert.match(html,/0 milestones, 0 points and 0 country baselines/)
  assert.doesNotMatch(html,/sensitive-marker|sha256|docs\/|https?:|heartbeatId/)
  assert.throws(()=>activitySnapshot(raw,{...run,current:{sourceUrlGroups:'unsafe'}}),/Invalid source/)
})

test('research counts cannot change points, imply coverage or leak run metadata',()=>{
  const sample={prior:114,closed:101,total:215,sources:2266,inputs:511,delta:140,
    documents:32,bytes:199599,duplicates:0,countries:0,imports:0,links:null,
    time:'2026-12-20T22:40:21Z',privateNote:'sensitive-marker',
    groups:[{name:'Sources',note:'Mapping only',ids:['A03']}]}
  const goals=[{id:'A03',title:'Source index'}]
  const {body}=renderCurrent(sample,goals)
  assert.match(body,/114 earlier \+ 101 this run/)
  assert.match(body,/2,266/)
  assert.match(body,/Unknown<\/b> approved viewing links/)
  assert.match(body,/data-milestone="A03"/)
  assert.doesNotMatch(body,/sensitive-marker/)
  assert.throws(()=>renderCurrent({...sample,total:216},goals),/reconcile/)
  assert.throws(()=>renderCurrent({...sample,documents:-1},goals),/Invalid/)
  assert.throws(()=>renderCurrent(sample,[]),/Unknown milestone/)
})

test('current summary exposes only reviewed counts, mapped IDs and local copy',()=>{
  const fixture={schemaVersion:1,publicGitPublicationEligible:true,generatedAt:'2026-12-20T22:48:59Z',
    activities:{priorPassClosed:114,currentPassClosed:2,combinedClosed:116},checkpoint:{closedThroughActivity:206},
    privateArchive:{allStorageRowsResearchOnly:true,documents:32,privateValue:'hidden-marker'},
    sourceIndex:{urlGroups:2266},countryViewing:{completeBaselines:0},
    reviewPending:[{id:207,label:'hidden-marker'}],inProgress:[],
    groups:[{id:'guides',activityIds:[205,206],objectives:['H02'],summary:'hidden-marker'}]}
  const snapshot=currentSnapshot(fixture)
  const {body}=renderCurrent(snapshot,[{id:'H02',title:'Rules'}])
  assert.match(body,/114 earlier \+ 2 this run/)
  assert.match(body,/Awaiting acceptance · 207/)
  assert.doesNotMatch(body,/hidden-marker/)
  assert.throws(()=>currentSnapshot({...fixture,publicGitPublicationEligible:false}),/reviewed/)
  assert.throws(()=>currentSnapshot({...fixture,reviewPending:[{id:206}]}),/duplicate/)
  assert.throws(()=>currentSnapshot({...fixture,groups:[]}),/incomplete/)
  assert.throws(()=>currentSnapshot({...fixture,groups:[{...fixture.groups[0],activityIds:[205,205]}]}),/duplicate/)
})

test('sport discovery planning stays separate from earned milestones',()=>{
  const subbatches=Array.from({length:12},(_,i)=>({id:'REC310-'+String(i+1).padStart(2,'0'),
    status:'planned_not_executed',earnedPoints:0,dependencies:[],title:'hidden-marker'}))
  const html=renderPlan({subbatches})
  assert.equal(html.match(/class="planItem"/g).length,12)
  assert.doesNotMatch(html,/hidden-marker|data-milestone/)
  subbatches[0].earnedPoints=1
  assert.throws(()=>renderPlan({subbatches}),/Review changed/)
})

const registerPath=new URL('../../docs/data/atlas-research-work-register.json',import.meta.url)
test('known definitions, programme, geographic scope and history use separate units',{skip:!existsSync(registerPath)},()=>{
  const register=JSON.parse(readFileSync(registerPath,'utf8'))
  const ids=register.workItems.map(r=>r.id)
  const scope=researchScope(register,ids,235)
  assert.equal(scope.states.size,40)
  assert.equal(scope.partial.size,8)
  assert.match(scope.intro,/Unknown/)
  assert.doesNotMatch(scope.intro,/0\s*\/\s*40|%/)
  assert.match(scope.coverage,/248 of 248/)
  assert.match(scope.history,/131 research activities, 49 independent reviews and 55 supporting/)
  assert.throws(()=>researchScope(register,ids,236),/history/)
  assert.throws(()=>researchScope(register,ids.slice(1),235),/follow-up/)
  register.progress.acceptedCompleteFollowupCount=0
  assert.throws(()=>researchScope(register,ids,235),/accounting/)
})
