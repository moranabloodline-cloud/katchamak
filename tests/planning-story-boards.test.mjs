import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';
import {newNovel} from '../src/lib/kachamak/seed.ts';
import {useKachamak, normalizeNovelSections, stepWorkspaceHistory} from '../src/lib/kachamak/store.ts';
import {findNodeInNovel} from '../src/lib/kachamak/utils.ts';
import {galleryImageRef, projectImageRefs} from '../src/lib/kachamak/project-image.ts';
import {newKanbanBoard} from '../src/lib/kachamak/kanban.ts';
import {findPlanningStoryBoard, migratePlanningStoryBoards, selectedPlanningStoryBoard} from '../src/lib/kachamak/planning-story-boards.ts';
import {flushBookHistories, historyAvailable, setHistoryOwner} from '../src/lib/kachamak/workspace-history.ts';

const state = useKachamak.getState;
const current = () => state().novels.find(n => n.id === state().activeNovelId);
const note = (id, extras = {}) => ({
  id, title:id, kind:'doc', content:'', synopsis:'', notes:'', status:'', label:'',
  createdAt:1, updatedAt:1, children:[], ...extras,
});
const board = {
  chapters:[{id:'chapter',title:'Chapter 1'}],
  plotlines:[{id:'plot',title:'Main plot',color:'#99aabb'}],
  scenes:[{id:'scene',title:'Crossing',synopsis:'The ferry leaves at dawn.',chapterId:'chapter',plotlineId:'plot',noteId:'draft'}],
};
const ref = galleryImageRef('mock-image');
const legacy = newNovel('Board migration fixture', 'Tester');
legacy.gallery = [{id:'mock-image',kind:'image',name:'Backup attachment',parentId:null,image:'data:image/png;base64,aGVsbG8='}];
legacy.sections.binder = [note('draft',{title:'Chapter 1',content:'<p>Manuscript stays here</p>'}),note('legacy-child')];
legacy.sections.planning = [note('existing-plan',{children:[note('existing-kanban',{kanban:newKanbanBoard()})]})];
legacy.homepage = {locked:false,blocks:[{id:'link',layout:'note',width:'standard',title:'Story link',text:'',target:{kind:'page',id:'legacy-board'}}]};
const oldPage = {id:'legacy-board',title:'Story structure',parentId:'home',locked:false,mode:'canvas',color:'#aabbcc',
  synopsis:'<p>A synopsis</p>',notes:'<p>Annotated <strong>notes</strong></p>',
  storyBoard:board,blocks:[{id:'image',layout:'image',width:'standard',title:'Source',text:'',image:ref,at:{x:0,y:0}}]};
legacy.homePages = [oldPage,
  {...oldPage,id:'legacy-child',title:'Related arc',parentId:oldPage.id,locked:true,blocks:[]},
  {id:'plain-canvas',title:'Canvas child',parentId:oldPage.id,locked:false,blocks:[]},
];
const before = JSON.stringify(legacy);
const snapshot = book => ({novels:[book],collections:[]});
assert.ok(validCloudLibrary(snapshot(legacy)));
const migrated = migratePlanningStoryBoards(legacy);
assert.equal(JSON.stringify(legacy), before);
assert.equal(migratePlanningStoryBoards(migrated), migrated);
assert.deepEqual(migratePlanningStoryBoards(JSON.parse(before)), JSON.parse(JSON.stringify(migrated)));
assert.equal(migrated.sections.planning[0], legacy.sections.planning[0]);
assert.equal(migrated.sections.binder, legacy.sections.binder);
const folder = migrated.sections.planning.at(-1);
assert.equal(folder.title,'Story Boards');
assert.equal(folder.icon,'folder');
assert.equal(folder.children.length,1);
const moved = folder.children[0];
assert.equal(moved.id,oldPage.id);
for (const key of ['title','synopsis','notes','color']) assert.equal(moved[key],oldPage[key]);
assert.deepEqual(moved.storyBoardPage.storyBoard,board);
assert.deepEqual(moved.storyBoardPage.blocks,oldPage.blocks);
assert.equal(moved.children[0].id,findPlanningStoryBoard(migrated,'legacy-child').id);
assert.notEqual(moved.children[0].id,'legacy-child','Colliding old Canvas address resolves to the migrated board, not the Binder note');
assert.equal(moved.children[0].storyBoardPage.locked,true);
assert.equal(migrated.homePages[0].id,'plain-canvas');
assert.equal(migrated.homePages[0].parentId,'home');
assert.equal(migrated.homepage,legacy.homepage);
assert.deepEqual([...projectImageRefs(migrated)], [ref]);
assert.ok(validCloudLibrary(snapshot(migrated)));
const invalid = structuredClone(migrated);
findNodeInNovel(invalid,moved.id).node.storyBoardPage.storyBoard.scenes[0].plotlineId = 'missing-axis';
assert.equal(validCloudLibrary(snapshot(invalid)),false);
const originalRoot = {...JSON.parse(before), homepage:{...oldPage,id:undefined,parentId:undefined}, homePages:[{...legacy.homePages[2],parentId:'home'}]};
const movedRoot = migratePlanningStoryBoards(originalRoot);
assert.equal(movedRoot.homepageRemoved,true);
assert.equal(movedRoot.homePages[0].parentId,null);
assert.equal(findPlanningStoryBoard(movedRoot,'home').title,oldPage.title);
assert.ok(validCloudLibrary(snapshot(movedRoot)));

const restored = useKachamak.persist.getOptions().migrate({
  novels:[JSON.parse(before)],activeNovelId:legacy.id,activeHomePageId:'legacy-child',activeTab:'binder',
  activePane:'b',paneAId:'draft',selectedNodeId:'draft',view:'homepage',
},85);
useKachamak.setState(restored);
assert.equal(state().view,'write');
assert.equal(state().activeTab,'planning');
assert.equal(state().paneAId,'draft');
assert.equal(state().paneBId,moved.children[0].id);
assert.equal(selectedPlanningStoryBoard(state()).id,moved.children[0].id);
assert.equal(state().openHomePage(legacy.id,oldPage.id),true);
assert.equal(state().selectedNodeId,moved.id);
assert.equal(state().openNoteTab(moved.id),null);
assert.equal(selectedPlanningStoryBoard(state()).id,moved.id);

const plan = state().addNode('planning', 'existing-plan', 'doc', 'Editable chapter');
const child = state().addNode('planning', plan, 'doc', 'Child belongs to chapter');
state().updateNode('planning',plan,{
  content:'<h1>Title</h1><p><strong>First</strong></p><p>Second</p>',
  synopsis:'Synopsis', notes:'Notes', label:'Arc', icon:'star', color:'#aabbcc', links:['draft'],
});
state().select(plan);
const readPlan = () => findNodeInNovel(current(), plan).node;
const plain = structuredClone(readPlan());
await Promise.resolve();
assert.equal(state().convertNote('planning',plan),true);
assert.equal(state().selectedNodeId, plan);
assert.equal(readPlan().kind,'folder');
assert.equal(readPlan().icon,'folder');
for (const key of ['id','title','content','synopsis','notes','color','label','links','children']) assert.deepEqual(readPlan()[key],plain[key]);
assert.equal(readPlan().children[0].id,child);
assert.equal(stepWorkspaceHistory('undo'),true);
assert.equal(readPlan().kind,'doc');
assert.equal(stepWorkspaceHistory('redo'),true);
assert.equal(readPlan().kind,'folder');
const transfer = JSON.parse(JSON.stringify(current()));
normalizeNovelSections(transfer);
assert.equal(findNodeInNovel(transfer,plan).node.content,plain.content);
useKachamak.setState({novels:[transfer]});
assert.equal(state().convertNote('planning',plan),true);
assert.equal(readPlan().kind,'doc');
assert.equal(readPlan().icon,'star');
assert.equal(readPlan().content,plain.content);
assert.equal(readPlan().children[0].id,child);
const prompt = state().addNode('prompts',null,'prompt');
const map = state().addNode('maps',null,'doc');
const chapter = state().addNode('binder',null,'chapter');
const ordinaryEvent = state().addNode('binder',null,'doc');
state().updateNode('binder',ordinaryEvent,{timelineKind:'event'});
for (const [section,id] of [['planning',moved.id],['planning','existing-kanban'],['prompts',prompt],['maps',map],['binder',chapter],['binder',ordinaryEvent]]) {
  assert.equal(state().convertNote(section,id),false,id);
}
assert.equal(state().addNode('codex',null,'story-board'),null);
state().setTab('planning');
const newBoardId = state().addNode('planning','existing-plan','story-board','Fresh Story Board');
const latest = () => findNodeInNovel(current(),newBoardId).node.storyBoardPage.storyBoard;
const next = {...latest(), chapters:latest().chapters.map((chapter,i) => i ? chapter : {...chapter,title:'Revised chapter'})};
await Promise.resolve();
assert.equal(state().changePlanningStoryBoard(legacy.id,newBoardId,{type:'storyBoard',previous:latest(),next}),true);
assert.equal(latest().chapters[0].title,'Revised chapter');
assert.equal(stepWorkspaceHistory('undo'),true);
assert.notEqual(latest().chapters[0].title,'Revised chapter');
assert.equal(stepWorkspaceHistory('redo'),true);
assert.equal(latest().chapters[0].title,'Revised chapter');
assert.equal(state().changePlanningStoryBoard(legacy.id,newBoardId,{type:'lock',locked:true}),true);
assert.equal(state().changePlanningStoryBoard(legacy.id,newBoardId,{type:'storyBoard',previous:latest(),next:board}),false);
state().moveNodeTo('planning',newBoardId,'research',null);
assert.equal(findNodeInNovel(current(),newBoardId).section,'planning');
state().deleteNode('planning',newBoardId);
assert.ok(validCloudLibrary(snapshot(current())));
const deleted = current().trash.find(item => item.node.id === newBoardId);
assert.equal(state().restoreFromTrash(deleted.id),undefined);
assert.equal(latest().chapters[0].title,'Revised chapter');
assert.ok(validCloudLibrary(snapshot(current())));

// A saved Canvas edit can still be undone after the board is moved.
state().closeNovel();
const oldBook = JSON.parse(before);
setHistoryOwner('story-board-migration-test');
useKachamak.setState({novels:[oldBook], activeNovelId:oldBook.id, activeTab:'binder', view:'homepage', activeHomePageId:oldPage.id});
const previous = oldBook.homePages[0].storyBoard;
const edited = {...previous, scenes:previous.scenes.map(scene => ({...scene,title:'Updated before upgrade'}))};
assert.equal(state().changeHomepage(oldBook.id,{type:'storyBoard',previous,next:edited},oldPage.id),true);
const checkpoint = JSON.parse(JSON.stringify(current()));
await flushBookHistories();
state().closeNovel();
setHistoryOwner(null);
normalizeNovelSections(checkpoint);
setHistoryOwner('story-board-migration-test');
useKachamak.setState({novels:[checkpoint],activeNovelId:oldBook.id,activeTab:'planning',view:'write',selectedNodeId:oldPage.id});
for (let attempt = 0; attempt < 100 && !historyAvailable('undo'); attempt++) await new Promise(resolve => setTimeout(resolve,10));
assert.equal(findPlanningStoryBoard(current(),oldPage.id).storyBoardPage.storyBoard.scenes[0].title,'Updated before upgrade');
assert.equal(stepWorkspaceHistory('undo'),true);
assert.equal(findPlanningStoryBoard(current(),oldPage.id).storyBoardPage.storyBoard.scenes[0].title,'Crossing');
assert.equal(stepWorkspaceHistory('redo'),true);
assert.equal(findPlanningStoryBoard(current(),oldPage.id).storyBoardPage.storyBoard.scenes[0].title,'Updated before upgrade');
await flushBookHistories();
console.log('Story Boards migrate with stable addresses, data, history and assets. Plain note conversion preserves rich text, links and subpages.');
