import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Explicit reviewed byte snapshots only; never discover files or fetch URLs.
export const INPUTS = Object.freeze({
  'docs/atlas-fistball-78.json':'23209a941f15d19e29ca3fca7242454de459bca35980193dd46a7910cb4db78e',
  'docs/atlas-fistball-validation-78.json':'cca52c1498b39118bd2e900e85c64641ac7d04d3764e535d2c8e2484bb057f3d',
  'docs/atlas-underwater-hockey-82.json':'37a5fcd08b0317a08a8733a8ccaf942b06eb135e17a0aa24bac749eb5157a026',
  'docs/atlas-underwater-hockey-validation-82.json':'1d383e1e77f098b57e25d9f2575e5e741e72cc357f74cbca530e4e4759bf3ce5'
})
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const gates = () => Object.fromEntries(['productionEligible','importEligible','publicationEligible','promotionEligible','socialEligible','editorialApproved','rightsApproved','mediaApproved','viewingApproved','canonicalApproved','automaticAliasMerge'].map(key => [key,false]))

export function validateDateWindow(start, end) {
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value
  if (!valid(start) || !valid(end) || end < start) throw Error('Invalid date-only parent window')
}

/** Pure held projection. Byte pins bind the field whitelist to independently
 * reviewed evidence, rather than trusting arbitrary producer status flags.
 * This is intentionally separate from typed42 and the production event schema.
 */
export function reviewedEventCapsules(documents) {
  const snapshots = new Map()
  for (const {file,bytes} of documents) {
    if (!Object.hasOwn(INPUTS,file)) throw Error(`Unreviewed input: ${file}`)
    if (!(typeof bytes === 'string' || Buffer.isBuffer(bytes))) throw Error(`Missing snapshot bytes: ${file}`)
    const hash = sha(bytes), prior = snapshots.get(file)
    if (prior && prior.hash !== hash) throw Error(`Conflicting snapshot/observation keys: ${file}`)
    if (hash !== INPUTS[file]) throw Error(`Snapshot integrity failure: ${file}`)
    snapshots.set(file,{hash,data:JSON.parse(bytes.toString())})
  }
  for (const file of Object.keys(INPUTS)) if (!snapshots.has(file)) throw Error(`Missing reviewed input: ${file}`)
  const files = Object.keys(INPUTS)
  const [fp,fq,up,uq] = files
  const data = file => snapshots.get(file).data
  const ref = (file,pointer) => {
    let value = data(file)
    for (const token of pointer.slice(1).split('/')) {
      const key = token.replace(/~1/g,'/').replace(/~0/g,'~')
      if (!value || !Object.hasOwn(value,key)) throw Error(`Unresolved provenance pointer: ${file}#${pointer}`)
      value = value[key]
    }
    return {file,pointer,snapshotSHA256:snapshots.get(file).hash}
  }
  // QA must identify the exact producer bytes, not merely a matching filename.
  for (const [producer,qa,key] of [[fp,fq,'producerSnapshots'],[up,uq,'producerInputs']]) {
    const claim = data(qa)[key].find(row => (row.path ?? row.file) === producer)
    if (claim?.sha256 !== snapshots.get(producer).hash) throw Error('QA producer binding failure')
  }
  const observations = new Map()
  function add(fields) {
    validateDateWindow(fields.startDate,fields.endDate)
    const row = {...fields,kind:'parent_observation',identityStatus:'held_unassessed',
      sourceEventUid:null,timezone:null,localStartTime:null,startAtUtc:null,endAtUtc:null,
      participants:null,canonicalSportId:null,canonicalEventId:null,canonicalProviderId:null,
      canonicalNovelty:null,permission:{status:'unknown',allowedUses:[]},...gates()}
    const prior = observations.get(row.observationKey)
    if (prior && JSON.stringify(prior) !== JSON.stringify(row)) throw Error(`Conflicting observation key: ${row.observationKey}`)
    observations.set(row.observationKey,row)
  }
  data(fp).calendar.rows.forEach((row,i) => {
    const qaIndex = data(fq).calendarChecks.findIndex(check => check.observationId === row.observationId)
    const check = data(fq).calendarChecks[qaIndex]
    if (!check || check.result !== 'pass' || check.startDate !== row.startDate || check.endDate !== row.endDate || check.locality !== row.locality) throw Error('Fistball QA field mismatch')
    const sourceIndex = data(fp).sources.findIndex(source => source.stagingSourceId === row.sourceId)
    const source = data(fp).sources[sourceIndex]
    add({observationKey:row.observationId,title:row.title,startDate:row.startDate,endDate:row.endDate,
      datePrecision:row.precision,endDateInclusive:null,locality:row.locality,country:row.country,venueText:null,
      classLabels:[row.publishedClass],variant:row.variant,sourceId:row.sourceId,sourceUrl:source.url,
      originalSourceIds:source.originalSourceIds,indexReferences:source.indexReferences,
      researchCandidate:data(fp).identity.researchCandidate,
      qaLabels:{countryCode:check.countryCode,class:check.class,variant:check.variant},
      provenance:{producer:ref(fp,`/calendar/rows/${i}`),qa:ref(fq,`/calendarChecks/${qaIndex}`),
        source:ref(fp,`/sources/${sourceIndex}`),identity:ref(fp,'/identity'),
        producerLocator:row.sourceLocator,qaLocator:check.locator}})
  })
  data(up).parentWindows.forEach((row,i) => {
    if (row.observationKey !== 'research82-cmas-elite-2027' || row.sourceRef !== 'elite') throw Error('Unreviewed CMAS parent')
    const sourceIndex = data(up).sources.findIndex(source => source.ref === row.sourceRef)
    const source = data(up).sources[sourceIndex]
    const qaIndex = data(uq).primaryChecks.findIndex(check => check.url === source.url)
    const check = data(uq).primaryChecks[qaIndex], fields = check?.acceptedFields
    if (check?.status !== 'independently_readable' || fields?.startDate !== row.startDate || fields.endDate !== row.endDate || fields.venueText !== row.venueText || fields.precision !== row.datePrecision || fields.classLabel !== row.classLabels[0]) throw Error('CMAS QA field mismatch')
    add({observationKey:row.observationKey,title:row.eventName,startDate:row.startDate,endDate:row.endDate,
      datePrecision:row.datePrecision,endDateInclusive:null,
      locality:row.cityText,country:row.countryText,venueText:row.venueText,classLabels:row.classLabels,
      variant:null,sourceId:source.sourceId,sourceUrl:source.url,originalSourceIds:source.originalSourceIds,
      indexReferences:source.currentIndexReferences,researchCandidate:data(up).preflight.masterSport.candidateId,
      organizationProvenanceOnly:{originalSourceIds:source.discoveryProvenanceOriginalSourceIds,caution:source.discoveryProvenanceCaution},
      provenance:{producer:ref(up,`/parentWindows/${i}`),qa:ref(uq,`/primaryChecks/${qaIndex}`),
        source:ref(up,`/sources/${sourceIndex}`),identity:ref(up,'/preflight/masterSport'),
        producerLocator:source.evidenceLocator,qaLocator:check.locator}})
  })
  if (observations.size !== 5) throw Error('Expected exactly five reviewed parent observations')
  return {schemaVersion:1,batch:'atlas-reviewed-event-capsules-84',status:'held_pending_root_QA',earnedPoints:0,
    observationCount:observations.size,newEvents:0,noveltyAssessment:'unassessed',
    ...gates(),inputSnapshots:files.map(file => ({file,snapshotSHA256:snapshots.get(file).hash})),
    limits:['Parent date windows only; no individual matches or continuous play inferred.',
      'URL identities are source references, never canonical event or sport identities.',
      'Producer-only CMAS rules, failed Masters dates, image dates, media/viewing and rights claims excluded.',
      'Historical producer input/index hashes remain as-of evidence, not current registry verification.'],
    observations:[...observations.values()].sort((a,b) => a.observationKey < b.observationKey ? -1 : a.observationKey > b.observationKey ? 1 : 0)}
}

// Explicit local CLI: stdout by default; --write updates only the batch84 artifact.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) throw Error('Usage: node scripts/atlas/reviewed-event-capsules.mjs [--write]')
  const output = JSON.stringify(reviewedEventCapsules(Object.keys(INPUTS).map(file => ({file,bytes:readFileSync(file)}))),null,2)+'\n'
  if (args[0] === '--write') writeFileSync('docs/data/atlas-reviewed-event-capsules-84.json',output)
  else process.stdout.write(output)
}
