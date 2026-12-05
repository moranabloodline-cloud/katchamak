import assert from 'node:assert/strict';
import {projectImageSrc} from '../src/lib/kachamak/project-image.ts';
import {migrateLibraryArtwork} from '../src/lib/kachamak/migrate-gallery-images.ts';
import {calendarPreset} from '../src/lib/kachamak/story-calendar.ts';
import { Database } from 'bun:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import {libraryRequestLimit} from '../src/lib/kachamak/cloud-library-limits.ts';
import {createLibraryNotePatch} from '../src/lib/kachamak/cloud-note-patch.mjs';
import { gzipSync } from 'node:zlib';
import { Window } from 'happy-dom';
import { indexedDB } from 'fake-indexeddb';
import { accountApi } from '../scripts/accounts-runtime.mjs';
import { cloudLibraryApi, validCloudLibrary } from '../scripts/cloud-library-runtime.mjs';
globalThis.accountApi = accountApi;
const sql = new Database(':memory:');
for (const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) for (const statement of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint')) if (statement.trim()) sql.exec(statement);
const DB = { prepare(query) { let values=[]; const statement={bind(...v){values=v;return statement;},async run(){const r=sql.query(query).run(...values);return {meta:{changes:r.changes}};},async first(){return sql.query(query).get(...values);},async all(){return {results:sql.query(query).all(...values)};}};return statement;} };
const objects = new Map(); let failPut=false, failIndex=false;
const BUCKET = {
 async put(key,data,options={}) {
   if(failPut || failIndex && key.endsWith('-index.json'))throw new Error('simulated outage');
   const prior=objects.get(key), condition=options.onlyIf;
   if ((condition?.etagDoesNotMatch==='*' && prior) ||
       (condition?.etagMatches && condition.etagMatches!==prior?.etag)) return null;
   const object={data:typeof data==='string'?Buffer.from(data):Buffer.from(data),etag:crypto.randomUUID(),...options};
   objects.set(key,object);
   return object;
 },
 async head(key) { return objects.get(key)??null; },
 async get(key) {const o=objects.get(key);return o?{...o,body:new Blob([o.data]).stream(),text:async()=>o.data.toString(),arrayBuffer:async()=>o.data.buffer.slice(o.data.byteOffset,o.data.byteOffset+o.data.byteLength)}:null;},
 async delete(key) {objects.delete(key);},
 async list({prefix}) {return {objects:[...objects].filter(([k])=>k.startsWith(prefix)).map(([key,o])=>({key,customMetadata:o.customMetadata,size:o.data.length})),truncated:false};}
};
const env={DB,BUCKET,KATCHAMAK_ADMIN_EMAIL:'owner@test.local'};
async function call(user,path='/api/library',method='GET',body,origin='https://test.local',expected=user) {
 const headers={'X-Katchamak-Account':expected}; if(user){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=user;}
 if(method!=='GET')headers.Origin=origin;
 if(body&&!(body instanceof FormData))headers['Content-Type']='application/json';
 const request=new Request('https://test.local'+path,{method,headers,body:body instanceof FormData?body:body?JSON.stringify(body):undefined});
 return cloudLibraryApi(request,env);
}
const a='owner@test.local',b='other@test.local';
assert.equal((await call(null)).status,401);
assert.deepEqual((await (await call(a)).json()).snapshot,{novels:[],collections:[]});
const {newNovel}=await import('../src/lib/kachamak/seed.ts');
const novel=newNovel('Cloud test','Tester');novel.sections.binder.push({id:'note-1',title:'First note',content:'<p>Saved text čćš</p>',children:[],kind:'doc',synopsis:'',notes:'',status:'',label:'',createdAt:1,updatedAt:1});
novel.series='Cloud Saga';novel.seriesIndex='Book 1';novel.archived=false;novel.cover.image='data:image/png;base64,aGVsbG8=';
novel.sections.timeline=[{...structuredClone(novel.sections.binder[0]),id:'cosmic-period',timelineKind:'period',event:{type:'period',start:-7258098600000000,end:1000,precision:'year',endPrecision:'day'},children:[{...structuredClone(novel.sections.binder[0]),id:'nested-period',timelineKind:'period',children:[]}]}];
novel.homepage={mode:'canvas',locked:false,blocks:['a','b'].map((id,i)=>({
  id,layout:'note',title:id,text:'Chapter',width:'standard',at:{x:40+i*112,y:25+i*17},groupId:'chapters'
}))};
const snapshot={novels:[novel],collections:[{id:'collection-1',name:'My collection',projectIds:[novel.id],parentId:null}]};
assert.equal((await call(a,'/api/library','POST',{revision:0,snapshot},'https://evil.local')).status,403);
assert.equal((await call(a,'/api/library','POST',{revision:0,snapshot})).status,200);
assert.deepEqual((await (await call(a)).json()).snapshot,snapshot);

const copiesPath='/api/library/project-copies', third='unrelated@test.local';
await call(b); await call(third);
const gift={email:b,novel};
assert.equal((await call(third,copiesPath,'POST',gift)).status,403);
assert.equal((await call(a,copiesPath,'POST',gift,'https://evil.local')).status,403);
assert.equal((await call(a,copiesPath,'POST',{...gift,email:'absent@test.local'})).status,400);
const deliveries=await Promise.all([call(a,copiesPath,'POST',gift),call(a,copiesPath,'POST',gift)]);
for (const delivery of deliveries) assert.deepEqual(await delivery.json(),{status:'pending',email:b});
assert.deepEqual((await (await call(third,copiesPath)).json()).pending,[]);
const inbox=(await (await call(b,copiesPath)).json()).pending;
assert.equal(inbox.length,1);
const inboxItem=copiesPath+'?id='+inbox[0];
assert.deepEqual(await (await call(third,inboxItem)).json(),{novel:null});
assert.equal((await call(third,inboxItem,'POST')).status,404);
const received=(await (await call(b,inboxItem)).json()).novel;
assert.equal(received.id,inbox[0]);
assert.notEqual(received.id,novel.id);
assert.deepEqual(received.cover,novel.cover);
assert.deepEqual(received.sections,novel.sections);
assert.equal((await call(b,inboxItem,'POST')).status,200);
assert.deepEqual((await (await call(b,copiesPath)).json()).pending,[]);
assert.deepEqual(await (await call(a,copiesPath,'POST',gift)).json(),{status:'delivered',email:b});
assert.deepEqual((await (await call(a)).json()).snapshot,snapshot);
assert.deepEqual((await (await call(b)).json()).snapshot,{novels:[],collections:[]});
assert.equal((await call(a,'/api/library','POST',{revision:0,snapshot})).status,409);
const badCover=structuredClone(snapshot);badCover.novels[0].cover.image='https://tracking.invalid/cover.svg';assert.equal((await call(a,'/api/library','POST',{revision:1,snapshot:badCover})).status,400);
const invalid=structuredClone(snapshot);invalid.collections[0].parentId='collection-1';
assert.equal((await call(a,'/api/library','POST',{revision:1,snapshot:invalid})).status,400);
failPut=true;const newer=structuredClone(snapshot);newer.novels[0].title='Unsaved';
assert.equal((await call(a,'/api/library','POST',{revision:1,snapshot:newer})).status,503);failPut=false;
assert.deepEqual((await (await call(a)).json()).snapshot,snapshot);
const data=new FormData();data.set('file',new File(['private attachment'],'test.txt'));
const attachment=await (await call(a,'/api/library/files/'+novel.id,'POST',data)).json();
assert.equal((await call(b,'/api/library/files/'+novel.id+'/'+attachment.id)).status,404);
const downloaded=await call(a,'/api/library/files/'+novel.id+'/'+attachment.id);
assert.equal(downloaded.headers.get('Content-Disposition'), "attachment; filename*=UTF-8''test.txt");
assert.equal(await downloaded.text(),'private attachment');
assert.deepEqual((await (await call(a)).json()).snapshot,snapshot,'Project JSON is unchanged by attachment upload; embedded cover stays in JSON');
assert.equal((await (await call(a,'/api/library/files/'+novel.id)).json()).files[0].name,'test.txt');
// A second account using the same project ID still has a separate private file namespace.
await call(b,'/api/library','POST',{revision:0,snapshot});
assert.equal((await call(b,'/api/library/files/'+novel.id+'/'+attachment.id)).status,404);
assert.equal((await call(b,'/api/library','GET',undefined,'https://test.local',a)).status,409,'A stale window cannot read another account library');
assert.equal((await call(b,'/api/library','POST',{revision:1,snapshot},'https://test.local',a)).status,409,'A stale window cannot copy the previous account library into the new account');
const dom=new Window({url:'https://test.local'});globalThis.window=dom;globalThis.document=dom.document;let browserStorageWrites=0;
globalThis.localStorage={getItem(){throw new DOMException('Storage denied','SecurityError');},setItem(){browserStorageWrites++;throw new DOMException('Storage full','QuotaExceededError');},removeItem(){throw new DOMException('Storage denied','SecurityError');}};
let browserUser=a,browserDemoRequests=0;
const overviewUser='overview@test.local';
globalThis.fetch=async(path,init={})=>{
 if(path==='/api/library/demo/install')browserDemoRequests++;
 const headers=new Headers(init.headers);
 headers.set('oai-authenticated-user-id',browserUser);
 headers.set('oai-authenticated-user-email',browserUser);
 if(!headers.has('X-Katchamak-Account'))headers.set('X-Katchamak-Account',browserUser);
 if(init.method&&init.method!=='GET')headers.set('Origin','https://test.local');
 const request=new Request('https://test.local'+path,{...init,headers});
 if(path!=='/api/account')return cloudLibraryApi(request,env);
 const response=await accountApi(request,env);
 if(!response.ok||browserUser===overviewUser)return response;
 const legacyProfile=await response.json();
 delete legacyProfile.libraryOverview;
 return Response.json(legacyProfile);
};
const cloud=await import('../src/lib/kachamak/cloud-library.ts');
const {normalizeNovelSections,useKachamak}=await import('../src/lib/kachamak/store.ts');
const {useCollections}=await import('../src/lib/kachamak/collections-store.ts');
const {useLibraryPreferences}=await import('../src/lib/kachamak/library-preferences.ts');
const earlyResponse=await call(a,'/api/library/demo/install','POST');
window.draftopusLibraryPrefetch={owner:a,result:Promise.resolve({response:earlyResponse,data:await earlyResponse.json()}),cancel(){}};
await cloud.initializeWebLibrary();assert.equal(cloud.useWebLibrary.getState().ready,true,'Cloud library opens when browser storage is full and blocked');assert.equal(useKachamak.getState().novels[0].title,'Cloud test');
assert.equal(browserDemoRequests,0,'A verified account reuses its early snapshot without a second request');
assert.equal(window.draftopusLibraryPrefetch,undefined);
await cloud.saveWebLibrary(); // Establish a baseline after startup artwork migration.
// Cloud serialization is lazy: UI-only actions do no cloud work and a typing
// burst serializes once at Save, while edits made during a request are drained.
const stringify=JSON.stringify;let serializations=0;
JSON.stringify=function(value,...args){if(value?.novels===useKachamak.getState().novels&&value?.collections&&value?.editorAppearance)serializations++;return stringify(value,...args);};
try {
 const beforeNavigation = (await (await call(a)).json()).revision;
 useKachamak.setState({activeNovelId:novel.id,activeTab:'binder',selectedNodeId:'note-1',paneAId:'note-1'});
 useKachamak.getState().setTab('codex');
 useKachamak.getState().setView('split');
 useKachamak.getState().setActivePane('b');
 useLibraryPreferences.getState().setLocation('collection-1');
 useLibraryPreferences.getState().toggleExpanded('collection-1');
 assert.match(window.location.hash, /tab=codex&view=split/);
 assert.match(window.location.hash, /pane=b/);
 assert.equal(cloud.useWebLibrary.getState().pending,false,'Navigation does not mark library content pending');
 await new Promise(resolve=>setTimeout(resolve,650));
 await cloud.saveWebLibrary();
 assert.equal((await (await call(a)).json()).revision,beforeNavigation,'Navigation and explicit Save without edits do not send the library');
 assert.equal(serializations,0,'Navigation does not serialize manuscript content, even after the debounce window');
 useKachamak.getState().setTab('binder');
 useKachamak.getState().setView('write');
 useKachamak.getState().setActivePane('a');
 const beforeUI=(await (await call(a)).json()).revision;
 useKachamak.getState().setEditorSpellCheck(false);
 assert.equal(cloud.useWebLibrary.getState().pending,true,'Spelling changes schedule an authenticated preference save');
 await cloud.saveWebLibrary();assert.equal(serializations,1,'The spelling choice is serialized once at Save');
 assert.ok((await (await call(a)).json()).revision>beforeUI);
 assert.equal((await (await call(a)).json()).snapshot.editorAppearance.spellCheck,false,'Off is stored as false');
 assert.equal((await (await call(a)).json()).snapshot.view,'write','Real saves still include the current workspace view');
 const manuscriptBeforeFormat=JSON.stringify(useKachamak.getState().novels);
 useKachamak.getState().setEditorSize(18);
 useKachamak.getState().setPageFormat({indent:1.5,paragraphGap:0.5,width:60,layout:'stacked',colorizeAnnotations:false});
 assert.equal(cloud.useWebLibrary.getState().pending,true,'Page presentation preferences are saved to the authenticated library');
 assert.equal(JSON.stringify(useKachamak.getState().novels),manuscriptBeforeFormat,'Format never rewrites manuscript data');
 const concurrent=await (await call(a)).json();
 assert.equal((await call(a,'/api/library','POST',{revision:concurrent.revision,snapshot:{...concurrent.snapshot,view:'split'}})).status,200);
 await cloud.saveWebLibrary();
 const formatted=(await (await call(a)).json()).snapshot;
 assert.equal(formatted.editorAppearance.spellCheck,false,'Revision reconciliation preserves pending spelling choice');
 assert.equal(validCloudLibrary({...formatted,editorAppearance:{...formatted.editorAppearance,spellCheck:'false'}}),false,'Server rejects nonboolean spelling values');
 assert.equal(formatted.editorAppearance.size,18);assert.equal(formatted.editorAppearance.page.width,60,'A newer navigation revision cannot drop pending page preferences');
 assert.equal(validCloudLibrary({...formatted,editorAppearance:{...formatted.editorAppearance,page:{...formatted.editorAppearance.page,width:'invalid'}}}),false);
 serializations=0;
 for(let i=0;i<30;i++)useKachamak.getState().updateNode('binder','note-1',{content:`<p>Typing ${i}</p>`});
 assert.equal(serializations,0,'Typing does not serialize the whole cloud library');
 assert.equal(cloud.useWebLibrary.getState().pending,true);
 await cloud.saveWebLibrary();assert.equal(serializations,1,'One snapshot per saved typing burst');
 assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,'<p>Typing 29</p>');
 const stateBeforeNoop=useKachamak.getState();
 stateBeforeNoop.updateNode('binder','note-1',{content:'<p>Typing 29</p>'});
 assert.equal(useKachamak.getState(),stateBeforeNoop,'Blur with unchanged HTML does not update the project');
 const fetch=globalThis.fetch;let writes=0;
 globalThis.fetch=async(path,init)=>{
   const response=await fetch(path,init);
   if(path==='/api/library'&&init?.method==='POST'&&++writes===1)useKachamak.getState().updateNode('binder','note-1',{content:'<p>Typed during save</p>'});
   return response;
 };
 try{useKachamak.getState().updateNode('binder','note-1',{content:'<p>First save</p>'});await cloud.saveWebLibrary();}
 finally{globalThis.fetch=fetch;}
 assert.equal(writes,2,'Save drains a newer edit arriving during the first request');
 assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,'<p>Typed during save</p>');
 assert.equal(cloud.useWebLibrary.getState().pending,false);
 writes=0;
 globalThis.fetch=async(path,init)=>{
   const response=await fetch(path,init);
   if(path==='/api/library'&&init?.method==='POST'&&++writes===1)useKachamak.getState().setTab('planning');
   return response;
 };
 try{useKachamak.getState().updateNode('binder','note-1',{content:'<p>Save while navigating</p>'});await cloud.saveWebLibrary();}
 finally{globalThis.fetch=fetch;}
 assert.equal(writes,1,'Navigation during an in-flight save does not queue another upload');
 useKachamak.getState().setTab('binder');
}finally{JSON.stringify=stringify;}
cloud.useWebLibrary.setState({ready:false});
useKachamak.setState({view:'split',activeNovelId:null,activeTab:'codex',selectedNodeId:null,paneAId:null});
await cloud.initializeWebLibrary();
assert.equal(useKachamak.getState().view,'write','Reopening restores the saved Write view');
assert.equal(useKachamak.getState().editorSize,18,'Reopening restores page typography');
assert.equal(useKachamak.getState().pageFormat.layout,'stacked');
assert.equal(useKachamak.getState().editorSpellCheck,false,'Reopening restores spelling off');
useKachamak.getState().setEditorSpellCheck(true);await cloud.saveWebLibrary();cloud.useWebLibrary.setState({ready:false});useKachamak.setState({editorSpellCheck:false});await cloud.initializeWebLibrary();assert.equal(useKachamak.getState().editorSpellCheck,true,'Reload restores the last saved on choice');
assert.equal(useKachamak.getState().activeNovelId,novel.id);
assert.equal(useKachamak.getState().activeTab,'binder');
assert.equal(useKachamak.getState().selectedNodeId,'note-1');
assert.equal(useKachamak.getState().paneAId,'note-1');
useKachamak.getState().setView('list');
await cloud.saveWebLibrary();
await cloud.reloadWebLibrary();
assert.equal(useKachamak.getState().view,'list','Library reload preserves the current view');
// Reload immediately after navigation, before the debounce/cloud save completes.
const beforeRoute=(await (await call(a)).json()).revision;
useKachamak.getState().setView('write');
useLibraryPreferences.getState().setLocation(null);
useLibraryPreferences.getState().toggleExpanded('collection-1');
useKachamak.setState({activeNovelId:novel.id,activeTab:'binder',selectedNodeId:'note-1',paneAId:'note-1'});
assert.ok(window.location.hash.includes('project='+novel.id));
assert.equal((await (await call(a)).json()).revision,beforeRoute);
cloud.useWebLibrary.setState({ready:false});
useKachamak.setState({activeNovelId:null,selectedNodeId:null,paneAId:null,view:'split'});
useLibraryPreferences.setState({selectedCollection:'collection-1',expanded:['collection-1']});
await cloud.initializeWebLibrary();
assert.equal(useKachamak.getState().activeNovelId,novel.id,'URL restores project without a cloud navigation save');
assert.equal(useKachamak.getState().selectedNodeId,'note-1');
assert.equal(useKachamak.getState().view,'write');
assert.equal(useLibraryPreferences.getState().selectedCollection,null,'This tab restores its latest library location');
assert.deepEqual(useLibraryPreferences.getState().expanded,[],'This tab restores its collection expansion without a cloud save');
// New workspace metadata must survive the same authenticated cloud save as prose.
const writer=useKachamak.getState();
writer.moveWorkspaceTab(novel.id,'research','binder');
const savedTabOrder=[...useKachamak.getState().novels[0].tabOrder];
writer.updateNode('binder','note-1',{image:'data:image/png;base64,aW1hZ2U='});
const documentTarget={amount:1200,unit:'words',minimum:800,allowance:200,showOverrun:true,showAllowance:true,notifications:true};
writer.updateNode('binder','note-1',{documentTarget});
writer.updateNode('binder','note-1',{hiddenDetailBlocks:['aliases','codex']});
writer.updateNode('binder','note-1',{detailBlockOrder:['codex','image','aliases'],collapsedDetailBlocks:['image']});
assert.equal(writer.updateNovelSettings(novel.id,{language:'en-US',genres:['Science Fiction','Thriller'],subgenres:['Cyberpunk','Near Future'],chapterCount:21,targetAudience:'Adult speculative fiction readers',tones:['Melancholic'],writingStyles:['Poetic'],plotTechniques:['Corruption Exposed'],sellingPoints:['Rich Worldbuilding'],explicitContent:true}),true);
const target=writer.addNode('codex',null,'doc','Černobog');
writer.updateNode('codex',target,{aliases:['Cernobog']});
const familyMember=writer.addNode('codex',null,'doc','Rowan');
const familyTree=writer.addNode('family',null,'doc','Rowan family');
writer.updateNode('family',familyTree,{familyMembers:[target,familyMember]});
const familyRelation={kind:'parent',from:target,to:familyMember};
assert.equal(writer.changeFamilyRelationship(novel.id,familyTree,familyRelation),null);
const customKin={kind:'custom',label:'Clan guardian',from:target,to:familyMember};
const godchild={kind:'godchild',from:familyMember,to:target};
assert.equal(writer.changeFamilyRelationship(novel.id,familyTree,customKin),null);
assert.equal(writer.changeFamilyRelationship(novel.id,familyTree,godchild),null);
const otherTarget=writer.addNode('codex',null,'doc','Portal');
writer.updateNode('binder','note-1',{content:'<p>Černobog arrived. Portal, then Portal.</p>'});
const {pendingLinkReview,mergeReviewChoice}=await import('../src/lib/kachamak/link-review.ts');
const reviewNovel=useKachamak.getState().novels.find(n=>n.id===novel.id),reviewSource=reviewNovel.sections.binder[0];
const reviewMatches=pendingLinkReview(reviewNovel,reviewSource);
for (const [index, match] of reviewMatches.entries()) {
  const targetId = [target, otherTarget, null][index];
  writer.updateNode('binder','note-1',{linkChoices:mergeReviewChoice(reviewNovel,reviewSource,reviewSource.content,match,targetId)});
}
const timelineRoot=writer.addNode('timeline',null,'doc','Timeline root'),timelineChild=writer.addNode('timeline',timelineRoot,'doc','Nested event');writer.updateNode('timeline',timelineChild,{content:'<p>Nested timeline prose.</p>',event:{type:'period',start:15,end:45,precision:'time',cardColor:'#a855f7',cardOpacity:.6,cardDetail:'dates',cardStyle:'color'}});writer.select('note-1');
const eraCalendar={...calendarPreset('uniform'),eras:[{id:'third-age',name:'Third Age',abbreviation:'TA',startYear:101,color:'#f0883e'}]};
const timelineLayout={detailBlockOrder:['codex','timeline','image','aliases'],hiddenDetailBlocks:['timeline'],collapsedDetailBlocks:['aliases','timeline']};
writer.updateNode('timeline',timelineChild,timelineLayout);
writer.openNoteTab('note-1');
writer.setView('timeline');
writer.setTimeline({detail:'titles',compact:true,display:'calendar',calendar:eraCalendar,groups:[{id:'history',name:'History',color:'#123456'}]});
writer.updateNode('binder','note-1',{event:{start:-1440,end:2880,precision:'day',groupId:'history',banner:'data:image/png;base64,aGVsbG8='}});
writer.hideTab(novel.id,'research');
await cloud.saveWebLibrary();
cloud.useWebLibrary.setState({ready:false});
useKachamak.setState({novels:[],activeNovelId:null,activeTab:'binder',view:'write'});
// Simulate a clean URL; persisted cloud navigation should be sufficient.
window.history.replaceState(null,'','/');
await cloud.initializeWebLibrary();
assert.equal(useKachamak.getState().activeTab,'note:note-1');
const restoredTimelineNote=useKachamak.getState().novels[0].sections.timeline.find(n=>n.id===timelineRoot).children[0];
for(const [key,expected] of Object.entries(timelineLayout))assert.deepEqual(restoredTimelineNote[key],expected);
const restoredBook=useKachamak.getState().novels[0];
assert.equal(projectImageSrc(restoredBook.gallery,restoredBook.sections.binder[0].image),'data:image/png;base64,aW1hZ2U=','Note images survive authenticated cloud save/reload');
assert.deepEqual(useKachamak.getState().novels[0].sections.binder[0].hiddenDetailBlocks,['aliases','codex'],'Block visibility survives cloud save/reload');
assert.deepEqual(useKachamak.getState().novels[0].tabOrder,savedTabOrder,'Tab order survives authenticated cloud save/reload');
assert.deepEqual(useKachamak.getState().novels[0].sections.binder[0].documentTarget,documentTarget,'Document targets survive authenticated cloud save/reload');
assert.deepEqual(useKachamak.getState().novels[0].sections.binder[0].detailBlockOrder,['codex','image','aliases']);assert.deepEqual(useKachamak.getState().novels[0].sections.binder[0].collapsedDetailBlocks,['image'],'Block order/collapse survive cloud save/reload');
assert.equal(useKachamak.getState().view,'timeline');
assert.equal(useKachamak.getState().novels[0].targetAudience,'Adult speculative fiction readers');assert.deepEqual(useKachamak.getState().novels[0].tones,['Melancholic']);assert.deepEqual(useKachamak.getState().novels[0].writingStyles,['Poetic']);assert.deepEqual(useKachamak.getState().novels[0].plotTechniques,['Corruption Exposed']);assert.deepEqual(useKachamak.getState().novels[0].sellingPoints,['Rich Worldbuilding']);assert.equal(useKachamak.getState().novels[0].explicitContent,true);
assert.equal(useKachamak.getState().novels[0].language,'en-US');assert.deepEqual(useKachamak.getState().novels[0].genres,['Science Fiction','Thriller']);assert.deepEqual(useKachamak.getState().novels[0].subgenres,['Cyberpunk','Near Future']);assert.equal(useKachamak.getState().novels[0].chapterCount,21);
assert.equal(useKachamak.getState().novels[0].timeline.detail,'titles');
assert.equal(useKachamak.getState().novels[0].timeline.display,'calendar');
assert.deepEqual(useKachamak.getState().novels[0].timeline.calendar,eraCalendar);
assert.deepEqual(restoredBook.sections.binder[0].event,{start:-1440,end:2880,precision:'day',groupId:'history',banner:restoredBook.cover.image});
assert.equal(projectImageSrc(restoredBook.gallery,restoredBook.cover.image),'data:image/png;base64,aGVsbG8=');
assert.equal(useKachamak.getState().novels[0].timeline.groups[0].name,'History');
assert.equal(useKachamak.getState().novels[0].sections.timeline.find(node=>node.id===timelineRoot).id,timelineRoot);assert.equal(useKachamak.getState().novels[0].sections.timeline.find(node=>node.id===timelineRoot).children[0].content,'<p>Nested timeline prose.</p>');assert.deepEqual(useKachamak.getState().novels[0].sections.timeline.find(node=>node.id===timelineRoot).children[0].event,{type:'period',start:15,end:45,precision:'time',cardColor:'#a855f7',cardOpacity:.6,cardDetail:'dates',cardStyle:'color'});
assert.equal(useKachamak.getState().novels[0].sections.codex[0].aliases[0],'Cernobog');
assert.deepEqual(useKachamak.getState().novels[0].familyRelationships,[familyRelation,customKin,godchild]);
assert.deepEqual(useKachamak.getState().novels[0].sections.family[0].familyMembers,[target,familyMember]);
assert.equal(useKachamak.getState().novels[0].sections.binder[0].linkChoices[0].targetId,target);assert.equal(useKachamak.getState().novels[0].sections.binder[0].linkChoices[1].targetId,otherTarget);assert.equal(useKachamak.getState().novels[0].sections.binder[0].linkChoices[2].targetId,null);
assert.ok(restoredBook.hiddenTabs?.includes('research'),'A hidden system tab stays hidden after cloud save/reload');
const collection=await cloud.createWebCollection('From Preview',null);
const project=await cloud.createWebProject('Same account project','Tester',collection);
{
 const file = new File(['Synthetic attachment'], 'project-switch.txt');
 useKachamak.getState().setView('list');
 const uploading = cloud.addProjectAttachment(file);
 useKachamak.setState({activeNovelId: novel.id});
 await uploading;
 const filesIn = async id => (await (await call(a, '/api/library/files/'+id)).json()).files;
 assert.ok((await filesIn(project)).some(f => f.name === file.name), 'An upload stays with the project selected before Save');
 assert.ok(!(await filesIn(novel.id)).some(f => f.name === file.name), 'Switching projects cannot redirect an upload');
}
assert.ok((await (await call(a)).json()).snapshot.collections.some(c=>c.id===collection&&c.projectIds.includes(project)));
useKachamak.setState(s=>({novels:s.novels.map(n=>n.id===novel.id?{...n,title:'Edited in Preview'}:n)}));
await cloud.saveWebLibrary();
assert.equal((await (await call(a)).json()).snapshot.novels.find(n=>n.id===novel.id).title,'Edited in Preview');
const remote=await (await call(a)).json();remote.snapshot.novels[0].title='Edited in browser';
await call(a,'/api/library','POST',remote);
await cloud.refreshWebLibrary();assert.equal(useKachamak.getState().novels[0].title,'Edited in browser');
// Navigation-only saves in a second window must not strand real edits.
const navigateRemote=await (await call(a)).json();navigateRemote.snapshot.view='split';
await call(a,'/api/library','POST',navigateRemote);
useKachamak.setState(s=>({novels:s.novels.map((n,i)=>i===0?{...n,title:'Local content after remote navigation'}:n),view:'list'}));
await cloud.saveWebLibrary();
assert.equal((await (await call(a)).json()).snapshot.novels[0].title,'Local content after remote navigation');
assert.equal(useKachamak.getState().view,'list');assert.equal(cloud.useWebLibrary.getState().conflict,false);
// Conversely, a window that only navigated can adopt newer content safely.
const editRemote=await (await call(a)).json();editRemote.snapshot.novels[0].title='Remote content with local navigation';
await call(a,'/api/library','POST',editRemote);useKachamak.getState().setView('split');
await cloud.refreshWebLibrary();
assert.equal(useKachamak.getState().novels[0].title,'Remote content with local navigation');
assert.equal(useKachamak.getState().view,'split');assert.equal(cloud.useWebLibrary.getState().pending,false);
// A completed write whose response was lost may already contain our exact edit.
useKachamak.setState(s=>({novels:s.novels.map((n,i)=>i===0?{...n,title:'Already saved edit'}:n)}));
const sameRemote=await (await call(a)).json();sameRemote.snapshot.novels[0].title='Already saved edit';await call(a,'/api/library','POST',sameRemote);
await cloud.saveWebLibrary();assert.equal(cloud.useWebLibrary.getState().conflict,false);

// A deployment can serve a new client while the old editor keeps working.
// Creating another project advances the library revision even during a template edit.
const templateId=useKachamak.getState().addNode('templates',null,'doc','Editable template');
const discardedTemplate=useKachamak.getState().addNode('templates',null,'doc','Template to trash');
await cloud.saveWebLibrary();
const beforeQa=await (await call(a)).json();
useKachamak.getState().updateNode('templates',templateId,{content:'<p>Unsaved template layout</p>', label:'Template'});
useKachamak.getState().deleteNode('templates',discardedTemplate);
const qaProject=newNovel('Isolated QA project','Test author');
assert.equal((await call(a,'/api/library','POST',{revision:beforeQa.revision,
  snapshot:{...beforeQa.snapshot,novels:[...beforeQa.snapshot.novels,qaProject]}})).status,200);
await cloud.saveWebLibrary();
const afterQa=await (await call(a)).json();
assert.ok(afterQa.snapshot.novels.some(n=>n.id===qaProject.id));
assert.equal(afterQa.snapshot.novels[0].sections.templates.find(n=>n.id===templateId).content,'<p>Unsaved template layout</p>');
assert.ok(afterQa.snapshot.novels[0].trash.some(entry=>entry.node.id===discardedTemplate));
assert.equal((await call(a,'/api/library','POST',{revision:afterQa.revision,
  snapshot:{...afterQa.snapshot,novels:afterQa.snapshot.novels.filter(n=>n.id!==qaProject.id)}})).status,200);
await cloud.reloadWebLibrary();

// The same notebook can receive separate edits, including additions in each writer's note tree.
const beforeDisjoint=await (await call(a)).json();
useKachamak.getState().updateNode('templates',templateId,{synopsis:'Local synopsis'});
const localAddition=useKachamak.getState().addNode('templates',null,'doc','Local addition');
const remoteTemplates=beforeDisjoint.snapshot.novels[0].sections.templates;
remoteTemplates.find(n=>n.id===templateId).notes='Saved inspector note';
remoteTemplates.push({...remoteTemplates[0],id:'remote-template-addition',title:'Saved addition',children:[]});
assert.equal((await call(a,'/api/library','POST',beforeDisjoint)).status,200);
await cloud.saveWebLibrary();
const reconciledTemplates=(await (await call(a)).json()).snapshot.novels[0].sections.templates;
assert.equal(reconciledTemplates.find(n=>n.id===templateId).synopsis,'Local synopsis');
assert.equal(reconciledTemplates.find(n=>n.id===templateId).notes,'Saved inspector note');
assert.ok(reconciledTemplates.some(n=>n.id===localAddition));
assert.ok(reconciledTemplates.some(n=>n.id==='remote-template-addition'));

// Unsaved text must survive a concurrent remote save and an attempted conflicting write.
useKachamak.setState(s=>({novels:s.novels.map((n,i)=>i===0?{...n,title:'Unsaved local edit'}:n)}));
const other=await (await call(a)).json();other.snapshot.novels[0].title='Newer browser edit';await call(a,'/api/library','POST',other);
await cloud.refreshWebLibrary();assert.equal(useKachamak.getState().novels[0].title,'Unsaved local edit');
await assert.rejects(()=>cloud.saveWebLibrary(),/could not be combined/);
assert.equal(useKachamak.getState().novels[0].title,'Unsaved local edit');assert.ok(cloud.useWebLibrary.getState().conflict);
assert.equal((await (await call(a)).json()).snapshot.novels[0].title,'Newer browser edit');
const overlapFetch = globalThis.fetch;
let repeatedConflictRequests=0;
globalThis.fetch = (path,init) => { if (path.startsWith('/api/library')) repeatedConflictRequests++; return overlapFetch(path,init); };
try {
  for(let i=0;i<3;i++)await assert.rejects(()=>cloud.saveWebLibrary(),/could not be combined/);
} finally { globalThis.fetch=overlapFetch; }
assert.equal(repeatedConflictRequests,0,'Save does not repeat the same unresolved conflict');
assert.equal(useKachamak.getState().novels[0].title,'Unsaved local edit');
await assert.rejects(()=>cloud.keepLibraryConflictDraft(),/Could not keep a recoverable draft/);
assert.equal(useKachamak.getState().novels[0].title,'Unsaved local edit','An unavailable local checkpoint leaves the editor intact');
// Review rechecks the latest saved content before changing the open library.
const resolved=await (await call(a)).json();resolved.snapshot.novels[0].title='Unsaved local edit';await call(a,'/api/library','POST',resolved);
await cloud.keepLibraryConflictDraft();assert.equal(cloud.useWebLibrary.getState().conflict,false);assert.equal(cloud.useWebLibrary.getState().error,null);
const restoredRemote=await (await call(a)).json();restoredRemote.snapshot.novels[0].title='Newer browser edit';await call(a,'/api/library','POST',restoredRemote);
await cloud.reloadWebLibrary(true);assert.equal(useKachamak.getState().novels[0].title,'Newer browser edit');
// Deletion is transactional: a failed cloud write restores the project and memberships.
failPut=true;await assert.rejects(()=>cloud.removeWebProject(project));failPut=false;
assert.ok(useKachamak.getState().novels.some(n=>n.id===project));
assert.ok(useCollections.getState().collections.find(c=>c.id===collection).projectIds.includes(project));
await cloud.reloadWebLibrary(true);await cloud.removeWebProject(project);
assert.ok(!(await (await call(a)).json()).snapshot.novels.some(n=>n.id===project));
assert.ok(useKachamak.getState().novels.some(n=>n.id===novel.id),'Deleting one project preserves the others');
assert.equal(browserStorageWrites,0,'Cloud startup, saving and refreshing work without browser storage writes');
// Replayed malformed acknowledgements and outages must preserve dirty edits and allow retry.
useKachamak.setState({activeNovelId:novel.id,activeTab:'binder'});await cloud.saveWebLibrary();
const realFetch = globalThis.fetch;
for (const broken of [() => new Response('<html>Gateway</html>'), () => Response.json({}), () => Response.json({revision:-1}), () => new Response('Unavailable',{status:503}), () => {throw new TypeError('Failed to fetch');}]) {
 useKachamak.getState().updateNode('binder','note-1',{content:'<p>Preserve failed request '+crypto.randomUUID()+'</p>'});
 const content=useKachamak.getState().novels[0].sections.binder[0].content;
 globalThis.fetch=async(path,init)=>path==='/api/library'&&init?.method==='POST'?broken():realFetch(path,init);
 await assert.rejects(()=>cloud.saveWebLibrary());
 assert.equal(cloud.useWebLibrary.getState().busy,false);assert.equal(cloud.useWebLibrary.getState().pending,true);
 assert.equal(useKachamak.getState().novels[0].sections.binder[0].content,content);
 globalThis.fetch=realFetch;await cloud.saveWebLibrary();
 assert.equal(cloud.useWebLibrary.getState().pending,false);
 assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,content);
}
// A slow background refresh cannot hold the Save button hostage.
let readCancelled=false,requests=[];
globalThis.fetch=async(path,init)=>{requests.push(path);if(path.startsWith('/api/library?revision=')){init.signal.addEventListener('abort',()=>{readCancelled=true;});return new Promise(()=>{});}return realFetch(path,init);};
const blockedRefresh=cloud.refreshWebLibrary().catch(()=>{});
await Promise.resolve();
useKachamak.getState().updateNode('binder','note-1',{content:'<p>Save while refresh is stalled</p>'});
await Promise.race([cloud.saveWebLibrary(),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('Save was blocked by refresh')),1000);timer.unref();})]);
await blockedRefresh;assert.equal(readCancelled,true);assert.equal(cloud.useWebLibrary.getState().pending,false);
globalThis.fetch=async(path,init)=>{requests.push(path);return realFetch(path,init);};requests=[];
await cloud.refreshWebLibrary();assert.equal(requests.length,1);assert.match(requests[0],/^\/api\/library\?revision=/);
globalThis.fetch=realFetch;
// A temporary outage queues a retry without another edit or a Save click.
globalThis.indexedDB=indexedDB;
const {draftStorage}=await import('../src/lib/kachamak/local-recovery.ts');
const duringOutage='<p>Local checkpoint during temporary outage</p>';
const newerDraft='<p>Newer text before automatic retry</p>';
let automaticWrites=0, retryStarted, releaseRetry;
const reachedRetry=new Promise(resolve=>{retryStarted=resolve;});
const holdRetry=new Promise(resolve=>{releaseRetry=resolve;});
globalThis.fetch=async(path,init)=>{
 if(path==='/api/library'&&init?.method==='POST'){
   if(++automaticWrites===1)return Response.json({error:'Temporary storage outage'},{status:503});
   retryStarted();
   await holdRetry;
 }
 return realFetch(path,init);
};
useKachamak.getState().updateNode('binder','note-1',{content:duringOutage});
await assert.rejects(()=>cloud.saveWebLibrary(),/Temporary storage outage/);
assert.equal(cloud.useWebLibrary.getState().retrying,true);
assert.match((await draftStorage.list(a))[0].snapshot,/Local checkpoint during temporary outage/);
useKachamak.getState().updateNode('binder','note-1',{content:newerDraft});
await reachedRetry;
assert.match((await draftStorage.list(a))[0].snapshot,/Newer text before automatic retry/);
assert.equal(cloud.useWebLibrary.getState().pending,true);
const fullySaved=new Promise(resolve=>{
 const off=cloud.useWebLibrary.subscribe(state=>{if(!state.pending){off();resolve();}});
});
releaseRetry();
await fullySaved;
globalThis.fetch=realFetch;
assert.equal(automaticWrites,2);
assert.equal(cloud.useWebLibrary.getState().retrying,false);
assert.deepEqual(await draftStorage.list(a),[]);
assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,newerDraft);
// A committed write with a lost or malformed confirmation still permits newer edits.
for (const [label, brokenAck] of [
  ['lost', () => {throw new TypeError('Lost acknowledgement');}],
  ['unreadable', () => new Response('<html>Gateway</html>')],
  ['missing revision', () => Response.json({})],
]) {
  useKachamak.getState().updateNode('binder','note-1',{content:`<p>Committed before ${label} confirmation</p>`});
  globalThis.fetch=async(path,init)=>{
    const response=await realFetch(path,init);
    return path==='/api/library'&&init?.method==='POST'?brokenAck():response;
  };
  await assert.rejects(()=>cloud.saveWebLibrary());
  assert.equal(cloud.useWebLibrary.getState().retrying,true);
  const edited=`<p>New text after ${label} confirmation</p>`;
  useKachamak.getState().updateNode('binder','note-1',{content:edited});
  globalThis.fetch=realFetch;
  await cloud.saveWebLibrary();
  assert.equal(cloud.useWebLibrary.getState().pending,false);
  assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,edited);
}
// Reload may only replace the snapshot that was present when the user requested it.
for(const discard of [false,true]) {
 let releaseRead,readStarted;
 const started=new Promise(resolve=>{readStarted=resolve;});
 globalThis.fetch=async(path,init)=>{const response=await realFetch(path,init);if(path==='/api/library'&&(!init?.method||init.method==='GET')){readStarted();await new Promise(resolve=>{releaseRead=resolve;});}return response;};
 const reload=cloud.reloadWebLibrary(discard);
 await started;
 const typed='<p>New text typed during delayed reload '+discard+'</p>';
 useKachamak.getState().updateNode('binder','note-1',{content:typed});
 releaseRead();
 await assert.rejects(reload,/changed while reloading/,'A delayed reload must refuse to replace a newer local edit');
 assert.equal(useKachamak.getState().novels[0].sections.binder[0].content,typed);
 assert.equal(cloud.useWebLibrary.getState().pending,true);
 globalThis.fetch=realFetch;await cloud.saveWebLibrary();
}
// Reauthentication in this same window must retain its unsaved manuscript.
useKachamak.getState().updateNode('binder','note-1',{content:'<p>Unsaved text before account interruption</p>'});
browserUser=b;await assert.rejects(()=>cloud.saveWebLibrary(),/account changed/);
assert.equal(cloud.useWebLibrary.getState().ready,false);
await assert.rejects(()=>cloud.initializeWebLibrary(),/Sign back in/,'A different account must never receive pending prose');
browserUser=a;await cloud.initializeWebLibrary();
assert.equal(useKachamak.getState().novels[0].sections.binder[0].content,'<p>Unsaved text before account interruption</p>');
await cloud.saveWebLibrary();
assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,'<p>Unsaved text before account interruption</p>');
// A genuine concurrent manuscript edit must remain a conflict even after signing back in.
useKachamak.getState().updateNode('binder','note-1',{content:'<p>Local manuscript kept through reauthentication</p>'});
browserUser=b;await assert.rejects(()=>cloud.saveWebLibrary(),/account changed/);
const competing=await (await call(a)).json();competing.snapshot.novels[0].sections.binder[0].content='<p>Text saved in another window</p>';
await call(a,'/api/library','POST',competing);
browserUser=a;await cloud.initializeWebLibrary();
assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,'<p>Text saved in another window</p>','Reauthentication does not automatically save pending changes');
await assert.rejects(()=>cloud.saveWebLibrary(),/could not be combined/);
assert.equal(useKachamak.getState().novels[0].sections.binder[0].content,'<p>Local manuscript kept through reauthentication</p>');
assert.equal((await (await call(a)).json()).snapshot.novels[0].sections.binder[0].content,'<p>Text saved in another window</p>');
assert.equal(cloud.useWebLibrary.getState().ready,true);assert.equal(cloud.useWebLibrary.getState().pending,true);assert.equal(cloud.useWebLibrary.getState().conflict,true);
useKachamak.getState().updateNode('templates',templateId,{synopsis:'Independent changes survive review'});
await cloud.keepLibraryConflictDraft();
const afterReview = (await (await call(a)).json()).snapshot.novels[0];
assert.equal(afterReview.sections.binder[0].content,'<p>Text saved in another window</p>');
assert.equal(afterReview.sections.templates.find(n=>n.id===templateId).synopsis,'Independent changes survive review');
assert.equal(cloud.useWebLibrary.getState().needsReview,false);
const recoveryCopies = await draftStorage.list(a);
const preservedDraft = recoveryCopies.find(draft=>draft.snapshot.includes('Local manuscript kept through reauthentication'));
assert.ok(preservedDraft,'Conflicting edits remain durable after applying the saved project');
assert.equal(JSON.parse(preservedDraft.snapshot).novels[0].sections.templates.find(n=>n.id===templateId).synopsis,
  'Independent changes survive review');
const originalBook = JSON.stringify(useKachamak.getState().novels[0]);
let finishReading;
const delayedFile = {text:() => new Promise(resolve => { finishReading=resolve; })};
const delayedImport = cloud.importWebProject(delayedFile,null);
const originalAccount = await (await call(a)).json();
const otherAccount = await (await call(b)).json();
browserUser=b;
await assert.rejects(()=>cloud.refreshWebLibrary(),/account changed/);
assert.equal(cloud.useWebLibrary.getState().ready,false,'Account switch hides the old library before rendering the next account');
await assert.rejects(()=>cloud.saveWebLibrary(),/Open your account/);
let cancelledOldPrefetch=false;
window.draftopusLibraryPrefetch={owner:a,result:Promise.resolve({response:Response.json(originalAccount),data:originalAccount}),cancel(){cancelledOldPrefetch=true;}};
await cloud.initializeWebLibrary();
assert.equal(cancelledOldPrefetch,true,'An early snapshot for a different owner must be discarded');
finishReading(originalBook);
await assert.rejects(delayedImport,/session changed/);
assert.deepEqual(await (await call(a)).json(),originalAccount);
assert.deepEqual(await (await call(b)).json(),otherAccount);
const expectedAfterMigration = structuredClone(otherAccount.snapshot.novels);
expectedAfterMigration.forEach(normalizeNovelSections);
assert.deepEqual(useKachamak.getState().novels, migrateLibraryArtwork(expectedAfterMigration));
// A second window edits prose while this window is promoting the legacy cover.
const concurrentProse = structuredClone(otherAccount);
concurrentProse.snapshot.novels[0].sections.binder[0].content='<p>Concurrent prose survives the migration.</p>';
assert.equal((await call(b,'/api/library','POST',concurrentProse)).status,200);
await cloud.saveWebLibrary();
const upgradedAccount = await (await call(b)).json();
assert.deepEqual(upgradedAccount.snapshot.novels,useKachamak.getState().novels);
assert.equal(upgradedAccount.revision,otherAccount.revision+2);
assert.equal(upgradedAccount.snapshot.novels[0].sections.binder[0].content,'<p>Concurrent prose survives the migration.</p>');
await cloud.reloadWebLibrary();
await cloud.saveWebLibrary();
assert.equal((await (await call(b)).json()).revision,upgradedAccount.revision,'Reload never migrates the same artwork twice');
const gzipAccount = 'gzip-legacy@test.local';
const compressedFixture = structuredClone(snapshot);
compressedFixture.novels[0].sections.binder[0].content = '<p>Rukopis: čćš žđ — 🌊</p>';
const compressedBytes = gzipSync(JSON.stringify(compressedFixture));
const beforeCompressedSave = await (await call(gzipAccount)).json();
const objectCountBeforeCompressedSave = objects.size;
const postCompressed = (body, revision = String(beforeCompressedSave.revision)) => cloudLibraryApi(new Request('https://test.local/api/library', {
  method: 'POST',
  headers: {
    'Origin': 'https://test.local',
    'oai-authenticated-user-id': gzipAccount,
    'oai-authenticated-user-email': gzipAccount,
    'X-Katchamak-Account': gzipAccount,
    'X-Katchamak-Revision': revision,
    'Content-Type': 'application/vnd.katchamak.snapshot+gzip',
  },
  body,
}), env);
assert.equal((await postCompressed(compressedBytes, '')).status, 400);
assert.equal((await postCompressed(Buffer.from('not gzip'))).status, 400);
assert.equal((await postCompressed(compressedBytes.subarray(0, -4))).status, 400);
assert.equal((await postCompressed(gzipSync(' '.repeat(libraryRequestLimit)))).status, 413);
assert.equal(objects.size, objectCountBeforeCompressedSave);
assert.deepEqual(await (await call(gzipAccount)).json(), beforeCompressedSave);
const compressedSave = await postCompressed(compressedBytes);
assert.equal(compressedSave.status, 200);
assert.equal((await compressedSave.json()).revision, beforeCompressedSave.revision + 1);
assert.equal((await postCompressed(compressedBytes)).status, 409);
assert.deepEqual((await (await call(gzipAccount)).json()).snapshot, compressedFixture);

const savedKey = sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id = ?').get(gzipAccount).snapshot_key;
assert.match(savedKey, /\.json\.gz$/);
assert.deepEqual(objects.get(savedKey).data, compressedBytes);
assert.equal(objects.get(savedKey).httpMetadata.contentEncoding, 'gzip');
assert.equal((await (await call(gzipAccount, '/api/library?revision=' + (beforeCompressedSave.revision + 1))).json()).unchanged, true);

console.log('Cloud storage passed: migrations, authenticated isolation, CSRF, nested library, Unicode manuscript roundtrip, attachments, failed-save recovery, two-view refresh, conflict preservation and gzip snapshots.');

const invalidBannerLibrary={novels:structuredClone(useKachamak.getState().novels),collections:[]};
invalidBannerLibrary.novels[0].sections.binder[0].event={start:0,precision:'day',banner:'data:image/svg+xml;base64,PHN2Zz4='};
assert.equal(validCloudLibrary(invalidBannerLibrary),false,'Server refuses non-raster event banners');
delete invalidBannerLibrary.novels[0].sections.binder[0].event;
invalidBannerLibrary.novels[0].sections.binder[0].image='data:image/svg+xml;base64,YQ==';
assert.equal(validCloudLibrary(invalidBannerLibrary),false,'Server refuses non-raster note images');
invalidBannerLibrary.novels[0].sections.binder[0].image='data:image/png;base64,'+'a'.repeat(700001);
assert.equal(validCloudLibrary(invalidBannerLibrary),false,'Server bounds note image size');
delete invalidBannerLibrary.novels[0].sections.binder[0].image;
for(const hiddenDetailBlocks of [['unknown'],['aliases','aliases'],'codex',null]){
 invalidBannerLibrary.novels[0].sections.binder[0].hiddenDetailBlocks=hiddenDetailBlocks;
 assert.equal(validCloudLibrary(invalidBannerLibrary),false,'Server validates block keys and uniqueness');
}
delete invalidBannerLibrary.novels[0].sections.binder[0].hiddenDetailBlocks;
for(const [key,values] of [['collapsedDetailBlocks',[['unknown'],['image','image'],'image',null]],['detailBlockOrder',[[],['image'],['image','image','codex'],['image','aliases','unknown'],'image',null]]])for(const value of values){
 const invalid=structuredClone(invalidBannerLibrary);invalid.novels[0].sections.binder[0][key]=value;assert.equal(validCloudLibrary(invalid),false,'Server validates Details layout keys');
}

// A cold library receives presentation data only. Scoped saves preserve unopened books.
const opened = structuredClone(novel), unopened = structuredClone(novel);
opened.id = 'overview-opened'; opened.title = 'Opened project';
unopened.id = 'overview-unopened'; unopened.title = 'Unopened project';
unopened.sections.binder[0].content = '<p>Keep this private until opened</p>';
const overviewCollection={id:'overview-collection',name:'Books',projectIds:[opened.id,unopened.id],parentId:null};
const initialOverview={novels:[opened,unopened],collections:[overviewCollection]};
assert.equal((await call(overviewUser,'/api/library','POST',{revision:0,snapshot:initialOverview})).status,200);
const preview=await (await call(overviewUser,'/api/library?overview=1')).json();
assert.deepEqual(preview.snapshot,{novels:[],collections:[overviewCollection]});
assert.deepEqual(preview.projectIndex.map(card=>[card.id,card.words]),[[opened.id,3],[unopened.id,5]]);
assert.doesNotMatch(JSON.stringify(preview),/Keep this private|data:image|sections|gallery/);
const coverResponse=await call(overviewUser, preview.projectIndex[0].coverImage);
assert.equal(coverResponse.headers.get('Content-Type'),'image/png');
assert.equal(await coverResponse.text(),'hello');
assert.equal((await call(null,preview.projectIndex[0].coverImage)).status,401);
assert.equal((await call(b,preview.projectIndex[0].coverImage)).status,404);
assert.deepEqual((await (await call(overviewUser,'/api/library?overview=1&projects='+opened.id)).json()).snapshot.novels,[opened]);
assert.deepEqual((await (await call(overviewUser,'/api/library/projects/'+opened.id)).json()).project,opened);

browserUser=overviewUser;
window.history.replaceState(null,'','/#library');
cloud.useWebLibrary.setState({ready:false});
const fetchBeforeOverview=globalThis.fetch, overviewReads=[], overviewWrites=[];
globalThis.fetch=(path,init)=>{
  if (!init?.method || init.method==='GET') overviewReads.push(path);
  if (path==='/api/library' && init?.method==='POST') overviewWrites.push(new Headers(init.headers).get('Content-Type'));
  return fetchBeforeOverview(path,init);
};
try {
  await cloud.initializeWebLibrary();
  assert.deepEqual(useKachamak.getState().novels,[]);
  assert.deepEqual(cloud.useWebLibrary.getState().deferredProjects.map(project=>project.id),[opened.id,unopened.id]);
  await cloud.createWebCollection('New overview collection',null);
  assert.deepEqual((await (await call(overviewUser)).json()).snapshot.novels,initialOverview.novels);
  await cloud.openWebProject(opened.id);
  assert.deepEqual(useKachamak.getState().novels.map(novel=>novel.id),[opened.id]);
  assert.equal(useKachamak.getState().activeNovelId,opened.id);
  await cloud.saveWebLibrary();
  const concurrent = await (await call(overviewUser)).json();
  useKachamak.getState().updateNode('binder','note-1',{content:'<p>Opened and saved separately</p>'});
  await cloud.checkpointLocalDraft();
  const checkpoint = (await draftStorage.list(overviewUser)).find(draft=>draft.snapshot.includes('Opened and saved separately'));
  assert.ok(checkpoint);
  assert.deepEqual(JSON.parse(checkpoint.snapshot).novels.map(novel=>novel.id),[opened.id]);
  assert.deepEqual(JSON.parse(checkpoint.snapshot).collections[0].projectIds,[opened.id]);
  concurrent.snapshot.novels[1].sections.binder[0].content='<p>Other window saved the unopened project</p>';
  assert.equal((await call(overviewUser,'/api/library','POST',concurrent)).status,200);
  await cloud.saveWebLibrary();
  const final = (await (await call(overviewUser)).json()).snapshot;
  assert.equal(final.novels[0].sections.binder[0].content,'<p>Opened and saved separately</p>');
  assert.deepEqual(final.novels[1],concurrent.snapshot.novels[1]);
  assert.ok(overviewWrites.includes('application/vnd.katchamak.projects+json'));
  assert.ok(overviewReads.includes('/api/library/projects/'+opened.id));
  assert.ok(!overviewReads.includes('/api/library') && !overviewReads.includes('/api/library/projects/'+unopened.id));

  const copy = await (await call(a,copiesPath,'POST',{email:overviewUser,novel})).json();
  assert.equal(copy.status,'pending');
  cloud.useWebLibrary.setState({ready:false});
  window.history.replaceState(null,'','/');
  await cloud.initializeWebLibrary();
  const received = cloud.useWebLibrary.getState().deferredProjects.find(card=>card.title===novel.title);
  assert.ok(received);
  assert.deepEqual(useKachamak.getState().novels,[]);
  assert.deepEqual((await (await call(overviewUser,copiesPath)).json()).pending,[]);
  assert.equal((await call(overviewUser,received.coverImage)).status,200);
  assert.equal((await cloud.loadWebProject(received.id)).sections.binder[0].content,novel.sections.binder[0].content);
} finally { globalThis.fetch=fetchBeforeOverview; }
console.log('Library overview passed: authenticated covers, single-project hydration, safe partial saves, concurrent edits, local recovery and received copies.');


// Start with an existing library, migrate lazily, then grow beyond the old total limit.
{
  const largeAccount = 'large-library@test.local';
  const path = '/api/library';
  const largeNovel = structuredClone(novel);
  largeNovel.sections.binder[0].content = '<p>' + 'a'.repeat(22 * 1024 * 1024) + '</p>';
  const plan = {
    id:'large-library-report', title:'Synthetic report', children:[], kind:'doc',
    content:'<p>Draft.</p>', synopsis:'<p>Preserved synopsis</p>', notes:'<p>Preserved prompt</p>',
    status:'', label:'', createdAt:1, updatedAt:1,
  };
  const reference = {...plan,id:'large-reference',title:'Large reference'};
  largeNovel.sections.planning = [plan,reference];
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+gXukAAAAASUVORK5CYII=';
  const initial = {novels:[largeNovel], collections:[{id:'large-collection',name:'Drafts',projectIds:[largeNovel.id],parentId:null}]};
  const pointer = () => sql.query('SELECT snapshot_key FROM cloud_libraries WHERE account_id = ?').get(largeAccount).snapshot_key;
  const index = () => JSON.parse(objects.get(pointer()).data);
  const projectPath = id => path + '/projects/' + id;
  const entry = id => index().projects.find(entry => entry.card.id === id);
  const request = (format, data, revision, writeId = crypto.randomUUID()) => cloudLibraryApi(new Request('https://test.local'+path, {
    method:'POST',
    headers:{
      Origin:'https://test.local', 'oai-authenticated-user-id':largeAccount,
      'oai-authenticated-user-email':largeAccount, 'X-Katchamak-Account':largeAccount,
      'Content-Type':'application/vnd.katchamak.'+format+'+json',
    },
    body:JSON.stringify({revision,writeId,...data}),
  }), env);
  assert.equal((await call(largeAccount,path,'POST',{revision:0,snapshot:initial})).status,200);
  const legacyPointer = pointer();
  const migrated = {
    ...largeNovel,
    sections:{...largeNovel.sections,planning:[{...plan,content:'<p>First edit of the legacy note.</p>'},reference]},
  };
  const migratedSnapshot = {...initial,novels:[migrated]};
  assert.equal((await request('notes',{notePatch:createLibraryNotePatch(initial,migratedSnapshot)},1)).status,200);
  assert.ok(objects.has(legacyPointer), 'Migration retains the original snapshot');
  assert.deepEqual((await (await call(largeAccount,projectPath(largeNovel.id))).json()).project,migrated);
  const imageFile = Buffer.from(png,'base64');
  const upload = new FormData();
  upload.set('file',new File([imageFile],'original.png',{type:'image/png'}));
  upload.set('galleryOriginal','1');
  const filesPath = path + '/files/' + largeNovel.id;
  const original = await (await call(largeAccount,filesPath,'POST',upload)).json();

  const second = newNovel('Unrelated large project','Fixture');
  second.sections.binder = [{...largeNovel.sections.binder[0],content:'<p>'+'b'.repeat(18 * 1024 * 1024)+'</p>'}];
  const structuralChange = {upsert:[second],remove:[],collections:initial.collections};
  assert.equal((await request('projects',structuralChange,2)).status,200);
  const firstBase = entry(largeNovel.id).base;
  const secondBase = entry(second.id).base;
  const before = {novels:[migrated,second],collections:initial.collections};
  assert.ok(new Blob([JSON.stringify(before)]).size > libraryRequestLimit);

  let saved = before;
  let revision = 3;
  for (let edit = 0; edit < 14; edit++) {
    const nextPlan = {...plan,content:
      '<p>Pass '+edit+' <a href="#note/note-1" data-katchamak-note="note-1">Binder</a></p>' +
      '<img src="data:image/png;base64,'+png+'" alt="Test image">',updatedAt:edit+2};
    const next = {...saved,novels:[{...largeNovel,sections:{...largeNovel.sections,planning:[nextPlan,reference]}},second]};
    const notePatch = createLibraryNotePatch(saved,next);
    assert.ok(notePatch);
    const oldKeys = new Set(objects.keys());
    const writeId = crypto.randomUUID();
    const response = await request('notes',{notePatch},revision,writeId);
    assert.deepEqual(await response.json().then(({revision,writeId})=>({revision,writeId})),{revision:revision+1,writeId});
    const newKeys = [...objects.keys()].filter(key=>!oldKeys.has(key));
    assert.ok(newKeys.every(key=>/-notes\.json$|-index\.json$/.test(key)), 'Note writes never upload a project or the library');
    assert.equal(newKeys.length,edit===11 ? 3 : 2,'Ordinary edits upload a patch and index; compaction only folds prior note changes');
    assert.equal(entry(largeNovel.id).base,firstBase);
    assert.equal(entry(second.id).base,secondBase);
    const confirmed = await (await call(largeAccount,path+'?revision='+revision+'&writeId='+writeId)).json();
    assert.equal(confirmed.confirmedWrite,true,'Lost response can be confirmed after segmented save');
    assert.equal((await request('notes',{notePatch},revision)).status,409);
    saved = next;
    revision++;
  }

  const reopen = await (await call(largeAccount,projectPath(largeNovel.id))).json();
  assert.deepEqual(reopen.project,saved.novels[0],'Text, image, link, Synopsis, Notes and other project data survive');
  assert.deepEqual((await (await call(largeAccount,projectPath(second.id))).json()).project,second);
  assert.deepEqual((await (await call(largeAccount,path)).json()).snapshot,saved,'Full legacy read includes both large projects');
  const overview = await (await call(largeAccount,path+'?overview=1')).json();
  assert.deepEqual(overview.snapshot.novels,[]);
  assert.deepEqual(overview.projectIndex.map(card=>card.id),[largeNovel.id,second.id]);
  const originalDownload = await call(largeAccount,filesPath+'/'+original.id);
  assert.equal(originalDownload.headers.get('Content-Type'),'image/png');
  assert.deepEqual(Buffer.from(await originalDownload.arrayBuffer()),imageFile);
  assert.equal((await call(third,filesPath+'/'+original.id)).status,404);

  const valid = structuredClone(saved);
  valid.novels[0].sections.planning[0].content += '<p>Failed write fixture.</p>';
  const notePatch = createLibraryNotePatch(saved,valid);
  const stable = pointer();
  const stableObjects = objects.size;
  failIndex = true;
  try { assert.equal((await request('notes',{notePatch},revision)).status,503); }
  finally { failIndex = false; }
  assert.equal(pointer(),stable,'A storage error leaves the last confirmed revision intact');
  assert.equal(objects.size,stableObjects,'A failure before publication discards the staged note write');
  const invalid = {...notePatch,notes:[{...notePatch.notes[0],noteId:'missing-note'}]};
  assert.equal((await request('notes',{notePatch:invalid},revision)).status,422);
  assert.equal(pointer(),stable);
  assert.deepEqual((await (await call(largeAccount,projectPath(largeNovel.id))).json()).project,saved.novels[0]);

  const grown = structuredClone(saved);
  grown.novels[0].sections.planning[1].content = '<p>' + 'z'.repeat(11 * 1024 * 1024) + '</p>';
  assert.ok(new Blob([JSON.stringify(grown.novels[0])]).size > libraryRequestLimit);
  assert.equal((await request('notes',{notePatch:createLibraryNotePatch(saved,grown)},revision)).status,200);
  const final = structuredClone(grown);
  final.novels[0].sections.planning[0].content += '<p>Edit after single project exceeded old limit.</p>';
  assert.equal((await request('notes',{notePatch:createLibraryNotePatch(grown,final)},revision+1)).status,200);
  assert.equal(entry(largeNovel.id).base,firstBase);
  assert.equal(entry(second.id).base,secondBase);
  assert.deepEqual((await (await call(largeAccount,projectPath(largeNovel.id))).json()).project,final.novels[0]);
  console.log('Segmented library passed: 51 MiB library, 33 MiB project, 16 note edits, attachments, links, metadata, revision guard and recovery.');
}
