import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const marketHeader = /^(?:initial |exact )?(?:markets?|market codes?|panel codes|country|territor(?:y|ies)|code)(?: or scope)?$/i
const countryGroup = /^[A-Z]{2}(?:[ ,/]+[A-Z]{2})*$/
const remainder = /^(?:(?:all )?other (\d+) (?:initial )?markets(?: listed above)?|remaining markets \((\d+)\))$/i
const wholePanel = /^(?:all )?(?:initial )?(\d+) (?:initial )?markets$/i

function tableCells(line) {
  return line.trim().slice(1, -1).split(/(?<!\\)\|/).map(cell => cell.trim())
}

function reviewTable(labels, marketCodes) {
  const entered = new Set(), duplicates = new Set(), outsidePanel = new Set()
  const complementSizes = [], unknownLabels = [], supplementalCodes = []
  let exhaustive = false
  for (const raw of labels) {
    const label = raw.replace(/^(?:\*\*|\x60)|(?:\*\*|\x60)$/g, '')
    const supplemental = label.match(/^([A-Z]{2})(?:, supplemental| \(supplemental\))$/i)
    if (supplemental && !marketCodes.includes(supplemental[1])) {
      supplementalCodes.push(supplemental[1])
      continue
    }
    const complement = label.match(remainder) ?? label.match(/^(\d+) additional markets$/i)
    const all = label.match(wholePanel)
    if (complement) complementSizes.push(Number(complement[1] ?? complement[2]))
    else if (all && Number(all[1]) === marketCodes.length) {
      if (exhaustive) unknownLabels.push(label)
      exhaustive = true
    } else if (!countryGroup.test(label)) {
      unknownLabels.push(label)
    } else {
      for (const code of label.split(/[ ,/]+/)) {
        if (!marketCodes.includes(code)) outsidePanel.add(code)
        else if (entered.has(code)) duplicates.add(code)
        else entered.add(code)
      }
    }
  }

  const unnamed = marketCodes.filter(code => !entered.has(code))
  const coversComplement = complementSizes.length === 1 && complementSizes[0] === unnamed.length
  const overlap = exhaustive && (entered.size > 0 || complementSizes.length > 0)
  return {
    checked: !duplicates.size && !outsidePanel.size && !unknownLabels.length && !overlap
      && (complementSizes.length ? coversComplement : exhaustive || !unnamed.length),
    explicitlyNamed: entered.size,
    uncovered: exhaustive || coversComplement ? [] : unnamed,
    duplicates: [...duplicates].sort(),
    outsidePanel: [...outsidePanel].sort(),
    complementSizes,
    supplementalCodes,
    unknownLabels,
    overlap,
  }
}

export function dossierMarketAudit(markdown, marketCodes) {
  if (!Array.isArray(marketCodes) || !marketCodes.length
      || new Set(marketCodes).size !== marketCodes.length || marketCodes.some(code => !/^[A-Z]{2}$/.test(code))) {
    throw new Error('Expected distinct territory codes')
  }
  const tables = []
  let heading = null, fields = null, tableLabels = [], bulletLabels = []
  function finishSection() {
    for (const labels of [tableLabels, bulletLabels]) {
      if (labels.length) tables.push({ heading, ...reviewTable(labels, marketCodes) })
    }
    fields = null
    tableLabels = []
    bulletLabels = []
  }
  for (const line of markdown.split(/\r?\n/)) {
    if (/^#{1,6} /.test(line)) {
      finishSection()
      heading = line.replace(/^#+ /, '')
      continue
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const cells = tableCells(line)
      if (!fields && marketHeader.test(cells[0])) {
        fields = cells.flatMap((label, index) => marketHeader.test(label) ? [index] : [])
      } else if (fields && !cells.every(cell => /^:?-{3,}:?$/.test(cell))) {
        for (const index of fields) if (cells[index]) tableLabels.push(cells[index])
      }
      continue
    }
    fields = null
    if (!heading || !/\b(viewing|markets?|rights)\b/i.test(heading)) continue
    const remainingCodes = line.match(/^Other market codes are \x60([A-Z ,/]+)\x60/i)
    if (remainingCodes && tableLabels.length) {
      const index = tableLabels.findIndex(label => remainder.test(label) || /^\d+ additional markets$/i.test(label))
      const distinctCount = new Set(remainingCodes[1].trim().split(/[ ,/]+/)).size
      if (index >= 0 && Number(tableLabels[index].match(/\d+/)?.[0]) !== distinctCount) {
        bulletLabels.push(remainingCodes[1])
      } else if (index >= 0) {
        tableLabels[index] = remainingCodes[1]
      } else {
        tableLabels.push(remainingCodes[1])
      }
      continue
    }
    const group = line.match(/^[-*] \*\*([A-Z ,/]+)\*\*\s*(?:—|·|:)/)
    const unknown = line.match(/^[-*] \*\*\d+ (?:other )?markets? with unknown[^*]+\*\*\s*—\s*([A-Z ,/]+)\.?$/)
    const standalone = line.match(/^\x60([A-Z ,/]+)\x60$/)
    const codes = group?.[1] ?? unknown?.[1] ?? standalone?.[1]
    if (codes && countryGroup.test(codes)) bulletLabels.push(codes)
  }
  finishSection()
  if (!tables.length) {
    const fullList = [...markdown.matchAll(/(?<![A-Z])(?:[A-Z]{2} ){9,}[A-Z]{2}(?![A-Z])/g)]
      .find(match => match[0].split(' ').length === marketCodes.length)
    if (fullList) tables.push({ heading: null, ...reviewTable([fullList[0]], marketCodes) })
  }
  return {
    coverage: tables.length === 0 ? 'no_recognized_matrix'
      : tables.every(table => table.checked) ? 'panel_accounted_for' : 'needs_review',
    tables,
  }
}

export function sharedMarketAudit(reference, read, marketCodes) {
  if (reference.scope !== 'edition') throw new Error('Shared rights matrix must identify its verified scope')
  if (reference.dossier && /^atlas-dossier-[a-z0-9-]+\.md$/.test(reference.dossier)) {
    const { tables } = dossierMarketAudit(read(reference.dossier), marketCodes)
    const selected = tables.filter(table => table.heading === reference.heading)
    return selected.length === 1 && selected[0].checked
  }
  if (reference.bundle && /^atlas-[a-z0-9-]+-bundle\.json$/.test(reference.bundle)) {
    const { marketMatrix } = JSON.parse(read(reference.bundle))
    if (!Array.isArray(marketMatrix)) return false
    return reviewTable(marketMatrix.map(row => row.market ?? ''), marketCodes).checked
  }
  return false
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const docs = new URL('../../docs/', import.meta.url)
  const load = file => readFileSync(new URL(file, docs), 'utf8')
  const { viewingMarkets } = JSON.parse(load('data/atlas-wiki-research-plan.json'))
  const { records } = JSON.parse(load('data/atlas-wiki-accepted-research-identities.json'))
  const markets = viewingMarkets.initialCountryCodes
  const reviewed = records.filter(row => row.dossier).map(({ candidateId, dossier, sharedViewingMatrix }) => {
    const markdown = load(dossier)
    const audit = dossierMarketAudit(markdown, markets)
    if (audit.coverage === 'no_recognized_matrix' && sharedViewingMatrix) {
      const linkedFile = sharedViewingMatrix.bundle ?? sharedViewingMatrix.dossier
      audit.coverage = markdown.includes('(' + linkedFile) && sharedMarketAudit(sharedViewingMatrix, load, markets)
        ? 'shared_edition_panel' : 'needs_review'
    }
    return { candidateId, dossier, ...audit }
  })
  const counts = { panel_accounted_for: 0, shared_edition_panel: 0, needs_review: 0, no_recognized_matrix: 0 }
  for (const row of reviewed) counts[row.coverage]++
  console.log(JSON.stringify({
    markets: viewingMarkets.initialCountryCodes.length,
    dossiersAudited: reviewed.length,
    counts,
    review: reviewed.filter(row => ['needs_review', 'no_recognized_matrix'].includes(row.coverage)),
  }, null, 2))
}
