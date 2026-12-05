import {reparentEntries,type BranchSource} from './tree-move';
import {validCoverImage} from './project-image';
import {validOriginalImageId} from './original-image';

type Item = {id:string; name:string; parentId:string|null};
export type GalleryEntry = Item & ({kind:'folder'} | {kind:'image'; image:string; originalFileId?:string});
export type GalleryChange =
  | {type:'add'; entries:GalleryEntry[]}
  | {type:'replace'; id:string; previous:string; image:string}
  | {type:'attachOriginals'; originals:{id:string; previous:string; previousOriginal?:string; fileId:string}[]}
  | {type:'rename'; id:string; name:string}
  | {type:'move'; id:string; parentId:string|null; from?:string|null}
  | {type:'moveImages'; ids:string[]; from:string|null; parentId:string|null}
  | {type:'moveFolders'; sources:BranchSource[]; parentId:string|null}
  | {type:'remove'; id:string};

export function validGallery(value:unknown):value is GalleryEntry[]|undefined {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const folders = new Map<string,string|null>();
  const ids = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
        typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 255 ||
        (entry.parentId !== null && typeof entry.parentId !== 'string')) return false;
    ids.add(entry.id);
    if (entry.kind === 'folder') folders.set(entry.id,entry.parentId);
    else if (entry.kind !== 'image' || typeof entry.image !== 'string' || !validCoverImage(entry.image) ||
      entry.originalFileId !== undefined && !validOriginalImageId(entry.originalFileId)) return false;
  }
  if (value.some(item => item.parentId !== null && !folders.has(item.parentId))) return false;
  const verified = new Set<string>();
  for (const id of folders.keys()) {
    const path = new Set<string>();
    let current:string|null = id;
    while (current !== null && !verified.has(current)) {
      if (path.has(current)) return false;
      path.add(current);
      current = folders.get(current)!;
    }
    for (const ancestor of path) verified.add(ancestor);
  }
  return true;
}

export function galleryPath(entries:GalleryEntry[], id:string|null):GalleryEntry[] {
  const byId = new Map(entries.map(entry => [entry.id,entry]));
  const path:GalleryEntry[] = [];
  let folder = id ? byId.get(id) : undefined;
  while (folder?.kind === 'folder') {
    path.push(folder);
    folder = folder.parentId ? byId.get(folder.parentId) : undefined;
  }
  return path.reverse();
}

export function changeGallery(entries:GalleryEntry[], change:GalleryChange):GalleryEntry[] {
  if (change.type === 'attachOriginals') {
    const originals = new Map(change.originals.map(original=>[original.id,original]));
    if (originals.size !== change.originals.length) throw new Error('Choose one original per image.');
    let changed = false;
    const updated = entries.map(entry=>{
      const original = originals.get(entry.id);
      if (!original) return entry;
      if (entry.kind!=='image' || entry.image!==original.previous || entry.originalFileId!==original.previousOriginal ||
          !validOriginalImageId(original.fileId)) throw new Error('The gallery changed. Choose the originals again.');
      originals.delete(entry.id);
      if (entry.originalFileId === original.fileId) return entry;
      changed = true;
      return {...entry,originalFileId:original.fileId};
    });
    if (originals.size) throw new Error('An image is no longer in the gallery.');
    return changed ? updated : entries;
  }
  if (change.type === 'add') {
    if (!change.entries.length) return entries;
    const result = [...entries,...change.entries];
    if (!validGallery(result)) throw new Error('The destination or image is no longer available.');
    return result;
  }
  if (change.type === 'moveFolders') {
    const parents=new Map(entries.filter(item=>item.kind==='folder').map(item=>[item.id,item.parentId]));
    return reparentEntries(entries,parents,change.sources,change.parentId);
  }
  if (change.type === 'moveImages') {
    const ids = new Set(change.ids);
    if (change.parentId !== null && !entries.some(entry => entry.kind === 'folder' && entry.id === change.parentId)) {
      throw new Error('The destination folder is no longer available.');
    }
    const sources = entries.filter(entry => ids.has(entry.id));
    if (sources.length !== ids.size || sources.some(entry => entry.kind !== 'image' || entry.parentId !== change.from)) {
      throw new Error('The gallery changed. Select the images again.');
    }
    if (!ids.size || change.from === change.parentId) return entries;
    return entries.map(entry => ids.has(entry.id) ? {...entry,parentId:change.parentId} : entry);
  }
  const item = entries.find(entry => entry.id === change.id);
  if (!item) throw new Error('This item is no longer in the gallery.');
  if (change.type === 'replace') {
    if (item.kind!=='image'||item.image!==change.previous) throw new Error('The image changed. Choose it again.');
    if (typeof change.image!=='string'||!validCoverImage(change.image)) throw new Error('Choose a valid gallery image.');
    if (item.image===change.image) return entries;
    const updated={...item,image:change.image};
    delete updated.originalFileId;
    return entries.map(entry=>entry===item?updated:entry);
  }
  if (change.type === 'remove') {
    if (entries.some(entry => entry.parentId === item.id)) throw new Error('Move the contents out of this folder first.');
    return entries.filter(entry => entry !== item);
  }
  if (change.type === 'rename') {
    const name = change.name.trim();
    if (!name || name.length > 255) throw new Error('Enter a name of up to 255 characters.');
    if (name === item.name) return entries;
    return entries.map(entry => entry === item ? {...entry,name} : entry);
  }
  if (change.from !== undefined && item.parentId !== change.from) throw new Error('This item has moved. Drag it again.');
  if (change.parentId !== null && (!entries.some(entry => entry.id === change.parentId && entry.kind === 'folder') ||
      galleryPath(entries,change.parentId).some(ancestor => ancestor.id === item.id))) {
    throw new Error('Choose a folder outside this branch.');
  }
  if (change.parentId === item.parentId) return entries;
  return entries.map(entry => entry === item ? {...entry,parentId:change.parentId} : entry);
}
