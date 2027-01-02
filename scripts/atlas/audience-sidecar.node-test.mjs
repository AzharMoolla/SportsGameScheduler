import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {auditDailyRoundup,audienceSidecars,normalizeAudienceReviews} from './audience-sidecar.mjs'
import {scoreNewsworthiness} from '../media-bot/detector.mjs'
const now=Date.parse('2026-12-17T12:00:00Z')
const cohort={id:'synthetic-study-wave',source:'https://example.org/synthetic-study',studyId:'synthetic-study',metric:'fandom_percent',denominator:'synthetic adults',periodLabel:'synthetic2026',periodStart:'2026-01-01',periodEnd:'2026-11-01',reviewedAt:'2026-12-17T11:00:00Z',validUntil:'2027-01-01T00:00:00Z',market:'CA',permissionStatus:'approved',permissionEvidence:'Synthetic test approval only',commercialUseApproved:true,observations:[{entityId:'nba',value:50},{entityId:'nfl',value:50},{entityId:'nhl',value:60}]}
const identities=[{researchId:'nba',sport:'basketball',audienceJoinStatus:'approved',catalogCandidates:[{catalogUuid:'nba-provider-a'},{catalogUuid:'nba-provider-b'}]}]
const event={id:'fixture',leagueId:'nba-provider-a',leagueName:'NBA',sportKey:'basketball',title:'Team Alpha vs Team Beta',startsAt:'2026-12-17T20:00:00Z',participants:[{name:'Team Alpha'},{name:'Team Beta'}]}
const run=(change={},input=[event])=>audienceSidecars(input,{cohorts:[cohort],identities,targetMarket:'CA',now,...change})
test('synthetic approved cohort preserves ties, aliases and baseline heuristic',()=>{
 const r=run({},[event,{...event,id:'other',leagueId:'nba-provider-b'}])
 assert.equal(r[0].comparisons[0].rank,2);assert.equal(r[1].comparisons[0].rank,2)
 assert.equal(r[0].comparisons[0].measuredEntities,3);assert.equal(r[0].audienceEntityId,r[1].audienceEntityId)
 assert.equal(r[0].baselineScore,scoreNewsworthiness(event,'fixture_confirmed'));assert.equal(r[0].selectionChanged,false)
})
test('unapproved, expired, wrong geography and repeated facts hold ranks',()=>{
 for(const c of [{...cohort,permissionStatus:'unresolved'},{...cohort,validUntil:'2026-01-01T00:00:00Z'},{...cohort,reviewedAt:'2025-01-01T00:00:00Z'},{...cohort,market:'GB',geographyScope:'England only'},{...cohort,observations:[...cohort.observations,{entityId:'nba',value:51}]}])assert.equal(run({cohorts:[c]})[0].comparisons[0].rank,null)
 assert.equal(run({cohorts:[cohort,cohort]})[0].comparisons[0].rank,null)
 assert.equal(run({cohorts:[cohort,{...cohort,id:'another-id'}]})[0].comparisons[0].rank,null)
 assert.equal(run({},[{...event,sportKey:'soccer'}])[0].comparisons[0].rank,null)
})
test('England cohort never silently becomes a GB national measure',()=>{
 const c={...cohort,market:'GB',geographyScope:'England only'}
 assert.equal(run({cohorts:[c],targetMarket:'GB'})[0].comparisons[0].rank,null)
 assert.equal(run({cohorts:[c],targetMarket:'GB',targetGeography:'England only'})[0].comparisons[0].rank,2)
})
test('actual research data remains held and ICC identity remains null',()=>{
 const load=f=>JSON.parse(readFileSync(new URL('../../docs/'+f,import.meta.url)))
 const reviews=[load('data/atlas-audience-review.json'),load('data/atlas-audience-review-02.json')]
 const actual=load('atlas-audience-identity-join.json'),nba=actual.entities.find(e=>e.researchId==='nba').catalogCandidates[0].catalogUuid
 const r=run({cohorts:normalizeAudienceReviews(reviews),identities:actual},[{...event,leagueId:nba},{...event,id:'icc',leagueId:'unknown-icc'}])
 assert.ok(r.every(row=>row.comparisons.every(c=>c.rank===null)))
 assert.equal(r[1].audienceEntityId,null)
})

test('published slate is compared with the same dated candidate pool and stays unchanged', () => {
 const dateOnly = {...event, id:'date-only', startsAt:'2026-12-18T00:00:00Z', startsAtPrecision:'date'}
 const snapshot = {
  schemaVersion:1,selectorConfig:'daily-portrait-v1',codeRevision:'a'.repeat(40),
  capturedAt:'2026-12-17T12:00:00Z',candidates:[event,dateOnly],selectedIds:['fixture'],publishedIds:['fixture'],
 }
 const settings = {cohorts:[cohort], identities, targetMarket:'CA'}
 const report = auditDailyRoundup(snapshot,settings)
 assert.deepEqual(report.baselineIds,['fixture'])
 assert.equal(report.baselineMatchesPublished,true)
 assert.equal(report.baselineMatchesCaptured,true)
 assert.equal(report.sameCodeRevision,null)
 assert.equal(auditDailyRoundup(snapshot,{...settings,expectedRevision:'a'.repeat(40)}).sameCodeRevision,true)
 assert.equal(auditDailyRoundup(snapshot,{...settings,expectedRevision:'b'.repeat(40)}).sameCodeRevision,false)
 assert.equal(report.baselineWithComparableEvidence,1)
 assert.equal(report.selectionChanged,false)
 assert.equal(report.publicationEligible,false)
 const changed = auditDailyRoundup({...snapshot,publishedIds:['date-only']},settings)
 assert.deepEqual(changed.baselineOnly,['fixture'])
 assert.deepEqual(changed.publishedOnly,['date-only'])
 assert.throws(() => auditDailyRoundup({...snapshot,publishedIds:['unrecorded']},settings), /captured candidate universe/)
 assert.throws(() => auditDailyRoundup({...snapshot,selectedIds:['unrecorded']},settings), /captured candidate universe/)
 assert.throws(() => auditDailyRoundup({...snapshot,schemaVersion:999},settings), /Unsupported/)
 assert.throws(() => auditDailyRoundup({...snapshot,candidates:[event,event]},settings), /one candidate/)
 assert.throws(() => auditDailyRoundup({...snapshot,capturedAt:'2026-12-16T12:00:00Z'},settings), /daily window/)
})
