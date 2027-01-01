import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { SEO_ORIGIN, PRIVATE_PATH, PUBLIC_STATIC_PATHS } from '../seo-policy.ts'

// Public URLs only; no account cookies, API keys or third-party audit services.
export async function auditPublicSeo(fetcher=fetch) {
 const checks=[]
 const read=async (name,route,inspect)=>{
  try {
   const response=await fetcher(SEO_ORIGIN+route,{redirect:'manual',signal:AbortSignal.timeout(15000)})
   const body=await response.text()
   const result=inspect(response,body)
   checks.push({name,ok:result===true,status:response.status,...(result===true?{}:{error:typeof result==='string'?result:'Unexpected crawl response'})})
   return body
  }catch(error){checks.push({name,ok:false,error:error instanceof Error?error.message:'Fetch failed'});return ''}
 }
 await read('homepage-indexable','/',(r,b)=>r.status===200&&/<link\s+rel="canonical"\s+href="https:\/\/silbosports\.com\/"/.test(b)&&!/<meta\s+name="robots"[^>]+noindex/.test(b)&&/data-ssr-summary/.test(b))
 const robots=await read('robots-discovery','/robots.txt',(r,b)=>r.status===200&&b.includes('Sitemap: https://silbosports.com/sitemap.xml'))
 await read('information-page-no-redirect-loop','/how-it-works',(r)=>r.status===200)
 await read('information-page-canonical-slash','/how-it-works/',(r)=>r.status===308&&r.headers.get('location')===SEO_ORIGIN+'/how-it-works')
 for(const route of PUBLIC_STATIC_PATHS.filter(route=>route!=='/')){
  await read(`static-canonical:${route}`,route,(r,b)=>r.status===200&&b.includes(`rel="canonical" href="${SEO_ORIGIN}${route}"`)&&b.includes('data-ssr-summary'))
 }
 const sitemap=await read('public-sitemap','/sitemap.xml',(r,b)=>{
  const urls=[...b.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
  return r.status===200&&r.headers.get('content-type')?.includes('xml')&&urls.length>=100&&urls.length<45000&&new Set(urls).size===urls.length&&urls.every(value=>{try{const u=new URL(value);return u.origin===SEO_ORIGIN&&!PRIVATE_PATH.test(u.pathname)}catch{return false}})
 })
 if(robots.includes('Sitemap: '+SEO_ORIGIN+'/sitemap-guides.xml')){
  await read('guide-sitemap','/sitemap-guides.xml',(r,b)=>{
   const urls=[...b.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
   return r.status===200&&r.headers.get('content-type')?.includes('xml')&&urls.includes(SEO_ORIGIN+'/blog')&&
    new Set(urls).size===urls.length&&urls.every(url=>url.startsWith(SEO_ORIGIN+'/')&&
     /^(?:\/about|\/how-it-works|\/faq|\/other-sports|\/blog(?:\/[a-z0-9-]+)?|\/sports\/[a-z_]+)$/.test(url.slice(SEO_ORIGIN.length)))
  })
 }
 const article=sitemap.match(/<loc>https:\/\/silbosports\.com(\/blog\/[a-z0-9-]+)<\/loc>/)?.[1]
 if(article){
  await read('article-canonical-and-content',article,(r,b)=>r.status===200&&b.includes('rel="canonical" href="'+SEO_ORIGIN+article+'"')&&b.includes('data-ssr-summary')&&b.includes('"BlogPosting"')&&!/noindex/.test(r.headers.get('x-robots-tag')??''))
 }
 await read('missing-page-is-404','/seo-check-unavailable-page',(r)=>r.status===404&&/noindex/.test(r.headers.get('x-robots-tag')??''))
 await read('missing-module-is-404','/assets/seo-check-missing.js',(r)=>r.status===404&&r.headers.get('cache-control')==='no-store')
 await read('private-account-not-indexed','/account',(r)=>r.status===200&&/noindex/.test(r.headers.get('x-robots-tag')??'')&&/private.*no-store/.test(r.headers.get('cache-control')??''))
 return {ok:checks.every(check=>check.ok),checkedAt:new Date().toISOString(),sitemapUrls:(sitemap.match(/<loc>/g)??[]).length,checks}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const result=await auditPublicSeo()
 mkdirSync('.cache/operations',{recursive:true})
 writeFileSync('.cache/operations/seo-health.json',JSON.stringify(result,null,2))
 console.log(JSON.stringify(result))
 if(!result.ok)process.exitCode=1
}
