import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://test.local'}).window;
for(const key of ['window','document','HTMLElement','Element','Node','DOMParser','Event','InputEvent','CustomEvent','MouseEvent','KeyboardEvent','getComputedStyle','navigator'])Object.defineProperty(globalThis,key,{configurable:true,value:key==='window'?dom:key==='getComputedStyle'?dom.getComputedStyle.bind(dom):dom[key]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');const {createRoot}=await import('react-dom/client');
const {useKachamak}=await import('../src/lib/kachamak/store.ts');
useKachamak.getState().createNovel('Safe editor QA','Tester');
const target=useKachamak.getState().addNode('codex',null,'doc','Ada Vale');
useKachamak.setState({activeTab:'binder',selectedNodeId:null});
const {RichEditor}=await import('../src/components/kachamak/RichEditor.tsx');
const box=document.createElement('div');document.body.append(box);const root=createRoot(box);let changed='';
await React.act(async()=>root.render(React.createElement(RichEditor,{html:'<p>Hello</p><img src="x" onerror="bad()"><script>bad()</script><a href="#note/'+target+'">Ada</a>',onChange:value=>{changed=value;}})));
const editor=box.querySelector('[contenteditable]');
assert.ok(!editor.innerHTML.includes('onerror'));assert.ok(!editor.querySelector('script'));
await React.act(async()=>editor.querySelector('a').dispatchEvent(new dom.MouseEvent('click',{bubbles:true,ctrlKey:true,cancelable:true})));
assert.equal(useKachamak.getState().activeTab,'codex');assert.equal(useKachamak.getState().selectedNodeId,target);
const replaced=document.createRange();replaced.selectNodeContents(editor);
editor.focus();dom.getSelection().removeAllRanges();dom.getSelection().addRange(replaced);
const paste=new dom.Event('paste',{bubbles:true,cancelable:true});Object.defineProperty(paste,'clipboardData',{value:{getData:type=>type==='text/html'?'<p style="color:red;background:white"><b>Pasted</b></p><p><br></p><p>Last</p>':''}});
await React.act(async()=>editor.dispatchEvent(paste));
assert.ok(changed.includes('<b>Pasted</b>'));assert.equal(editor.querySelectorAll('p').length,3);
assert.equal(editor.querySelector('p').style.color,'red');assert.equal(editor.querySelector('p').style.backgroundColor,'white');
const headingDeletionCases = [
  ['H2', 'deleteContentForward', '<p><br></p>'],
  ['H1', 'deleteContentBackward', '<div><span>&nbsp;</span><br></div>'],
  ['H6', 'deleteContentBackward', '<br>'],
];
for (const [level,inputType,blank] of headingDeletionCases) {
  const html = blank + '<'+level+' style="color:#f0883e"><em><a href="/chapter">Heading</a></em></'+level+'><p>Body</p>';
  await React.act(async()=>root.render(React.createElement(RichEditor,{key:level,html,onChange:value=>{changed=value;}})));
  const input=box.querySelector('[contenteditable]'),heading=input.querySelector(level);
  const styled=heading.outerHTML, selection=dom.getSelection();
  const place=(node,offset=0)=>selection.collapse(node,offset);
  const deletion=()=>new dom.InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType});
  place(inputType==='deleteContentForward'?input.firstChild:heading.querySelector('a').firstChild);
  const event=deletion();
  await React.act(async()=>input.dispatchEvent(event));
  assert.equal(event.defaultPrevented,true);
  assert.equal(changed,styled+'<p>Body</p>');
  assert.equal(input.firstElementChild,heading,'Keep the actual heading element and its markup');
  assert.ok(heading.contains(selection.anchorNode));
  await React.act(async()=>input.dispatchEvent(new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'z',ctrlKey:true})));
  assert.equal(input.children.length,3,'Undo restores the blank line');
  await React.act(async()=>input.dispatchEvent(new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'y',ctrlKey:true})));
  assert.equal(input.firstElementChild.outerHTML,styled,'Redo preserves heading level and styling');
}
await React.act(async()=>root.render(React.createElement(RichEditor,{key:'delete-content',html:'<p><img src="/photo.png"></p><h2>Heading</h2>',onChange:value=>{changed=value;}})));
const withImage=box.querySelector('[contenteditable]');
dom.getSelection().collapse(withImage.querySelector('h2').firstChild,0);
const imageDelete=new dom.InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'deleteContentBackward'});
await React.act(async()=>withImage.dispatchEvent(imageDelete));
assert.equal(imageDelete.defaultPrevented,false,'A paragraph containing an image is not an empty spacer');
assert.ok(withImage.querySelector('img'));
const {SECTION_KEYS}=await import('../src/lib/kachamak/types.ts');
for(const section of SECTION_KEYS){
 await React.act(async()=>{useKachamak.setState({activeTab:section});root.render(React.createElement(RichEditor,{key:section,html:'<ul><li>Before</li><li>---</li><li>After</li></ul>',onChange:value=>{changed=value;}}));});
 const input=box.querySelector('[contenteditable]'),text=input.querySelectorAll('li')[1].firstChild,r=document.createRange();r.setStart(text,3);r.collapse(true);dom.getSelection().removeAllRanges();dom.getSelection().addRange(r);
 await React.act(async()=>input.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'insertText',data:'-'})));
 assert.equal(input.querySelectorAll('hr').length,1,section+' uses the shared typed-divider rule');assert.ok(!input.querySelector('li hr'));assert.ok(changed.includes('<hr>'));
 await React.act(async()=>input.dispatchEvent(new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'z',ctrlKey:true})));
 assert.equal(input.querySelectorAll('hr').length,0,section+' Undo restores the marker');assert.ok(input.textContent.includes('---'));
 const marker=input.querySelectorAll('li')[1].firstChild,caret=document.createRange();caret.setStart(marker,3);caret.collapse(true);dom.getSelection().removeAllRanges();dom.getSelection().addRange(caret);
 const enter=new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'Enter'});await React.act(async()=>input.dispatchEvent(enter));
 assert.ok(enter.defaultPrevented);assert.equal(input.querySelectorAll('hr').length,1,section+' Enter also converts a standalone marker');assert.ok(input.textContent.includes('Before')&&input.textContent.includes('After'));
 await React.act(async()=>root.render(React.createElement(RichEditor,{key:section+'-empty',html:'',onChange:value=>{changed=value;}})));
 const blank=box.querySelector('[contenteditable]');blank.textContent='Suspect';
 const firstLine=blank.firstChild,typing=document.createRange();typing.setStart(firstLine,7);typing.collapse(true);dom.getSelection().removeAllRanges();dom.getSelection().addRange(typing);
 await React.act(async()=>blank.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'insertText',data:'t'})));
 assert.equal(changed,'<p>Suspect</p>',section+' gives the first typed line a paragraph before Enter');
 assert.equal(dom.getSelection().anchorNode,firstLine);assert.equal(dom.getSelection().anchorOffset,7,'Wrapping preserves the caret');
 await React.act(async()=>blank.dispatchEvent(new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'z',ctrlKey:true})));
 assert.equal(blank.innerHTML,'','One Undo returns to the genuinely empty document');
 await React.act(async()=>blank.dispatchEvent(new dom.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'y',ctrlKey:true})));
 assert.equal(blank.innerHTML,'<p>Suspect</p>','Redo keeps the paragraph structure');
 const legacy='Suspect<div>Motive</div><div>Alibi</div><div>Secrets</div><div>Lies</div><div><br></div>';
 let repairs=0;const repaired=value=>{changed=value;repairs++;};
 await React.act(async()=>root.render(React.createElement(RichEditor,{key:section+'-legacy',html:legacy,onChange:repaired})));
 const reopened=box.querySelector('[contenteditable]');
 assert.equal(reopened.innerHTML,'<p>Suspect</p><div>Motive</div><div>Alibi</div><div>Secrets</div><div>Lies</div><div><br></div>',section+' repairs the actual saved first-line structure when opened');
 assert.equal(changed,reopened.innerHTML,'The repaired structure is sent back for saving');assert.equal(repairs,1);
 await React.act(async()=>root.render(React.createElement(RichEditor,{key:section+'-legacy',html:changed,onChange:repaired})));
 assert.equal(repairs,1,'Receiving the normalized saved content does not trigger another save');
}
const savedSpacing='<p style="margin-block-end:0">First</p><br><p>Second</p><ul><li>Third</li><li>Fourth</li></ul>';
let spacingWrites=0;
for(const key of ['open','reopen']){
 await React.act(async()=>root.render(React.createElement(RichEditor,{key,html:savedSpacing,onChange:()=>spacingWrites++})));
 const body=box.querySelector('[contenteditable]');
 assert.deepEqual(Array.from(body.children,e=>e.tagName),['P','BR','P','UL']);
 assert.equal(parseFloat(body.firstElementChild.style.marginBlockEnd),0);
}
assert.equal(spacingWrites,0,'Opening a saved break does not add a paragraph or rewrite the note');
const savedPaste='<div data-draftopus-paste><h1>History</h1><p></p><ul><li><span>Founding</span></li></ul><p></p><div><hr></div><p><br></p><p style="margin-bottom: 2em;"></p></div>';
let currentPaste=savedPaste;
for(const key of ['paste-open','paste-reopen']){
 await React.act(async()=>root.render(React.createElement(RichEditor,{key,html:currentPaste,onChange:value=>{currentPaste=value;spacingWrites++;}})));
 const body=box.querySelector('[data-draftopus-paste]');
 assert.deepEqual([...body.children].map(el=>el.tagName),['H1','UL','DIV','P','P']);
 assert.ok(body.querySelector('p > br'),'A deliberately blank paragraph is still present');
 assert.equal(body.lastElementChild.style.marginBottom,'2em','An explicitly styled spacer is still present');
 if(key==='paste-open'){
   const listItem=body.querySelector('li span');
   listItem.textContent='Founding revised';
   await React.act(async()=>body.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'insertText',data:' revised'})));
 }
}
assert.equal(spacingWrites,1,'Only the edit is saved');
assert.match(currentPaste,/<h1>History<\/h1><ul><li><span>Founding revised<\/span><\/li><\/ul>/);
const nestedPaste='<div data-draftopus-paste><div><h2>Overview</h2><p></p><ul><li>Detail</li></ul><p><br></p><p style="margin-top: 1em"></p></div></div>';
let nestedHtml=nestedPaste;
for(const key of ['nested-open','nested-reopen']){
 await React.act(async()=>root.render(React.createElement(RichEditor,{key,html:nestedHtml,onChange:value=>{nestedHtml=value;}})));
 const blocks=box.querySelector('[data-draftopus-paste] > div');
 assert.deepEqual([...blocks.children].map(el=>el.tagName),key==='nested-open'?['H2','UL','P','P']:['H2','UL','P']);
 assert.equal(blocks.lastElementChild.style.marginTop,'1em');
 if(key==='nested-open'){
   blocks.querySelector('p > br').parentElement.replaceChildren();
   await React.act(async()=>blocks.dispatchEvent(new dom.InputEvent('input',{bubbles:true,inputType:'deleteContentBackward'})));
   assert.deepEqual([...blocks.children].map(el=>el.tagName),['H2','UL','P']);
 }
}
await React.act(async()=>root.unmount());
console.log('RichEditor passed: safe HTML, internal navigation, paste, typed list dividers, Enter fallback and Undo in every note tab.');
