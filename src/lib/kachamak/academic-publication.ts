const bibliographyTitles=new Set(['bibliography','references','works cited','bibliografija','literatura','библиографија','литература']);
const reference=/\[\^([\p{L}\p{N}_-]+)\]/gu;
const definition=/^\s*\[\^([\p{L}\p{N}_-]+)\]:[ \t\u00a0]*/u;

export const academicNoteScale=9/11;
export const academicBibliographyScale=10/11;
export const academicHangingIndent=6;

export function isBibliography(title:string){
  return bibliographyTitles.has(title.trim().toLowerCase());
}

export function academicFootnotes(html:string,sectionId:string,number=0){
  if(!html.includes('[^'))return {html,number};
  const root=document.createElement('div');root.innerHTML=html;
  const definitions=new Map<string,{paragraph:HTMLParagraphElement;prefix:number}|null>();
  const sourceParagraphs=new Set<HTMLParagraphElement>();
  for(const paragraph of root.querySelectorAll<HTMLParagraphElement>('p')){
    if(paragraph.closest('pre,table,blockquote,figure'))continue;
    const first=paragraph.firstChild;
    if(first?.nodeType!==3)continue;
    const match=definition.exec(first.textContent??'');
    if(!match)continue;
    sourceParagraphs.add(paragraph);
    if(!paragraph.textContent?.slice(match[0].length).trim())continue;
    definitions.set(match[1],definitions.has(match[1])?null:{paragraph,prefix:match[0].length});
  }
  if(!definitions.size)return {html,number};
  const used=new Set<HTMLParagraphElement>();
  for(const paragraph of root.querySelectorAll('p')){
    if(sourceParagraphs.has(paragraph))continue;
    const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT);
    const textNodes:Text[]=[];
    while(walker.nextNode())textNodes.push(walker.currentNode as Text);
    for(const text of textNodes){
      if(text.parentElement?.closest('pre,code,a,table,figure'))continue;
      const replacement=document.createDocumentFragment();
      let offset=0;
      for(const match of text.data.matchAll(reference)){
        const source=definitions.get(match[1]);
        if(!source)continue;
        const clone=source.paragraph.cloneNode(true) as HTMLParagraphElement;
        (clone.firstChild as Text).deleteData(0,source.prefix);
        const note=document.createElement('span');
        note.className='academic-footnote';
        note.id=sectionId+'-footnote-'+String(++number);
        note.dataset.number=String(number);
        note.append(...Array.from(clone.childNodes));
        replacement.append(text.data.slice(offset,match.index),note);
        offset=match.index+match[0].length;
        used.add(source.paragraph);
      }
      if(offset)text.replaceWith(replacement,text.data.slice(offset));
    }
  }
  for(const paragraph of used)paragraph.remove();
  return {html:root.innerHTML,number};
}

export function linkedAcademicFootnotes(html:string,epub=false){
  if(!html.includes('class="academic-footnote"'))return html;
  const root=document.createElement('div');root.innerHTML=html;
  const section=document.createElement('section');
  section.className='academic-notes';section.setAttribute('aria-label','Notes');
  for(const note of root.querySelectorAll<HTMLElement>('.academic-footnote')){
    const call=document.createElement('sup');
    const link=document.createElement('a');
    link.className='academic-note-reference';link.id=note.id+'-ref';link.href='#'+note.id;
    link.textContent=note.dataset.number??'';link.setAttribute('role','doc-noteref');
    const aside=document.createElement('aside');
    aside.id=note.id;aside.setAttribute('role','doc-footnote');
    if(epub){
      link.setAttribute('epub:type','noteref');aside.setAttribute('epub:type','footnote');
    }
    const back=document.createElement('a');
    back.href='#'+link.id;back.textContent=link.textContent+'.';
    back.setAttribute('aria-label','Back to note reference '+link.textContent);
    aside.append(back,' ',...Array.from(note.childNodes));
    section.append(aside);call.append(link);note.replaceWith(call);
  }
  root.append(section);
  return root.innerHTML;
}
