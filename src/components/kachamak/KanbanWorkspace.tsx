'use client';
import {useWorkspaceScrollTarget} from './WorkspaceScrollTop';

import {useRef, useState, type DragEvent, type PointerEvent} from 'react';
import {ArrowLeft, ArrowRight, CalendarDays, CircleCheck, ListChecks, MessageSquare, Users, Columns3, Ellipsis, Flag, FolderTree, GripVertical, Layers2, PanelRight, Pencil, Plus, Trash2} from 'lucide-react';
import {KanbanCardDetails} from './KanbanCardDetails';
import {useAccountPreferences} from '@/lib/kachamak/account-preferences';
import {isDemoWorkspace} from '@/lib/kachamak/demo-workspace';
import {projectImageSrc} from '@/lib/kachamak/project-image';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter} from '@/components/ui/dialog';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {useKachamak} from '@/lib/kachamak/store';
import {findNode, uid} from '@/lib/kachamak/utils';
import type {Novel, NoteNode} from '@/lib/kachamak/types';
import {moveKanbanCard, moveKanbanColumn, recordCardActivity, updateKanbanCard, type KanbanBoard, type KanbanCard, type KanbanColumn} from '@/lib/kachamak/kanban';
import css from './kanban.module.css';

type CardForm = {kind:'card'; columnId:string; card:KanbanCard; existing:boolean};
type Form = CardForm | {kind:'board'; title:string} |
  {kind:'column'; id:string|null; title:string} | {kind:'delete-column'|'delete-card'; id:string; title:string};
type Placement = {column:string; before:string|null};
const accents = ['#dfb663','#76b9c4','#95b495','#b099c6','#d49a85'];
const cardDrag = 'application/x-kachamak-kanban-card';

export function KanbanWorkspace({novel, node, zoom, onShowTree, onShowInspector}:{
  novel:Novel; node:NoteNode & {kanban:KanbanBoard}; zoom:number; onShowTree:()=>void; onShowInspector:()=>void;
}) {
  const demo = isDemoWorkspace();
  const board = node.kanban;
  const [form,setForm] = useState<Form|null>(null);
  const [dragging,setDragging] = useState<string|null>(null);
  const [drop,setDrop] = useState<Placement|null>(null);
  const pan = useRef<{id:number; x:number; y:number; scale:number}|null>(null);
  const workspaceScroll=useWorkspaceScrollTarget();
  const [panning,setPanning] = useState(false);

  const author = useAccountPreferences(s=>s.displayName.trim()) || 'Workspace user';

  function commit(change:(current:KanbanBoard)=>KanbanBoard) {
    const state = useKachamak.getState();
    if (state.activeNovelId !== novel.id) return;
    const liveNovel = state.novels.find(n=>n.id === novel.id);
    const live = findNode(liveNovel?.sections.planning ?? [], node.id);
    if (!live?.kanban) return;
    const next = change(live.kanban);
    if (next !== live.kanban) state.updateNode('planning', live.id, {kanban:next});
  }

  function save() {
    if (!form) return;
    if (form.kind === 'board') {
      const state = useKachamak.getState();
      if (state.activeNovelId !== novel.id || !form.title.trim()) return;
      if (state.addNode('planning', node.id, 'kanban-board', form.title.trim())) state.setRenamingNode(null);
    } else if (form.kind === 'column') {
      const title = form.title.trim();
      if (!title) return;
      commit(b=>{
        if(!form.id)return {columns:[...b.columns,{id:uid(),title,cards:[]}]};
        const column=b.columns.find(col=>col.id===form.id);
        if(!column||column.title===title)return b;
        return {columns:b.columns.map(col=>col===column ? {...col,title} : col)};
      });
    } else if (form.kind === 'delete-column') {
      commit(b=>({columns:b.columns.filter(col=>col.id!==form.id)}));
    } else if (form.kind === 'delete-card') {
      commit(b=>({columns:b.columns.map(col=>({...col,cards:col.cards.filter(card=>card.id!==form.id)}))}));
    }
    setForm(null);
  }
  function editCard(column:KanbanColumn,card?:KanbanCard) {
    setForm({kind:'card',columnId:column.id,existing:!!card,card:card ?? {id:uid(),title:'',description:'',priority:'Normal',due:''}});
  }
  const openedColumn = form?.kind === 'card' ? board.columns.find(col=>form.existing ? col.cards.some(c=>c.id===form.card.id) : col.id===form.columnId) : undefined;
  const openedCard = form?.kind === 'card' ? (form.existing ? openedColumn?.cards.find(c=>c.id===form.card.id) : form.card) : undefined;

  function changeCard(change:(card:KanbanCard)=>KanbanCard,message?:string) {
    if(form?.kind !== 'card') return;
    if(form.existing) {
      commit(b=>updateKanbanCard(b,form.card.id,current=>{
        const next=change(current);
        return message && next!==current ? recordCardActivity(next,author,message) : next;
      }));
    } else {
      setForm(f=>f?.kind==='card' && f.card.id===form.card.id ? {...f,card:change(f.card)} : f);
    }
  }
  function createCard(title:string,description:string) {
    if(form?.kind!=='card'||form.existing||!title.trim()) return;
    commit(b=>({columns:b.columns.map(col=>{
      if(col.id!==form.columnId||col.cards.some(c=>c.id===form.card.id))return col;
      const created=recordCardActivity({...form.card,title,description},author,'added this card to '+col.title);
      return {...col,cards:[...col.cards,created]};
    })}));
    setForm(null);
  }
  function copyCard() {
    if(!openedCard||!openedColumn)return;
    const copy=recordCardActivity({...openedCard,id:uid(),title:openedCard.title+' (copy)',feed:[]},author,'copied this card to '+openedColumn.title);
    commit(b=>({columns:b.columns.map(col=>col.id===openedColumn.id ? {...col,cards:[...col.cards,copy]} : col)}));
    editCard(openedColumn,copy);
  }
  function placement(event:DragEvent,column:KanbanColumn): Placement {
    const cards = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-kanban-card]'));
    const before = cards.find(el=>{const rect=el.getBoundingClientRect(); return event.clientY < rect.top + rect.height / 2;});
    return {column:column.id,before:before?.dataset.kanbanCard ?? null};
  }
  function previewDrop(event:DragEvent,column:KanbanColumn) {
    if (!dragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const next = placement(event,column);
    setDrop(current => current?.column===next.column && current.before===next.before ? current : next);
  }
  function finishDrag() {setDragging(null);setDrop(null);}
  function dropCard(event:DragEvent,column:KanbanColumn) {
    if (!dragging || event.dataTransfer.getData(cardDrag)!==JSON.stringify([novel.id,node.id,dragging])) return;
    event.preventDefault(); event.stopPropagation();
    const target = placement(event,column);
    commit(b=>moveKanbanCard(b,dragging,target.column,target.before,author));
    finishDrag();
  }

  function startPan(event: PointerEvent<HTMLDivElement>) {
    const scroller = event.currentTarget;
    if (event.pointerType !== 'mouse' || event.button !== 0 ||
        (event.target !== scroller && event.target !== scroller.firstElementChild)) return;
    const scale = scroller.getBoundingClientRect().width / scroller.offsetWidth;
    pan.current = {id:event.pointerId, x:event.clientX, y:event.clientY, scale};
    scroller.setPointerCapture(event.pointerId);
    event.preventDefault();
    setPanning(true);
  }

  function movePan(event: PointerEvent<HTMLDivElement>) {
    const gesture = pan.current;
    if (!gesture || gesture.id !== event.pointerId || !(event.buttons & 1)) return;
    const scroller = event.currentTarget;
    scroller.scrollLeft += (gesture.x - event.clientX) / gesture.scale;
    scroller.scrollTop += (gesture.y - event.clientY) / gesture.scale;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
  }

  function stopPan(event: PointerEvent<HTMLDivElement>) {
    if (pan.current?.id !== event.pointerId) return;
    pan.current = null;
    setPanning(false);
  }

  const newColumn = ()=>setForm({kind:'column',id:null,title:''});
  const cardCount = board.columns.reduce((sum,col)=>sum+col.cards.length,0);
  const deleting = form?.kind==='delete-column' || form?.kind==='delete-card';
  const formTitle = !form?'':form.kind==='column'?
    (form.id?'Rename column':'Add column'):form.kind==='board'?'New sub-board':
    form.kind==='delete-column'?'Delete column?':'Delete card?';
  const titleEmpty = !form || form.kind==='card' || !form.title.trim();
  return <section aria-label="Kanban workspace" className={css.workspace} style={{zoom}}>
      <div className={css.heading}>
        <div className={css.title}><h1>{node.title}</h1><p>{board.columns.length} {board.columns.length===1?'column':'columns'}<span>·</span>{cardCount} {cardCount===1?'card':'cards'}</p></div>
        <div className={css.actions}>
          <button type="button" title="Show Planning tree" aria-label="Show Planning tree" className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground md:hidden" onClick={onShowTree}><FolderTree size={16}/></button>
          <button type="button" title="Show board inspector" aria-label="Show board inspector" className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden" onClick={onShowInspector}><PanelRight size={16}/></button>
          <button className={css.smallButton} disabled={demo} onClick={()=>setForm({kind:'board',title:''})}><Layers2 size={14}/>New sub-board</button>
          <button className={css.primary} disabled={demo} onClick={newColumn}><Plus size={15}/>Add column</button></div>
      </div>
      <div ref={workspaceScroll} className={css.scroller+' kachamak-scroll'} data-panning={panning || undefined}
        onPointerDown={startPan} onPointerMove={movePan} onPointerUp={stopPan}
        onPointerCancel={stopPan} onLostPointerCapture={stopPan}><div className={css.lanes}>
        {board.columns.map((col,index)=><section key={col.id} aria-label={col.title+' column'} className={css.lane}
          style={{'--stage-color':accents[index%accents.length]} as React.CSSProperties}
          onDragEnter={e=>previewDrop(e,col)} onDragOver={e=>previewDrop(e,col)}
          onDragLeave={e=>{if(!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))setDrop(null);}}
          onDrop={e=>dropCard(e,col)}>
          <header className={css.laneHead}><i/><h2>{col.title}</h2><span className={css.count}>{col.cards.length}</span>
            <DropdownMenu><DropdownMenuTrigger asChild><button className={css.icon} disabled={demo} aria-label={col.title+' column actions'}><Ellipsis size={16}/></button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={()=>setForm({kind:'column',id:col.id,title:col.title})}><Pencil/>Rename column</DropdownMenuItem>
                <DropdownMenuItem disabled={!index} onSelect={()=>commit(b=>moveKanbanColumn(b,col.id,-1))}><ArrowLeft/>Move left</DropdownMenuItem>
                <DropdownMenuItem disabled={index===board.columns.length-1} onSelect={()=>commit(b=>moveKanbanColumn(b,col.id,1))}><ArrowRight/>Move right</DropdownMenuItem>
                <DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>setForm({kind:'delete-column',id:col.id,title:col.title})}><Trash2/>Delete column</DropdownMenuItem>
              </DropdownMenuContent></DropdownMenu>
          </header>
          <div className={css.stack}>
            {col.cards.map((card,i)=><article key={card.id} data-kanban-card={card.id}
              className={[css.card,dragging===card.id?css.dragging:'',drop?.column===col.id&&drop.before===card.id?css.insert:''].join(' ')}
              draggable={!demo} onDragStart={e=>{e.dataTransfer.setData(cardDrag,JSON.stringify([novel.id,node.id,card.id]));e.dataTransfer.effectAllowed='move';setDragging(card.id);}} onDragEnd={finishDrag}>
              <button className={css.cardBody} onClick={()=>editCard(col,card)} aria-label={(demo ? 'View ' : 'Edit ')+card.title}>
                {card.cover&&<img className={css.tileCover} alt="" loading="lazy" draggable={false} src={projectImageSrc(novel.gallery,card.cover)}/>}
                {!!card.labels?.length&&<span className={css.tileLabels}>{card.labels.map(label=><span key={label.name} style={{borderColor:label.color}}>{label.name}</span>)}</span>}
                <strong>{card.complete&&<CircleCheck size={14} className={css.doneIcon} aria-label="Complete"/>}{card.title}</strong>{card.description && <span className={css.excerpt}>{card.description}</span>}
                {(card.priority!=='Normal'||card.due)&&<span className={css.meta}>{card.priority!=='Normal'&&<span data-priority={card.priority}><Flag size={12}/>{card.priority}</span>}{card.due&&<span><CalendarDays size={12}/><time dateTime={card.due}>{card.due}</time></span>}</span>}
                {(!!card.checklists?.length||!!card.members?.length||card.feed?.some(e=>e.kind==='comment'))&&<span className={css.meta}>
                  {!!card.checklists?.length&&<span title="Checklist progress"><ListChecks size={13}/>{card.checklists.reduce((n,list)=>n+list.items.filter(item=>item.done).length,0)}/{card.checklists.reduce((n,list)=>n+list.items.length,0)}</span>}
                  {!!card.members?.length&&<span title={card.members.join(', ')}><Users size={12}/>{card.members.length}</span>}
                  {card.feed?.some(e=>e.kind==='comment')&&<span title="Comments"><MessageSquare size={12}/>{card.feed.filter(e=>e.kind==='comment').length}</span>}
                </span>}
              </button>
              <DropdownMenu><DropdownMenuTrigger asChild><button className={css.cardMenu} disabled={demo} aria-label={card.title+' card actions'}><GripVertical size={14}/></button></DropdownMenuTrigger>
                <DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>editCard(col,card)}>Edit card</DropdownMenuItem>
                  <DropdownMenuItem disabled={i===0} onSelect={()=>commit(b=>moveKanbanCard(b,card.id,col.id,col.cards[i-1]?.id,author))}>Move up</DropdownMenuItem>
                  <DropdownMenuItem disabled={i===col.cards.length-1} onSelect={()=>commit(b=>moveKanbanCard(b,card.id,col.id,col.cards[i+2]?.id??null,author))}>Move down</DropdownMenuItem>
                  <DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>setForm({kind:'delete-card',id:card.id,title:card.title})}>Delete card</DropdownMenuItem>
                </DropdownMenuContent></DropdownMenu>
            </article>)}
            <button className={[css.addCard,drop?.column===col.id&&!drop.before?css.insert:''].join(' ')} disabled={demo} onClick={()=>editCard(col)} aria-label={'Add card to '+col.title}><Plus size={14}/>Add card</button>
          </div>
        </section>)}
        {!board.columns.length&&<button className={css.addLane} disabled={demo} onClick={newColumn}><Columns3 size={19}/>Add first column</button>}
      </div></div>
    {form?.kind==='card' && openedCard && openedColumn && <KanbanCardDetails key={openedCard.id} novel={novel} board={board} card={openedCard}
      columnId={openedColumn.id} existing={form.existing} author={author} change={changeCard} onCreate={createCard} onClose={()=>setForm(null)}
      onMove={id=>form.existing ? commit(b=>moveKanbanCard(b,form.card.id,id,null,author)) : setForm(current=>current?.kind==='card'&&current.card.id===form.card.id ? {...current,columnId:id} : current)}
      onDuplicate={copyCard} onDelete={()=>setForm({kind:'delete-card',id:openedCard.id,title:openedCard.title})}/>}
    <Dialog open={!!form && form.kind!=='card'} onOpenChange={open=>{if(!open)setForm(null);}}><DialogContent aria-describedby={undefined} data-workspace-input-scroll className={'sm:max-w-md '+css.keyboardDialog+' '+css.formDialog}>
      <DialogHeader><DialogTitle>{formTitle}</DialogTitle></DialogHeader>
      {form && form.kind!=='card' && <form className={css.form} onSubmit={e=>{e.preventDefault();save();}}>
        {deleting ? <p>Delete “{form.title}”{form.kind==='delete-column'?' and all cards in this column':''}?</p> :
          (form.kind==='board'||form.kind==='column')&&<label>{form.kind==='board'?'Board name':'Column name'}<input autoFocus required maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>}
        <DialogFooter><button type="button" className={css.smallButton} onClick={()=>setForm(null)}>Cancel</button>
          <button type="submit" disabled={!deleting&&titleEmpty} className={deleting?css.danger:css.primary}>{deleting?'Delete':form.kind==='board'?'Create board':form.kind==='column'&&!form.id?'Add column':'Save changes'}</button></DialogFooter>
      </form>}
    </DialogContent></Dialog>
  </section>;
}
