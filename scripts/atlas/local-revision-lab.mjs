import {spawn} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const IMAGE='sha256:69bacad2d537e24ac7f3e54cf875c3f0c2e8a985a40db3f63d27ab777748cd67';
const name=`atlas-revision-lab-${Date.now()}-${process.pid}`;
const path='docs/data/atlas-local-revision-lab.json';
const receipt={schema_version:1,started_at:new Date().toISOString(),scope:'Synthetic candidate revision policy; not approved production behavior',image_id:IMAGE,container_name:name,checks:[],production_connections:0,cleanup:{confirmed:false}};
const docker=(args,input='')=>new Promise((resolve,reject)=>{const p=spawn('docker',args,{shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('error',reject);p.on('close',code=>resolve({code,out:out.trim(),err:err.trim()}));p.stdin.end(input);});
async function sql(q,allowError=false){const r=await docker(['exec','-i',name,'psql','-U','postgres','-d','postgres','-X','-q','-t','-A','-v','ON_ERROR_STOP=1'],q);if(r.code&&!allowError)throw Error(r.err);return r;}
const json=async q=>JSON.parse((await sql(q)).out);
const check=(label,ok,evidence)=>{assert.ok(ok,label);receipt.checks.push({label,passed:true,...evidence});};
const schema=`
CREATE TABLE reviewed_identity(k text PRIMARY KEY,id uuid UNIQUE NOT NULL,reviewed boolean NOT NULL);
CREATE TABLE provider_policy(provider text PRIMARY KEY,material_authority integer NOT NULL CHECK(material_authority>0));
CREATE TABLE canonical_event(id uuid PRIMARY KEY,k text UNIQUE REFERENCES reviewed_identity(k),event_date date NOT NULL,state text NOT NULL,authority integer NOT NULL,provider text,revision bigint);
CREATE TABLE external_mapping(provider text NOT NULL,uid text NOT NULL,id uuid REFERENCES canonical_event(id),PRIMARY KEY(provider,uid));
CREATE TABLE source_observation(provider text,uid text,revision bigint CHECK(revision>=0),id uuid REFERENCES canonical_event(id),event_date date,state text,reviewed_correction boolean,PRIMARY KEY(provider,uid,revision));
CREATE TABLE source_head(provider text,uid text,revision bigint,PRIMARY KEY(provider,uid));
CREATE TABLE canonical_audit(audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,id uuid REFERENCES canonical_event(id),provider text,revision bigint,action text,before_facts jsonb,after_facts jsonb);
CREATE FUNCTION ingest(k_in text,p text,u text,r bigint,d date,s text,correction boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE identity_id uuid; policy integer; mapped uuid; current canonical_event%ROWTYPE; highest bigint; previous source_observation%ROWTYPE; reason text; before_value jsonb;
BEGIN
 IF k_in IS NULL OR p IS NULL OR u IS NULL OR u='' OR r IS NULL OR r<0 THEN RETURN jsonb_build_object('action','hold','reason','unknown_identity_uid_or_revision'); END IF;
 SELECT material_authority INTO policy FROM provider_policy WHERE provider=p;
 IF NOT FOUND THEN RETURN jsonb_build_object('action','hold','reason','unknown_provider_authority'); END IF;
 SELECT id INTO identity_id FROM reviewed_identity WHERE k=k_in AND reviewed=true;
 IF NOT FOUND THEN RETURN jsonb_build_object('action','hold','reason','identity_not_reviewed'); END IF;
 IF s NOT IN ('scheduled','cancelled') OR s IS NULL OR d IS NULL OR correction IS NULL THEN RAISE EXCEPTION 'invalid_synthetic_material_facts'; END IF;
 INSERT INTO canonical_event VALUES(identity_id,k_in,d,s,0,NULL,NULL) ON CONFLICT(id) DO NOTHING;
 -- One canonical row lock serializes material fact decisions and source heads.
 SELECT * INTO current FROM canonical_event WHERE id=identity_id FOR UPDATE;
 INSERT INTO external_mapping VALUES(p,u,identity_id) ON CONFLICT(provider,uid) DO UPDATE SET id=external_mapping.id RETURNING id INTO mapped;
 IF mapped<>identity_id THEN RAISE EXCEPTION 'canonical_mapping_collision' USING ERRCODE='23505'; END IF;
 SELECT * INTO previous FROM source_observation WHERE provider=p AND uid=u AND revision=r;
 IF FOUND THEN
   IF previous.event_date IS DISTINCT FROM d OR previous.state IS DISTINCT FROM s OR previous.reviewed_correction IS DISTINCT FROM correction THEN RAISE EXCEPTION 'same_revision_payload_conflict' USING ERRCODE='23505'; END IF;
   RETURN jsonb_build_object('action','replay','id',identity_id,'revision',r,'pid',pg_backend_pid(),'tx',txid_current());
 END IF;
 INSERT INTO source_observation VALUES(p,u,r,identity_id,d,s,correction);
 SELECT revision INTO highest FROM source_head WHERE provider=p AND uid=u;
 INSERT INTO source_head VALUES(p,u,r) ON CONFLICT(provider,uid) DO UPDATE SET revision=GREATEST(source_head.revision,EXCLUDED.revision);
 IF highest IS NOT NULL AND r<highest THEN reason='stale_provider_revision';
 ELSIF policy<current.authority THEN reason='lower_material_authority';
 ELSIF policy=current.authority AND current.provider IS NOT NULL AND current.provider<>p THEN reason='equal_authority_cross_provider_conflict';
 ELSIF current.state='cancelled' AND s='scheduled' AND NOT correction THEN reason='resume_requires_reviewed_correction';
 ELSE reason='apply'; END IF;
 before_value=jsonb_build_object('date',current.event_date,'state',current.state,'provider',current.provider,'revision',current.revision,'authority',current.authority);
 IF reason='apply' THEN
   UPDATE canonical_event SET event_date=d,state=s,authority=policy,provider=p,revision=r WHERE id=identity_id;
   INSERT INTO canonical_audit(id,provider,revision,action,before_facts,after_facts) VALUES(identity_id,p,r,CASE WHEN correction THEN 'reviewed_correction' ELSE 'apply' END,before_value,jsonb_build_object('date',d,'state',s,'provider',p,'revision',r,'authority',policy));
 END IF;
 RETURN jsonb_build_object('action',reason,'id',identity_id,'revision',r,'pid',pg_backend_pid(),'tx',txid_current());
END $$;
INSERT INTO provider_policy VALUES('official',100),('community',10),('peer-official',100);
INSERT INTO reviewed_identity VALUES('reviewed:main','00000000-0000-4000-8000-000000000001',true),('reviewed:collision','00000000-0000-4000-8000-000000000002',true),('pending:identity','00000000-0000-4000-8000-000000000003',false);
`;
const facts=()=>json("SELECT json_build_object('id',id,'date',event_date,'state',state,'provider',provider,'revision',revision,'authority',authority) FROM canonical_event WHERE k='reviewed:main';");
const ingest=(provider,revision,date,state='scheduled',correction=false)=>json(`BEGIN; SELECT ingest('reviewed:main','${provider}','synthetic-uid',${revision},'${date}','${state}',${correction}); COMMIT;`);
let created=false;
try{
 const meta=await docker(['image','inspect',IMAGE,'--format','{{json .}}']);assert.equal(meta.code,0);const image=JSON.parse(meta.out);assert.equal(image.Id,IMAGE);receipt.image={id:image.Id,digests:image.RepoDigests,tags:image.RepoTags,created:image.Created};
 const started=await docker(['run','--detach','--rm','--pull=never','--name',name,'--network=none','--memory=256m','--cpus=1','--pids-limit=96','--shm-size=32m','--tmpfs','/var/lib/postgresql/data:rw,nosuid,size=128m','--tmpfs','/var/run/postgresql:rw,nosuid,size=8m','-e','POSTGRES_HOST_AUTH_METHOD=trust',IMAGE,'postgres','-c','listen_addresses=','-c','max_connections=20']);assert.equal(started.code,0,started.err);created=true;
 const config=JSON.parse((await docker(['container','inspect',name,'--format','{{json .}}'])).out);assert.equal(config.HostConfig.NetworkMode,'none');assert.deepEqual(config.HostConfig.PortBindings,{});assert.equal(config.Mounts.some(m=>m.Type==='bind'||m.Type==='volume'),false);receipt.isolation={network:config.HostConfig.NetworkMode,port_bindings:config.HostConfig.PortBindings,mounts:config.Mounts.map(m=>m.Type),tmpfs:config.HostConfig.Tmpfs,memory_bytes:config.HostConfig.Memory,nano_cpus:config.HostConfig.NanoCpus,pids_limit:config.HostConfig.PidsLimit,auto_remove:config.HostConfig.AutoRemove};
 for(let n=0;n<40;n++){const ready=await docker(['exec',name,'pg_isready','-U','postgres']);if(ready.code===0)break;if(n===39)throw Error('startup timeout');await new Promise(resolve=>setTimeout(resolve,500));}
 receipt.postgres_version=(await sql('SHOW server_version;')).out;await sql(schema);
 const initial=await ingest('community',1,'2027-01-01');const official=await ingest('official',1,'2027-01-02');const first=await facts();check('Higher material authority supersedes lower provider, same reviewed UUID',initial.id===official.id&&first.provider==='official'&&first.date==='2027-01-02',{row:first});
 const revisions=[2,5,3,9,4,8];const clients=await Promise.all(revisions.map(r=>json(`BEGIN; SELECT pg_sleep(0.2); SELECT ingest('reviewed:main','official','synthetic-uid',${r},'2027-01-${String(r+2).padStart(2,'0')}','scheduled',false); COMMIT;`)));const freshest=await facts();check('Six parallel differing same-provider revisions converge to freshest revision',freshest.revision===9&&freshest.date==='2027-01-11'&&new Set(clients.map(x=>x.pid)).size===6,{revisions,clients,row:freshest});
 const stale=await ingest('official',6,'2026-12-01');const afterStale=await facts();check('Late older same-provider revision cannot revert material date',stale.action==='stale_provider_revision'&&afterStale.revision===9&&afterStale.date==='2027-01-11',{decision:stale,row:afterStale});
 const low=await ingest('community',1000,'2026-12-02');const afterLow=await facts();check('Numerically newer low-authority provider cannot overwrite official facts',low.action==='lower_material_authority'&&afterLow.provider==='official'&&afterLow.revision===9,{decision:low,row:afterLow});
 const peer=await ingest('peer-official',999,'2026-12-03');check('Equal-authority different-provider conflict holds rather than timestamp tie-break',peer.action==='equal_authority_cross_provider_conflict',{decision:peer});
 await ingest('official',10,'2027-01-11','cancelled');const cancellation=await facts();check('Explicit cancellation advances revision with same canonical ID',cancellation.id===initial.id&&cancellation.revision===10&&cancellation.state==='cancelled',{row:cancellation});
 const unsafeResume=await ingest('official',11,'2027-01-12','scheduled');const heldResume=await facts();check('Newer scheduled observation alone cannot silently resume cancellation',unsafeResume.action==='resume_requires_reviewed_correction'&&heldResume.state==='cancelled'&&heldResume.revision===10,{decision:unsafeResume,row:heldResume});
 const correction=await ingest('official',12,'2027-01-13','scheduled',true);const corrected=await facts();const audit=await json("SELECT json_agg(json_build_object('id',id,'provider',provider,'revision',revision,'action',action,'before',before_facts,'after',after_facts) ORDER BY audit_id) FROM canonical_audit;");check('Explicit reviewed official correction resumes with before/after audit',correction.action==='apply'&&corrected.id===initial.id&&corrected.revision===12&&corrected.state==='scheduled'&&audit.some(x=>x.action==='reviewed_correction'&&x.revision===12&&x.before.state==='cancelled'&&x.after.state==='scheduled'),{row:corrected,audit});
 const oldCancel=await ingest('official',0,'2026-01-01','cancelled');check('Old cancellation cannot revert reviewed resumed facts',oldCancel.action==='stale_provider_revision'&&(await facts()).revision===12,{decision:oldCancel});
 const beforeHold=await json("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'observations',(SELECT count(*) FROM source_observation),'mappings',(SELECT count(*) FROM external_mapping));");const holds=[];for(const args of ["'reviewed:main','official','missing-revision',NULL","'reviewed:main','unranked','unknown-provider',1","'pending:identity','official','pending',1","NULL,'official','missing-key',1"]){holds.push(await json(`BEGIN; SELECT ingest(${args},'2027-02-01','scheduled',false); COMMIT;`));}const afterHold=await json("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'observations',(SELECT count(*) FROM source_observation),'mappings',(SELECT count(*) FROM external_mapping));");check('Unknown revision/provider authority and unreviewed identities hold without writes',holds.every(h=>h.action==='hold')&&JSON.stringify(beforeHold)===JSON.stringify(afterHold),{holds,counts_before:beforeHold,counts_after:afterHold});
 const collision=await sql("BEGIN; SELECT ingest('reviewed:collision','official','synthetic-uid',99,'2028-01-01','scheduled',false); COMMIT;",true);const collisionCheck=await json("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'candidate_exists',EXISTS(SELECT 1 FROM canonical_event WHERE k='reviewed:collision'),'mapping_preserved',EXISTS(SELECT 1 FROM external_mapping WHERE provider='official' AND uid='synthetic-uid' AND id='00000000-0000-4000-8000-000000000001'));");check('Provider UID canonical collision rolls back new event and preserves mapping',collision.code!==0&&collision.err.includes('canonical_mapping_collision')&&!collisionCheck.candidate_exists&&collisionCheck.mapping_preserved&&collisionCheck.events===1,{exit_code:collision.code,reason:'canonical_mapping_collision',counts:collisionCheck});
 const replay=await ingest('official',12,'2027-01-13','scheduled',true);const revisionConflict=await sql("BEGIN; SELECT ingest('reviewed:main','official','synthetic-uid',12,'2028-01-01','scheduled',true); COMMIT;",true);check('Identical revision replays; same revision with changed payload fails closed',replay.action==='replay'&&revisionConflict.code!==0&&revisionConflict.err.includes('same_revision_payload_conflict')&&(await facts()).date==='2027-01-13',{replay,conflict_exit_code:revisionConflict.code,reason:'same_revision_payload_conflict'});
 receipt.final=await json("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'mappings',(SELECT count(*) FROM external_mapping),'observations',(SELECT count(*) FROM source_observation),'audit_entries',(SELECT count(*) FROM canonical_audit),'heads',(SELECT json_agg(json_build_object('provider',provider,'revision',revision) ORDER BY provider) FROM source_head));");receipt.final_canonical=await facts();receipt.passed=true;
}catch(error){receipt.passed=false;receipt.failure=String(error);process.exitCode=1;}
finally{
 if(created){const stopped=await docker(['stop','--time','5',name]);receipt.cleanup.stop_exit_code=stopped.code;let inspect=await docker(['container','inspect',name]);if(inspect.code===0){receipt.cleanup.fallback_remove_exit_code=(await docker(['rm','--force',name])).code;inspect=await docker(['container','inspect',name]);}receipt.cleanup.confirmed=inspect.code!==0&&/No such (object|container)/i.test(inspect.err);if(!receipt.cleanup.confirmed){receipt.passed=false;receipt.failure='Cleanup not confirmed';process.exitCode=1;}}
 receipt.finished_at=new Date().toISOString();receipt.limitations=['Candidate synthetic authority policy only; owner has not approved these semantics for production.','Provider revisions are explicitly monotonic synthetic integers; real providers may not expose comparable revisions.','Material date/status share one synthetic authority rank; production field-specific precedence remains unresolved.','No timestamp-based authority, fuzzy identity, production migration or real-source correctness tested.','Read-only review flags are trusted synthetic constants; no authorization/RLS proof.','Parallel clients exercise transactions and row locks, not sustained load or global exactly-once delivery.'];fs.writeFileSync(path,JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({passed:receipt.passed,checks:receipt.checks.length,cleanup:receipt.cleanup,failure:receipt.failure,output:path}));
}
