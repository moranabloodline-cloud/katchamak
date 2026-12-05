import { mockMatchMedia } from './fixtures/match-media.mjs';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://test.local'}).window;
for(const key of ['window','document','Document','DocumentFragment','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement','Element','Node','NodeFilter','DOMParser','Event','MouseEvent','CustomEvent','KeyboardEvent','MutationObserver','getComputedStyle','navigator'])Object.defineProperty(globalThis,key,{configurable:true,value:key==='window'?dom:typeof dom[key]==='function'&&!/^[A-Z]/.test(key)?dom[key].bind(dom):dom[key]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;dom.matchMedia=mockMatchMedia(false);
globalThis.requestAnimationFrame=callback=>setTimeout(callback,0);globalThis.cancelAnimationFrame=clearTimeout;
dom.HTMLElement.prototype.scrollIntoView=()=>{};dom.HTMLElement.prototype.setPointerCapture=()=>{};
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
const React=await import('react'),{createRoot}=await import('react-dom/client');
const {TimelineAxis}=await import('../src/components/kachamak/TimelineAxis.tsx');
const {TimelineEventEditor}=await import('../src/components/kachamak/TimelineEventEditor.tsx');
const {timelineAxisRows,timelineGeometry,timelineTicks,timelineOutsideParent}=await import('../src/lib/kachamak/timeline-layout.ts');
const {timelineRows}=await import('../src/lib/kachamak/timeline-data.ts');
const {timelineDateErrors}=await import('../src/lib/kachamak/timeline-tree.ts');
const {timelineCalendarWeeks,timelineCalendarBroadDates}=await import('../src/lib/kachamak/timeline-calendar.ts');
const {newNovel}=await import('../src/lib/kachamak/seed.ts');
const {useKachamak}=await import('../src/lib/kachamak/store.ts');
const {GREGORIAN,calendarPreset,dateToMinute,minuteToDate,minutesPerDay,yearText}=await import('../src/lib/kachamak/story-calendar.ts');
const novel=newNovel('Read-only timeline QA',''),tick=(year,month=0,day=1)=>dateToMinute(GREGORIAN,{year,month,day,hour:0,minute:0});
const note=(id,start,end,children=[],precision='day')=>({id,title:id,kind:'doc',content:'Keep prose',synopsis:'Synopsis',notes:'',status:'',label:'',createdAt:1,updatedAt:1,children,event:{type:end===undefined?'event':'period',start,...(end===undefined?{}:{end}),precision}});
const parent=note('Parent',tick(1900),tick(2001),[note('At start',tick(1900)),note('Nested',tick(1950),tick(1990),[note('At end',tick(1990))]),note('Outside',tick(2100)),note('Year only',tick(1960),undefined,[],'year'),note('Month only',tick(1960,1),undefined,[],'month')]);
novel.sections.timeline=[parent];
const rows=timelineRows(novel,'timeline',undefined,true),before=JSON.stringify(novel.sections);
assert.deepEqual(timelineAxisRows(rows).map(item=>item.row.node.id),['Parent','At start','Nested','At end','Year only','Month only','Outside']);
assert.equal(timelineAxisRows(rows).find(item=>item.row.node.id==='At end').depth,2);
assert.equal(timelineOutsideParent(rows.find(row=>row.node.id==='Outside')),true);
assert.deepEqual(timelineGeometry({start:20,end:40},0,100),{start:20,width:20,before:false,after:false});
assert.deepEqual(timelineGeometry({start:-20,end:140},0,100),{start:0,width:100,before:true,after:true});
assert.deepEqual(timelineGeometry({start:100},0,100),{start:100,width:0,before:false,after:false});
assert.equal(timelineGeometry({start:101},0,100),null);
assert.deepEqual(timelineDateErrors([parent],{start:tick(1900),precision:'day'},'At start'),[],'Exact parent start is allowed');
assert.ok(timelineDateErrors([parent],{start:tick(1899),precision:'day'},'At start').length);
assert.ok(timelineDateErrors([parent],{start:tick(2002),precision:'day'},undefined,'Parent').length,'New children must fit their period');
assert.ok(timelineDateErrors([parent],{type:'period',start:tick(1960),end:tick(1980),precision:'year'},'Nested').length,'Parent cannot exclude its existing children');
const loose=timelineCalendarBroadDates(rows,GREGORIAN,tick(1960,1));assert.deepEqual(loose.map(row=>row.node.id),['Year only','Month only']);
const month=timelineCalendarWeeks(rows,GREGORIAN,tick(1960,1));assert.ok(!month.flatMap(week=>week.items).some(item=>item.row.node.id.includes('only')),'Year/month precision never invents a day in the calendar');
for(const calendar of [GREGORIAN,calendarPreset('uniform')])for(const [left,span] of [[-7e15,8e15],[0,minutesPerDay(calendar)*14],[-1e8,2e8],[100,60]]){const ticks=timelineTicks(calendar,left,span);assert.ok(ticks.length>0&&ticks.length<=10);assert.ok(ticks.every(t=>Number.isSafeInteger(t.value)&&t.value>=left&&t.value<=left+span));}
const box=document.createElement('div');document.body.append(box);const root=createRoot(box);let panned=null,opened=null,zoomed=null;
const {TimelineCalendar}=await import('../src/components/kachamak/TimelineCalendar.tsx');
await React.act(async()=>root.render(React.createElement(TimelineCalendar,{calendar:GREGORIAN,rows,groups:[],center:tick(1960,1),compact:false,onOpen(){},onAdd(){}})));
assert.equal(box.querySelector('[aria-label="Events without an exact day"]'),null);
assert.doesNotMatch(box.textContent,/No exact day|Year only|Month only/);
assert.ok(box.querySelector('[aria-label^="Add event on "]'),'Calendar still renders its day grid');
const chartCenter=tick(1950),chartSpan=tick(2001)-tick(1900);
await React.act(async()=>root.render(React.createElement(TimelineAxis,{calendar:GREGORIAN,rows,groups:[],center:chartCenter,span:chartSpan,defaultSpan:chartSpan,compact:false,onOpen:row=>opened=row.node.id,onPan:value=>panned=value,onZoom:value=>zoomed=value})));
assert.equal(box.querySelectorAll('[aria-label^="Resize end"]').length,0);assert.equal(box.querySelectorAll('[draggable="true"]').length,0);
assert.equal(box.querySelectorAll('[data-timeline-row]').length,rows.length,'Every note gets a separate row; no label competes for time range width');
const pointer=async(el,type,x)=>React.act(async()=>el.dispatchEvent(new dom.MouseEvent(type,{bubbles:true,button:0,clientX:x})));
const marker=box.querySelector('[aria-label="Show dates for Nested"]');await pointer(marker,'pointerdown',100);await pointer(marker,'pointermove',500);await pointer(marker,'pointerup',500);assert.equal(panned,null,'Dragging a note does not pan or edit it');assert.equal(JSON.stringify(novel.sections),before);
const scale=box.querySelector('[aria-label="Timeline date scale"]');
scale.getBoundingClientRect=()=>({left:200,right:1000,width:800});
let bubbled=0;
box.addEventListener('wheel',()=>bubbled++);
const wheel=async(ctrlKey,deltaY)=>{
  const event=new dom.WheelEvent('wheel',{ctrlKey,deltaY,clientX:800,bubbles:true,cancelable:true});
  await React.act(async()=>marker.dispatchEvent(event));
  return event;
};
assert.equal((await wheel(false,-300)).defaultPrevented,false);
assert.equal(zoomed,null);
assert.equal(bubbled,1,'Plain scroll stays native');
assert.equal((await wheel(true,-300)).defaultPrevented,true);
assert.equal(bubbled,1,'Timeline zoom does not trigger the outer panel zoom');
assert.deepEqual(zoomed,{span:Math.round(chartSpan/2),center:chartCenter+(chartSpan-Math.round(chartSpan/2))/4});
await wheel(true,300);
assert.equal(zoomed.span,chartSpan*2);
assert.equal(JSON.stringify(novel.sections),before,'Zoom changes the viewport, not the events');
await React.act(async()=>marker.click());assert.equal(opened,'Nested');
const track=box.querySelector('[data-timeline-track="Nested"]');track.getBoundingClientRect=()=>({width:1000});await pointer(track,'pointerdown',100);await pointer(track,'pointermove',200);await pointer(track,'pointerup',200);assert.ok(Number.isSafeInteger(panned));assert.equal(JSON.stringify(novel.sections),before,'Browsing the viewport cannot mutate dates, parents or content');
useKachamak.setState({novels:[novel],activeNovelId:novel.id});
await React.act(async()=>root.render(React.createElement(TimelineEventEditor,{key:'edit',embedded:true,novel,calendar:GREGORIAN,current:{node:parent.children[0],section:'timeline'},section:'timeline',onClose(){},onSaved(){}})));
const button=label=>[...document.querySelectorAll('button')].find(el=>el.getAttribute('aria-label')===label||el.textContent===label)??[...document.querySelectorAll('button')].find(el=>el.textContent.startsWith(label));
await React.act(async()=>button('Start date').click());
const year=box.ownerDocument.querySelector('[aria-label="Start year"]');await React.act(async()=>{Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype,'value').set.call(year,'1800');year.dispatchEvent(new dom.Event('input',{bubbles:true}));});
await React.act(async()=>button('Apply date').click());await React.act(async()=>button('Apply dates').click());assert.ok(box.querySelector('[role="alert"]').textContent.includes('Parent'));assert.equal(parent.children[0].event.start,tick(1900),'Invalid date form is rejected without writes');
const click=async(label)=>{
  const control=button(label);assert.ok(control,label);
  await React.act(async()=>control.click());
  // Let the closing popover restore focus before the next toolbar click.
  await React.act(async()=>new Promise(resolve=>setTimeout(resolve,0)));
};
const toolsHost=document.body.appendChild(document.createElement('aside'));
const clickOption=click;
const setSelect=async (select,value)=>React.act(async()=>{
  Object.getOwnPropertyDescriptor(dom.HTMLSelectElement.prototype,'value').set.call(select,value);
  select.dispatchEvent(new dom.Event('change',{bubbles:true}));
});
// Keep context while inspecting a nested event and changing chart views.
const {TimelineView}=await import('../src/components/kachamak/TimelineView.tsx');
const contextNovel=newNovel('Context QA','');
contextNovel.sections.timeline=[note('World',tick(1900),tick(2001),[
  note('Later',tick(1990)),note('Era',tick(1960),tick(1980),[note('December event',tick(1965,11)),note('November event',tick(1965,10))])])];
contextNovel.timeline={...contextNovel.timeline,display:'calendar'};
await React.act(async()=>{useKachamak.setState({novels:[contextNovel],activeNovelId:contextNovel.id,selectedNodeId:'World',activeTab:'timeline'});root.render(React.createElement(TimelineView,{section:'timeline',toolsHost}));});
assert.ok(toolsHost.contains(button('Next month')),'Month controls live in the inspector');
assert.ok(button('November 1965 CE'),'Calendar starts with the first real event, not the midpoint of the scope');
await React.act(async()=>button('Next month').click());assert.ok(button('December 1965 CE'));
await React.act(async()=>[...box.querySelectorAll('button')].find(el=>el.textContent==='December event').click());
assert.equal(useKachamak.getState().selectedNodeId,'December event');
assert.ok(button('December 1965 CE'),'Inspecting an event keeps the visible calendar month');
await click('Cards');
const cardTitles=()=>[...box.querySelectorAll('[aria-label^="Edit event "]')].map(el=>el.getAttribute('aria-label').slice('Edit event '.length));
assert.deepEqual(cardTitles(),['Era','Later'],'Inspecting a nested event and switching views keeps the enclosing scope');
assert.ok(box.textContent.includes('Synopsis'));
const detail=document.querySelector('[aria-label="Event card content"]');
await setSelect(detail,'title');
assert.ok(!box.textContent.includes('Synopsis'),'The global card detail option changes actual card content');
assert.deepEqual(contextNovel.sections.timeline[0].children.map(node=>node.title),['Later','Era'],'Chronological rendering does not rewrite saved note order');
// Older group filters must never conceal events after removal of the controls.
const filterBook=newNovel('Legacy group QA',''),otherBook=newNovel('Other book QA','');
const groupDefs=[{id:'sea',name:'Sea watch',color:'#58a6ff'},{id:'land',name:'Land watch',color:'#f0b045'}];
const sea=note('Sea signal',tick(1965,10,5));sea.event.groupId='sea';
const land=note('Land lantern',tick(1965,10,9));land.event.groupId='land';
filterBook.sections.timeline=[sea,land];filterBook.timeline={...filterBook.timeline,groups:groupDefs,hiddenGroups:['sea'],display:'axis'};
otherBook.sections.timeline=[structuredClone(sea)];otherBook.timeline={...otherBook.timeline,groups:groupDefs,display:'axis'};
const sectionsBefore=JSON.stringify(filterBook.sections);
await React.act(async()=>{
  useKachamak.setState({novels:[filterBook,otherBook],activeNovelId:filterBook.id,selectedNodeId:land.id,view:'timeline'});
  root.render(React.createElement(TimelineView,{key:filterBook.id,section:'timeline',toolsHost}));
});
const viewTabs=()=>[...box.querySelectorAll('[aria-label="Timeline display"] [role="tab"]')];
const chooseView=async label=>{
  const tab=viewTabs().find(el=>el.textContent===label);
  assert.ok(tab,label);await React.act(async()=>tab.click());
  assert.equal(tab.getAttribute('aria-selected'),'true');
};
assert.ok(!button('Groups')&&!button('Sea watch')&&!button('Show all groups'));
for(const label of ['Calendar','Cards','Timeline']){
  await chooseView(label);
  assert.ok(box.textContent.includes(land.title)&&box.textContent.includes(sea.title),label+' shows formerly grouped events');
}
assert.deepEqual(filterBook.timeline.hiddenGroups,['sea']);
const switchBook=async(book,id)=>React.act(async()=>{
  useKachamak.setState({activeNovelId:book.id,selectedNodeId:id});
  root.render(React.createElement(TimelineView,{key:book.id,section:'timeline',toolsHost}));
});
await switchBook(otherBook,sea.id);assert.ok(box.textContent.includes(sea.title));assert.ok(!box.textContent.includes(land.title));
assert.equal(JSON.stringify(filterBook.sections),sectionsBefore);
// The Calendar cursor follows deliberate navigation.
const cursorBook=newNovel('Calendar cursor QA',''),cursorOther=newNovel('Calendar cursor second book','');
const first=note('November beacon',tick(1965,10,14));first.event.groupId='sea';
const next=note('February crossing',tick(1966,1,17));next.event.groupId='land';
const distant=note('September crossing',tick(1987,8,2));distant.event.groupId='sea';
cursorBook.sections.timeline=[first,next];
cursorBook.timeline={...cursorBook.timeline,display:'calendar',groups:groupDefs};
cursorOther.sections.timeline=[distant];
cursorOther.timeline={...cursorOther.timeline,display:'calendar',groups:groupDefs,hiddenGroups:['sea']};
const cursorNotesBefore=JSON.stringify([cursorBook.sections,cursorOther.sections]);
await React.act(async()=>useKachamak.setState({novels:[cursorBook,cursorOther]}));
await switchBook(cursorBook,first.id);
assert.ok(button('November 1965 CE'));
await click('Open event November beacon');
assert.ok(button('November 1965 CE'),'Calendar selection keeps the current month');
await clickOption('Next month');await clickOption('Next month');
assert.ok(button('January 1966 CE'));
await clickOption('January 1966 CE');
const jumpDay=()=>box.ownerDocument.querySelector('[role="dialog"] [aria-label="Go to day"]');
await React.act(async()=>{Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype,'value').set.call(jumpDay(),'14');jumpDay().dispatchEvent(new dom.Event('input',{bubbles:true}));});
await click('Go');
assert.ok(button('January 1966 CE'),'Jump keeps the chosen month');
await clickOption('January 1966 CE');
assert.equal(jumpDay().value,'14','Explicit day cursor is kept');
await click('Close');
await clickOption('Next month');
assert.ok(button('February 1966 CE'),'Month navigation still works');
await clickOption('First event');assert.ok(button('November 1965 CE'),'First event deliberately navigates to the earliest shown event');
await clickOption('Next month');
const customCalendar=calendarPreset('uniform');
const customStart=minuteToDate(customCalendar,first.event.start);
await React.act(async()=>useKachamak.getState().setTimeline({calendar:customCalendar}));
assert.ok(button(customCalendar.months[customStart.month].name+' '+yearText(customCalendar,customStart.year)),'Changing Time System opens on the first event in the new calendar');
await switchBook(cursorOther,distant.id);
assert.ok(button('September 1987 CE'),'An obsolete group filter does not suppress the initial event');
assert.equal(JSON.stringify([cursorBook.sections,cursorOther.sections]),cursorNotesBefore,'Browsing and filtering do not alter dates or prose');
// Date range intersects each view independently of the visible navigation buttons.
await React.act(async()=>useKachamak.setState({novels:[filterBook,otherBook]}));
await switchBook(filterBook,land.id);
const toolbar=()=>toolsHost.querySelector('[aria-label="Timeline tools"]');
const setRangeDay=async(label,day)=>{
  const field=document.querySelector('[aria-label="'+label+' day"]');
  await React.act(async()=>{Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype,'value').set.call(field,String(day));field.dispatchEvent(new dom.Event('input',{bubbles:true}));});
};
await setRangeDay('From',10);await click('Apply range');
assert.match(document.querySelector('[role="alert"]').textContent,/end date/);
await setRangeDay('From',9);await click('Apply range');
for(const label of ['Calendar','Cards','Timeline']){
  await chooseView(label);
  assert.ok(toolbar().textContent.includes('Gregorian'));
  assert.ok(box.textContent.includes(land.title),label+' includes the last day');
  assert.ok(!box.textContent.includes(sea.title),label+' filters the earlier event');
}
assert.equal(JSON.stringify(filterBook.sections),sectionsBefore);
await click('Clear range');assert.ok(box.textContent.includes(sea.title));
await setRangeDay('From',9);await click('Apply range');
await switchBook(otherBook,sea.id);assert.ok(box.textContent.includes(sea.title),'The other book starts with its full range');
await switchBook(filterBook,land.id);
const nested=note('Subperiod',tick(1965),tick(1966),[sea]);
const tree=note('Tree',tick(1950),tick(1980),[nested,land]);
const branchBook=newNovel('Nested roots QA','');branchBook.sections.timeline=[tree];
branchBook.timeline={...branchBook.timeline,pinnedRootId:nested.id};
const initialBranches=JSON.stringify(branchBook.sections),untouchedOther=JSON.stringify(otherBook.sections);
await React.act(async()=>useKachamak.setState({novels:[branchBook,otherBook],treeScope:'all'}));
await switchBook(branchBook,tree.id);
assert.equal(toolsHost.querySelector('[aria-label="Select timeline root"], [aria-label="Timeline location"], [aria-label="Import timeline file"]'),null);
assert.ok(![...toolsHost.querySelectorAll('button')].some(button=>button.textContent.trim()==='Import timeline'));
const selectTree=id=>React.act(async()=>useKachamak.getState().select(id));
await chooseView('Cards');
assert.deepEqual(cardTitles(),[nested.title,land.title],'The selected parent takes priority over a legacy pin');
await selectTree(nested.id);assert.equal(useKachamak.getState().selectedNodeId,nested.id);
const activePrefs=()=>useKachamak.getState().novels.find(n=>n.id===branchBook.id).timeline;
assert.equal(activePrefs().pinnedRootId,nested.id);
for(const label of ['Calendar','Cards','Timeline']){
  await chooseView(label);assert.ok(box.textContent.includes(sea.title)&&!box.textContent.includes(land.title),label+' uses the nested root');
}
await selectTree(land.id);
assert.ok(box.textContent.includes(land.title)&&!box.textContent.includes(sea.title),'Selecting the sibling event in the tree changes the scope');
await selectTree(sea.id);
for(const label of ['Cards','Calendar','Timeline']){
  await chooseView(label);assert.ok(box.textContent.includes(sea.title)&&!box.textContent.includes(land.title),label+' shows the leaf without its sibling');
  if(label==='Cards')assert.deepEqual([...box.querySelectorAll('[aria-label^="Edit event "]')].map(el=>el.getAttribute('aria-label')),['Edit event '+sea.title]);
}
const toggle=async (section,label)=>{
  const option=[...toolsHost.querySelectorAll('[aria-label="'+section+' options"] label')].find(el=>el.textContent===label);
  assert.ok(option,label);await React.act(async()=>option.querySelector('input').click());
};
await chooseView('Timeline');
await toggle('Timeline','Show dates under titles');
assert.equal(box.querySelector('[data-timeline-row-date]'),null);
await toggle('Timeline','Compact rows');
assert.equal(toolsHost.querySelector('[aria-label="Calendar options"] input').checked,false,'Compact Timeline does not compact the Calendar');
assert.equal(toolsHost.querySelector('[aria-label="Cards options"] input[type="checkbox"]').checked,false,'Compact Timeline does not compact Cards');
for(const label of ['Timeline','Calendar','Cards'])await toggle(label,'Show bottom tab');
assert.equal(viewTabs().length,0);assert.ok(box.querySelector('[aria-label="Timeline chart"]'),'Hiding the active button keeps the chart open');
await toggle('Cards','Show bottom tab');
assert.deepEqual(viewTabs().map(el=>el.textContent),['Cards']);await chooseView('Cards');
await switchBook(otherBook,sea.id);
assert.deepEqual(viewTabs().map(el=>el.textContent),['Timeline','Calendar','Cards']);
assert.equal(useKachamak.getState().novels.find(n=>n.id===otherBook.id).timeline.pinnedRootId,undefined);
await switchBook(branchBook,land.id);
assert.deepEqual(viewTabs().map(el=>el.textContent),['Cards']);
assert.ok(box.textContent.includes(land.title)&&!box.textContent.includes(sea.title));
assert.equal(activePrefs().pinnedRootId,nested.id,'A legacy pin is ignored without rewriting the project');
assert.equal(JSON.stringify(branchBook.sections),initialBranches);assert.equal(JSON.stringify(otherBook.sections),untouchedOther);
// Both editor layouts and the demo use the same Details inspector for backlinks.
const {NotesSection}=await import('../src/components/kachamak/NotesSection.tsx');
const {openDemoWorkspace}=await import('../src/lib/kachamak/demo-workspace.ts');
const {returnToPreviousNote}=await import('../src/lib/kachamak/note-navigation.ts');
const linkBook=newNovel('Linked demo','');
const linked=note('Linked crossing',tick(1965,10,12));
linked.links=['chapter','character'];
const hiddenTimeline={...note('Hidden timeline',tick(1900),tick(2000),[
  {...note('Hidden event',tick(1966)),links:['chapter']},
]),hidden:true};
linkBook.sections.timeline=[note('Elsewhere',tick(1965),tick(1966)),note('Crossing',tick(1965),tick(1966),[linked]),hiddenTimeline];
const proseNote=id=>({...note(id),event:undefined,content:'<p>Keep prose</p>',synopsis:'<p>Synopsis</p>'});
linkBook.sections.binder=[proseNote('chapter')];
linkBook.sections.codex=[proseNote('character')];
linkBook.timeline={...linkBook.timeline,display:'chronicle',pinnedRootId:'Elsewhere'};
const publishedContent=JSON.stringify(linkBook.sections);
function LinkedNotesWorkspace() {
  const tab=useKachamak(state=>state.activeTab);
  return React.createElement(NotesSection,{section:tab});
}
const backlinksSelector='[aria-label="Related Timeline events"],[aria-label^="Open in Timeline:"]';
const chooseInspector=async label=>{
  const tab=[...box.querySelectorAll('aside [role="tab"]')].find(el=>el.textContent===label);
  assert.ok(tab,label);
  await React.act(async()=>{
    tab.dispatchEvent(new dom.MouseEvent('mousedown',{bubbles:true,button:0}));
    tab.click();
  });
};
await React.act(async()=>{
  useKachamak.setState({novels:[linkBook],activeNovelId:linkBook.id,activeTab:'binder',selectedNodeId:'chapter',paneAId:'chapter',paneBId:'character',activePane:'a',view:'write'});
  useKachamak.getState().setRightPanelOpen(true);
  root.render(React.createElement(LinkedNotesWorkspace));
});
for(const view of ['write','split','continuous','corkboard','list']){
  await React.act(async()=>useKachamak.getState().setView(view));
  assert.equal(box.querySelector('main').querySelector(backlinksSelector),null,view+' has no Timeline backlinks on the work surface');
}
await React.act(async()=>useKachamak.getState().setView('write'));
await chooseInspector('Info');
assert.equal(box.querySelector(backlinksSelector),null,'The Info panel does not display bookmarks to the Timeline');
await click('Show note inspector');
assert.ok(box.querySelector('aside.absolute'),'Opening the inspector reveals it on a narrow screen');
await chooseInspector('Details');
assert.equal(box.querySelectorAll('aside [aria-label^="Open in Timeline:"]').length,1);
await click('Hide panel');
assert.ok(!box.querySelector('aside.absolute'),'The narrow inspector can be closed again');
assert.equal(JSON.stringify(linkBook.sections),publishedContent,'Opening the Details panel leaves the manuscript intact');

dom.history.replaceState(null,'','/demo');
await React.act(async()=>openDemoWorkspace(linkBook));
for(const [tab,id] of [['binder','chapter'],['codex','character']]){
  await React.act(async()=>{
    const state=useKachamak.getState();
    state.setTab(tab);state.setView('write');state.select(id);
  });
  assert.equal(box.querySelector('main').querySelector(backlinksSelector),null);
  await chooseInspector('Details');
  assert.equal(box.querySelectorAll('aside [aria-label^="Open in Timeline:"]').length,1,'Only the visible linked event appears in Details');
  const related=box.querySelector('aside [aria-label="Related Timeline events"]');
  assert.ok(related.previousElementSibling?.querySelector('[aria-label="Image block"]'),'The image appears above related events');
  assert.deepEqual([...related.nextElementSibling.querySelectorAll('dt')].map(label=>label.textContent.trim()),['Created','Updated'],'Related events appear directly above the note dates');
  await click('Open in Timeline: Linked crossing');
  assert.equal(useKachamak.getState().view,'timeline');
  assert.equal(box.querySelector('[data-timeline-selection]').getAttribute('aria-label'),'Open event Linked crossing','A linked event opens despite a legacy pin');
  await click('Open in Codex: character');
  await React.act(async()=>returnToPreviousNote());
  assert.ok(box.querySelector('[data-timeline-selection]'),'Returning from another link restores the selected event');
  await React.act(async()=>returnToPreviousNote());
  assert.equal(useKachamak.getState().activeTab,tab);
  assert.equal(useKachamak.getState().selectedNodeId,id);
}
assert.equal(useKachamak.getState().novels[0].timeline.pinnedRootId,'Elsewhere');
assert.equal(JSON.stringify(useKachamak.getState().novels[0].sections),publishedContent);
await React.act(async()=>root.unmount());dom.close();
console.log('Timeline read-only passed: hierarchy, dates and ranges, stable book preferences, and navigation through Details without Timeline backlinks in the editor.');
