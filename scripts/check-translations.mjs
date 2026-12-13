import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export function auditTranslations(catalogs) {
  const en = catalogs.en
  const placeholders = value => [...new Set(String(value).match(/\{[A-Za-z][A-Za-z0-9]*\}/g) ?? [])].sort().join(',')
  return Object.entries(catalogs).map(([locale, messages]) => ({
    locale, translatedKeys: Object.keys(messages).length, totalKeys: Object.keys(en).length,
    missing: Object.keys(en).filter(key => !Object.hasOwn(messages, key)),
    errors: Object.entries(messages).flatMap(([key, value]) => {
      if (!Object.hasOwn(en, key)) return [`Unknown key: ${key}`]
      if (typeof value !== 'string' || !value.trim()) return [`Empty or invalid value: ${key}`]
      if (placeholders(value) !== placeholders(en[key])) return [`Placeholder mismatch: ${key}`]
      return []
    }),
  }))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const catalogs = Object.fromEntries(['en', 'fr', 'es', 'pt'].map(locale => [locale, JSON.parse(fs.readFileSync(path.join(root, 'src', 'locales', `${locale}.json`), 'utf8'))]))
  const report = auditTranslations(catalogs)
  const out = path.join(root, '.cache', 'operations')
  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(path.join(out, 'translations.json'), JSON.stringify(report, null, 2))
  for (const row of report) console.log(`${row.locale}: ${row.translatedKeys}/${row.totalKeys} explicit keys; ${row.missing.length} English fallbacks; ${row.errors.length} errors`)
  // Missing translations are disclosed work; invalid keys/placeholders must block CI.
  if (report.some(row => row.errors.length)) process.exitCode = 1
}
