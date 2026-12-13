import { expect, it } from 'vitest'
import en from '../../src/locales/en.json'
import fr from '../../src/locales/fr.json'
import es from '../../src/locales/es.json'
import pt from '../../src/locales/pt.json'
import { auditTranslations } from '../../scripts/check-translations.mjs'
import { t } from '../../src/lib/i18n'

it('keeps translated placeholders valid and reports English fallback honestly', () => {
  const report = auditTranslations({ en, fr, es, pt })
  expect(report.flatMap(row => row.errors)).toEqual([])
  expect(report.find(row => row.locale === 'fr')!.missing.length).toBeGreaterThan(0)
  for (const locale of ['fr', 'es', 'pt']) expect(t('push.device.install-required', undefined, locale)).not.toBe(t('push.device.install-required', undefined, 'en'))
  expect(t('schedule.summary', { events: 3, teams: 2, timezone: 'Toronto' }, 'fr')).not.toContain('{events}')
  expect(auditTranslations({ en: { count: '{count} games' }, fr: { count: 'Matchs' } })[1].errors).toEqual(['Placeholder mismatch: count'])
})
