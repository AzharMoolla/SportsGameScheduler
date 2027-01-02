import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {normalizeUrl} from './reconcile-sources.mjs'

// Deliberately no discovery/glob. Only explicitly reviewed completed snapshots.
export const COMPLETED_INPUTS = Object.freeze([...['04a','04b','04c','05a','05b','05c','06a','06b','06c','07a','07b','07c','08a','08b','09a','09b','10a','10b','11c','12a','12b','13a','13b','14a','14b','15a','15b','16a','16b','17a','17b','18a','18b','19a','19b','20a','20b','21a','21b'].map(part => `docs/atlas-global-expansion-${part}.json`),'docs/atlas-country-bhutan-08c.json','docs/atlas-country-guernsey-33.json','docs/atlas-country-fiji-33.json'])
const collections = ['leads','sources','failed_destination_checks','held_or_failed_checks','held_checks','failedExploratoryAttempts','unopenedPathways','unopened_search_only','unopened_direct_links']
const markers = {
  readable: ['rendered_primary','readable','readable_existing_source','pdf_text_inspected','primary_readable','primary_pdf_text_inspected'],
  inspected: ['inspected','page_inspected','page_inspected_stale','page_inspected_redirect_observed'],
  partial: ['partial','partial_image_only','readable_partial_excerpt','page_inspected_partial','rendered_primary_partial_content_only','rendered_primary_partial','rendered_primary_empty','rendered_primary_title_only','readable_sparse','readable_partial','readable_empty_listing','thin_directory_shell','partial_title_retained_reread_failed','page_first_response_then_inaccessible_reread','initial_partial_response_then_failed_rereads','pdf_open_frontmatter_and_contents_inspected','pdf_text_retrieved','primary_rendered_incomplete','page_inspected_thin'],
  search_only: ['search_only_unopened','search_result_only','primary_search_excerpt_only','primary_search_excerpt_only_unopened','viewer_inaccessible_primary_search_excerpt_available','challenge_only_search_evidence','search_result_then_inaccessible_open','search_result_then_failed_open','search_result_then_verification_shell','failed_open_search_result_only'],
  unopened: ['directory_link_unopened','official_NOC_link_only_destination_unopened','official_federation_link_only_unopened','official_NOC_link_only_unopened','official_PSB_link_only_unopened'],
  failed: ['failed','challenge','inaccessible','inaccessible_open','failed_open','viewer_inaccessible','inaccessible_on_retained_reread','attempted_output_not_retained','pdf_retrieved_no_readable_text','challenge_page','federation_link_then_loading_shell','thin_no_readable_body','failed_inaccessible','primary_rendered_empty_view','failed_access','page_not_found'],
  integrityheld: ['rendered_primary_unrelated','integrityheld','integrity_hold']
}
const markerTiers = new Map(Object.entries(markers).flatMap(([tier, values]) => values.map(value => [value,tier])))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const urlId = url => 'atlas-url-' + sha(url).slice(0,20)
const sort = (a,b) => a < b ? -1 : a > b ? 1 : 0
const escapePointer = value => value.replace(/~/g,'~0').replace(/\//g,'~1')
const own = (object,key) => Object.hasOwn(object,key)
function claims(record, keys, pointer) {
  return keys.filter(key => own(record,key)).map(key => ({pointer:`${pointer}/${escapePointer(key)}`,value:record[key]}))
}
function labels(rawClaims) {
  return [...new Set(rawClaims.flatMap(claim => Array.isArray(claim.value) ? claim.value : [claim.value]).filter(value => typeof value === 'string' && value.length))].sort(sort)
}
function evidence(record, collection, pointer) {
  const raw = claims(record,['evidence_status','inspectionStatus','evidenceMode','status'],pointer)
  const mapped = raw.map(claim => markerTiers.get(claim.value) ?? 'unknown')
  let tier = mapped.length && new Set(mapped).size === 1 ? mapped[0] : 'unknown'
  if (!raw.length && record.inspected === true) tier = 'inspected'
  // A positive row marker cannot upgrade a failed/held/unopened collection.
  // Preserve the raw claim, but use the strongest explicit negative constraint.
  const ceiling = {unopenedPathways:'unopened',unopened_direct_links:'unopened',unopened_search_only:'search_only',held_checks:'integrityheld',held_or_failed_checks:'integrityheld',failed_destination_checks:'failed',failedExploratoryAttempts:'failed'}[collection]
  const negativeOrder = ['integrityheld','failed','unopened','search_only']
  const conflict = Boolean(ceiling && (record.inspected === true || mapped.some(value => ['readable','inspected','partial'].includes(value))))
  if (ceiling) tier = [ceiling,tier,...mapped].filter(value => negativeOrder.includes(value)).sort((a,b) => negativeOrder.indexOf(a)-negativeOrder.indexOf(b))[0]
  if (mapped.includes('integrityheld')) tier = 'integrityheld'
  return {tier,claims:raw,issue:conflict ? 'evidence_collection_conflict' : tier === 'unknown' ? 'unmapped_missing_or_conflicting_evidence' : null}
}

/** Pure projection: snapshot bytes are mandatory so hashes identify actual archived bytes.
 * No fetching, writes, geography lookup, provider merge, or production event creation.
 */
export function researchIntake({documents, index = {sources:[]}, core = {sources:[]}}) {
  const identities = new Map()
  function register(url,id,originalIds,priority) {
    if (typeof id !== 'string' || !id) throw Error('Registry source ID must be a nonempty string')
    const normalized = normalizeUrl(url)
    const prior = identities.get(normalized)
    if (prior && prior.priority === priority && prior.id !== id) throw Error(`Conflicting registry IDs: ${normalized}`)
    const ids = [...new Set([...(prior?.originalIds ?? []),...originalIds])].sort(sort)
    if (!prior || priority >= prior.priority) identities.set(normalized,{id,originalIds:ids,priority})
    else prior.originalIds = ids
  }
  for (const row of core.sources) register(row.normalized_url,row.staging_source_id,(row.observations ?? []).map(o => o.original_source_id).filter(Boolean),0)
  for (const row of index.sources) register(row.url,row.sourceId,row.originalSourceIds ?? [],1)
  const observations = new Map(), snapshots = new Map(), issues = [], collectionCounts = []
  for (const document of documents) {
    if (typeof document.file !== 'string' || !document.file || !(typeof document.bytes === 'string' || Buffer.isBuffer(document.bytes))) throw Error('Each document needs file and original snapshot bytes')
    const bytes = Buffer.from(document.bytes), snapshotSHA256 = sha(bytes)
    const previous = snapshots.get(document.file)
    if (previous && previous !== snapshotSHA256) throw Error(`Multiple snapshots for file: ${document.file}`)
    if (previous) continue
    snapshots.set(document.file,snapshotSHA256)
    let data
    try { data = JSON.parse(bytes.toString('utf8')) } catch { throw Error(`Invalid JSON: ${document.file}`) }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error(`Expected snapshot object: ${document.file}`)
    let supported = false
    for (const collection of collections) {
      if (!own(data,collection)) continue
      supported = true
      if (!Array.isArray(data[collection])) { issues.push({file:document.file,pointer:`/${collection}`,code:'unsupported_collection_shape'}); continue }
      const before = observations.size
      const recordType = ['leads','sources'].includes(collection) ? 'primary_lead' : 'supplemental_check'
      data[collection].forEach((record,i) => {
        const pointer = `/${collection}/${i}`
        if (!record || typeof record !== 'object' || Array.isArray(record) || typeof record.url !== 'string') { issues.push({file:document.file,pointer,code:'missing_or_invalid_url'}); return }
        let sourceUrl
        try { sourceUrl = normalizeUrl(record.url) } catch { issues.push({file:document.file,pointer,code:'invalid_source_url'}); return }
        const identity = identities.get(sourceUrl)
        const sourceId = identity?.id ?? urlId(sourceUrl)
        const producerIds = claims(record,['sourceId','source_id','stagingSourceId','proposed_url_id'],pointer)
        const evidenceResult = evidence(record,collection,pointer)
        const rowIssues = []
        if (evidenceResult.issue) rowIssues.push(evidenceResult.issue)
        if (producerIds.some(claim => claim.value !== sourceId)) rowIssues.push('producer_source_id_mismatch')
        const rawLeadId = record.id ?? record.ref ?? null
        const originalLeadId = typeof rawLeadId === 'string' ? rawLeadId : null
        if (rawLeadId !== null && originalLeadId === null) rowIssues.push('invalid_original_lead_id')
        const observationId = 'atlas-intake-' + sha(JSON.stringify([document.file,pointer,snapshotSHA256])).slice(0,24)
        observations.set(observationId,{
          observationId, recordType, sourceId, sourceUrl, rawUrl:record.url,
          originalSourceIds:identity?.originalIds ?? [], producerSourceIdClaims:producerIds,
          provenance:{file:document.file,pointer,originalLeadId,snapshotSHA256},
          rawSnapshotRef:{file:document.file,pointer,snapshotSHA256},
          evidence:{tier:evidenceResult.tier,claims:evidenceResult.claims,verificationStatus:'producer_claim_only'},
          researchTargetAreas:labels(claims(record,['area','areas','country'],pointer)),
          researchTargetAreaClaims:claims(record,['area','areas','country'],pointer),
          sourceJurisdictionLabels:labels(claims(record,['source_country','source_jurisdiction','jurisdiction','publisherJurisdiction'],pointer)),
          sourceJurisdictionClaims:claims(record,['source_country','source_jurisdiction','jurisdiction','publisherJurisdiction'],pointer),
          eventLocationClaims:[...claims(record,['event_country','eventCountry'],pointer),...['future_event','event'].flatMap(key => record[key] && typeof record[key] === 'object' ? claims(record[key],['event_country','country','city','venue'],`${pointer}/${key}`) : [])],
          verifiedEventLocation:null,
          claimedRole:claims(record,['kind','role','sourceClass','category'],pointer),
          claimedPublisher:claims(record,['organization','publisher','publisherGroup','provider_group','providerGroup'],pointer),
          authority:{status:'unverified',claims:claims(record,['authorityStatus','authorityEvidence','countryEvidence','country_evidence','providerIdentityStatus'],pointer)},
          permission:{status:'unknown',claims:[...claims(record,['policy','rights','permissions','rightsStatus','permissions_status','permission_scope','accessAndReuseScope'],pointer),...(record.gates && typeof record.gates === 'object' ? claims(record.gates,['permission_scope'],`${pointer}/gates`) : [])],allowedUses:[]},
          issues:rowIssues,productionEligible:false,importEligible:false,publicationEligible:false
        })
      })
      collectionCounts.push({file:document.file,pointer:`/${collection}`,recordType,projectedRows:observations.size-before,rejectedRows:data[collection].length-(observations.size-before)})
    }
    if (!supported) issues.push({file:document.file,pointer:'',code:'unsupported_snapshot_shape'})
  }
  const rows = [...observations.values()].sort((a,b) => sort(a.provenance.file,b.provenance.file) || sort(a.provenance.pointer,b.provenance.pointer))
  const sourceIds = new Map()
  for (const row of rows) {
    if (sourceIds.has(row.sourceId) && sourceIds.get(row.sourceId) !== row.sourceUrl) throw Error('Source ID collision')
    sourceIds.set(row.sourceId,row.sourceUrl)
  }
  return {schemaVersion:2,scope:'offline research lead projection; all claims require review',snapshots:[...snapshots].sort(([a],[b]) => sort(a,b)).map(([file,snapshotSHA256]) => ({file,snapshotSHA256})),counts:{observations:rows.length,urlGroups:new Set(rows.map(row => row.sourceUrl)).size,primaryLeadRows:rows.filter(row => row.recordType === 'primary_lead').length,supplementalPathways:rows.filter(row => row.recordType === 'supplemental_check').length},collectionCounts:collectionCounts.sort((a,b) => sort(a.file,b.file) || sort(a.pointer,b.pointer)),observations:rows,issues:issues.sort((a,b) => sort(JSON.stringify(a),JSON.stringify(b))),productionEligible:false,importEligible:false,publicationEligible:false}
}

export function loadCompletedInputs(files, root = resolve(import.meta.dirname,'../..')) {
  if (!files.length) throw Error('Pass explicit completed input paths; no default batch')
  for (const file of files) if (!COMPLETED_INPUTS.includes(file)) throw Error(`Input not in completed whitelist: ${file}`)
  return [...new Set(files)].sort(sort).map(file => ({file,bytes:readFileSync(resolve(root,file))}))
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const root = resolve(import.meta.dirname,'../..')
  const documents = loadCompletedInputs(process.argv.slice(2),root)
  const read = file => JSON.parse(readFileSync(resolve(root,file),'utf8'))
  const report = researchIntake({documents,index:read('docs/data/atlas-research-source-index.json'),core:read('docs/data/atlas-sources-reconciled.json')})
  process.stdout.write(JSON.stringify(report,null,2)+'\n')
}
