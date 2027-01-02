import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'
import { COMPLETED_INPUTS, loadCompletedInputs, researchIntake } from './research-intake.mjs'

// Explicit reviewed snapshots only. This local builder never fetches or imports data.
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const documents = loadCompletedInputs(COMPLETED_INPUTS)
const index = read('docs/data/atlas-research-source-index.json')
const core = read('docs/data/atlas-sources-reconciled.json')
const output = researchIntake({ documents, index, core })
const validate = new Ajv({ strict: false }).compile(read('docs/atlas-research-intake-v2.schema.json'))
if (!validate(output)) throw Error(JSON.stringify(validate.errors))
if (JSON.stringify(output) !== JSON.stringify(researchIntake({ documents: documents.toReversed(), index, core }))) throw Error('Non-deterministic replay')
const implementationFiles = ['scripts/atlas/research-intake.mjs', 'scripts/atlas/build-research-intake.mjs', 'docs/atlas-research-intake-v2.schema.json', 'scripts/atlas/reconcile-sources.mjs']
const identityInputs = ['docs/data/atlas-research-source-index.json', 'docs/data/atlas-sources-reconciled.json']
const checkedInputs = [...COMPLETED_INPUTS, ...implementationFiles, ...identityInputs].map(file => {
  const hash = args => execFileSync('git', ['hash-object', ...args, file], { encoding: 'utf8' }).trim()
  const rawGitBlobHash = hash(['--no-filters'])
  const filteredGitBlobHash = hash(['--path=' + file])
  if (rawGitBlobHash !== filteredGitBlobHash) throw Error('Normalize owned Atlas input to LF before building: ' + file)
  return { file, rawGitBlobHash, filteredGitBlobHash }
})
const outputFile = 'docs/data/atlas-research-leads-v2.json'
writeFileSync(outputFile, JSON.stringify(output, null, 2) + '\n')
const receipt = {
  schemaVersion: 1, generatedAt: new Date().toISOString(),
  scope: 'Deterministic held research-lead projection; producer claims are not independently verified sources/events',
  output: outputFile, outputSha256: sha(outputFile),
  storage: { lineEndings: 'LF for owned Atlas JSON/modules via .gitattributes', rawAndGitFilteredBytesMatch: true, checkedInputs },
  implementationFiles: implementationFiles.map(file => ({ file, sha256: sha(file) })),
  identityInputs: identityInputs.map(file => ({ file, sha256: sha(file) })),
  snapshotCount: documents.length, counts: output.counts,
  evidenceTiers: output.observations.reduce((counts, row) => { counts[row.evidence.tier] = (counts[row.evidence.tier] ?? 0) + 1; return counts }, {}),
  rejectedRows: output.collectionCounts.reduce((n, c) => n + c.rejectedRows, 0),
  schemaValidation: true, reverseInputReplayIdentical: true, sourceAuthorityVerified: false,
  productionEligible: false, importEligible: false, publicationEligible: false
}
writeFileSync('docs/data/atlas-research-leads-v2-receipt.json', JSON.stringify(receipt, null, 2) + '\n')
console.log(JSON.stringify({ snapshots: documents.length, ...output.counts, evidenceTiers: receipt.evidenceTiers }))
