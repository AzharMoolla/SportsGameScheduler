import {spawn} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';

// Synthetic constants only. No network clients, shell interpolation, host mounts,
// production credentials, or environment-derived SQL/connection strings.
const image = 'sha256:69bacad2d537e24ac7f3e54cf875c3f0c2e8a985a40db3f63d27ab777748cd67';
const name = `atlas-dedup-lab-${Date.now()}-${process.pid}`;
const output = 'docs/data/atlas-local-dedup-lab.json';
const evidence = {schema_version:1,started_at:new Date().toISOString(),scope:'Synthetic isolated local PostgreSQL lab; NOT existing ingester validation',container_name:name,image_id:image,production_connections:0,checks:[],cleanup:{attempted:false,confirmed:false}};
if(fs.existsSync(output)) {const old=JSON.parse(fs.readFileSync(output,'utf8'));evidence.previous_attempts=[...(old.previous_attempts??[]),{started_at:old.started_at,passed:old.passed,checks:old.checks.length,failure:old.failure??null,cleanup:old.cleanup}];}

function docker(args, input='') {
  return new Promise((resolve,reject)=>{
    const child=spawn('docker',args,{shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']});
    let stdout='',stderr='';
    child.stdout.on('data',b=>stdout+=b); child.stderr.on('data',b=>stderr+=b);
    child.on('error',reject);
    child.on('close',code=>resolve({code,stdout:stdout.trim(),stderr:stderr.trim()}));
    child.stdin.end(input);
  });
}
async function sql(text, expectedSuccess=true) {
  const r=await docker(['exec','-i',name,'psql','-U','postgres','-d','postgres','-X','-q','-t','-A','-v','ON_ERROR_STOP=1'],text);
  if(expectedSuccess && r.code!==0) throw Error(`SQL failed: ${r.stderr}`);
  return r;
}
const value=async text=>JSON.parse((await sql(text)).stdout);
function check(label, condition, detail) {assert.ok(condition,label);evidence.checks.push({label,passed:true,...detail});}
const setup = `
CREATE TABLE reviewed_identity (
 identity_key text PRIMARY KEY, canonical_id uuid NOT NULL UNIQUE,
 review_state text NOT NULL CHECK(review_state IN ('approved','pending')),
 parent_id uuid, ruleset text NOT NULL);
CREATE TABLE canonical_event (
 id uuid PRIMARY KEY, identity_key text NOT NULL UNIQUE REFERENCES reviewed_identity(identity_key),
 parent_id uuid REFERENCES canonical_event(id), ruleset text NOT NULL,
 source_date date NOT NULL, state text NOT NULL CHECK(state IN ('scheduled','cancelled')));
CREATE TABLE external_mapping (
 provider text NOT NULL, external_uid text NOT NULL,
 canonical_id uuid NOT NULL REFERENCES canonical_event(id),
 PRIMARY KEY(provider,external_uid));
CREATE FUNCTION import_reviewed(k text,p text,u text,d date,s text) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE r reviewed_identity%ROWTYPE; mapped uuid;
BEGIN
 IF k IS NULL OR p IS NULL OR u IS NULL OR p='' OR u='' THEN
   RETURN jsonb_build_object('action','hold','reason','missing_identity_or_external_uid');
 END IF;
 SELECT * INTO r FROM reviewed_identity WHERE identity_key=k;
 IF NOT FOUND OR r.review_state<>'approved' THEN
   RETURN jsonb_build_object('action','hold','reason','identity_not_reviewed');
 END IF;
 INSERT INTO canonical_event VALUES(r.canonical_id,k,r.parent_id,r.ruleset,d,s)
 ON CONFLICT(id) DO UPDATE SET source_date=EXCLUDED.source_date,state=EXCLUDED.state;
 INSERT INTO external_mapping VALUES(p,u,r.canonical_id)
 ON CONFLICT(provider,external_uid) DO UPDATE SET canonical_id=external_mapping.canonical_id
 RETURNING canonical_id INTO mapped;
 IF mapped<>r.canonical_id THEN
   RAISE EXCEPTION 'canonical_mapping_collision' USING ERRCODE='23505';
 END IF;
 RETURN jsonb_build_object('action','staged','canonical_id',r.canonical_id,'backend_pid',pg_backend_pid(),'transaction_id',txid_current());
END $$;
INSERT INTO reviewed_identity VALUES
 ('reviewed:event-main','00000000-0000-4000-8000-000000000001','approved',NULL,'outdoor'),
 ('reviewed:event-collision','00000000-0000-4000-8000-000000000002','approved',NULL,'outdoor'),
 ('reviewed:event-pending','00000000-0000-4000-8000-000000000003','pending',NULL,'outdoor'),
 ('reviewed:doubleheader-game-1','00000000-0000-4000-8000-000000000004','approved',NULL,'outdoor'),
 ('reviewed:doubleheader-game-2','00000000-0000-4000-8000-000000000005','approved',NULL,'outdoor'),
 ('reviewed:edition-parent','00000000-0000-4000-8000-000000000006','approved',NULL,'edition'),
 ('reviewed:edition-indoor-child','00000000-0000-4000-8000-000000000007','approved','00000000-0000-4000-8000-000000000006','indoor'),
 ('reviewed:edition-outdoor-child','00000000-0000-4000-8000-000000000008','approved','00000000-0000-4000-8000-000000000006','outdoor');
`;
let created=false;
try {
  const inspected=await docker(['image','inspect',image,'--format','{{json .}}']);
  assert.equal(inspected.code,0,'Existing image required; no pull fallback');
  const metadata=JSON.parse(inspected.stdout);
  assert.equal(metadata.Id,image);
  evidence.image={id:metadata.Id,digests:metadata.RepoDigests,tags:metadata.RepoTags,created:metadata.Created,postgres_version:metadata.Config.Env.find(x=>x.startsWith('PG_VERSION='))?.slice(11)};
  const runArgs=['run','--detach','--rm','--pull=never','--name',name,'--network=none','--memory=256m','--cpus=1','--pids-limit=96','--shm-size=32m','--tmpfs','/var/lib/postgresql/data:rw,nosuid,size=128m','--tmpfs','/var/run/postgresql:rw,nosuid,size=8m','-e','POSTGRES_HOST_AUTH_METHOD=trust',image,'postgres','-c','listen_addresses=','-c','max_connections=20'];
  const started=await docker(runArgs);
  assert.equal(started.code,0,started.stderr);created=true;
  const live=JSON.parse((await docker(['container','inspect',name,'--format','{{json .}}'])).stdout);
  assert.equal(live.HostConfig.NetworkMode,'none');
  assert.deepEqual(live.HostConfig.PortBindings,{});
  assert.equal(live.Mounts.some(m=>m.Type==='bind'||m.Type==='volume'),false);
  evidence.actual_container_config={network:live.HostConfig.NetworkMode,port_bindings:live.HostConfig.PortBindings,mount_types:live.Mounts.map(m=>m.Type),tmpfs:live.HostConfig.Tmpfs,memory_bytes:live.HostConfig.Memory,nano_cpus:live.HostConfig.NanoCpus,pids_limit:live.HostConfig.PidsLimit,auto_remove:live.HostConfig.AutoRemove};
  evidence.isolation={network:'none',published_ports:[],bind_mounts:[],pgdata:'tmpfs 128 MiB',memory:'256 MiB',cpus:1,pids:96,auto_remove:true,auth:'trust confined to network-disabled disposable container; Unix socket only'};
  for(let i=0;i<40;i++) {const r=await docker(['exec',name,'pg_isready','-U','postgres']);if(r.code===0)break;if(i===39)throw Error('Postgres startup timeout');await new Promise(resolve=>setTimeout(resolve,500));}
  evidence.server_version=(await sql('SHOW server_version;')).stdout;
  await sql(setup);
  const base=await value("BEGIN; SELECT import_reviewed('reviewed:event-main','provider-a','event-1','2027-01-01','scheduled'); COMMIT;");
  const repeated=await value("BEGIN; SELECT import_reviewed('reviewed:event-main','provider-a','event-1','2027-01-01','scheduled'); COMMIT;");
  check('Repeated import retains canonical ID',base.canonical_id===repeated.canonical_id,{canonical_id:base.canonical_id});
  const concurrent=await Promise.all(Array.from({length:6},()=>value("BEGIN; SELECT pg_sleep(0.2); SELECT import_reviewed('reviewed:event-main','provider-a','event-1','2027-01-01','scheduled'); COMMIT;")));
  const count1=await value("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'mappings',(SELECT count(*) FROM external_mapping));");
  check('Six concurrent same-provider imports converge under unique constraints',concurrent.every(r=>r.canonical_id===base.canonical_id)&&count1.events===1&&count1.mappings===1,{clients:concurrent,counts:count1});
  const twoProvider=await Promise.all(['provider-b','provider-c'].map(p=>value(`BEGIN; SELECT pg_sleep(0.2); SELECT import_reviewed('reviewed:event-main','${p}','their-own-uid','2027-01-01','scheduled'); COMMIT;`)));
  const count2=await value("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'mappings',(SELECT count(*) FROM external_mapping));");
  check('Concurrent independent provider UIDs map to reviewed canonical identity',twoProvider.every(r=>r.canonical_id===base.canonical_id)&&count2.events===1&&count2.mappings===3,{clients:twoProvider,counts:count2});
  await sql("BEGIN; SELECT import_reviewed('reviewed:event-main','provider-a','event-1','2027-01-05','scheduled'); COMMIT;");
  const rescheduled=await value("SELECT json_build_object('id',id,'date',source_date,'state',state) FROM canonical_event WHERE identity_key='reviewed:event-main';");
  check('Reviewed reschedule changes date without creating event',rescheduled.id===base.canonical_id&&rescheduled.date==='2027-01-05',{row:rescheduled});
  await sql("BEGIN; SELECT import_reviewed('reviewed:event-main','provider-a','event-1','2027-01-05','cancelled'); COMMIT;");
  const cancelled=await value("SELECT json_build_object('id',id,'date',source_date,'state',state) FROM canonical_event WHERE identity_key='reviewed:event-main';");
  check('Cancellation preserves canonical ID and date',cancelled.id===base.canonical_id&&cancelled.state==='cancelled',{row:cancelled});
  const collision=await sql("BEGIN; SELECT import_reviewed('reviewed:event-collision','provider-a','event-1','2027-02-01','scheduled'); COMMIT;",false);
  const afterCollision=await value("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'collision_event_exists',EXISTS(SELECT 1 FROM canonical_event WHERE identity_key='reviewed:event-collision'),'mapping_preserved',EXISTS(SELECT 1 FROM external_mapping WHERE provider='provider-a' AND external_uid='event-1' AND canonical_id='00000000-0000-4000-8000-000000000001'));");
  check('Conflicting canonical mapping rolls back candidate event and preserves original',collision.code!==0&&collision.stderr.includes('canonical_mapping_collision')&&!afterCollision.collision_event_exists&&afterCollision.events===1&&afterCollision.mapping_preserved,{exit_code:collision.code,error:'canonical_mapping_collision',counts:afterCollision});
  const held=[];for(const expression of ["NULL,'provider-a','held-1'","'reviewed:event-pending','provider-a','held-2'","'not-reviewed','provider-a','held-3'","'reviewed:event-main','provider-a',NULL"]){held.push(await value(`BEGIN; SELECT import_reviewed(${expression},'2027-01-01','scheduled'); COMMIT;`));}
  const afterHolds=await value("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'mappings',(SELECT count(*) FROM external_mapping));");
  check('Missing/unreviewed identities and missing external UID hold without writes',held.every(r=>r.action==='hold')&&afterHolds.events===1&&afterHolds.mappings===3,{held,counts:afterHolds});
  for(const [key,uid] of [['reviewed:doubleheader-game-1','doubleheader-1'],['reviewed:doubleheader-game-2','doubleheader-2'],['reviewed:edition-parent','parent'],['reviewed:edition-indoor-child','indoor-child'],['reviewed:edition-outdoor-child','outdoor-child']])await sql(`BEGIN; SELECT import_reviewed('${key}','provider-a','${uid}','2027-03-01','scheduled'); COMMIT;`);
  const children=await value("SELECT json_agg(json_build_object('id',id,'key',identity_key,'parent_id',parent_id,'ruleset',ruleset) ORDER BY identity_key) FROM canonical_event WHERE identity_key<>'reviewed:event-main';");
  check('Reviewed doubleheader games and ruleset children remain distinct',children.length===5&&new Set(children.map(r=>r.id)).size===5&&children.filter(r=>r.parent_id==='00000000-0000-4000-8000-000000000006').length===2,{rows:children});
  evidence.final_counts=await value("SELECT json_build_object('events',(SELECT count(*) FROM canonical_event),'mappings',(SELECT count(*) FROM external_mapping),'reviewed_identities',(SELECT count(*) FROM reviewed_identity));");
  evidence.passed=true;
} catch(error) {evidence.passed=false;evidence.failure=String(error);process.exitCode=1;}
finally {
  if(created){
    evidence.cleanup.attempted=true;
    const stopped=await docker(['stop','--time','5',name]);
    evidence.cleanup.stop_exit_code=stopped.code;
    let inspected=await docker(['container','inspect',name]);
    if(inspected.code===0){const removed=await docker(['rm','--force',name]);evidence.cleanup.fallback_remove_exit_code=removed.code;inspected=await docker(['container','inspect',name]);}
    evidence.cleanup.confirmed=inspected.code!==0&&/No such (object|container)/i.test(inspected.stderr);
    if(!evidence.cleanup.confirmed){evidence.passed=false;evidence.failure='Own disposable container cleanup unconfirmed';process.exitCode=1;}
  }
  evidence.finished_at=new Date().toISOString();
  evidence.limitations=['Synthetic schema/function only; not production ingester or existing constraint validation.','Reviewed keys preassigned by hand; no fuzzy identity discovery or automatic cross-provider matching.','No source priority, stale revision ordering, unknown timezone, real provider completeness or authorization model tested.','Concurrency is bounded local clients, not sustained load or global exactly-once delivery.','No live-calendar objective completed.'];
  fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify({passed:evidence.passed,checks:evidence.checks.length,cleanup:evidence.cleanup,output,failure:evidence.failure}));
}
