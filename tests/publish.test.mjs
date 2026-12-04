import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {unzipSync,strFromU8} from 'fflate';
const dom = new JSDOM('<!doctype html><html><body></body></html>',{url:'https://test.local'}).window;
for (const key of ['window','document','NodeFilter','XMLSerializer','HTMLElement','HTMLImageElement']) Object.defineProperty(globalThis,key,{configurable:true,value:dom[key]});
const {useKachamak}=await import('../src/lib/kachamak/store.ts');
const {workspaceTabs}=await import('../src/lib/kachamak/workspace-tabs.ts');
const {houseStyles,houseStyleCatalogVersion}=await import('../src/lib/kachamak/house-styles.ts');
const {genreSamples}=await import('../src/lib/kachamak/genre-samples.ts');
const {baseStyle,trims,validBookStyle}=await import('../src/lib/kachamak/book-style.ts');
const {publication,prepareEdition,htmlEdition,binderChapterChoices,prepareChapterSample,chapterSpecimen,projectStyleProof}=await import('../src/lib/kachamak/publication.ts');
const {manuscriptEntries,changeManuscript}=await import('../src/lib/kachamak/publish-manuscript.ts');
const {epubEdition}=await import('../src/lib/kachamak/publish-export.ts');
const {wordEdition}=await import('../src/lib/kachamak/publish-word.ts');
const {manuscriptHtml,manuscriptMarkdown}=await import('../src/lib/kachamak/manuscript-export.ts');
const {validCloudLibrary}=await import('../src/lib/kachamak/cloud-write-validation.mjs');
const state=()=>useKachamak.getState(), book=()=>state().novels[0];
state().createNovel('River & Reed','Ana Petrović');
const ch=state().addNode('binder',null,'chapter','Crossing');
state().updateNode('binder',ch,{content:'<p>First <strong>four</strong> words stay here &amp; travel.</p><hr><p>Last line.</p><ul><li>Harbour</li></ul><script>bad()</script>'});
const timelineEvent=state().addNode('timeline',null,'doc','Inspector-only crossing');
state().updateNode('timeline',timelineEvent,{
  event:{type:'event',start:0,precision:'day'},links:[ch],content:'<p>Timeline-only description.</p>',
});
const inspectorText=/Related Timeline events|Inspector-only crossing|Timeline-only description/;
// Preview selection follows the visible Binder even when an edition excludes or reorders a chapter.
{
  const first=book().sections.binder[0];
  const note=(id,kind,title,content,children=[])=>({...first,id,kind,title,content,children});
  const longScene=note('scene','scene','Arrival','<p><em>Fresh rain</em> on the quay.</p><h3>At dusk</h3><p>'+'The ferry returned. '.repeat(400)+'</p><p>Final sentence.</p>');
  const following=note('next','chapter','Other chapter','<p>Other chapter body</p>');
  const group=note('part','act','Part II','',[note('chosen','chapter','Light & shadow','<p>First line.</p>',[longScene,following]), {...following,id:'secret',hidden:true}]);
  const namedCopy=note('copy','doc','Arrival','<p>Another arrival.</p>');
  const fixture={...book(),language:'Serbian',sections:{...book().sections,binder:[first,group,namedCopy]},publishManuscript:{order:['copy',first.id],included:['copy',first.id]}};
  const before=JSON.stringify(fixture);
  const choices=binderChapterChoices(fixture);
  assert.deepEqual(choices.map(c=>c.node.id),[first.id,'chosen','scene','next','copy']);
  assert.deepEqual(choices.filter(c=>c.node.title==='Arrival').map(c=>c.path),['Part II / Light & shadow / Arrival','Arrival']);
  assert.deepEqual(choices.find(c=>c.node.id==='scene').ancestors.map(n=>n.id),['part','chosen']);
  const empty={...fixture,publishManuscript:{included:[]}};
  for(const {style} of houseStyles){
    const explicit=prepareChapterSample(fixture,choices.at(-1));
    assert(projectStyleProof(fixture,style,'Chapter opening',explicit,true).sections[0].html.includes('Another arrival.'));
    assert(publication(empty,style,'Chapter opening').sections[0].html.length>0);
    assert.equal(projectStyleProof(fixture,style,'Scene break',explicit).sections.length,0);
    assert.equal(projectStyleProof(fixture,style,'Special blocks',explicit).sections.length,0);
  }
  const sample=prepareChapterSample(fixture,choices[1]);
  assert.equal(sample.number,2);
  assert(!sample.excerpt.includes('Final sentence.')&&sample.full.includes('Final sentence.'));
  for(const {style} of houseStyles){
    const miniature=chapterSpecimen(fixture,style,sample,true);
    const detail=chapterSpecimen(fixture,style,sample,false);
    const {html,title}=miniature.sections[0];
    assert.equal(title,'Light & shadow');assert.equal(miniature.lang,'sr');
    assert(html.includes('<em>Fresh rain</em>')&&html.includes('<h3>At dusk</h3>')&&html.includes('role="separator"'));
    assert.equal(html.includes('Light &amp; shadow'),!style.pictureBookPages);
    assert(!html.includes('publish-samples/')&&!detail.sections[0].html.includes('Other chapter body'));
    assert(detail.sections[0].html.includes('Final sentence.'));
    const exported=publication(fixture,style).sections.filter(s=>s.kind==='chapter');
    assert.deepEqual(exported.map(s=>s.title),['Arrival',first.title]);
  }
  assert.equal(JSON.stringify(fixture),before);
  assert.deepEqual(binderChapterChoices({...fixture,sections:{binder:[]}}),[]);
}
{
  const first=book().sections.binder[0];
  const note=(id,title,kind,content,extra={})=>({...first,id,title,kind,content,children:[],...extra});
  const art=note('art','Comic artwork','chapter','<p><img src="gallery:art" alt="Archive illustration"></p>');
  const scratch=note('scratch','Private working notes','folder','',{hidden:true,children:[
    note('private','Working note','doc','<p>Private working text.</p>'),
  ]});
  const empty=note('empty','Empty folder','folder','<p><br></p>');
  const text=note('reference','Links and images','chapter','<p><a href="#note/private">Private</a> <a href="#note/empty">Empty</a> <a href="#note/art">Comic artwork</a> <a href="#missing-heading">Imported heading</a><img data-draftopus-image="gallery:missing" alt="Missing figure"><img src="https://example.test/external.jpg"></p>');
  const fixture={...book(),sections:{...book().sections,binder:[art,scratch,empty,text]},
    cover:{...book().cover,image:'gallery:missing'},gallery:[{id:'art',kind:'image',name:'Art',parentId:null,image:'data:image/png;base64,iVBORw0KGgo='}]};
  const comic={...houseStyles.find(style=>style.name==='Comics').style,pages:['Contents'],chapterImage:'gallery:missing'};
  const rows=manuscriptEntries(fixture);
  assert(rows.find(r=>r.node.id==='private').hidden&&!rows.find(r=>r.node.id==='private').included);
  const before=JSON.stringify(fixture);
  const edition=prepareEdition(fixture,comic,rows);
  assert.equal(edition.hasContent,true);
  assert.deepEqual(edition.book.sections.map(s=>s.title),['Contents','Comic artwork','Links and images']);
  assert.deepEqual(edition.issues.map(({kind,count})=>[kind,count]),[['cover',1],['chapter-art',1],['empty-folder',1],['image',2],['link',3]]);
  assert.doesNotMatch(edition.book.sections[2].html,/href="#missing-heading"/);
  assert.match(new JSDOM(edition.book.sections[2].html).window.document.body.textContent,/Imported heading/);
  assert.match(new JSDOM(edition.book.sections[2].html).window.document.body.textContent,/Missing figure/);
  assert.match(edition.book.sections[2].html,/href="#entry-0"/);
  assert.doesNotMatch(edition.book.sections[2].html,/#note\//);
  assert.doesNotMatch(publication(fixture,comic,'Contents').sections[0].html,/Empty folder|Private working notes/);
  const sample=prepareChapterSample(fixture,binderChapterChoices(fixture)[0]);
  for(const thumbnail of [true,false]){
    assert.equal(chapterSpecimen(fixture,comic,sample,thumbnail).sections[0].html,edition.book.sections[1].html);
  }
  const plan=changeManuscript(fixture,{type:'include',id:'private',value:true});
  const explicit=prepareEdition({...fixture,publishManuscript:plan},comic);
  assert(explicit.issues.some(issue=>issue.kind==='hidden'&&issue.title==='Working note'));
  assert(explicit.book.sections.some(section=>section.title==='Working note'));
  assert(!prepareEdition({...fixture,publishManuscript:{included:['empty']}},comic).hasContent);
  assert.equal(JSON.stringify(fixture),before);
}
const original=JSON.stringify(book().sections.binder);
assert(!workspaceTabs(book()).some(t=>t.key==='publish'));
state().setTab('publish');
assert(workspaceTabs(book()).some(t=>t.key==='publish'));
const folder=state().addNode('publish',null,'folder','Fiction');
const sub=state().addNode('publish',folder,'folder','Custom');
const style={...baseStyle,trim:'A5',initial:'Drop cap',smallCaps:true,dedication:'For M.',pages:['Title page','Dedication','Contents','Colophon']};
const id=state().addNode('publish',sub,{bookStyle:style},'River');
assert(id);assert.equal(state().addNode('publish',id,'folder'),null);
state().duplicateNode('publish',id);
assert.equal(book().sections.publish[0].children[0].children.length,2);
state().moveNodeTo('publish',id,'publish',null);
assert(book().sections.publish.some(n=>n.id===id));
assert(validCloudLibrary({novels:[JSON.parse(JSON.stringify(book()))],collections:[]}));
assert(!validBookStyle({...style,inner:-2}));assert(!validBookStyle({...style,heading:'url(bad)'}));
assert(validBookStyle({...style,sampleGenre:undefined,chapterItalic:undefined,metadata:'preserved'}));
assert(!validBookStyle({...style,size:Infinity}));
assert(!validBookStyle({...style,chapterImage:'https://example.test/image.png'}));
assert(!validBookStyle({...style,chapterItalic:null}));
assert(!validBookStyle({...style,pages:Array(7).fill('Contents')}));
assert(!validBookStyle({...style,dedication:'x'.repeat(10001)}));
assert(!validBookStyle({...style,blocks:{...style.blocks,Quote:{...style.blocks.Quote,size:2.01}}}));
const model=publication(book(),style);
assert.deepEqual(model.sections.map(s=>s.title),['Title page','Dedication','Contents','Crossing','Colophon']);
const html=htmlEdition(model,style);
assert(html.includes('Last line.'));assert(!html.includes('bad()'));assert(html.includes('148mm 210mm'));assert(html.includes('role="separator"'));
assert.doesNotMatch(html,inspectorText,'The publishing model contains only manuscript content and edition matter');
for(const manuscript of [manuscriptHtml(book()),manuscriptMarkdown(book())]){
  assert.match(manuscript,/Last line\./);assert.doesNotMatch(manuscript,inspectorText);
}
const epub=unzipSync(new Uint8Array(await epubEdition(model,style).arrayBuffer()));
assert.equal(Object.keys(epub)[0],'mimetype');assert.equal(strFromU8(epub.mimetype),'application/epub+zip');
const xml=(str)=>{const doc=new dom.DOMParser().parseFromString(str,'application/xml');assert.equal(doc.getElementsByTagName('parsererror').length,0);return doc;};
for(const [file,bytes] of Object.entries(epub))if(/\.(xml|opf|xhtml)$/.test(file))xml(strFromU8(bytes));
assert.doesNotMatch(strFromU8(epub['Book/section-4.xhtml']),inspectorText);
assert.equal(xml(strFromU8(epub['Book/package.opf'])).getElementsByTagName('itemref').length,5);
assert.match(strFromU8(epub['Book/section-3.xhtml']),/href="section-4.xhtml#entry-0"/);
const epubPackage = xml(strFromU8(epub['Book/package.opf']));
assert.equal(epubPackage.querySelector('item[properties="cover-image"]'), null);
const epubNavigation = xml(strFromU8(epub['Book/nav.xhtml']));
const landmarks = Array.from(epubNavigation.getElementsByTagName('nav'))
  .find(nav => nav.getAttribute('epub:type') === 'landmarks');
assert.deepEqual(Array.from(landmarks.getElementsByTagName('a'), link => [
  link.getAttribute('epub:type'), link.getAttribute('href')
]), [['toc','section-3.xhtml'],['bodymatter','section-4.xhtml']]);
const word=unzipSync(new Uint8Array(await (await wordEdition(model,style)).arrayBuffer()));
const w=xml(strFromU8(word['word/document.xml']));assert(w.documentElement.textContent.includes('Last line.'));
assert.doesNotMatch(w.documentElement.textContent,inspectorText);
assert.equal(w.getElementsByTagName('w:pgSz')[0].getAttribute('w:w'),String(Math.round(148*1440/25.4)));
assert.equal(publication(book(),style,'Title page').sections[0].id,'matter-title-page');
assert.equal(w.getElementsByTagName('w:sectPr')[0].getElementsByTagName('w:titlePg').length,1);
assert.equal(JSON.stringify(book().sections.binder),original);
// Reflow typography follows the reading system, while print and DOCX keep publisher metrics.
{
  const src='data:image/png;base64,iVBORw0KGgo=';
  const passage={...book().sections.binder[0],content:'<blockquote><p>First quote.</p><p>Second quote.</p></blockquote><p>Ordinary prose.</p><h3>Subsection</h3><pre class="verse">One line\nSecond line</pre><img src="gallery:figure" alt="Map">'};
  const fixture={...book(),cover:{...book().cover,image:'gallery:figure'},gallery:[{id:'figure',kind:'image',name:'Map',parentId:null,image:src}],sections:{binder:[passage]}};
  const edition=publication(fixture,style);
  const rich=edition.sections.find(s=>s.kind==='chapter');
  const doc=new JSDOM(rich.html).window.document;
  assert.equal(doc.querySelector('img').getAttribute('src'),src);
  assert.equal(doc.querySelector('p.opening').textContent,'Ordinary prose.');
  const archive=unzipSync(new Uint8Array(await epubEdition(edition,style).arrayBuffer()));
  const reflow=strFromU8(archive['Book/style.css']);
  assert(!reflow.includes(style.ink)&&!reflow.match(/body\{[^}]*?(?:font-size|line-height|color):/));
  const archivePackage = xml(strFromU8(archive['Book/package.opf']));
  const coverItems = archivePackage.querySelectorAll('item[properties="cover-image"]');
  assert.equal(coverItems.length, 1);
  const coverPath = coverItems[0].getAttribute('href');
  assert.equal(coverItems[0].getAttribute('media-type'), 'image/png');
  assert.deepEqual(Object.keys(archive).filter(name => name.endsWith('.png')), ['Book/' + coverPath]);
  assert.deepEqual(archive['Book/' + coverPath], Uint8Array.from(Buffer.from(src.split(',')[1], 'base64')));
  assert.equal(xml(strFromU8(archive['Book/section-4.xhtml'])).querySelector('img').getAttribute('src'), coverPath);
  const legacy = publication({...book(), cover:{...book().cover, image:src}}, {...style, pages:[]});
  const legacyArchive = unzipSync(new Uint8Array(await epubEdition(legacy, style).arrayBuffer()));
  assert.equal(xml(strFromU8(legacyArchive['Book/package.opf'])).querySelectorAll('item[properties="cover-image"]').length, 1);
  assert(!strFromU8(legacyArchive['Book/nav.xhtml']).includes('<a epub:type="toc"'));
  const wordModel={...edition,sections:[{...rich,html:rich.html.replace(/<img[^>]*>/g,'')}]};
  const pkg=unzipSync(new Uint8Array(await (await wordEdition(wordModel,style)).arrayBuffer()));
  const settings=xml(strFromU8(pkg['word/settings.xml']));
  assert.equal(settings.getElementsByTagName('w:mirrorMargins').length,1);
  const wordDoc=xml(strFromU8(pkg['word/document.xml']));
  const paragraphs=Array.from(wordDoc.getElementsByTagName('w:p'));
  assert(paragraphs.some(p=>p.textContent==='First quote.'));
  assert(paragraphs.some(p=>p.textContent==='Second quote.'));
  const verse=paragraphs.find(p=>p.textContent.includes('Second line'));
  assert.equal(verse.getElementsByTagName('w:br').length,1);
  const styleName=p=>p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val');
  assert.equal(styleName(paragraphs.find(p=>p.textContent==='Subsection')),'Heading3');
  const gap=p=>p.getElementsByTagName('w:spacing')[0]?.getAttribute('w:after');
  assert.equal(gap(paragraphs.find(p=>p.textContent===rich.title)),String(Math.round(style.size*20*style.chapterGap)));
}
// Rich-text boundaries, editable table structure, and real list counters must survive export.
{
  const html='<p>“Žu<em>ti</em> čamac prelazi prag danas.”</p>'+
    '<ol start="7"><li>First route</li><li value="12"><p>Detour</p><ul><li>Nested path</li></ul><p>After the turn</p></li><li>Final route</li></ol>'+
    '<figure><p>First plate</p><figcaption>Caption below</figcaption></figure>'+
    '<figure><figcaption>Caption above</figcaption><p>Second plate</p></figure><p>Following text</p>'+
    '<table data-editor-table-borderless="true" style="width:68%; table-layout:fixed; margin-left:auto; margin-right:auto"><thead><tr><th>Route</th><th>Place</th><th>Record</th></tr></thead><tbody>'+
    '<tr><td rowspan="2">Pair</td><td colspan="2" style="text-align:right; vertical-align:bottom">A <em>careful</em> record</td></tr><tr><td>East</td><td>West</td></tr></tbody></table>';
  const passage={...book().sections.binder[0],content:html};
  const openingStyle={...style,initial:'Drop cap',smallCaps:true};
  const edition=publication({...book(),sections:{binder:[passage]}},openingStyle);
  const rich=edition.sections.find(section=>section.kind==='chapter');
  const preview=new JSDOM(rich.html).window.document;
  assert.equal(Array.from(preview.querySelectorAll('.lead'),span=>span.textContent).join(''),'“Žuti čamac prelazi prag');
  assert.equal(preview.querySelector('ol li[value]')?.value,12);
  assert.equal(preview.querySelector('table')?.style.width,'68%');
  assert.equal(preview.querySelector('table')?.style.display,'table');
  assert.equal(preview.querySelector('table')?.getAttribute('data-editor-table-borderless'),'true');
  assert.equal(preview.querySelector('td[colspan]')?.style.verticalAlign,'bottom');
  const pkg=unzipSync(new Uint8Array(await (await wordEdition(edition,openingStyle)).arrayBuffer()));
  const word=xml(strFromU8(pkg['word/document.xml'])),numbers=xml(strFromU8(pkg['word/numbering.xml']));
  const tags=(node,name)=>Array.from(node.getElementsByTagName('w:'+name));
  const paragraphs=tags(word,'p');
  const paragraph=text=>paragraphs.find(p=>p.textContent===text);
  assert(paragraph('“Ž'));
  const keepsNext=text=>tags(paragraph(text),'keepNext').some(flag=>flag.getAttribute('w:val')!=='false');
  assert(keepsNext('First plate'));assert(keepsNext('Caption above'));
  assert(!keepsNext('Caption below'));assert(!keepsNext('Second plate'));assert(!keepsNext('Following text'));
  const cell=tags(word,'tc').find(c=>c.textContent==='A careful record');
  assert.equal(tags(cell,'p').length,1);assert.equal(tags(cell,'i').length,1);
  assert.equal(tags(cell,'jc')[0]?.getAttribute('w:val'),'right');
  assert.equal(tags(cell,'vAlign')[0]?.getAttribute('w:val'),'bottom');
  const properties=tags(word,'tblPr')[0];
  assert.equal(tags(properties,'jc')[0]?.getAttribute('w:val'),'center');
  assert.equal(tags(properties,'tblLayout')[0]?.getAttribute('w:type'),'fixed');
  assert.equal(tags(properties,'tblW')[0]?.getAttribute('w:w'),'3400');
  assert.deepEqual(tags(word,'vMerge').map(e=>e.getAttribute('w:val')),['restart','continue']);
  assert(tags(word,'gridSpan').some(e=>e.getAttribute('w:val')==='2'));
  assert(tags(word,'tblHeader').some(e=>e.getAttribute('w:val')!=='false'));
  const numId=text=>tags(paragraph(text),'numId')[0].getAttribute('w:val');
  const start=text=>tags(tags(numbers,'num').find(n=>n.getAttribute('w:numId')===numId(text)),'startOverride')[0].getAttribute('w:val');
  assert.equal(start('First route'),'7');assert.equal(start('Detour'),'12');
  assert.equal(numId('Detour'),numId('Final route'));
  assert(paragraphs.indexOf(paragraph('Nested path'))<paragraphs.indexOf(paragraph('After the turn')));
}
// The editor can store semantic marks as CSS while leaving typography to the edition.
{
  const content='<p>Before <span style="font-weight:700;font-style:italic;text-decoration:underline line-through;font-size:99px;color:#ab54bf">Žuti oblak</span> '+
    '<a href="https://example.com" style="text-decoration-line:underline">a link</a> H<span style="vertical-align:sub">2</span>O and x<span style="vertical-align:super">3</span>.</p>';
  const passage={...book().sections.binder[0],content};
  const edition=publication({...book(),sections:{binder:[passage]}},style);
  const chapter=edition.sections.find(section=>section.kind==='chapter');
  const preview=new JSDOM(chapter.html).window.document;
  assert.equal(preview.querySelector('strong em u s').textContent,'Žuti oblak');
  assert.equal(preview.querySelector('a u').textContent,'a link');
  assert.equal(preview.querySelector('sub').textContent,'2');
  assert.equal(preview.querySelector('sup').textContent,'3');
  assert.equal(preview.querySelector('[style]'),null);
  const packed=unzipSync(new Uint8Array(await (await wordEdition(edition,style)).arrayBuffer()));
  const doc=xml(strFromU8(packed['word/document.xml']));
  assert(doc.getElementsByTagName('w:u').length);
  assert(doc.getElementsByTagName('w:strike').length);
  assert.deepEqual(Array.from(doc.getElementsByTagName('w:vertAlign'),mark=>mark.getAttribute('w:val')),['subscript','superscript']);
  assert.equal(passage.content,content);
}
const {stepWorkspaceHistory}=await import('../src/lib/kachamak/store.ts');
const {setHistoryOwner}=await import('../src/lib/kachamak/workspace-history.ts');
setHistoryOwner('publish-test');
const bookId=book().id;
const install=()=>state().installPublishStyles(bookId);
// Upgrade the six-preset library without overwriting a customized, linked original.
const previousFolder=state().addNode('publish',null,'folder','House styles');
const previousBriar=state().addNode('publish',previousFolder,{bookStyle:{...style,size:17}},'Briar');
useKachamak.setState({novels:[{...book(),publishStylesInstalled:true}]});
install();
const archived=book().sections.publish.find(n=>n.id===previousFolder);
assert.equal(archived.title,'Previous house styles');
assert.equal(archived.children[0].id,previousBriar);
assert.equal(archived.children[0].bookStyle.size,17);
assert.equal(book().publishStyleCatalogVersion,houseStyleCatalogVersion);
const house=()=>book().sections.publish.find(node=>node.title==='House styles');
const presetIds=house().children.map(node=>node.id);
const {refreshHouseStyles}=await import('../src/lib/kachamak/house-styles.ts');
const existingPresets=project=>project.sections.publish[0].children.filter(node=>node.bookStyle?.sampleGenre!=='Textbook');
const literary=house().children[0];
const legacy={...baseStyle,sampleGenre:'Literary Fiction',bodyFont:'Palatino Linotype',headingFont:'Palatino Linotype',
  size:11.5,leading:1.4,headingSize:23,numbering:'Roman',sink:12,divider:'Diamonds',
  chapterGap:1.65,ornament:'None',indent:1.2,top:19,bottom:22,inner:23,outer:18,
  ink:'#211f1c',heading:'#292622',accent:'#544b40',pages:['Title page','Copyright','Contents']};
const legacyBook={...book(),publishStyleCatalogVersion:3,sections:{...book().sections,
  publish:[{...house(),children:[{...literary,bookStyle:legacy},house().children[1]]}]}};
const refreshed=refreshHouseStyles(legacyBook);
assert.equal(refreshed.sections.publish[0].children[0].id,literary.id);
assert.deepEqual(refreshed.sections.publish[0].children[0].bookStyle,literary.bookStyle);
assert.equal(refreshed.sections.publish[0].children[1],house().children[1]);
assert.equal(refreshHouseStyles(refreshed),refreshed);
const customized=structuredClone(legacyBook);
customized.sections.publish[0].children[0].bookStyle.size=15;
assert.equal(refreshHouseStyles(customized).sections.publish[0].children[0].bookStyle.size,15);
const fantasy=house().children[1];
const oldFantasy={...legacy,sampleGenre:'Fantasy',trim:'5.5 × 8.5 in',headingFont:'Georgia',size:11,
  headingSize:26,ornament:'Fleuron',initial:'Drop cap',recto:true,heading:'#2e392d',accent:'#495941'};
const oldFantasyNode={...fantasy,links:[literary.id],bookStyle:oldFantasy};
const fantasyBook={...legacyBook,publishStyleCatalogVersion:4,sections:{...legacyBook.sections,
  publish:[{...house(),children:[legacyBook.sections.publish[0].children[0],oldFantasyNode]}]}};
const fantasyUpgrade=refreshHouseStyles(fantasyBook);
assert.equal(fantasyUpgrade.sections.publish[0].children[0],fantasyBook.sections.publish[0].children[0],
  'The Fantasy update does not reapply the previous Literary Fiction update');
assert.deepEqual(fantasyUpgrade.sections.publish[0].children[1],{...oldFantasyNode,bookStyle:fantasy.bookStyle});
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[fantasyBook]},88).novels,[fantasyUpgrade]);
const editedFantasy=structuredClone(fantasyBook);
editedFantasy.sections.publish[0].children[1].bookStyle.chapterGap=2.4;
assert.equal(refreshHouseStyles(editedFantasy).sections.publish[0].children[1].bookStyle.chapterGap,2.4);
assert.deepEqual([fantasy.bookStyle.trim,fantasy.bookStyle.bodyFont,fantasy.bookStyle.headingFont,fantasy.bookStyle.size,fantasy.bookStyle.headingSize,fantasy.bookStyle.recto],
  ['6 × 9 in','Source Serif 4','Cormorant Garamond',11.5,26,true]);
const fantasyHtml=htmlEdition(publication(book(),fantasy.bookStyle),fantasy.bookStyle);
assert.ok(fantasyHtml.includes('.scene+p{text-indent:0}')&&fantasyHtml.includes('float:left;font-size:3em'));
const science=house().children[2];
const oldScience={...legacy,sampleGenre:'Science Fiction',trim:'5.5 × 8.5 in',bodyFont:'Cambria',headingFont:'Arial',
  size:11,leading:1.35,headingSize:25,numbering:'Arabic',chapterAlign:'left',ornament:'Rule',divider:'Rule',sink:5,accent:'#405967'};
const oldScienceNode={...science,links:[fantasy.id],bookStyle:oldScience};
const scienceBook={...fantasyBook,publishStyleCatalogVersion:5,sections:{...fantasyBook.sections,
  publish:[{...house(),children:[...fantasyBook.sections.publish[0].children,oldScienceNode]}]}};
const scienceUpgrade=refreshHouseStyles(scienceBook);
assert.equal(scienceUpgrade.sections.publish[0].children[1],oldFantasyNode,
  'The Science Fiction update does not reapply the previous Fantasy update');
assert.deepEqual(scienceUpgrade.sections.publish[0].children[2],{...oldScienceNode,bookStyle:science.bookStyle});
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[scienceBook]},89).novels,[scienceUpgrade]);
const editedScience=structuredClone(scienceBook);
editedScience.sections.publish[0].children[2].bookStyle.copyright='A custom copyright page';
assert.equal(refreshHouseStyles(editedScience).sections.publish[0].children[2].bookStyle.copyright,'A custom copyright page');
assert.deepEqual([science.bookStyle.trim,science.bookStyle.bodyFont,science.bookStyle.headingFont,science.bookStyle.size,science.bookStyle.headingSize,science.bookStyle.recto],
  ['5.5 × 8.5 in','EB Garamond','Source Sans 3',11.5,24,false]);
const scienceHtml=htmlEdition(publication(book(),science.bookStyle),science.bookStyle);
assert.ok(scienceHtml.includes('.scene+p{text-indent:0}')&&scienceHtml.includes('article.chapter{break-before:page}'));
assert.deepEqual([literary.bookStyle.bodyFont,literary.bookStyle.headingFont,literary.bookStyle.size,literary.bookStyle.leading],
  ['EB Garamond','EB Garamond',12,1.35]);
assert.deepEqual([literary.bookStyle.inner,literary.bookStyle.outer,literary.bookStyle.top,literary.bookStyle.bottom],[23,18,19,22]);
const previousFonts=(style)=>({...style,bodyFont:'EB Garamond',headingFont:'EB Garamond'});
const stockFantasy={...fantasy,links:[literary.id],bookStyle:previousFonts(fantasy.bookStyle)};
const stockScience={...science,bookStyle:previousFonts(science.bookStyle)};
const customScience={...stockScience,id:'custom-science',bookStyle:{...stockScience.bookStyle,headingSize:27}};
const previousCatalog={...scienceBook,publishStyleCatalogVersion:6,sections:{...scienceBook.sections,publish:[
  {...house(),children:[literary,stockFantasy,stockScience,customScience]},
]}};
const currentCatalog=refreshHouseStyles(previousCatalog);
assert.deepEqual(existingPresets(currentCatalog),[
  literary,{...stockFantasy,bookStyle:fantasy.bookStyle},{...stockScience,bookStyle:science.bookStyle},customScience,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[previousCatalog]},90).novels,[currentCatalog]);
assert.equal(refreshHouseStyles(currentCatalog),currentCatalog);
const mystery=house().children[3];
const legacyMystery={...legacy,sampleGenre:'Mystery',trim:'5.25 × 8 in',bodyFont:'Georgia',headingFont:'Cambria',
  size:11,leading:1.35,headingSize:22,numbering:'Arabic',sink:6,indent:1,outer:15};
const stockMystery={...mystery,bookStyle:legacyMystery,links:[literary.id]};
const editedMystery={...stockMystery,id:'edited-mystery',bookStyle:{...legacyMystery,leading:1.45}};
const catalogV7={...currentCatalog,publishStyleCatalogVersion:7,sections:{...currentCatalog.sections,
  publish:[{...house(),children:[literary,fantasy,science,stockMystery,editedMystery]}]
}};
const mysteryUpgrade=refreshHouseStyles(catalogV7);
assert.deepEqual(existingPresets(mysteryUpgrade),[
  literary,fantasy,science,{...stockMystery,bookStyle:mystery.bookStyle},editedMystery,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV7]},91).novels,[mysteryUpgrade]);
assert.equal(refreshHouseStyles(mysteryUpgrade),mysteryUpgrade);
const mysteryStyle=mystery.bookStyle;
assert.deepEqual([mysteryStyle.trim,mysteryStyle.bodyFont,mysteryStyle.headingFont,mysteryStyle.size,mysteryStyle.leading,mysteryStyle.headingSize],
  ['5.25 × 8 in','Source Serif 4','Source Serif 4',11.5,1.32,23]);
assert.deepEqual([mysteryStyle.inner,mysteryStyle.outer,mysteryStyle.top,mysteryStyle.bottom],[23,16,18,30]);
assert.deepEqual(mysteryStyle.pages,['Title page','Copyright']);
const mysteryHtml=htmlEdition(publication(book(),mysteryStyle),mysteryStyle);
assert.ok(mysteryHtml.includes('.scene+p{text-indent:0}')&&mysteryHtml.includes('article.chapter{break-before:page}'));
const thriller=house().children[4];
const legacyThriller={...legacyMystery,sampleGenre:'Thriller',bodyFont:'Cambria',headingFont:'Arial',
  headingSize:25,chapterAlign:'left',sink:3,chapterGap:1,leading:1.3,divider:'Stars'};
const stockThriller={...thriller,bookStyle:legacyThriller,links:[mystery.id]};
const customThriller={...stockThriller,id:'custom-thriller',bookStyle:{...legacyThriller,headingFont:'Georgia'}};
const catalogV8={...mysteryUpgrade,publishStyleCatalogVersion:8,sections:{...mysteryUpgrade.sections,
  publish:[{...house(),children:[mystery,stockThriller,customThriller]}]
}};
const thrillerUpgrade=refreshHouseStyles(catalogV8);
assert.deepEqual(existingPresets(thrillerUpgrade),[
  mystery,{...stockThriller,bookStyle:thriller.bookStyle},customThriller,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV8]},92).novels,[thrillerUpgrade]);
assert.equal(refreshHouseStyles(thrillerUpgrade),thrillerUpgrade);
const thrillerStyle=thriller.bookStyle;
assert.deepEqual([thrillerStyle.trim,thrillerStyle.bodyFont,thrillerStyle.headingFont,thrillerStyle.size,thrillerStyle.leading,thrillerStyle.headingSize],
  ['5.25 × 8 in','Tinos','Source Sans 3',11.5,1.32,22]);
assert.deepEqual([thrillerStyle.numbering,thrillerStyle.chapterAlign,thrillerStyle.divider,thrillerStyle.recto],['Arabic','left','Rule',false]);
assert.deepEqual(thrillerStyle.pages,['Title page','Copyright']);
const thrillerHtml=htmlEdition(publication(book(),thrillerStyle),thrillerStyle);
assert.ok(thrillerHtml.includes('.scene+p{text-indent:0}')&&thrillerHtml.includes('article.chapter{break-before:page}'));
const suspense=house().children[5];
const legacySuspense={...legacyMystery,sampleGenre:'Suspense',headingFont:'Trebuchet MS',headingSize:21,
  leading:1.4,sink:10,chapterGap:2,divider:'Rule',indent:1.2,outer:16};
const stockSuspense={...suspense,bookStyle:legacySuspense,links:[thriller.id]};
const customSuspense={...stockSuspense,id:'custom-suspense',bookStyle:{...legacySuspense,chapterGap:2.5}};
const catalogV9={...thrillerUpgrade,publishStyleCatalogVersion:9,sections:{...thrillerUpgrade.sections,
  publish:[{...house(),children:[thriller,stockSuspense,customSuspense]}]
}};
const suspenseUpgrade=refreshHouseStyles(catalogV9);
assert.deepEqual(existingPresets(suspenseUpgrade),[
  thriller,{...stockSuspense,bookStyle:suspense.bookStyle},customSuspense,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV9]},93).novels,[suspenseUpgrade]);
assert.equal(refreshHouseStyles(suspenseUpgrade),suspenseUpgrade);
const suspenseStyle=suspense.bookStyle;
assert.deepEqual([suspenseStyle.trim,suspenseStyle.bodyFont,suspenseStyle.headingFont,suspenseStyle.size,suspenseStyle.leading,suspenseStyle.headingSize],
  ['5.25 × 8 in','EB Garamond','EB Garamond',12,1.3,22]);
assert.deepEqual([suspenseStyle.chapterAlign,suspenseStyle.sink,suspenseStyle.smallCaps,suspenseStyle.divider,suspenseStyle.recto],
  ['center',15,true,'None',false]);
assert.deepEqual(suspenseStyle.pages,['Title page','Copyright']);
const suspenseHtml=htmlEdition(publication(book(),suspenseStyle),suspenseStyle);
assert.ok(suspenseHtml.includes('.lead{font-variant:small-caps}')&&suspenseHtml.includes('.scene+p{text-indent:0}')&&
  suspenseHtml.includes('article.chapter{break-before:page}'));
const horror=house().children[6];
const legacyHorror={...legacyMystery,sampleGenre:'Horror',trim:'5.5 × 8.5 in',headingFont:'Times New Roman',
  headingSize:28,numbering:'Roman',sink:15,chapterGap:2.25,divider:'None',dividerGap:1.8,indent:1.2,outer:18,
  heading:'#281f20',accent:'#544245'};
const stockHorror={...horror,bookStyle:legacyHorror,links:[suspense.id]};
const customHorror={...stockHorror,id:'custom-horror',bookStyle:{...legacyHorror,headingSize:29}};
const catalogV10={...suspenseUpgrade,publishStyleCatalogVersion:10,sections:{...suspenseUpgrade.sections,
  publish:[{...house(),children:[suspense,stockHorror,customHorror]}]
}};
const horrorUpgrade=refreshHouseStyles(catalogV10);
assert.deepEqual(existingPresets(horrorUpgrade),[
  suspense,{...stockHorror,bookStyle:horror.bookStyle},customHorror,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV10]},94).novels,[horrorUpgrade]);
assert.equal(refreshHouseStyles(horrorUpgrade),horrorUpgrade);
const horrorStyle=horror.bookStyle;
assert.deepEqual([horrorStyle.trim,horrorStyle.bodyFont,horrorStyle.headingFont,horrorStyle.size,horrorStyle.leading,horrorStyle.headingSize],
  ['5.5 × 8.5 in','Alegreya','IBM Plex Mono',11.5,1.36,21]);
assert.deepEqual([horrorStyle.numbering,horrorStyle.chapterAlign,horrorStyle.divider,horrorStyle.recto],['Roman','left','None',false]);
assert.deepEqual(horrorStyle.pages,['Title page','Copyright']);
const horrorHtml=htmlEdition(publication(book(),horrorStyle),horrorStyle);
assert.ok(horrorHtml.includes('.scene+p{text-indent:0}')&&horrorHtml.includes('article.chapter{break-before:page}'));
const romance=house().children[7];
const legacyRomance={...legacyMystery,sampleGenre:'Romance',trim:'5 × 8 in',bodyFont:'Palatino Linotype',headingFont:'Georgia',
  headingSize:23,leading:1.4,indent:1.2,sink:8,ornament:'Fleuron',divider:'Fleuron',accent:'#70505b'};
const stockRomance={...romance,bookStyle:legacyRomance,links:[horror.id]};
const customRomance={...stockRomance,id:'custom-romance',bookStyle:{...legacyRomance,headingFont:'Cambria'}};
const catalogV11={...horrorUpgrade,publishStyleCatalogVersion:11,sections:{...horrorUpgrade.sections,
  publish:[{...house(),children:[horror,stockRomance,customRomance]}]
}};
const romanceUpgrade=refreshHouseStyles(catalogV11);
assert.deepEqual(existingPresets(romanceUpgrade),[
  horror,{...stockRomance,bookStyle:romance.bookStyle},customRomance,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV11]},95).novels,[romanceUpgrade]);
assert.equal(refreshHouseStyles(romanceUpgrade),romanceUpgrade);
const romanceStyle=romance.bookStyle;
assert.deepEqual([romanceStyle.trim,romanceStyle.bodyFont,romanceStyle.headingFont,romanceStyle.size,romanceStyle.leading,romanceStyle.headingSize],
  ['5 × 8 in','EB Garamond','Nunito',11.5,1.36,21]);
assert.deepEqual([romanceStyle.chapterAlign,romanceStyle.ornament,romanceStyle.initial,romanceStyle.divider,romanceStyle.recto],
  ['center','Fleuron','Drop cap','Fleuron',false]);
assert.deepEqual(romanceStyle.pages,['Title page','Copyright']);
const romanceHtml=htmlEdition(publication(book(),romanceStyle),romanceStyle);
assert.ok(romanceHtml.includes('.scene+p{text-indent:0}')&&romanceHtml.includes('float:left;font-size:3em')&&
  romanceHtml.includes('article.chapter{break-before:page}'));
const adventure=house().children[8];
const legacyAdventure={...legacyMystery,sampleGenre:'Adventure',trim:'5.5 × 8.5 in',headingFont:'Trebuchet MS',
  headingSize:25,chapterAlign:'left',chapterGap:1.15,sink:5,ornament:'Rule',indent:1.2,outer:18};
const stockAdventure={...adventure,bookStyle:legacyAdventure,links:[romance.id]};
const customAdventure={...stockAdventure,id:'custom-adventure',bookStyle:{...legacyAdventure,headingSize:26}};
const catalogV12={...romanceUpgrade,publishStyleCatalogVersion:12,sections:{...romanceUpgrade.sections,
  publish:[{...house(),children:[romance,stockAdventure,customAdventure]}]
}};
const adventureUpgrade=refreshHouseStyles(catalogV12);
assert.deepEqual(existingPresets(adventureUpgrade),[
  romance,{...stockAdventure,bookStyle:adventure.bookStyle},customAdventure,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV12]},96).novels,[adventureUpgrade]);
assert.equal(refreshHouseStyles(adventureUpgrade),adventureUpgrade);
const adventureStyle=adventure.bookStyle;
assert.deepEqual([adventureStyle.trim,adventureStyle.bodyFont,adventureStyle.headingFont,adventureStyle.size,adventureStyle.leading,adventureStyle.headingSize],
  ['5.5 × 8.5 in','EB Garamond','Cormorant Garamond',12,1.33,23]);
assert.deepEqual([adventureStyle.numbering,adventureStyle.chapterAlign,adventureStyle.ornament,adventureStyle.divider,adventureStyle.recto],
  ['Roman','center','Rule','Diamonds',false]);
assert.deepEqual(adventureStyle.pages,['Title page','Copyright']);
const adventureHtml=htmlEdition(publication(book(),adventureStyle),adventureStyle);
assert.ok(adventureHtml.includes('.scene+p{text-indent:0}')&&adventureHtml.includes('article.chapter{break-before:page}'));
const historical=house().children[9];
const legacyHistorical={...legacyMystery,sampleGenre:'Historical Fiction',trim:'6 × 9 in',
  bodyFont:'Palatino Linotype',headingFont:'Times New Roman',size:11.5,leading:1.4,headingSize:25,
  numbering:'Roman',ornament:'Fleuron',divider:'Stars',smallCaps:true,recto:true,sink:11,indent:1.2,inner:25,outer:20};
const stockHistorical={...historical,bookStyle:legacyHistorical,links:[adventure.id]};
const customHistorical={...stockHistorical,id:'custom-historical',bookStyle:{...legacyHistorical,headingSize:26}};
const catalogV13={...adventureUpgrade,publishStyleCatalogVersion:13,sections:{...adventureUpgrade.sections,
  publish:[{...house(),children:[adventure,stockHistorical,customHistorical]}]
}};
const historicalUpgrade=refreshHouseStyles(catalogV13);
assert.deepEqual(existingPresets(historicalUpgrade),[
  adventure,{...stockHistorical,bookStyle:historical.bookStyle},customHistorical,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV13]},97).novels,[historicalUpgrade]);
assert.equal(refreshHouseStyles(historicalUpgrade),historicalUpgrade);
const historicalStyle=historical.bookStyle;
assert.deepEqual([historicalStyle.trim,historicalStyle.bodyFont,historicalStyle.headingFont,historicalStyle.size,historicalStyle.leading,historicalStyle.headingSize],
  ['6 × 9 in','EB Garamond','Forum',12,1.33,24]);
assert.deepEqual([historicalStyle.numbering,historicalStyle.chapterAlign,historicalStyle.divider,historicalStyle.inner,historicalStyle.outer,historicalStyle.bottom],
  ['Roman','center','Diamonds',25,20,30]);
assert.deepEqual(historicalStyle.pages,['Title page','Copyright']);
const historicalHtml=htmlEdition(publication(book(),historicalStyle),historicalStyle);
assert.ok(historicalHtml.includes('.lead{font-variant:small-caps}')&&historicalHtml.includes('.scene+p{text-indent:0}')&&
  historicalHtml.includes('article.chapter{break-before:right}'));
const shortStories=house().children[10];
const legacyShortStories={...legacy,sampleGenre:'Short Stories',trim:'5.5 × 8.5 in',bodyFont:'Georgia',
  headingFont:'Georgia',size:11,leading:1.35,headingSize:22,numbering:'None',sink:8,chapterGap:1.8};
const stockShortStories={...shortStories,bookStyle:legacyShortStories,links:[historical.id]};
const customShortStories={...stockShortStories,id:'custom-short-stories',bookStyle:{...legacyShortStories,chapterAlign:'left'}};
const catalogV14={...historicalUpgrade,publishStyleCatalogVersion:14,sections:{...historicalUpgrade.sections,
  publish:[{...house(),children:[historical,stockShortStories,customShortStories]}]
}};
const shortStoriesUpgrade=refreshHouseStyles(catalogV14);
assert.deepEqual(existingPresets(shortStoriesUpgrade),[
  historical,{...stockShortStories,bookStyle:shortStories.bookStyle},customShortStories,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV14]},98).novels,[shortStoriesUpgrade]);
assert.equal(refreshHouseStyles(shortStoriesUpgrade),shortStoriesUpgrade);
const shortStoriesStyle=shortStories.bookStyle;
assert.deepEqual([shortStoriesStyle.trim,shortStoriesStyle.bodyFont,shortStoriesStyle.headingFont,shortStoriesStyle.size,shortStoriesStyle.leading,shortStoriesStyle.headingSize],
  ['5.5 × 8.5 in','Source Serif 4','Oswald',11.5,1.36,22]);
assert.deepEqual([shortStoriesStyle.numbering,shortStoriesStyle.chapterAlign,shortStoriesStyle.divider,shortStoriesStyle.folios,shortStoriesStyle.running],
  ['None','center','Diamonds',true,false]);
const shortStoriesEdition=publication(book(),shortStoriesStyle);
assert.deepEqual(shortStoriesEdition.sections.slice(0,3).map(section=>section.id),['matter-title-page','matter-copyright','matter-contents']);
const storyEntries=shortStoriesEdition.sections.filter(section=>section.kind==='chapter');
assert.ok(storyEntries.length>0);
for(const entry of storyEntries){
  assert.ok(shortStoriesEdition.sections[2].html.includes('href="#'+entry.id+'"'));
  assert.ok(!entry.html.includes('class="number"'));
}
const shortStoriesHtml=htmlEdition(shortStoriesEdition,shortStoriesStyle);
assert.ok(shortStoriesHtml.includes('.scene+p{text-indent:0}')&&shortStoriesHtml.includes('article.chapter{break-before:page}'));
const poetryNode=house().children[11];
const legacyPoetry={...legacy,sampleGenre:'Poetry',trim:'5.5 × 8.5 in',
  size:12,leading:1.4,headingSize:18,indent:0,align:'left',hyphens:false,
  chapterAlign:'left',numbering:'None',sink:5,chapterGap:2,running:false,divider:'None',
  top:23,bottom:24,inner:22,outer:17};
const stockPoetry={...poetryNode,bookStyle:legacyPoetry,links:[shortStories.id]};
const customPoetry={...stockPoetry,id:'custom-poetry',bookStyle:{...legacyPoetry,headingSize:19}};
const catalogV15={...shortStoriesUpgrade,publishStyleCatalogVersion:15,sections:{...shortStoriesUpgrade.sections,
  publish:[{...house(),children:[shortStories,stockPoetry,customPoetry]}]
}};
const poetryUpgrade=refreshHouseStyles(catalogV15);
assert.deepEqual(existingPresets(poetryUpgrade),[
  shortStories,{...stockPoetry,bookStyle:poetryNode.bookStyle},customPoetry,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV15]},99).novels,[poetryUpgrade]);
assert.equal(refreshHouseStyles(poetryUpgrade),poetryUpgrade);
const poetryStyle=poetryNode.bookStyle;
assert.deepEqual([poetryStyle.trim,poetryStyle.bodyFont,poetryStyle.headingFont,poetryStyle.size,poetryStyle.leading,poetryStyle.headingSize],
  ['5.5 × 8.5 in','EB Garamond','EB Garamond',11.5,1.32,17]);
assert.deepEqual([poetryStyle.chapterItalic,poetryStyle.chapterAlign,poetryStyle.numbering,poetryStyle.divider,poetryStyle.recto],
  [true,'left','None','None',false]);
const poem={...book().sections.binder[0],id:'poem-1',title:'Low tide in Čačak',
  content:'<p>Even the tide was slow.<br>    A bell rang twice.</p><pre>Први стих\nДруги стих</pre><p><br></p><p>A line by itself.</p><p>Another separate line.</p>'};
const poetryBook={...book(),sections:{...book().sections,binder:[poem]},publishManuscript:undefined};
const poetryEdition=publication(poetryBook,poetryStyle);
const poetryBody=poetryEdition.sections.find(section=>section.kind==='chapter').html;
assert.match(poetryBody,/<p class="verse">Even the tide was slow\.<br>    A bell rang twice\.<\/p><pre class="stanza-gap">Први стих\nДруги стих<\/pre><p><br><\/p>/);
assert.match(poetryBody,/<p class="opening"><span class="lead">A line by itself\.<\/span><\/p><p>Another separate line\.<\/p>/);
const poetryHtml=htmlEdition(poetryEdition,poetryStyle);
assert.match(poetryHtml,/chapter-head h1\{[^}]*font-style:italic;font-weight:400/);
assert.match(poetryHtml,/article\.chapter \.stanza-gap\{margin-top:1\.32em\}/);
assert.ok(!publication(poetryBook,shortStoriesStyle).sections.find(section=>section.kind==='chapter').html.includes('class="verse"'));
const poetryEpub=unzipSync(new Uint8Array(await epubEdition(poetryEdition,poetryStyle).arrayBuffer()));
const poemXhtml=strFromU8(poetryEpub['Book/section-4.xhtml']);
assert.match(poemXhtml,/class="verse"/);
assert.match(poemXhtml,/A bell rang twice\./);
assert.match(strFromU8(poetryEpub['Book/style.css']),/white-space:pre-wrap/);
const poetryWord=unzipSync(new Uint8Array(await (await wordEdition(poetryEdition,poetryStyle)).arrayBuffer()));
const wordPoem=xml(strFromU8(poetryWord['word/document.xml']));
const poemParagraphs=[...wordPoem.getElementsByTagName('w:p')];
const wordTitle=poemParagraphs.find(p=>p.textContent==='Low tide in Čačak'&&p.getElementsByTagName('w:i').length);
assert.ok(wordTitle);
const wordStanza=poemParagraphs.find(p=>p.textContent.includes('Други стих'));
assert.equal(wordStanza.getElementsByTagName('w:br').length,1);
assert.equal(wordStanza.getElementsByTagName('w:spacing')[0].getAttribute('w:before'),String(Math.round(11.5*20*1.32)));
assert.equal(wordStanza.getElementsByTagName('w:widowControl').length,1);
assert.equal(wordStanza.nextElementSibling.getElementsByTagName('w:br').length,0);
const comicsNode=house().children[12];
const legacyComics={...legacy,sampleGenre:'Comics',trim:'6.625 × 10.25 in',bodyFont:'Arial',headingFont:'Arial',
  size:10.5,leading:1.25,headingSize:18,align:'left',indent:0,paragraphGap:.35,hyphens:false,
  numbering:'None',chapterAlign:'left',sink:0,chapterGap:.45,divider:'None',dividerGap:.5,
  running:false,folios:false,top:13,bottom:15,outer:13,inner:18,pages:['Title page','Copyright']};
const stockComics={...comicsNode,bookStyle:legacyComics,links:[poetryNode.id]};
const customComics={...stockComics,id:'custom-comics',bookStyle:{...legacyComics,headingSize:22}};
const catalogV16={...poetryUpgrade,publishStyleCatalogVersion:16,sections:{...poetryUpgrade.sections,
  publish:[{...house(),children:[poetryNode,stockComics,customComics]}]
}};
const comicsUpgrade=refreshHouseStyles(catalogV16);
assert.deepEqual(existingPresets(comicsUpgrade),[
  poetryNode,{...stockComics,bookStyle:comicsNode.bookStyle},customComics,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV16]},100).novels,[comicsUpgrade]);
assert.equal(refreshHouseStyles(comicsUpgrade),comicsUpgrade);
const comicsStyle=comicsNode.bookStyle;
assert.deepEqual([comicsStyle.trim,comicsStyle.bodyFont,comicsStyle.headingFont,comicsStyle.size,comicsStyle.leading,comicsStyle.headingSize],
  ['6.625 × 10.25 in','Balsamiq Sans','Oswald',8.5,1.2,26]);
const artUrl='data:image/png;base64,iVBORw0KGgo=';
const comicArt='<img src="'+artUrl+'" alt="A lettered comic page">';
const comicBook={...book(),sections:{...book().sections,binder:[
  {...poem,id:'artwork',title:'Original page title',content:'<p>'+comicArt+'</p>'},
  {...poem,id:'mixed',title:'Editorial',content:'<figure>'+comicArt+'<figcaption>The tram left at dawn.</figcaption></figure>'},
  {...poem,id:'multiple',title:'Images with notes',content:comicArt+'<hr>'+comicArt},
]},publishManuscript:undefined};
const comicEdition=publication(comicBook,comicsStyle);
const comicLeaves=comicEdition.sections.filter(section=>section.kind==='chapter');
assert.equal(comicLeaves[0].title,'Original page title');
assert.deepEqual(comicLeaves[0].html,'<figure class="comic-sheet">'+comicArt+'</figure>');
assert.match(comicLeaves[1].html,/<h1>Editorial<\/h1>.*<figcaption>The tram left at dawn\.<\/figcaption>/);
assert.match(comicLeaves[2].html,/<h1>Images with notes<\/h1>/);
assert.match(publication(comicBook,{...comicsStyle,artworkOnlyPages:false}).sections[2].html,/<h1>Original page title<\/h1>/);
const comicHtml=htmlEdition(comicEdition,comicsStyle);
assert.match(comicHtml,/size:168\.275mm 260\.35mm/);
assert.match(comicHtml,/article\.chapter figcaption\{font-style:italic/);
const comicEpub=unzipSync(new Uint8Array(await epubEdition(comicEdition,comicsStyle).arrayBuffer()));
assert.match(strFromU8(comicEpub['Book/section-3.xhtml']),/comic-sheet/);
assert.match(strFromU8(comicEpub['Book/nav.xhtml']),/Original page title/);
assert.deepEqual(comicEpub['Book/image-1.png'],new Uint8Array(Buffer.from(artUrl.split(',')[1],'base64')));
const comicCaptionWord=unzipSync(new Uint8Array(await (await wordEdition({title:'Comic',author:'',lang:'en',
  sections:[{id:'caption',title:'Caption',kind:'chapter',html:'<figure><figcaption>At dawn.</figcaption></figure>'}]},
 comicsStyle)).arrayBuffer()));
const comicCaptionXml=xml(strFromU8(comicCaptionWord['word/document.xml']));
const wordCaption=[...comicCaptionXml.getElementsByTagName('w:p')].find(p=>p.textContent==='At dawn.');
assert.equal(wordCaption.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'17');
assert.equal(wordCaption.getElementsByTagName('w:i').length,1);
const graphicNovelsNode=house().children[13];
const graphicNovelsStyle=graphicNovelsNode.bookStyle;
const legacyGraphicNovels={...legacyComics,sampleGenre:'Graphic Novels',bodyFont:'Cambria',headingFont:'Arial',
  size:11.5,leading:1.35,headingSize:24,folios:true,chapterGap:.85,bottom:18,inner:20,outer:15,
  pages:['Title page','Copyright','Contents']};
const stockGraphicNovels={...graphicNovelsNode,bookStyle:legacyGraphicNovels,links:[comicsNode.id]};
const customGraphicNovels={...stockGraphicNovels,id:'custom-graphic-novels',bookStyle:{...legacyGraphicNovels,headingSize:30}};
const catalogV17={...comicsUpgrade,publishStyleCatalogVersion:17,sections:{...comicsUpgrade.sections,
  publish:[{...house(),children:[comicsNode,stockGraphicNovels,customGraphicNovels]}],
}};
const graphicNovelsUpgrade=refreshHouseStyles(catalogV17);
assert.deepEqual(existingPresets(graphicNovelsUpgrade),[
  comicsNode,{...stockGraphicNovels,bookStyle:graphicNovelsStyle},customGraphicNovels,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV17]},101).novels,[graphicNovelsUpgrade]);
assert.equal(refreshHouseStyles(graphicNovelsUpgrade),graphicNovelsUpgrade);
assert.deepEqual([graphicNovelsStyle.trim,graphicNovelsStyle.bodyFont,graphicNovelsStyle.headingFont,
  graphicNovelsStyle.size,graphicNovelsStyle.leading,graphicNovelsStyle.headingSize],
  ['7 × 10 in','Balsamiq Sans','Source Sans 3',9.5,1.25,27]);
const graphicNovelEdition=publication(comicBook,graphicNovelsStyle);
const graphicNovelHtml=htmlEdition(graphicNovelEdition,graphicNovelsStyle);
assert.match(graphicNovelHtml,/size:177\.8mm 254mm/);
assert.match(graphicNovelHtml,/article\.chapter figcaption\{font-style:italic/);
assert.match(graphicNovelHtml,/figure:not\(\.comic-specimen\):has\(figcaption\) img\{[^}]*max-height:162mm/);
assert.match(graphicNovelHtml,/article#matter-title-page,article#matter-copyright,article#matter-dedication\{page:titleleaf\}/);
assert.match(graphicNovelHtml,/article\.chapter\{break-before:page\}/);
assert.deepEqual(graphicNovelEdition.sections.find(section=>section.kind==='chapter').html,comicLeaves[0].html);
const graphicNovelEpub=unzipSync(new Uint8Array(await epubEdition(graphicNovelEdition,graphicNovelsStyle).arrayBuffer()));
assert.match(strFromU8(graphicNovelEpub['Book/section-4.xhtml']),/comic-sheet/);
assert.match(strFromU8(graphicNovelEpub['Book/nav.xhtml']),/Original page title/);
assert.deepEqual(graphicNovelEpub['Book/image-1.png'],comicEpub['Book/image-1.png']);
const graphicNovelWord=unzipSync(new Uint8Array(await (await wordEdition({title:'Graphic novel',author:'',lang:'en',
  sections:[{id:'caption',title:'Caption',kind:'chapter',html:'<figure><figcaption>At dawn.</figcaption></figure>'}]},
  graphicNovelsStyle)).arrayBuffer()));
const graphicNovelWordXml=xml(strFromU8(graphicNovelWord['word/document.xml']));
const graphicNovelPage=graphicNovelWordXml.getElementsByTagName('w:pgSz')[0];
assert.equal(graphicNovelPage.getAttribute('w:w'),String(7*1440));
assert.equal(graphicNovelPage.getAttribute('w:h'),String(10*1440));
const graphicNovelCaption=[...graphicNovelWordXml.getElementsByTagName('w:p')].find(p=>p.textContent==='At dawn.');
assert.equal(graphicNovelCaption.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'19');
assert.equal(graphicNovelCaption.getElementsByTagName('w:i').length,1);
const childrensNode=house().children[14];
const childStyle=childrensNode.bookStyle;
const legacyChildrens={...legacyComics,sampleGenre:"Children's Books",trim:'8.5 × 8.5 in',
  bodyFont:'Trebuchet MS',headingFont:'Georgia',size:16,leading:1.45,headingSize:28,
  chapterAlign:'center',paragraphGap:.65,chapterGap:.75,top:18,bottom:20,inner:22,outer:18};
const stockChildrens={...childrensNode,bookStyle:legacyChildrens,links:[graphicNovelsNode.id]};
const customChildrens={...stockChildrens,id:'custom-childrens-books',bookStyle:{...legacyChildrens,headingSize:31}};
const catalogV18={...graphicNovelsUpgrade,publishStyleCatalogVersion:18,sections:{...graphicNovelsUpgrade.sections,
  publish:[{...house(),children:[graphicNovelsNode,stockChildrens,customChildrens]}],
}};
const childrensUpgrade=refreshHouseStyles(catalogV18);
assert.deepEqual(existingPresets(childrensUpgrade),[
  graphicNovelsNode,{...stockChildrens,bookStyle:childStyle},customChildrens,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV18]},102).novels,[childrensUpgrade]);
assert.equal(refreshHouseStyles(childrensUpgrade),childrensUpgrade);
assert.deepEqual([childStyle.trim,childStyle.bodyFont,childStyle.headingFont,childStyle.size,childStyle.leading,childStyle.headingSize],
  ['8.5 × 8.5 in','Nunito','Balsamiq Sans',24,1.25,42]);
assert.equal(validBookStyle({...childStyle,size:30}),true);
const illustrationBook={...comicBook,sections:{...comicBook.sections,binder:[
  comicBook.sections.binder[0],
  {...poem,id:'picture-page',title:'Production note',content:'<p>'+comicArt+'</p><p><em>Ćuk</em>.<br>Ћук.</p><p><a href="#note/artwork">Pogledaj sliku</a>.</p>'},
  {...poem,id:'picture-title',title:'Another production note',content:'<h1>Visible story title</h1><p>The end.</p>'},
]}};
const pictureEdition=publication(illustrationBook,childStyle);
assert.deepEqual(pictureEdition.sections.map(s=>s.title),['Title page','Copyright','Original page title','Production note','Another production note']);
assert.match(pictureEdition.sections[2].html,/class="comic-sheet"/);
assert.ok(!pictureEdition.sections[3].html.includes('Production note'));
const storyPage=new JSDOM(pictureEdition.sections[3].html).window.document.body;
assert.equal(storyPage.querySelector('em').textContent,'Ćuk');
assert.equal(storyPage.querySelector('br').parentElement.textContent,'Ćuk.Ћук.');
assert.equal(storyPage.querySelector('a').getAttribute('href'),'#entry-0');
assert.equal(storyPage.firstElementChild.querySelector('img').getAttribute('src'),artUrl);
assert.match(pictureEdition.sections[4].html,/<h1>Visible story title<\/h1>/);
const restoreTitles=publication(illustrationBook,{...childStyle,pictureBookPages:false});
assert.match(restoreTitles.sections[3].html,/<h1>Production note<\/h1>/);
const pictureEpub=unzipSync(new Uint8Array(await epubEdition(pictureEdition,childStyle).arrayBuffer()));
assert.match(strFromU8(pictureEpub['Book/nav.xhtml']),/Production note/);
assert.match(strFromU8(pictureEpub['Book/section-4.xhtml']),/section-3.xhtml#entry-0/);
assert.deepEqual(pictureEpub['Book/image-1.png'],comicEpub['Book/image-1.png']);
const pictureWord=unzipSync(new Uint8Array(await (await wordEdition({
  ...pictureEdition,sections:pictureEdition.sections.slice(0,2).concat(pictureEdition.sections[4]),
},childStyle)).arrayBuffer()));
const pictureXml=xml(strFromU8(pictureWord['word/document.xml']));
const pictureParagraph=(text)=>[...pictureXml.getElementsByTagName('w:p')].find(p=>p.textContent===text);
assert.equal(pictureXml.getElementsByTagName('w:pgSz')[0].getAttribute('w:w'),String(8.5*1440));
assert.equal(pictureXml.getElementsByTagName('w:pgSz')[0].getAttribute('w:h'),String(8.5*1440));
assert.equal(pictureParagraph('The end.').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'48');
assert.equal(pictureParagraph('Visible story title').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'84');
assert.equal(pictureParagraph('Copyright').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'40');
const youngAdultNode=house().children[15];
const youngAdultStyle=youngAdultNode.bookStyle;
const legacyYoungAdult={...legacy,sampleGenre:'Young Adult',trim:'5 × 7 in',bodyFont:'Georgia',
  headingFont:'Trebuchet MS',headingSize:21,leading:1.4,numbering:'Arabic',divider:'Stars',
  indent:1,sink:5,top:15,bottom:18,inner:20,outer:14};
const stockYoungAdult={...youngAdultNode,bookStyle:legacyYoungAdult,links:[childrensNode.id]};
const customYoungAdult={...stockYoungAdult,id:'custom-young-adult',bookStyle:{...legacyYoungAdult,leading:1.55}};
const catalogV19={...childrensUpgrade,publishStyleCatalogVersion:19,sections:{...childrensUpgrade.sections,
  publish:[{...house(),children:[childrensNode,stockYoungAdult,customYoungAdult]}],
}};
const youngAdultUpgrade=refreshHouseStyles(catalogV19);
assert.deepEqual(existingPresets(youngAdultUpgrade),[
  childrensNode,{...stockYoungAdult,bookStyle:youngAdultStyle},customYoungAdult,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV19]},103).novels,[youngAdultUpgrade]);
assert.equal(refreshHouseStyles(youngAdultUpgrade),youngAdultUpgrade);
assert.deepEqual([youngAdultStyle.trim,youngAdultStyle.bodyFont,youngAdultStyle.headingFont,
  youngAdultStyle.size,youngAdultStyle.leading,youngAdultStyle.headingSize],
  ['5.5 × 8.25 in','EB Garamond','Montserrat',11.5,1.32,16]);
const youngAdultBook={...comicBook,sections:{...comicBook.sections,binder:[
  {...poem,id:'opening-night',title:'Opening night',content:'<p>Čačak и Жича.</p><p>Another paragraph.</p><hr><p>После паузе.</p>'},
  {...poem,id:'encore',title:'Encore',content:'<p><a href="#note/opening-night">The first night</a>.</p>'},
]}};
const youngAdultEdition=publication(youngAdultBook,youngAdultStyle);
assert.deepEqual(youngAdultEdition.sections.map(section=>section.title),['Title page','Copyright','Opening night','Encore']);
const youngAdultHtml=htmlEdition(youngAdultEdition,youngAdultStyle);
assert.match(youngAdultHtml,/size:139\.7mm 209\.55mm;margin:18mm 16mm 30mm 23mm/);
assert.match(youngAdultHtml,/\.chapter-head\{text-align:left/);
assert.match(youngAdultHtml,/article\.chapter\{break-before:page\}/);
assert.match(youngAdultHtml,/\.scene\+p\{text-indent:0\}/);
assert.match(youngAdultHtml,/article#matter-title-page,article#matter-copyright,article#matter-dedication\{page:titleleaf\}/);
assert.ok(!youngAdultHtml.includes('<div class="number">'));
const youngAdultEpub=unzipSync(new Uint8Array(await epubEdition(youngAdultEdition,youngAdultStyle).arrayBuffer()));
assert.match(strFromU8(youngAdultEpub['Book/section-4.xhtml']),/section-3.xhtml#entry-0/);
const youngAdultWord=unzipSync(new Uint8Array(await (await wordEdition(youngAdultEdition,youngAdultStyle)).arrayBuffer()));
const youngAdultXml=xml(strFromU8(youngAdultWord['word/document.xml']));
const youngAdultPage=youngAdultXml.getElementsByTagName('w:pgSz')[0];
assert.equal(youngAdultPage.getAttribute('w:w'),String(5.5*1440));
assert.equal(youngAdultPage.getAttribute('w:h'),String(8.25*1440));
const youngAdultTitle=[...youngAdultXml.getElementsByTagName('w:p')].find(p=>p.textContent==='Opening night');
assert.equal(youngAdultTitle.getElementsByTagName('w:rFonts')[0].getAttribute('w:ascii'),'Montserrat');
assert.equal(youngAdultTitle.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'32');
const biographyNode=house().children[16];
const biographyStyle=biographyNode.bookStyle;
const legacyBiography={...legacy,sampleGenre:'Biography',bodyFont:'Cambria',headingFont:'Georgia',
  headingSize:23,size:11.5,leading:1.4,numbering:'Arabic',ornament:'Rule',divider:'Rule',
  sink:8,chapterGap:1.1,recto:true,heading:'#24343b',accent:'#455b64'};
const stockBiography={...biographyNode,bookStyle:legacyBiography,links:[youngAdultNode.id]};
const customBiography={...stockBiography,id:'custom-biography',bookStyle:{...legacyBiography,chapterGap:2.1}};
const catalogV20={...youngAdultUpgrade,publishStyleCatalogVersion:20,sections:{...youngAdultUpgrade.sections,
  publish:[{...house(),children:[youngAdultNode,stockBiography,customBiography]}],
}};
const biographyUpgrade=refreshHouseStyles(catalogV20);
assert.deepEqual(existingPresets(biographyUpgrade),[
  youngAdultNode,{...stockBiography,bookStyle:biographyStyle},customBiography,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV20]},104).novels,[biographyUpgrade]);
assert.equal(refreshHouseStyles(biographyUpgrade),biographyUpgrade);
assert.deepEqual([biographyStyle.trim,biographyStyle.bodyFont,biographyStyle.headingFont,
  biographyStyle.size,biographyStyle.leading,biographyStyle.headingSize,biographyStyle.chapterWeight],
  ['6 × 9 in','EB Garamond','EB Garamond',11,1.32,18,'Regular']);
const biographyBook={...youngAdultBook,sections:{...youngAdultBook.sections,binder:[
  {...youngAdultBook.sections.binder[0],content:'<blockquote>A letter in the archive.</blockquote>'+youngAdultBook.sections.binder[0].content},
  youngAdultBook.sections.binder[1],
]}};
const biographyEdition=publication(biographyBook,biographyStyle);
assert.deepEqual(biographyEdition.sections.map(section=>section.title),['Title page','Copyright','Contents','Opening night','Encore']);
const biographyHtml=htmlEdition(biographyEdition,biographyStyle);
assert.match(biographyHtml,/size:152\.4mm 228\.6mm;margin:29mm 19mm 30mm 24mm/);
assert.match(biographyHtml,/\.chapter-head\{text-align:center/);
assert.match(biographyHtml,/\.chapter-head h1\{[^}]*font-weight:400/);
assert.match(biographyHtml,/blockquote\{font-size:0\.9em;font-style:italic;text-align:left;\}/);
assert.match(biographyHtml,/\.contents[^]*href="#entry-0"/);
assert.match(biographyHtml,/article#matter-title-page,article#matter-copyright,article#matter-dedication,article#matter-contents\{page:titleleaf\}/);
const biographyEpub=unzipSync(new Uint8Array(await epubEdition(biographyEdition,biographyStyle).arrayBuffer()));
assert.match(strFromU8(biographyEpub['Book/section-3.xhtml']),/section-4.xhtml#entry-0/);
const biographyWord=unzipSync(new Uint8Array(await (await wordEdition(biographyEdition,biographyStyle)).arrayBuffer()));
const biographyXml=xml(strFromU8(biographyWord['word/document.xml']));
const sections=[...biographyXml.getElementsByTagName('w:sectPr')];
assert.equal(sections.length,5);
assert.deepEqual(sections.map(s=>s.getElementsByTagName('w:headerReference').length),[0,0,0,1,1]);
assert.deepEqual(sections.map(s=>s.getElementsByTagName('w:footerReference').length),[0,0,0,1,1]);
const biographyParagraph=(text)=>[...biographyXml.getElementsByTagName('w:p')].find(p=>p.textContent===text);
const biographyTitle=[...biographyXml.getElementsByTagName('w:p')].find(p=>
  p.textContent==='Opening night'&&p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val')==='Heading1',
);
assert.equal(biographyTitle.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'36');
assert.ok([...biographyTitle.getElementsByTagName('w:b')].every(b=>b.getAttribute('w:val')==='false'));
assert.equal(biographyParagraph('A letter in the archive.').getElementsByTagName('w:i').length,1);
assert.equal(biographyParagraph('После паузе.').getElementsByTagName('w:ind')[0].getAttribute('w:firstLine'),'0');
const memoirNode=house().children[17];
const memoirStyle=memoirNode.bookStyle;
const legacyMemoir={...legacy,sampleGenre:'Memoir',trim:'5.25 × 8 in',
  headingFont:'Georgia',size:11,headingSize:22,numbering:'None',sink:8,divider:'Fleuron',outer:15};
const stockMemoir={...memoirNode,bookStyle:legacyMemoir,links:[biographyNode.id]};
const customMemoir={...stockMemoir,id:'custom-memoir',bookStyle:{...legacyMemoir,leading:1.5}};
const catalogV21={...biographyUpgrade,publishStyleCatalogVersion:21,sections:{...biographyUpgrade.sections,
  publish:[{...house(),children:[biographyNode,stockMemoir,customMemoir]}],
}};
const memoirUpgrade=refreshHouseStyles(catalogV21);
assert.deepEqual(existingPresets(memoirUpgrade),[
  biographyNode,{...stockMemoir,bookStyle:memoirStyle},customMemoir,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV21]},105).novels,[memoirUpgrade]);
assert.equal(refreshHouseStyles(memoirUpgrade),memoirUpgrade);
assert.deepEqual([memoirStyle.trim,memoirStyle.bodyFont,memoirStyle.headingFont,
  memoirStyle.size,memoirStyle.leading,memoirStyle.headingSize,memoirStyle.chapterWeight],
  ['5.25 × 8 in','Source Serif 4','EB Garamond',11.5,1.32,19,'Regular']);
const memoirEdition=publication(biographyBook,memoirStyle);
assert.deepEqual(memoirEdition.sections.map(section=>section.title),['Title page','Copyright','Contents','Opening night','Encore']);
assert.match(memoirEdition.sections[3].html,/<div class="scene" role="separator"><\/div>/);
const memoirHtml=htmlEdition(memoirEdition,memoirStyle);
assert.match(memoirHtml,/size:133\.35mm 203\.2mm;margin:18mm 17mm 30mm 23mm/);
assert.match(memoirHtml,/article#matter-title-page,article#matter-copyright,article#matter-dedication,article#matter-contents\{page:titleleaf\}/);
assert.match(memoirHtml,/\.scene\+p\{text-indent:0\}/);
const memoirWord=unzipSync(new Uint8Array(await (await wordEdition(memoirEdition,memoirStyle)).arrayBuffer()));
const memoirXml=xml(strFromU8(memoirWord['word/document.xml']));
const memoirSections=[...memoirXml.getElementsByTagName('w:sectPr')];
assert.deepEqual(memoirSections.map(s=>s.getElementsByTagName('w:headerReference').length),[0,0,0,0,0]);
assert.deepEqual(memoirSections.map(s=>s.getElementsByTagName('w:footerReference').length),[0,0,0,1,1]);
const memoirTitle=[...memoirXml.getElementsByTagName('w:p')].find(p=>
  p.textContent==='Opening night'&&p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val')==='Heading1',
);
assert.equal(memoirTitle.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'38');
assert.ok([...memoirTitle.getElementsByTagName('w:b')].every(b=>b.getAttribute('w:val')==='false'));
const selfHelpNode=house().children[18];
const selfHelpStyle=selfHelpNode.bookStyle;
const legacySelfHelp={...legacy,sampleGenre:'Self-Help',trim:'5.25 × 8 in',
  bodyFont:'Georgia',headingFont:'Trebuchet MS',size:11,headingSize:22,paragraphGap:.55,
  indent:0,align:'left',hyphens:false,chapterAlign:'left',numbering:'Arabic',sink:3,
  divider:'Rule',chapterGap:1.1,outer:15,heading:'#24343b',accent:'#455b64',
  blocks:{...baseStyle.blocks,Aside:{italic:false,size:1,align:'left',rule:true}},
};
const stockSelfHelp={...selfHelpNode,bookStyle:legacySelfHelp,links:[memoirNode.id]};
const customSelfHelp={...stockSelfHelp,id:'custom-self-help',bookStyle:{...legacySelfHelp,outer:20}};
const catalogV22={...memoirUpgrade,publishStyleCatalogVersion:22,sections:{...memoirUpgrade.sections,
  publish:[{...house(),children:[memoirNode,stockSelfHelp,customSelfHelp]}],
}};
const selfHelpUpgrade=refreshHouseStyles(catalogV22);
assert.deepEqual(existingPresets(selfHelpUpgrade),[
  memoirNode,{...stockSelfHelp,bookStyle:selfHelpStyle},customSelfHelp,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV22]},106).novels,[selfHelpUpgrade]);
assert.equal(refreshHouseStyles(selfHelpUpgrade),selfHelpUpgrade);
assert.deepEqual([selfHelpStyle.trim,selfHelpStyle.bodyFont,selfHelpStyle.headingFont,selfHelpStyle.size,
  selfHelpStyle.leading,selfHelpStyle.headingSize,selfHelpStyle.size*selfHelpStyle.blocks.Subheading.size],
  ['5.5 × 8.25 in','EB Garamond','Source Sans 3',12,1.3,21,15]);
const selfHelpBook={...biographyBook,sections:{...biographyBook.sections,binder:[
  {...biographyBook.sections.binder[0],content:'<p>Pick a task.</p><h2>Try it today</h2><p>Write one action.</p><ol><li>Circle the first step.</li><li>Set a timer.</li></ol>'},
  biographyBook.sections.binder[1],
]}};
const selfHelpEdition=publication(selfHelpBook,selfHelpStyle);
assert.deepEqual(selfHelpEdition.sections.map(section=>section.title),['Title page','Copyright','Contents','Opening night','Encore']);
const selfHelpHtml=htmlEdition(selfHelpEdition,selfHelpStyle);
assert.match(selfHelpHtml,/size:139\.7mm 209\.55mm;margin:20mm 18mm 25mm 23mm/);
assert.match(selfHelpHtml,/h2,h3,h4,h5,h6\{font-size:1\.25em;font-style:normal;text-align:left;/);
assert.match(selfHelpHtml,/\.chapter h2\+p,\.chapter h3\+p,\.chapter h4\+p,\.chapter h5\+p,\.chapter h6\+p\{text-indent:0\}/);
assert.match(selfHelpHtml,/article#matter-title-page,article#matter-copyright,article#matter-dedication,article#matter-contents\{page:titleleaf\}/);
const selfHelpEpub=unzipSync(new Uint8Array(await epubEdition(selfHelpEdition,selfHelpStyle).arrayBuffer()));
assert.match(strFromU8(selfHelpEpub['Book/section-4.xhtml']),/<h2>Try it today<\/h2>[^]*<ol>/);
const selfHelpWord=unzipSync(new Uint8Array(await (await wordEdition(selfHelpEdition,selfHelpStyle)).arrayBuffer()));
const selfHelpXml=xml(strFromU8(selfHelpWord['word/document.xml']));
const selfHelpParagraphs=[...selfHelpXml.getElementsByTagName('w:p')];
const selfHelpSubheading=selfHelpParagraphs.find(p=>p.textContent==='Try it today');
assert.equal(selfHelpSubheading.getElementsByTagName('w:pStyle')[0].getAttribute('w:val'),'Heading2');
assert.equal(selfHelpSubheading.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'30');
assert.equal(selfHelpSubheading.getElementsByTagName('w:rFonts')[0].getAttribute('w:ascii'),'Source Sans 3');
assert.equal(selfHelpSubheading.getElementsByTagName('w:b').length,1);
const afterSubheading=selfHelpParagraphs.find(p=>p.textContent==='Write one action.');
assert.equal(afterSubheading.getElementsByTagName('w:ind')[0].getAttribute('w:firstLine'),'0');
assert.equal(selfHelpXml.getElementsByTagName('w:numPr').length,2);
const businessNode=house().children[19];
const businessStyle=businessNode.bookStyle;
const legacyBusiness={...legacySelfHelp,sampleGenre:'Business',trim:'5.5 × 8.25 in',
  bodyFont:'Cambria',headingFont:'Arial',leading:1.35,paragraphGap:.45,ornament:'Rule',outer:16,
  blocks:{...baseStyle.blocks,Subheading:{italic:false,size:1.2,align:'left',rule:false}},
};
const stockBusiness={...businessNode,bookStyle:legacyBusiness,links:[selfHelpNode.id]};
const customBusiness={...stockBusiness,id:'custom-business',bookStyle:{...legacyBusiness,inner:26}};
const catalogV23={...selfHelpUpgrade,publishStyleCatalogVersion:23,sections:{...selfHelpUpgrade.sections,
  publish:[{...house(),children:[selfHelpNode,stockBusiness,customBusiness]}],
}};
const businessUpgrade=refreshHouseStyles(catalogV23);
assert.deepEqual(existingPresets(businessUpgrade),[
  selfHelpNode,{...stockBusiness,bookStyle:businessStyle},customBusiness,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV23]},107).novels,[businessUpgrade]);
assert.equal(refreshHouseStyles(businessUpgrade),businessUpgrade);
assert.deepEqual([businessStyle.trim,businessStyle.bodyFont,businessStyle.headingFont,businessStyle.size,
  businessStyle.leading,businessStyle.headingSize,businessStyle.size*businessStyle.blocks.Subheading.size],
  ['6 × 9 in','Source Serif 4','Montserrat',12,1.25,23,12]);
const businessBook={...selfHelpBook,sections:{...selfHelpBook.sections,binder:[
  {...selfHelpBook.sections.binder[0],content:'<p>Watch both queues.</p><h2>Find the handoff</h2><p>Compare the time lost at each station.</p><table><tr><th>Station</th><th>Minutes</th></tr><tr><td>Oven idle</td><td>4</td></tr></table><aside>Measure the wait again tomorrow.</aside>'},
  selfHelpBook.sections.binder[1],
]}};
const businessEdition=publication(businessBook,businessStyle);
assert.deepEqual(businessEdition.sections.map(section=>section.title),['Title page','Copyright','Contents','Opening night','Encore']);
const businessHtml=htmlEdition(businessEdition,businessStyle);
assert.match(businessHtml,/size:152\.4mm 228\.6mm;margin:21mm 20mm 27mm 24mm/);
assert.match(businessHtml,/h2,h3,h4,h5,h6\{font-size:1em;font-style:normal;text-align:left;/);
const businessEpub=unzipSync(new Uint8Array(await epubEdition(businessEdition,businessStyle).arrayBuffer()));
assert.match(strFromU8(businessEpub['Book/section-4.xhtml']),/<h2>Find the handoff<\/h2>[^]*<table[^]*Oven idle/);
const businessWord=unzipSync(new Uint8Array(await (await wordEdition(businessEdition,businessStyle)).arrayBuffer()));
const businessXml=xml(strFromU8(businessWord['word/document.xml']));
const businessParagraphs=[...businessXml.getElementsByTagName('w:p')];
const businessSubheading=businessParagraphs.find(p=>p.textContent==='Find the handoff');
assert.equal(businessSubheading.getElementsByTagName('w:rFonts')[0].getAttribute('w:ascii'),'Montserrat');
assert.equal(businessSubheading.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'24');
const businessTitle=businessParagraphs.find(p=>
  p.textContent==='Opening night'&&p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val')==='Heading1',
);
assert.equal(businessTitle.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'46');
assert.equal(businessXml.getElementsByTagName('w:tbl')[0].getElementsByTagName('w:tr').length,2);
const {bookFontCss,bookFontAssets}=await import('../src/lib/kachamak/publish-fonts.ts');
const {readFileSync}=await import('node:fs');
const investingNode=house().children[20];
const investingStyle=investingNode.bookStyle;
const legacyInvesting={...legacyBusiness,sampleGenre:'Investing',trim:'6 × 9 in',ornament:'None',outer:18,
  heading:'#27392f',accent:'#4a6154',blocks:{...baseStyle.blocks,Aside:{italic:false,size:.95,align:'left',rule:true}},
};
const stockInvesting={...investingNode,bookStyle:legacyInvesting,links:[businessNode.id]};
const customInvesting={...stockInvesting,id:'custom-investing',bookStyle:{...legacyInvesting,outer:21}};
const catalogV24={...businessUpgrade,publishStyleCatalogVersion:24,sections:{...businessUpgrade.sections,
  publish:[{...house(),children:[businessNode,stockInvesting,customInvesting]}],
}};
const investingUpgrade=refreshHouseStyles(catalogV24);
assert.deepEqual(existingPresets(investingUpgrade),[
  businessNode,{...stockInvesting,bookStyle:investingStyle},customInvesting,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV24]},108).novels,[investingUpgrade]);
assert.equal(refreshHouseStyles(investingUpgrade),investingUpgrade);
assert.deepEqual([investingStyle.trim,investingStyle.bodyFont,investingStyle.headingFont,investingStyle.size,
  investingStyle.leading,investingStyle.headingSize,investingStyle.blocks.Subheading.size],
  ['6 × 9 in','Tinos','Oswald',11.5,1.3,22,1.2]);
const investingTable='<table><caption>Table 1. Sample positions.</caption><tr><th>Holding</th><th>Change</th><th>Balance</th></tr>'+
  '<tr><td>Equity</td><td>(2,50 %)</td><td style="text-align:center">€1,250.00</td></tr><tr><td>Cash</td><td>+0.5%</td><td>€50.00</td></tr></table>';
const chart=readFileSync('public/publish-samples/investing-return.webp');
const chartCaption='<figcaption><strong>Figure 1.</strong> Contributions.<br>Source: Illustrative data.</figcaption>';
const chartMarkup='<figure><img alt="Two illustrative portfolios" src="data:image/webp;base64,'+chart.toString('base64')+'">'+chartCaption+'</figure>';
const investingBook={...businessBook,sections:{...businessBook.sections,binder:[
  {...businessBook.sections.binder[0],content:'<p>A demonstration of two positions.</p><h2>Compare the changes</h2>'+investingTable+chartMarkup},
  businessBook.sections.binder[1],
]}};
const investingEdition=publication(investingBook,investingStyle);
const investingChapter=investingEdition.sections[3];
const investingHtml=htmlEdition(investingEdition,investingStyle);
assert.match(investingHtml,/size:152\.4mm 228\.6mm;margin:21mm 18mm 26mm 23mm/);
assert.match(investingHtml,/font-variant-numeric:lining-nums tabular-nums/);
const investingDom=new JSDOM(investingChapter.html).window.document;
assert.deepEqual([...investingDom.querySelectorAll('.numeric-cell')].map(cell=>cell.textContent),['Change','(2,50 %)','+0.5%','€50.00']);
assert.equal(investingDom.querySelector('td[style]').style.textAlign,'center');
const investingEpub=unzipSync(new Uint8Array(await epubEdition(investingEdition,investingStyle).arrayBuffer()));
assert.deepEqual(Buffer.from(investingEpub['Book/image-1.webp']),chart);
assert.match(strFromU8(investingEpub['Book/section-4.xhtml']),/<caption>Table 1\.[^]*<figcaption>[^]*Source: Illustrative data/);
const investingWordModel={...investingEdition,sections:investingEdition.sections.map(section=>
  section===investingChapter?{...section,html:section.html.replace(/<img[^>]*>/,'')}:section,
)};
const investingWord=unzipSync(new Uint8Array(await (await wordEdition(investingWordModel,investingStyle)).arrayBuffer()));
const investingXml=xml(strFromU8(investingWord['word/document.xml']));
const investingParagraphs=[...investingXml.getElementsByTagName('w:p')];
const wordValue=text=>investingParagraphs.find(p=>p.textContent===text);
assert.equal(wordValue('(2,50 %)').getElementsByTagName('w:jc')[0].getAttribute('w:val'),'right');
assert.equal(wordValue('(2,50 %)').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'20');
assert.equal(wordValue('€1,250.00').getElementsByTagName('w:jc')[0].getAttribute('w:val'),'center');
assert.equal(wordValue('Table 1. Sample positions.').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'19');
assert.equal(wordValue('Figure 1. Contributions.Source: Illustrative data.').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'19');
assert.deepEqual([...investingXml.getElementsByTagName('w:tblHeader')].map(tag=>tag.getAttribute('w:val')),[null,'off','off']);
assert.equal(investingXml.getElementsByTagName('w:insideH')[0].getAttribute('w:val'),'single');
const academicNode=house().children[21],academic=academicNode.bookStyle;
const legacyAcademic={...legacyInvesting,sampleGenre:'Academic',trim:'7 × 10 in',
  bodyFont:'Times New Roman',headingFont:'Cambria',size:10,leading:1.2,headingSize:20,
  paragraphGap:0,indent:1,align:'justify',hyphens:true,top:23,bottom:25,inner:30,outer:26,sink:2,
  blocks:{...baseStyle.blocks,Quote:{italic:false,size:.95,align:'left',rule:false}},
  heading:'#252525',accent:'#393939',
};
const stockAcademic={...academicNode,bookStyle:legacyAcademic,links:[investingNode.id]};
const customAcademic={...stockAcademic,id:'custom-academic',bookStyle:{...legacyAcademic,inner:28}};
const catalogV25={...investingUpgrade,publishStyleCatalogVersion:25,sections:{...investingUpgrade.sections,
  publish:[{...house(),children:[investingNode,stockAcademic,customAcademic]}],
}};
const academicUpgrade=refreshHouseStyles(catalogV25);
assert.deepEqual(existingPresets(academicUpgrade),[
  investingNode,{...stockAcademic,bookStyle:academic},customAcademic,
]);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV25]},109).novels,[academicUpgrade]);
assert.equal(refreshHouseStyles(academicUpgrade),academicUpgrade);
assert.deepEqual([academic.trim,academic.bodyFont,academic.headingFont,academic.size,academic.leading,academic.headingSize],
  ['6.14 × 9.21 in','EB Garamond','EB Garamond',11,1.3,22]);
const academicBook={...businessBook,sections:{...businessBook.sections,binder:[
  {...businessBook.sections.binder[0],content:'<p>Observations from the transcript.[^a]</p><h2>Method</h2><blockquote><p>Count one observation per turn.</p></blockquote>'+
    '<p>Unresolved [^unknown]. See the transcript again.[^a]</p><p>[^a]: See <em>the transcript</em> in the archive.</p><p>[^unused]: Keep this material.</p>'},
  {...businessBook.sections.binder[1],content:'<p>Repeat the observation.[^a]</p><p>[^a]: A second chapter uses a different source.</p>'},
  {...businessBook.sections.binder[1],id:'references',title:'Literatura',content:'<p>Author, A. <em>Collected Transcripts.</em> A. Press, 2026.</p>'},
]}};
const academicEdition=publication(academicBook,academic);
assert.deepEqual(academicEdition.sections.map(section=>section.title),['Title page','Copyright','Contents','Opening night','Encore','Literatura']);
assert.match(academicEdition.sections[3].html,/academic-footnote[^>]*data-number="1"/);
assert.match(academicEdition.sections[3].html,/academic-footnote[^>]*data-number="2"/);
assert.match(academicEdition.sections[4].html,/academic-footnote[^>]*data-number="3"/);
assert.match(academicEdition.sections[3].html,/\[\^unused\]: Keep this material/);
assert.match(academicEdition.sections[3].html,/\[\^unknown\]/);
assert.match(academicEdition.sections[5].html,/^<section class="academic-bibliography"><h1>Literatura<\/h1>/);
const academicHtml=htmlEdition(academicEdition,academic);
assert.match(academicHtml,/size:156mm 234mm;margin:25mm 20mm 24mm 25mm/);
assert.match(academicHtml,/academic-footnote\{float:footnote/);
assert.match(academicHtml,/text-indent:-6mm/);
assert.match(academicHtml,/href="#entry-0-footnote-1"/);
const academicEpub=unzipSync(new Uint8Array(await epubEdition(academicEdition,academic).arrayBuffer()));
const academicChapter=strFromU8(academicEpub['Book/section-4.xhtml']);
assert.match(academicChapter,/epub:type="noteref"/);
assert.match(academicChapter,/epub:type="footnote"/);
assert.match(academicChapter,/href="#entry-0-footnote-1-ref"/);
assert.match(strFromU8(academicEpub['Book/nav.xhtml']),/section-6.xhtml">Literatura/);
const academicWord=unzipSync(new Uint8Array(await (await wordEdition(academicEdition,academic)).arrayBuffer()));
const academicDoc=xml(strFromU8(academicWord['word/document.xml']));
const academicPage=academicDoc.getElementsByTagName('w:pgSz')[0];
assert.equal(academicPage.getAttribute('w:w'),String(Math.round(156*1440/25.4)));
assert.equal(academicPage.getAttribute('w:h'),String(Math.round(234*1440/25.4)));
assert.equal(academicDoc.getElementsByTagName('w:footnoteReference').length,3);
const academicNotes=xml(strFromU8(academicWord['word/footnotes.xml']));
const authoredAcademicNotes=[...academicNotes.getElementsByTagName('w:footnote')].filter(note=>!note.hasAttribute('w:type'));
assert.equal(authoredAcademicNotes.length,3);
assert.ok(authoredAcademicNotes.every(note=>note.getElementsByTagName('w:footnoteRef').length===1));
assert.match(academicNotes.documentElement.textContent,/A second chapter uses a different source/);
assert.ok([...academicNotes.getElementsByTagName('w:sz')].some(e=>e.getAttribute('w:val')==='18'));
const academicParagraphs=[...academicDoc.getElementsByTagName('w:p')];
const bibliographyEntry=academicParagraphs.find(p=>p.textContent.startsWith('Author, A.'));
const quotation=academicParagraphs.find(p=>p.textContent==='Count one observation per turn.');
assert.equal(bibliographyEntry.getElementsByTagName('w:ind')[0].getAttribute('w:hanging'),'340');
assert.equal(quotation.getElementsByTagName('w:sz')[0].getAttribute('w:val'),'20');
const staticFaces=['roman','italic','bold','bold-italic'];
const textbookNode=house().children[22],textbook=textbookNode.bookStyle;
const catalogV26={...academicUpgrade,publishStyleCatalogVersion:26,sections:{...academicUpgrade.sections,
  publish:[{...house(),children:[investingNode,academicNode]}],
}};
const textbookUpgrade=refreshHouseStyles(catalogV26);
const textbookAdded=textbookUpgrade.sections.publish[0].children.at(-1);
assert.deepEqual(textbookUpgrade.sections.publish[0].children,[investingNode,academicNode,textbookAdded]);
assert.deepEqual(textbookAdded.bookStyle,textbook);
assert.equal(textbookUpgrade.publishStyleCatalogVersion,27);
assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[catalogV26]},110).novels,[textbookUpgrade]);
assert.equal(refreshHouseStyles(textbookUpgrade),textbookUpgrade);
const savedTextbook={...textbookAdded,title:'Classroom edition',bookStyle:{...textbook,size:13}};
const movedTextbook={...catalogV26,sections:{...catalogV26.sections,publish:[
  catalogV26.sections.publish[0],{...house(),id:'my-publish-folder',title:'Custom',children:[savedTextbook]},
]}};
assert.equal(refreshHouseStyles(movedTextbook).sections.publish,movedTextbook.sections.publish);
{
  const previous=catalogV26.sections.publish[0];
  const catalogue={...previous,title:'My publishing styles'};
  const container={...previous,id:'publishing-work',title:'Publishing work',children:[catalogue]};
  const renamed={...catalogV26,publishStyleLibraryId:undefined,sections:{...catalogV26.sections,publish:[container]}};
  const upgraded=refreshHouseStyles(renamed);
  assert.equal(upgraded.publishStyleLibraryId,previous.id);
  assert.equal(upgraded.sections.publish[0].children[0].title,catalogue.title);
  assert.deepEqual(upgraded.sections.publish[0].children[0].children.slice(0,-1),catalogue.children);
  assert.equal(upgraded.sections.publish[0].children[0].children.at(-1).id,textbookAdded.id);
  assert.equal(refreshHouseStyles(upgraded),upgraded);
  assert.deepEqual(useKachamak.persist.getOptions().migrate({novels:[renamed]},111).novels,[upgraded]);
  assert(validCloudLibrary({novels:[upgraded],collections:[]}));
  assert(!validCloudLibrary({novels:[{...upgraded,publishStyleLibraryId:{}}],collections:[]}));
  const absent={...renamed,publishStyleLibraryId:previous.id,sections:{...renamed.sections,publish:[]}};
  assert.equal(refreshHouseStyles(absent),absent);
  const copies={...container,title:'Copied styles',children:house().children.slice(0,5).map(node=>({...node,id:'copy-'+node.id}))};
  const withCopies={...catalogV26,publishStyleLibraryId:undefined,sections:{...catalogV26.sections,publish:[copies,previous]}};
  assert.equal(refreshHouseStyles(withCopies).publishStyleLibraryId,previous.id);
  assert.equal(refreshHouseStyles(withCopies).sections.publish[0],copies);
}
assert.deepEqual([textbook.trim,textbook.bodyFont,textbook.headingFont,textbook.size,textbook.leading,textbook.headingSize],
  ['7 × 10 in','Tinos','Source Sans 3',11.5,1.3,28]);
const diagram=readFileSync('public/publish-samples/textbook-distance-time.webp');
const textbookContent='<p>The distance travelled increases as time elapses.</p><h2>1.1 Measurements</h2>'+
  '<p><strong>Tabela 1.1.</strong> Observations.</p><table><tr><th>Time (s)</th><th>Distance (m)</th></tr>'+
  '<tr><td>1</td><td style="text-align:center">0.4</td></tr><tr><td>2</td><td>0.8</td></tr></table>'+
  '<p><img alt="Straight line rising over time" src="data:image/webp;base64,'+diagram.toString('base64')+'"></p>'+
  '<p>Слика 1.1. Equal intervals.</p><h3>Worked example</h3><aside>Divide the distance by the time.</aside>'+
  '<h2>1.2 Practice exercises</h2><ol start="4"><li>Find the speed.</li><li value="7">Estimate the next position.</li></ol>';
const textbookBook={...businessBook,sections:{...businessBook.sections,binder:[
  {...businessBook.sections.binder[0],content:textbookContent}
]}};
const textbookSnapshot=JSON.stringify(textbookBook);
const textbookEdition=publication(textbookBook,textbook),textbookChapter=textbookEdition.sections[3];
const textbookDom=new JSDOM(textbookChapter.html).window.document;
assert.equal(textbookDom.querySelector('table caption strong').textContent,'Tabela 1.1.');
assert.equal(textbookDom.querySelectorAll('table thead tr').length,1);
assert.equal(textbookDom.querySelectorAll('table tbody tr').length,2);
assert.equal(textbookDom.querySelector('td[style]').style.textAlign,'center');
assert.equal(textbookDom.querySelector('figure figcaption').textContent,'Слика 1.1. Equal intervals.');
assert.equal(textbookDom.querySelector('figure img').alt,'Straight line rising over time');
assert.equal(textbookDom.querySelector('ol').start,4);
assert.equal(textbookDom.querySelector('li[value]').value,7);
const textbookProofSample=prepareChapterSample(textbookBook,binderChapterChoices(textbookBook)[0]);
assert.match(chapterSpecimen(textbookBook,textbook,textbookProofSample,false).sections[0].html,/<figcaption>Слика 1.1./);
assert.match(projectStyleProof(textbookBook,textbook,'Special blocks',textbookProofSample).sections[0].html,/<caption>[^]*<figcaption>[^]*<ol start="4">/);
assert.equal(JSON.stringify(textbookBook),textbookSnapshot);
const textbookHtml=htmlEdition(textbookEdition,textbook);
assert.match(textbookHtml,/size:177\.8mm 254mm;margin:20mm 18mm 22mm 24mm/);
assert.match(textbookHtml,/thead\{display:table-header-group\}/);
const textbookEpub=unzipSync(new Uint8Array(await epubEdition(textbookEdition,textbook).arrayBuffer()));
assert.deepEqual(Buffer.from(textbookEpub['Book/image-1.webp']),diagram);
assert.match(strFromU8(textbookEpub['Book/section-4.xhtml']),/<caption>[^]*<figcaption>[^]*<ol start="4">/);
const wordTextbook={...textbookEdition,sections:textbookEdition.sections.map(section=>
  section===textbookChapter?{...section,html:section.html.replace(/<img[^>]*>/,'')}:section)};
const textbookWord=unzipSync(new Uint8Array(await (await wordEdition(wordTextbook,textbook)).arrayBuffer()));
const textbookXml=xml(strFromU8(textbookWord['word/document.xml']));
const textbookParagraphs=[...textbookXml.getElementsByTagName('w:p')];
const textbookParagraph=text=>textbookParagraphs.find(p=>p.textContent===text);
assert.equal(textbookParagraph('Tabela 1.1. Observations.').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'20');
assert.equal(textbookParagraph('Worked example').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'24');
assert.equal(textbookParagraph('1.1 Measurements').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'28');
assert.equal(textbookParagraph('0.8').getElementsByTagName('w:sz')[0].getAttribute('w:val'),'21');
assert.equal(textbookParagraph('0.4').getElementsByTagName('w:jc')[0].getAttribute('w:val'),'center');
assert.ok(textbookParagraph('Find the speed.').getElementsByTagName('w:numPr').length);
assert.equal(textbookXml.getElementsByTagName('w:cantSplit').length,3);
assert.deepEqual([...textbookXml.getElementsByTagName('w:tblHeader')].map(tag=>tag.getAttribute('w:val')),[null,'off','off']);

const fontVariants={forum:['roman'],oswald:['roman'],tinos:staticFaces,'ibm-plex-mono':staticFaces,'balsamiq-sans':staticFaces};
for(const [node,expected] of [[literary,['eb-garamond']],[fantasy,['source-serif-4','cormorant-garamond']],
  [science,['eb-garamond','source-sans-3']],[mystery,['source-serif-4']],[thriller,['tinos','source-sans-3']],
  [suspense,['eb-garamond']],[horror,['alegreya','ibm-plex-mono']],[romance,['eb-garamond','nunito']],
  [adventure,['eb-garamond','cormorant-garamond']],[historical,['eb-garamond','forum']],[shortStories,['source-serif-4','oswald']],
  [poetryNode,['eb-garamond']],[comicsNode,['balsamiq-sans','oswald']],[graphicNovelsNode,['balsamiq-sans','source-sans-3']],
  [childrensNode,['nunito','balsamiq-sans']],[youngAdultNode,['eb-garamond','montserrat']],
  [biographyNode,['eb-garamond']],[memoirNode,['source-serif-4','eb-garamond']],[selfHelpNode,['eb-garamond','source-sans-3']],
  [businessNode,['source-serif-4','montserrat']],[investingNode,['tinos','oswald']],[academicNode,['eb-garamond']],[textbookNode,['tinos','source-sans-3']]]){
  const s=node.bookStyle,assets=bookFontAssets(s);
  assert.deepEqual(assets.licenses,expected.map(prefix=>prefix+'-LICENSE.txt'));
  assert.deepEqual(assets.faces.map(({file})=>file),expected.flatMap(prefix=>
    (fontVariants[prefix]??['roman','italic']).map(face=>prefix+'-book-'+face+'.ttf')));
  const faces=new Map(assets.faces.map(({file})=>[file,readFileSync('public/fonts/'+file)]));
  const licenses=new Map(assets.licenses.map(name=>[name,readFileSync('public/fonts/'+name,'utf8')]));
  const fontArchive=unzipSync(new Uint8Array(await epubEdition(publication(book(),s),s,{faces,licenses}).arrayBuffer()));
  const fontCss=strFromU8(fontArchive['Book/style.css']),opf=strFromU8(fontArchive['Book/package.opf']);
  assert.equal(fontCss.match(/@font-face/g).length,faces.size);
  assert.equal(opf.match(/media-type="font\/ttf"/g).length,faces.size);
  for(const [name,face] of faces){
    assert.ok(fontCss.includes('fonts/'+name));
    assert.deepEqual(Buffer.from(fontArchive['Book/fonts/'+name]),face);
  }
  for(const name of licenses.keys())assert.ok(strFromU8(fontArchive['META-INF/'+name]).includes('SIL OPEN FONT LICENSE'));
  assert.ok(bookFontCss(s).includes('font-family:"'+s.headingFont+'"'));
}
assert.match(bookFontCss(thrillerStyle),/font-family:"Tinos";font-style:italic;font-weight:700;[^}]+tinos-book-bold-italic.ttf/);
const names=['Literary Fiction','Fantasy','Science Fiction','Mystery','Thriller','Suspense','Horror','Romance','Adventure','Historical Fiction','Short Stories','Poetry','Comics','Graphic Novels',"Children's Books",'Young Adult','Biography','Memoir','Self-Help','Business','Investing','Academic','Textbook'];
assert.deepEqual(house().children.map(n=>n.title),names);
assert.equal(new Set(houseStyles.map(p=>JSON.stringify(p.style))).size,names.length);
for(const node of house().children){
  const s=node.bookStyle, [width,height]=trims[s.trim];
  const sample=publication(book(),s,'Chapter opening');
  assert.equal(s.sampleGenre,node.title);
  assert.equal(sample.title,genreSamples[node.title].title);
  const sampleDOM=new JSDOM(sample.sections[0].html).window.document;
  if(s.pictureBookPages)assert.equal(sampleDOM.querySelector('h1'),null);
  else assert.equal(sampleDOM.querySelector('h1').textContent,sample.title);
  const bodySample=publication(book(),s,'Body text');
  assert.equal(bodySample.title,sample.title);
  assert(!bodySample.sections[0].html.includes('chapter-head'));
  if(node.title==='Poetry'){
    assert.equal(sampleDOM.querySelectorAll('p.verse').length,3);
    assert.equal(sampleDOM.querySelectorAll('p.verse br').length,9);
    assert.equal(sampleDOM.querySelectorAll('p.verse.stanza-gap').length,2);
  }
  if(node.title==='Comics'||node.title==='Graphic Novels'){
    assert.equal(sampleDOM.querySelectorAll('figure.comic-specimen .comic-balloon').length,node.title==='Comics'?2:1);
    assert.ok(sampleDOM.querySelector('figure.comic-specimen .comic-narration').textContent.trim());
  }
  if(['Comics','Graphic Novels',"Children's Books",'Investing','Textbook'].includes(node.title)){
    assert(sampleDOM.querySelector('figure img').getAttribute('src').endsWith('.webp'));
    assert(sampleDOM.querySelector('figcaption').textContent.trim());
  }
  if(node.title==="Children's Books")assert.equal(sampleDOM.querySelectorAll('figcaption br').length,1);
  const pub=publication(book(),s), formatted=htmlEdition(pub,s);
  assert(!formatted.includes('genre-sample')&&!formatted.includes('publish-samples/')&&!formatted.includes(sample.title));
  assert(formatted.includes('size:'+width+'mm '+height+'mm'));
  assert(formatted.includes('font-size:'+s.size+'pt')&&formatted.includes('line-height:'+s.leading));
}
assert.equal(publication(book(),baseStyle,'Chapter opening').title,genreSamples['Literary Fiction'].title);
assert.match(publication(book(),textbook,'Special blocks').sections[0].html,/<table[^]*<figure[^]*<ol>/);
assert.match(publication(book(),thrillerStyle,'Scene break').sections[0].html,/08:14[^]*role="separator"[^]*porter/);
assert.deepEqual(trims[childStyle.trim],[215.9,215.9]);
const poetry=house().children.find(n=>n.title==='Poetry').bookStyle;
assert.equal(poetry.align,'left');assert.equal(poetry.hyphens,false);assert.equal(poetry.indent,0);
assert.equal(JSON.stringify(book().sections.binder),original);
assert(house().children.every(node=>node.kind==='doc'&&validBookStyle(node.bookStyle)));
install();
assert.deepEqual(house().children.map(node=>node.id),presetIds);
state().updateNode('publish',presetIds[0],{bookStyle:{...house().children[0].bookStyle,size:18}});
state().deleteNode('publish',presetIds[1]);
install();
assert.equal(house().children.length,names.length-1);
assert.equal(house().children[0].bookStyle.size,18);
assert(book().sections.publish.some(node=>node.id===id));

const parent=state().addNode('binder',null,'folder','Notes');
const nested=state().addNode('binder',parent,'doc','Arrival');
const end=state().addNode('binder',null,'chapter','Afterwards');
state().updateNode('binder',nested,{content:'<p>Last ferry for the mainland.</p>'});
const unchanged=JSON.stringify(book().sections.binder);
const apply=action=>state().changePublishManuscript(bookId,action);
const chosen=()=>manuscriptEntries(book()).filter(row=>row.included).map(row=>row.node.id);
apply({type:'none'});
assert.deepEqual(chosen(),[]);
apply({type:'include',id:nested,value:true});
apply({type:'include',id:ch,value:true});
await Promise.resolve();
apply({type:'move',id:nested,target:ch,after:false});
assert.deepEqual(chosen(),[nested,ch]);
assert(stepWorkspaceHistory('undo'));assert.deepEqual(chosen(),[ch,nested]);
assert(stepWorkspaceHistory('redo'));assert.deepEqual(chosen(),[nested,ch]);
const edition=publication(book(),style);
assert.deepEqual(edition.sections.filter(s=>s.kind!=='special').map(s=>s.title),['Arrival','Crossing']);
const {proofDocument}=await import('../src/components/kachamak/PublishProof.tsx');
const folioRule='.contents-page-number{position:absolute';
const previewFolioRule='content:attr(data-proof-folio)';
assert(proofDocument(shortStoriesEdition,shortStoriesStyle,true).includes(previewFolioRule));
assert(!proofDocument(shortStoriesEdition,{...shortStoriesStyle,folios:false},true).includes(previewFolioRule));
assert(!proofDocument(shortStoriesEdition,shortStoriesStyle,false).includes(previewFolioRule));
assert(proofDocument(edition,{...style,folios:true},true).includes(folioRule));
assert(!proofDocument(edition,{...style,folios:false},true).includes(folioRule));
assert(!proofDocument(edition,style,false).includes(folioRule));
assert(!proofDocument(publication(book(),style,'Contents'),style,true).includes(folioRule));
const contents=edition.sections.find(s=>s.title==='Contents').html;
assert(contents.includes('#entry-0">Arrival')&&contents.includes('#entry-1">Crossing'));
assert.equal(publication(book(),style,'Contents').sections[0].html,contents);
const selectEpub=unzipSync(new Uint8Array(await epubEdition(edition,style).arrayBuffer()));
assert.match(strFromU8(selectEpub['Book/section-4.xhtml']),/Last ferry/);
assert.match(strFromU8(selectEpub['Book/section-5.xhtml']),/Last line/);
assert(!htmlEdition(edition,style).includes('Afterwards'));
const selectedWord=unzipSync(new Uint8Array(await (await wordEdition(edition,style)).arrayBuffer()));
const wordText=xml(strFromU8(selectedWord['word/document.xml'])).documentElement.textContent;
assert(wordText.indexOf('Last ferry')<wordText.indexOf('Last line')&&!wordText.includes('Afterwards'));
assert.equal(JSON.stringify(book().sections.binder),unchanged);
const copy=JSON.parse(JSON.stringify(book()));
assert(validCloudLibrary({novels:[copy],collections:[]}));
assert.deepEqual(copy.publishManuscript,book().publishManuscript);
copy.publishManuscript.order=[ch,ch];assert(!validCloudLibrary({novels:[copy],collections:[]}));
apply({type:'binderOrder'});assert.deepEqual(chosen(),[ch,nested]);
const later=state().addNode('binder',null,'doc','New note');
assert(!chosen().includes(later));apply({type:'all'});
assert.deepEqual(chosen(),[ch,parent,nested,end,later]);
state().createNovel('Fresh catalog','Author');
const freshBookId=state().activeNovelId;
state().installPublishStyles(freshBookId);
const freshBook=state().novels.find(n=>n.id===freshBookId);
assert.deepEqual(freshBook.sections.publish.map(n=>n.title),['House styles']);
assert.deepEqual(freshBook.sections.publish[0].children.map(n=>n.title),names);
assert(validCloudLibrary({novels:[freshBook],collections:[]}));
assert(!validCloudLibrary({novels:[{...freshBook,publishStyleCatalogVersion:'2'}],collections:[]}));
// Simulate a v2 catalog after a rename, a typography edit, and a deletion.
const v2=JSON.parse(JSON.stringify(freshBook));
v2.publishStyleCatalogVersion=2;
const v2Notes=v2.sections.publish[0].children;
for(const n of v2Notes)delete n.bookStyle.sampleGenre;
const movedPoetry=v2Notes.find(n=>n.title==='Poetry');movedPoetry.title='My verse';
const editedComic=v2Notes.find(n=>n.title==='Comics');editedComic.bookStyle.size=15;
v2Notes.pop(); // Textbook had not been added to this catalog.
v2Notes.pop(); // Simulate a removed Academic style.
v2.sections.publish[0].children=v2Notes.reverse();
const v2Ids=v2Notes.map(n=>n.id);
useKachamak.setState({novels:state().novels.map(n=>n.id===freshBookId?v2:n)});
state().installPublishStyles(freshBookId);
const migrated=state().novels.find(n=>n.id===freshBookId).sections.publish[0].children;
assert.deepEqual(migrated.filter(n=>n.title!=='Textbook').map(n=>n.id),v2Ids);
assert.equal(migrated.find(n=>n.id===movedPoetry.id).bookStyle.sampleGenre,'Poetry');
assert.equal(migrated.find(n=>n.id===editedComic.id).bookStyle.size,15);
state().updateNode('publish',editedComic.id,{title:'Panel study'});
assert.equal(publication(v2,migrated.find(n=>n.id===editedComic.id).bookStyle,'Chapter opening').title,genreSamples.Comics.title);
console.log('Publish passed: editable preset notes, nested manuscript selection, independent export order, undo/redo, book persistence, EPUB, DOCX, HTML and proof.');
