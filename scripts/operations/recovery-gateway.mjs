// Opaque ciphertext only. No database credentials or encryption key belong here.
const LIMIT=64*1024*1024
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
export async function latestDailyArchive(bucket){
 let cursor,latest
 for(let page=0;page<100;page++){
  const list=await bucket.list({prefix:'daily/',limit:100,...(cursor?{cursor}:{})})
  for(const item of list.objects)if(!latest||item.uploaded>latest.uploaded)latest=item
  if(!list.truncated)return latest
  if(!list.cursor||list.cursor===cursor)throw Error('Recovery listing cursor is invalid')
  cursor=list.cursor
 }
 throw Error('Recovery listing exceeded its bounded page budget')
}
export async function checkRecovery(env,now=Date.now()){
 const latest=await latestDailyArchive(env.RECOVERY)
 const ageHours=latest?(now-latest.uploaded.getTime())/3600000:null
 const healthy=ageHours!==null&&ageHours<26
 const response=await fetch('https://bgbkqxdsjnbsizwkslsr.supabase.co/functions/v1/recovery-alert',{method:'POST',headers:{Authorization:`Bearer ${env.ALERT_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({reason:healthy?'backup_recovered':'backup_stale'})})
 if(!response.ok)throw Error('Recovery health notification failed')
 return {healthy,latest:latest?.key??null,ageHours,alert:await response.json()}
}
async function authorized(request,token){
 if(!token)return false
 const hash=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
 const [a,b]=await Promise.all([hash(request.headers.get('Authorization')??''),hash(`Bearer ${token}`)])
 return a.reduce((difference,v,i)=>difference|(v^b[i]),0)===0
}
export default {
 async scheduled(_event,env,ctx){ctx.waitUntil(checkRecovery(env))},
 async fetch(request,env){
  const path=new URL(request.url).pathname
  const upload=await authorized(request,env.UPLOAD_TOKEN)
  const restore=await authorized(request,env.RESTORE_TOKEN)
  if(!upload&&!restore)return json({error:'Unauthorized'},401)
  if(path==='/check'&&request.method==='POST'&&upload)return json(await checkRecovery(env))
  if(path==='/status'&&request.method==='GET'&&upload){
   const latest=await latestDailyArchive(env.RECOVERY)
   const ageHours=latest?(Date.now()-latest.uploaded.getTime())/3600000:null
   return json({healthy:ageHours!==null&&ageHours<26,latest:latest?.key??null,ageHours})
  }
  if(path==='/repair-set'&&request.method==='POST'&&upload){
   const now=new Date(),today=now.toISOString().slice(0,10)
   if(now.getUTCDay()!==1)return json({error:'Weekly repair is restricted to Monday'},409)
   const keys=[`daily/${today}.slb`,`weekly/${today}.slb`]
   const present=await Promise.all(keys.map(key=>env.RECOVERY.head(key)))
   if(present.every(Boolean)||present.every(item=>!item))return json({repaired:false})
   const source=present[0]?0:1,target=1-source
   const object=await env.RECOVERY.get(keys[source]),sha=object?.customMetadata?.sha256??''
   if(!object||object.size<33||object.size>LIMIT||!/^[a-f0-9]{64}$/.test(sha))return json({error:'Invalid existing archive'},503)
   const stored=await env.RECOVERY.put(keys[target],object.body,{onlyIf:{etagDoesNotMatch:'*'},sha256:sha,
    customMetadata:{sha256:sha,format:'SLB2'},httpMetadata:{contentType:'application/octet-stream'}})
   return json({repaired:!!stored})
  }
  const key=path.slice(1)
  if(!/^(daily|weekly)\/\d{4}-\d{2}-\d{2}\.slb$|^acceptance\/\d{13}\.slb$/.test(key))return json({error:'Invalid archive key'},400)
  if(request.method==='HEAD'&&upload){
   const object=await env.RECOVERY.head(key)
   return new Response(null,{status:object?200:404,headers:object?{'Content-Length':String(object.size),'X-Archive-SHA256':object.customMetadata?.sha256??'','Cache-Control':'no-store'}:{}})
  }
  if(request.method==='GET'&&restore){
   const object=await env.RECOVERY.get(key)
   return object?new Response(object.body,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Archive-SHA256':object.customMetadata?.sha256??''}}):json({error:'Missing archive'},404)
  }
  if(request.method==='PUT'&&upload){
   const length=Number(request.headers.get('Content-Length'))
   const sha=request.headers.get('X-Archive-SHA256')??''
   if(!Number.isSafeInteger(length)||length<33||length>LIMIT||!/^[a-f0-9]{64}$/.test(sha))return json({error:'Invalid archive size or checksum'},400)
   const today=new Date().toISOString().slice(0,10)
   if(!key.startsWith('acceptance/')&&!key.endsWith(`${today}.slb`))return json({error:'Only current dated archives may be added'},400)
   if(key.startsWith('weekly/')&&new Date().getUTCDay()!==1)return json({error:'Weekly archives are written on Monday'},400)
   const result=await env.RECOVERY.put(key,request.body,{onlyIf:{etagDoesNotMatch:'*'},sha256:sha,customMetadata:{sha256:sha,format:'SLB2'},httpMetadata:{contentType:'application/octet-stream'}})
   return result?json({stored:true,bytes:result.size,sha256:sha},201):json({error:'Archive already exists'},412)
  }
  return json({error:'Method not allowed'},405)
 }
}
