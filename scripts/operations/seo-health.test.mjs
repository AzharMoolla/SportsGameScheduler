import { describe,it,expect } from 'vitest'
import { auditPublicSeo } from './seo-health.mjs'
import { PUBLIC_STATIC_PATHS } from '../seo-policy.ts'
const fixture=(badModule=false,privateLeak=false,thinArticle=false)=>async url=>{
 const path=new URL(url).pathname
 if(path==='/')return new Response('<link rel="canonical" href="https://silbosports.com/"><section data-ssr-summary>Sports schedules</section>',{status:200})
 if(path==='/robots.txt')return new Response('Sitemap: https://silbosports.com/sitemap.xml\nSitemap: https://silbosports.com/sitemap-guides.xml')
 if(path==='/sitemap-guides.xml')return new Response('<urlset><url><loc>https://silbosports.com/blog</loc></url></urlset>',{headers:{'Content-Type':'application/xml'}})
 if(PUBLIC_STATIC_PATHS.includes(path))return new Response(`<link rel="canonical" href="https://silbosports.com${path}"><section data-ssr-summary>Page content</section>`)
 if(path==='/how-it-works/')return new Response(null,{status:308,headers:{Location:'https://silbosports.com/how-it-works'}})
 if(path==='/sitemap.xml')return new Response(`<urlset>${Array.from({length:100},(_,i)=>`<url><loc>https://silbosports.com/blog/guide-${i}</loc></url>`).join('')}${privateLeak?'<url><loc>https://silbosports.com/account</loc></url>':''}</urlset>`,{headers:{'Content-Type':'application/xml'}})
 if(path==='/blog/guide-0')return new Response(thinArticle?'':`<link rel="canonical" href="https://silbosports.com${path}"><section data-ssr-summary>Learn about a fixture</section><script type="application/ld+json">{"@type":"BlogPosting"}</script>`)
 if(path==='/account')return new Response('',{headers:{'X-Robots-Tag':'noindex,nofollow','Cache-Control':'private, no-store'}})
 if(path.endsWith('.js'))return new Response('',{status:badModule?200:404,headers:{'Cache-Control':'no-store'}})
 return new Response('',{status:404,headers:{'X-Robots-Tag':'noindex'}})
}
describe('standing SEO checks',()=>{
 it('accepts crawlable public pages with an exclusive sitemap and private route protections',async()=>{
  expect((await auditPublicSeo(fixture())).ok).toBe(true)
 })
 it('flags a thin first response for an article listed in the sitemap',async()=>{
  const result=await auditPublicSeo(fixture(false,false,true))
  expect(result.checks.filter(check=>!check.ok).map(check=>check.name)).toEqual(['article-canonical-and-content'])
 })
 it('fails a successful SPA fallback under a script URL and a sitemap that leaks private routes',async()=>{
  const result=await auditPublicSeo(fixture(true,true))
  expect(result.ok).toBe(false)
  expect(result.checks.filter(check=>!check.ok).map(check=>check.name)).toEqual(['public-sitemap','missing-module-is-404'])
 })
})
