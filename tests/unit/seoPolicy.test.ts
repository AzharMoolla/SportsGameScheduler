import { describe,it,expect } from 'vitest'
import { sitemapXml,readableSummary,PRIVATE_PATH,articleHtml } from '../../scripts/seo-policy'
describe('crawlable public inventory',()=>{
 it('excludes account/share/admin paths and duplicate URLs, preserving only valid modification dates',()=>{
  const xml=sitemapXml([{path:'/'},{path:'/account'},{path:'/s/private-token'},{path:'/calendar'},{path:'/sports/soccer'},{path:'/sports/soccer'},{path:'/blog/real-guide',lastModified:'2026-12-13T00:00:00Z'},{path:'/explore',lastModified:'invalid'}])
  expect((xml.match(/<loc>/g)??[]).length).toBe(4)
  expect(xml).not.toContain('private-token')
  expect(xml).not.toContain('/account')
  expect(xml).not.toContain('/calendar')
  expect(xml.match(/<lastmod>/g)?.length).toBe(1)
 })
 it('makes the initial public summary readable and escapes provider text',()=>{
  const html=readableSummary('Team <script>','<p>Published fixtures</p>')
  expect(html).toContain('Team &lt;script&gt;')
  expect(html).not.toMatch(/clip:|width:1px|display:none|opacity:0/)
  expect(html).toContain('href="/explore"')
 })
 it('recognizes private nested app routes without blocking similarly named public paths',()=>{
  expect(PRIVATE_PATH.test('/custom-leagues/a/admin')).toBe(true)
  expect(PRIVATE_PATH.test('/s/token')).toBe(true)
  expect(PRIVATE_PATH.test('/sports/soccer')).toBe(false)
 })
 it('renders useful article headings and links while rejecting script URLs and raw markup',()=>{
  const html=articleHtml('## Choose a calendar\n\n[Exports](/exports) and [unsafe](javascript:alert) <script>bad</script>')
  expect(html).toContain('<h2>Choose a calendar</h2>')
  expect(html).toContain('<a href="/exports">Exports</a>')
  expect(html).not.toContain('href="javascript:')
  expect(html).not.toContain('<script>')
 })
})
