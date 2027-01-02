import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {INPUTS,reviewedEventCapsules,validateDateWindow} from './reviewed-event-capsules.mjs'

const documents = () => Object.keys(INPUTS).map(file => ({file,bytes:readFileSync(file)}))
const project = () => reviewedEventCapsules(documents())
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

test('replay and reordered/repeated snapshots are byte deterministic and contain five parents',() => {
  const input = documents(), before = input.map(row => hash(row.bytes))
  const expected = JSON.stringify(reviewedEventCapsules(input))
  assert.equal(JSON.stringify(reviewedEventCapsules([...input].reverse())),expected)
  assert.equal(JSON.stringify(reviewedEventCapsules([...input,...input].reverse())),expected)
  assert.deepEqual(input.map(row => hash(row.bytes)),before)
  const result = JSON.parse(expected)
  assert.equal(result.observationCount,5)
  assert.equal(new Set(result.observations.map(row => row.observationKey)).size,5)
  assert.equal(result.newEvents,0)
  assert.equal(result.noveltyAssessment,'unassessed')
  assert.equal(result.earnedPoints,0)
})

test('conflicting bytes for the same observation keys fail closed, even with only unknown field changes',() => {
  const input = documents()
  const data = JSON.parse(input[0].bytes)
  data.calendar.rows[0].startDate = '2027-03-04'
  assert.throws(() => reviewedEventCapsules([...input,{file:input[0].file,bytes:JSON.stringify(data)}]),/Conflicting snapshot\/observation keys/)
  data.calendar.rows[0].startDate = '2027-03-05'
  data.calendar.rows[0].rightsApproved = true
  assert.throws(() => reviewedEventCapsules([{file:input[0].file,bytes:JSON.stringify(data)},...input.slice(1)]),/Snapshot integrity/)
})

test('missing, unreviewed, forged QA and absent bytes cannot become observations',() => {
  const input = documents()
  assert.throws(() => reviewedEventCapsules(input.slice(1)),/Missing reviewed input/)
  assert.throws(() => reviewedEventCapsules([...input,{file:'docs/unreviewed.json',bytes:'{}'}]),/Unreviewed input/)
  assert.throws(() => reviewedEventCapsules([{file:input[0].file}]),/Missing snapshot bytes/)
  const qa = JSON.parse(input[3].bytes)
  qa.primaryChecks[1].status = 'independently_readable'
  assert.throws(() => reviewedEventCapsules([...input.slice(0,3),{file:input[3].file,bytes:JSON.stringify(qa)}]),/Snapshot integrity/)
})

test('dates reject normalized impossible days, invalid months, time values and reversed ranges',() => {
  for (const [start,end] of [['2027-02-29','2027-03-01'],['2027-04-31','2027-05-01'],['2027-13-01','2027-13-02'],['2027-03-06','2027-03-05'],['2027-03-05T00:00:00Z','2027-03-06'],[null,'2027-03-06'],['2027-3-05','2027-03-06']]) assert.throws(() => validateDateWindow(start,end),/Invalid date-only/)
  assert.doesNotThrow(() => validateDateWindow('2028-02-29','2028-03-01'))
  assert.doesNotThrow(() => validateDateWindow('2027-03-05','2027-03-05'))
})

test('accepted windows and producer class/location labels survive exactly, without geography inference',() => {
  assert.deepEqual(project().observations.map(row => [row.observationKey,row.startDate,row.endDate,row.datePrecision,row.locality,row.country,row.venueText,row.classLabels,row.variant,row.endDateInclusive]),[
    ['FISTBALL78-01','2027-03-05','2027-03-06','date_only_parent_edition','Oberentfelden','Switzerland',null,['MEN & WOMEN'],'indoor explicit in title',null],
    ['FISTBALL78-02','2027-07-22','2027-07-25','date_only_parent_edition','Vöcklabruck','Austria',null,['Men & WOMEN'],null,null],
    ['FISTBALL78-03','2027-10-12','2027-10-17','date_only_parent_edition','Novo Hamburgo','Brazil',null,['MEN'],null,null],
    ['FISTBALL78-04','2027-10-21','2027-10-24','date_only_parent_edition','Novo Hamburgo','Brazil',null,['MEN & WOMEN'],null,null],
    ['research82-cmas-elite-2027','2027-04-14','2027-04-24','date_only_parent_range',null,null,'Stade Nautique Pierre-de-Coubertin',['ELITE'],null,null]
  ])
})

test('every producer, independent QA, source and identity pointer resolves against its exact SHA256 bytes',() => {
  const inputs = new Map(documents().map(row => [row.file,row.bytes]))
  for (const row of project().observations) {
    for (const key of ['producer','qa','source','identity']) {
      const ref = row.provenance[key], bytes = inputs.get(ref.file)
      assert.equal(hash(bytes),ref.snapshotSHA256)
      let target = JSON.parse(bytes)
      for (const token of ref.pointer.slice(1).split('/')) target = target[token.replace(/~1/g,'/').replace(/~0/g,'~')]
      assert.ok(target)
      if (key === 'producer') assert.equal(target.observationId ?? target.observationKey,row.observationKey)
      if (key === 'source') assert.equal(target.stagingSourceId ?? target.sourceId,row.sourceId)
      if (key === 'identity') assert.equal(target.researchCandidate ?? target.candidateId,row.researchCandidate)
    }
  }
  assert.deepEqual(project().observations[0].originalSourceIds,['EUR-SRC-017'])
  const elite = project().observations.at(-1)
  assert.deepEqual(elite.originalSourceIds,[])
  assert.deepEqual(elite.organizationProvenanceOnly.originalSourceIds,['SOU-SRC-013'])
  assert.match(elite.organizationProvenanceOnly.caution,/not hockey evidence or an alias/)
})

test('all release gates remain false; no clock, participant, canonical identity or rights approval escapes',() => {
  const result = project()
  for (const row of [result,...result.observations]) {
    for (const key of ['productionEligible','importEligible','publicationEligible','promotionEligible','socialEligible','editorialApproved','rightsApproved','mediaApproved','viewingApproved','canonicalApproved','automaticAliasMerge']) assert.equal(row[key],false,key)
  }
  for (const row of result.observations) {
    for (const key of ['sourceEventUid','timezone','localStartTime','startAtUtc','endAtUtc','participants','canonicalSportId','canonicalEventId','canonicalProviderId','canonicalNovelty']) assert.equal(row[key],null,key)
    assert.equal(row.kind,'parent_observation')
    assert.equal(row.identityStatus,'held_unassessed')
    assert.deepEqual(row.permission,{status:'unknown',allowedUses:[]})
    assert.match(row.sourceId,/^atlas-url-/)
  }
})

test('excluded rules, Masters, old image dates and media stay outside the observation field whitelist',() => {
  const rows = project().observations
  assert.equal(rows.filter(row => /masters/i.test(row.title)).length,1) // Verified Fistball Masters only.
  assert.equal(rows.some(row => /women.*championship|2028|age group/i.test(row.title)),false)
  for (const row of rows) {
    for (const key of ['basicFacts','ruleEdition','rules','textMediaReferences','mediaAndWatch','excludedCandidates','priorWindows','capacity','watchUrl','imageUrl','rightsHold']) assert.equal(Object.hasOwn(row,key),false,key)
    assert.equal(Object.hasOwn(row,'sourceRef'),false)
  }
  assert.equal(JSON.stringify(rows).includes('Feb 2025/02'),false)
  assert.equal(JSON.stringify(rows).includes('Our Tampines Hub'),false)
})

test('CLI stdout and checked-in artifact exactly reproduce the pure projection',() => {
  const expected = JSON.stringify(project(),null,2)+'\n'
  assert.equal(readFileSync('docs/data/atlas-reviewed-event-capsules-84.json','utf8'),expected)
  assert.equal(execFileSync(process.execPath,['scripts/atlas/reviewed-event-capsules.mjs'],{encoding:'utf8'}),expected)
})
