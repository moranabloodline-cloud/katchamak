import {findProjectMap} from './project-maps';
import {galleryImage, galleryImageRef, mapEditorImageRefs} from './project-image';
import { v5 as namedUuid } from 'uuid';
import { TABS, type NoteNode, type Novel, type SectionKey, type WorkspaceTabKey } from './types';
import { ancestorIds, cloudNoteLevels, findNodeInNovel, forEachNode, uid } from './utils';
import { isWorkspaceTabHidden, workspaceTabs } from './workspace-tabs';
import {containsPlanningBoard, findPlanningStoryBoard} from './planning-story-boards';
import { removeUnavailableNoteLinks } from './link-review';
import { noteLinkInstructions, noteLinkTitle } from './note-links';
import { HOME_ROOT, homepageEntry, type HomePageEntry, type HomeTarget } from './homepage';
import { GREGORIAN, type StoryCalendar } from './story-calendar';

const noteSections:SectionKey[]=['binder','codex','planning','research','templates','prompts'];
type AssetTab = 'canvas' | 'gallery';
type NoteLocation = {section:SectionKey;node:NoteNode|null};

function noteLocation(novel:Novel,key:WorkspaceTabKey):NoteLocation|null {
  if(key.startsWith('note:'))return findNodeInNovel(novel,key.slice(5));
  if(key==='canvas'||key==='gallery'||key==='trash')return null;
  return {section:key as SectionKey,node:null};
}
function tabKind(novel:Novel,key:WorkspaceTabKey) {
  if(key==='canvas'||key==='gallery')return key;
  const location=noteLocation(novel,key);
  return location&&(noteSections.includes(location.section)?'notes':location.section);
}

export function cloneableWorkspaceTabs(novel: Novel) {
  return workspaceTabs(novel);
}

export function cloneDestinationTabs(source:Novel, sourceTab:WorkspaceTabKey, destination:Novel): {key:WorkspaceTabKey;label:string;color?:string}[] {
  const kind=tabKind(source,sourceTab);
  if(kind==='canvas'||kind==='gallery')return [{key:kind,label:kind==='canvas'?'Canvas':'Gallery'}];
  const location=noteLocation(source,sourceTab);
  if (location && (location.node ? [location.node] : source.sections[location.section] ?? []).some(containsPlanningBoard)) {
    const planning = workspaceTabs(destination).filter(tab => noteLocation(destination, tab.key)?.section === 'planning');
    return planning.some(tab => tab.key === 'planning') ? planning : [{key:'planning',label:'Planning'}, ...planning];
  }
  const compatible=cloneableWorkspaceTabs(destination).filter(tab=>tabKind(destination,tab.key)===kind);
  if(kind&&kind!=='notes'&&!compatible.some(tab=>tab.key===kind)){
    const systemTab=TABS.find(tab=>tab.key===kind);
    if(systemTab)compatible.unshift(systemTab);
  }
  return compatible;
}

const calendarRules=(calendar:StoryCalendar)=>JSON.stringify({
  months:calendar.months,weekdays:calendar.weekdays,hoursPerDay:calendar.hoursPerDay,
  minutesPerHour:calendar.minutesPerHour,leap:calendar.leap,yearZero:!!calendar.yearZero,
});
function hasTimelineDates(novel:Novel) {
  let found=false;
  for(const notes of Object.values(novel.sections))forEachNode(notes,note=>{if(note.event)found=true;});
  return found;
}

// HTML is parsed in an inert template. Copy only project-local references
// whose targets are part of this batch; retain their visible text otherwise.
type CopyTarget = { id: string; title: string; path: string };
function remapHtml(html: string, copies: ReadonlyMap<string, CopyTarget>, unwrap: boolean) {
  if (!/<a\b|data-katchamak-note/i.test(html)) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  const links = template.content.querySelectorAll('[data-katchamak-note], a[href^="#note/"]');
  if (!links.length) return html;
  for (const element of links) {
    const id = element.getAttribute('data-katchamak-note');
    if (id !== null) {
      const target = copies.get(id);
      if (target) element.setAttribute('data-katchamak-note', target.id);
      else element.removeAttribute('data-katchamak-note');
    }
    const href = element.getAttribute('href');
    if (element.tagName !== 'A' || !href?.startsWith('#note/')) continue;
    const target = copies.get(href.slice(6));
    if (target) {
      element.setAttribute('href', '#note/' + target.id);
      if (element.getAttribute('title')?.endsWith(' · ' + noteLinkInstructions)) {
        element.setAttribute('title', noteLinkTitle(target.title, target.path));
      }
    } else if (unwrap) element.replaceWith(...element.childNodes);
  }
  return template.innerHTML;
}

export function cloneWorkspaceTab(source: Novel, sourceTab: WorkspaceTabKey, destination: Novel, destinationTab: WorkspaceTabKey, sharedBatch = false) {
  if (source.id === destination.id || destination.archived) throw new Error('Choose a different active project.');
  const sourceVisible = sourceTab === 'canvas' ? !isWorkspaceTabHidden(source,'canvas') :
    cloneableWorkspaceTabs(source).some(tab=>tab.key===sourceTab) ||
    !!noteLocation(source,sourceTab)?.node?.canvasPage;
  if (!sourceVisible || !cloneDestinationTabs(source,sourceTab,destination).some(tab=>tab.key===destinationTab))
    throw new Error('One of the selected tabs is no longer available for this type of content.');
  const from=noteLocation(source,sourceTab), to=noteLocation(destination,destinationTab);
  const roots = from ? from.node ? [from.node] : source.sections[from.section] ?? [] : [];
  const destinationRoots = to ? destination.sections[to.section] ?? [] : [];
  const parentId = to?.node?.id;
  const siblings = to?.node?.children ?? destinationRoots;
  const sortThis = siblings.find(node => node.title === 'Sort This' && !node.hidden);
  const selectedAsset: AssetTab|undefined = sourceTab==='canvas'||sourceTab==='gallery'?sourceTab:undefined;
  const canvasRoot=selectedAsset==='canvas'?homepageEntry(source,HOME_ROOT):undefined;
  const pages = selectedAsset==='canvas' ? [...(canvasRoot?[canvasRoot]:[]),...(source.homePages??[])] : [];
  const assets = selectedAsset==='gallery' ? source.gallery??[] : [];
  // Identical clean attempts can share IDs safely, including for Canvas and Gallery.
  const batch = sharedBatch ? namedUuid(new TextEncoder().encode(JSON.stringify([
    'kachamak/clone-tab/v1', source.id, sourceTab, destination.id, destinationTab,
    selectedAsset==='canvas'?pages:selectedAsset==='gallery'?assets:roots,
    destination.updatedAt, sortThis?.id, sortThis?.children.map(node => node.id),
  ])), namedUuid.URL) : undefined;
  const occupied = new Set<string>();
  if (batch) {
    const reserve = (node: NoteNode) => occupied.add(node.id);
    for(const entry of [...(destination.gallery??[]),...(destination.homePages??[])])occupied.add(entry.id);
    Object.values(destination.sections).forEach(nodes => forEachNode(nodes, reserve));
    forEachNode((destination.trash ?? []).map(item => item.node), reserve);
  }
  function newId(name: string) {
    if (!batch) return uid();
    let id = namedUuid(name, batch);
    // A previous copy can have left the inbox and still be restorable.
    while (occupied.has(id)) id = namedUuid(id, batch);
    occupied.add(id);
    return id;
  }
  const now = Date.now();
  const statuses = new Set(destination.statuses);
  const gallery=[...(destination.gallery??[])];
  const transferImage=(value?:string)=>{
    const sourceItem=galleryImage(source.gallery,value);
    if(!sourceItem)return value;
    let match=gallery.find(item=>item.kind==='image' && item.image===sourceItem.image);
    if(!match) {
      let id=newId('gallery:'+sourceItem.id);
      while(gallery.some(item=>item.id===id))id=newId('gallery:'+id);
      match={...sourceItem,id,parentId:null};
      gallery.push(match);
    }
    return galleryImageRef(match.id);
  };
  const mapCopies=new Map<string,NoteNode>();
  function copyMap(id:string){
    const known=mapCopies.get(id);
    if(known)return known;
    const sourceMap=findProjectMap(source,id);
    if(!sourceMap)return;
    const map=structuredClone({...sourceMap,id:newId('map:'+id),image:transferImage(sourceMap.image),children:[],createdAt:now,updatedAt:now});
    mapCopies.set(id,map);
    return map;
  }
  if(selectedAsset==='gallery') {
    if(!assets.length)throw new Error('This Gallery has no items to copy.');
    const ids=new Map(assets.map(entry=>[entry.id,newId('gallery:'+entry.id)]));
    const transferred=assets.map(entry=>({...entry,id:ids.get(entry.id)!,parentId:entry.parentId?ids.get(entry.parentId)??null:null}));
    return {count:transferred.length,novel:{...destination,updatedAt:now,gallery:[...gallery,...transferred]}};
  }

  if(selectedAsset==='canvas') {
    if(!pages.length)throw new Error('This Canvas has no pages to copy.');
    const ids=new Map(pages.map(page=>[page.id,newId('page:'+page.id)]));
    const target=(value?:HomeTarget):HomeTarget|undefined=>{
      if(value?.kind==='page'){
        const id=ids.get(value.id);
        return id?{kind:'page',id}:undefined;
      }
      return value?.kind==='note'?undefined:value;
    };
    const copiedPages:HomePageEntry[]=pages.map(page=>({
      ...structuredClone(page),id:ids.get(page.id)!,parentId:page.parentId?ids.get(page.parentId)??null:null,
      synopsis:mapEditorImageRefs(remapHtml(page.synopsis??'',new Map(),true),transferImage),
      notes:mapEditorImageRefs(remapHtml(page.notes??'',new Map(),true),transferImage),
      storyBoard:page.storyBoard&&{...structuredClone(page.storyBoard),scenes:page.storyBoard.scenes.map(({noteId,...scene})=>({...scene}))},
      blocks:page.blocks.map(block=>({...structuredClone(block),image:transferImage(block.image),
        mapId:block.mapId?copyMap(block.mapId)?.id:undefined,target:target(block.target),
        text:mapEditorImageRefs(remapHtml(block.text,new Map(),true),transferImage),
        links:block.links?.flatMap(link=>{const next=target(link.target);return next?[{...link,target:next}]:[];}),
      })),
    }));
    return {count:copiedPages.length,novel:{...destination,updatedAt:now,
      homePages:[...(destination.homePages??[]),...copiedPages],gallery,
      sections:mapCopies.size?{...destination.sections,maps:[...(destination.sections.maps??[]),...mapCopies.values()]}:destination.sections}};
  }

  if(!from||!to||!roots.length)throw new Error('This tab has no notes to copy.');
  const path = parentId ? ancestorIds(destinationRoots, parentId) : [];
  const wrapperDepth = parentId ? path.length + 1 : 0;
  const ancestors = new Set(path);
  const inboxPath = [TABS.find(tab => tab.key === to.section)?.label ?? to.section];
  let level = destinationRoots;
  for (const id of parentId ? [...path, parentId] : []) {
    const parent = level.find(node => node.id === id)!;
    inboxPath.push(parent.title);
    level = parent.children;
  }
  const mapping = new Map<string, CopyTarget>();
  function indexCopies(nodes: NoteNode[], parentPath: string) {
    for (const node of nodes) {
      mapping.set(node.id, { id: newId('note:' + node.id), title: node.title, path: parentPath });
      indexCopies(node.children, parentPath + ' / ' + node.title);
    }
  }
  const members:NoteNode[]=[];
  if(from.section==='family'){
    const memberIds=new Set<string>();
    forEachNode(roots,note=>note.familyMembers?.forEach(id=>memberIds.add(id)));
    for(const id of memberIds){
      const hit=findNodeInNovel(source,id);
      if(hit?.section==='codex')members.push({...hit.node,children:[]});
    }
    indexCopies(members,'Codex');
  }
  indexCopies(roots, [...inboxPath, 'Sort This'].join(' / '));
  const targets = new Set(Array.from(mapping.values(), target => target.id));
  let timeline=destination.timeline;
  const groupIds=new Map<string,string>();
  if(from.section==='timeline'){
    const calendar=source.timeline?.calendar??GREGORIAN;
    const different=calendarRules(calendar)!==calendarRules(timeline?.calendar??GREGORIAN);
    if(different&&hasTimelineDates(destination))throw new Error('The destination Timeline uses different calendar rules.');
    const groups=(source.timeline?.groups??[]).map(group=>{
      const id=newId('timeline-group:'+group.id);
      groupIds.set(group.id,id);
      return {...group,id};
    });
    if((timeline?.groups?.length??0)+groups.length>100)throw new Error('The destination Timeline has too many groups.');
    timeline={rootId:null,compact:false,detail:'synopsis',...timeline,
      ...(different?{calendar}:{}),groups:[...(timeline?.groups??[]),...groups]};
  }
  const financeCurrency=from.section==='finance'?(source.financeCurrency??'EUR'):destination.financeCurrency;
  if(from.section==='finance'&&destination.sections.finance?.length&&financeCurrency!==(destination.financeCurrency??'EUR'))
    throw new Error('The destination Finance tab uses a different currency.');
  const copy = (original: NoteNode, depth: number): NoteNode => {
    if (depth >= cloudNoteLevels(to.section)) throw new Error('The copied notes would be nested too deeply. Choose a higher-level destination tab.');
    const node = structuredClone({ ...original, children: [] });
    if(node.noteMap?.kind==='map'){
      const id=mapping.get(node.noteMap.mapId)?.id??copyMap(node.noteMap.mapId)?.id;
      if(id)node.noteMap={...node.noteMap,mapId:id};else delete node.noteMap;
    }
    if(node.noteMap?.kind==='gallery')node.noteMap={...node.noteMap,image:transferImage(node.noteMap.image)!};
    if(node.bookStyle?.chapterImage)node.bookStyle={...node.bookStyle,chapterImage:transferImage(node.bookStyle.chapterImage)};
    if(node.kanban)node.kanban={...node.kanban,columns:node.kanban.columns.map(column=>({...column,cards:column.cards.map(card=>({...card,cover:transferImage(card.cover)}))}))};
    const page = node.canvasPage ?? node.storyBoardPage;
    if (page) {
      delete page.legacyPageId;
      for (const scene of page.storyBoard?.scenes ?? []) {
        scene.noteId = scene.noteId ? mapping.get(scene.noteId)?.id : undefined;
      }
      const remapTarget = (target?: HomeTarget): HomeTarget | undefined => {
        if (target?.kind === 'note' || target?.kind === 'page') {
          const sourceId = target.kind === 'page'
            ? homepageEntry(source,target.id)?.id ?? findPlanningStoryBoard(source,target.id)?.id : target.id;
          const id = sourceId && mapping.get(sourceId)?.id;
          return id ? {...target,id} : undefined;
        }
        return target;
      };
      page.blocks = page.blocks.map(block => ({...block, image:transferImage(block.image),
        mapId:block.mapId ? copyMap(block.mapId)?.id : undefined, target:remapTarget(block.target),
        text:mapEditorImageRefs(remapHtml(block.text, mapping, true), transferImage),
        links:block.links?.flatMap(link => {const target = remapTarget(link.target); return target ? [{...link, target}] : [];}),
      }));
    }
    for (const block of node.promptBlocks ?? []) {
      if (typeof block.componentId === 'string') block.componentId = mapping.get(block.componentId)?.id ?? null;
      if (block.kind !== 'context') continue;
      block.sources = block.sources.flatMap(source => {
        if (!('noteId' in source)) return [];
        const noteId = mapping.get(source.noteId)?.id;
        return noteId ? [{ ...source, noteId }] : [];
      });
    }
    if (node.image) node.image=transferImage(node.image);
    if (node.event?.banner) node.event.banner=transferImage(node.event.banner);
    if (node.event?.groupId) node.event.groupId=groupIds.get(node.event.groupId);
    if (node.status) statuses.add(node.status);
    const content = mapEditorImageRefs(remapHtml(node.content ?? '', mapping, false),transferImage);
    const linkChoices = node.linkChoices?.flatMap(choice => {
      const targetId = choice.targetId && mapping.get(choice.targetId)?.id;
      return targetId ? [{...choice, targetId}] : [];
    });
    const repaired = content.includes('#note/')
      ? removeUnavailableNoteLinks({content, linkChoices}, targets)
      : {content, linkChoices};
    return {
      ...node, id: mapping.get(original.id)!.id, createdAt: now, updatedAt: now,
      content: repaired.content, linkChoices: repaired.linkChoices,
      synopsis: mapEditorImageRefs(remapHtml(node.synopsis ?? '', mapping, true),transferImage),
      notes: mapEditorImageRefs(remapHtml(node.notes ?? '', mapping, true),transferImage),
      familyMembers: node.familyMembers?.flatMap(id => mapping.get(id)?.id ?? []),
      links: Array.isArray(node.links) ? node.links.flatMap(id => mapping.get(id)?.id ?? []) : undefined,
      children: original.children.map(child => copy(child, depth + 1)),
    };
  };
  const copiedMembers=members.map(node=>copy(node,0));
  const familyRelationships=(from.section==='family'?source.familyRelationships:undefined)?.flatMap(relation=>{
    const from=mapping.get(relation.from)?.id,to=mapping.get(relation.to)?.id;
    return from&&to?[{...relation,from,to}]:[];
  })??[];
  const copies = roots.map(node => copy(node, wrapperDepth + 1));
  const containsCanvas = (node: NoteNode): boolean => !!node.canvasPage || node.children.some(containsCanvas);
  const inbox: NoteNode = sortThis
    ? {...sortThis, collapsed: false, updatedAt: now, children: [...sortThis.children, ...copies]}
    : {id: newId('inbox'), title: 'Sort This', kind: from.section==='publish'?'folder':'doc', icon: 'folder', content: '', synopsis: '', notes: '', status: '', label: '', children: copies, createdAt: now, updatedAt: now};
  const nextSiblings = sortThis ? siblings.map(node => node === sortThis ? inbox : node) : [...siblings, inbox];
  const insert = (nodes: NoteNode[]): NoteNode[] => nodes.map(node => {
    if (node.id === parentId) return {...node, collapsed: false, updatedAt: now, children: nextSiblings};
    return ancestors.has(node.id) ? {...node, children: insert(node.children)} : node;
  });
  return {
    count: mapping.size,
    novel: {
      ...destination, updatedAt: now, statuses: [...statuses],timeline,financeCurrency,
      ...(destination.projectHomeId === undefined && copies.some(containsCanvas) ? {projectHomeId:null} : {}),
      ...(familyRelationships.length?{familyRelationships:[...(destination.familyRelationships??[]),...familyRelationships]}:{}),
      ...(gallery.length!==(destination.gallery?.length??0)?{gallery}:{}),
      sections: {...destination.sections,...(copiedMembers.length?{codex:[...destination.sections.codex,...copiedMembers]}:{}),...(mapCopies.size&&to.section!=='maps'?{maps:[...(destination.sections.maps??[]),...mapCopies.values()]}:{}), [to.section]: [...(parentId ? insert(destinationRoots) : nextSiblings),...(to.section==='maps'?mapCopies.values():[])]},
    },
  };
}
