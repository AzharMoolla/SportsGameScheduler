import { finalResultText } from '../lib/eventLifecycle'

export function FinalResult({ status, metadata, className = 'px-3 py-2 text-sm font-semibold' }: { status: string; metadata?: Record<string, unknown> | null; className?: string }) {
  const result = finalResultText(status, metadata)
  return result ? <p className={className} aria-label="Final result">{result}</p> : null
}
