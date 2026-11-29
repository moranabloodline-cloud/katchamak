'use client';
import { useMemo } from 'react';
import {useKachamak} from '@/lib/kachamak/store';
import { findNode } from '@/lib/kachamak/utils';
import type {NoteNode,SectionKey} from '@/lib/kachamak/types';
import { notePickerSource, ProjectNotePicker } from './ProjectNotePicker';

export function CodexNotePicker({node,section,field='links'}:{node:NoteNode;section:SectionKey;field?:'links'|'familyMembers'}){
  const novel=useKachamak(s=>s.novels.find(n=>n.id===s.activeNovelId));
  const label=field==='familyMembers'?'Add person from Codex':'Add Codex link';
  const roots = novel?.sections.codex;
  const codex = useMemo(() => notePickerSource('Codex', roots ?? []), [roots]);
  const link=(id:string)=>{
    // Read the current selection again so rapid clicks cannot overwrite another link.
    const state=useKachamak.getState();
    if(state.activeNovelId!==novel?.id)return;
    const current=state.novels.find(n=>n.id===novel?.id);
    if (!current) return;
    const source = findNode(current.sections[section], node.id);
    if (source && findNode(current.sections.codex, id)) {
      state.updateNode(section, node.id, { [field]: [...new Set([...(source[field] ?? []), id])] });
    }
  };
  return <ProjectNotePicker key={novel?.id + '/' + node.id + '/' + field} sources={[codex]}
    excluded={[node.id, ...(node[field] ?? [])]} buttonLabel={label} label="Link a Codex note" onPick={link} />;
}
