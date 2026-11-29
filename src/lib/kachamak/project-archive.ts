import type { DeviceFile } from './device-library';
import type { Novel } from './types';

// POSIX tar keeps attachment Blobs intact. Creating the download does not require
// a second contiguous allocation for all the bytes in an account-sized project.
const encode = new TextEncoder();
export function projectArchive(novel: Novel, files: DeviceFile[]) {
  const parts: BlobPart[] = [];
  const stamp = Math.floor(Date.now() / 1000);
  const add = (path: string, blob: Blob, type = '0') => {
    const header = new Uint8Array(512);
    const write = (offset: number, text: string) => header.set(encode.encode(text), offset);
    const octal = (size: number, width: number) => size.toString(8).padStart(width - 1, '0')+'\0';
    const needsPaxSize = blob.size > 0o77777777777;
    if (needsPaxSize) {
      const field = ' size='+blob.size+'\n';
      let length = field.length+1;
      while (String(length).length+field.length!==length) length=String(length).length+field.length;
      add('PaxHeaders/size',new Blob([String(length)+field]),'x');
    }
    write(0,path);write(100,octal(0o644,8));write(108,octal(0,8));write(116,octal(0,8));
    write(124,octal(needsPaxSize?0:blob.size,12));write(136,octal(stamp,12));
    write(148,'        ');write(156,type);write(257,'ustar\0');write(263,'00');
    write(148,header.reduce((sum,b)=>sum+b,0).toString(8).padStart(6,'0')+'\0 ');
    parts.push(header,blob);
    const padding=(512-blob.size%512)%512;
    if(padding)parts.push(new Uint8Array(padding));
  };
  add('project.json',new Blob([JSON.stringify(novel)]));
  const inventory=files.map((file,index)=>{
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/^\.+/,'').slice(0,64)||'attachment';
    const path='files/'+String(index+1).padStart(5,'0')+'-'+safeName;
    add(path,file.blob);
    return {id:file.id,name:file.name,type:file.blob.type,size:file.blob.size,path};
  });
  add('files.json',new Blob([JSON.stringify(inventory,null,2)]));
  parts.push(new Uint8Array(1024));
  return new Blob(parts,{type:'application/x-tar'});
}

export function downloadProjectArchive(novel: Novel, files: DeviceFile[], revision: number) {
  const title = novel.title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 100) || 'Draftopus';
  const url = URL.createObjectURL(projectArchive(novel, files));
  const link = document.createElement('a');
  link.href = url;
  link.download = title + '-v' + revision + '.tar';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
