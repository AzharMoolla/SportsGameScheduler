import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const load = part => JSON.parse(readFileSync(new URL('../../docs/data/atlas-wiki-'+part+'.json', import.meta.url), 'utf8'))

export function profileQueue(plan, acceptance) {
  const byCandidate = new Map(acceptance.records.map(row => [row.candidateId, row]))
  if (byCandidate.size !== acceptance.records.length) throw new Error('Duplicate accepted candidate in research queue')

  const packs = plan.conditionalDossierBatches.map(batch => {
    const subjects = batch.candidateIds.flatMap(id => {
      const accepted = byCandidate.get(id)
      if (!accepted) return []
      if (accepted.plannedDossierBatchId !== batch.id) throw new Error('Wrong dossier pack for '+id)
      return [{ candidateId: id, label: accepted.label, dossier: accepted.dossier }]
    })
    const pending = subjects.filter(subject => !subject.dossier).length
    return { id: batch.id, category: batch.category, estimatedPoints: batch.sizePoints, pending, subjects }
  })

  const accepted = packs.reduce((count, pack) => count + pack.subjects.length, 0)
  if (accepted !== byCandidate.size) throw new Error('Accepted dossier candidate missing or repeated in the plan')

  const actionable = packs.filter(pack => pack.pending > 0)
  const allDrafted = packs.filter(pack => pack.subjects.length && !pack.pending)
  return {
    scopeVersion: plan.scopeVersion,
    sourceRevision: plan.source.revision,
    counts: {
      conditionalPacks: packs.length,
      packsWithoutAdmittedSubjects: packs.length - actionable.length - allDrafted.length,
      packsWithDraftWork: actionable.length,
      packsWithAllCurrentAdmissionsDrafted: allDrafted.length,
      acceptedSubjects: accepted,
      subjectsWithoutDrafts: actionable.reduce((count, pack) => count + pack.pending, 0),
      fullyVerifiedDossiers: acceptance.counts.fullyVerifiedDossiers,
    },
    actionable,
    packs,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const queue = profileQueue(load('research-plan'), load('accepted-research-identities'))
  const filter = process.argv[2]
  const result = filter === '--all' ? queue
    : filter ? queue.packs.find(pack => pack.id === filter.toUpperCase())
      : { counts: queue.counts, packs: queue.actionable }
  if (!result) throw new Error('Unknown dossier pack: '+filter)
  console.log(JSON.stringify(result, null, 2))
}
