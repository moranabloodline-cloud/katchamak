import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import 'fake-indexeddb/auto';
import {moveKanbanCard, moveKanbanColumn, newKanbanBoard, validKanban, cardEntry, recordCardActivity, updateKanbanCard} from '../src/lib/kachamak/kanban.ts';
import {useKachamak, stepWorkspaceHistory, isUsableBackup, normalizeNovelSections} from '../src/lib/kachamak/store.ts';
import {validCloudLibrary} from '../src/lib/kachamak/cloud-write-validation.mjs';
import {CLOUD_NOTE_LEVELS, findNode, findNodeInNovel, forEachNode} from '../src/lib/kachamak/utils.ts';
import {newNovel} from '../src/lib/kachamak/seed.ts';
import {migratePlanningKanban, selectedPlanningBoard} from '../src/lib/kachamak/planning-kanban.ts';
import {workspaceTabs} from '../src/lib/kachamak/workspace-tabs.ts';
import {flushBookHistories, historyAvailable, setHistoryOwner} from '../src/lib/kachamak/workspace-history.ts';

const state = useKachamak.getState;
const board = newKanbanBoard();
const card = id => ({id,title:id,description:'Keep this line.\nAnd this one.',priority:'High',due:'2027-02-01'});
board.columns[0].cards.push(card('a'),card('b'),card('c'));
const moved = moveKanbanCard(board,'a','doing');
assert.deepEqual(moved.columns[1].cards,[board.columns[0].cards[0]]);
assert.deepEqual(moved.columns[0].cards.map(c=>c.id),['b','c']);
assert.deepEqual(moveKanbanCard(moved,'a','todo','c').columns[0].cards.map(c=>c.id),['b','a','c']);
assert.deepEqual(moveKanbanCard(board,'a','todo').columns[0].cards.map(c=>c.id),['b','c','a']);
assert.equal(moveKanbanCard(board,'b','todo','c'),board);
assert.equal(moveKanbanCard(board,'a','missing'),board);
assert.equal(moveKanbanCard(board,'a','doing','b'),board);
assert.equal(moveKanbanCard(board,'a','todo','a'),board);
assert.deepEqual(moveKanbanColumn(moved,'doing',1).columns.map(c=>c.id),['todo','done','doing']);
assert.equal(moveKanbanColumn(moved,'todo',-1),moved);
assert.ok(validKanban(moved));
const duplicate = structuredClone(moved);
duplicate.columns[0].cards.push(card('a'));
assert.equal(validKanban(duplicate),false);
assert.equal(validKanban({columns:[null]}),false);

state().createNovel('Board integration','Tester');
const bookId=state().activeNovelId;
const book=()=>state().novels.find(n=>n.id===bookId);
state().setTab('planning');
const root=state().addNode('planning',null,'kanban-board','First draft');
const child=state().addNode('planning',root,'kanban-board','Revision');
const other=state().addNode('planning',null,'kanban-board','Editorial');
const getBoard=id=>findNode(book().sections.planning,id);
assert.equal(getBoard(root).children[0].id,child);
state().updateNode('planning',child,{kanban:board});
await Promise.resolve();
state().updateNode('planning',child,{kanban:moved});
assert.ok(stepWorkspaceHistory('undo'));
assert.deepEqual(getBoard(child).kanban,board);
assert.ok(stepWorkspaceHistory('redo'));
assert.deepEqual(getBoard(child).kanban,moved);
state().updateNode('planning',child,{kanban:duplicate});
assert.deepEqual(getBoard(child).kanban,moved);
state().moveNodeTo('planning',root,'planning',child);
assert.ok(book().sections.planning.some(n=>n.id===root));
state().moveNodeTo('planning',child,'planning',other);
assert.equal(getBoard(other).children[0].id,child);
assert.deepEqual(getBoard(other).kanban,newKanbanBoard());
assert.deepEqual(getBoard(child).kanban,moved);
const saved=JSON.parse(JSON.stringify(book()));
assert.ok(isUsableBackup(saved));
assert.ok(validCloudLibrary({novels:[saved],collections:[]}));
assert.deepEqual(findNode(saved.sections.planning,child).kanban,moved);
findNode(saved.sections.planning,child).kanban=duplicate;
assert.equal(validCloudLibrary({novels:[saved],collections:[]}),false);
findNode(saved.sections.planning,child).kanban=moved;
delete saved.sections.kanban;
assert.ok(isUsableBackup(saved));
normalizeNovelSections(saved);
assert.deepEqual(saved.sections.kanban,[]);
const cover='gallery:illustration';
state().editGallery(bookId,{type:'add',entries:[{kind:'image',id:'illustration',parentId:null,name:'Cover',image:'data:image/png;base64,AAAA'}]});
const detailed=updateKanbanCard(moved,'a',current=>recordCardActivity({
  ...current, start:'2027-01-01', complete:true, labels:[{name:'Draft',color:'#879abc'}], members:['Mira'],
  checklists:[{id:'proof',title:'Proof',items:[{id:'read',text:'Read aloud',done:true}]}],
  feed:[cardEntry('comment','Mira','Written before the move')], cover,
},'Mira','completed this card'));
const withMove=moveKanbanCard(detailed,'a','done',null,'Mira');
const updated=withMove.columns[2].cards[0];
assert.equal(updated.feed.at(-1).text,'moved this card from In progress to Done');
assert.deepEqual(updated.feed.slice(0,-1),detailed.columns[1].cards[0].feed);
assert.equal(moveKanbanCard(withMove,'a','done',null,'Mira'),withMove);
for (const invalidPatch of [
  {members:['Mira','mira']}, {checklists:[{id:'x',title:'List'}]}, {complete:'yes'},
  {feed:[{kind:'comment',author:'Mira',text:'Hi',at:0}]}, {labels:[{name:'X',color:'invalid'}]},
  {start:'2030-01-01'}, {cover:'https://example.com/photo.png'},
]) {
  assert.equal(validKanban(updateKanbanCard(withMove,'a',c=>({...c,...invalidPatch}))),false);
}
state().updateNode('planning',child,{kanban:withMove});
assert.deepEqual(getBoard(child).kanban,withMove);
await Promise.resolve();
state().updateNode('planning',child,{kanban:updateKanbanCard(withMove,'a',c=>({...c,cover:'gallery:missing'}))});
assert.deepEqual(getBoard(child).kanban,withMove,'An unavailable cover must be rejected');
const restored=JSON.parse(JSON.stringify(book()));
assert.ok(validCloudLibrary({novels:[restored],collections:[]}));
assert.deepEqual(findNode(restored.sections.planning,child).kanban.columns[2].cards[0],updated);
restored.gallery=[];
assert.equal(isUsableBackup(restored),false);
assert.throws(()=>state().editGallery(bookId,{type:'remove',id:'illustration'}),/in use/);
state().deleteNode('planning',child);
assert.throws(()=>state().editGallery(bookId,{type:'remove',id:'illustration'}),/in use/);
state().createNovel('Another book','Tester');
assert.equal(state().novels.find(n=>n.id===state().activeNovelId).sections.kanban.length,0);

const note = (id, fields={}) => ({
  id, title:id, kind:'doc', content:'<p><strong>Keep formatting</strong></p>',
  synopsis:'<p>Synopsis</p>', notes:'<p>Notes</p>', status:'Done', label:'Review',
  color:'#514390', createdAt:1, updatedAt:2, children:[], ...fields,
});
const legacy = newNovel('Legacy planning and Kanban','Tester');
const legacySubBoard = note('first-sub-board',{kanban:withMove, icon:'kanban-board', links:['plan-note']});
const legacyBoard = note('first-board',{kanban:board, children:[legacySubBoard]});
const originalPlans = note('plan-folder',{kind:'folder', children:[note('plan-note',{links:['first-board']})]});
const trashedBoard = note('trashed-board',{kanban:board});
legacy.gallery = structuredClone(book().gallery);
legacy.sections.planning = [originalPlans];
legacy.sections.kanban = [legacyBoard];
legacy.trash = [
  {id:'old-root-trash', section:'kanban', parentId:null, node:trashedBoard, originalIndex:0, deletedAt:3},
  {id:'old-child-trash', section:'kanban', parentId:'first-board', node:note('trashed-child',{kanban:board}), deletedAt:3},
];
legacy.hiddenTabs = ['planning'];
const oldBytes = JSON.stringify(legacy);
assert.ok(validCloudLibrary({novels:[legacy], collections:[]}));
const migrated = migratePlanningKanban(legacy);
const folder = migrated.sections.planning.at(-1);
assert.equal(JSON.stringify(legacy),oldBytes,'Migration leaves the input snapshot intact');
assert.equal(migrated.sections.planning[0],originalPlans);
assert.equal(folder.title,'Kanban Boards');
assert.equal(folder.kind,'folder');
assert.deepEqual(folder.children,legacy.sections.kanban);
assert.equal(folder.children[0],legacyBoard);
assert.equal(findNodeInNovel(migrated,legacySubBoard.id).section,'planning');
assert.deepEqual(migrated.trash.map(item=>[item.section,item.parentId,item.node.id]),[
  ['planning',folder.id,trashedBoard.id],['planning',legacyBoard.id,'trashed-child'],
]);
assert.equal(migratePlanningKanban(migrated),migrated);
assert.equal(migratePlanningKanban(JSON.parse(oldBytes)).sections.planning.at(-1).id,folder.id,'Stable across independent reads');
assert.ok(workspaceTabs(migrated).some(tab=>tab.key==='planning'));
assert.ok(!workspaceTabs(migrated).some(tab=>tab.key==='kanban'));
assert.ok(validCloudLibrary({novels:[migrated],collections:[]}));

const restoredState = useKachamak.persist.getOptions().migrate({
  novels:[JSON.parse(oldBytes)], activeNovelId:legacy.id, activeTab:'kanban', selectedNodeId:legacySubBoard.id,
},84);
assert.equal(restoredState.activeTab,'planning');
assert.equal(restoredState.selectedNodeId,legacySubBoard.id);
useKachamak.setState(restoredState);
assert.equal(selectedPlanningBoard(state()).id,legacySubBoard.id);
state().setTab('binder');
assert.equal(selectedPlanningBoard(state()),null);
state().setTab('kanban');
assert.equal(state().activeTab,'planning');
assert.equal(selectedPlanningBoard(state()).id,legacySubBoard.id);
state().select('plan-note');
assert.equal(selectedPlanningBoard(state()),null);
assert.equal(state().restoreFromTrash('old-root-trash'),undefined);
assert.equal(state().restoreFromTrash('old-child-trash'),undefined);
const restoredBook = () => state().novels.find(novel=>novel.id===legacy.id);
assert.equal(findNode(restoredBook().sections.planning,folder.id).children[0].id,trashedBoard.id);
assert.equal(findNode(restoredBook().sections.planning,legacyBoard.id).children.at(-1).id,'trashed-child');
state().moveTreeNotes(legacy.id,'planning',[{id:legacyBoard.id,parentId:folder.id}],originalPlans.id);
assert.equal(findNode(restoredBook().sections.planning,originalPlans.id).children.at(-1).id,legacyBoard.id);
assert.equal(findNode(restoredBook().sections.planning,legacyBoard.id).children[0].id,legacySubBoard.id);
state().updateNode('planning',folder.id,{title:'My boards'});
state().moveNodeTo('planning',folder.id,'planning',originalPlans.id);
assert.equal(migratePlanningKanban(restoredBook()),restoredBook());
assert.equal(findNode(restoredBook().sections.planning,folder.id).title,'My boards');
assert.ok(validCloudLibrary({novels:[restoredBook()],collections:[]}));

const deep = newNovel('Maximal legacy nesting','Tester');
deep.sections.kanban = Array.from({length:CLOUD_NOTE_LEVELS},(_,index)=>index+1)
  .reduceRight((children,level)=>[note('depth-'+level,{children,kanban:board})],[]);
assert.ok(validCloudLibrary({novels:[deep],collections:[]}));
assert.ok(validCloudLibrary({novels:[migratePlanningKanban(deep)],collections:[]}), 'The wrapper must not invalidate a previously valid deepest branch');

// Old undo and redo entries can change the shape of either tree, including Trash.
setHistoryOwner('legacy-board-writer');
useKachamak.setState({novels:[JSON.parse(oldBytes)], activeNovelId:legacy.id, activeTab:'kanban'});
state().updateNode('kanban',legacyBoard.id,{kanban:moved});
await Promise.resolve();
state().deleteNode('kanban',legacySubBoard.id);
await Promise.resolve();
assert.ok(stepWorkspaceHistory('undo'));
await flushBookHistories();
const legacyCheckpoint = JSON.parse(JSON.stringify(restoredBook()));
state().closeNovel();
setHistoryOwner(null);
normalizeNovelSections(legacyCheckpoint);
setHistoryOwner('legacy-board-writer');
useKachamak.setState({novels:[legacyCheckpoint], activeNovelId:legacy.id, activeTab:'planning'});
for(let attempt=0;attempt<100&&!historyAvailable('redo');attempt++) await new Promise(resolve=>setTimeout(resolve,10));
assert.ok(stepWorkspaceHistory('redo'));
assert.ok(restoredBook().trash.some(item=>item.section==='planning'&&item.node.id===legacySubBoard.id));
assert.ok(stepWorkspaceHistory('undo'));
assert.equal(findNodeInNovel(restoredBook(),legacySubBoard.id).section,'planning');
assert.ok(stepWorkspaceHistory('undo'));
assert.deepEqual(findNodeInNovel(restoredBook(),legacyBoard.id).node.kanban,board);
await flushBookHistories();

// Private project backups can be supplied locally without adding any manuscript to git.
const backupDir = process.env.DRAFTOPUS_MIGRATION_BACKUP_DIR;
if(backupDir){
  let leviathanFound=false;
  for(const name of readdirSync(backupDir).filter(name=>name.endsWith('.json'))){
    const original = JSON.parse(readFileSync(join(backupDir,name),'utf8'));
    assert.ok(isUsableBackup(original), name);
    const migrated = migratePlanningKanban(original);
    assert.ok(validCloudLibrary({novels:[migrated],collections:[]}), name);
    const reloaded = JSON.parse(JSON.stringify(migrated));
    normalizeNovelSections(reloaded);
    assert.deepEqual(reloaded.sections.planning.slice(0,original.sections.planning.length),original.sections.planning,name);
    assert.deepEqual(reloaded.gallery,original.gallery,name);
    if(original.sections.kanban.length) assert.deepEqual(reloaded.sections.planning.at(-1).children,original.sections.kanban,name);
    for(const [key, nodes] of Object.entries(original.sections)){
      if(key!=='planning' && key!=='kanban') assert.deepEqual(reloaded.sections[key],nodes,name);
    }
    const boards=[];
    forEachNode(original.sections.kanban,node=>{if(node.kanban) boards.push(node);});
    const leviathan=boards.find(node=>node.title.includes('The Leviathan Method'));
    if(leviathan && original.demo?.source){
      leviathanFound=true;
      assert.equal(leviathan.kanban.columns.length,11);
      const cards=leviathan.kanban.columns.flatMap(column=>column.cards);
      assert.equal(cards.length,53);
      assert.equal(cards.filter(card=>card.cover).length,12);
      assert.equal(cards.flatMap(card=>card.checklists??[]).flatMap(checklist=>checklist.items).length,159);
      assert.deepEqual(findNodeInNovel(reloaded,leviathan.id).node,leviathan);
    }
    console.log(`Verified ${name} (${boards.length} legacy boards)`);
  }
  assert.ok(leviathanFound,'The source demo backup must include the complete Leviathan board');
}
console.log('Kanban ordering, nesting, migration, persisted undo/redo, cloud validation and backup round-trip passed.');
