import {captureUpload, syncJobs, updateJob, type DeviceFile, type SyncJob} from './device-library';
import {isReadableProject} from './project-validation';
import type {Novel} from './types';

const chunkSize=4*1024*1024;
const hashPattern=/^[0-9a-f]{64}$/;
type FileEntry={id:string; name:string; type:string; chunks:string[]};
type Manifest={version:1; projectId:string; content:string[]; files:FileEntry[]};
type CloudVersion={revision:number; updatedAt:string|number};
export type CloudStatus={
  quotaBytes:number;usedBytes:number;remainingBytes:number;historyBytes:number;warningPercent?:number;
  canRead:boolean;canWrite:boolean;canDelete:boolean;
  historyVersions?:number; syncIntervalSeconds?:number; paidThrough?:number; recoveryUntil?:number;
  prospectivePolicy?:string|null; scheduledCancelAt?:number|null;policyAcceptedAt?:number|null;
  noticeDeliveredAt?:number|null; deleteNotBefore?:number|null; policyOrderId?:string|null;
  projects:({projectId:string; title?:string;deleted?:boolean;createdAt?:string|null}&CloudVersion)[];
};
export const CLOUD_STATUS_REFRESH_MS=30_000;
let statusCache: {
  owner:string;
  pending?:Promise<CloudStatus>;
  confirmed?:{status:CloudStatus;checkedAt:number};
}|undefined;
const endpoint='/api/project-cloud';
function dateValid(input:unknown) {
  return (typeof input==='number' || typeof input==='string') && Number.isFinite(new Date(input).getTime());
}
class CloudFailure extends Error {
  constructor(message:string,readonly status:number,readonly code:string){super(message);}
}
async function call(owner:string,path:string,method='GET',body?:unknown){
  const headers=new Headers({'X-Draftopus-Account':owner});
  if(body!==undefined)headers.set('Content-Type',body instanceof Blob ? 'application/octet-stream' : 'application/json');
  const response=await fetch(endpoint+path,{method,headers,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(60000),
    body:body===undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body)});
  if(!response.ok) {
    const e=await response.json().catch(()=>({}));
    throw new CloudFailure(e.error || 'Draftopus Cloud could not complete this request.',response.status,e.code || '');
  }
  return response;
}
async function requestCloudStatus(owner:string, accountExport:boolean):Promise<CloudStatus>{
  const data=await (await call(owner,accountExport?'?download=account-deletion':'')).json();
  if(data.configured===false)throw new Error('Project synchronization is not available on this server yet.');
  if(!Array.isArray(data.projects)||![data.usedBytes,data.remainingBytes,data.quotaBytes].every(n=>Number.isSafeInteger(n)&&n>=0))
    throw new Error('Cloud storage usage could not be verified.');
  if(!Number.isSafeInteger(data.syncIntervalSeconds)||data.syncIntervalSeconds<5||data.syncIntervalSeconds>300)delete data.syncIntervalSeconds;
  return data;
}
export function cloudStatus(owner:string, accountExport=false):Promise<CloudStatus>{
  if(accountExport)return requestCloudStatus(owner,true);
  if(statusCache?.owner!==owner)statusCache={owner};
  const entry=statusCache;
  entry.pending??=requestCloudStatus(owner,false).then(status=>{
    entry.confirmed={status,checkedAt:Date.now()};
    return status;
  },error=>{
    entry.confirmed=undefined;
    throw error;
  }).finally(()=>{entry.pending=undefined;});
  return entry.pending;
}
export function readCloudStatus(owner:string):Promise<CloudStatus>{
  if(statusCache?.owner===owner){
    if(statusCache.pending)return statusCache.pending;
    const last=statusCache.confirmed;
    if(last&&Date.now()-last.checkedAt<CLOUD_STATUS_REFRESH_MS)return Promise.resolve(last.status);
  }
  return cloudStatus(owner);
}
export function cloudStatusRefreshDelay(owner:string){
  const last=statusCache?.owner===owner?statusCache.confirmed:undefined;
  return last?Math.max(0,last.checkedAt+CLOUD_STATUS_REFRESH_MS-Date.now()):CLOUD_STATUS_REFRESH_MS;
}
export function invalidateCloudStatus(owner:string){
  // Detach the previous entry so an in-flight read cannot refill this cache after a change.
  if(statusCache?.owner===owner)statusCache=undefined;
}
const projectPath=(projectId:string)=>'/projects/'+encodeURIComponent(projectId);
export const projectHistory=async(owner:string,projectId:string):Promise<CloudVersion[]>=>{
  const {versions}=await (await call(owner,projectPath(projectId)+'/history')).json();
  if(!Array.isArray(versions)||!versions.every(v=>Number.isSafeInteger(v.revision)&&v.revision>0&&dateValid(v.updatedAt)))throw new Error('Cloud history could not be read.');
  return versions;
};
export async function acknowledgeCloudRecoveryNotice(owner:string,orderId:string,paidThrough:number){
  await call(owner,'/recovery-notice','POST',{orderId,paidThrough});
  invalidateCloudStatus(owner);
}
export async function deleteCloudCopy(owner:string,projectId:string,revision:number){
  await call(owner,projectPath(projectId),'DELETE',{baseRevision:revision});
  invalidateCloudStatus(owner);
  await updateJob(owner,projectId,j=>j&&{...j,enabled:false,revision:revision+1,updatedAt:null,error:null,paused:false,writeId:null,novel:null,inFlight:undefined});
}
function awaitingSubscription(job:SyncJob|undefined){
  return job?.enabled && job.paused && !!job.writeId && (job.pauseCause==='subscription' ||
    // Older devices saved only the message from the write authorization failure.
    (job.pauseCause===undefined && (job.error==='Your account does not have access to this Cloud operation.' ||
      job.error==='An active Draftopus Cloud subscription is required to synchronize.')));
}
export async function resumeCloudSync(owner:string){
  const waiting=(await syncJobs(owner)).filter(awaitingSubscription);
  if(!waiting.length || !(await cloudStatus(owner).catch(()=>null))?.canWrite)return;
  for(const {projectId} of waiting){
    await updateJob(owner,projectId,job=>job && awaitingSubscription(job)
      ? {...job,paused:false,pauseCause:undefined,error:null}
      : job);
  }
}
async function digest(blob:Blob){
  const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function packProject(novel:Novel,files:DeviceFile[]){
  const blobs=new Map<string,Blob>();
  async function chunks(bytes:Blob){
    const refs:string[]=[];
    for(let i=0;i<bytes.size;i+=chunkSize){
      const part=bytes.slice(i,i+chunkSize),hash=await digest(part);
      refs.push(hash);blobs.set(hash,part);
    }
    return refs;
  }
  // Keep exact project JSON, including trash, unknown fields and original image bytes.
  // Isolate embedded media so typing earlier in a manuscript never shifts its chunk boundaries.
  const serialized=JSON.stringify(novel),content:string[]=[];
  let start=0;
  for(const match of serialized.matchAll(/data:[a-zA-Z0-9.+/-]+;base64,[a-zA-Z0-9+/=]+/g)){
    content.push(...await chunks(new Blob([serialized.slice(start,match.index)])),...await chunks(new Blob([match[0]])));
    start=match.index!+match[0].length;
  }
  content.push(...await chunks(new Blob([serialized.slice(start)])));
  const entries:FileEntry[]=[];
  for(const file of [...files].sort((a,b)=>a.id.localeCompare(b.id)))entries.push({id:file.id,name:file.name,type:file.blob.type,chunks:await chunks(file.blob)});
  const manifest:Manifest={version:1,projectId:novel.id,content,files:entries};
  const raw=new Blob([JSON.stringify(manifest)]);
  if(raw.size>chunkSize)throw new Error('This project has too many separate media references for a single Cloud version. Your local project is saved.');
  const manifestHash=await digest(raw);blobs.set(manifestHash,raw);
  return {blobs,manifestHash};
}
export async function restoreProject(owner:string,projectId:string,revision:number,accountExport=false){
  const query=accountExport?'?download=account-deletion':'';
  const version=await (await call(owner,projectPath(projectId)+'/revisions/'+revision+query)).json();
  if(version.revision!==revision||!dateValid(version.updatedAt)||!Array.isArray(version.blobs))throw new Error('The requested Cloud version is unavailable.');
  const sizes=new Map<string,number>();
  for(const entry of version.blobs){
    if(!hashPattern.test(entry.hash)||!Number.isSafeInteger(entry.size)||entry.size<=0||entry.size>chunkSize)throw new Error('Invalid Cloud file inventory.');
    sizes.set(entry.hash,entry.size);
  }
  const loaded=new Map<string,Blob>();
  async function blob(hash:string) {
    if(!sizes.has(hash))throw new Error('This version references a missing Cloud file.');
    const seen=loaded.get(hash);if(seen)return seen;
    const bytes=await (await call(owner,'/blobs/'+hash+query)).blob();
    if(bytes.size!==sizes.get(hash)||await digest(bytes)!==hash)throw new Error('A downloaded Cloud file failed verification.');
    loaded.set(hash,bytes);return bytes;
  }
  async function assembled(refs:string[],type=''){
    if(!Array.isArray(refs))throw new Error('Invalid Cloud file references.');
    const parts:Blob[]=[];for(const ref of refs)parts.push(await blob(ref));
    return new Blob(parts,{type});
  }
  const manifest:Manifest=JSON.parse(await (await blob(version.manifestHash)).text());
  if(manifest.version!==1||manifest.projectId!==projectId||!Array.isArray(manifest.files))throw new Error('This Cloud version cannot be restored.');
  const novel:Novel=JSON.parse(await (await assembled(manifest.content)).text());
  if(novel.id!==projectId||!isReadableProject(novel))throw new Error('This Cloud version contains an invalid project.');
  const files:DeviceFile[]=[];
  const ids=new Set<string>();
  for(const f of manifest.files){
    if(!f||typeof f.id!=='string'||ids.has(f.id)||typeof f.name!=='string'||typeof f.type!=='string')throw new Error('Invalid attachment in Cloud history.');
    ids.add(f.id);files.push({id:f.id,name:f.name,blob:await assembled(f.chunks,f.type)});
  }
  return {novel,files,updatedAt:version.updatedAt as string|number};
}
export async function uploadJob(job:SyncJob){
  if(!job.enabled||!job.novel||!job.writeId||job.paused)return;
  const {owner,projectId}=job;
  const attempt=await captureUpload(owner,projectId);
  if(!attempt)return;
  const {writeId}=attempt;
  const {blobs,manifestHash}=await packProject(attempt.novel,attempt.files);
  const path=projectPath(projectId);
  const data=await (await call(owner,path+'/prepare','POST',{writeId,title:attempt.novel.title,baseRevision:attempt.revision,manifestHash,blobs:[...blobs].map(([hash,blob])=>({hash,size:blob.size}))})).json();
  let receipt=data;
  if(data.revision===undefined||data.revision===null){
    if(data.writeId!==writeId||!Array.isArray(data.missing))throw new Error('Cloud did not confirm this upload reservation.');
    for(const hash of data.missing){
      const part=blobs.get(hash);
      if(!part)throw new Error('Cloud requested an unrecognized file.');
      await call(owner,'/uploads/'+writeId+'/'+hash,'PUT',part);
    }
    if(!(await syncJobs(owner)).some(j=>j.projectId===projectId&&j.enabled&&j.inFlight?.writeId===writeId))return;
    receipt=await (await call(owner,path+'/commit','POST',{writeId})).json();
  }
  if(receipt.revision!==attempt.revision+1||!dateValid(receipt.updatedAt))throw new Error('Cloud did not confirm this project revision.');
  invalidateCloudStatus(owner);
  await updateJob(owner,projectId,j=>{
    if(!j||j.revision!==attempt.revision||j.inFlight?.writeId!==writeId)return j;
    return {...j,revision:receipt.revision,updatedAt:receipt.updatedAt,inFlight:undefined,error:null,paused:false,pauseCause:undefined,
      ...(j.writeId===writeId?{writeId:null,novel:null}:{})};
  });
}
const pumping=new Map<string,Promise<void>>();
export function drainSync(owner:string){
  const active=pumping.get(owner);if(active)return active;
  const work=(async()=>{
    for(const job of await syncJobs(owner)){
      if(!job.enabled||!job.writeId||job.paused)continue;
      try{await uploadJob(job);}
      catch(e){
        const status=e instanceof CloudFailure?e.status:0;
        const text=e instanceof Error?e.message:'Cloud is unavailable.';
        const transient=e instanceof CloudFailure&&['busy','reservation_expired','incomplete'].includes(e.code);
        const paused=!transient&&[400,401,403,404,409,413,422].includes(status);
        const awaitingCloud=e instanceof CloudFailure && e.code==='subscription_required' && status===403;
        await updateJob(owner,job.projectId,j=>j?.enabled&&(j.writeId===job.writeId||j.inFlight?.writeId===job.inFlight?.writeId)?{...j,error:text,
          paused,pauseCause:paused?(awaitingCloud?'subscription':'other'):undefined,
          inFlight:paused&&!awaitingCloud?undefined:j.inFlight}:j);
      }
    }
  })().finally(()=>pumping.delete(owner));
  pumping.set(owner,work);return work;
}
