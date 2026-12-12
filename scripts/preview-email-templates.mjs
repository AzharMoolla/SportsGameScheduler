import fs from 'node:fs/promises'
import { renderSilboAlertEmail } from '../supabase/functions/_shared/email-template.ts'
import { ALERT_KINDS, alertCopyFor } from '../supabase/functions/_shared/alert-copy.ts'

await fs.mkdir('docs/previews/emails', { recursive: true })
const event = {
  title: 'Preview: Toronto vs Boston',
  starts_at: '2026-10-12T23:00:00Z',
  timezone: 'America/Toronto',
  league_name: 'Baseball · design sample',
  venue_name: 'Rogers Centre · Toronto',
}

for (const kind of ALERT_KINDS) {
  const result = renderSilboAlertEmail({
    appUrl: 'https://silbosports.com',
    event,
    copy: alertCopyFor(kind, event, 'https://silbosports.com/settings/alerts'),
    kind,
    eventUrl: 'https://silbosports.com/my-schedule',
    manageUrl: 'https://silbosports.com/settings/alerts',
    displayTimezone: 'Europe/London',
    region: 'GB',
    watch:
      kind === 'cancellation'
        ? []
        : [
            { name: 'Official broadcaster — design sample', url: 'https://silbosports.com/my-schedule' },
            { name: 'Streaming feed — design sample', url: 'https://silbosports.com/explore' },
          ],
    calendarUrl: kind === 'cancellation' ? null : 'https://calendar.google.com/calendar/render?action=TEMPLATE',
    nowMs: Date.parse('2026-10-12T20:00:00Z'),
  })
  await fs.writeFile(`docs/previews/emails/${kind}.html`, result.html)
  await fs.writeFile(`docs/previews/emails/${kind}.txt`, result.text)
}

const auth = ['magic-link', 'confirm-signup', 'email-change', 'invite', 'reauthentication']
const variants = [
  ...ALERT_KINDS.map(name => ({ group: 'Alert', name, url: `/docs/previews/emails/${name}.html` })),
  ...auth.map(name => ({ group: 'Account', name, url: `/supabase/templates/${name}.html` })),
]

await fs.writeFile(
  'docs/previews/emails/index.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Silbo email design previews</title><style>body{margin:0;background:#f3eddd;font:15px/1.5 'Segoe UI',Arial,sans-serif;color:#17352d}header{padding:22px 24px;background:#171b18;color:#f4ead8;border-bottom:2px solid #54ff9f}h1{margin:0;color:#54ff9f;font-size:22px;letter-spacing:-.3px}p{margin:6px 0 0;color:#c3cfc7;font-size:14px}nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}a{display:inline-block;padding:6px 11px;border:1px solid #2f4037;border-radius:6px;background:#212824;color:#e9f5ee;text-decoration:none;font:600 12px/1.3 'IBM Plex Mono',Consolas,monospace;text-transform:uppercase;letter-spacing:.6px}a:hover,a:focus-visible{border-color:#54ff9f;color:#54ff9f}iframe{display:block;border:0;width:100%;height:1120px;background:#f3eddd}small{display:block;margin-top:10px;color:#93a69b;font-size:12px}</style></head><body><header><h1>Silbo Channel S — Email Studio</h1><p>Match notifications (8 alert kinds) &amp; account sign-in templates · light programme &amp; dark broadcast</p><small>Design previews only. Sample fixtures and viewing options are not event or broadcast claims. No emails are sent here.</small><nav>${variants.map(v => `<a href="${v.url}" target="message-preview">${v.group}: ${v.name.replaceAll('_', ' ').replaceAll('-', ' ')}</a>`).join('')}</nav></header><iframe title="Email design preview" name="message-preview" src="/docs/previews/emails/reminder.html"></iframe></body></html>`,
)
console.log(`Email studio and ${ALERT_KINDS.length} alert samples generated; nothing sent.`)
