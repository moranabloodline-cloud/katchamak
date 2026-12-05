import {savedProject, cloudProject} from './project-api-keys.mjs';
import {projectCloudApi} from './project-cloud-runtime.mjs';
import {openStoredLibrary, savedLibraryKey} from './library-storage.mjs';
import {packProjectContent, cloudDigest} from '../src/lib/kachamak/project-pack.ts';
import {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';

export class AgentFault extends Error {
  constructor(code,message,status=400){super(message);this.code=code;this.status=status;}
}
export const fault=(code,message,status)=>{throw new AgentFault(code,message,status);};
export async function projectAccess(request,env,access,projectId,source){
  const result=await savedProject(request,env,access,projectId,source);
  if(!result.novel)fault('project_unavailable','Choose an active original project saved online.',403);
  return result;
}
export async function availableProjects(request,env,access){
  const projects=[];
  if(access.libraryPersistence==='legacy'){
    const prefix='accounts/'+await cloudDigest(new Blob([access.accountId]))+'/library/';
    const row=await env.DB.prepare('SELECT snapshot_key FROM cloud_libraries WHERE account_id=?').bind(access.accountId).first();
    if(row?.snapshot_key){
      const state=await openStoredLibrary(env.BUCKET,prefix,row.snapshot_key).state();
      for(const entry of state.projects)projects.push({id:entry.card.id,title:entry.card.title,source:'legacy'});
    }
  }
  if(access.cloudAccess){
    const response=await projectCloudApi(new Request(new URL('/api/project-cloud',request.url)),env,access);
    if(!response.ok)fault('storage_unavailable','Online projects could not be read. Try again.',503);
    for(const head of (await response.json()).projects??[])if(!head.deleted&&!projects.some(p=>p.id===head.projectId))
      projects.push({id:head.projectId,title:head.title,source:'cloud'});
  }
  // Project eligibility is checked again at consent and on every tool call.
  return projects;
}
export async function readAgentProject(request,env,access,projectId,source){
  await projectAccess(request,env,access,projectId,source);
  if(source==='cloud')return {...await cloudProject(request,env,access,projectId,true),source};
  const row=await env.DB.prepare('SELECT revision,snapshot_key FROM cloud_libraries WHERE account_id=?').bind(access.accountId).first();
  const prefix='accounts/'+await cloudDigest(new Blob([access.accountId]))+'/library/';
  if(!row?.snapshot_key||!savedLibraryKey(row.snapshot_key,prefix))fault('storage_unavailable','The saved project could not be read.',503);
  const storage=openStoredLibrary(env.BUCKET,prefix,row.snapshot_key);
  const novel=await storage.loadProject(projectId);
  if(!novel)fault('project_unavailable','This project is unavailable.',404);
  return {novel,revision:row.revision,pointer:row.snapshot_key,state:await storage.state(),source};
}
export async function writeAgentProject(request,env,access,base,next,writeId,libraryGateway,stillAuthorized,externalWrite){
  if(!validCloudLibrary({novels:[next],collections:[]}))fault('invalid_project','These changes fail Draftopus project validation. Nothing was saved.');
  if(base.source==='legacy'){
    // Existing CAS gateway retains library metadata, other projects, attachments and recovery.
    const body={revision:base.revision,writeId,upsert:[next],remove:[],
      collections:base.state.metadata.collections??[],editorAppearance:base.state.metadata.editorAppearance};
    if(!await stillAuthorized())fault('revoked','This connection no longer has access.',401);
    const response=await libraryGateway(new Request(new URL('/api/library',request.url),{method:'POST',headers:{
      Origin:new URL(request.url).origin,'X-Katchamak-Account':access.accountId,
      'Content-Type':'application/vnd.katchamak.projects+json',
    },body:JSON.stringify(body)}),env,access,externalWrite);
    const result=await response.json();
    if(!response.ok)fault(response.status===409?'revision_conflict':'save_failed',response.status===409?
      'A browser or another agent saved a newer version. Read the project again and reapply your intended change.':'Draftopus could not confirm this save. Retry the same requestId.',response.status);
    return {revision:result.revision};
  }
  const {blobs,manifestHash}=await packProjectContent(next,base.manifest.files);
  const catalog=new Map(base.blobs.map(entry=>[entry.hash,entry.size]));
  const needed=new Set(base.manifest.files.flatMap(file=>file.chunks));
  const inventory=[...blobs].map(([hash,blob])=>({hash,size:blob.size}));
  for(const hash of needed)if(!blobs.has(hash))inventory.push({hash,size:catalog.get(hash)});
  async function call(path,method,body){
    if(!await stillAuthorized())fault('revoked','This connection no longer has access.',401);
    const response=await projectCloudApi(new Request(new URL('/api/project-cloud'+path,request.url),{method,headers:{
      Origin:new URL(request.url).origin,'X-Draftopus-Account':access.accountId,
      'Content-Type':body instanceof Blob?'application/octet-stream':'application/json',
    },body:body instanceof Blob?body:JSON.stringify(body)}),env,access);
    const data=await response.json();
    if(!response.ok)fault(data.code==='conflict'?'revision_conflict':'save_failed',response.status===409?
      'A newer project revision exists. Read it before retrying with a new requestId.':'Cloud did not confirm this operation. Retry the same requestId.',response.status);
    return data;
  }
  const path='/projects/'+encodeURIComponent(next.id);
  const prepared=await call(path+'/prepare','POST',{writeId,title:next.title,baseRevision:base.revision,manifestHash,blobs:inventory});
  if(prepared.revision)return {revision:prepared.revision};
  for(const hash of prepared.missing){
    if(!blobs.has(hash))fault('missing_attachment','An existing attachment is unavailable. No project revision was committed.',503);
    await call('/uploads/'+writeId+'/'+hash,'PUT',blobs.get(hash));
  }
  return {revision:(await call(path+'/commit','POST',{writeId})).revision};
}

export async function recoverAgentCloudWrite(request,env,access,projectId,writeId){
  const response=await projectCloudApi(new Request(new URL('/api/project-cloud/projects/'+encodeURIComponent(projectId)+'/commit',request.url),{method:'POST',headers:{
    Origin:new URL(request.url).origin,'X-Draftopus-Account':access.accountId,'Content-Type':'application/json',
  },body:JSON.stringify({writeId})}),env,access);
  return response.ok ? (await response.json()).revision : null;
}
