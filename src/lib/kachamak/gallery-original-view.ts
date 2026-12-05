import {useEffect,useState} from 'react';
import {readGalleryOriginal} from './cloud-library';
import {editorImageAttribute,galleryImage} from './project-image';
import type {GalleryEntry} from './gallery';

export function watchEditorOriginals(editor:HTMLElement,projectId:string,gallery:GalleryEntry[]|undefined) {
  const images = Array.from(editor.querySelectorAll<HTMLImageElement>('img['+editorImageAttribute+']'))
    .flatMap(image=>{
      const fileId=galleryImage(gallery,image.getAttribute(editorImageAttribute)??undefined)?.originalFileId;
      return fileId?[{image,fileId,fallback:image.getAttribute('src')}]:[];
    });
  if (!images.length) return;
  const abort=new AbortController();
  const urls=new Set<string>();
  const loading=new Map<string,Promise<string>>();
  const targets=new Map(images.map(target=>[target.image,target]));
  async function load({image,fileId,fallback}:typeof images[number]) {
    let pending=loading.get(fileId);
    if(!pending){
      pending=readGalleryOriginal(projectId,fileId,abort.signal).then(blob=>{
        abort.signal.throwIfAborted();
        const url=URL.createObjectURL(blob);
        urls.add(url);
        return url;
      });
      loading.set(fileId,pending);
    }
    try{
      const url=await pending;
      if(abort.signal.aborted || !editor.contains(image))return;
      image.addEventListener('error',()=>{
        if(!abort.signal.aborted && fallback && image.getAttribute('src')===url)image.src=fallback;
      },{once:true,signal:abort.signal});
      image.src=url;
    }catch{ /* The saved Gallery preview remains visible if the file is unavailable. */ }
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(records=>{
    for(const record of records) {
      if(!record.isIntersecting)continue;
      const target=targets.get(record.target as HTMLImageElement);
      if(target)void load(target);
      observer?.unobserve(record.target);
    }
  },{rootMargin:'320px'}):null;
  for(const target of images) {
    if(observer)observer.observe(target.image);
    else void load(target);
  }
  return ()=>{
    observer?.disconnect();
    abort.abort();
    for(const url of urls)URL.revokeObjectURL(url);
  };
}

export function useGalleryOriginalSource(projectId:string,fileId:string|undefined) {
  const [original,setOriginal]=useState<{projectId:string;fileId:string;url:string}|null>(null);
  useEffect(()=>{
    if(!fileId)return;
    const abort=new AbortController();
    let url:string|undefined;
    void readGalleryOriginal(projectId,fileId,abort.signal).then(blob=>{
      if(abort.signal.aborted)return;
      url=URL.createObjectURL(blob);
      setOriginal({projectId,fileId,url});
    }).catch(()=>{ /* Use the preview on failure. */ });
    return ()=>{
      abort.abort();
      if(url)URL.revokeObjectURL(url);
      setOriginal(current=>current?.url===url?null:current);
    };
  },[fileId,projectId]);
  return original?.projectId===projectId && original.fileId===fileId?original.url:undefined;
}
