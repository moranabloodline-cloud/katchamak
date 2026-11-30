import type {LinkChoice, NoteNode, Novel} from './types';
import {contentText, flattenNotes, scanLinks,indexText,rangeForMatch,validLinkChoices,type NoteMatch} from './note-links';

/** Begin a new manual Save pass. Skips belong to the previous review only.
 * Preserve working target IDs even after a rename, and release missing targets
 * for detection again. Never guess the replacement for an unavailable ID. */
export function prepareLinkReview(novel:Novel,source:NoteNode){
  const targets=new Set(flattenNotes(novel).map(row=>row.node.id));
  return removeUnavailableNoteLinks(source,targets);
}

export function removeUnavailableNoteLinks(source:Pick<NoteNode,'content'|'linkChoices'>,targets:ReadonlySet<string>){
  const root=document.createElement('div');root.innerHTML=source.content;
  const before=indexText(root);
  const valid=validLinkChoices(before.text,source.linkChoices);
  const retained=valid.filter(choice=>choice.targetId!==null&&targets.has(choice.targetId));
  const broken=Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href^="#note/"]')).filter(anchor=>!targets.has(anchor.getAttribute('href')!.slice(6)));
  let linkChoices=retained;
  if(broken.length){
    // Keep DOM text-node coordinates through every unwrapped link, so multiple
    // repairs cannot invalidate valid choices between the repaired anchors.
    const points=retained.map(choice=>({choice,range:rangeForMatch(before.parts,choice)})).filter(row=>row.range).map(({choice,range})=>({choice,start:range!.startContainer,from:range!.startOffset,end:range!.endContainer,to:range!.endOffset}));
    broken.forEach(anchor=>anchor.replaceWith(...Array.from(anchor.childNodes)));
    const after=indexText(root),parts=new Map(after.parts.map(part=>[part.node,part]));
    linkChoices=points.flatMap(point=>{
      const start=parts.get(point.start as Text),end=parts.get(point.end as Text);
      return start&&end?[{...point.choice,start:start.start+point.from,end:end.start+point.to}]:[];
    });
  }
  return {content:broken.length?root.innerHTML:source.content,linkChoices,unavailable:broken.length+valid.filter(choice=>choice.targetId!==null&&!targets.has(choice.targetId)).length};
}

export function pendingLinkReview(novel:Novel, source:NoteNode) {
  const targets = flattenNotes(novel,'codex').map(row => row.node).filter(note => !note.ignoreAutoLinking);
  return scanLinks(contentText(source.content),targets,source.linkChoices,source.id).filter(match=>!match.explicit);
}

type Occurrence = Pick<LinkChoice, 'start' | 'end' | 'text'>;

const sameOccurrence = (a: Occurrence, b: Occurrence) => a.start === b.start && a.end === b.end && a.text === b.text;

function checkReviewContent(source: NoteNode, originalHtml: string) {
  if (source.content !== originalHtml) throw new Error('This note changed. Save it again to review its latest text.');
}

function combineChoices(source: NoteNode, accepted: LinkChoice[]) {
  const range = ({start,end}: LinkChoice) => `${start}:${end}`;
  const replaced = new Set(accepted.map(range));
  return [...(source.linkChoices ?? []).filter(choice => !replaced.has(range(choice))), ...accepted].sort((a,b) => a.start - b.start);
}

export function mergeReviewChoice(novel: Novel, source: NoteNode, originalHtml: string, occurrence: Occurrence, targetId: string | null) {
  checkReviewContent(source, originalHtml);
  const match = pendingLinkReview(novel, source).find(entry => sameOccurrence(entry, occurrence));
  if (!match || (targetId !== null && !match.candidates.some(note => note.id === targetId))) {
    throw new Error('The available link targets changed. Save again to refresh the review.');
  }
  const {start,end,text} = match;
  return combineChoices(source, [{start,end,text,targetId}]);
}

export function mergePageLinkChoices(novel: Novel, source: NoteNode, originalHtml: string, reviewed: readonly NoteMatch[]) {
  checkReviewContent(source, originalHtml);
  const previous = new Map(reviewed.map(match => [match.start, match]));
  const accepted = pendingLinkReview(novel, source).flatMap(match => {
    const prior = previous.get(match.start);
    const {start,end,text,targetId} = match;
    return prior && targetId !== null && prior.targetId === targetId && sameOccurrence(match, prior)
      ? [{start,end,text,targetId}]
      : [];
  });
  return accepted.length ? combineChoices(source, accepted) : null;
}
