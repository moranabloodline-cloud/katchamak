import assert from 'node:assert/strict';
import {indexedDB, IDBObjectStore} from 'fake-indexeddb';
import {Window} from 'happy-dom';
import {newNovel} from '../src/lib/kachamak/seed.ts';
import {deviceLibrary,deviceFiles,syncJobs,updateJob} from '../src/lib/kachamak/device-library.ts';
import {drainSync,restoreProject} from '../src/lib/kachamak/project-sync.ts';

const dom=new Window({url:'https://isolated.invalid'});
globalThis.window=dom;globalThis.document=dom.document;globalThis.indexedDB=indexedDB;
const project=newNovel('Manuscript','Test writer');
project.sections.binder=[{id:'page',title:'Chapter one',content:'<p>Début.</p>',children:[],kind:'doc',synopsis:'Opening',notes:'',status:'',label:'',createdAt:10,updatedAt:10}];
project.gallery=[{kind:'image',id:'art',name:'Original',parentId:null,image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lC8AAAAASUVORK5CYII='}];
let user='writer-a',online=true,canWrite=true,failCommit=false, failUpload=false,limit=100000;
let remoteWrites=0,uploadCalls=0,accountReads=0;
const versions=[],blobs=new Map(),prepared=new Map();
const clock=()=>new Date().toISOString();
const reject=(status,code)=>Response.json({code,error:code},{status});
globalThis.fetch=async(input,init={})=>{
  if(!online)throw new TypeError('Offline test');
  const path=String(input),method=init.method||'GET',headers=new Headers(init.headers);
  if(path==='/api/account'){accountReads++;return Response.json({id:user,email:user+'@isolated.invalid',license:{active:true},libraryPersistence:'local'});}
  if(path.startsWith('/api/library')){
    assert.equal(headers.get('X-Katchamak-Account'),user);
    if(method!=='GET'){remoteWrites++;throw new Error('Local projects must not write to the old library endpoint.');}
    if(path.includes('/files/'))return Response.json({files:[]});
    return Response.json({revision:0,snapshot:{novels:user==='writer-a'?[project]:[],collections:[]}});
  }
  if(headers.get('X-Draftopus-Account')!==user)return reject(403,'account_changed');
  if(user!=='writer-a')return reject(403,'forbidden');
  const api=path.replace('/api/project-cloud','');
  if(!api)return Response.json({configured:true,canWrite,quotaBytes:limit,usedBytes:0,remainingBytes:limit,projects:versions.length?[{projectId:project.id,...versions.at(-1)}]:[]});
  if(method!=='GET'&&!canWrite)return reject(403,'forbidden');
  if(api.endsWith('/prepare')){
    const body=JSON.parse(init.body),done=versions.find(v=>v.writeId===body.writeId);
    if(done)return Response.json({...done,missing:[]});
    if(body.baseRevision!==versions.length)return reject(409,'conflict');
    if(body.blobs.reduce((sum,b)=>sum+b.size,0)>limit)return reject(413,'quota');
    prepared.set(body.writeId,body);
    return Response.json({writeId:body.writeId,missing:body.blobs.filter(b=>!blobs.has(b.hash)).map(b=>b.hash)});
  }
  if(api.startsWith('/uploads/')){
    if(failUpload){failUpload=false;throw new TypeError('Interrupted upload');}
    const hash=api.split('/').at(-1);blobs.set(hash,init.body);uploadCalls++;return Response.json({size:init.body.size});
  }
  if(api.endsWith('/commit')){
    const {writeId}=JSON.parse(init.body),p=prepared.get(writeId);
    const committed=versions.find(v=>v.writeId===writeId);if(committed)return Response.json(committed);
    assert.ok(p.blobs.every(b=>blobs.get(b.hash)?.size===b.size));
    const result={revision:versions.length+1,updatedAt:clock(),...p};
    versions.push(result);
    if(failCommit){failCommit=false;throw new TypeError('Lost acknowledgement');}
    return Response.json(result);
  }
  if(api.includes('/revisions/'))return Response.json(versions[Number(api.split('/').at(-1))-1]);
  if(api.startsWith('/blobs/'))return new Response(blobs.get(api.split('/').at(-1)));
  throw new Error('Unexpected test request '+path);
};
const bundle=await Bun.build({entrypoints:['tests/fixtures/local-recovery-window.ts'],target:'browser'});
assert.equal(bundle.success,true);
const code=await bundle.outputs[0].text();let tabCount=0;
async function tab(){
  const w=await import('data:text/javascript;base64,'+Buffer.from(code+'\n// tab '+(++tabCount)).toString('base64'));
  await w.initializeWebLibrary();return w;
}
const first=await tab();assert.ok(first.useWebLibrary.getState().onDevice);
const edit=(w,text)=>{w.useKachamak.setState({activeNovelId:project.id});w.useKachamak.getState().updateNode('binder','page',{content:text});};
online=false;edit(first,'<p>Saved offline.</p>');await first.saveWebLibrary();await first.exportPendingBackups();
assert.equal((await deviceLibrary(user)).snapshot.novels[0].sections.binder[0].content,'<p>Saved offline.</p>');
await assert.rejects(tab,/Offline/); // No offline unlock from a remembered ID.
online=true;const w=await tab();
assert.equal(w.useKachamak.getState().novels[0].sections.binder[0].content,'<p>Saved offline.</p>');
assert.deepEqual(await syncJobs(user),[]);assert.equal(remoteWrites,0);
const file=new File([new Uint8Array([0,1,2,3,255])],'map.dat',{type:'application/octet-stream'});
await w.projectAttachments(project.id);await w.addProjectAttachment(file,project.id);
assert.equal((await w.projectAttachments(project.id))[0].name,'map.dat');
const put=IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put=function(...args){if(this.name==='libraries')throw new DOMException('Device full','QuotaExceededError');return put.apply(this,args);};
edit(w,'<p>Device is full.</p>');await assert.rejects(()=>w.saveWebLibrary(),/Could not save on this device/);
assert.equal(w.useWebLibrary.getState().pending,true);
assert.equal((await deviceLibrary(user)).snapshot.novels[0].sections.binder[0].content,'<p>Saved offline.</p>');
IDBObjectStore.prototype.put=put;await w.saveWebLibrary();

failUpload=true;await w.selectCloudProject(project.id,true);assert.equal(versions.length,0);
const interrupted=(await syncJobs(user))[0];assert.ok(interrupted.inFlight?.writeId);assert.ok(interrupted.error);
const newTab=await tab();await drainSync(user); // A restart can retry the original reservation.
assert.equal(versions.length,1);assert.equal((await syncJobs(user))[0].revision,1);
const firstRecovery=await restoreProject(user,project.id,1);
assert.deepEqual(firstRecovery.novel.gallery,project.gallery);
assert.equal(firstRecovery.novel.sections.binder[0].content,'<p>Device is full.</p>');
assert.deepEqual(new Uint8Array(await firstRecovery.files[0].blob.arrayBuffer()),new Uint8Array([0,1,2,3,255]));
const oldAssetBlobs=new Set([...blobs.keys()]);
failCommit=true;edit(newTab,'<p>A revised chapter.</p>');await newTab.saveWebLibrary();await newTab.runProjectSync(true);
const written=versions.length;assert.ok(written>=2);
edit(newTab,'<p>Later.</p>');await newTab.saveWebLibrary();
await drainSync(user);await drainSync(user);assert.equal(versions.length,written+1);
assert.equal(versions.at(-1).baseRevision,written);
assert.ok(versions.at(-1).blobs.filter(b=>oldAssetBlobs.has(b.hash)).length>=2,'Unchanged file and image hashes were reused');
const recovered=await newTab.restoreCloudCopy(project.id,1);
assert.notEqual(recovered,project.id);
assert.equal(newTab.useKachamak.getState().novels.find(n=>n.id===recovered).sections.binder[0].content,'<p>Device is full.</p>');
assert.deepEqual(new Uint8Array(await (await deviceFiles(user,recovered))[0].blob.arrayBuffer()),new Uint8Array([0,1,2,3,255]));
limit=1;const beforeFull=versions.length;
edit(newTab,'<p>Local only, over quota.</p>');await newTab.saveWebLibrary();await drainSync(user);
assert.equal(versions.length,beforeFull);assert.equal((await syncJobs(user))[0].paused,true);await newTab.exportPendingBackups();
assert.equal((await restoreProject(user,project.id,1)).files.length,1);
limit=100000;
// Another device creates a newer head. Local work cannot replace it silently.
versions.push({...versions.at(-1),revision:versions.length+1,writeId:crypto.randomUUID(),updatedAt:clock()});
await newTab.selectCloudProject(project.id,true);
assert.match((await syncJobs(user))[0].error,/conflict/);
assert.equal((await deviceLibrary(user)).snapshot.novels[0].sections.binder[0].content,'<p>Local only, over quota.</p>');
await newTab.keepBothCloudVersions(project.id);
const kept=(await deviceLibrary(user)).snapshot.novels.find(n=>n.title.endsWith('(Device copy)'));
assert.equal(kept.sections.binder[0].content,'<p>Local only, over quota.</p>');
assert.equal((await deviceFiles(user,kept.id))[0].name,'map.dat');
assert.equal(newTab.useKachamak.getState().novels.find(n=>n.id===project.id).sections.binder[0].content,'<p>Later.</p>');
canWrite=false;await assert.rejects(()=>newTab.selectCloudProject(project.id,true),/subscription/);
await newTab.selectCloudProject(project.id,false);
assert.equal((await restoreProject(user,project.id,1)).novel.id,project.id);
user='writer-b';const b=await tab();assert.deepEqual(b.useKachamak.getState().novels,[]);assert.deepEqual(await syncJobs(user),[]);
await assert.rejects(()=>newTab.exportPendingBackups(),/account changed/);assert.equal(remoteWrites,0);assert.ok(accountReads>0&&uploadCalls>0);
await updateJob('writer-a',project.id,j=>j&&{...j,enabled:false});
console.log('Local persistence, attachment recovery, durable queue, acknowledged revisions, deduplication, quota, account isolation and device conflicts passed against IndexedDB and HTTP test doubles.');
