import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {researchIntake,loadCompletedInputs} from './research-intake.mjs'

const snapshot = (data,file='fixture.json') => ({file,bytes:JSON.stringify(data)})
const project = data => researchIntake({documents:[snapshot(data)]})
const archived = file => ({file,bytes:readFileSync(new URL('../../'+file,import.meta.url))})
const Ajv=createRequire(import.meta.url)('ajv')
const validateProjection=new Ajv({allErrors:true}).compile(JSON.parse(readFileSync(new URL('../../docs/atlas-research-intake-v2.schema.json',import.meta.url))))

test('actual 04a snake-case archive separates source-country from foreign event claim', () => {
  const document = archived('docs/atlas-global-expansion-04a.json')
  const report = researchIntake({documents:[document]})
  const row = report.observations.find(row => row.provenance.originalLeadId === 'GE04A-03')
  assert.equal(row.evidence.tier,'readable')
  assert.deepEqual(row.researchTargetAreaClaims.map(claim => claim.value),['Kazakhstan'])
  assert.deepEqual(row.researchTargetAreas,['Kazakhstan'])
  assert.deepEqual(row.eventLocationClaims.filter(claim => claim.pointer.endsWith('event_country')).map(claim => claim.value),['Tajikistan'])
  assert.equal(row.verifiedEventLocation,null)
  assert.equal(row.permission.status,'unknown') // CC claim cannot authorize intake.
  assert.equal(row.provenance.snapshotSHA256,createHash('sha256').update(document.bytes).digest('hex'))
  const unopened = report.observations.find(row => row.evidence.tier === 'unopened')
  assert.ok(unopened)
  assert.equal(unopened.authority.status,'unverified')
})

test('actual 05c evidenceMode archive retains search and unread PDF limits', () => {
  const document = archived('docs/atlas-global-expansion-05c.json')
  const report = researchIntake({documents:[document]})
  const data = JSON.parse(document.bytes)
  for (const [marker,tier] of [['page_inspected','inspected'],['search_result_only','search_only'],['pdf_retrieved_no_readable_text','failed']]) {
    const raw = data.leads.find(row => row.evidenceMode === marker)
    assert.ok(raw,marker)
    assert.equal(report.observations.find(row => row.provenance.originalLeadId === raw.id).evidence.tier,tier)
  }
})

test('actual 07b inspectionStatus archive canonical index ID overrides raw hash claim', () => {
  const document = archived('docs/atlas-global-expansion-07b.json')
  const index = JSON.parse(readFileSync(new URL('../../docs/data/atlas-research-source-index.json',import.meta.url)))
  const report = researchIntake({documents:[document],index})
  const row = report.observations.find(row => row.provenance.originalLeadId === 'car07b-11')
  assert.equal(row.sourceUrl,'http://www.netballbarbados.com/')
  assert.equal(row.sourceId,'atlas-url-0fde7197837e2be10cb3')
  assert.equal(row.producerSourceIdClaims[0].value,'atlas-url-98912a1eae49d428f0fe')
  assert.ok(row.issues.includes('producer_source_id_mismatch'))
  assert.equal(row.evidence.tier,'failed')
  assert.equal(row.authority.status,'unverified')
  assert.equal(report.observations.find(row => row.provenance.originalLeadId === 'car07b-01').evidence.tier,'partial')
})

test('same URL observations keep independent permissions and provenance, original identity survives', () => {
  const url = 'https://example.test/schedule?q=1#edition'
  const documents = [snapshot({leads:[{id:'one',url,evidence_status:'rendered_primary',policy:'CC BY 4.0'}]},'a.json'),snapshot({sources:[{ref:'two',url,status:'inaccessible',rightsStatus:'unknown'}]},'b.json')]
  const core = {sources:[{normalized_url:url,staging_source_id:'original-staging-id',observations:[{original_source_id:'P1-SRC-001'}]}]}
  const report = researchIntake({documents,core})
  assert.equal(report.counts.urlGroups,1)
  assert.equal(report.observations.length,2)
  assert.notEqual(report.observations[0].observationId,report.observations[1].observationId)
  for (const row of report.observations) {
    assert.equal(row.sourceId,'original-staging-id')
    assert.deepEqual(row.originalSourceIds,['P1-SRC-001'])
    assert.deepEqual(row.permission.allowedUses,[])
    assert.equal(row.permission.status,'unknown')
    assert.equal(row.productionEligible,false)
    assert.equal(row.importEligible,false)
    assert.equal(row.publicationEligible,false)
  }
  assert.equal(report.observations[0].permission.claims[0].value,'CC BY 4.0')
  assert.equal(report.observations[1].permission.claims[0].value,'unknown')
  assert.deepEqual(researchIntake({documents:[documents[1],documents[0],documents[0]],core}),report)
})

test('unknown, contradictory and unretained evidence never become readable', () => {
  const report = project({leads:[{url:'https://a.test',evidenceMode:'future_unknown_variant'},{url:'https://b.test',evidenceMode:'page_inspected',inspectionStatus:'inaccessible'},{url:'https://c.test',inspectionStatus:'attempted_output_not_retained'},{url:'https://d.test',inspected:false},{url:'https://e.test',status:'rendered_primary_unrelated'}]})
  const byUrl = new Map(report.observations.map(row => [row.sourceUrl,row]))
  assert.equal(byUrl.get('https://a.test/').evidence.tier,'unknown')
  assert.equal(byUrl.get('https://b.test/').evidence.tier,'unknown')
  assert.equal(byUrl.get('https://c.test/').evidence.tier,'failed')
  assert.equal(byUrl.get('https://d.test/').evidence.tier,'unknown')
  assert.equal(byUrl.get('https://e.test/').evidence.tier,'integrityheld')
})

test('existing normalizer retains protocol, semantic queries and hash; no guessed geography or native identities', () => {
  const report = project({leads:['http://a.test/?q=1#x','https://a.test/?q=1#x','https://a.test/?q=2#x','https://a.test/?q=1#y'].map(url => ({url,area:'BT',jurisdiction:'Bhutan',status:'readable',kind:'official calendar',sourceEventUid:'producer-only'}))})
  assert.equal(report.counts.urlGroups,4)
  for (const row of report.observations) {
    assert.equal(row.researchTargetAreaClaims[0].value,'BT')
    assert.equal(row.sourceJurisdictionClaims[0].value,'Bhutan')
    assert.deepEqual(row.researchTargetAreas,['BT'])
    assert.deepEqual(row.sourceJurisdictionLabels,['Bhutan'])
    assert.equal(row.authority.status,'unverified')
    assert.deepEqual(row.eventLocationClaims,[])
    assert.equal(row.verifiedEventLocation,null)
    assert.equal(Object.hasOwn(row,'sourceEventUid'),false)
    assert.equal(Object.hasOwn(row,'countryISO'),false)
  }
})

test('malformed/unread inputs fail explicitly; malformed observations are held as issues', () => {
  assert.throws(() => researchIntake({documents:[{file:'broken.json',bytes:'{'}]}),/Invalid JSON/)
  assert.throws(() => researchIntake({documents:[{file:'unread.json',data:{leads:[]}}]}),/snapshot bytes/)
  assert.throws(() => researchIntake({documents:[snapshot({},'a'),snapshot({leads:[]},'a')]}),/Multiple snapshots/)
  assert.deepEqual(project({leads:[null,{url:'ftp://a.test'},{}]}).issues.map(issue => issue.code).sort(),['invalid_source_url','missing_or_invalid_url','missing_or_invalid_url'])
  assert.equal(project({newProducerRows:[]}).issues[0].code,'unsupported_snapshot_shape')
  assert.throws(() => loadCompletedInputs([]),/explicit/)
  assert.throws(() => loadCompletedInputs(['docs/atlas-global-expansion-unreviewed.json']),/whitelist/)
  assert.throws(() => loadCompletedInputs(['../docs/atlas-global-expansion-04a.json']),/whitelist/)
})

test('supplemental references never inflate primary lead credit or invent missing destinations', () => {
  const report = project({leads:[{id:'lead',url:'https://source.test',status:'readable'}],unopenedPathways:[{from:'https://parent.test',target:'not verified'},{url:'https://destination.test'}],failed_destination_checks:[{url:'https://failed.test'}]})
  assert.equal(report.counts.primaryLeadRows,1)
  assert.equal(report.counts.supplementalPathways,2)
  assert.equal(report.counts.observations,3)
  assert.equal(report.observations.some(row => row.sourceUrl === 'https://parent.test/'),false)
  assert.deepEqual(report.collectionCounts.find(row => row.pointer === '/unopenedPathways'),{file:'fixture.json',pointer:'/unopenedPathways',recordType:'supplemental_check',projectedRows:1,rejectedRows:1})
})

test('positive markers cannot upgrade held, failed or unopened collection evidence', () => {
  const cases={held_checks:'integrityheld',held_or_failed_checks:'integrityheld',failed_destination_checks:'failed',failedExploratoryAttempts:'failed',unopenedPathways:'unopened',unopened_search_only:'search_only',unopened_direct_links:'unopened'}
  for(const [collection,expected]of Object.entries(cases))for(const claim of [{status:'readable'},{inspectionStatus:'page_inspected'},{inspected:true}]){
    const report=project({[collection]:[{url:'https://contradictory.test',...claim}]})
    assert.equal(report.observations[0].evidence.tier,expected)
    assert.ok(report.observations[0].issues.includes('evidence_collection_conflict'))
    assert.equal(report.observations[0].importEligible,false)
    assert.equal(validateProjection(report),true,JSON.stringify(validateProjection.errors))
  }
  assert.equal(project({unopenedPathways:[{url:'https://failed.test',status:'failed_open'}]}).observations[0].evidence.tier,'failed')
});

test('reviewed 09 readable and 404 claims retain distinct access semantics without authority approval',()=>{
  const report=researchIntake({documents:[archived('docs/atlas-global-expansion-09a.json'),archived('docs/atlas-global-expansion-09b.json')]})
  const readable=report.observations.filter(row=>row.evidence.claims.some(c=>c.value==='primary_readable'))
  assert.ok(readable.length>0)
  assert.ok(readable.every(row=>row.evidence.tier==='readable'&&row.authority.status==='unverified'&&row.permission.status==='unknown'))
  const missing=report.observations.find(row=>row.evidence.claims.some(c=>c.value==='page_not_found'))
  assert.ok(missing);assert.equal(missing.evidence.tier,'failed')
  assert.equal(validateProjection(report),true,JSON.stringify(validateProjection.errors))
  assert.equal(project({leads:[{url:'https://unknown.test',status:'unreadable_or_maybe_readable'}]}).observations[0].evidence.tier,'unknown')
});

test('reviewed 10 permission and access failures never become usable feed authority',()=>{
  const report=researchIntake({documents:[archived('docs/atlas-global-expansion-10a.json')]})
  const permissionHold=report.observations.find(row=>row.evidence.claims.some(c=>c.value==='permission_hold'))
  assert.ok(permissionHold)
  assert.equal(permissionHold.evidence.tier,'unknown')
  assert.ok(permissionHold.permission.claims.some(c=>c.pointer.endsWith('/gates/permission_scope')&&c.value.includes('prohibition')))
  const failures=report.observations.filter(row=>row.evidence.claims.some(c=>['failed','challenge'].includes(c.value)))
  assert.ok(failures.length>0)
  assert.ok(failures.every(row=>row.evidence.tier==='failed'))
  for(const row of report.observations){
    assert.equal(row.authority.status,'unverified')
    assert.equal(row.permission.status,'unknown')
    assert.deepEqual(row.permission.allowedUses,[])
    assert.equal(row.importEligible,false)
  }
  assert.equal(validateProjection(report),true,JSON.stringify(validateProjection.errors))
});

test('actual later rights claims remain visible without granting allowed uses',()=>{
  const report=researchIntake({documents:[archived('docs/atlas-global-expansion-12a.json')]})
  const rows=report.observations.filter(row=>row.permission.claims.some(c=>c.pointer.endsWith('/rights')))
  assert.ok(rows.length>0)
  for(const row of rows){
    assert.equal(row.permission.status,'unknown')
    assert.deepEqual(row.permission.allowedUses,[])
    assert.equal(row.importEligible,false)
    assert.ok(row.permission.claims.every(c=>typeof c.pointer==='string'))
  }
  assert.equal(validateProjection(report),true,JSON.stringify(validateProjection.errors))
});

test('deep country publisher and permission claims never infer event location or permission',()=>{
  const report=researchIntake({documents:[archived('docs/atlas-country-fiji-33.json')]})
  assert.equal(report.counts.primaryLeadRows,30)
  const publisher=report.observations.find(row=>row.sourceJurisdictionClaims.some(c=>c.pointer.endsWith('/publisherJurisdiction')))
  assert.ok(publisher)
  assert.deepEqual(publisher.eventLocationClaims,[])
  assert.equal(publisher.verifiedEventLocation,null)
  const rights=report.observations.filter(row=>row.permission.claims.some(c=>c.pointer.endsWith('/permissions')))
  assert.equal(rights.length,30)
  for(const row of rights){
    assert.equal(row.permission.status,'unknown')
    assert.deepEqual(row.permission.allowedUses,[])
    assert.equal(row.importEligible,false)
  }
  assert.equal(validateProjection(report),true,JSON.stringify(validateProjection.errors))
});
