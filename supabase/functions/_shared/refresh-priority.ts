// A CPU-bounded season pass must check approaching fixtures before archive enrichment.
// Oldest real observation wins within the near-term window; no timestamps are invented.
export function prioritizeObservations<T>(rows: T[], start: (row: T) => string | null, checked: (row: T) => string | null, now = Date.now()): T[] {
  return rows.map((row, index) => {
    const time = Date.parse(start(row) ?? '')
    return { row, index, near: time >= now - 6 * 3600_000 && time <= now + 30 * 86400_000,
      checked: Date.parse(checked(row) ?? '') || 0 }
  }).sort((a, b) => Number(b.near) - Number(a.near) || (a.near ? a.checked - b.checked : 0) || a.index - b.index).map(entry => entry.row)
}
