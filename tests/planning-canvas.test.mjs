import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {newNovel} from '../src/lib/kachamak/seed.ts';
import {buildBookWebsite} from '../src/lib/kachamak/canvas-book-website.ts';
import {buildCanvasPageTemplate} from '../src/lib/kachamak/canvas-page-templates.ts';
import {canvasPageState, homepageEntry, homepageRows} from '../src/lib/kachamak/homepage.ts';
import {migratePlanningCanvases, projectHomeNote} from '../src/lib/kachamak/planning-canvas.ts';
import {cloneWorkspaceTab, cloneableWorkspaceTabs} from '../src/lib/kachamak/clone-workspace-tab.ts';
import {findNode, locateNode} from '../src/lib/kachamak/utils.ts';
import {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';
import {useKachamak, normalizeNovelSections, stepWorkspaceHistory} from '../src/lib/kachamak/store.ts';
import {openProjectNote, returnToPreviousNote} from '../src/lib/kachamak/note-navigation.ts';
import {canConvertNote} from '../src/lib/kachamak/note-kind.ts';
import {galleryImageRef, projectImageRefs} from '../src/lib/kachamak/project-image.ts';
import {canvasMindMap} from '../src/lib/kachamak/canvas-mind-map.ts';
import {flushBookHistories, historyAvailable, setHistoryOwner} from '../src/lib/kachamak/workspace-history.ts';

const state = useKachamak.getState;
const snapshot = book => ({novels:[book],collections:[]});
const note = (id, title, extras = {}) => ({
  id, title, kind:'doc', children:[], content:'<p>Text owned by this note.</p>', synopsis:'', notes:'',
  status:'', label:'', createdAt:1, updatedAt:1, ...extras,
});
const legacy = newNovel('Website migration example','Tester');
legacy.sections.binder = [note('home','A chapter using the legacy homepage ID')];
legacy.sections.codex = [note('place','A place')];
legacy.sections.planning = [note('plan','Existing Planning folder',{kind:'folder',children:[note('outline','Existing outline')]})];
const cover = galleryImageRef('site-cover');
legacy.gallery = [{id:'site-cover',kind:'image',name:'Site cover',parentId:null,image:'data:image/png;base64,aGVsbG8='}];
const linked = {id:'book-link',layout:'note',width:'standard',title:'Visit website',text:'',
  target:{kind:'page',id:'book-website'},at:{x:180,y:130}};
const manuscript = {...linked,id:'binder-link',target:{kind:'note',id:'home'}};
const artwork = {...linked,id:'artwork',layout:'image',image:cover,target:{kind:'note',id:'place'}};
legacy.homepage = {title:'Personal project dashboard',mode:'canvas',locked:true,blocks:[linked,manuscript,artwork],
  synopsis:'<p>Original homepage synopsis.</p>',notes:'<p>Homepage notes.</p>'};
const site = buildBookWebsite(legacy,{id:'book-website',title:'Official Book Website',parentId:'home'});
const mindMap = {...buildCanvasPageTemplate('mind-map',legacy),id:'structure map',title:'Structure map',parentId:site[0].id};
legacy.homePages = [...site,mindMap];
assert.ok(validCloudLibrary(snapshot(legacy)));
const original = JSON.stringify(legacy);
const migrated = migratePlanningCanvases(legacy);
const projectHome = projectHomeNote(migrated);
assert.equal(JSON.stringify(legacy),original,'Migration only changes its returned copy');
assert.notEqual(projectHome.id,'home','The existing Binder chapter keeps its ID');
assert.equal(homepageEntry(migrated,'home').id,projectHome.id,'The old Canvas address resolves despite the collision');
assert.equal(projectHome.title,legacy.homepage.title);
assert.equal(projectHome.notes,legacy.homepage.notes);
assert.equal(projectHome.synopsis,legacy.homepage.synopsis);
assert.equal(projectHome.canvasPage.locked,true);
assert.deepEqual(projectHome.canvasPage.blocks,legacy.homepage.blocks);
assert.equal(homepageRows(migrated).length,legacy.homePages.length+1);
for (const page of legacy.homePages) {
  const moved = homepageEntry(migrated,page.id);
  assert.equal(moved.title,page.title);
  assert.deepEqual(moved.blocks,page.blocks);
  const parent = page.parentId && homepageEntry(migrated,page.parentId);
  if (parent) assert.equal(moved.parentId,parent.id);
}
assert.deepEqual(migrated.sections.planning[0],legacy.sections.planning[0]);
assert.equal(migrated.homepage,undefined);
assert.equal(migrated.homePages,undefined);
assert.ok([...projectImageRefs(migrated)].includes(cover));
assert.deepEqual(migratePlanningCanvases(JSON.parse(original)),JSON.parse(JSON.stringify(migrated)));
assert.equal(migratePlanningCanvases(migrated),migrated,'The same project is never duplicated');
assert.ok(validCloudLibrary(snapshot(migrated)));
assert.ok(!cloneableWorkspaceTabs(migrated).some(tab=>tab.key==='canvas'));
assert.equal(canConvertNote('planning',projectHome),false);
const withoutHome = migratePlanningCanvases({...legacy,homepage:undefined,homepageRemoved:true,
  homePages:legacy.homePages.map(page=>page.parentId==='home' ? {...page,parentId:null} : page)});
assert.equal(withoutHome.projectHomeId,null);
assert.equal(homepageEntry(withoutHome,'home'),undefined);
assert.ok(validCloudLibrary(snapshot(withoutHome)));
const invalid = structuredClone(migrated); invalid.projectHomeId='outline';
assert.equal(validCloudLibrary(snapshot(invalid)),false);

const savedNavigation = useKachamak.persist.getOptions().migrate({
  novels:[JSON.parse(original)], activeNovelId:legacy.id, view:'homepage',activeHomePageId:mindMap.id,
  activeTab:'binder',activePane:'b',paneAId:'home',selectedNodeId:null,
},86);
useKachamak.setState(savedNavigation);
assert.equal(state().activeTab,'planning');
assert.equal(state().view,'homepage');
assert.equal(state().selectedNodeId,homepageEntry(migrated,mindMap.id).id);
assert.equal(state().paneBId,state().selectedNodeId);
assert.equal(state().paneAId,'home');
assert.equal(state().openHomePage(legacy.id,'home'),true);
assert.equal(state().activeHomePageId,projectHome.id);
assert.equal(openProjectNote('home'),true);
assert.equal(state().activeTab,'binder');
assert.equal(state().view,'write');
assert.equal(returnToPreviousNote(),true);
assert.equal(state().activeTab,'planning');
assert.equal(state().view,'homepage');

const book = () => state().novels.find(n=>n.id===state().activeNovelId);
assert.equal(state().createHomePage(legacy.id,'plan','Working Canvas','canvas','blank',{}),true);
const created = state().selectedNodeId;
assert.equal(locateNode(book().sections.planning,created).parentId,'plan');
assert.equal(state().createHomePage(legacy.id,'plan','Working Mind Map','canvas','mind-map',{}),true);
const createdMap = state().selectedNodeId;
assert.ok(canvasMindMap(homepageEntry(book(),createdMap).blocks));
assert.equal(state().createHomePage(legacy.id,'plan','A second website','canvas','book-website',{}),true);
const newSite = state().selectedNodeId;
const newSiteNode = findNode(book().sections.planning,newSite);
assert.ok(newSiteNode.children.length >= 6);
assert.equal(locateNode(book().sections.planning,newSite).parentId,'plan');
assert.equal(state().setProjectHome(legacy.id,'outline'),false,'Ordinary notes do not replace the custom dashboard');
assert.equal(state().setProjectHome(legacy.id,newSite),true);
assert.equal(state().openProjectHome(legacy.id),true);
assert.equal(state().selectedNodeId,newSite);
assert.equal(state().openNoteTab(newSite),'Open this canvas in Planning.');
assert.ok(homepageEntry(book(),'home').blocks.length);
state().closeNovel();
state().openNovel(legacy.id);
assert.equal(state().selectedNodeId,newSite);
assert.equal(state().activeTab,'planning');

const originalCanvas = homepageEntry(book(),created);
const textCard = {id:'scratch',layout:'note',title:'Editable layout',text:'Original',width:'standard',at:{x:20,y:30}};
state().openHomePage(legacy.id,created);
assert.equal(state().changeHomepage(legacy.id,{type:'add',block:textCard},created,true),true);
assert.equal(state().changeHomepage(legacy.id,{type:'info',field:'notes',value:'<p>Canvas note metadata</p>'},created,true),true);
assert.equal(homepageEntry(book(),created).notes,'<p>Canvas note metadata</p>');
const layout = {format:'kachamak-canvas/1',projectId:legacy.id,images:[],layout:homepageEntry(book(),created)};
const opening = canvasPageState(book(),created);
assert.equal(state().importCanvasLayout(legacy.id,created,opening,layout),true);
assert.equal(state().importCanvasLayout(legacy.id,created,opening,layout),false,'A stale import cannot replace a newer Canvas');
assert.equal(originalCanvas.blocks.length,0);
assert.equal(homepageEntry(book(),created).blocks.length,1);

const copy = state().duplicateNode('planning',newSite,'Duplicated site');
const duplicated = findNode(book().sections.planning,copy);
const pageLinks = item => item.canvasPage.blocks.flatMap(block=>[block.target,...(block.links??[]).map(link=>link.target)]).filter(target=>target?.kind==='page');
assert.ok(pageLinks(duplicated).length);
assert.ok(pageLinks(duplicated).every(link=>duplicated.children.some(child=>child.id===link.id)));
const dest = newNovel('Destination project','Tester');
const {novel: cloned} = cloneWorkspaceTab(book(),'planning',dest,'planning');
assert.ok(validCloudLibrary(snapshot(cloned)));
assert.ok(homepageRows(cloned).some(page=>page.title==='Official Book Website'));
assert.ok([...projectImageRefs(cloned)].some(ref=>ref.startsWith('gallery:')));
assert.equal(cloned.projectHomeId,null,'A tab clone does not replace another project’s home');
await Promise.resolve();
assert.equal(state().deleteAllHomePages(legacy.id),true);
assert.ok(findNode(book().sections.planning,'outline'),'Bulk removal keeps regular Planning notes');
assert.equal(book().projectHomeId,null);
assert.equal(homepageRows(book()).length,0);
assert.ok(book().trash.some(item=>item.node.id===newSite));
assert.ok(validCloudLibrary(snapshot(book())));
assert.equal(stepWorkspaceHistory('undo'),true);
assert.equal(book().projectHomeId,newSite);
assert.ok(homepageEntry(book(),newSite));
assert.ok(validCloudLibrary(snapshot(book())));

state().closeNovel();
const checkpointBook = JSON.parse(original);
setHistoryOwner('canvas-migration-regression');
useKachamak.setState({novels:[checkpointBook],activeNovelId:checkpointBook.id,activeTab:'binder',view:'homepage',activeHomePageId:'home'});
assert.equal(state().changeHomepage(checkpointBook.id,{type:'info',field:'notes',value:'Notes edited before migration'},'home'),true);
const checkpoint = JSON.parse(JSON.stringify(book()));
await flushBookHistories();
state().closeNovel();
setHistoryOwner(null);
normalizeNovelSections(checkpoint);
setHistoryOwner('canvas-migration-regression');
useKachamak.setState({novels:[checkpoint],activeNovelId:checkpoint.id,activeTab:'planning',view:'homepage',activeHomePageId:checkpoint.projectHomeId});
for (let i=0;i<100 && !historyAvailable('undo');i++) await new Promise(resolve=>setTimeout(resolve,10));
assert.equal(homepageEntry(book(),'home').notes,'Notes edited before migration');
assert.equal(stepWorkspaceHistory('undo'),true);
assert.equal(homepageEntry(book(),'home').notes,legacy.homepage.notes);
assert.equal(stepWorkspaceHistory('redo'),true);
assert.equal(homepageEntry(book(),'home').notes,'Notes edited before migration');
await flushBookHistories();

console.log('Planning Canvas passed: original website, mind map, attachments, links and hierarchy; project home, navigation, creation, copy, layout import, Trash, and saved undo across migration.');
