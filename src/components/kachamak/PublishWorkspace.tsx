'use client';
import {useWorkspaceScrollTarget} from './WorkspaceScrollTop';
import {useEffect,useLayoutEffect,useMemo,useReducer,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,Check,Download,FolderTree,Grid2X2,Moon,Settings2,Sun} from 'lucide-react';
import {toast} from 'sonner';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem} from '@/components/ui/dropdown-menu';
import {baseStyle,fontStacks,trims,type BookStyle} from '@/lib/kachamak/book-style';
import {bookFontCss} from '@/lib/kachamak/publish-fonts';
import {binderChapterChoices,bookArticles,bookCss,defaultSampleGenre,escapeText,pageMargins,projectStyleProof,prepareChapterSample,prepareEdition,proofs,publication,type ChapterSample,type Proof,type Publication,type PublicationSource} from '@/lib/kachamak/publication';
import {houseStyleCatalogVersion,withGenreSample} from '@/lib/kachamak/house-styles';
import {galleryImage,galleryImageRef} from '@/lib/kachamak/project-image';
import {findNode,locateNode} from '@/lib/kachamak/utils';
import {useKachamak} from '@/lib/kachamak/store';
import type {NoteNode,Novel} from '@/lib/kachamak/types';
import {PublishManuscript} from './PublishManuscript';
import {manuscriptEntries} from '@/lib/kachamak/publish-manuscript';
import {PublishTools} from './PublishTools';
import {PublishSamplePicker} from './PublishSamplePicker';
import {PublishExportReview,type PublishFormat} from './PublishExportReview';
import {proofDocument,PublishProof,previewModes,type PreviewMode} from './PublishProof';

const btn='inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs hover:bg-white/5 disabled:opacity-40';
const active=' border-amber-400/60 bg-amber-400/10 text-amber-200';
type StyleCard={name:string;style:BookStyle;node:NoteNode};
function styleCards(nodes:NoteNode[]):StyleCard[]{
  return nodes.flatMap(node=>node.hidden?[]:node.bookStyle?[{name:node.title,style:node.bookStyle,node}]:styleCards(node.children));
}
function styleProof(book:PublicationSource,style:BookStyle,proof:Proof,comparison:ChapterSample|null,thumbnail=false,edition?:Publication) {
  if(comparison||edition) return projectStyleProof(book,style,proof,comparison,thumbnail,edition);
  return publication(book, style, proof);
}
function MiniatureFrame({name,source,width,height,scale}:{name:string;source:string;width:number;height:number;scale:number}){
  const [ready,setReady]=useState(false);
  return <iframe title={name+' specimen'} tabIndex={-1} sandbox="allow-same-origin" scrolling="no" loading="lazy" srcDoc={source}
    className="absolute left-0 top-0 origin-top-left border-0" style={{width,height,transform:'scale('+scale+')',visibility:ready?'visible':'hidden'}}
    onLoad={event=>{
      const frame=event.currentTarget,doc=frame.contentDocument;
      if(!doc?.documentElement.hasAttribute('data-style-specimen'))return;
      void doc.fonts.ready.then(()=>{
        if(frame.isConnected&&frame.contentDocument===doc)setReady(true);
      });
    }}/>;
}
function Miniature({book,entry,comparison,selected,choose}:{book:PublicationSource;entry:StyleCard;comparison:ChapterSample|null;selected:boolean;choose:()=>void}){
  const holder=useRef<HTMLDivElement>(null),[width,setWidth]=useState(0);
  useLayoutEffect(()=>{
    const element=holder.current;
    if(!element)return;
    setWidth(element.clientWidth);
    const observer=new ResizeObserver(([r])=>setWidth(r.contentRect.width));
    observer.observe(element);
    return()=>observer.disconnect();
  },[]);
  const s=useMemo(()=>withGenreSample(entry.style,entry.name),[entry.style,entry.name]);
  const [w,h]=trims[s.trim],sheet=w*96/25.4;
  const source=useMemo(()=>{
    const sample=styleProof(book,s,'Chapter opening',comparison,true);
    const margins='.running,.folio{position:absolute;left:'+s.inner+'mm;right:'+s.outer+'mm;display:grid;place-content:center;overflow:hidden;white-space:nowrap}'+
      '.running{top:0;height:'+s.top+'mm;font:9pt '+fontStacks[s.headingFont]+';color:'+s.accent+'}.folio{bottom:0;height:'+s.bottom+'mm;font:9pt '+fontStacks[s.bodyFont]+'}';
    const paper='html{background:white;overflow:hidden}body{position:relative;height:100vh;overflow:hidden;padding:'+pageMargins(s)+'}.book-name{display:none}'+
      'main{height:100%;columns:1;column-fill:auto;overflow:hidden}'+margins;
    const running=s.running?'<div class="running">'+escapeText(sample.title)+'</div>':'';
    const folio=s.folios?'<div class="folio">1</div>':'';
    return '<!doctype html><html data-style-specimen lang="'+sample.lang+'"><meta charset="utf-8"><style>'+bookFontCss(s)+bookCss(s,'print')+paper+'</style><body>'+running+'<main>'+bookArticles(sample,'reader')+'</main>'+folio+'</body></html>';
  },[book,s,comparison]);
  return <button type="button" aria-label={'Preview '+entry.name} aria-pressed={selected} onClick={choose} className={'group flex min-w-0 flex-col rounded-lg border p-2 text-left transition-colors '+(selected?'border-amber-400/70 bg-amber-400/5':'border-white/10 bg-white/[.025] hover:border-amber-300/40')}>
    <div ref={holder} className="pointer-events-none relative w-full overflow-hidden rounded-sm bg-white" style={{aspectRatio:w+'/'+h}}>
      <MiniatureFrame key={source} name={entry.name} source={source} width={sheet} height={h*96/25.4} scale={width/sheet}/>
    </div><div className="mt-auto flex w-full items-center justify-between gap-2 px-1 pt-2"><span className="truncate font-semibold">{entry.name}</span>{selected&&<Check className="size-3.5 shrink-0 text-amber-300"/>}</div>
    <span className="w-full truncate px-1 pb-0.5 text-xs text-muted-foreground">{s.trim} · {s.bodyFont} · {s.size} pt</span>
  </button>;
}
function treeOptions(nodes:NoteNode[],depth=0):{id:string;label:string}[]{return nodes.filter(n=>n.kind==='folder').flatMap(n=>[{id:n.id,label:'  '.repeat(depth)+n.title},...treeOptions(n.children,depth+1)]);}
export function PublishWorkspace({novel,selected,rootId,zoom,toolsHost,inspector,onInspect,onShowTools,onShowTree}:{inspector:"tools"|"manuscript";onInspect:(tab:"tools"|"manuscript")=>void;novel:Novel;selected:NoteNode|null;rootId?:string|null;zoom:number;toolsHost:HTMLDivElement|null;onShowTools:()=>void;onShowTree:()=>void}){
  const books=useKachamak(state=>state.novels);
  const workspaceScroll=useWorkspaceScrollTarget();
  const [importing,setImporting]=useState(false);
  const otherStyles=useMemo(()=>{
    const choices:{book:Novel;node:NoteNode;path:string}[]=[];
    function visit(book:Novel,nodes:NoteNode[],prefix:string){for(const n of nodes){
      const path=prefix+' / '+n.title;
      if(n.bookStyle)choices.push({book,node:n,path});
      visit(book,n.children,path);
    }}
    for(const b of books)if(b.id!==novel.id)visit(b,b.sections.publish??[],b.title);
    return choices;
  },[books,novel.id]);
  const needsHouseStyles=(novel.publishStyleCatalogVersion??0)<houseStyleCatalogVersion;
  const binder=novel.sections.binder;
  const {title,author,language,cover,gallery:assets,publishManuscript}=novel;
  const manuscript=useMemo(()=>({title,author,language,cover,gallery:assets,publishManuscript,sections:{binder}}),
    [title,author,language,cover,assets,publishManuscript,binder]);
  const rows=useMemo(()=>manuscriptEntries(manuscript),[manuscript]);
  const chapterChoices=useMemo(()=>binderChapterChoices(manuscript),[manuscript]);
  const [comparisonId,setComparisonId]=useState<string|null>(null);
  const selectedChapter=chapterChoices.find(choice=>choice.node.id===comparisonId);
  const comparison=useMemo(()=>selectedChapter?prepareChapterSample(manuscript,selectedChapter):null,[manuscript,selectedChapter]);
  useEffect(()=>{if(comparisonId&&!selectedChapter)setComparisonId(null);},[comparisonId,selectedChapter]);
  const includedRows=useMemo(()=>rows.filter(row=>row.included),[rows]);
  const [focusNote,setFocusNote]=useState<string|null>(null);
  const focusIndex=includedRows.findIndex(row=>row.node.id===focusNote);
  const anchor=inspector==='manuscript'&&focusIndex>=0?'entry-'+focusIndex:undefined;
  const saved=selected?.bookStyle;
  const selectionId=selected?.id??null;
  const [view,setView]=useState<{selectionId:string|null;inspector:typeof inspector;gallery:boolean;proof:Proof}>(()=>({
    selectionId,inspector,gallery:inspector==='tools'&&!saved,
    proof:inspector==='manuscript'||(!saved&&rows.length)?'Manuscript':'Chapter opening',
  }));
  const {gallery,proof}=view;
  const [previewMode,setPreviewMode]=useState<PreviewMode>('Print');
  const print = previewMode === 'Print';
  const [darkReader,setDarkReader]=useState(false);
  const [saving,setSaving]=useState(false),[styleName,setStyleName]=useState(''),[destination,setDestination]=useState('');
  const [busy,setBusy]=useState(false),[reviewFormat,setReviewFormat]=useState<PublishFormat|null>(null);
  const [pdfRequest,setPdfRequest]=useState<{styleId:string;book:Publication}|null>(null);
  const [proofAttempt,retryProof]=useReducer((count:number)=>count+1,0);
  const [loadedProofRevision,notifyProofLoaded]=useReducer((count:number)=>count+1,0);
  const frame=useRef<HTMLIFrameElement>(null);
  const roots=novel.sections.publish??[];
  const [galleryStyleId,setGalleryStyleId]=useState<string>();
  // Resolve external tree selections before rendering either surface.
  if(selectionId!==view.selectionId||inspector!==view.inspector){
    const moved=selectionId!==view.selectionId;
    const enteredManuscript=inspector!==view.inspector&&inspector==='manuscript';
    setView({selectionId,inspector,gallery:enteredManuscript?false:moved?!saved:gallery,
      proof:enteredManuscript?'Manuscript':moved&&gallery&&saved?'Chapter opening':proof});
    if(moved&&saved&&selectionId)setGalleryStyleId(selectionId);
    if(moved&&pdfRequest)setPdfRequest(null);
    if(moved&&reviewFormat)setReviewFormat(null);
  }
  const show=(nextGallery:boolean,nextProof:Proof=proof,nextId=selectionId,nextInspector=inspector)=>
    setView({selectionId:nextId,inspector:nextInspector,gallery:nextGallery,proof:nextProof});
  const loc=selected?locateNode(roots,selected.id):null;
  const folderId=selected?(selected.kind==='folder'?selected.id:loc?.parentId??null):rootId??null;
  const folder=folderId?findNode(roots,folderId):null;
  const savedCards=styleCards(folder?folder.children:roots);
  const entry=saved&&selected?{name:selected.title,style:saved,node:selected}:savedCards.find(card=>card.node.id===galleryStyleId)??savedCards[0];
  const storedStyle=entry?.style,styleNameForSample=entry?.name??'';
  const s=useMemo(()=>storedStyle?withGenreSample(storedStyle,styleNameForSample):baseStyle,[storedStyle,styleNameForSample]);
  const hasStyle=!!entry;
  const styleId=entry?.node.id;
  const options=treeOptions(roots);
  const needsEdition=!!reviewFormat||!!pdfRequest||(!gallery&&(proof==='Manuscript'||proof==='Contents'));
  const edition=useMemo(()=>needsEdition&&hasStyle?prepareEdition(manuscript,s,rows):null,[needsEdition,hasStyle,manuscript,s,rows]);
  const source=useMemo(()=>{
    if(gallery||!hasStyle)return '';
    const book=styleProof(manuscript,s,proof,comparison,false,proof==='Manuscript'||proof==='Contents'?edition?.book:undefined);
    if(!book)return '';
    if(!book.sections.length)return '';
    return proofDocument(book,s,print,previewMode === 'Print' ? undefined : previewMode);
  },[manuscript,s,proof,print,previewMode,gallery,comparison,hasStyle,edition]);
  const compare=(id:string|null)=>{
    setComparisonId(id);show(gallery,'Chapter opening');setPdfRequest(null);
  };
  const open=(card:StyleCard)=>{
    setGalleryStyleId(card.node.id);
    useKachamak.getState().select(card.node.id);
    onInspect('tools');setPdfRequest(null);
    show(false,'Chapter opening',card.node.id,'tools');
  };
  const change=(next:BookStyle)=>{
    const state=useKachamak.getState();
    if(!entry)return;
    setPdfRequest(null);
    state.updateNode('publish',entry.node.id,{bookStyle:next});
    if(!saved)state.select(entry.node.id);
    if(gallery)setPreviewMode('Print');
    show(false,gallery?'Chapter opening':proof,entry.node.id);
  };
  const saveAs=()=>{setDestination(folder?.id??'');setStyleName(entry?entry.name+' copy':'New style');setSaving(true);};
  const inspect=(v:Proof)=>{setPdfRequest(null);show(false,v);};
  const printProof=()=>{
    try{frame.current?.contentWindow?.print();}
    catch{toast.error('The print dialog could not open. Try Print / Save PDF again.');}
  };
  const download=async()=>{
    const format=reviewFormat;
    if(!format||!entry||!edition?.hasContent)return;
    setReviewFormat(null);
    if(format==='PDF'){
      if(!gallery&&print&&proof==='Manuscript'){
        const status=frame.current?.dataset.proofStatus;
        if(status==='yes'){printProof();return;}
        if(status==='error')retryProof();
      }
      setPreviewMode('Print');show(false,'Manuscript');setPdfRequest({styleId:entry.node.id,book:edition.book});return;
    }
    setBusy(true);
    try{await (await import('@/lib/kachamak/publish-export')).exportEdition(format,edition.book,s);}
    catch{toast.error('The '+format+' export failed. Try exporting again.');}finally{setBusy(false);}
  };
  useEffect(()=>{
    if(!pdfRequest)return;
    if(pdfRequest.styleId!==styleId||pdfRequest.book!==edition?.book||!edition.hasContent){
      setPdfRequest(null);
      toast.message('The edition changed. Review the PDF export again.');
      return;
    }
    if(!print||gallery||proof!=='Manuscript')return;
    const status=frame.current?.dataset.proofStatus;
    if(status!=='yes'&&status!=='error')return;
    setPdfRequest(null);
    if(status==='yes')printProof();
    else toast.error('PDF preparation stopped. Try Print / Save PDF again.');
  },[pdfRequest,styleId,edition,loadedProofRevision,print,gallery,proof]);
  const installStyles=()=>{
    useKachamak.getState().installPublishStyles(novel.id);
    const book=useKachamak.getState().novels.find(book=>book.id===novel.id);
    if((book?.publishStyleCatalogVersion??0)<houseStyleCatalogVersion)toast.error('The house styles folder could not be identified. Restore it from Trash if it was removed.');
  };
  const group=(items:StyleCard[])=>items.length>0&&<section className="mb-7"><div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,232px),1fr))"}}>{items.map(card=><Miniature key={card.node.id} book={manuscript} entry={card} comparison={comparison} selected={card.node.id===entry?.node.id} choose={()=>open(card)}/>)}</div></section>;
  return <>
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <button className={btn+' md:hidden'} onClick={onShowTree} aria-label="Style folders"><FolderTree className="size-4"/></button>
        <button className={btn+(gallery?active:'')} onClick={()=>{const id=folder?.id??null;setPdfRequest(null);setGalleryStyleId(entry?.node.id);onInspect('tools');useKachamak.getState().select(id);show(true,proof,id,'tools');}}><Grid2X2 className="size-3.5"/>Styles</button>
        <button disabled={!entry} className={btn+(!gallery?active:'')} onClick={()=>{if(gallery&&entry)open(entry);}}><BookOpen className="size-3.5"/>Proof</button>
        {(gallery||proof==='Chapter opening')&&<div role="group" aria-label="Style samples" className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 border-l border-white/10 pl-2 max-sm:order-last max-sm:w-full max-sm:border-0 max-sm:pl-0">
          <PublishSamplePicker roots={novel.sections.binder??[]} choices={chapterChoices} selected={selectedChapter} choose={compare} triggerClass={btn+' bg-background'}/>
        </div>}
        {comparison&&!comparison.full&&(gallery||proof==='Chapter opening')&&<span role="status" className="text-xs text-muted-foreground">This Binder item is empty.</span>}
        <span className="min-w-1 flex-1"/>
        <button className={btn+' lg:hidden'} onClick={onShowTools} aria-label="Show style tools"><Settings2 className="size-4"/></button>
        {pdfRequest&&<button type="button" className={btn} onClick={()=>setPdfRequest(null)}>Cancel PDF</button>}
        <DropdownMenu><DropdownMenuTrigger asChild><button data-demo-edit-action disabled={busy||!!pdfRequest||!entry} title={!entry?'Choose a book style':undefined} className={btn}>{pdfRequest?'Preparing PDF…':busy?'Exporting…':'Export book'}<Download className="size-3.5"/></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">{(['PDF','EPUB','DOCX','HTML'] as const).map(f=><DropdownMenuItem key={f} onSelect={()=>setReviewFormat(f)}>{f==='PDF'?'Print / Save PDF':f}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
      </div>
      {gallery?<div ref={workspaceScroll} className="kachamak-scroll min-h-0 flex-1 overflow-auto p-5" style={{zoom}}><div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h1 className="text-xl font-semibold">{folder?.title??'Book styles'}</h1><div className="flex flex-wrap gap-2">{needsHouseStyles&&<button type="button" className={btn} onClick={installStyles}>{novel.publishStyleCatalogVersion||novel.publishStylesInstalled?'Update house styles':'Add house styles'}</button>}{otherStyles.length>0&&<button className={btn} onClick={()=>setImporting(true)}>Copy style from another book</button>}</div></div>
        {savedCards.length?group(savedCards):<button className={btn} onClick={saveAs}>Create style</button>}
      </div>:<>
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2 text-xs">
          <strong className="mr-auto truncate">{entry?.name??"Book proof"}</strong>
          <select aria-label="Preview content" className={btn+' bg-background'} value={proof} onChange={e=>inspect(e.target.value as Proof)}>{proofs.map(v=><option key={v} value={v}>{v==='Chapter opening'?(comparison?'Binder excerpt':(s.sampleGenre??defaultSampleGenre)+' sample'):v}</option>)}</select>
          <select aria-label="Preview mode" className={btn+' bg-background'} value={previewMode} onChange={event=>{
            setPdfRequest(null);
            setPreviewMode(event.target.value as PreviewMode);
          }}>{previewModes.map(mode=><option key={mode}>{mode}</option>)}</select>
          {!print&&<button type="button" className={btn} aria-pressed={darkReader} aria-label="Dark reader preview" title={darkReader?'Use light reader background':'Use dark reader background'} onClick={()=>setDarkReader(!darkReader)}>{darkReader?<Sun className="size-3.5"/>:<Moon className="size-3.5"/>}</button>}
        </div>
        {!entry?<p className="p-5 text-sm text-muted-foreground">Choose a style to preview the book.</p>:proof==='Manuscript'&&!edition?.hasContent?<p className="p-5 text-sm text-muted-foreground">Select a Binder item with text or an available image in Manuscript to preview the book.</p>:!source?<p role="status" className="p-5 text-sm text-muted-foreground">{proof==='Scene break'?'This excerpt has no scene break.':proof==='Special blocks'?'This excerpt has no special blocks.':'This Binder item is empty.'}</p>:<PublishProof key={proofAttempt+':'+styleId+':'+source} anchor={anchor} source={source} mode={previewMode} darkReader={darkReader} frameRef={frame} onLoaded={notifyProofLoaded} onRetry={retryProof} zoom={zoom}/>}
      </>}
    </div>
    {toolsHost&&createPortal(inspector==='manuscript'?<PublishManuscript book={novel} rows={rows} change={action=>{
      if(action.type==='move'||(action.type==='include'&&action.value))setFocusNote(action.id);
      else if(action.type==='include'){
        const index=includedRows.findIndex(row=>row.node.id===action.id);
        setFocusNote((includedRows[index+1]??includedRows[index-1])?.node.id??null);
      }else setFocusNote(null);
      inspect('Manuscript');useKachamak.getState().changePublishManuscript(novel.id,action);
    }}/>:entry?<PublishTools novel={novel} name={entry.name} style={s} change={change} save={saveAs} inspect={inspect} print={gallery||print}/>:<button className={btn} onClick={saveAs}>Create style</button>,toolsHost)}
    <PublishExportReview format={reviewFormat} edition={edition} close={()=>setReviewFormat(null)} confirm={()=>void download()} edit={()=>{
      setReviewFormat(null);setPdfRequest(null);onShowTools();onInspect('manuscript');show(false,'Manuscript',selectionId,'manuscript');
    }}/>
    <Dialog open={importing} onOpenChange={setImporting}><DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle>Copy style from another book</DialogTitle></DialogHeader>
      <div className="grid max-h-[60vh] gap-2 overflow-y-auto">{otherStyles.map(item=><button key={item.book.id+':'+item.node.id} className={btn+' justify-start text-left'} onClick={()=>{
        const style={...withGenreSample(item.node.bookStyle!,item.node.title)};
        if(style.chapterImage){
          const source=galleryImage(item.book.gallery,style.chapterImage);
          const match=source&&novel.gallery?.find(img=>img.kind==='image'&&img.image===source.image);
          if(match)style.chapterImage=galleryImageRef(match.id);
          else {delete style.chapterImage;toast.message('Style copied. Choose chapter artwork from this book’s Gallery.');}
        }
        const id=useKachamak.getState().addNode('publish',folder?.id??null,{bookStyle:style},item.node.title);
        if(id){setImporting(false);show(false,'Chapter opening',id);}
      }}>{item.path}</button>)}</div></DialogContent></Dialog>
    <Dialog open={saving} onOpenChange={setSaving}><DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle>{entry?'Save as new style':'Create style'}</DialogTitle></DialogHeader>
      <form className="grid gap-4" onSubmit={e=>{e.preventDefault();const name=styleName.trim();if(!name)return;
        const id=useKachamak.getState().addNode('publish',destination||null,{bookStyle:s},name);if(id){setSaving(false);show(false,'Chapter opening',id);}
      }}><label className="grid gap-1 text-sm">Style name<input autoFocus required maxLength={200} className={btn+' bg-background'} value={styleName} onChange={e=>setStyleName(e.target.value)}/></label>
      <label className="grid gap-1 text-sm">Folder<select className={btn+' bg-background'} value={destination} onChange={e=>setDestination(e.target.value)}><option value="">Styles library</option>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      <button type="submit" className={btn+active} disabled={!styleName.trim()}>Save style</button></form></DialogContent></Dialog>
  </>;
}
