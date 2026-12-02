'use client';
import {useRef, useState} from 'react';
import {Button} from '@/components/ui/button';
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {CANVAS_PAGE_TEMPLATES, type CanvasPageTemplateId} from '@/lib/kachamak/canvas-page-templates';
import {useKachamak} from '@/lib/kachamak/store';
import type {Novel} from '@/lib/kachamak/types';
import {CanvasPageTemplatePicker} from './CanvasPageTemplatePicker';

export type CanvasCreation = {parentId: string | null; projectHome?: boolean; template?: CanvasPageTemplateId};

function templateTitle(book: Novel, template: CanvasPageTemplateId) {
  if (template === 'blank') return '';
  if (template === 'project-example') return (book.title.trim() || 'Project') + ' — Canvas example';
  return CANVAS_PAGE_TEMPLATES.find(item => item.id === template)?.label ?? '';
}

export function PlanningCanvasDialog({book, options, close}: {book: Novel; options: CanvasCreation; close: () => void}) {
  const [template,setTemplate] = useState<CanvasPageTemplateId>(options.template ?? 'blank');
  const [title,setTitle] = useState(() => options.projectHome ? 'Project Home' : templateTitle(book, template));
  const customTitle = useRef(false);
  const [error,setError] = useState('');
  return <Dialog open onOpenChange={open => {if (!open) close();}}>
    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
      <DialogHeader className="pr-6">
        <DialogTitle>{options.projectHome ? 'Create Project Home' : 'New canvas'}</DialogTitle>
        <DialogDescription>Choose a layout for this canvas in Planning.</DialogDescription>
      </DialogHeader>
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault();
        const ok = useKachamak.getState().createHomePage(book.id,options.parentId,title,'canvas',template,{projectHome:options.projectHome});
        if (ok) close();
        else setError('This canvas could not be created here. Choose a location higher in the Planning tree.');
      }}>
        <label className="grid gap-1.5 text-sm">Name
          <Input required autoFocus value={title} onChange={event => {
            customTitle.current = !!event.target.value.trim();
            setTitle(event.target.value);
          }}/>
        </label>
        <CanvasPageTemplatePicker value={template} onChange={next => {
          if (!customTitle.current) setTitle(templateTitle(book,next) || (options.projectHome ? 'Project Home' : ''));
          setTemplate(next);
        }}/>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
          <Button type="submit" disabled={!title.trim()}>Create canvas</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
