import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { activitySnapshot, renderActivity } from './dashboard-activity.mjs'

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
