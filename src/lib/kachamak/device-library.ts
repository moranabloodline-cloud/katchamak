import type { Novel } from './types';
import type { Collection } from './collections-store';
import type { EditorAppearance } from './page-format';

export type DeviceSnapshot = { novels: Novel[]; collections: Collection[]; editorAppearance?:EditorAppearance };
export type DeviceLibrary = { owner: string; revision: number; snapshot: DeviceSnapshot; legacyFiles: string[] };
export type DeviceFile = { id: string; name: string; blob: Blob };
export type SyncJob = {
  owner: string; projectId: string; title: string; revision: number; updatedAt: string | number | null;
  enabled: boolean; writeId: string | null; novel: Novel | null; error: string | null; paused: boolean;
  pauseCause?: 'subscription' | 'other';
  localFingerprint?:string;
  inFlight?: {writeId:string; revision:number; novel:Novel; files:DeviceFile[]};
};
class LocalConflict extends Error {}
export { LocalConflict };

const stores = ['libraries','revisions','jobs','files'] as const;
type Store = typeof stores[number];
let database: Promise<IDBDatabase> | undefined;
function open() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('draftopus-account-library-v1', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('libraries', { keyPath: 'owner' });
      r.result.createObjectStore('revisions');
      r.result.createObjectStore('jobs', { keyPath: ['owner','projectId'] }).createIndex('owner','owner');
      r.result.createObjectStore('files', { keyPath: ['owner','projectId','id'] }).createIndex('project',['owner','projectId']);
    };
    r.onerror = () => reject(r.error);
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); database = undefined; }; resolve(db); };
  }).catch(e => { database = undefined; throw e; });
  return database;
}
const value = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
});
async function transact<T>(names: Store[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => Promise<T>) {
  const db = await open();
  const tx = db.transaction(names, mode);
  const done = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error || new Error('Device storage write interrupted.'));
  });
  // Consume even when a validation error aborts the transaction before an IDB request completes.
  void done.catch(() => {});
  try { const result = await fn(tx); await done; return result; }
  catch (error) { try { tx.abort(); } catch { /* Already aborted or committed. */ } throw error; }
}
export const deviceLibrary = (owner: string): Promise<DeviceLibrary | undefined> =>
  transact(['libraries'],'readonly',tx => value(tx.objectStore('libraries').get(owner)));
export const deviceRevision = (owner:string):Promise<number|undefined> =>
  transact(['revisions'],'readonly',tx=>value(tx.objectStore('revisions').get(owner)));
export async function initializeDevice(owner: string, snapshot: DeviceSnapshot) {
  return transact(['libraries','revisions'],'readwrite',async tx => {
    const store = tx.objectStore('libraries'), stored: DeviceLibrary | undefined = await value(store.get(owner));
    if (stored) return stored;
    const initial: DeviceLibrary = {owner, revision:0, snapshot, legacyFiles:snapshot.novels.map(n => n.id)};
    await value(store.add(initial));await value(tx.objectStore('revisions').put(0,owner));return initial;
  });
}
function pending(job: SyncJob, novel: Novel) {
  return {...job, title:novel.title, novel, writeId:crypto.randomUUID(), error:job.paused ? job.error : null};
}
export async function saveDevice(owner: string, revision: number, snapshot: DeviceSnapshot, extraFiles?: {
  projectId: string; files: DeviceFile[]; remote?: {revision:number;updatedAt:string|number};
}) {
  return transact(['libraries','revisions','jobs','files'],'readwrite',async tx => {
    const libs = tx.objectStore('libraries'), jobs = tx.objectStore('jobs');
    const prior: DeviceLibrary | undefined = await value(libs.get(owner));
    if (!prior || prior.revision !== revision) throw new LocalConflict('A newer library revision is available on this device.');
    const tracked: SyncJob[] = await value(jobs.index('owner').getAll(owner));
    for (const job of tracked) {
      if (!job.enabled) continue;
      const next = snapshot.novels.find(n=>n.id===job.projectId);
      const prev = prior.snapshot.novels.find(n=>n.id===job.projectId);
      if (!next) {
        // Local removal never requests a remote deletion. Keep the last Cloud revision.
        await value(jobs.put({...job,enabled:false,writeId:null,novel:null,inFlight:undefined}));
      } else if (JSON.stringify(prev) !== JSON.stringify(next)) await value(jobs.put(pending(job,next)));
    }
    if (extraFiles) {
      const projectId = extraFiles.projectId;
      for (const file of extraFiles.files) await value(tx.objectStore('files').add({...file, owner, projectId}));
      if (extraFiles.remote) {
        const novel = snapshot.novels.find(n => n.id === projectId);
        if (!novel || prior.snapshot.novels.some(n => n.id === projectId))
          throw new LocalConflict('A project with this ID is already on this device.');
        await value(jobs.put({owner,projectId,title:novel.title,...extraFiles.remote,enabled:true,
          writeId:null,novel:null,error:null,paused:false} satisfies SyncJob));
      }
    }
    const next = {...prior, revision:revision+1, snapshot}; await value(libs.put(next));
    await value(tx.objectStore('revisions').put(next.revision,owner));return next;
  });
}
export const deviceFiles = (owner:string, projectId:string):Promise<DeviceFile[]> =>
  transact(['files'],'readonly',tx=>value(tx.objectStore('files').index('project').getAll([owner,projectId])));
export const deviceFile = (owner:string,projectId:string,id:string):Promise<DeviceFile|undefined> =>
  transact(['files'],'readonly',tx=>value(tx.objectStore('files').get([owner,projectId,id])));
export async function storeDeviceFiles(owner:string, projectId:string, additions:DeviceFile[], imported=false) {
  return transact(['libraries','files','jobs'],'readwrite',async tx => {
    const libs=tx.objectStore('libraries'), lib:DeviceLibrary|undefined=await value(libs.get(owner));
    const novel=lib?.snapshot.novels.find(n=>n.id===projectId);
    if (lib && !novel) throw new Error('This local project is no longer available.');
    const fs=tx.objectStore('files');
    for(const file of additions) await value(fs.put({...file,owner,projectId}));
    if (imported && lib) await value(libs.put({...lib,legacyFiles:lib.legacyFiles.filter(id=>id!==projectId)}));
    const jobs=tx.objectStore('jobs'), job:SyncJob|undefined=await value(jobs.get([owner,projectId]));
    if (job?.enabled && (novel || job.novel)) await value(jobs.put(pending(job,(novel || job.novel)!)));
  });
}
export const syncJobs = (owner:string):Promise<SyncJob[]> =>
  transact(['jobs'],'readonly',tx=>value(tx.objectStore('jobs').index('owner').getAll(owner)));
export async function updateJob(owner:string, projectId:string, update:(previous:SyncJob|undefined)=>SyncJob|undefined) {
  return transact(['jobs'],'readwrite',async tx=>{
    const jobs=tx.objectStore('jobs'), previous=await value(jobs.get([owner,projectId]));
    const next=update(previous);
    if (next) await value(jobs.put(next));
    return next;
  });
}
export function enableSync(owner:string, novel:Novel, deletedRevision?:number,localFingerprint?:string) {
  return updateJob(owner,novel.id,prev=>pending({
    owner,projectId:novel.id,title:novel.title,revision:deletedRevision ?? prev?.revision ?? 0,updatedAt:prev?.updatedAt ?? null,
    enabled:true,writeId:null,error:null,paused:false,novel:null,
    localFingerprint,
    inFlight:deletedRevision===undefined?prev?.inFlight:undefined,
  },novel));
}
export function disableSync(owner:string, projectId:string) {
  return updateJob(owner,projectId,job=>job && {...job, enabled:false,writeId:null,novel:null,inFlight:undefined,error:null,paused:false});
}
export function captureUpload(owner:string, projectId:string){
  return transact(['jobs','files'],'readwrite',async tx=>{
    const jobs=tx.objectStore('jobs'),job:SyncJob|undefined=await value(jobs.get([owner,projectId]));
    if(!job?.enabled||!job.writeId||!job.novel||job.paused)return;
    if(job.inFlight)return job.inFlight;
    const files=await value(tx.objectStore('files').index('project').getAll([owner,projectId]));
    const inFlight={writeId:job.writeId,revision:job.revision,novel:job.novel,files};
    await value(jobs.put({...job,inFlight}));return inFlight;
  });
}
// Remote versions replace local data only if both the library and the clean project
// still match the values observed before downloading every referenced object.
export async function acceptRemote(owner:string, projectId:string, localRevision:number, base:number, version:number,
  updatedAt:string|number, novel:Novel, files:DeviceFile[], conflictCopyId?:string) {
  return transact(['libraries','revisions','jobs','files'],'readwrite',async tx=>{
    const libs=tx.objectStore('libraries'), jobs=tx.objectStore('jobs'), fs=tx.objectStore('files');
    const lib:DeviceLibrary|undefined=await value(libs.get(owner)), job:SyncJob|undefined=await value(jobs.get([owner,projectId]));
    const original=lib?.snapshot.novels.find(n=>n.id===projectId);
    if(!lib||!original||lib.revision!==localRevision||!job?.enabled||job.revision!==base)return;
    if(conflictCopyId ? !job.writeId||!job.paused : job.writeId)return;
    const novels=lib.snapshot.novels.map(n=>n.id===projectId?novel:n);
    if(conflictCopyId){
      novels.push({...original,id:conflictCopyId,title:original.title+' (Device copy)'});
      for(const entry of await value(fs.index('project').getAll([owner,projectId])))
        await value(fs.add({...entry,projectId:conflictCopyId}));
    }
    const keys=await value(fs.index('project').getAllKeys([owner,projectId]));
    for(const key of keys)await value(fs.delete(key));
    for(const file of files)await value(fs.add({...file,owner,projectId}));
    const next={...lib,revision:lib.revision+1,legacyFiles:lib.legacyFiles.filter(id=>id!==projectId),snapshot:{...lib.snapshot,novels}};
    await value(libs.put(next));await value(tx.objectStore('revisions').put(next.revision,owner));
    await value(jobs.put({...job,title:novel.title,revision:version,updatedAt,error:null,paused:false,writeId:null,novel:null,inFlight:undefined}));
    return next;
  });
}
