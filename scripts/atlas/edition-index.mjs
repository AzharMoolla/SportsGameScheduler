import { readFileSync } from 'node:fs'

export function readEditionIndex(readDocument = name =>
  readFileSync(new URL('../../docs/' + name, import.meta.url), 'utf8')) {
  const benchmark = readDocument('atlas-wiki-benchmark.md')
  const heading = '## Upcoming events and country coverage'
  const section = benchmark.split(heading)[1]?.split(/^## /m)[0]
  if (!section) throw new Error('Missing upcoming events section in the Atlas research benchmark')
  const rows = [...section.matchAll(/^\| \[([^\]]+)\]\(([a-z0-9._#-]+)\) \| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \| [^|]+ \|\r?$/gm)]
    .map(([, title, href, date, evidence]) => ({ title, href, date, evidence }))
  const linkedRows = section.split(/\r?\n/).filter(line => line.startsWith('| [')).length
  if (!rows.length || rows.length !== linkedRows) {
    throw new Error('Every upcoming Atlas edition needs a link and a covered date')
  }

  const links = new Set()
  const titles = new Set()
  const editionFiles = new Map()
  for (const [index, row] of rows.entries()) {
    const { title, href, date } = row
    const normalizedTitle = title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    const parsedDate = new Date(`${date}T00:00:00Z`)
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date || date < rows[index - 1]?.date) {
      throw new Error('Invalid or out-of-order Atlas edition date: ' + date)
    }
    if (titles.has(normalizedTitle) || links.has(href)) throw new Error('Duplicate upcoming Atlas edition title or link: ' + title)
    titles.add(normalizedTitle)
    links.add(href)
    row.file = href.split('#')[0]
    const contents = readDocument(row.file)
    if (!row.file.endsWith('.json')) continue
    row.receipt = JSON.parse(contents)
    const key = row.receipt.edition?.key ?? row.receipt.editionId ?? row.receipt.editionKey
    if (typeof key !== 'string' || !key) continue
    const matchingFile = editionFiles.get(key)
    if (matchingFile) throw new Error(`Atlas edition ${key} is recorded twice in ${matchingFile} and ${row.file}`)
    editionFiles.set(key, row.file)
    row.editionKey = key
  }
  return rows
}
