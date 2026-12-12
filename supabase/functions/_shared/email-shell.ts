/** Shared, image-independent Channel S broadcast/programme layout for auth and event emails. */
export function escapeEmailHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function safeEmailUrl(value: string | null | undefined, fallback = 'https://silbosports.com') {
  try {
    const url = new URL(value || '')
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : fallback
  } catch {
    return fallback
  }
}

export function emailButton(label: string, url: string, secondary = false, broadcast = false) {
  if (broadcast) return `<a class="${secondary ? 'secondary-button' : 'primary-button'}" href="${escapeEmailHtml(url)}" style="display:block;text-align:center;background:${secondary ? '#17241c' : '#38e57d'};color:${secondary ? '#77ffad' : '#0b120e'};border:2px solid #38e57d;border-radius:8px;text-decoration:none;padding:14px 18px;font:700 15px/1.25 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;">${escapeEmailHtml(label)}</a>`
  return `<a class="${secondary ? 'secondary-button' : 'primary-button'}" href="${escapeEmailHtml(url)}" style="display:block;text-align:center;background:${secondary ? '#fffaf0' : '#0b6f44'};color:${secondary ? '#0b6f44' : '#ffffff'};border:2px solid #0b6f44;border-radius:8px;text-decoration:none;padding:14px 18px;font:700 15px/1.25 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;">${escapeEmailHtml(label)}</a>`
}

const SIGNAL_BARS = ['#54ff9f', '#45c7d4', '#f0b93f', '#ef6baf', '#ff6a55'] as const
const SAFE_HEX = /^#[0-9a-fA-F]{6}$/

/** body/footer are trusted renderer HTML, never raw event or user content. */
export function renderEmailShell(options: {
  title: string
  preheader: string
  eyebrow: string
  body: string
  footer: string
  appUrl?: string
  accentColor?: string
  channelCode?: string
  appearance?: 'program' | 'broadcast'
}) {
  const appUrl = safeEmailUrl(options.appUrl).replace(/\/$/, '')
  const accent = options.accentColor && SAFE_HEX.test(options.accentColor) ? options.accentColor : '#54ff9f'
  const channelCode = options.channelCode ?? 'CH·S'
  const broadcast = options.appearance === 'broadcast'
  const canvas = broadcast ? '#0d1411' : '#f3eddd'
  const panel = broadcast ? '#171b18' : '#fffaf0'
  const border = broadcast ? '#28533a' : '#b9cdbd'
  const footer = broadcast ? '#121916' : '#edf1e6'
  const muted = broadcast ? '#b9c8bf' : '#53675f'
  const link = broadcast ? '#77ffad' : '#0b6f44'
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeEmailHtml(options.title)}</title>
<style>
body{margin:0;padding:0;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
table{border-collapse:separate}
a{color:#0b6f44}
p{overflow-wrap:break-word}
.email-bg{background-color:${canvas}}
.broadcast-header{background-color:#171b18}
.section-pad{padding:28px}
.panel{width:100%;max-width:600px}
.tabular{font-variant-numeric:tabular-nums}
@media only screen and (max-width:480px){
  .email-bg{padding:12px 6px!important}
  .broadcast-header{padding:20px 18px!important}
  .section-pad,.footer{padding:22px 18px!important}
  .title{font-size:26px!important;line-height:1.16!important}
  .primary-button,.secondary-button{box-sizing:border-box!important;width:100%!important}
  .cta-cell{box-sizing:border-box!important;display:block!important;width:100%!important;padding:0 0 10px 0!important}
  .cta-cell-last{padding-bottom:0!important}
  .time-cell,.details-cell{box-sizing:border-box!important;display:block!important;width:auto!important}
  .time-cell{border-right:0!important;border-bottom:2px dashed rgba(255,248,235,0.3)!important;padding:18px!important}
  .details-cell{padding:18px!important}
  .brand-lockup{width:170px!important;height:auto!important}
}
@media(prefers-color-scheme:dark){
  .email-bg{background-color:#0d1411!important}
  .panel,.section-pad{background-color:#161e1a!important;border-color:#2b3d34!important}
  .email-copy,.title{color:#f7efe0!important}
  .email-muted{color:#b9c8bf!important}
  .ticket-label{color:#8fa69a!important}
  .event-ticket{background-color:#1e2923!important;border-color:#32473c!important}
  .details-cell{background-color:#1e2923!important}
  .countdown-pill{background-color:#1e2923!important;border-color:#32473c!important;color:#d6e4dc!important}
  .watch-card{background-color:#1b2520!important;border-color:#31463b!important;border-left-color:#38e57d!important}
  .watch-cta{background-color:#132c20!important;color:#77ffad!important;border-color:#2b5c43!important}
  .region-pill{background-color:#1e2923!important;border-color:#32473c!important;color:#b9c8bf!important}
  .flap-ok{background-color:#122b1f!important;border-color:#54ff9f!important;color:#77ffad!important}
  .flap-amber{background-color:#2c2210!important;border-color:#f0b93f!important;color:#ffd34d!important}
  .flap-alert{background-color:#311816!important;border-color:#ff6a55!important;color:#ff9687!important}
  .flap-cyan{background-color:#12282d!important;border-color:#45c7d4!important;color:#7ee6f0!important}
  .footer{background-color:#121916!important;border-top-color:#283830!important;color:#a9bab0!important}
  .primary-button{background-color:#38e57d!important;border-color:#38e57d!important;color:#0b120e!important}
  .secondary-button{background-color:#1e2923!important;color:#77ffad!important;border-color:#54ff9f!important}
  .email-link{color:#77ffad!important}
}
</style></head><body style="margin:0;background:${canvas};font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;color:${broadcast ? '#f4ead8' : '#17352d'}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;opacity:0;color:transparent">${escapeEmailHtml(options.preheader)}</div>
<table class="email-bg" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${canvas};padding:32px 12px"><tr><td align="center">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table class="panel" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${panel};border:2px solid ${border};border-radius:18px;overflow:hidden">
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed"><tr>${SIGNAL_BARS.map(color => `<td height="5" style="background:${color};font-size:1px;line-height:5px">&nbsp;</td>`).join('')}</tr></table></td></tr>
<tr><td class="broadcast-header" style="padding:22px 28px;background-color:#171b18;border-bottom:2px solid ${accent}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="middle"><a href="${escapeEmailHtml(appUrl)}" style="text-decoration:none;color:#54ff9f;font:900 20px/1.2 'Segoe UI',Helvetica,Arial,sans-serif"><img class="brand-lockup" src="${escapeEmailHtml(appUrl)}/assets/brand/silbo-email-lockup.png" width="228" height="51" alt="Silbo Sports" style="display:block;width:228px;max-width:100%;height:auto;border:0;color:#54ff9f;font:900 20px/1.2 'Segoe UI',Helvetica,Arial,sans-serif"></a></td>
<td valign="middle" align="right" style="padding-left:12px;white-space:nowrap"><span style="display:inline-block;padding:4px 8px;border:1px solid #2f3e36;border-radius:4px;background:#202723;color:${accent};font:700 10px/1.2 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:1.8px;text-transform:uppercase">${escapeEmailHtml(channelCode)}</span></td>
</tr></table>
<p style="margin:14px 0 0;color:#b9c7bd;font:700 10px/1.5 'IBM Plex Mono','SF Mono',Consolas,'Courier New',monospace;letter-spacing:2px;text-transform:uppercase"><span style="color:${accent}">&#9679;</span>&nbsp;&nbsp;${escapeEmailHtml(options.eyebrow)}</p>
</td></tr>
<tr><td class="section-pad" style="padding:28px;background:${panel}">${options.body}</td></tr>
<tr><td class="footer email-muted" style="padding:22px 28px;background:${footer};border-top:1px solid ${border};color:${muted};font:400 12px/1.7 'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif">${options.footer}<p style="margin:14px 0 0"><a class="email-link" href="${escapeEmailHtml(appUrl)}/my-schedule" style="color:${link};font-weight:700;text-decoration:underline">My schedule</a> &nbsp;&middot;&nbsp; <a class="email-link" href="${escapeEmailHtml(appUrl)}/settings/alerts" style="color:${link};text-decoration:underline">Alert settings</a> &nbsp;&middot;&nbsp; <a class="email-link" href="${escapeEmailHtml(appUrl)}/privacy" style="color:${link};text-decoration:underline">Privacy</a> &nbsp;&middot;&nbsp; Silbo Sports</p></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`
}
