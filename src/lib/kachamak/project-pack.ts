import type {Novel} from './types';

export const projectChunkSize=4*1024*1024;
export type CloudFileEntry={id:string;name:string;type:string;chunks:string[]};
export async function cloudDigest(blob:Blob){
  const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function projectChunks(bytes:Blob,blobs:Map<string,Blob>){
  const refs:string[]=[];
  for(let i=0;i<bytes.size;i+=projectChunkSize){
    const part=bytes.slice(i,i+projectChunkSize),hash=await cloudDigest(part);
    refs.push(hash);blobs.set(hash,part);
  }
  return refs;
}
// Shared by browser sync and agents. Keep attachment references and embedded media unchanged.
export async function packProjectContent(novel:Novel,files:CloudFileEntry[],blobs=new Map<string,Blob>()){
  const serialized=JSON.stringify(novel),content:string[]=[];
  let start=0;
  for(const match of serialized.matchAll(/data:[a-zA-Z0-9.+/-]+;base64,[a-zA-Z0-9+/=]+/g)){
    content.push(...await projectChunks(new Blob([serialized.slice(start,match.index)]),blobs),...await projectChunks(new Blob([match[0]]),blobs));
    start=match.index!+match[0].length;
  }
  content.push(...await projectChunks(new Blob([serialized.slice(start)]),blobs));
  const manifest={version:1,projectId:novel.id,content,files};
  const raw=new Blob([JSON.stringify(manifest)]);
  if(raw.size>projectChunkSize)throw new Error('This project has too many separate media references for a single Cloud version. Your local project is saved.');
  const manifestHash=await cloudDigest(raw);blobs.set(manifestHash,raw);
  return {blobs,manifestHash};
}
