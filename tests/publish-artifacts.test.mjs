import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';

const {PUBLISH_TOOLS_DIR,PUBLISH_EPUBCHECK_JAR,PUBLISH_CHROMIUM,PUBLISH_ARTIFACT_DIR}=process.env;
assert(PUBLISH_TOOLS_DIR&&PUBLISH_EPUBCHECK_JAR&&PUBLISH_CHROMIUM,'Set the Publish artifact test tool paths.');
const {chromium}=await import(pathToFileURL(join(PUBLISH_TOOLS_DIR,'node_modules/playwright-core/index.mjs')));
const dom=new JSDOM('').window;
for(const key of ['window','document','NodeFilter','XMLSerializer','HTMLElement','HTMLImageElement']){
  Object.defineProperty(globalThis,key,{configurable:true,value:dom[key]});
}
const {newNovel}=await import('../src/lib/kachamak/seed.ts');
const {houseStyles}=await import('../src/lib/kachamak/house-styles.ts');
const {trims}=await import('../src/lib/kachamak/book-style.ts');
const {bookFontAssets}=await import('../src/lib/kachamak/publish-fonts.ts');
const {prepareEdition}=await import('../src/lib/kachamak/publication.ts');
const {epubEdition}=await import('../src/lib/kachamak/publish-export.ts');
const {proofDocument}=await import('../src/components/kachamak/PublishProof.tsx');
const root=resolve(import.meta.dirname,'..');
const output=PUBLISH_ARTIFACT_DIR?resolve(PUBLISH_ARTIFACT_DIR):mkdtempSync(join(tmpdir(),'draftopus-publish-'));
mkdirSync(output,{recursive:true});
const art='data:image/webp;base64,'+readFileSync(join(root,'public/publish-samples/night-window.webp')).toString('base64');
const pagination=readFileSync(join(root,'node_modules/pagedjs/dist/paged.polyfill.js'));
const note=(id,title,content)=>({id,title,content,kind:'chapter',createdAt:0,updatedAt:0,synopsis:'',notes:'',label:'',status:'',children:[]});
const cases=[
  ['Novel','Literary Fiction',[
    note('first','The Crossing','<p>The lantern lit the water. <a href="#note/second">Continue to the next chapter</a>.</p>'),
    note('second','The Far Bank','<p>At sunrise the tide was turning.</p>'),
  ],'At sunrise the tide was turning.'],
  ['Comic','Comics',[note('plate','Artwork sample','<p><img src="'+art+'" alt="A comic panel at a window"></p>')],undefined],
  ['Academic','Academic',[note('study','The Study','<p>Keep a source reference with the text.[^archive]</p><p>[^archive]: Archival source from the spring register.</p>'+
    '<table><caption>Recorded tides</caption><thead><tr><th scope="col">Time</th><th scope="col">Height</th></tr></thead><tbody><tr><td>Dawn</td><td>2.30</td></tr></tbody></table>')],
  'Archival source from the spring register.'],
  ['Textbook','Textbook',[note('lesson','The Lesson','<h2>Measuring distance</h2><p>Table 1. Recorded positions</p>'+
    '<table><tr><th>Second</th><th>Metres</th></tr><tr><td>2</td><td>4</td></tr></table><h3>Exercises</h3><ol><li>Find the missing distance.</li></ol>')],
  'Find the missing distance.'],
];
let rendered='';
const server=Bun.serve({hostname:'127.0.0.1',port:0,fetch(request){
  const path=new URL(request.url).pathname;
  if(path==='/publish-pagination.js')return new Response(pagination,{headers:{'Content-Type':'text/javascript'}});
  if(/^\/fonts\/[a-z0-9-]+\.ttf$/i.test(path))return new Response(Bun.file(join(root,'public',path)));
  if(path==='/')return new Response(rendered,{headers:{'Content-Type':'text/html; charset=utf-8'}});
  return new Response(null,{status:404});
}});
let browser;
try{
  browser=await chromium.launch({executablePath:PUBLISH_CHROMIUM,headless:true});
  const page=await browser.newPage();
  for(const [name,genre,binder,expectedText] of cases){
    const novel=newNovel(name+' proof','Test Author');
    novel.sections.binder=binder;
    if(name==='Comic')novel.cover={image:art};
    const style=houseStyles.find(preset=>preset.name===genre).style;
    const edition=prepareEdition(novel,style);
    assert(edition.hasContent);
    assert.deepEqual(edition.issues,[]);
    const fonts=bookFontAssets(style);
    const fontAssets={
      faces:new Map(fonts.faces.map(({file})=>[file,readFileSync(join(root,'public/fonts',file))])),
      licenses:new Map(fonts.licenses.map(file=>[file,readFileSync(join(root,'public/fonts',file),'utf8')])),
    };
    const epub=join(output,name.toLowerCase()+'.epub');
    writeFileSync(epub,new Uint8Array(await epubEdition(edition.book,style,fontAssets).arrayBuffer()));
    execFileSync('java',['-jar',PUBLISH_EPUBCHECK_JAR,'--failonwarnings',epub],{stdio:'inherit',timeout:45_000});
    rendered=proofDocument(edition.book,style,true);
    await page.goto(server.url.href);
    await page.waitForFunction(()=>!!document.documentElement.dataset.ready);
    assert.equal(await page.locator('html').getAttribute('data-ready'),'yes',name+' pagination');
    if(name==='Comic'){
      await page.locator('.pagedjs_page .comic-sheet img').evaluate(image=>image.decode());
      assert.equal(await page.locator('.pagedjs_page .chapter-head').count(),0);
    }
    await page.emulateMedia({media:'print'});
    const pageCount=await page.locator('.pagedjs_page').count();
    const pdf=join(output,name.toLowerCase()+'.pdf');
    await page.pdf({path:pdf,preferCSSPageSize:true,printBackground:true});
    const info=execFileSync('pdfinfo',['-f','1','-l',String(pageCount),'-box',pdf],{encoding:'utf8'});
    const dimensions=Array.from(info.matchAll(/size:\s+([\d.]+)\s+x\s+([\d.]+)\s+pts/g),match=>match.slice(1).map(Number));
    assert.equal(dimensions.length,pageCount,name+' PDF page count');
    const expected=trims[style.trim].map(mm=>mm*72/25.4);
    assert(dimensions.every(size=>size.every((value,i)=>Math.abs(value-expected[i])<1)),name+' PDF trim');
    const rows=execFileSync('pdffonts',[pdf],{encoding:'utf8'}).trimEnd().split(/\r?\n/).slice(2);
    assert(rows.length>0&&rows.every(row=>/\s+yes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(row)),name+' PDF embedded fonts');
    if(expectedText){
      const text=execFileSync('pdftotext',[pdf,'-'],{encoding:'utf8'});
      assert(text.replace(/\s+/g,' ').includes(expectedText),name+' PDF body content');
      const boxes=execFileSync('pdftotext',['-bbox',pdf,'-'],{encoding:'utf8'});
      const pages=[...new JSDOM(boxes).window.document.querySelectorAll('page')];
      assert.equal(pages.length,pageCount);
      const pt=mm=>mm*72/25.4;
      let bodyWords=0;
      for(const [i,sheet] of pages.entries()){
        const left=pt(i%2?style.outer:style.inner),right=expected[0]-pt(i%2?style.inner:style.outer);
        for(const word of sheet.querySelectorAll('word')){
          if(Number(word.getAttribute('ymin'))<pt(style.top)-2||Number(word.getAttribute('ymax'))>expected[1]-pt(style.bottom)+2)continue;
          bodyWords++;
          assert(Number(word.getAttribute('xmin'))>=left-2&&Number(word.getAttribute('xmax'))<=right+2,name+' mirrored body margins');
        }
      }
      assert(bodyWords>0,name+' measured body text');
    }
    await page.emulateMedia({media:'screen'});
    console.log(name+': EPUBCheck passed; '+pageCount+' PDF pages, trim, font embedding and applicable margins verified.');
  }
}finally{
  await browser?.close();
  server.stop(true);
  if(!PUBLISH_ARTIFACT_DIR){
    assert.equal(dirname(output),resolve(tmpdir()));
    assert(basename(output).startsWith('draftopus-publish-'));
    rmSync(output,{recursive:true,force:true});
  }
}
