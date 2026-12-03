import {genreSamples} from './genre-samples';
import {manuscriptEntries,type ManuscriptSource} from './publish-manuscript';
import DOMPurify from 'dompurify';
import type {BookStyle, BlockName, SpecialPage} from './book-style';
import {captionedArtHeight,fontStacks,glyphs,investingCaptionScale,investingTableScale,pictureBookArtHeight,textbookCaptionScale,textbookMinorHeadingScale,textbookTableScale,trims} from './book-style';
import {portableEditorHtml,projectImageSrc} from './project-image';
import {tableFormatting} from './editor-table-format';
import {pastedEditorialFormat} from './paste-layout';
import {academicBibliographyScale,academicFootnotes,academicHangingIndent,academicNoteScale,isBibliography,linkedAcademicFootnotes} from './academic-publication';
import type {Novel,NoteNode} from './types';

export type Proof = 'Manuscript'|'Chapter opening'|'Body text'|'Scene break'|'Special blocks'|SpecialPage;
export const proofs:Proof[]=['Manuscript','Title page','Chapter opening','Body text','Scene break','Special blocks','Copyright','Dedication','Contents','About the author','Colophon'];
export type Leaf={id:string;title:string;kind:'chapter'|'part'|'special';html:string};
export type Publication={title:string;author:string;lang:string;sections:Leaf[];coverImage?:string};
type EditionIssueKind='image'|'link'|'hidden'|'empty-folder'|'empty-note'|'cover'|'chapter-art';
export type EditionIssue={kind:EditionIssueKind;title:string;path?:string;count:number};
export type PreparedEdition={book:Publication;issues:EditionIssue[];hasContent:boolean};
export type PublicationSource=ManuscriptSource&Pick<Novel,'title'|'author'|'language'|'gallery'|'cover'>;
const embeddedImage=(src?:string)=>!!src&&/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i.test(src);
export const escapeText=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function chapterNumber(index:number,format:BookStyle['numbering']){
  if(format==='None')return '';
  if(format==='Arabic')return String(index);
  let out='';
  for(const [value,glyph] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const){
    while(index>=value){out+=glyph;index-=value;}
  }
  return out;
}
const paras=(value:string)=>value.split(/\n\s*\n/).map(p=>'<p>'+escapeText(p).replace(/\n/g,'<br/>')+'</p>').join('');
function divider(style:BookStyle){return '<div class="scene" role="separator">'+escapeText(glyphs[style.divider])+'</div>';}
function preserveInlineEmphasis(element: HTMLElement) {
  if (!element.matches('span, a, b, strong, i, em, u, s, sup, sub')) return;
  const {style} = element;
  const decoration = (style.textDecorationLine || style.textDecoration).split(/\s+/);
  const marks = [
    [style.fontWeight === 'bold' || Number(style.fontWeight) >= 600, 'strong', 'strong, b'],
    [/^(?:italic|oblique)(?:\s|$)/.test(style.fontStyle), 'em', 'em, i'],
    [decoration.includes('underline'), 'u', 'u'],
    [decoration.includes('line-through'), 's', 's'],
    [style.verticalAlign === 'super', 'sup', 'sup'],
    [style.verticalAlign === 'sub', 'sub', 'sub'],
  ] as const;
  let content = element;
  for (const [enabled, tag, selector] of marks) {
    if (!enabled || element.closest(selector)) continue;
    const mark = element.ownerDocument.createElement(tag);
    mark.append(...Array.from(content.childNodes));
    content.append(mark);
    content = mark;
  }
}
function markNumericCells(body:HTMLElement){
  // Keep authored alignment and make monetary amounts, percentages and plain
  // numbers right aligned without converting the source text or its notation.
  for(const table of body.querySelectorAll('table')){
    const rows=Array.from(table.rows,row=>Array.from(row.cells));
    for(const cell of rows.flat()){
      const value=cell.textContent?.trim().replace(/^\((.*)\)$/,'$1').trim()??'';
      if(cell.tagName==='TD'&&!cell.style.textAlign&&/^[+\-−]?\s*\p{Sc}?\s*(?:\d+(?:[.,'’\s]\d+)*|[.,]\d+)(?:\s*[%‰×\p{Sc}])?$/u.test(value)){
        cell.classList.add('numeric-cell');
      }
    }
    // Column headings can follow the numbers in simple, unmerged tables.
    if(rows.some(row=>row.some(cell=>cell.colSpan!==1||cell.rowSpan!==1)))continue;
    const dataRows=rows.slice(1).filter(row=>row.some(cell=>cell.tagName==='TD'));
    if(!dataRows.length)continue;
    for(const [i,cell] of (rows[0]??[]).entries()){
      if(cell.tagName==='TH'&&!cell.style.textAlign&&dataRows.every(row=>row[i]?.classList.contains('numeric-cell'))){
        cell.classList.add('numeric-cell');
      }
    }
  }
}
function formatTextbookExhibits(body:HTMLElement){
  const tableLabel=/^(?:table|tabela|табела)\s+\d+(?=[\s.\-–—:]|$)/iu;
  const figureLabel=/^(?:figure|fig\.?|slika|слика)\s+\d+(?=[\s.\-–—:]|$)/iu;
  const isLabel=(node:Element|null,label:RegExp):node is HTMLParagraphElement=>
    !!node?.matches('p')&&!node.querySelector('img')&&label.test(node.textContent?.trim()??'');
  for(const table of body.querySelectorAll('table')){
    const label=table.previousElementSibling;
    if(!table.caption&&isLabel(label,tableLabel)){
      table.createCaption().append(...label.childNodes);
      label.remove();
    }
    const first=table.rows[0];
    if(!table.tHead&&first&&Array.from(first.cells).every(cell=>cell.tagName==='TH'&&cell.scope!=='row')){
      table.createTHead().append(first);
    }
  }
  for(const image of body.querySelectorAll('p,figure')){
    const label=image.nextElementSibling;
    if(!isLabel(label,figureLabel)||!image.querySelector('img')||image.querySelector('figcaption'))continue;
    if(image.matches('p')&&(image.textContent?.trim()||image.querySelectorAll('img').length!==1||image.closest('figure')))continue;
    const figure=image.matches('figure')?image:body.ownerDocument.createElement('figure');
    if(figure!==image){image.before(figure);figure.append(image);}
    const caption=body.ownerDocument.createElement('figcaption');
    caption.append(...label.childNodes);figure.append(caption);label.remove();
  }
  markNumericCells(body);
}
function cleanBody(raw:string,book:PublicationSource,sceneBreak:string,targets:Map<string,string>|undefined,genre?:BookStyle['sampleGenre'],
  report?:(kind:EditionIssueKind)=>void,cleanDocument?:Document){
  if(!raw.trim())return '';
  const el=(cleanDocument??document.implementation.createHTMLDocument('')).createElement('div');
  raw=portableEditorHtml(raw,book.gallery);
  if(raw.includes('src="gallery:')){
    const template=document.createElement('template');
    template.innerHTML=raw;
    for(const img of template.content.querySelectorAll('img[src^="gallery:"]')){
      img.setAttribute('src',projectImageSrc(book.gallery,img.getAttribute('src')??'')??'');
    }
    raw=template.innerHTML;
  }
  el.innerHTML=DOMPurify.sanitize(raw,{ALLOWED_TAGS:['p','div','span','br','strong','b','em','i','u','s','sup','sub','ul','ol','li','blockquote','pre','code','h1','h2','h3','h4','h5','h6','hr','img','a','table','caption','thead','tbody','tfoot','tr','th','td','figure','figcaption','section','aside'],ALLOWED_ATTR:['href','src','alt','width','height','class','data-block','data-editor-table-borderless','style','start','value','reversed','colspan','rowspan','scope'],ALLOW_DATA_ATTR:false});
  for(const n of Array.from(el.querySelectorAll<HTMLElement>('*'))){
    const old=n.getAttribute('data-block')||n.className;
    n.removeAttribute('class');n.removeAttribute('data-block');
    // Convert editor marks before the publication preset replaces source CSS.
    preserveInlineEmphasis(n);
    const tableStyle=n.matches('table,tr,th,td')?[tableFormatting(n),pastedEditorialFormat(n,n.style.cssText).css].filter(Boolean).join(' '):'';
    n.removeAttribute('style');
    if(tableStyle){
      n.setAttribute('style',tableStyle);
      // Paged.js treats an inline style with implicit display as undisplayed.
      n.style.display=n.tagName==='TABLE'?'table':'table-cell';
    }
    if(n.tagName==='IMG'){
      const src=projectImageSrc(book.gallery,n.getAttribute('src')??'');
      if(src&&embeddedImage(src))n.setAttribute('src',src);
      else {report?.('image');n.replaceWith(el.ownerDocument.createTextNode(n.getAttribute('alt')??''));continue;}
    }
    if(targets&&n.tagName==='A'&&n.getAttribute('href')?.startsWith('#')){
      const href=n.getAttribute('href')!;
      const target=href.startsWith('#note/')?targets.get(href.slice(6)):undefined;
      if(target)n.setAttribute('href','#'+target);else n.removeAttribute('href');
    }
    if(n.tagName==='A' && !/^(https?:\/\/|mailto:|#)/i.test(n.getAttribute('href')??''))n.removeAttribute('href');
    if(n.tagName==='HR' || (['P','DIV'].includes(n.tagName)&&!n.children.length && /^(?:\*\s*\*\s*\*|#\s*#\s*#)$/.test((n.textContent??'').trim()))){n.outerHTML=sceneBreak;continue;}
    if(['letter','verse','aside'].includes(old))n.className=old;
    if(n.tagName==='DIV' && !n.querySelector('div,p,h1,h2,h3,h4,h5,h6,ul,ol,table,section,figure,blockquote,pre') && !n.className){
      const p=document.createElement('p');p.append(...Array.from(n.childNodes));n.replaceWith(p);
    }
  }
  if(el.childNodes.length && !el.querySelector('p,div,section,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,pre,figure,aside')){const p=document.createElement('p');p.append(...Array.from(el.childNodes));el.append(p);}
  if(genre==='Investing')markNumericCells(el);
  if(genre==='Textbook')formatTextbookExhibits(el);
  return el.innerHTML;
}
function markVerseStanzas(body:HTMLElement){
  // A paragraph with its own line breaks is a stanza. Plain paragraphs can be
  // individual lines, so leave their spacing and any authored blank rows intact.
  for(const paragraph of body.querySelectorAll('p')){
    if(paragraph.textContent?.trim()&&paragraph.querySelector('br')&&
      !paragraph.closest('blockquote,table,aside,.letter,.aside')){
      paragraph.classList.remove('opening');
      paragraph.classList.add('verse');
    }
  }
  // Paged.js rewrites adjacent-sibling CSS before pagination. Mark the gap
  // explicitly so preview, print and the reflowable edition use the same break.
  for(const stanza of body.querySelectorAll('pre,.verse')){
    if(stanza.previousElementSibling?.matches('pre,.verse'))stanza.classList.add('stanza-gap');
  }
}
function openingBody(html:string,poetry=false){
  const doc=document.createElement('div');doc.innerHTML=html;
  if(poetry)markVerseStanzas(doc);
  const first=Array.from(doc.querySelectorAll('p')).find(p=>p.textContent?.trim()&&!p.closest('blockquote,aside,figure,table,ul,ol,pre,.letter,.verse,.aside'));
  if(first){
    first.classList.add('opening');
    const walker=document.createTreeWalker(first,NodeFilter.SHOW_TEXT);
    // Count words across inline markup so an italic syllable does not consume a word.
    const leadEnd=/^\s*\S+(?:\s+\S+){0,3}/u.exec(first.textContent??'')?.[0].length??0;
    const texts:Text[]=[];
    while(walker.nextNode())texts.push(walker.currentNode as Text);
    let remaining=leadEnd;
    for(const text of texts){
      if(!remaining)break;
      const count=Math.min(remaining,text.length);
      if(!count)continue;
      if(count<text.length)text.splitText(count);
      const span=document.createElement('span');span.className='lead';text.replaceWith(span);span.append(text);
      remaining-=count;
    }
  }
  return doc;
}
function chapterHead(title:string,index:number,s:BookStyle,art?:string){
  const num=chapterNumber(index,s.numbering);
  return '<header class="chapter-head">'+(art?'<img class="chapter-art" alt="" src="'+escapeText(art)+'"/>':'')+
    (s.ornament==='None'?'':'<div class="ornament">'+glyphs[s.ornament]+'</div>')+
    (num?'<div class="number">'+escapeText(num)+'</div>':'')+'<h1>'+escapeText(title)+'</h1></header>';
}
function special(page:SpecialPage,book:PublicationSource,style:BookStyle,chapters:Leaf[]):Leaf {
  const content:Record<SpecialPage,string>={
    'Title page':'<header class="title-page"><h1>'+escapeText(book.title)+'</h1><p>'+escapeText(book.author)+'</p></header>',
    Copyright:paras(style.copyright||('© '+book.author).trim()),
    Dedication:paras(style.dedication),Contents:'<nav class="contents">'+chapters.map(ch=>'<p><a href="#'+ch.id+'">'+escapeText(ch.title)+'</a></p>').join('')+'</nav>',
    'About the author':paras(style.biography),Colophon:paras(style.colophon)
  };
  return {id:'matter-'+page.toLowerCase().replaceAll(' ','-'),title:page,kind:'special',html:page==='Title page'?content[page]:'<h1>'+escapeText(page)+'</h1>'+content[page]};
}
export const defaultSampleGenre='Literary Fiction' as const;
type GenreProof=Extract<Proof,'Chapter opening'|'Body text'|'Scene break'|'Special blocks'>;
function genreProof(s:BookStyle,proof:GenreProof,art?:string):Publication{
  const genre=s.sampleGenre??defaultSampleGenre;
  const sample=genreSamples[genre];
  const result=(html:string,kind:Leaf['kind']='special'):Publication=>({
    title:sample.title,lang:'en',author:'',sections:html?[{id:'genre-sample',kind,title:sample.title,html}]:[],
  });
  if(proof==='Scene break'){
    const prose=sample.passages.filter((p):p is string=>typeof p==='string'&&!p.includes('[^'));
    return result(prose.length>1?paras(prose[0])+divider(s)+paras(prose[1]):'');
  }
  const passages=sample.passages.map(p=>{
    if(typeof p==='string')return paras(p);
    if('heading' in p)return '<h2>'+escapeText(p.heading)+'</h2>';
    if('subheading' in p)return '<h3>'+escapeText(p.subheading)+'</h3>';
    if('aside' in p)return '<aside>'+escapeText(p.aside)+'</aside>';
    if('quote' in p)return '<blockquote>'+escapeText(p.quote)+'</blockquote>';
    if('stanza' in p)return '<p class="verse">'+p.stanza.map(escapeText).join('<br/>')+'</p>';
    if('steps' in p)return '<ol>'+p.steps.map(step=>'<li>'+escapeText(step)+'</li>').join('')+'</ol>';
    if('references' in p)return '<section class="academic-bibliography"><h2>Bibliography</h2>'+p.references.map(paras).join('')+'</section>';
    if('table' in p){
      const head=p.table.columns.map(cell=>'<th scope="col">'+escapeText(cell)+'</th>').join('');
      const body=p.table.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escapeText(cell)+'</td>').join('')+'</tr>').join('');
      const caption=p.table.caption?'<caption>'+escapeText(p.table.caption)+'</caption>':'';
      return '<table style="margin:.8em 0">'+caption+'<thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table>';
    }
    const availableHeight=trims[s.trim][1]-s.top-s.bottom;
    if(p.balloons){
      const balloons=p.balloons.map(({lines,top,left})=>
        '<span class="comic-balloon" style="top:'+top+'%;left:'+left+'%">'+lines.map(escapeText).join('<br/>')+'</span>',
      ).join('');
      return '<figure class="comic-specimen" style="max-width:'+Math.round(availableHeight*.48)+'mm">'+
        '<img src="publish-samples/'+p.picture+'.webp" alt="'+escapeText(p.alt)+'"/>'+
        '<figcaption><span class="comic-narration">'+escapeText(p.caption)+'</span>'+balloons+'</figcaption></figure>';
    }
    const height=s.pictureBookPages?pictureBookArtHeight(s):Math.round(availableHeight*.72);
    const caption=escapeText(p.caption).replace(/\n/g,'<br/>');
    if(genre==='Investing'||genre==='Textbook'){
      return '<figure><img src="publish-samples/'+p.picture+'.webp" alt="'+escapeText(p.alt)+'"/><figcaption>'+caption+'</figcaption></figure>';
    }
    return '<figure style="margin:0;break-inside:avoid"><img src="publish-samples/'+p.picture+'.webp" alt="'+escapeText(p.alt)+'" style="display:block;width:100%;max-height:'+height+'mm;object-fit:contain"/><figcaption style="margin-top:.65em">'+caption+'</figcaption></figure>';
  }).join('');
  const body=openingBody(passages,genre==='Poetry');
  if(genre==='Investing')markNumericCells(body);
  if(genre==='Textbook')formatTextbookExhibits(body);
  const opening=genre==='Academic'?academicFootnotes(body.innerHTML,'genre-sample').html:body.innerHTML;
  if(proof==='Special blocks'){
    body.innerHTML=opening;
    return result(specialBlocks(body,s));
  }
  const showHeading=proof==='Chapter opening'&&!s.pictureBookPages;
  return result((showHeading?chapterHead(sample.title,1,s,art):'')+opening,'chapter');
}
function bookLanguage(language?:string){
  const named:Record<string,string>={english:'en',serbian:'sr',srpski:'sr',french:'fr',german:'de',italian:'it',spanish:'es',russian:'ru',croatian:'hr'};
  return named[(language??'').toLowerCase()] || (/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(language??'')?language!:'en');
}
export type BinderChapterChoice={node:NoteNode;path:string;ancestors:NoteNode[];number:number};
export function binderChapterChoices(book:ManuscriptSource):BinderChapterChoice[]{
  const choices:BinderChapterChoice[]=[];
  let chapterCount=0;
  function visit(nodes:NoteNode[],ancestors:NoteNode[],parentPath:string,parentNumber:number){
    for(const node of nodes){
      if(node.hidden)continue;
      const path=parentPath?parentPath+' / '+node.title:node.title;
      const number=node.kind==='chapter'?++chapterCount:parentNumber;
      if(node.kind!=='act')choices.push({node,path,ancestors,number:number||1});
      if(node.children.length)visit(node.children,[...ancestors,node],path,number);
    }
  }
  visit(book.sections.binder??[],[],'',0);
  return choices;
}

// Each thumbnail shows one sheet. Keep the complete chapter for the opened proof.
function firstSheetExcerpt(body:HTMLElement){
  const doc=body.ownerDocument;
  const walker=doc.createTreeWalker(body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  const range=doc.createRange();
  let remaining=4600,images=0;
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    if(node.nodeType===3){
      const text=node as Text;
      if(text.length<=remaining){remaining-=text.length;continue;}
      const cut=remaining>0&&/[\uD800-\uDBFF]/.test(text.data[remaining-1])?remaining-1:remaining;
      range.setStart(text,cut);
    }else if(node.nodeName==='IMG'&&++images>4){
      range.setStartBefore(node);
    }else continue;
    range.setEnd(body,body.childNodes.length);
    range.deleteContents();
    break;
  }
  return body.innerHTML;
}
export function prepareChapterSample(book:PublicationSource,choice:BinderChapterChoice){
  const passages:string[]=[];
  const targets=new Map<string,string>();
  function collect(node:NoteNode){
    if(node.content){
      const html=cleanBody(node.content,book,'<hr>',targets);
      if(html.replace(/<[^>]+>|&nbsp;/g,'').trim()||/<img\b/i.test(html))passages.push(html);
    }
    for(const child of node.children){
      if(!child.hidden&&child.kind!=='chapter'&&child.kind!=='act')collect(child);
    }
  }
  collect(choice.node);
  return chapterSample(choice.node.title,choice.number,passages.join('<hr>'));
}
function chapterSample(title:string,number:number,html:string){
  const body=openingBody(html);
  return {title,number,full:body.innerHTML,excerpt:firstSheetExcerpt(body)};
}
function hasPassage(html:string){
  return !!html.replace(/<[^>]+>|&nbsp;/g,'').trim()||/<img\b/i.test(html);
}
function isPart(node:NoteNode,content:string){
  return node.kind === 'act' || (node.kind !== 'chapter' && (node.kind === 'folder' || node.children.length > 0) && !hasPassage(content));
}
function artworkOnlyPage(html:string){
  const body=document.createElement('div');body.innerHTML=html;
  const images=body.querySelectorAll('img');
  if(images.length!==1||body.textContent?.trim()||body.querySelector('table,hr,[role="separator"]'))return;
  const artwork=images[0].closest('a[href]')??images[0];
  return '<figure class="comic-sheet">'+artwork.outerHTML+'</figure>';
}
function chapterLayout(title:string,number:number,style:BookStyle,content:string,body:string,art?:string){
  const artwork=(style.artworkOnlyPages||style.pictureBookPages)?artworkOnlyPage(content):undefined;
  return artwork??(style.pictureBookPages?'':chapterHead(title,number,style,art))+body;
}
export type ChapterSample=ReturnType<typeof prepareChapterSample>;
export function chapterSpecimen(book:PublicationSource,s:BookStyle,sample:ChapterSample,thumbnail:boolean):Publication{
  const bibliography=s.sampleGenre==='Academic'&&isBibliography(sample.title);
  let body=(thumbnail?sample.excerpt:sample.full).replaceAll('<hr>',divider(s));
  if(s.sampleGenre==='Poetry'||s.sampleGenre==='Investing'||s.sampleGenre==='Textbook'){
    const content=document.createElement('div');content.innerHTML=body;
    if(s.sampleGenre==='Poetry')markVerseStanzas(content);
    else if(s.sampleGenre==='Textbook')formatTextbookExhibits(content);
    else markNumericCells(content);
    body=content.innerHTML;
  }
  if(s.sampleGenre==='Academic'){
    body=academicFootnotes(body,'binder-sample').html;
    if(bibliography)body='<section class="academic-bibliography"><h1>'+escapeText(sample.title)+'</h1>'+body+'</section>';
  }
  return {title:book.title,author:book.author,lang:bookLanguage(book.language),sections:[
    {id:'binder-sample',kind:bibliography?'special':'chapter',title:sample.title,
      html:bibliography?body:chapterLayout(sample.title,sample.number,s,sample.full,body,projectImageSrc(book.gallery,s.chapterImage))}
  ]};
}
export function publication(book:PublicationSource,s:BookStyle,proof:Proof='Manuscript'):Publication{
  if (proof==='Chapter opening'||proof==='Body text'||proof==='Scene break'||proof==='Special blocks'){
    return genreProof(s,proof,projectImageSrc(book.gallery,s.chapterImage));
  }
  if(proof!=='Manuscript')return projectStyleProof(book,s,proof,null);
  return prepareEdition(book,s).book;
}

export function prepareEdition(book:PublicationSource,s:BookStyle,rows=manuscriptEntries(book)):PreparedEdition{
  const issues:EditionIssue[]=[];
  const cleanDocument=document.implementation.createHTMLDocument('');
  const chapters:Leaf[]=[];let index=0,footnoteNumber=0;
  const academic=s.sampleGenre==='Academic';
  const chapterImage=projectImageSrc(book.gallery,s.chapterImage);
  const art=embeddedImage(chapterImage)?chapterImage:undefined;
  const coverImage=projectImageSrc(book.gallery,book.cover?.image);
  if(book.cover?.image&&!embeddedImage(coverImage))issues.push({kind:'cover',title:'Cover image',count:1});
  if(s.chapterImage&&!art)issues.push({kind:'chapter-art',title:'Chapter image',count:1});
  const entries=rows.filter(row=>row.included).map((row,i)=>{
    const {node,parentPath}=row;
    const counts=new Map<EditionIssueKind,number>();
    const report=(kind:EditionIssueKind)=>counts.set(kind,(counts.get(kind)??0)+1);
    const content=cleanBody(node.content??'',book,divider(s),undefined,s.sampleGenre,report,cleanDocument);
    return {row,id:'entry-'+i,content,hasContent:hasPassage(content),report,recordIssues:()=>{
      for(const [kind,count] of counts)issues.push({kind,title:node.title,path:parentPath,count});
    }};
  });
  const byNote=new Map(entries.map(entry=>[entry.row.node.id,entry]));
  const skipped=new Set<string>();
  function hasSection(node:NoteNode):boolean{
    let children=false;
    for(const child of node.children)children=hasSection(child)||children;
    const entry=byNote.get(node.id);
    if(!entry)return children;
    if(node.kind==='folder'&&!entry.hasContent&&!children){skipped.add(node.id);return false;}
    return true;
  }
  for(const node of book.sections.binder??[])hasSection(node);
  const targets=new Map<string,string>();
  for(const {row:{node},id} of entries)if(!skipped.has(node.id))targets.set(node.id,id);
  const editionAnchors=new Set(targets.values());
  let hasContent=false;
  for(const entry of entries){
    const {row:{node,hidden},id,report,recordIssues}=entry;
    if(skipped.has(node.id)){
      report('empty-folder');recordIssues();continue;
    }
    if(hidden)report('hidden');
    let {content}=entry;
    if(content.includes('href="#')){
      const body=cleanDocument.createElement('div');body.innerHTML=content;
      for(const link of body.querySelectorAll('a[href^="#"]')){
        const href=link.getAttribute('href')!;
        const fragment=href.slice(1);
        const target=href.startsWith('#note/')?targets.get(href.slice(6)):editionAnchors.has(fragment)?fragment:undefined;
        if(target)link.setAttribute('href','#'+target);
        else {link.removeAttribute('href');report('link');}
      }
      content=body.innerHTML;
    }
    const part=isPart(node,content);
    if(!part&&!entry.hasContent&&(!node.children.length||s.pictureBookPages))report('empty-note');
    if(entry.hasContent)hasContent=true;
    const bibliography=academic&&isBibliography(node.title)&&entry.hasContent;
    const leaf:Leaf={id,title:node.title,kind:bibliography?'special':part?'part':'chapter',html:''};
    if(!part&&!bibliography)index++;
    leaf.html=bibliography?'<section class="academic-bibliography"><h1>'+escapeText(node.title)+'</h1>'+content+'</section>':
      part?'<h1>'+escapeText(node.title)+'</h1>'+content:
      chapterLayout(node.title,index,s,content,openingBody(content,s.sampleGenre==='Poetry').innerHTML,art);
    if(academic){
      const formatted=academicFootnotes(leaf.html,leaf.id,footnoteNumber);
      leaf.html=formatted.html;footnoteNumber=formatted.number;
    }
    chapters.push(leaf);
    recordIssues();
  }
  const front=s.pages.filter(p=>!['About the author','Colophon'].includes(p));
  const back=s.pages.filter(p=>['About the author','Colophon'].includes(p));
  return {hasContent,issues,book:{title:book.title,author:book.author,lang:bookLanguage(book.language),
    coverImage:embeddedImage(coverImage)?coverImage:undefined,
    sections:[...front.map(p=>special(p,book,s,chapters)),...chapters,...back.map(p=>special(p,book,s,chapters))]}};
}
// Share the opening (right-hand) margins with the paged print layout.
export function pageMargins(s:BookStyle){
  return [s.top,s.outer,s.bottom,s.inner].map(mm=>mm+'mm').join(' ');
}
function specialBlocks(body:HTMLElement,s:BookStyle){
  const selector='blockquote,h2,h3,h4,h5,h6,.letter,pre,.verse,aside,.aside,table'+
    (s.sampleGenre==='Textbook'||s.sampleGenre==='Self-Help'?',figure,ol':s.sampleGenre==='Investing'?',figure':'');
  return Array.from(body.querySelectorAll(selector)).filter(n=>!n.parentElement?.closest(selector)).map(n=>n.outerHTML).join('');
}
export function projectStyleProof(book:PublicationSource,s:BookStyle,proof:Proof,sample:ChapterSample|null,thumbnail=false,edition?:Publication):Publication{
  const model:Publication={title:book.title,author:book.author,lang:bookLanguage(book.language),sections:[]};
  if(proof==='Manuscript')return edition??publication(book,s);
  if(proof==='Chapter opening'&&sample)return chapterSpecimen(book,s,sample,thumbnail);
  if(proof==='Chapter opening'||proof==='Title page')return {...model,sections:[special('Title page',book,s,[])]};
  if(proof==='Body text'||proof==='Scene break'||proof==='Special blocks'){
    if(!sample)return model;
    const body=document.createElement('div');body.innerHTML=sample.full;
    if(s.sampleGenre==='Investing')markNumericCells(body);
    if(s.sampleGenre==='Textbook')formatTextbookExhibits(body);
    let html=body.innerHTML;
    if(proof==='Scene break'){
      const hr=body.querySelector('hr');
      html=hr?(hr.previousElementSibling?.outerHTML??'')+'<hr>'+(hr.nextElementSibling?.outerHTML??''):'';
    }else if(proof==='Special blocks')html=specialBlocks(body,s);
    if(html)model.sections.push({id:'binder-passage',kind:'special',title:sample.title,html:html.replaceAll('<hr>',divider(s))});
    return model;
  }
  const contents=proof==='Contents'?(edition??prepareEdition(book,s).book).sections.filter(section=>section.id.startsWith('entry-')):[];
  return {...model,sections:[special(proof,book,s,contents)]};
}
export function bookCss(s:BookStyle,medium:'print'|'screen'|'ebook'){
  const print=medium==='print',reader=medium==='ebook';
  const poetry=s.sampleGenre==='Poetry';
  const academic=s.sampleGenre==='Academic';
  const graphicNovels=s.sampleGenre==='Graphic Novels';
  const investing=s.sampleGenre==='Investing';
  const textbook=s.sampleGenre==='Textbook';
  const narrativeNonfiction=s.sampleGenre==='Biography'||s.sampleGenre==='Memoir';
  const practicalNonfiction=investing||academic||textbook||s.sampleGenre==='Self-Help'||s.sampleGenre==='Business';
  const quietFrontMatter=narrativeNonfiction||practicalNonfiction;
  const fictionLayout=s.bodyFont==='EB Garamond'
    ? s.sampleGenre==='Literary Fiction'||s.sampleGenre==='Fantasy'||s.sampleGenre==='Science Fiction'||
      s.sampleGenre==='Suspense'||s.sampleGenre==='Romance'||s.sampleGenre==='Adventure'||s.sampleGenre==='Historical Fiction'||
      s.sampleGenre==='Young Adult'
    : (s.bodyFont==='Source Serif 4'&&(s.sampleGenre==='Fantasy'||s.sampleGenre==='Mystery'||s.sampleGenre==='Short Stories'))||
      (s.bodyFont==='Tinos'&&s.sampleGenre==='Thriller')||
      (s.bodyFont==='Alegreya'&&s.sampleGenre==='Horror');
  const accent=reader?'currentColor':s.accent;
  const metrics=reader?'':'color:'+s.ink+';font-size:'+(print?s.size+'pt':(s.size/11)+'em')+';line-height:'+s.leading+';';
  const [w,h]=trims[s.trim];
  const rules=(Object.entries({Quote:'blockquote',Subheading:'h2,h3,h4,h5,h6',Letter:'.letter',Verse:'pre,.verse',Aside:'aside,.aside'}) as [BlockName,string][]).map(([k,selector])=>{
    const b=s.blocks[k];return selector+'{font-size:'+b.size+'em;font-style:'+(b.italic?'italic':'normal')+';text-align:'+b.align+';'+(b.rule?'border-inline-start:2px solid '+accent+';padding-inline-start:1em;':'')+'}';
  }).join('\n');
  return `
*{box-sizing:border-box}html,body{margin:0}body{font-family:${fontStacks[s.bodyFont]};${metrics}overflow-wrap:break-word}
article{display:block}p{margin:0 0 ${s.paragraphGap}em;text-indent:${s.indent}em;text-align:${s.align};hyphens:${s.hyphens?'auto':'manual'};orphans:2;widows:2}p:empty{min-height:1em}
h1,h2,h3,h4,h5,h6{font-family:${fontStacks[s.headingFont]};color:${reader?'inherit':s.heading};line-height:1.16;break-after:avoid}
h1{margin:.45em 0 .8em;font-size:${s.headingSize/s.size}em}img{max-width:100%;height:auto;max-height:${print?(h-s.top-s.bottom-8)+'mm':'65vh'};object-fit:contain}
blockquote p,aside p,.letter p,.verse p,.aside p{text-align:inherit;text-indent:0}a{color:inherit}
table{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid #aaa;padding:.3em;vertical-align:top;overflow-wrap:anywhere}
table[data-editor-table-borderless="true"] > :is(thead,tbody,tfoot) > tr > :is(td,th){border-color:transparent}
:is(td,th) > :is(p,div){text-align:inherit;text-indent:0;margin-block:0}
pre,.verse{white-space:pre-wrap;font-family:inherit}blockquote,aside,.letter,pre{margin:1em}
.chapter-head{text-align:${s.chapterAlign};padding-top:${print?h*s.sink/100+'mm':s.sink/3+'em'};margin:0 0 ${s.chapterGap}em;break-inside:avoid;break-after:avoid}
.chapter-head h1{margin:.3em 0 0${s.chapterItalic?';font-style:italic':''}${s.chapterItalic||s.chapterWeight==='Regular'?';font-weight:400':''}}.chapter-art{max-height:5em;max-width:80%}.ornament,.scene,.number{color:${accent}}.number{font-size:.85em;letter-spacing:.12em}.scene{text-align:center;margin:${s.dividerGap}em 0;min-height:.35em;break-after:avoid}
.opening{text-indent:${s.firstIndent?s.indent:0}em}.lead{font-variant:${s.smallCaps?'small-caps':'normal'}}
${poetry?`article.chapter p{white-space:pre-wrap}article.chapter p:empty{min-height:${s.leading}em}
article.chapter .verse,article.chapter pre{margin:0;orphans:2;widows:2}
article.chapter .stanza-gap{margin-top:${s.paragraphGap||s.leading}em}
article.chapter .verse .lead{font-variant:normal}`:''}
${s.artworkOnlyPages||s.pictureBookPages?`.comic-sheet{margin:0;break-inside:avoid}
.comic-sheet img{display:block;margin-inline:auto;width:auto;height:auto;${print?'max-height:'+(h-s.top-s.bottom-1)+'mm;':''}}`:''}
${s.pictureBookPages?`article.chapter figure:not(.comic-sheet){margin:0;break-inside:avoid}
article.chapter figcaption{margin-top:.65em;text-align:${s.align}}
article.chapter figure:not(.comic-sheet) img,article.chapter>p>img,article.chapter>p>a>img{display:block;margin-inline:auto;${print?'max-height:'+pictureBookArtHeight(s)+'mm;':''}}
.title-page p{font-size:${14/s.size}em;line-height:1.3}
article#matter-copyright p{font-size:${11/s.size}em;line-height:1.35}
article#matter-copyright h1{font-size:${20/s.size}em}`:''}
${s.sampleGenre==='Comics'||graphicNovels?`article.chapter figcaption{font-style:italic;text-align:left;margin-top:.5em}
.comic-specimen{position:relative;width:100%;margin:0 auto;break-inside:avoid}
.comic-specimen img{display:block;width:100%}
article.chapter .comic-specimen figcaption{position:absolute;inset:0;margin:0}
.comic-narration,.comic-balloon{position:absolute;border:1px solid #222;background:#fff;color:#111;padding:.35em .6em;print-color-adjust:exact}
.comic-narration{inset-block-start:2%;inset-inline-start:3%}
.comic-balloon{border-radius:50%;text-align:center;font-style:normal}
.comic-balloon::after{content:"";position:absolute;width:.5em;height:.5em;background:#fff;border:solid #222;border-width:0 0 1px 1px;transform:rotate(-28deg);bottom:-.3em;left:42%}`:''}
${graphicNovels?'.comic-narration{max-width:62%}.comic-balloon::after{left:16%}':''}
${graphicNovels&&print?`article.chapter figure:not(.comic-specimen):has(figcaption){margin-inline:0;break-inside:avoid}
article.chapter figure:not(.comic-specimen):has(figcaption) img{display:block;margin-inline:auto;max-height:${captionedArtHeight(s)}mm}`:''}
${investing?`table{font-size:${investingTableScale}em;line-height:1.25;font-variant-numeric:lining-nums tabular-nums;margin:1em 0}
table:not([data-editor-table-borderless="true"]){border-top:.75pt solid #888;border-bottom:.75pt solid #888}
td,th{border-width:0 0 .5pt;text-align:left}thead th,thead td{border-bottom-width:1pt}
.numeric-cell{text-align:right}
caption{caption-side:top;padding-bottom:.4em;font-size:${investingCaptionScale/investingTableScale}em;font-weight:700;text-align:left;break-after:avoid}
figure{margin:1em 0;break-inside:avoid}
figure img{display:block;margin-inline:auto;max-height:${print?captionedArtHeight(s)+'mm':'60vh'}}
figcaption{margin-top:.4em;font-size:${investingCaptionScale}em;line-height:1.25;text-align:left}
`:''}
${textbook?`h2{margin:1.05em 0 .35em}
article h3,article h4,article h5,article h6{font-size:${s.blocks.Subheading.size*textbookMinorHeadingScale}em;margin:.8em 0 .35em}
table{font-size:${textbookTableScale}em;line-height:1.25;font-variant-numeric:lining-nums tabular-nums;margin:.9em 0}
caption,figcaption{font-family:${fontStacks[s.headingFont]};text-align:left;line-height:1.25}
caption{caption-side:top;font-size:${textbookCaptionScale/textbookTableScale}em;font-weight:700;padding-bottom:.4em;break-after:avoid}
thead{display:table-header-group}thead th,thead td{font-family:${fontStacks[s.headingFont]};font-weight:700;border-bottom:1pt solid #777}
table[data-editor-table-borderless="true"] td,table[data-editor-table-borderless="true"] th{border-color:transparent}
td,th{text-align:left;padding:.42em .55em}tr{break-inside:avoid}.numeric-cell{text-align:right}
figure{margin:1em 0;break-inside:avoid}
figure img,article.chapter>p>img,article.chapter>p>a>img{display:block;margin:0 auto;max-height:${print?captionedArtHeight(s)+'mm':'60vh'}}
figure>p{margin:0}
figcaption{margin-top:.45em;font-size:${textbookCaptionScale}em}
ol{margin:.45em 0 .9em;padding-inline-start:1.8em}
ol>li{margin:.42em 0;break-inside:avoid}
ol>li>p{margin-bottom:.25em}
aside,.aside{margin:1em 0}
`:''}
${fictionLayout||quietFrontMatter?'.scene+p{text-indent:0}':''}
${practicalNonfiction?`.chapter-head .number{font-family:${fontStacks[s.headingFont]};font-weight:700}
.chapter h2+p,.chapter h3+p,.chapter h4+p,.chapter h5+p,.chapter h6+p{text-indent:0}`:''}
${academic?`blockquote{margin:.8em ${academicHangingIndent}mm;line-height:1.3}
.academic-bibliography>p{font-size:${academicBibliographyScale}em;text-align:left;text-indent:-${academicHangingIndent}mm;padding-left:${academicHangingIndent}mm;margin:.35em 0;hyphens:manual;overflow-wrap:anywhere}
.academic-bibliography h1{font-weight:400}
.academic-notes{border-top:1px solid currentColor;margin-top:1em;padding-top:.5em;font-size:${academicNoteScale}em;line-height:1.25}
.academic-notes aside{margin:.4em 0}
${print?`.academic-footnote{float:footnote;font-size:${academicNoteScale}em;line-height:1.25;text-indent:0;text-align:left}
@page{@footnote{border-top:.5pt solid #666;padding-top:.4em}}`:''}`:''}
${s.initial==='Normal'?'':'.opening::first-letter{font-family:'+fontStacks[s.headingFont]+';color:'+accent+';'+(s.initial==='Drop cap'?'float:left;font-size:3em;line-height:.85;margin:.07em .08em 0 0':'font-size:1.9em;line-height:.9')+'}'}
.title-page{text-align:center;padding-top:${print?h*.19+'mm':'4em'}}.title-page p{text-align:center;text-indent:0}.contents p{text-indent:0;text-align:left;margin:.4em 0}.contents a{text-decoration:none}
${rules}
${print?`@page{size:${w}mm ${h}mm;margin:${pageMargins(s)};@top-center{content:${s.running?'string(booktitle)':'none'};font:9pt ${fontStacks[s.headingFont]};color:${accent}}@bottom-center{content:${s.folios?'counter(page)':'none'};font:9pt ${fontStacks[s.bodyFont]}}}
@page titleleaf{@top-center{content:none}@bottom-center{content:none}}article#matter-title-page${fictionLayout||poetry||graphicNovels||quietFrontMatter?',article#matter-copyright,article#matter-dedication':''}${quietFrontMatter?',article#matter-contents':''}{page:titleleaf}
@page:left{margin-left:${s.outer}mm;margin-right:${s.inner}mm}@page:blank{@top-center{content:none}@bottom-center{content:none}}
article{break-before:page}article.chapter{break-before:${s.recto?'right':'page'}}article:first-child{break-before:auto}.book-name{string-set:booktitle content();height:0;overflow:hidden;line-height:0}`:'.book-name{display:none}article+article{margin-top:3em;break-before:page}'}
`;
}
export const bookArticles=(b:Publication,medium:'print'|'reader'='print')=>b.sections.map((s,i)=>'<article class="'+s.kind+'" id="'+s.id+'">'+(i===0?'<div class="book-name" aria-hidden="true">'+escapeText(b.title)+'</div>':'')+(medium==='reader'?linkedAcademicFootnotes(s.html):s.html)+'</article>').join('\n');
export function htmlEdition(b:Publication,s:BookStyle,fontCss=''){
  return '<!doctype html><html lang="'+b.lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeText(b.title)+'</title><style>'+fontCss+'@media screen{'+bookCss(s,'screen')+'body{max-width:42em;margin:auto;padding:2em}}@media print{'+bookCss(s,'print')+'}</style></head><body>'+bookArticles(b,'reader')+'</body></html>';
}
