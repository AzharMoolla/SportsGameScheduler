import { getSportGuide } from '../src/content/sportGuides.ts'

export const SEO_ORIGIN = 'https://silbosports.com'
export const PUBLIC_STATIC_PATHS = ['/', '/explore', '/other-sports', '/pricing', '/discord', '/about', '/how-it-works', '/faq', '/blog', '/privacy', '/terms']
export const PRIVATE_PATH = /^\/(?:account|my-schedule|calendar|exports|settings|admin|custom-leagues|s)(?:\/|$)/
export const ENTITY_PATH = /^\/(events|leagues|teams)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
export const escapeXml = (value: unknown) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
export function sitemapXml(routes: Array<{ path: string; lastModified?: string | null }>) {
  const unique = new Map(routes.filter(route => PUBLIC_STATIC_PATHS.includes(route.path) || ENTITY_PATH.test(route.path) || /^\/sports\/[a-z_]+$/.test(route.path) || /^\/blog\/[a-z0-9-]+$/.test(route.path)).map(route => [route.path, route]))
  if (unique.size > 45000) throw new Error('Sitemap requires partitioning before growth beyond the reviewed limit')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...unique.values()].map(route => {
    const valid = route.lastModified && Number.isFinite(Date.parse(route.lastModified))
    return `<url><loc>${escapeXml(SEO_ORIGIN + route.path)}</loc>${valid ? `<lastmod>${new Date(route.lastModified!).toISOString()}</lastmod>` : ''}</url>`
  }).join('\n')}\n</urlset>\n`
}
export function readableSummary(heading: string, body: string) {
  return `<section data-ssr-summary style="max-width:72rem;margin:2rem auto;padding:1.5rem;font:1rem/1.6 system-ui,sans-serif"><p><a href="/">Silbo Sports</a> · <a href="/explore">Explore schedules</a></p><h1>${escapeXml(heading)}</h1>${body}</section>`
}
export function safeArticleHref(href: string) {
  if (/^\/(?!\/)/.test(href)) return href
  try { const url = new URL(href); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null } catch { return null }
}
export function sportEditorialHtml(canonicalKey: string) {
  const guide = getSportGuide(canonicalKey)
  if (!guide?.links) return ''
  return '<h2>' + escapeXml(guide.heading) + '</h2>' +
    [...guide.intro, guide.howToWatch].map(text => '<p>' + escapeXml(text) + '</p>').join('') +
    '<ul>' + guide.links.map(link => '<li><a href="' + escapeXml(link.href) + '">' +
      escapeXml(link.label) + '</a></li>').join('') + '</ul>'
}
export function articleHtml(markdown: string) {
  const inline = (text: string) => {
    const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g
    let html = '', cursor = 0
    for (const match of text.matchAll(pattern)) {
      html += escapeXml(text.slice(cursor, match.index))
      if (match[1]) html += `<strong>${escapeXml(match[1])}</strong>`
      else { const href = safeArticleHref(match[3]); html += href ? `<a href="${escapeXml(href)}">${escapeXml(match[2])}</a>` : escapeXml(match[2]) }
      cursor = match.index! + match[0].length
    }
    return html + escapeXml(text.slice(cursor))
  }
  return markdown.split(/\n\s*\n/).map(block => {
    const text = block.trim()
    if (text.startsWith('### ')) return `<h3>${inline(text.slice(4))}</h3>`
    if (text.startsWith('## ')) return `<h2>${inline(text.slice(3))}</h2>`
    if (text.startsWith('- ')) return `<ul>${text.split('\n').map(line => `<li>${inline(line.replace(/^- /, ''))}</li>`).join('')}</ul>`
    return `<p>${inline(text)}</p>`
  }).join('')
}
