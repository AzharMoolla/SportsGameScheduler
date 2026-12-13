type ResultState = { status: string; metadata?: Record<string, unknown> | null }

function hasScores(value: unknown): boolean {
  const result = value as Record<string, unknown> | null | undefined
  return result != null && [result.home_score, result.away_score].every(score =>
    (typeof score === 'number' || typeof score === 'string') && /^\d+(?:\.\d+)?$/.test(String(score)))
}

// A second provider's schedule-only feed must not reopen a confirmed final or
// erase complete scores. A subsequent complete final may still correct scores.
export function preserveFinalResult(prior: ResultState | undefined, status: string, metadata: Record<string, unknown>) {
  if (prior?.status !== 'finished') return { status, metadata }
  const preserveScores = hasScores(prior.metadata?.result) && (status !== 'finished' || !hasScores(metadata.result))
  return { status: 'finished', metadata: preserveScores ? { ...metadata, result: prior.metadata?.result } : metadata }
}
