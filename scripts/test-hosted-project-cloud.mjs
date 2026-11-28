// Uses only a unique synthetic namespace and never provisions real accounts or subscriptions.
// Run interactively from the repository root. Paste a Cloud-only gateway key at the hidden prompt.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { tsImport } from 'tsx/esm/api';
import { projectCloudApi, readCloudCapacity, cloudCapacityCanSell, maintainProjectCloud } from './project-cloud-runtime.mjs';

const provider = process.env.SUPABASE_URL;
assert.ok(provider && new URL(provider).protocol==='https:', 'Set SUPABASE_URL for the approved test project.');
assert.ok(process.stdin.isTTY, 'This check requires a terminal for its protected prompt.');
process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');
console.log('Ready for protected Cloud gateway token.');
const key=await new Promise(resolve=>{
  let line='';
  function collect(part) {
    if(part.includes('\u0003')) process.exit(1);
    line+=part;
    if(!/[\r\n]/.test(line)) return;
    process.stdin.off('data',collect);process.stdin.pause();process.stdin.setRawMode(false);
    resolve(line.trim());line='';
  }
  process.stdin.on('data',collect);
});
assert.ok(/^dcw_[a-f0-9]{64}$/.test(key), 'Invalid Cloud-only token format.');
const env={SUPABASE_URL:provider,DRAFTOPUS_CLOUD_GATEWAY_KEY:key,DRAFTOPUS_CLOUD_STORAGE_ENABLED:'1',
  DRAFTOPUS_CLOUD_HISTORY_VERSIONS:'10',DRAFTOPUS_CLOUD_CAPACITY_BYTES:'1000000000'};
const nativeFetch=globalThis.fetch;
const site='https://synthetic.draftopus.invalid';
const owner={accountId:'qa-storage-'+randomUUID(),applicationAccess:true,cloudAccess:true};
const foreign={...owner,accountId:'qa-storage-'+randomUUID()};
const racing={...owner,accountId:'qa-storage-'+randomUUID()};
const edge=provider+'/functions/v1/draftopus-cloud';
const unauthorized=await nativeFetch(edge+'/rest/v1/rpc/draftopus_cloud_capacity',{method:'POST',body:'{}'});
assert.equal(unauthorized.status,401);
const probe=await nativeFetch(edge+'/rest/v1/rpc/draftopus_cloud_capacity',{
  method:'POST',headers:{'X-Draftopus-Cloud-Key':key,'Content-Type':'application/json'},body:'{}'
});
if(!probe.ok) {
  const e=await probe.json().catch(()=>({})); throw new Error('Hosted gateway response '+probe.status+' code '+String(e.code??'none'));
}
const initial=await readCloudCapacity(env);
if(process.argv.includes('--maintenance-only')){
  const result=await maintainProjectCloud(env);
  const after=await readCloudCapacity(env);
  console.log(JSON.stringify({processed:result.processed,physicalObjects:after.cloudObjects,physicalBytes:after.cloudBytes,
    pendingUploads:after.pendingUploads,garbageObjects:after.garbageObjects}));
  process.exit(0);
}
assert.equal(await cloudCapacityCanSell(env),false);
console.log('Verified protected provider gateway, real provider aggregate and Free-plan sales guard.');
let access=owner,quota=10_000_000_000;
globalThis.fetch=async (url,options)=>{
  if(typeof url==='string' && url.startsWith('/api/project-cloud/')) {
    const headers=new Headers(options.headers);headers.set('Origin',site);
    return projectCloudApi(new Request(site+url,{...options,headers}),env,access);
  }
  if(url===edge+'/rest/v1/rpc/draftopus_cloud_op'){
    const args=JSON.parse(options.body);
    if(args.params?.quotaBytes && (args.owner_id===racing.accountId || (args.owner_id===owner.accountId && quota!==10_000_000_000))){
      args.params.quotaBytes=args.owner_id===racing.accountId?2250:quota;options={...options,body:JSON.stringify(args)};
    }
  }
  const response=await nativeFetch(url,options);
  if(!response.ok && String(url).startsWith(edge+'/rest/v1/rpc/')){
    const data=await response.clone().json().catch(()=>({}));
    if(data.code!=='P0001') console.warn('Provider operation failed',response.status,String(data.code??'unknown'),String(data.message??'').slice(0,240));
  }
  return response;
};
function call(path,method='GET',body,actor=owner) {
  const binary=body instanceof Blob;
  return projectCloudApi(new Request(site+'/api/project-cloud'+path,{
    method,headers:{Origin:site,'X-Draftopus-Account':actor.accountId,'Content-Type':binary?'application/octet-stream':'application/json'},
    body:body===undefined?undefined:binary?body:JSON.stringify(body)
  }),env,actor);
}
async function ok(...args) {
  const r=await call(...args), data=await r.json();
  assert.equal(r.status,200,'Unexpected Cloud response '+r.status+' '+String(data.code??'unknown')+' at '+args[0]);
  return data;
}
const {newNovel}=await tsImport('../src/lib/kachamak/seed.ts',import.meta.url);
const {packProject,restoreProject}=await tsImport('../src/lib/kachamak/project-sync.ts',import.meta.url);
const {isUsableBackup}=await tsImport('../src/lib/kachamak/store.ts',import.meta.url);
const novel=newNovel('Hosted synthetic recovery','Test Author');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwdW0HAAG0AQIxPO6aAAAAAElFTkSuQmCC','base64');
novel.cover.image='data:image/png;base64,'+png.toString('base64');
novel.sections.binder=[{id:'opening',kind:'doc',title:'A tide',synopsis:'A synthetic scene',content:'<p>A small wave.</p>',
  notes:'A test note',status:'First Draft',label:'',children:[],createdAt:1,updatedAt:2}];
const attachment='Isolated tide research.\n';
const files=[{id:'map',name:'map.png',blob:new Blob([png],{type:'image/png'})},
  {id:'research',name:'research.txt',blob:new Blob([attachment],{type:'text/plain'})}];
const path='/projects/'+encodeURIComponent(novel.id);
let revision=0;
let raceWinner=null;
function prepareArgs(packed,baseRevision) {
  return {writeId:randomUUID(),baseRevision,title:novel.title,manifestHash:packed.manifestHash,
    blobs:[...packed.blobs].map(([hash,blob])=>({hash,size:blob.size}))};
}
try {
  const packed=await packProject(novel,files), first=prepareArgs(packed,0);
  const concurrent=prepareArgs(packed,0);
  const raced=await Promise.all([first,concurrent].map(tx=>call(path+'/prepare','POST',tx)));
  assert.deepEqual(raced.map(r=>r.status).sort(),[200,409]);
  const winner=raced[0].ok?first:concurrent;
  const prepared=await raced.find(r=>r.ok).json();
  assert.equal((await (await call(path+'/commit','POST',winner)).json()).code,'incomplete');
  for(const hash of prepared.missing) await ok('/uploads/'+winner.writeId+'/'+hash,'PUT',packed.blobs.get(hash));
  revision=(await ok(path+'/commit','POST',winner)).revision;assert.equal(revision,1);
  assert.equal((await ok(path+'/commit','POST',winner)).revision,1);
  assert.equal((await call(path+'/revisions/1','GET',undefined,foreign)).status,404);
  console.log('Saved first version with image and attachment. Verified interrupted retry, idempotent commit, concurrent write rejection and separate account isolation.');
  novel.sections.binder[0].content='<p>The tide is turning.</p>';
  const next=await packProject(novel,files), stale=prepareArgs(next,0), second=prepareArgs(next,1);
  assert.equal((await (await call(path+'/prepare','POST',stale)).json()).code,'conflict');
  const changes=await ok(path+'/prepare','POST',second);
  assert.ok(changes.missing.length<next.blobs.size);
  for(const hash of changes.missing) await ok('/uploads/'+second.writeId+'/'+hash,'PUT',next.blobs.get(hash));
  revision=(await ok(path+'/commit','POST',second)).revision;assert.equal(revision,2);
  const status=await ok('');
  assert.equal(status.quotaBytes,10_000_000_000);quota=status.usedBytes;
  const extra=newNovel('Quota boundary','Test'), extraPack=await packProject(extra,[]);
  assert.equal((await (await call('/projects/'+extra.id+'/prepare','POST',prepareArgs(extraPack,0))).json()).code,'quota');
  access={...owner,cloudAccess:false,recoveryAccess:true};
  assert.equal((await call(path+'/prepare','POST',second,access)).status,403);
  assert.deepEqual((await ok(path+'/history','GET',undefined,access)).versions.map(v=>v.revision),[2,1]);
  for(const [version,expected] of [[1,'<p>A small wave.</p>'],[2,'<p>The tide is turning.</p>']]){
    const restored=await restoreProject(owner.accountId,novel.id,version);
    assert.ok(isUsableBackup(restored.novel));
    assert.equal(restored.novel.sections.binder[0].content,expected);
    assert.equal(restored.novel.cover.image,novel.cover.image);
    assert.deepEqual(Buffer.from(await restored.files.find(f=>f.id==='map').blob.arrayBuffer()),png);
    assert.equal(await restored.files.find(f=>f.id==='research').blob.text(),attachment);
  }
  console.log(JSON.stringify({revisions:2,quotaBytes:status.quotaBytes,verifiedAtSmallerBoundary:quota,
    currentAndHistoricalRestore:true,postExpiryReadAndExport:true,filesRestored:['map.png','research.txt']}));
  // Each of these fits individually into the synthetic account's allowance; together they do not.
  const contenders=await Promise.all(['A','B'].map(async title=>{
    const project=newNovel('Concurrent '+title,'Test');
    project.premise=title.repeat(500);
    const data=await packProject(project,[]);
    return {path:'/projects/'+project.id,data,tx:prepareArgs(data,0)};
  }));
  assert.ok(contenders.every(c=>c.tx.blobs.reduce((sum,b)=>sum+b.size,0)<2250));
  const reservation=await Promise.all(contenders.map(c=>call(c.path+'/prepare','POST',c.tx,racing)));
  assert.deepEqual(reservation.map(r=>r.status).sort(),[200,409]);
  const i=reservation[0].ok?0:1;
  const c=contenders[i], misses=await reservation[i].json();
  for(const hash of misses.missing)await ok('/uploads/'+c.tx.writeId+'/'+hash,'PUT',c.data.blobs.get(hash),racing);
  assert.equal((await ok(c.path+'/commit','POST',c.tx,racing)).revision,1);
  raceWinner=c.path;
  const loser=contenders[1-i];
  assert.equal((await (await call(loser.path+'/prepare','POST',loser.tx,racing)).json()).code,'quota');
  console.log('Two projects raced against the same hosted account quota. One committed, the second was denied.');
} finally {
  if(raceWinner) await ok(raceWinner,'DELETE',{baseRevision:1},racing);
  if(revision) await ok(path,'DELETE',{baseRevision:revision},{...owner,cloudAccess:false,recoveryAccess:true});
  if(initial.garbageObjects===0 && initial.pendingUploads===0) {
    await maintainProjectCloud(env);
  }
  globalThis.fetch=nativeFetch;
}
const end=await readCloudCapacity(env);
console.log(JSON.stringify({finalPhysicalObjects:end.cloudObjects,initialPhysicalObjects:initial.cloudObjects,
  finalPhysicalBytes:end.cloudBytes,initialPhysicalBytes:initial.cloudBytes,meteredBytes:end.projectDownloads30d}));
