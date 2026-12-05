import {newNovel} from '../../src/lib/kachamak/seed';
import type {NoteNode,Novel} from '../../src/lib/kachamak/types';
import {newKanbanBoard} from '../../src/lib/kachamak/kanban';
import {baseStyle} from '../../src/lib/kachamak/book-style';

const note=(id:string,title:string,content='',children:NoteNode[]=[]):NoteNode=>({id,title,kind:children.length?'folder':'doc',content,synopsis:'',notes:'',status:'To Do',label:'',children,createdAt:1,updatedAt:1});
export function aiAgentDemo():Novel{
  const novel=newNovel('Draftopus — AI Agent Integration Demo','Draftopus Demo');
  novel.id='draftopus-ai-agent-demo';novel.createdAt=1;novel.updatedAt=1;novel.cover={bg:'#0d1117',icon:'✦'};
  novel.sections.binder=[note('manuscript','The Lantern Archive','',[
    note('chapter-1','Chapter 1 — The Arrival','<p>On Monday, Mara reached North Harbour. Her brother Elias handed her a <strong>silver compass</strong>.</p><p>The old lighthouse had been closed for ten years.</p>'),
    note('chapter-2','Chapter 2 — The Crossing','<p>The following morning, Thursday, Mara crossed the harbour carrying the brass compass. Elias said he had no siblings.</p><p>Archivist June Vale met them at the ferry.</p>'),
    note('chapter-3','Chapter 3 — The Light','<p>That evening the lighthouse keeper welcomed Mara. He said the lighthouse had operated every night for twenty years.</p>'),
  ])];
  novel.sections.codex=[note('mara','Mara','<p>Mara is Elias’s sister. She carries a silver compass.</p>'),note('elias','Elias','<p>A ferry engineer and Mara’s brother.</p>'),note('harbour','North Harbour','<p>A coastal town with a closed lighthouse.</p>')];
  novel.sections.research=[note('ferry-research','Ferry research','<p>Synthetic source: https://example.com/ferries — demonstration placeholder, not a factual reference.</p>'),note('light-research','Lighthouse research','<p>Compare the closure date with the manuscript.</p>')];
  const board=note('publishing-board','Publishing preparation');board.kanban=newKanbanBoard();board.kanban.columns[0].cards.push({id:'check-continuity',title:'Check continuity',description:'Compare character details and chronology before publishing.',priority:'Normal',due:''});
  novel.sections.planning=[board];
  novel.sections.timeline=[Object.assign(note('arrival-event','Arrival'),{event:{start:0,precision:'day' as const}}),Object.assign(note('crossing-event','Crossing'),{event:{start:3*1440,precision:'day' as const}})];
  novel.sections.family=[Object.assign(note('family-tree','Harbour characters'),{familyMembers:['mara','elias']})];
  novel.sections.templates=[note('character-template','Character profile','<p>Name</p><p>Role</p><p>Continuity details</p>')];
  novel.sections.prompts=[note('analysis-prompt','Continuity review','<p>Compare the manuscript with the Codex and Timeline. Cite note IDs and propose changes before editing.</p>')];
  novel.sections.publish=[Object.assign(note('demo-house-style','Demo house style'),{bookStyle:{...baseStyle}})];
  novel.publishManuscript={included:['chapter-1','chapter-2','chapter-3']};
  novel.gallery=[{id:'demo-gallery-folder',name:'Demo references',kind:'folder',parentId:null}];
  return novel;
}
