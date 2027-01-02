import { readFileSync } from 'node:fs'

function isDate(value) {
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function monthBounds(month) {
  const date = month + '-01'
  if (!isDate(date)) throw new Error('Invalid Atlas edition month: ' + month)
  const end = new Date(date + 'T00:00:00Z')
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  return { date, through: end.toISOString().slice(0, 10), month }
}

function scopedEditionKey(...candidates) {
  // Older receipts used generic field names for both edition keys and provider-local IDs.
  return candidates.find(candidate => typeof candidate === 'string' &&
    /^(?:[a-z0-9][a-z0-9_-]*:){2,}[a-z0-9][a-z0-9_-]*$/.test(candidate))
}

export function readEditionIndex(readDocument = name =>
  readFileSync(new URL('../../docs/' + name, import.meta.url), 'utf8')) {
  const benchmark = readDocument('atlas-wiki-benchmark.md')
  const heading = '## Upcoming events and country coverage'
  const section = benchmark.split(heading)[1]?.split(/^## /m)[0]
  if (!section) throw new Error('Missing upcoming events section in the Atlas research benchmark')
  const rows = [...section.matchAll(/^\| \[([^\]]+)\]\(([a-z0-9._#-]+)\) \| (?:(\d{4}-\d{2}-\d{2})(?: to (\d{4}-\d{2}-\d{2}))?|(\d{4}-\d{2})) \| ([^|]+) \| [^|]+ \|\r?$/gm)]
    .map(([, title, href, date, through, month, evidence]) =>
      ({ title, href, ...(month ? monthBounds(month) : { date, through: through ?? date }), evidence }))
  const linkedRows = section.split(/\r?\n/).filter(line => line.startsWith('| [')).length
  if (!rows.length || rows.length !== linkedRows) {
    throw new Error('Every upcoming Atlas edition needs a link and a covered date')
  }

  const links = new Set()
  const titles = new Set()
  const editionFiles = new Map()
  for (const [index, row] of rows.entries()) {
    const { title, href, date, through } = row
    const normalizedTitle = title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    if (!isDate(date) || !isDate(through) || through < date || date < rows[index - 1]?.date) {
      throw new Error(`Invalid or out-of-order Atlas edition date range: ${date} to ${through}`)
    }
    if (titles.has(normalizedTitle) || links.has(href)) throw new Error('Duplicate upcoming Atlas edition title or link: ' + title)
    titles.add(normalizedTitle)
    links.add(href)
    row.file = href.split('#')[0]
    const contents = readDocument(row.file)
    if (!row.file.endsWith('.json')) continue
    row.receipt = JSON.parse(contents)
    if (row.month && row.receipt.competitionMonth !== row.month) {
      throw new Error('Atlas edition month does not match receipt: ' + row.file)
    }
    if (Object.hasOwn(row.receipt, 'coveredWindows')) {
      const windows = row.receipt.coveredWindows
      if (row.month || !Array.isArray(windows) || windows[0]?.date !== date || windows.at(-1)?.through !== through ||
          !windows.every((window, index) => isDate(window?.date) && isDate(window.through) &&
            window.date <= window.through && (!index || window.date > windows[index - 1].through))) {
        throw new Error('Invalid Atlas coverage windows in ' + row.file)
      }
      row.coveredWindows = windows
    }
    const edition = row.receipt.edition
    const key = edition?.key ?? row.receipt.editionId ?? row.receipt.editionKey ?? edition?.editionKey ??
      scopedEditionKey(edition?.id)
    if (typeof key === 'string' && key) row.editionKey = key
    const children = Array.isArray(row.receipt.editions) ? row.receipt.editions : []
    row.editionKeys = [row.editionKey, ...children.map(child =>
      child?.editionKey ?? scopedEditionKey(child?.key, child?.id))]
      .filter(editionKey => typeof editionKey === 'string' && editionKey)
    for (const editionKey of row.editionKeys) {
      const matchingFile = editionFiles.get(editionKey)
      if (matchingFile) throw new Error(`Atlas edition ${editionKey} is recorded twice in ${matchingFile} and ${row.file}`)
      editionFiles.set(editionKey, row.file)
    }
  }
  return rows
}
