import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>').window;globalThis.window=dom;globalThis.document=dom.document;globalThis.DOMParser=dom.DOMParser;
const {preparePastedContent,insertHeadingFragment}=await import('../src/lib/kachamak/paste-content.ts');
const root=document.createElement('div');
root.innerHTML=preparePastedContent('<style>.source { margin-bottom:18pt; font-family:Georgia; color:red; background:white; }</style><p class="source"><b>First</b></p><p>&nbsp;</p><p style="text-align:center; margin-left:36pt; color:black;background-color:white"><i>Last</i></p><ul><li>Item</li></ul>','');
assert.equal(root.querySelectorAll('p').length,3);assert.ok(root.querySelectorAll('p')[1].querySelector('br'));
assert.ok(root.querySelector('b'));assert.ok(root.querySelector('i'));assert.ok(root.querySelector('li'));
assert.equal(root.querySelector('p').style.marginBottom,'18pt');assert.equal(root.querySelector('p').style.fontFamily,'');assert.equal(root.querySelectorAll('p')[2].style.textAlign,'');assert.equal(root.querySelectorAll('p')[2].style.marginLeft,'');
assert.ok(!/color:|background|class=/.test(root.innerHTML));
root.innerHTML=preparePastedContent('<h1>History</h1><p><span></span></p><ul><li>Founding</li></ul><p><img src="unavailable.png"></p><p><br></p><hr>','','rich');
assert.deepEqual([...root.firstElementChild.children].map(el=>el.tagName),['H1','UL','P','HR']);
assert.equal(root.querySelector('p').innerHTML,'<br>');
root.innerHTML=preparePastedContent('','First\r\n\r\n\r\nLast');assert.deepEqual([...root.children].map(p=>p.textContent),['First','','','Last']);assert.equal(root.querySelectorAll('p > br').length,2);
root.innerHTML=preparePastedContent('','  <First>  &\tLast  ');
assert.equal(root.textContent,'  <First>  &\tLast  ');assert.equal(root.firstChild.style.whiteSpace,'pre-wrap');
root.innerHTML=preparePastedContent('<style>.huge {font: bold 15cm Georgia; line-height:8; width:50cm; color:red; text-align:right}</style><div class="huge"><h3 style="font-size:15cm"><font face="Georgia" size="7">Heading</font></h3><p><span class="huge" style="font-style:italic;text-decoration:underline">Body</span><br>Next</p><div><p></p><p></p></div><hr><table><tr><td colspan="2">Cell</td></tr></table><ol start="3"><li value="5"><a href="#note/target" data-katchamak-note="target">Link</a></li></ol></div>','');
assert.equal(root.querySelector('h3').textContent,'Heading');assert.equal(root.querySelector('span').style.fontWeight,'bold');
assert.equal(root.querySelector('span').style.fontStyle,'italic');assert.equal(root.querySelector('span').style.textDecorationLine,'underline');
assert.equal(root.querySelectorAll('p > br').length,3);assert.ok(root.querySelector('hr'));assert.ok(root.querySelector('td[colspan="2"]'));
assert.ok(root.querySelector('ol[start="3"] li[value="5"] a[href="#note/target"]'));
assert.doesNotMatch(root.innerHTML,/15cm|Georgia|font-size|font-family|line-height|text-align|width:|color:|face=|size=|margin-bottom/);
root.innerHTML=preparePastedContent('<p class="MsoHeading3">Word</p><div role="heading" aria-level="2">Accessible</div><p style="font-size:100px">Ordinary</p>','');
assert.deepEqual([...root.children].map(el=>el.tagName),['H3','H2','P']);
assert.equal(preparePastedContent('<style>p {color:red}</style>','Fallback'),'Fallback');
const clean=preparePastedContent('<script>alert(1)</script><p onclick="bad()" style="background:url(https://bad.test);color:red">Safe<a href="javascript:bad()">link</a></p>','');assert.ok(!/onclick|javascript:|<script|url\(/.test(clean));
const editor=document.body.appendChild(document.createElement('div'));
const place=(start,from,end=start,to=from)=>{
  const range=document.createRange();range.setStart(start,from);range.setEnd(end,to);
  dom.getSelection().removeAllRanges();dom.getSelection().addRange(range);
};
const pasted=preparePastedContent('<h3 style="font-size:66px">Heading</h3><p>First<br>line</p><p></p><p>Last</p>\n','');
editor.innerHTML='<p><b style="font-size:36px">LeftRight</b></p>';
place(editor.querySelector('b').firstChild,4);
assert.ok(insertHeadingFragment(editor,pasted));
assert.deepEqual([...editor.children].map(el=>el.tagName),['P','H3','P','P','P','P']);
assert.deepEqual([...editor.querySelectorAll('b')].map(el=>el.outerHTML),['<b style="font-size:36px">Left</b>','<b style="font-size:36px">Right</b>']);
assert.equal(editor.querySelectorAll('p > br').length,2);
assert.equal(dom.getSelection().anchorNode.textContent,'Last');
editor.innerHTML='<p>ab</p><p>replace me</p><p>cd</p>';
place(editor.firstChild.firstChild,1,editor.lastChild.firstChild,1);
assert.ok(insertHeadingFragment(editor,pasted));
assert.deepEqual([...editor.children].map(el=>el.textContent),['a','Heading','Firstline','','Last','d']);
editor.innerHTML='<ul><li><span style="font-size:36px">abc</span></li></ul>';
place(editor.querySelector('span').firstChild,1);
assert.ok(insertHeadingFragment(editor,pasted));
assert.equal(editor.querySelector('h3').parentElement.tagName,'LI');
assert.deepEqual([...editor.querySelectorAll('li > span')].map(el=>el.textContent),['a','bc']);
editor.innerHTML='<p><br></p>';
place(editor.firstChild,0);
assert.ok(insertHeadingFragment(editor,'<h3>Only</h3>'));
assert.equal(editor.innerHTML,'<h3>Only</h3>');
const editorial='<style>.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}th{padding:6px}</style>'+
  '<h1>Research</h1><p style="line-height:1.6;text-align:center;background:url(https://example.test/no)">Source text</p>'+
  '<div class="grid"><div data-d-component="grid-item"><h2>Locations</h2></div><div><p>Photos</p></div></div>'+
  '<aside><p>Keep the original figures.</p></aside><figure><figcaption>Coastline</figcaption></figure>'+
  '<table><colgroup><col width="40%"><col width="60%"></colgroup><tr><th scope="col">Location</th><th>County</th></tr>'+
  '<tr><td colspan="2">Bantry</td></tr></table><progress value="1" max="4" aria-label="Progress"></progress>';
root.innerHTML=preparePastedContent(editorial,'','rich');
assert.equal(root.querySelector('[data-draftopus-layout="grid"]').getAttribute('data-draftopus-columns'),'2');
assert.equal(root.querySelector('[data-draftopus-layout="card"] h2').textContent,'Locations');
assert.equal(root.querySelector('figcaption').textContent,'Coastline');
assert.equal(root.querySelector('p').style.lineHeight,'1.6');
assert.equal(root.querySelector('p').style.textAlign,'center');
assert.equal(root.querySelector('col').style.width,'40%');
assert.equal(root.querySelector('th').style.padding,'6px');
assert.equal(root.querySelector('td').colSpan,2);
assert.equal(root.querySelector('[data-draftopus-layout="bar"]').style.width,'25%');
assert.doesNotMatch(root.innerHTML,/background|example\.test\/no|class="grid"/);
root.innerHTML=preparePastedContent(editorial,'','match');
assert.ok(root.querySelector('table')&&root.querySelector('h1'));
assert.doesNotMatch(root.innerHTML,/data-draftopus-layout|text-align: center/);
assert.equal(preparePastedContent(editorial,'<heading>','plain'),'&lt;heading&gt;');
const {formatEditorMedia,formatEditorMediaHtml}=await import('../src/lib/kachamak/editor-media.ts');
const {indexText}=await import('../src/lib/kachamak/note-links.ts');
const {prepareEditorClipboard}=await import('../src/lib/kachamak/editor-clipboard.ts');
const imageLink='https://images.openai.com/static-rsc-4/photo_test?purpose=inline';
const sourceLink='https://www.example.test/reading-room';
const oldPaste='<h3>Rural life</h3><div><div><a href="'+imageLink+'">A rural photograph</a><div><a href="'+sourceLink+'">example.test</a></div></div></div>';
const prose='<p>Follow <a href="https://example.test/detail.png">this reference image</a> to compare dates.</p><p><a href="#note/cork">Cork</a></p>';
root.innerHTML=oldPaste+prose;
const coordinates=indexText(root).text;
formatEditorMedia(root);
assert.equal(root.querySelector('img').getAttribute('src'),imageLink);
assert.equal(root.querySelector('img').getAttribute('referrerpolicy'),'no-referrer');
assert.equal(root.querySelector('img').getAttribute('loading'),'lazy');
assert.equal(root.querySelector('[data-draftopus-media-credit]').getAttribute('href'),sourceLink);
assert.equal(root.querySelector('[data-draftopus-media-picture]').textContent,'');
assert.equal(root.querySelector('p a').textContent,'this reference image');
assert.equal(indexText(root).text,coordinates,'Existing note link coordinates survive formatting');
assert.equal(formatEditorMediaHtml(root.innerHTML),root.innerHTML);
root.innerHTML=oldPaste+'<div><figure><img data-draftopus-image="gallery:original" alt="A rural photograph"></figure></div>'+prose;
formatEditorMedia(root);
assert.equal(root.querySelectorAll('img').length,1,'Reuse a copied photo immediately beneath its source');
assert.ok(root.querySelector('[data-draftopus-media-picture] img[data-draftopus-image="gallery:original"]'));
root.innerHTML=oldPaste+'<p><img data-draftopus-image="gallery:unrelated" alt="image.png"></p>';
formatEditorMedia(root);
assert.equal(root.querySelectorAll('img').length,2,'Independent photographs retain their own frame');
const plain=new AbortController().signal;
const pastedMedia=await prepareEditorClipboard({html:oldPaste+prose,text:'',markdown:'',files:[]},'rich',[],plain);
assert.match(pastedMedia.html,/data-draftopus-media-picture/);
const imageGroup='<div><div><div><a href="'+imageLink+'">First photo</a></div></div><div><div><a href="'+imageLink+'-next">Second photo</a><div>12</div></div></div></div>';
root.innerHTML=imageGroup;
const imageGroupText=indexText(root).text;
formatEditorMedia(root);
assert.equal(root.querySelectorAll('[data-draftopus-media-picture] img').length,2);
assert.equal(root.querySelector('div[hidden]').textContent,'12');
assert.equal(indexText(root).text,imageGroupText,'Hiding the copied counter preserves text coordinates');
assert.equal(formatEditorMediaHtml(root.innerHTML),root.innerHTML);
const pastedGroup=await prepareEditorClipboard({html:imageGroup,text:'',markdown:'',files:[]},'rich',[],plain);
assert.equal(pastedGroup.html.match(/data-draftopus-media-picture/g)?.length,2,'Images in a copied group are inserted on the first paste');
const pastedAddress=await prepareEditorClipboard({html:'',text:imageLink,markdown:'',files:[]},'rich',[],plain);
assert.match(pastedAddress.html,/data-draftopus-media="linked"/);
const plainAddress=await prepareEditorClipboard({html:'',text:imageLink,markdown:'',files:[]},'plain',[],plain);
assert.equal(plainAddress.html,imageLink);
const {formatPastedReports}=await import('../src/lib/kachamak/paste-layout.ts');
// Both Copy and Ctrl+C from a rendered report sent nested, unstyled cells.
const segmentRows=[['First',95],['Second',90],['Third',85],['Fourth',85],['Fifth',75]];
const emptySegments='<div><div><div></div></div></div>'.repeat(10);
const copiedSegmentedChart='<div>'+segmentRows.map(([label,score])=>
  '<div><div><p><span><span><strong>'+label+'</strong></span></span></p><div></div>'+
  '<h3><span><strong>'+score+'</strong></span><span><strong>%</strong></span></h3></div>'+
  '<div>'+emptySegments+'</div></div>').join('')+'<p>Editorial estimates.</p></div>';
const copiedReport='<h2><span><strong>Genre</strong></span></h2><p><span>Source paragraph.</span></p>'+
  copiedSegmentedChart+'<h2>Discussion</h2><p><strong>Finding</strong></p><p>Its own paragraph.</p>';
const segmentWidths=()=>[...root.querySelectorAll('[data-draftopus-layout="segmented-strip"]')].map(strip=>
  [...strip.querySelectorAll('[data-draftopus-layout="segmented-fill"]')].map(fill=>fill.style.width));
const expectedWidths=segmentRows.map(([,score])=>Array.from({length:10},(_,index)=>
  Math.max(0,Math.min(100,score*10-index*100))+'%'));
const selectedReport=copiedReport.replace('<p>Editorial estimates.</p>','<span><span>Editorial estimates.</span></span>');
for(const html of [selectedReport,'<div><div>'+copiedReport+'</div><div></div></div>']){
  root.innerHTML=html;
  const originalText=root.textContent;
  root.innerHTML=(await prepareEditorClipboard({html,text:'',markdown:'',files:[]},'rich',[],plain)).html;
  assert.equal(root.textContent,originalText,'Use the copied report text and cells');
  assert.deepEqual(segmentWidths(),expectedWidths);
  const report=root.querySelector('[data-draftopus-layout="segmented-report"]');
  assert.ok(report && report.querySelector(':scope > p + p'));
  assert.equal(report.querySelector('h3'),null,'Percentages no longer become document headings');
  assert.equal(report.querySelector('[data-draftopus-layout="segmented-label"] > span').textContent,'95%');
  const saved=root.innerHTML;
  formatPastedReports(root);
  assert.equal(root.innerHTML,saved);
  root.innerHTML=preparePastedContent(saved,'','rich');
  assert.deepEqual(segmentWidths(),expectedWidths,'A subsequent formatted copy preserves each segment');
}
root.innerHTML=preparePastedContent(copiedReport.replaceAll(emptySegments,''),'','rich');
assert.equal(segmentWidths().length,0,'A label and a score alone do not become a segmented chart');
const conflictRow='<div><div><p><strong>Author vs. editor</strong></p><div></div>'+
  '<h2><span><strong>98</strong></span><span><strong>%</strong></span></h2></div>'+
  '<div>'+emptySegments+'</div><p><strong>Conflict:</strong> The characters disagree.</p>'+
  '<p style="margin-bottom: 13px"><strong>Evidence:</strong> Chapter four.</p></div>';
for(const html of [conflictRow,'<div><h2>External conflicts</h2><div>'+conflictRow+
  conflictRow.replace('Author vs. editor','Editor vs. publisher').replace('98','85')+'</div></div>']) {
  root.innerHTML=html;
  const copiedText=root.textContent;
  root.innerHTML=preparePastedContent(html,'','rich');
  assert.equal(root.textContent,copiedText,'Restoring the chart keeps the surrounding analysis');
  assert.deepEqual(segmentWidths()[0],[...Array(9).fill('100%'),'80%']);
  const entry=root.querySelector('[data-draftopus-layout="segmented-entry"]');
  const labels=entry.firstElementChild;
  assert.deepEqual([...labels.children].map(el=>el.textContent),['Author vs. editor','98%']);
  assert.equal(labels.lastElementChild.tagName,'SPAN');
  assert.deepEqual([...entry.querySelectorAll(':scope > p')].map(el=>el.textContent),
    ['Conflict: The characters disagree.','Evidence: Chapter four.']);
  assert.equal(entry.lastElementChild.style.marginBottom,'13px');
  root.innerHTML=preparePastedContent(root.innerHTML,'','rich');
  assert.equal(root.querySelectorAll('[data-draftopus-layout="segmented-entry"]').length,html===conflictRow?1:2);
}
root.innerHTML=preparePastedContent(conflictRow.replaceAll(emptySegments,''),'','rich');
assert.equal(segmentWidths().length,0,'Explanatory text does not prove that a chart was copied');
const flattenedEntry = (label,score) => '<div><div><p><span><span><strong>'+label+
  '</strong></span></span></p><h2><span><strong>'+score+'</strong></span><span><strong>%</strong></span></h2></div>'+
  '<p><span><strong>Conflict:</strong> An editor disagrees with the author.</span></p>'+
  '<p><span><strong>Evidence:</strong> Chapter four.</span></p></div>';
const omittedStrips = '<div><div><h2>1. External Conflicts</h2><div>'+
  flattenedEntry('Author vs. editor',98)+flattenedEntry('Author vs. publisher',95)+'</div>'+
  '<h2>2. Internal Conflicts</h2><div>'+flattenedEntry('Duty vs. attachment',100)+flattenedEntry('Pride vs. fear',0)+
  '<p>Editorial estimates.</p></div></div></div>';
const flattenedWidths = [98,95,100,0].map(value=>Array.from({length:10},(_,index)=>
  Math.max(0,Math.min(100,value*10-index*100))+'%'));
for (const saved of [false,true]) {
  root.innerHTML = omittedStrips;
  const original = root.textContent;
  if (saved) {
    root.innerHTML = '<div data-draftopus-paste="source">'+omittedStrips+'</div>';
    formatPastedReports(root);
  } else root.innerHTML = preparePastedContent(omittedStrips,'','rich');
  assert.deepEqual(segmentWidths(),flattenedWidths);
  assert.equal(root.textContent,original);
  assert.deepEqual([...root.querySelectorAll('[data-draftopus-layout="segmented-label"] > span')].map(el=>el.textContent),
    ['98%','95%','100%','0%']);
  const formatted = root.innerHTML;
  formatPastedReports(root);
  assert.equal(root.innerHTML,formatted,'Restoration does not add a second set of bars');
}
root.innerHTML = preparePastedContent(omittedStrips.replace(/(External|Internal) Conflicts/g,'Ordinary rankings'),'','rich');
assert.equal(segmentWidths().length,0);
const paintedBars = '<div style="display:flex;gap:4px"><div style="flex:1 1 0%;height:12px;position:relative;overflow:hidden;background:#37373b">'+
  '<div style="position:absolute;inset:0 auto auto 0;width:75%;height:100%;background:#6cbd9a"></div></div>'+
  '<div style="height:8px"></div></div>';
root.innerHTML = preparePastedContent(paintedBars,'','rich');
const box = root.querySelector('[data-draftopus-flow="row"]');
const [track,spacer] = [...box.children];
assert.equal(track.style.overflow,'hidden');
assert.equal(track.style.height,'12px');
assert.equal(track.firstElementChild.style.height,'100%');
assert.equal(track.firstElementChild.style.width,'75%');
assert.equal(track.firstElementChild.style.position,'absolute');
assert.equal(spacer.style.height,'8px','Explicit empty spacing is part of the copy');
root.innerHTML = preparePastedContent(
  '<table style="border-collapse:separate;border-spacing:3px 5px;table-layout:fixed"><caption style="caption-side:bottom">Data</caption>'+
  '<colgroup><col style="width:40%"><col style="width:60%"></colgroup><tr><th colspan="2">Heading</th></tr>'+
  '<tr><th rowspan="2">Book</th><td>Opening</td></tr><tr><td>Ending</td></tr></table>','','rich');
const copiedTable = root.querySelector('table');
assert.equal(copiedTable.style.borderCollapse,'separate');
assert.equal(copiedTable.style.borderSpacing,'3px 5px');
assert.equal(copiedTable.caption.style.captionSide,'bottom');
assert.deepEqual([...copiedTable.querySelectorAll('col')].map(col=>col.style.width),['40%','60%']);
assert.equal(copiedTable.rows[0].cells[0].colSpan,2);
assert.equal(copiedTable.rows[1].cells[0].rowSpan,2);
const styledTrack='<div aria-hidden="true" style="display:flex;gap:4px">'+
  '<div style="height:11px;width:50%;background-color:#744acb"></div>'+
  '<div style="height:11px;width:50%;background-color:#119977"></div></div>';
root.innerHTML=preparePastedContent('<p>Visibility</p>'+styledTrack+
  '<span aria-hidden="true">Decorative text</span><div hidden style="height:11px;background:#c00"></div>','','rich');
assert.deepEqual([...root.querySelectorAll('[data-draftopus-layout="bar"]')].map(el=>el.style.backgroundColor),
  ['rgb(116, 74, 203)','rgb(17, 153, 119)'],'Visible graphics retain the supplied colors');
assert.match(root.textContent,/Decorative text/,'ARIA visibility never removes visible text');
assert.equal(root.querySelector('[aria-hidden]'),null);
assert.equal(root.querySelector('[hidden]'),null);
root.innerHTML=preparePastedContent(
  '<section style="font-family: Georgia; line-height: 1.75; text-align: left">'+
  '<button role="heading" aria-level="2" onclick="alert(1)">An action heading</button>'+
  '<p aria-hidden="true">Visible line</p><div>Before the gap</div><div>After the gap</div>'+
  '<div role="separator">Label on a divider</div><p hidden>Hidden line</p></section>',
  'Missing opening line\nAn action heading\nVisible line\nBefore the gap\nA complete missing line\nAfter the gap\nLabel on a divider\nMissing closing line',
  'rich');
const pastedSection=root.querySelector('[data-draftopus-paste="source"] section');
assert.deepEqual([...pastedSection.children].map(el=>el.textContent),[
  'Missing opening line','An action heading','Visible line','Before the gap','A complete missing line','After the gap','Label on a divider','Missing closing line',
]);
assert.equal(pastedSection.children[1].tagName,'H2');
assert.equal(pastedSection.style.fontFamily,'Georgia');
assert.equal(pastedSection.style.lineHeight,'1.75');
assert.doesNotMatch(pastedSection.innerHTML,/onclick|<button/);
root.innerHTML=preparePastedContent('<p>Visibility</p>'+styledTrack,'','match');
assert.equal(root.querySelector('[data-draftopus-layout="bar"]'),null);
const sampleMetrics='<div><div><span>Market average</span><h1><strong>€2,239</strong></h1></div>'+
  '<div><span>Available homes</span><h1><strong>2,795</strong></h1><span>Reported this month</span></div></div>';
const rentRows=[['North','€2,563','94.9259%'],['East','€2,343','86.7778%'],['South','€2,268','84%']];
const rentalChart=keepBars=>'<div>'+rentRows.map(([name,value,width])=>'<div><div><p>'+name+
  '</p><div></div><p>'+value+'</p></div>'+(keepBars?'<div style="height:13px"><div style="height:13px;width:'+width+
  ';background-color:rgb(67,135,101)"></div></div>':'')+'</div>').join('')+'</div>';
const photoAndText='<div><div><a href="'+imageLink+'">Photo source</a></div>'+
  '<div><p><span><strong>Townhouses</strong></span></p><p>Buildings along the street.</p></div></div>';
const reportHead='<h3>Rental market</h3>'+sampleMetrics+'<span>Report note.</span><p><strong>Market comparison</strong></p>';
const chartWidths=()=>Array.from(root.querySelectorAll('[data-draftopus-layout="bar-track"] > div')).map(bar=>bar.style.width);
root.innerHTML=preparePastedContent(reportHead+rentalChart(true)+photoAndText,'','rich');
assert.equal(root.querySelector('[data-draftopus-layout="grid"]').getAttribute('data-draftopus-columns'),'2');
assert.equal(root.querySelectorAll('[data-draftopus-layout="metric"]').length,2);
assert.deepEqual(chartWidths(),rentRows.map(row=>row[2]),'Source widths survive a formatted paste');
assert.ok(root.querySelector('[data-draftopus-layout="photo-row"] a'));
const formattedReport=root.innerHTML;
root.innerHTML=preparePastedContent(formattedReport,'','rich');
assert.deepEqual(chartWidths(),rentRows.map(row=>row[2]),'Copying within Draftopus preserves the original scale');
root.innerHTML='<div data-draftopus-paste>'+reportHead+rentalChart(false).replaceAll('<div></div>','')+photoAndText+'</div>';
const legacyText=indexText(root).text;
formatPastedReports(root);
assert.deepEqual(chartWidths(),rentRows.map(row=>row[2]),'Old repeated label/value rows get a comparable scale');
assert.equal(indexText(root).text,legacyText,'Reconstructing a report leaves its text and link coordinates intact');
assert.ok(root.querySelector('[data-draftopus-layout="photo-row"]'));
const restoredReport=root.innerHTML;
formatPastedReports(root);
assert.equal(root.innerHTML,restoredReport,'Restoration is stable across repeated opening');
root.innerHTML=preparePastedContent(reportHead+rentalChart(true),'','match');
assert.doesNotMatch(root.innerHTML,/data-draftopus-layout/);
root.innerHTML='<div data-draftopus-paste><p>Ordinary notes</p>'+rentalChart(false).replaceAll('<div></div>','')+'</div>';
formatPastedReports(root);
assert.equal(chartWidths().length,0,'Ordinary repeated paragraphs stay as written');
const webLayout='<style>.catalog{display:grid;grid-template-columns:minmax(0,1fr) 2fr;gap:12px}</style>'+
  '<section class="catalog"><div style="grid-column:span 2;padding:8px;border:1px solid #444">Overview</div>'+
  '<div style="display:flex;flex-direction:row-reverse;justify-content:space-between;column-gap:10px">'+
  '<div style="flex:0 1 30%;max-width:126px;aspect-ratio:4 / 3;background:#556677;position:fixed">Left</div>'+
  '<div style="display:flex;flex-direction:column;gap:5px"><p>Right <kbd>R</kbd></p><dl><dt>Harbour</dt><dd>Location</dd></dl></div></div>'+
  '<details open><summary>Details</summary><p>More information</p></details></section>';
root.innerHTML=preparePastedContent(webLayout,'','rich');
const webGrid=root.querySelector('[data-draftopus-flow="grid"]');
assert.equal(webGrid.style.getPropertyValue('--draftopus-paste-tracks'),'minmax(0px, 1fr) 2fr');
assert.equal(webGrid.style.columnGap,'12px');
assert.equal(webGrid.firstElementChild.style.gridColumn,'span 2');
const webRow=webGrid.querySelector('[data-draftopus-flow="row"]');
assert.equal(webRow.style.flexDirection,'row-reverse');
assert.equal(webRow.firstElementChild.style.flexBasis,'30%');
assert.equal(webRow.firstElementChild.style.maxWidth,'126px');
assert.equal(webRow.firstElementChild.style.aspectRatio,'4 / 3');
assert.equal(webRow.querySelector('[data-draftopus-flow="column"]').style.rowGap,'5px');
assert.ok(webGrid.querySelector('details[open] summary') && webGrid.querySelector('dl dt'));
assert.doesNotMatch(root.innerHTML,/position: fixed|class="catalog"|<style/);
root.innerHTML=preparePastedContent(root.innerHTML,'','rich');
assert.equal(root.querySelector('[data-draftopus-flow="grid"]').style.getPropertyValue('--draftopus-paste-tracks'),'minmax(0px, 1fr) 2fr');
const copiedComponents='<div data-d-component="row" style="gap:calc(var(--spacing, 0.25rem) * 3)">'+
  '<p data-d-component="text" data-d-size="sm">Label</p><div data-d-component="spacer"></div>'+
  '<div style="width:37%;height:13px;background:rgb(67,135,101)"></div></div>';
root.innerHTML=preparePastedContent(copiedComponents,'','rich');
assert.equal(root.querySelector('[data-draftopus-flow="row"]').style.columnGap,'0.75rem');
assert.ok(root.querySelector('[data-draftopus-flow="spacer"]'));
assert.equal(root.querySelector('[data-draftopus-size]').style.getPropertyValue('--draftopus-paste-size'),'.9em');
assert.equal(root.querySelector('[data-draftopus-layout="bar"]').style.width,'37%');
const fromMarkdown=await prepareEditorClipboard({html:'',text:'# Imported heading\n\nA paragraph.',markdown:'',files:[]},'rich',[],plain);
assert.match(fromMarkdown.html,/<h1>Imported heading<\/h1>/);
const dashDialogue=await prepareEditorClipboard({html:'',text:'- One line of dialogue.',markdown:'',files:[]},'rich',[],plain);
assert.equal(dashDialogue.html,'- One line of dialogue.');
const styledHtml='<style>.field{color:#912755;background-color:#fff1d0;font-family:Georgia, serif;letter-spacing:.04em}</style>'+
  '<h2 style="font-size:22px;font-weight:650;margin-block-start:18px">Field report</h2>'+
  '<p class="field" style="font-size:17px;line-height:26px;margin-bottom:14px;text-indent:12px">Observations</p>'+
  '<span style="color:var(--ink,#8b2233)">Caption</span>'+
  '<div role="separator" style="border-top:2px dashed #e04a57;margin-bottom:12px"></div>';
root.innerHTML=preparePastedContent(styledHtml,'','rich');
const styledText=root.querySelector('p');
assert.equal(styledText.style.color,'rgb(145, 39, 85)');
assert.equal(styledText.style.backgroundColor,'rgb(255, 241, 208)');
assert.equal(styledText.style.fontFamily,'Georgia, serif');
assert.equal(styledText.style.getPropertyValue('--draftopus-paste-size'),'17px');
assert.equal(styledText.style.lineHeight,'26px');
assert.equal(styledText.style.marginBottom,'14px');
assert.equal(styledText.style.textIndent,'12px');
assert.equal(root.querySelector('h2').style.fontWeight,'650');
assert.equal(root.querySelector('h2').style.marginTop,'18px');
assert.equal(root.querySelector('hr').style.borderTopStyle,'dashed');
assert.equal(root.querySelector('span').style.color,'rgb(139, 34, 51)');
const richStyled=root.innerHTML;
root.innerHTML=preparePastedContent(richStyled,'','rich');
assert.equal(root.querySelector('p').style.fontFamily,'Georgia, serif');
assert.equal(root.querySelector('p').style.backgroundColor,'rgb(255, 241, 208)');
root.innerHTML=preparePastedContent(styledHtml,'','match');
assert.equal(root.querySelector('p').style.color,'');
assert.equal(root.querySelector('p').style.fontFamily,'');
const composed='<div data-theme="dark"><h3 data-d-component="title" data-d-text-flow data-d-size="md">A collection</h3>'+
  '<span data-d-component="caption" data-d-text-flow data-d-size="lg">Caption</span></div>';
root.innerHTML=preparePastedContent(composed,'','rich');
assert.ok(root.querySelector('[data-draftopus-source-theme="dark"]'));
assert.equal(root.querySelector('h3').style.getPropertyValue('--draftopus-paste-size'),'16px');
assert.equal(root.querySelector('span').style.getPropertyValue('--draftopus-paste-size'),'14px');
const crop='<style>.cover{width:100%;height:100%;aspect-ratio:5 / 3;object-fit:cover;object-position:50% 100%;border-radius:var(--dil-radius-xl)}</style>'+
  '<figure><img class="cover" data-draftopus-image="gallery:photo" alt="Landscape"><figcaption>Landscape</figcaption></figure>';
const preparedCrop=await prepareEditorClipboard({html:crop,text:'',markdown:'',files:[]},'rich',
  [{id:'photo',kind:'image',name:'Landscape',parentId:null,image:'data:image/png;base64,AA=='}],plain);
root.innerHTML=preparedCrop.html;
assert.equal(root.querySelector('img').style.objectPosition,'50% 100%');
assert.equal(root.querySelector('img').style.aspectRatio,'5 / 3');
assert.equal(root.querySelector('img').style.borderRadius,'16px');
assert.equal(root.querySelector('img').getAttribute('data-draftopus-image'),'gallery:photo');

const {clearPastedChartMatte}=await import('../src/lib/kachamak/paste-chart-matte.ts');
const matteWidth=80,matteHeight=60;
const matte={width:matteWidth,height:matteHeight,data:new Uint8ClampedArray(matteWidth*matteHeight*4).fill(255)};
const matteOffset=(x,y)=>(y*matteWidth+x)*4;
for(let y=0;y<matteHeight;y++){
  for(let x=0;x<matteWidth;x++){
    const radius=Math.hypot(x-40,y-27);
    if(radius<=21 && radius>10)matte.data.set([32,78,148,255],matteOffset(x,y));
  }
}
// The chart's white label is surrounded by colored pixels.
matte.data.set([255,255,255,255],matteOffset(55,27));
const transparent={...matte,data:matte.data.slice()};
transparent.data[3]=0;
assert.equal(clearPastedChartMatte(transparent),false,'Preserve an existing transparent chart');
assert.equal(clearPastedChartMatte(matte),true);
assert.equal(matte.data[3],0,'The white export background becomes transparent');
assert.equal(matte.data[matteOffset(40,27)+3],0,'The center of the doughnut becomes transparent');
assert.deepEqual([...matte.data.slice(matteOffset(56,27),matteOffset(56,27)+4)],[32,78,148,255]);
assert.equal(matte.data[matteOffset(55,27)+3],255,'White chart details stay opaque');

console.log('Paste formatting: empty lines, local typography, HTML/Word heading levels, original paragraph gaps, soft breaks, emphasis, links, tables, lists and whitespace passed.');
