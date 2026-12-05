import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import net from 'node:net';
import {projectCloudApi,maintainProjectCloud,projectCloudUsage,readCloudCapacity,cloudCapacityCanSell} from '../scripts/project-cloud-runtime.mjs';

const site = 'https://workspace.invalid';
const owner = {accountId:'legacy-account',applicationAccess:true,cloudAccess:true,recoveryAccess:true};
const env = {SUPABASE_URL:'https://storage.invalid',DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',
  DRAFTOPUS_CLOUD_SERVICE_KEY:'sb_secret_test',DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'3'};
function request(path,method='GET',body,account=owner,headers={}) {
  const options = {method,headers:{Origin:site,'X-Draftopus-Account':account.accountId,...headers}};
  if (body!==undefined) options.body = body instanceof Uint8Array ? body : JSON.stringify(body);
  return new Request(site+'/api/project-cloud'+path,options);
}
test('Cloud requires a verified account and write permission, including from stale tabs',async()=>{
  assert.equal((await projectCloudApi(request(''),env,null)).status,401);
  const expired=await projectCloudApi(request('/projects/book/prepare','POST',{}),env,{...owner,cloudAccess:false});
  assert.equal(expired.status,403);
  assert.equal((await expired.json()).code,'subscription_required');
  const withoutLicense=await projectCloudApi(request('/projects/book/prepare','POST',{}),env,{...owner,applicationAccess:false,cloudAccess:false});
  assert.equal((await withoutLicense.json()).code,'forbidden');
  assert.equal((await projectCloudApi(request('/projects/book/prepare','POST',{},owner,{'X-Draftopus-Account':'previous'}),env,owner)).status,403);
  assert.equal((await projectCloudApi(request('/projects/book/prepare','POST',{},owner,{Origin:'https://elsewhere.invalid'}),env,owner)).status,403);
  const state=await (await projectCloudApi(request(''),{},owner)).json();
  assert.equal(state.configured,false); assert.equal(state.canWrite,false);
});

test('Sales and operator warnings account for recent growth and historical overhead',async t=>{
  const readings={storageBytes:20_000_000_000,versionBytes:8_000_000_000,currentBytes:7_000_000_000,
    previousDayStorageBytes:19_000_000_000,projectDownloads30d:0};
  t.mock.method(globalThis,'fetch',async()=>Response.json(readings));
  const pro={...env,DRAFTOPUS_CLOUD_CAPACITY_BYTES:'100000000000'};
  assert.equal(await cloudCapacityCanSell(pro),true);
  readings.previousDayStorageBytes=9_000_000_000;
  assert.equal((await readCloudCapacity(pro)).growthWarning,true);
  assert.equal(await cloudCapacityCanSell(pro),false);
  readings.previousDayStorageBytes=null;
  readings.storageBytes=35_000_000_000;readings.versionBytes=33_000_000_000;
  assert.equal((await readCloudCapacity(pro)).historyWarning,true);
  assert.equal(await cloudCapacityCanSell(pro),false);
});

// Set this path to an isolated npm prefix containing embedded-postgres@17.12.0-beta.19.
// Real PostgreSQL connections (including concurrent transactions); Storage HTTP is simulated in this test.
const pgPrefix=process.env.DRAFTOPUS_TEST_POSTGRES_PACKAGES;
test('Cloud migration, quota, ownership, immutable content, recovery, expiry and physical cleanup',
  {skip:!pgPrefix,timeout:180_000},async t=>{
  const {default:EmbeddedPostgres}=await import(pathToFileURL(join(pgPrefix,'node_modules/embedded-postgres/dist/index.js')));
  const listener=net.createServer(); await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
  const {port}=listener.address(); await new Promise(resolve=>listener.close(resolve));
  const pg=new EmbeddedPostgres({databaseDir:await mkdtemp(join(tmpdir(),'draftopus-project-cloud-')),port,
    user:'postgres',password:randomUUID(),persistent:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{},
    postgresFlags:['-c','listen_addresses=127.0.0.1','-c','unix_socket_directories=']});
  await pg.initialise(); await pg.start(); t.after(()=>pg.stop());
  async function query(sql,values=[],role='postgres') {
    const c=pg.getPgClient(); await c.connect();
    try { if(role!=='postgres') await c.query('set role '+role); return await c.query(sql,values); } finally {await c.end();}
  }
  await query(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean);
    create table storage.objects(bucket_id text,name text primary key,owner_id text,metadata jsonb,created_at timestamptz default now(),body bytea);
    alter table storage.objects enable row level security;
    create policy other_bucket on storage.objects to anon,authenticated using(true) with check(true);
    grant usage on schema storage to anon,authenticated,service_role;
    grant select,insert,update,delete on storage.objects to anon,authenticated,service_role;`);
  const migration=await readFile(new URL('../supabase/migrations/20261128184402_draftopus_project_cloud.sql',import.meta.url),'utf8');
  await query("insert into storage.buckets values('draftopus-project-cloud','unrelated-existing-fixture',false)");
  await assert.rejects(query(migration),/already belongs to another installation/);
  assert.equal((await query("select name from storage.buckets")).rows[0].name,'unrelated-existing-fixture');
  await query("delete from storage.buckets where name='unrelated-existing-fixture'");
  await query(migration); await query(migration);
  const capacityMigration=await readFile(new URL('../supabase/migrations/20261128195341_draftopus_cloud_capacity.sql',import.meta.url),'utf8');
  await query(capacityMigration); await query(capacityMigration);
  const ownerMigration=await readFile(new URL('../supabase/migrations/20261128200218_draftopus_qualify_storage_owner.sql',import.meta.url),'utf8');
  await query(ownerMigration); await query(ownerMigration);
  const createdMigration=await readFile(new URL('../supabase/migrations/20261128200759_draftopus_project_creation_marker.sql',import.meta.url),'utf8');
  await query("insert into draftopus_cloud.owners(account) values ('old-fixture')");
  await query("insert into draftopus_cloud.projects(account,project) values('old-fixture','old')");
  await query(createdMigration); await query(createdMigration);
  assert.equal((await query("select created_at from draftopus_cloud.projects where account='old-fixture'")).rows[0].created_at,null);
  await assert.rejects(query("update draftopus_cloud.projects set created_at=now() where account='old-fixture'"),/cannot be changed/);
  await assert.rejects(query("select public.draftopus_cloud_op('user-a','status','{}')",[],'authenticated'),/permission denied/i);
  await assert.rejects(query("insert into storage.objects(bucket_id,name) values('draftopus-project-cloud','x')",[],'authenticated'),/row-level security/i);
  const allowance=1100;
  const recoveryOwner={...owner,accountId:'real-reference-project'};
  const quotaOwner={...owner,accountId:'exact-quota-fixture'};
  const oldFetch=globalThis.fetch; t.after(()=>{globalThis.fetch=oldFetch;});
  globalThis.fetch=async(url,options)=>{
    if(typeof url==='string' && url.startsWith('/api/project-cloud/')){
      const headers=new Headers(options.headers);headers.set('Origin',site);
      return projectCloudApi(new Request(site+url,{...options,headers}),env,recoveryOwner);
    }
    const parsed=new URL(url); assert.equal(parsed.hostname,'storage.invalid');
    assert.equal(options.redirect,'manual','Private service requests must use the Workers redirect policy');
    assert.equal(options.headers.apikey,'sb_secret_test');
    if(parsed.pathname.startsWith('/rest/v1/rpc/')){
      const args=JSON.parse(options.body);
      if(args.params?.quotaBytes && args.owner_id!==quotaOwner.accountId)
        args.params.quotaBytes=args.owner_id===recoveryOwner.accountId?16_384:allowance;
      try {
        if(parsed.pathname.endsWith('_metric')){
          await query('select public.draftopus_cloud_metric($1)',[args.downloaded],'service_role');
          return new Response(null,{status:204});
        }
        if(parsed.pathname.endsWith('_capacity')) return Response.json((await query('select public.draftopus_cloud_capacity() as s',[],'service_role')).rows[0].s);
        const result=parsed.pathname.endsWith('maintenance')
          ? await query('select public.draftopus_cloud_maintenance($1) as payload',[args.acknowledged],'service_role')
          : await query('select public.draftopus_cloud_op($1,$2,$3) as payload',[args.owner_id,args.operation,args.params],'service_role');
        return Response.json(result.rows[0].payload);
      } catch(error) {return Response.json({message:error.message},{status:400});}
    }
    const path=parsed.pathname.split('draftopus-project-cloud/')[1];
    if(options.method==='DELETE') {
      await query('delete from storage.objects where name=any($1)',[JSON.parse(options.body).prefixes]);
      return Response.json([]);
    }
    if(options.method==='POST') {
      const result=await query("insert into storage.objects(bucket_id,name,metadata,body) values('draftopus-project-cloud',$1,$2,$3) on conflict do nothing",
        [path,{size:options.body.length},Buffer.from(options.body)]);
      return result.rowCount ? Response.json({}) : Response.json({code:'ResourceAlreadyExists'},{status:409});
    }
    const row=(await query('select body from storage.objects where name=$1',[path])).rows[0];
    return row ? new Response(row.body) : new Response('',{status:404});
  };
  const input=(str)=>new TextEncoder().encode(str);
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  const image=Uint8Array.of(137,80,78,71,13,10,26,10,102,64);
  const content1=input(JSON.stringify({id:'book',title:'The tide',nodes:[{title:'Manuscript',content:'The first version'}],cover:'cover'}));
  const content2=input(JSON.stringify({id:'book',title:'The tide',nodes:[{title:'Manuscript',content:'The second version'}],cover:'cover'}));
  function root(projectId,content,withCover=false){
    return input(JSON.stringify({version:1,projectId,content:[digest(content)],files:withCover
      ?[{id:'cover',name:'cover.png',type:'image/png',chunks:[digest(image)]}]:[]}));
  }
  const manifest1=root('book',content1,true),manifest2=root('book',content2,true);
  const transaction=(baseRevision,manifest,assets=[])=>({baseRevision,writeId:randomUUID(),title:'The tide',manifestHash:digest(manifest),
    blobs:[manifest,...assets].map(bytes=>({hash:digest(bytes),size:bytes.length}))});
  const call=(p,m='GET',b,a=owner)=>projectCloudApi(request(p,m,b,a),env,a);
  async function ok(...args) {
    const response=await call(...args); const body=await response.json(); assert.equal(response.status,200,JSON.stringify(body)); return body;
  }
  const first=transaction(0,manifest1,[content1,image]);
  const other=transaction(0,manifest1,[content1,image]);
  const pair=await Promise.all([first,other].map(tx=>call('/projects/book/prepare','POST',tx)));
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]); const winner=pair[0].ok?first:other;
  assert.equal((await (await call('/projects/book/commit','POST',winner)).json()).code,'incomplete');
  assert.equal((await call('/uploads/'+winner.writeId+'/'+digest(image),'PUT',Uint8Array.from(image,()=>9))).status,400);
  for(const bytes of [manifest1,content1,image]) await ok('/uploads/'+winner.writeId+'/'+digest(bytes),'PUT',bytes);
  const metadataPath=(await query('select object_path from draftopus_cloud.chunks where account=$1 and hash=$2',
    [owner.accountId,digest(image)])).rows[0].object_path;
  await query('update storage.objects set metadata=$2 where name=$1',[metadataPath,{size:0}]);
  assert.equal((await (await call('/projects/book/commit','POST',winner)).json()).code,'incomplete');
  await query('update storage.objects set metadata=$2 where name=$1',[metadataPath,{size:image.length}]);
  assert.equal((await ok('/projects/book/commit','POST',winner)).revision,1);
  assert.equal((await ok('/projects/book/commit','POST',winner)).revision,1);
  let state=await ok(''); assert.equal(state.usedBytes,manifest1.length+content1.length+image.length);
  const intruder={...owner,accountId:'different'};
  assert.equal((await call('/blobs/'+digest(image),'GET',undefined,intruder)).status,404);
  assert.equal((await call('/projects/book/revisions/1','GET',undefined,intruder)).status,404);
  const second=transaction(1,manifest2,[image,content2]); assert.deepEqual((await ok('/projects/book/prepare','POST',second)).missing.sort(),[digest(manifest2),digest(content2)].sort());
  assert.equal((await ok('/projects/book/revisions/1')).revision,1);
  for(const bytes of [manifest2,content2]) await ok('/uploads/'+second.writeId+'/'+digest(bytes),'PUT',bytes);
  await ok('/projects/book/commit','POST',second);
  assert.equal((await ok('/projects/book/prepare','POST',second)).revision,2);
  assert.equal((await (await call('/projects/book/prepare','POST',{...winner,writeId:randomUUID()})).json()).code,'conflict');
  state=await ok(''); assert.equal(state.usedBytes,manifest2.length+content2.length+image.length); assert.equal(state.historyBytes,manifest1.length+content1.length);
  const fill=new Uint8Array(allowance-state.usedBytes-root('second',input('x')).length);
  const lastRoot=root('second',fill);
  const last=transaction(0,lastRoot,[fill]); await ok('/projects/second/prepare','POST',last);
  for(const bytes of [lastRoot,fill]) await ok('/uploads/'+last.writeId+'/'+digest(bytes),'PUT',bytes);
  await ok('/projects/second/commit','POST',last);
  assert.equal((await ok('')).usedBytes,allowance);
  assert.equal((await (await call('/projects/third/prepare','POST',transaction(0,input('full')))).json()).code,'quota');
  const old=await ok('/projects/book/revisions/1'); const index=JSON.parse(await (await call('/blobs/'+old.manifestHash)).text());
  const recovered=JSON.parse(await (await call('/blobs/'+index.content[0])).text());
  assert.equal(recovered.nodes[0].content,'The first version');
  const cover=index.files.find(f=>f.id===recovered.cover);
  assert.deepEqual(new Uint8Array(await (await call('/blobs/'+cover.chunks[0])).arrayBuffer()),image);
  const expired={...owner,cloudAccess:false};
  assert.equal((await call('/projects/book/prepare','POST',second,expired)).status,403);
  assert.equal((await ok('/projects/book/history','GET',undefined,expired)).versions.length,2);
  await ok('/projects/second','DELETE',{baseRevision:1},expired); assert.ok((await ok('')).usedBytes<allowance);
  const abandon=transaction(0,input('incomplete')); await ok('/projects/third/prepare','POST',abandon);
  await ok('/uploads/'+abandon.writeId+'/'+abandon.manifestHash,'PUT',input('incomplete'));
  await query("update draftopus_cloud.pending set expires=now()-interval '1 hour' where account=$1",[owner.accountId]);
  await maintainProjectCloud(env);
  assert.equal((await readCloudCapacity(env)).configured,true);
  assert.equal(await cloudCapacityCanSell(env),false);
  assert.equal(await cloudCapacityCanSell({...env,DRAFTOPUS_CLOUD_CAPACITY_BYTES:'100000000000'}),true);
  assert.equal((await query('select count(*)::int n from storage.objects')).rows[0].n,5);
  const brokenRoot=root('third',content1,true);
  const broken=transaction(0,brokenRoot,[content1]);
  assert.equal((await ok('/projects/third/prepare','POST',broken)).missing.length,1);
  await ok('/uploads/'+broken.writeId+'/'+digest(brokenRoot),'PUT',brokenRoot);
  assert.equal((await (await call('/projects/third/commit','POST',broken)).json()).code,'incomplete');
  assert.equal((await ok('')).projects.find(p=>p.projectId==='book').title,'The tide');
  const adminUsage=await projectCloudUsage(env,owner.accountId);
  assert.equal(adminUsage.projectCount,1); assert.equal(adminUsage.usedBytes,state.usedBytes);
  assert.deepEqual(Object.keys(adminUsage).sort(),['configured','usedBytes','historyBytes','projectCount','lastCommitAt'].sort());
  // Both different projects individually fit, but they must not concurrently overspend the same owner's quota.
  const racingOwner={...owner,accountId:'race-test'};
  const projects=['one','two'].map((id,i)=>{
    const content=new Uint8Array(700).fill(i+1); const manifest=root(id,content);
    return {id,content,manifest,tx:transaction(0,manifest,[content])};
  });
  const results=await Promise.all(projects.map(p=>call('/projects/'+p.id+'/prepare','POST',p.tx,racingOwner)));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const [won,lost]=results[0].ok?projects:projects.slice().reverse();
  for(const bytes of [won.content,won.manifest]) await ok('/uploads/'+won.tx.writeId+'/'+digest(bytes),'PUT',bytes,racingOwner);
  await ok('/projects/'+won.id+'/commit','POST',{writeId:won.tx.writeId},racingOwner);
  assert.equal((await (await call('/projects/'+lost.id+'/prepare','POST',lost.tx,racingOwner)).json()).code,'quota');
  // Replace a full-size project multiple times. Old content remains until the bounded history limit.
  for(let revision=1;revision<4;revision++){
    const text=input('revision '+revision);const manifest=root(won.id,text);const tx=transaction(revision,manifest,[text]);
    const path='/projects/'+won.id;
    await ok(path+'/prepare','POST',tx,racingOwner);
    for(const bytes of [manifest,text]) await ok('/uploads/'+tx.writeId+'/'+digest(bytes),'PUT',bytes,racingOwner);
    await ok(path+'/commit','POST',{writeId:tx.writeId},racingOwner);
  }
  assert.deepEqual((await ok('/projects/'+won.id+'/history','GET',undefined,racingOwner)).versions.map(v=>v.revision),[4,3,2]);
  // Run the application's own format, serializer, decoder and import validation through the same Worker and database.
  const {tsImport}=await import('tsx/esm/api');
  const {newNovel}=await tsImport('../src/lib/kachamak/seed.ts',import.meta.url);
  const {packProject,restoreProject}=await tsImport('../src/lib/kachamak/project-sync.ts',import.meta.url);
  const {useKachamak,isUsableBackup}=await tsImport('../src/lib/kachamak/store.ts',import.meta.url);
  const novel=newNovel('Recovery fixture','Test Author');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwdW0HAAG0AQIxPO6aAAAAAElFTkSuQmCC','base64');
  novel.cover.image='data:image/png;base64,'+png.toString('base64');
  novel.sections.binder=[{id:'opening',kind:'doc',title:'Opening',synopsis:'A coastal scene',content:'<p>Incoming tide.</p>',
    notes:'An author note',status:'First Draft',label:'',children:[],createdAt:1,updatedAt:2}];
  const files=[{id:'map',name:'coast.png',blob:new Blob([png],{type:'image/png'})}];
  for(let base=0;base<2;base++){
    const packed=await packProject(novel,files);const writeId=randomUUID();
    const path='/projects/'+encodeURIComponent(novel.id);
    const prep=await ok(path+'/prepare','POST',{writeId,baseRevision:base,title:novel.title,manifestHash:packed.manifestHash,
      blobs:[...packed.blobs].map(([hash,blob])=>({hash,size:blob.size}))},recoveryOwner);
    for(const hash of prep.missing) await ok('/uploads/'+writeId+'/'+hash,'PUT',new Uint8Array(await packed.blobs.get(hash).arrayBuffer()),recoveryOwner);
    await ok(path+'/commit','POST',{writeId},recoveryOwner);
    novel.sections.binder[0].content='<p>Edited after the first commit.</p>';
  }
  const project=await restoreProject(recoveryOwner.accountId,novel.id,1);
  assert.ok(isUsableBackup(project.novel));assert.equal(project.novel.sections.binder[0].content,'<p>Incoming tide.</p>');
  assert.equal(project.novel.cover.image,novel.cover.image);assert.equal(project.files[0].name,'coast.png');
  assert.deepEqual(Buffer.from(await project.files[0].blob.arrayBuffer()),png);
  // Agent updates use the same real PostgreSQL CAS gateway and preserve attachment chunks.
  const {readAgentProject,writeAgentProject}=await tsImport('../scripts/ai-project-storage.mjs',import.meta.url);
  const agentAccess={...recoveryOwner,libraryPersistence:'local'};
  const agentRequest=new Request(site+'/api/mcp');
  const base=await readAgentProject(agentRequest,env,agentAccess,novel.id,'cloud');
  assert.equal(base.revision,2);
  const revised=structuredClone(base.novel);revised.sections.binder[0].content='<p>Revised by an authorized agent.</p>';
  const agentWrite=randomUUID();
  const receipt=await writeAgentProject(agentRequest,env,agentAccess,base,revised,agentWrite,null,async()=>true);
  assert.equal(receipt.revision,3);
  assert.deepEqual(await writeAgentProject(agentRequest,env,agentAccess,base,revised,agentWrite,null,async()=>true),receipt);
  const afterAgent=await restoreProject(recoveryOwner.accountId,novel.id,3);
  assert.equal(afterAgent.novel.sections.binder[0].content,'<p>Revised by an authorized agent.</p>');
  assert.deepEqual(Buffer.from(await afterAgent.files[0].blob.arrayBuffer()),png);
  await assert.rejects(writeAgentProject(agentRequest,env,agentAccess,base,revised,randomUUID(),null,async()=>true),/newer project revision/);
  await assert.rejects(readAgentProject(agentRequest,env,{...agentAccess,accountId:'unrelated-agent-account'},novel.id,'cloud'),/active original project/);
  await assert.rejects(writeAgentProject(agentRequest,env,agentAccess,base,revised,randomUUID(),null,async()=>false),/no longer has access/);
  useKachamak.setState({novels:[project.novel],activeNovelId:project.novel.id});
  assert.equal(useKachamak.getState().novels.find(n=>n.id===useKachamak.getState().activeNovelId).title,'Recovery fixture');

  const deletionMigration=await readFile(new URL('../supabase/migrations/20261201180000_draftopus_account_deletion.sql',import.meta.url),'utf8');
  await query(deletionMigration);
  const legacyDeletionMigration=await readFile(new URL('../supabase/migrations/20261201180100_draftopus_admin_delete_legacy_accounts.sql',import.meta.url),'utf8');
  await query(legacyDeletionMigration);
  const erased='isolated-sites-subject-'+randomUUID(), retained=randomUUID();
  const before=await query('insert into draftopus_cloud.owners(account) values ($1),($2) returning account,folder',[erased,retained]);
  const pathFor=account=>before.rows.find(row=>row.account===account).folder+'/'+randomUUID();
  const deletedPath=pathFor(erased),latePath=pathFor(erased),retainedPath=pathFor(retained);
  await query("insert into draftopus_cloud.projects(account,project) values ($1,'book'),($2,'book')",[erased,retained]);
  await query("insert into storage.objects(bucket_id,name) values ('draftopus-project-cloud',$1),('draftopus-project-cloud',$2)",[deletedPath,retainedPath]);
  const erase=(freeze,role='service_role')=>query('select public.draftopus_erase_account($1,$2) as paths',[erased,freeze],role).then(r=>r.rows[0].paths);
  await assert.rejects(erase(true,'authenticated'),/permission denied/i);
  assert.deepEqual(await erase(true),[deletedPath]);
  assert.deepEqual(await erase(true),[deletedPath]);
  await assert.rejects(query("select public.draftopus_cloud_op($1,'prepare','{}')",[erased],'service_role'),/forbidden/i);
  await query("insert into storage.objects(bucket_id,name) values ('draftopus-project-cloud',$1)",[latePath]);
  assert.deepEqual((await erase(false)).sort(),[deletedPath,latePath].sort(),'Includes uncommitted uploads and late bytes.');
  await query("update draftopus_cloud.erased_owners set closed_at=now()-interval '1 hour' where account=$1",[erased]);
  const sweep=await query('select public.draftopus_erase_account(null,false) as paths',[],'service_role');
  assert.deepEqual(sweep.rows[0].paths.sort(),[deletedPath,latePath].sort());
  await query('delete from storage.objects where name=any($1)',[[deletedPath,latePath]]);
  assert.deepEqual(await erase(false),[]);
  assert.equal((await query('select account from draftopus_cloud.projects where account=any($1)',[[erased,retained]])).rows[0].account,retained);
  assert.equal((await query('select name from storage.objects where name=$1',[retainedPath])).rows[0].name,retainedPath);

  // Test the real allowance with a synthetic chunk catalog and no object uploads.
  const fullQuota=10_000_000_000, fullChunk=4*1024*1024;
  const blobs=Array.from({length:Math.ceil(fullQuota/fullChunk)},(_,i)=>({
    hash:i.toString(16).padStart(64,'0'),
    size:Math.min(fullChunk,fullQuota-i*fullChunk),
  }));
  const reservation={writeId:randomUUID(),baseRevision:0,title:'Exact quota',manifestHash:blobs[0].hash,blobs};
  const overQuota={...reservation,blobs:[...blobs.slice(0,-1),{...blobs.at(-1),size:blobs.at(-1).size+1}]};
  const quotaPath='/projects/quota-fixture/prepare';
  const rejected=await projectCloudApi(request(quotaPath,'POST',overQuota,quotaOwner),env,quotaOwner);
  assert.equal(rejected.status,413);
  assert.equal((await rejected.json()).code,'quota');
  assert.equal((await ok(quotaPath,'POST',reservation,quotaOwner)).missing.length,blobs.length);
});
