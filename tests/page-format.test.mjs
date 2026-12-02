import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://test.local',pretendToBeVisual:true}).window;
for(const key of ['window','document','Document','DocumentFragment','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement','Element','Node','NodeFilter','DOMParser','Event','InputEvent','MouseEvent','CustomEvent','KeyboardEvent','MutationObserver','getComputedStyle','navigator','requestAnimationFrame','cancelAnimationFrame'])Object.defineProperty(globalThis,key,{configurable:true,value:key==='window'?dom:typeof dom[key]==='function'&&!/^[A-Z]/.test(key)?dom[key].bind(dom):dom[key]});
globalThis.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
dom.HTMLElement.prototype.scrollIntoView=function(){};
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react'),{createRoot}=await import('react-dom/client');
const {useKachamak}=await import('../src/lib/kachamak/store.ts');
const {inspectorOpen, inspectorWidth}=await import('../src/lib/kachamak/inspector-tabs.ts');
const {findNodeInNovel}=await import('../src/lib/kachamak/utils.ts');
const {applyEditorTypography,applyEditorHistory}=await import('../src/lib/kachamak/editor-blocks.ts');
const {PAGE_FONTS,DEFAULT_PAGE_FORMAT,DEFAULT_EDITOR_APPEARANCE,validEditorAppearance,noteAppearance,noteSizeLabel}=await import('../src/lib/kachamak/page-format.ts');
for (const legacy of [{}, {bodyFontSize:8}]) {
  const inherited=noteAppearance(DEFAULT_EDITOR_APPEARANCE,undefined,legacy);
  assert.equal(inherited.font,'Tahoma');
  assert.equal(noteSizeLabel(inherited.size),'9 pt');
}
const tabOverride=noteAppearance(DEFAULT_EDITOR_APPEARANCE,{font:'Georgia',size:8},{bodyFontSize:8});
assert.equal(tabOverride.font,'Georgia');
assert.equal(tabOverride.size,8,'An explicit tab size still overrides the inherited base');
const {EditorPage}=await import('../src/components/kachamak/WriteArea.tsx');
const {Workspace}=await import('../src/components/kachamak/Workspace.tsx');
const actions=useKachamak.getState();actions.createNovel('Format QA','Tester');
const id=actions.addNode('binder',null,'doc','Chapter');actions.updateNode('binder',id,{content:'<p>Alpha <b>beta</b> gamma.</p><p>Second paragraph.</p>'});actions.select(id);
const node=()=>findNodeInNovel(useKachamak.getState().novels[0],id).node;
const root=createRoot(document.body.appendChild(document.createElement('div')));
function Editor(){const novels=useKachamak(s=>s.novels);return React.createElement(EditorPage,{node:findNodeInNovel(novels[0],id).node,section:'binder'});}
await React.act(async()=>root.render(React.createElement(Editor)));
const editor=document.querySelector('[aria-label="Note content"]'),original=editor.innerHTML;
assert.equal(editor.closest('[style*="font-size"]').style.fontSize,'12px','The new note body starts at 9pt');
let range=document.createRange();range.setStart(editor.querySelector('p').firstChild,2);range.setEnd(editor.querySelector('b').firstChild,2);
await React.act(async()=>assert.equal(applyEditorTypography(range,'fontSize','20px'),true));
assert.equal(editor.textContent,'Alpha beta gamma.Second paragraph.');
assert.equal(editor.querySelectorAll('p').length,2);assert.ok(editor.querySelector('b'),'Inline styles preserve semantic markup');
assert.equal(editor.querySelectorAll('[data-editor-typography]').length,2);assert.equal(editor.querySelectorAll('p')[1].innerHTML,'Second paragraph.');
assert.equal(useKachamak.getState().editorSize,16,'Selection formatting does not change page defaults');
await React.act(async()=>assert.equal(applyEditorHistory(dom.getSelection().getRangeAt(0),'undo'),true));
assert.equal(editor.innerHTML,original,'Undo restores the exact unformatted HTML');
range=document.createRange();range.selectNodeContents(editor.querySelector('b'));
assert.equal(applyEditorTypography(range,'fontSize','401pt'),false);
await React.act(async()=>assert.equal(applyEditorTypography(range,'fontSize','26.5pt'),true));
assert.equal(editor.querySelector('[data-editor-typography]').style.fontSize,'26.5pt');
assert.equal(node().content,editor.innerHTML);
await React.act(async()=>assert.equal(applyEditorHistory(dom.getSelection().getRangeAt(0),'undo'),true));
assert.equal(editor.innerHTML,original);
range=document.createRange();range.selectNodeContents(editor.querySelector('p'));range.collapse(true);
assert.equal(applyEditorTypography(range,'fontSize','24px'),false,'No marked text means no page-wide change');
for(const family of PAGE_FONTS){
  const selected=document.createRange();selected.selectNodeContents(editor.querySelector('p'));
  await React.act(async()=>assert.equal(applyEditorTypography(selected,'fontFamily',family),true,family));
  assert.equal(editor.textContent,'Alpha beta gamma.Second paragraph.');
  assert.equal(editor.querySelector('[data-editor-typography]').style.fontFamily.replace(/["']/g,''),family);
  assert.equal(node().content,editor.innerHTML,'Selected font persists in note HTML');
  assert.ok(validEditorAppearance({font:family,size:16,spacing:'1.5',page:DEFAULT_PAGE_FORMAT}),'Cloud accepts every offered font');
  await React.act(async()=>assert.equal(applyEditorHistory(dom.getSelection().getRangeAt(0),'undo'),true));
  assert.equal(editor.innerHTML,original,'Font formatting has one reversible history entry');
}
// Even when the range ends at offset zero in the next paragraph, only
// the marked characters acquire a leading override.
const paragraphs=editor.querySelectorAll('p'), across=document.createRange();
across.setStart(paragraphs[0].firstChild,2);across.setEnd(paragraphs[1].firstChild,0);
await React.act(async()=>assert.ok(applyEditorTypography(across,'lineHeight','1.0')));
assert.equal(paragraphs[0].style.lineHeight,'');assert.equal(paragraphs[1].outerHTML,'<p>Second paragraph.</p>');
assert.equal([...paragraphs[0].querySelectorAll('[data-editor-spacing-run="1"]')].map(n=>n.textContent).join(''),'pha beta gamma.');
assert.equal(paragraphs[0].querySelector('[data-editor-spacing-run=""]').textContent,'Al');
assert.equal(dom.getSelection().toString(),'pha beta gamma.');
assert.equal(editor.textContent,'Alpha beta gamma.Second paragraph.');
await React.act(async()=>applyEditorHistory(dom.getSelection().getRangeAt(0),'undo'));
assert.equal(editor.innerHTML,original);
const {applySelectionSpacing,selectedSpacing}=await import('../src/lib/kachamak/editor-spacing.ts');
const first=editor.querySelector('p'), second=first.nextElementSibling;
const partial=document.createRange();partial.setStart(first.firstChild,2);partial.setEnd(second.firstChild,3);
assert.equal(selectedSpacing(partial).wholeParagraphs,false);
assert.equal(applySelectionSpacing(partial,{remove:'after'}),false);
assert.equal(applySelectionSpacing(partial,{leading:NaN}),false);
const entire=document.createRange();entire.selectNodeContents(second);
await React.act(async()=>assert.ok(applySelectionSpacing(entire,{remove:'before'})));
assert.equal(second.style.marginBlockStart,'0px');assert.equal(first.outerHTML,'<p>Alpha <b>beta</b> gamma.</p>');
await React.act(async()=>applyEditorHistory(dom.getSelection().getRangeAt(0),'undo'));
assert.equal(editor.innerHTML,original);

const fixture=document.createElement('div');
fixture.contentEditable='true';fixture.setAttribute('contenteditable','true');
fixture.className='kachamak-editor';document.body.append(fixture);
fixture.innerHTML='<p><a href="#note/t">Left <b>linked text</b></a> tail</p><p><br></p><p>End</p>';
const link=fixture.querySelector('b').firstChild,tail=fixture.lastElementChild.firstChild;
const several=document.createRange();several.setStart(link,3);several.setEnd(tail,1);
assert.ok(applySelectionSpacing(several,{leading:1.25}));
assert.equal(fixture.querySelector('a').textContent,'Left linked text');
assert.equal(fixture.querySelectorAll('a').length,1);
assert.equal(fixture.children[1].style.lineHeight,'1.25');
assert.equal(fixture.lastElementChild.querySelector('[data-editor-spacing-run="1.25"]').textContent,'E');
assert.equal(fixture.lastElementChild.querySelector('[data-editor-spacing-run=""]').textContent,'nd');
const repeat=dom.getSelection().getRangeAt(0).cloneRange();assert.ok(applySelectionSpacing(repeat,{leading:2}));
assert.equal(fixture.querySelector('[data-editor-spacing-run] [data-editor-spacing-run]'),null);
assert.equal(fixture.textContent,'Left linked text tailEnd');fixture.remove();
assert.ok(PAGE_FONTS.includes('Tahoma'));
const contentBeforePage=node().content;
await React.act(async()=>{
  const paragraph=editor.ownerDocument.createElement('p');
  paragraph.innerHTML='<br>';
  editor.append(paragraph);
  editor.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'insertParagraph'}));
});
await React.act(async()=>{
  editor.lastElementChild.remove();
  editor.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'deleteContentBackward'}));
});
assert.deepEqual(node().pageSettings.page,DEFAULT_PAGE_FORMAT);
await React.act(async()=>{actions.setEditorFont('Georgia');actions.setEditorSize(18);actions.setEditorSpacing('2.0');actions.setPageFormat({indent:1.5,paragraphGap:0.5,width:60,align:'justify',divider:'dots',layout:'stacked',colorizeAnnotations:false});});
assert.equal(node().content,contentBeforePage);assert.equal(editor.innerHTML,contentBeforePage);
assert.equal(document.querySelector('[data-document-page]').dataset.pageLayout,'centered');
assert.equal(document.querySelector('[data-document-page]').style.getPropertyValue('--page-width'),'48rem');
assert.equal(document.querySelector('[data-document-page]').style.getPropertyValue('--page-indent'),'0em');
await React.act(async()=>root.render(null));
await React.act(async()=>root.render(React.createElement(Editor)));
assert.equal(document.querySelector('[aria-label="Note content"]').innerHTML,contentBeforePage);
assert.equal(document.querySelector('[data-document-page]').style.getPropertyValue('--page-width'),'48rem');
const localPage={...DEFAULT_PAGE_FORMAT,width:36,align:'justify',divider:'asterisks',chicago:false};
await React.act(async()=>actions.updateNode('binder',id,{pageSettings:{font:'Calibri',spacing:'1.15',page:localPage},bodyFontSize:12}));
const reopenedEditor=document.querySelector('[aria-label="Note content"]');
assert.equal(reopenedEditor.closest('[style*="font-size"]').style.lineHeight,'1.15');
assert.equal(reopenedEditor.closest('[style*="font-size"]').style.fontSize,'12px');
assert.equal(reopenedEditor.closest('[data-document-page]').style.getPropertyValue('--page-width'),'36rem');
assert.equal(node().content,contentBeforePage);
assert.equal(useKachamak.getState().pageFormat.width,60);
const {validCloudLibrary}=await import('../src/lib/kachamak/cloud-write-validation.mjs');
const restored=JSON.parse(JSON.stringify({novels:useKachamak.getState().novels,collections:[]}));
assert.ok(validCloudLibrary(restored));
const loaded=findNodeInNovel(restored.novels[0],id).node;
assert.deepEqual(loaded.pageSettings,node().pageSettings);
loaded.pageSettings.spacing='0';assert.equal(validCloudLibrary(restored),false);
delete loaded.pageSettings;assert.ok(validCloudLibrary(restored),'Older pages remain readable');
const oldProject=structuredClone(useKachamak.getState().novels);
const migrated=useKachamak.persist.getOptions().migrate({novels:oldProject,editorFont:'Georgia',editorSize:18},25);
assert.deepEqual(migrated.novels,oldProject);assert.equal(migrated.editorFont,'Georgia');assert.deepEqual(migrated.pageFormat,DEFAULT_PAGE_FORMAT);
assert.equal(validEditorAppearance({font:'Georgia',size:18,spacing:'2.0',page:{...DEFAULT_PAGE_FORMAT,indent:99}}),false);
const canvasProjectId=useKachamak.getState().activeNovelId;
await React.act(async()=>{
  assert.ok(actions.createHomePage(canvasProjectId,null,'Formatting Canvas','canvas','blank',{projectHome:true}));
  actions.setTab('binder');
  actions.select(id);
});
const canvasId=useKachamak.getState().novels[0].projectHomeId;
await React.act(async()=>root.render(React.createElement(Workspace)));
const headerActions=()=>[...document.querySelectorAll('header [aria-label="Workspace actions"] button')];
const expectedActions=['Focus','Format','Trash','Account settings'];
assert.deepEqual(headerActions().map(button=>button.getAttribute('aria-label')),expectedActions);
assert.ok(headerActions().every(button=>button.title));
assert.ok(headerActions().slice(0,-1).every(button=>!button.textContent.trim()));
const toolbar=document.querySelector('[data-editor-toolbar]');
async function formatInfoWord(label,word,size){
  const field=document.querySelector('[role="textbox"][aria-label="'+label+'"]');
  const text=field.querySelector('p').firstChild;
  const start=text.textContent.indexOf(word);
  assert.notEqual(start,-1);
  await React.act(async()=>{
    field.focus();
    const range=document.createRange();
    range.setStart(text,start);range.setEnd(text,start+word.length);
    dom.getSelection().removeAllRanges();dom.getSelection().addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const sizeInput=toolbar.querySelector('[aria-label="Font size"]');
  assert.equal(sizeInput.matches(':disabled'),false,label+' selection activates the toolbar');
  await React.act(async()=>sizeInput.focus());
  await React.act(async()=>{
    sizeInput.value=String(size*.75);
    sizeInput.dispatchEvent(new dom.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  });
  const formatted=field.querySelector('[data-editor-typography]');
  assert.equal(formatted?.textContent,word);
  assert.equal(formatted.style.fontSize,size*.75+'pt');
  return field.innerHTML;
}
assert.equal(document.querySelector('header button[title="Canvas"]'),null);
for(const label of ['Timeline','Relationships','Planning','Trash','Binder']){
  await React.act(async()=>document.querySelector('header button[title="'+label+'"]').click());
  if(label==='Planning'){
    await React.act(async()=>document.querySelector('button[aria-label="Project Home"]').click());
    assert.equal(useKachamak.getState().activeHomePageId,canvasId);
  }
  assert.equal(document.querySelectorAll('[data-editor-toolbar]').length,1);
  assert.equal(document.querySelector('[data-editor-toolbar]'),toolbar,label+' keeps the same toolbar');
  assert.ok(document.querySelector('[data-project-search]'));
  if(label==='Planning'){
    for(let i=0;i<2;i++){
      assert.equal(inspectorOpen(useKachamak.getState()),true);
      assert.deepEqual([...document.querySelectorAll('[aria-label="Canvas inspector"] [role="tab"]')].map(t=>t.textContent),['Info','Tools']);
      assert.ok(document.querySelector('[role="textbox"][aria-label="Synopsis"]'));
      assert.ok(document.querySelector('[role="textbox"][aria-label="Notes"]'));
      await React.act(async()=>document.querySelector('[aria-label="Canvas board"] button:is([aria-label="Unlock canvas"],[aria-label="Lock canvas"])').click());
    }
    await React.act(async()=>assert.ok(actions.changeHomepage(canvasProjectId,
      {type:'info',field:'notes',value:'<p>Canvas observation.</p>'},canvasId)));
    const canvasNotes=await formatInfoWord('Notes','observation',18);
    assert.equal(findNodeInNovel(useKachamak.getState().novels[0],canvasId).node.notes,canvasNotes);
    await React.act(async()=>{dom.getSelection().removeAllRanges();document.dispatchEvent(new Event('selectionchange'));});
  }else{
    const inspectorLabel=label==='Timeline'?'Timeline inspector':'Note inspector';
    assert.ok(document.querySelector('[role="tablist"][aria-label="'+inspectorLabel+'"]'));
  }
  if(label!=='Binder')assert.ok(toolbar.querySelector('[aria-label="Format selected text"]').disabled);
}
await React.act(async()=>actions.select(id));
await React.act(async()=>actions.updateNode('binder',id,{synopsis:'<p>A short summary.</p>',notes:'<p>A private remark.</p>'}));
const synopsis=await formatInfoWord('Synopsis','short',20);
assert.equal(node().synopsis,synopsis);
assert.equal(node().notes,'<p>A private remark.</p>');
const notes=await formatInfoWord('Notes','private',24);
assert.equal(node().notes,notes);
assert.equal(node().synopsis,synopsis);
assert.equal(node().content,contentBeforePage);
const formerField=document.querySelector('[role="textbox"][aria-label="Notes"]');
await React.act(async()=>{const other=actions.addNode('binder',null,'doc','Another chapter');actions.select(other);});
assert.equal(formerField.isConnected,false);
assert.equal(toolbar.querySelector('[aria-label="Font size"]').matches(':disabled'),true,'Changing notes discards the old selection');
await React.act(async()=>actions.select(id));
assert.equal(document.querySelector('[role="textbox"][aria-label="Notes"]').innerHTML,notes);
const noteEditor=document.querySelector('[aria-label="Note content"]');
const prefs={left:useKachamak.getState().leftPanelOpen,right:inspectorOpen(useKachamak.getState())};
await React.act(async()=>document.querySelector('button[aria-label="Focus"]').click());
assert.equal(document.querySelector('[data-workspace]').dataset.focusMode,'true');
assert.equal(document.querySelector('[aria-label="Note content"]'),noteEditor,'Focus retains the same editor instance and history');
assert.equal(document.activeElement,noteEditor,'Focus leaves the writing surface ready for immediate typing');
assert.equal(node().content,contentBeforePage);
await React.act(async()=>document.dispatchEvent(new dom.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
assert.equal(document.querySelector('[data-workspace]').dataset.focusMode,'false');
assert.deepEqual({left:useKachamak.getState().leftPanelOpen,right:inspectorOpen(useKachamak.getState())},prefs,'Focus restores the original panel preferences');
assert.equal(document.querySelector('[aria-label="Note content"]'),noteEditor);
await React.act(async()=>{actions.setRightPanelWidth(420);actions.toggleRightPanel();});
assert.equal(inspectorOpen(useKachamak.getState()),false);
assert.equal(document.querySelector('[aria-label="Note inspector"]'),null);
await React.act(async()=>document.querySelector('header button[title="Codex"]').click());
assert.equal(inspectorOpen(useKachamak.getState()),true);
await React.act(async()=>actions.setRightPanelWidth(240));
await React.act(async()=>document.querySelector('header button[title="Binder"]').click());
assert.equal(document.querySelector('[aria-label="Note inspector"]'),null);
await React.act(async()=>actions.toggleRightPanel());
assert.equal(inspectorWidth(useKachamak.getState()),420);
await React.act(async()=>actions.setInspectorTabHidden(useKachamak.getState().activeNovelId,'mentions',true));
await React.act(async()=>actions.setInspectorTabHidden(useKachamak.getState().activeNovelId,'mentions',false));
assert.equal(inspectorWidth(useKachamak.getState()),420);
await React.act(async()=>actions.toggleRightPanel());
assert.deepEqual(headerActions().map(button=>button.getAttribute('aria-label')),expectedActions);
await React.act(async()=>actions.setView('list'));
await React.act(async()=>document.querySelector('header [title="Timeline"]').click());
await React.act(async()=>document.querySelector('header [aria-label="Trash"]').click());
assert.equal(useKachamak.getState().activeTab,'trash');
assert.equal(useKachamak.getState().view,'list','Trash retains the previous writing view after Timeline');
assert.ok(headerActions().filter(b=>['Format','Focus'].includes(b.getAttribute('aria-label'))).every(b=>b.disabled));
await React.act(async()=>document.querySelector('header [title="Binder"]').click());
assert.equal(node().content,contentBeforePage);
// The same selected note stays open when switching tabs. Only its presentation changes.
const projectId=useKachamak.getState().activeNovelId;
await React.act(async()=>{
  actions.setView('write');actions.select(id);
  actions.setTabFormat(projectId,'binder',{size:20,page:{indent:2}});
  actions.setTabFormat(projectId,'binder',{spacing:'2.0',page:{width:72}});
});
const surface=()=>document.querySelector('[data-document-page]');
assert.equal(surface().style.getPropertyValue('--page-indent'),'0em');
assert.equal(surface().style.getPropertyValue('--page-width'),'36rem');
assert.equal(useKachamak.getState().novels[0].tabFormats.binder.page.width,72);
assert.equal(surface().dataset.sceneDivider,'asterisks','Untouched options retain the legacy note setting');
assert.equal(node().bodyFontSize,12);
assert.equal(node().content,contentBeforePage);
await React.act(async()=>actions.setTab('codex'));
assert.equal(surface().style.getPropertyValue('--page-width'),'36rem');
await React.act(async()=>actions.setTabFormat(projectId,'binder',{size:24}));
const formats=useKachamak.getState().novels[0].tabFormats;
assert.equal(formats.binder.size,20,'A delayed change cannot write to a former tab');
const backup=structuredClone(useKachamak.getState().novels[0]);
assert.ok(validCloudLibrary({novels:[backup],collections:[]}));
backup.tabFormats.binder.page.indent=99;
assert.equal(validCloudLibrary({novels:[backup],collections:[]}),false);
await React.act(async()=>root.unmount());
console.log('Page Format passed: exact selection boundaries, semantic markup, Undo, unchanged defaults/manuscript, page variables, safe migration and Focus editor/panel preservation.');
