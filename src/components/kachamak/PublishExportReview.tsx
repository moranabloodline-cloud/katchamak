'use client';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import type {EditionIssue,PreparedEdition} from '@/lib/kachamak/publication';

export type PublishFormat='PDF'|'EPUB'|'DOCX'|'HTML';
const issueText:Record<EditionIssue['kind'],string>={
  image:'Some images cannot be included. The export keeps their descriptions when available.',
  link:'Some internal links have no target in this edition. The export keeps the link text.',
  hidden:'This hidden Binder item is selected for export.',
  'empty-folder':'An empty folder is skipped.',
  'empty-note':'This page is included without body content.',
  cover:'The selected cover image cannot be included.',
  'chapter-art':'The selected chapter image cannot be included.',
};

export function PublishExportReview({format,edition,close,edit,confirm}:{
  format:PublishFormat|null;edition:PreparedEdition|null;close:()=>void;edit:()=>void;confirm:()=>void;
}){
  if(!edition||!format)return null;
  const {book,issues,hasContent}=edition;
  const warnings=issues.filter(issue=>issue.kind!=='cover'||format==='EPUB');
  return <Dialog open onOpenChange={open=>{if(!open)close();}}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Review {format} export</DialogTitle>
        <DialogDescription>Check what will be included in this edition before exporting.</DialogDescription>
      </DialogHeader>
      {!hasContent&&<p role="alert" className="text-sm text-red-500">Select a Binder item with text or an available image to export the book.</p>}
      {warnings.length>0&&<details open className="min-w-0 rounded-md border border-amber-500/40 p-3">
        <summary className="cursor-pointer text-sm font-semibold">{warnings.length===1?'1 item to review':warnings.length+' items to review'}</summary>
        <ul className="mt-2 max-h-44 space-y-2 overflow-y-auto pr-2 text-sm">
          {warnings.map((issue,i)=><li key={i} className="break-words">
            <strong>{issue.title}{issue.count>1?' ('+issue.count+')':''}</strong>
            {issue.path&&<span className="ml-2 text-xs text-muted-foreground">{issue.path}</span>}
            <p className="text-muted-foreground">{issueText[issue.kind]}</p>
          </li>)}
        </ul>
      </details>}
      {format==='EPUB'&&book.coverImage&&<p className="text-sm text-muted-foreground">The cover image is included in the EPUB.</p>}
      <details open={warnings.length===0} className="min-w-0 rounded-md border border-border p-3">
        <summary className="cursor-pointer text-sm font-semibold">Included sections ({book.sections.length})</summary>
        <ol className="mt-2 max-h-60 list-decimal space-y-1 overflow-y-auto pl-6 pr-2 text-sm">
          {book.sections.map(section=><li key={section.id} className="break-words">{section.title}</li>)}
        </ol>
      </details>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={edit} className="rounded border border-border px-3 py-2 text-sm">Edit manuscript selection</button>
        <button type="button" disabled={!hasContent} onClick={confirm}
          className="rounded border border-amber-500/55 bg-amber-500/10 px-3 py-2 text-sm font-semibold disabled:opacity-40">
          {format==='PDF'?'Print / Save PDF':'Download '+format}
        </button>
      </div>
    </DialogContent>
  </Dialog>;
}
