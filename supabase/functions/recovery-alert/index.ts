import { createClient } from 'npm:@supabase/supabase-js@2'
import { renderEmailShell, emailButton } from '../_shared/email-shell.ts'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const copy:Record<string,{subject:string;body:string}>={
 backup_failed:{subject:'Silbo backup job failed',body:'A private recovery attempt failed. Review the recovery workflow and the age of the latest successful encrypted archive.'},
 backup_stale:{subject:'Silbo backup is overdue',body:'No daily encrypted recovery archive has been uploaded within the last 26 hours. Review the recovery workflow and database connection.'},
 backup_recovered:{subject:'Silbo backup service recovered',body:'A recent encrypted daily archive is available again. The previous backup warning has cleared.'},
 recovery_test:{subject:'Silbo QA — backup alert acceptance',body:'This is the requested backup alert acceptance test. The backup monitor can contact this owner inbox. No customer notification or payment was triggered.'}
}
Deno.serve(async request=>{
 if(request.method!=='POST')return Response.json({error:'method_not_allowed'},{status:405})
 const token=request.headers.get('Authorization')?.replace(/^Bearer /,'')??''
 if(!token||token.length>200)return Response.json({error:'unauthorized'},{status:401})
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(x=>x.toString(16).padStart(2,'0')).join('')
 const {data:control,error:readError}=await db.from('recovery_alert_control').select('id').eq('token_hash',digest).maybeSingle()
 if(readError)return Response.json({error:'unavailable'},{status:503})
 if(!control)return Response.json({error:'unauthorized'},{status:401})
 let reason:string
 try{reason=(await request.json()).reason}catch{return Response.json({error:'invalid_body'},{status:400})}
 if(!copy[reason])return Response.json({error:'invalid_reason'},{status:400})
 const {data:id,error}=await db.rpc('claim_recovery_alert',{p_token_hash:digest,p_reason:reason})
 if(error)return Response.json({error:'claim_failed'},{status:503})
 if(!id)return Response.json({sent:false,suppressed:true})
 const {data:pending,error:pendingError}=await db.from('recovery_alert_control').select('pending_reason').eq('id',true).eq('pending_id',id).single()
 if(pendingError||!copy[pending?.pending_reason])return Response.json({error:'claim_unavailable'},{status:503})
 reason=pending.pending_reason
 const message=copy[reason]
 const key=Deno.env.get('RESEND_API_KEY')??Deno.env.get('RESENDAPI')??''
 const from=Deno.env.get('EMAIL_FROM')??''
 if(!key||!from)return Response.json({error:'email_unconfigured'},{status:503})
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`silbo-recovery-${id}`},body:JSON.stringify({from,to:['azharmoolla@gmail.com'],subject:message.subject,text:message.body+'\nhttps://github.com/AzharMoolla/silbo-recovery/actions',html:renderEmailShell({title:message.subject,preheader:message.body,eyebrow:'Service health',body:`<p>${message.body}</p>${emailButton('Review backup workflow','https://github.com/AzharMoolla/silbo-recovery/actions')}`,footer:'Private operations alert for the Silbo owner.'})})})
 if(!response.ok)return Response.json({error:'email_provider_failed'},{status:502})
 const {error:saveError}=await db.from('recovery_alert_control').update({last_sent_at:new Date().toISOString(),last_sent_reason:reason,pending_id:null,pending_reason:null,claimed_at:null,...(reason==='backup_recovered'?{degraded:false}:{})}).eq('id',true).eq('pending_id',id)
 return Response.json({sent:true,recorded:!saveError})
})
