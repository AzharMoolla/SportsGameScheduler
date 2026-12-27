import { DAILY_AUDIT_CONFIG } from './roundups.mjs'

const torontoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' })

export function shouldCaptureRoundupAudit(capturedAt, { requested, through }) {
  if (requested) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(through ?? '')) return false
  const end = new Date(through)
  return Number.isFinite(end.getTime()) && end.toISOString().slice(0, 10) === through
    && torontoDay.format(capturedAt) <= through
}

export function createRoundupAudit({ capturedAt, revision, candidates, selected, delivery }) {
  const selectedIds = selected.map(event => event.id)
  return {
    schemaVersion: 1,
    selectorConfig: DAILY_AUDIT_CONFIG,
    capturedAt: capturedAt.toISOString(),
    codeRevision: /^[a-f0-9]{40}$/i.test(revision ?? '') ? revision : null,
    candidates: candidates.map(event => ({
      id: event.id,
      title: event.title,
      startsAt: event.startsAt,
      startsAtTbd: event.startsAtTbd,
      startsAtPrecision: event.startsAtPrecision,
      leagueId: event.leagueId,
      leagueName: event.leagueName,
      sportKey: event.sportKey,
      globalImportance: event.globalImportance,
      boutsCount: event.boutsCount,
      participants: (event.participants ?? []).map(participant => ({ name: participant.name })),
    })),
    selectedIds,
    publishedIds: !delivery.dryRun && !delivery.reconciled && delivery.deliveryStatus === 'sent' ? selectedIds : null,
  }
}
