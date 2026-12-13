import { Miniflare } from 'miniflare'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const config=readFileSync('wrangler.jsonc','utf8')
const binding=key=>config.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`))?.[1]
const mf=new Miniflare({modules:true,scriptPath:resolve('.cache/qa/seo-worker/index.js'),compatibilityDate:'2026-07-02',bindings:{SUPABASE_URL:binding('SUPABASE_URL'),SUPABASE_PUBLISHABLE_KEY:binding('SUPABASE_PUBLISHABLE_KEY')},assets:{directory:resolve('dist'),binding:'ASSETS',routerConfig:{invoke_user_worker_ahead_of_assets:true,has_user_worker:true},assetConfig:{html_handling:binding('html_handling'),not_found_handling:'single-page-application'}}})
try{
 const results=[]
 for(const [path,status]of [['/sports/soccer',200],['/events/ce4238e2-7ffa-46f0-942d-6e47158b1450',200],['/events/03508b92-6435-4b34-9713-e2f8809c833f',308],['/events/not-a-uuid',404],['/events/00000000-0000-0000-0000-000000000000',404],['/unavailable-page',404],['/account',200],['/s/never-index-this-token',200],['/store',308],['/how-it-works/',308],['/how-it-works',200],['/pricing',200],['/other-sports',200],['/about',200],['/terms',200],['/blog/sports-calendar-download-or-subscribe',200],['/sitemap.xml',200]]){
  const response=await mf.dispatchFetch('https://silbosports.com'+path,{redirect:'manual'})
  assert.equal(response.status,status,`${path}: unexpected status`)
  const body=await response.text()
  if(path==='/sports/soccer'){
   assert.equal((body.match(/data-ssr-summary/g)??[]).length,1,'one relevant summary only')
   assert(body.includes('Upcoming soccer fixtures'))
   assert(!body.includes('clip:rect(0 0 0 0)'))
  }
  if(path==='/account'||path.startsWith('/s/')){
   assert.match(response.headers.get('X-Robots-Tag'),/noindex/)
   assert.match(response.headers.get('Cache-Control'),/private.*no-store/)
  }
  if(status===404)assert.match(response.headers.get('X-Robots-Tag'),/noindex/)
  if(path==='/sitemap.xml'){
   assert((body.match(/<loc>/g)??[]).length>6000)
   assert(!body.includes('/account'))
   assert(!body.includes('03508b92-6435-4b34-9713-e2f8809c833f'))
  }
  results.push({path,status:response.status})
 }
 console.log(JSON.stringify({verified:true,cases:results}))
}finally{await mf.dispose()}

