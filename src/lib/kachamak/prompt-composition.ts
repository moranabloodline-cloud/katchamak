import { TABS, type NoteNode, type Novel, type SectionKey } from './types';
import { stripHtml, uid } from './utils';
import { houseGenres } from './house-genres';

export const PROMPT_BLOCKS = {
  instructions: 'Instructions',
  text: 'Text',
  input: 'Text input',
  context: 'Project context',
  output: 'Output format',
} as const;

export const PROMPT_MESSAGES = { system: 'System Message', user: 'User Message', assistant: 'Assistant Message' } as const;

export const PROMPT_BLOCK_MENU = {
  ...PROMPT_MESSAGES,
  ...PROMPT_BLOCKS,
  'preset-instructions': 'Instruction choices',
  'preset-length': 'Length choices',
  'word-count': 'Word count',
  'source-passage': 'Source passage',
  'additional-context': 'Additional Context',
  'additional-instructions': 'Additional Instructions',
} as const;

export const PROMPT_SOURCE_FIELDS = {
  content: 'Full text',
  synopsis: 'Synopsis',
  notes: 'Notes',
} as const;

export const MAX_PROMPT_BLOCKS = 40;
export const MAX_PROMPT_SOURCES = 32;
export const MAX_PROMPT_LABEL = 100;
export const MAX_PROMPT_TEXT = 60_000;
export const MAX_PROMPT_CHOICES = 20;
export const MAX_PROMPT_DESCRIPTION = 300;
export const MAX_PROMPT_CHOICE_TEXT = 4_000;

type PromptBlockKind = keyof typeof PROMPT_BLOCKS;
export type PromptRole = keyof typeof PROMPT_MESSAGES;
type PromptSourceField = keyof typeof PROMPT_SOURCE_FIELDS;
export const PROMPT_CONTEXT_TYPES = {
  manuscript: 'Full manuscript',
  act: 'Act',
  chapter: 'Chapter',
  scene: 'Scene',
  note: 'Binder note',
  codex: 'Codex entry',
  label: 'Label',
} as const;
export type PromptContextType = keyof typeof PROMPT_CONTEXT_TYPES;
export const DEFAULT_CONTEXT_TYPES: PromptContextType[] = ['act', 'chapter', 'scene', 'note', 'codex'];
export type PromptSource = (
  { noteId: string; scope?: 'branch' } | { scope: 'manuscript' } | { scope: 'label'; label: string }
) & { field: PromptSourceField };
export type PromptContextSettings = {
  allowed?: PromptContextType[];
  multiple?: false;
  buttonLabel?: string;
  includeNotes?: false;
  deduplicate?: true;
  customText?: false;
  introduction?: string;
};
const PROMPT_WORD_MULTIPLIERS = [0, 0.25, 0.5, 2, 3] as const;
const PROMPT_TEXT_FORMATS = [
  'expand-instructions', 'target-word-count', 'shorten-length', 'workshop-genre', 'workshop-feedback', 'scene-beat-amount',
] as const;
export type PromptWordMultiplier = typeof PROMPT_WORD_MULTIPLIERS[number];
export type PromptOption = { id: string; label: string; text: string; wordMultiplier?: PromptWordMultiplier };
export type PromptChoices = {
  options: PromptOption[];
  defaults: string[];
  multiple: boolean;
  combineWithText: boolean;
  presentation?: 'select';
};
type PromptBlockFields = { id: string; label: string; text: string; message?: PromptRole; showLabel?: false; componentId?: string | null };
type InputFields = { description?: string; required?: boolean; sourceText?: true; hideInput?: true };
export type PromptTextBlock = PromptBlockFields & InputFields & {
  kind: 'input'; choices?: PromptChoices; instructionIntroduction?: string; wordCount?: true | 'summary-limit';
  format?: typeof PROMPT_TEXT_FORMATS[number];
};
export type PromptContextBlock = PromptBlockFields & InputFields & {
  kind: 'context'; sources: PromptSource[]; context?: PromptContextSettings; format?: 'scene-synopsis';
};
export type PromptBlock = PromptBlockFields & (
  { kind: Exclude<PromptBlockKind, 'input' | 'context'> } | PromptTextBlock | PromptContextBlock
);
export type PromptInput = { text?: string; sources?: PromptSource[]; choiceIds?: string[] };
export type PromptSceneBeat = {
  sceneId?: string;
  beat?: string;
  pointOfView?: string;
  tense?: 'past tense' | 'present tense';
  textBefore?: string;
  usePreviousScene?: boolean;
  includePersonas?: boolean;
};

export type PromptSceneSummary = Pick<PromptInput, 'text' | 'sources'> & {
  sceneId?: string;
  pointOfView?: string;
  includePersonas?: boolean;
};

export type PromptTextReplacement = {
  noteId?: string;
  text?: string;
  textBefore?: string;
  textAfter?: string;
  pointOfView?: string;
  includePersonas?: boolean;
  context?: Pick<PromptInput, 'text' | 'sources'>;
};

const sceneSummaryMarker = '{scene.summary}';
const textReplacementMarker = '{text.replacement}';
const replacementContextMarker = '{text.replacement.context}';
const workshopMessageMarker = '{chat.message}';
export const promptPreviewContext: PromptContextBlock = {
  id: 'preview-context', kind: 'context', label: 'Additional Context', text: '', sources: [],
  context: { allowed: DEFAULT_CONTEXT_TYPES, buttonLabel: 'Context', deduplicate: true },
};

export function promptInputForUse(block: PromptBlock, input: PromptInput | undefined, startEmpty: boolean): PromptInput | undefined {
  if (block.kind === 'input' && block.format === 'scene-beat-amount') return input;
  return startEmpty ? { text: input?.text ?? '', sources: input?.sources ?? [], choiceIds: input?.choiceIds ?? [] } : input;
}

export function isPromptInput(block: PromptBlock): block is PromptTextBlock | PromptContextBlock {
  return block.kind === 'input' || block.kind === 'context';
}

export function isPromptComponentLink(block: PromptBlock): block is PromptBlock & { componentId: string | null } {
  return block.componentId !== undefined;
}

export function makePromptComponentLink(source: NoteNode, message: PromptRole): PromptBlock {
  return { id: uid(), kind: 'text', label: source.title.slice(0, MAX_PROMPT_LABEL), text: '', componentId: source.id, message };
}

export const promptComponentReference = (id: string) => '[[component:' + id + ']]';
export const readPromptComponentReference = (text: string) => text.trim().match(/^\[\[component:([A-Za-z0-9_-]{1,128})\]\]$/)?.[1];

export function promptSourceKey(source: PromptSource): string {
  if (source.scope === 'manuscript') return 'scope/manuscript';
  if (source.scope === 'label') return 'scope/label/' + source.label;
  return 'note/' + source.noteId;
}

export function promptContextSelection(block: PromptContextBlock, sources = block.sources): PromptSource[] {
  if (block.format === 'scene-synopsis') {
    const scene = sources[0];
    return scene && 'noteId' in scene ? [{ noteId: scene.noteId, field: 'synopsis' }] : [];
  }
  return block.context?.multiple === false ? sources.slice(0, 1) : sources;
}

export function makePromptOption(label = '', text = ''): PromptOption {
  return { id: uid(), label, text };
}

export function promptWordMultiplier(option: PromptOption): PromptWordMultiplier {
  if (option.wordMultiplier !== undefined) return option.wordMultiplier;
  // Recognize the built-in choices saved before numerical targets were supported.
  if (option.label === 'Double' && option.text === 'Aim for roughly twice the original length.') return 2;
  if (option.label === 'Triple' && option.text === 'Aim for roughly three times the original length.') return 3;
  return 0;
}

function makeWordCountBlock(wordCount: NonNullable<PromptTextBlock['wordCount']>): PromptTextBlock {
  const summary = wordCount === 'summary-limit';
  const options = (summary ? ['80', '120', '300'] : ['200', '400', '600']).map(label => makePromptOption(label));
  return {
    id: uid(), kind: 'input', label: 'Words', text: '', message: summary ? 'system' : 'user', required: true, wordCount,
    description: summary ? 'How long should the summary be?' : 'Target length for the continuation.',
    choices: { options, defaults: summary ? [options[0].id] : [], multiple: false, combineWithText: false },
  };
}

function makeChoiceInput(length: boolean): PromptTextBlock {
  return {
    id: uid(), kind: 'input', label: length ? 'Length' : 'Instructions', text: '', message: 'system',
    description: length ? 'Set a target length relative to the original or enter your own.' : 'Choose the changes you want to make.',
    choices: {
      defaults: [], multiple: !length, combineWithText: !length,
      options: length ? [
        { ...makePromptOption('Double', 'Aim for roughly twice the original length.'), wordMultiplier: 2 },
        { ...makePromptOption('Triple', 'Aim for roughly three times the original length.'), wordMultiplier: 3 },
      ] : [
        makePromptOption('Setting', 'Ground the passage in specific details of its setting.'),
        makePromptOption('Sensory detail', 'Add sensory details that the viewpoint character would notice.'),
        makePromptOption('Character depth', 'Develop the character’s reactions and motivations.'),
      ],
    },
  };
}

export function makePromptBlock(kind: keyof typeof PROMPT_BLOCK_MENU): PromptBlock {
  if (kind === 'system' || kind === 'user' || kind === 'assistant') {
    return { id: uid(), kind: 'text', label: PROMPT_MESSAGES[kind], text: '', message: kind, showLabel: false };
  }
  if (kind === 'word-count') return makeWordCountBlock(true);
  if (kind === 'source-passage') {
    return { id: uid(), kind: 'context', label: 'Source passage', text: '', sources: [], sourceText: true };
  }
  if (kind === 'additional-context') {
    return {
      id: uid(), kind: 'context', label: 'Additional Context', text: '', sources: [],
      description: 'Add chapters, scenes or story references for this prompt.',
      context: {
        allowed: ['manuscript', ...DEFAULT_CONTEXT_TYPES], buttonLabel: 'Context', deduplicate: true, customText: false,
        introduction: 'Use the project references below as context for this response.',
      },
    };
  }
  if (kind === 'additional-instructions') {
    return {
      id: uid(), kind: 'input', label: 'Instructions', text: '', message: 'system',
      description: 'Optional directions for the role, approach, or response.',
      instructionIntroduction: 'Apply the following additional directions to this response.',
    };
  }
  if (kind === 'preset-instructions' || kind === 'preset-length') {
    return makeChoiceInput(kind === 'preset-length');
  }
  const fields = { id: uid(), label: PROMPT_BLOCKS[kind], text: '' };
  return kind === 'context' ? { ...fields, kind, sources: [] } : { ...fields, kind };
}

export function promptBlockLabel(block: PromptBlock): string {
  return block.label.trim() || PROMPT_BLOCKS[block.kind];
}

export function promptBlockRole(block: PromptBlock): PromptRole {
  return block.message ?? (block.kind === 'instructions' ? 'system' : 'user');
}

export function groupPromptMessages<T>(items: readonly T[], roleOf: (item: T) => PromptRole, component: boolean) {
  if (component) return [{ role: 'user' as const, items: [...items] }];
  const groups: { role: PromptRole; items: T[] }[] = [{ role: 'system', items: [] }];
  for (const item of items) {
    const role = roleOf(item);
    if (role === 'system') {
      groups[0].items.push(item);
    } else {
      const previous = groups[groups.length - 1];
      if (previous.role === role) previous.items.push(item);
      else groups.push({ role, items: [item] });
    }
  }
  if (groups.length === 1) groups.push({ role: 'user', items: [] });
  return groups;
}

export function readPromptWordCount(value: string): number | undefined {
  const count = Number(value);
  if (/^\d+$/.test(value.trim()) && Number.isSafeInteger(count) && count > 0) return count;
}

export function selectedPromptChoices(choices: PromptChoices, text: string, ids = choices.defaults) {
  if (!choices.combineWithText && text.trim()) return [];
  const selected = choices.options.filter(option => ids.includes(option.id));
  return choices.multiple ? selected : selected.slice(0, 1);
}

export function togglePromptChoice(choices: PromptChoices, selected: string[], id: string) {
  if (selected.includes(id)) return selected.filter(value => value !== id);
  return choices.multiple ? [...selected, id] : [id];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const limitedText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' && value.length <= limit;

function validPromptChoices(value: unknown): boolean {
  if (!isRecord(value) || typeof value.multiple !== 'boolean' || typeof value.combineWithText !== 'boolean'
    || (value.presentation !== undefined && value.presentation !== 'select')
    || !Array.isArray(value.options) || value.options.length > MAX_PROMPT_CHOICES || !Array.isArray(value.defaults)
    || value.defaults.length > (value.multiple ? value.options.length : 1)) return false;
  const ids = new Set<string>();
  for (const option of value.options) {
    if (!isRecord(option) || !validId(option.id) || ids.has(option.id)
      || !limitedText(option.label, MAX_PROMPT_LABEL) || !limitedText(option.text, MAX_PROMPT_CHOICE_TEXT)
      || (option.wordMultiplier !== undefined && !PROMPT_WORD_MULTIPLIERS.some(multiplier => multiplier === option.wordMultiplier))) return false;
    ids.add(option.id);
  }
  return new Set(value.defaults).size === value.defaults.length &&
    value.defaults.every(id => typeof id === 'string' && ids.has(id));
}

function validContextSettings(value: unknown): boolean {
  return isRecord(value)
    && (value.allowed === undefined || Array.isArray(value.allowed)
      && new Set(value.allowed).size === value.allowed.length
      && value.allowed.every(kind => typeof kind === 'string' && Object.hasOwn(PROMPT_CONTEXT_TYPES, kind)))
    && (value.multiple === undefined || value.multiple === false)
    && (value.buttonLabel === undefined || limitedText(value.buttonLabel, MAX_PROMPT_LABEL))
    && (value.includeNotes === undefined || value.includeNotes === false)
    && (value.deduplicate === undefined || value.deduplicate === true)
    && (value.customText === undefined || value.customText === false)
    && (value.introduction === undefined || limitedText(value.introduction, MAX_PROMPT_DESCRIPTION));
}

export function validPromptBlocks(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > MAX_PROMPT_BLOCKS) return false;
  const ids = new Set<string>();
  return value.every(block => {
    if (!isRecord(block) || !validId(block.id) || ids.has(block.id)
      || typeof block.kind !== 'string' || !Object.hasOwn(PROMPT_BLOCKS, block.kind)
      || !limitedText(block.label, MAX_PROMPT_LABEL) || !limitedText(block.text, MAX_PROMPT_TEXT)
      || (block.message !== undefined && (typeof block.message !== 'string' || !Object.hasOwn(PROMPT_MESSAGES, block.message)))
      || (block.showLabel !== undefined && (block.showLabel !== false || block.kind !== 'text' || !block.message))
      || (block.componentId !== undefined && (block.kind !== 'text' || block.text !== '' || (block.componentId !== null && !validId(block.componentId))))
      || (block.sourceText !== undefined && (block.sourceText !== true || (block.kind !== 'input' && block.kind !== 'context')))
      || (block.description !== undefined && !limitedText(block.description, MAX_PROMPT_DESCRIPTION))
      || (block.required !== undefined && typeof block.required !== 'boolean')
      || (block.hideInput !== undefined && (block.hideInput !== true || (block.kind !== 'input' && block.kind !== 'context')))
      || (block.instructionIntroduction !== undefined &&
        (block.kind !== 'input' || !limitedText(block.instructionIntroduction, MAX_PROMPT_DESCRIPTION)))
      || (block.wordCount !== undefined && (block.kind !== 'input' || (block.wordCount !== true && block.wordCount !== 'summary-limit')))
      || (block.format !== undefined && (block.kind === 'context' ? block.format !== 'scene-synopsis' :
        block.kind !== 'input' || !PROMPT_TEXT_FORMATS.some(format => format === block.format)))
      || (block.context !== undefined && (block.kind !== 'context' || !validContextSettings(block.context)))
      || (block.choices !== undefined && (block.kind !== 'input' || !validPromptChoices(block.choices)))) return false;
    ids.add(block.id);
    if (block.kind !== 'context') return block.sources === undefined;
    const noteIds = new Set<string>();
    return Array.isArray(block.sources) && block.sources.length <= MAX_PROMPT_SOURCES && block.sources.every(source => {
      if (!isRecord(source) || typeof source.field !== 'string' || !Object.hasOwn(PROMPT_SOURCE_FIELDS, source.field)) return false;
      if (source.scope === 'label') {
        if (!limitedText(source.label, MAX_PROMPT_LABEL) || !source.label.trim()) return false;
      } else if (source.scope !== 'manuscript' && ((source.scope !== undefined && source.scope !== 'branch') ||
        typeof source.noteId !== 'string' || !source.noteId)) return false;
      const key = promptSourceKey(source as PromptSource);
      if (noteIds.has(key)) return false;
      noteIds.add(key);
      return true;
    });
  });
}

const contextSections = ['binder', 'codex', 'planning', 'research', 'timeline'] as const;
type ContextNote = { node: NoteNode; path: string; section: SectionKey; parentId?: string };
export type PromptLibraryEntry = { node: NoteNode; path: string };

export function promptLibrary(novel: Novel) {
  const entries: PromptLibraryEntry[] = [];
  const components = new Map<string, PromptLibraryEntry>();
  function visit(nodes: NoteNode[], parent: string) {
    for (const node of nodes) {
      if (node.hidden) continue;
      const path = parent ? parent + ' / ' + node.title : node.title;
      if (node.promptBlocks) {
        const entry = { node, path };
        entries.push(entry);
        if (node.promptComponent) components.set(node.id, entry);
      }
      visit(node.children, path);
    }
  }
  visit(novel.sections.prompts ?? [], '');
  return { entries, components };
}

function includeNovelcrafterComponent(components: readonly PromptLibraryEntry[], title: string, role: PromptRole): PromptBlock[] {
  const entry = components.find(component => component.path === 'Novelcrafter Prompts / Prompt Components / ' + title);
  return entry ? [makePromptComponentLink(entry.node, role)] : [];
}

function message(role: PromptRole, text: string): PromptBlock {
  return { ...makePromptBlock(role), text };
}

export function makeSceneBeatPrompt(novel: Novel): PromptBlock[] {
  const components = [...promptLibrary(novel).components.values()];
  return [
    message('system', [
      'Write a polished continuation of the supplied fiction.',
      'Use {scene.tense} and follow {novel.language} spelling and grammar. Keep the language of dialogue appropriate to the setting and speaker.',
      'Prefer active voice and concrete details that let readers infer emotion and intent. Vary sentence length and avoid clichés, filler, and unnecessary qualifiers.',
      'Let dialogue and action advance the beat. Give each speaker a separate paragraph and use action naturally to identify who is speaking.',
    ].join('\n\n')),
    ...includeNovelcrafterComponent(components, 'Additional Instructions', 'system'),
    message('system', 'Follow the supplied beat closely. End at its last requested action or exchange. Leave the scene open for the next beat and stop early if the requested action is complete. Return only the continuation.'),
    ...includeNovelcrafterComponent(components, 'Personas', 'user'),
    ...includeNovelcrafterComponent(components, 'Codex', 'user'),
    message('user', '{storySoFar}'),
    message('assistant', '{textBefore}'),
    makePromptBlock('word-count'),
    message('user', '{scene.beat}'),
    ...includeNovelcrafterComponent(components, 'Additional Context', 'user'),
  ];
}

export function makeSceneSummaryPrompt(novel: Novel): PromptBlock[] {
  const components = [...promptLibrary(novel).components.values()];
  return [
    message('system', 'Summarize the supplied scene in concise, continuous prose. Use {novel.language} spelling and grammar.'),
    makeWordCountBlock('summary-limit'),
    message('system', [
      'Return the summary itself. Start with the first significant event and write in third person and present tense. Name characters directly and assume the reader knows the characters and locations.',
      'Preserve the events, decisions and consequences that advance the plot. Identify where and when they happen. Start a new paragraph at a significant change in time or place, or when a sequence of events becomes long.',
      'Omit background activity, routine actions that leave the plot unchanged, backstory covered in earlier summaries, introspection, sensory description and quoted dialogue.',
      'Describe what changes during the scene. Over coffee, Mara confronts Ivo about the missing key. Jana arrives and leads them to the locked gate. At the gate, Mara tries to persuade the guard to let Ivo through.',
    ].join('\n\n')),
    ...includeNovelcrafterComponent(components, 'Additional Instructions', 'system'),
    ...includeNovelcrafterComponent(components, 'Personas', 'user'),
    message('user', sceneSummaryMarker),
  ];
}

function textReplacementUserBlocks(novel: Novel, label: string = PROMPT_MESSAGES.user): PromptBlock[] {
  const components = [...promptLibrary(novel).components.values()];
  return [
    ...includeNovelcrafterComponent(components, 'Personas', 'user'),
    ...includeNovelcrafterComponent(components, 'Codex', 'user'),
    ...includeNovelcrafterComponent(components, 'Additional Context', 'user'),
    { ...message('user', textReplacementMarker), label },
  ];
}

export function makeExpandPrompt(novel: Novel): PromptBlock[] {
  const instructions: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Instructions', text: '', message: 'system', format: 'expand-instructions',
    description: 'How should the selected passage be expanded?',
    choices: {
      defaults: [], multiple: true, combineWithText: true,
      options: [
        makePromptOption('Add: Sensory details', 'Add sensory details the viewpoint character would notice, such as sound, texture, or scent.'),
        makePromptOption('Add: Feelings', 'Develop the character’s feelings and show how the events affect them.'),
        makePromptOption('Add: Introspection', 'Deepen the viewpoint character’s inner thoughts and internal dialogue about what is happening.'),
      ],
    },
  };
  return [
    message('system', 'Expand the selected passage as a prose editor. Preserve its tense, point of view, diction, and sentence rhythm. Follow {novel.language} spelling and grammar.'),
    instructions,
    { ...makeChoiceInput(true), format: 'target-word-count', description: 'How long should the expanded passage be?' },
    message('system', [
      'Preserve the meaning of any dialogue while letting its wording develop to fit the requested length.',
      'Start a new paragraph when the speaker or location changes, a character enters, or the focus shifts between thought and action.',
      'Treat the text before and after the selection as background. Return only the expanded selection.',
    ].join('\n\n')),
    ...textReplacementUserBlocks(novel),
  ];
}

export function makeRephrasePrompt(novel: Novel): PromptBlock[] {
  const instructions: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Instructions', message: 'system', text: '', required: true,
    description: 'How should the text be rephrased?', instructionIntroduction: '',
    choices: {
      defaults: [], multiple: false, combineWithText: false, presentation: 'select',
      options: [
        makePromptOption('Add inner thoughts', 'Add inner thoughts that fit the viewpoint character and the moment.'),
        makePromptOption('Convert to dialogue', 'Express the selected material as dialogue that fits each speaker.'),
        makePromptOption('Use active voice', 'Rewrite passive constructions in active voice where the actor is clear.'),
        makePromptOption('Use different words', 'Vary the wording while preserving the passage’s meaning and voice.'),
        makePromptOption("Show, don't tell", 'Convey the meaning through concrete action, reactions, and details.'),
        makePromptOption('First person POV', 'Rewrite the selection in first person from the viewpoint character’s perspective.'),
        makePromptOption('Third person POV', 'Rewrite the selection in third person and preserve the viewpoint character’s perspective.'),
        makePromptOption('Past tense', 'Rewrite the selection in past tense.'),
        makePromptOption('Present tense', 'Rewrite the selection in present tense.'),
      ],
    },
  };
  return [
    message('system', 'Rephrase the selected passage as a prose editor. Follow the supplied directions and use {novel.language} spelling and grammar.'),
    instructions,
    message('system', [
      'Preserve the meaning, voice, mannerisms, diction, sentence rhythm, and tense wherever they fit the requested edit. You may remove redundant lines of dialogue.',
      'Use surrounding prose for context. Return only the rephrased selection.',
    ].join('\n\n')),
    ...textReplacementUserBlocks(novel, 'Text to rephrase'),
  ];
}

export function makeShortenPrompt(novel: Novel): PromptBlock[] {
  const components = [...promptLibrary(novel).components.values()];
  const length: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Length', message: 'system', text: '', required: true,
    format: 'shorten-length', description: 'How long should the shortened text be?',
    choices: {
      defaults: [], multiple: false, combineWithText: false,
      options: [
        { ...makePromptOption('Half', 'Shorten the selection to half its original length.'), wordMultiplier: 0.5 },
        { ...makePromptOption('Quarter', 'Shorten the selection to a quarter of its original length.'), wordMultiplier: 0.25 },
        makePromptOption('Single paragraph', 'Rewrite the selection as one coherent paragraph that retains the essential action and meaning.'),
      ],
    },
  };
  return [
    message('system', [
      'Condense the selected passage as a prose editor. Preserve its meaning, voice, diction, sentence style, and tense. Follow {novel.language} spelling and grammar.',
      'Keep the substance of the dialogue while tightening its wording. Omit repeated lines that add little.',
    ].join('\n\n')),
    length,
    ...includeNovelcrafterComponent(components, 'Additional Instructions', 'system'),
    message('system', 'Use surrounding prose as context. Return only the condensed selection.'),
    ...includeNovelcrafterComponent(components, 'Personas', 'user'),
    message('user', replacementContextMarker),
    { ...message('user', textReplacementMarker), label: 'Text to shorten' },
  ];
}

function makeWorkshopChatPrompt(novel: Novel, systemBlocks: PromptBlock[]): PromptBlock[] {
  const components = [...promptLibrary(novel).components.values()];
  const chatContext = includeNovelcrafterComponent(components, 'Chat/DefaultContext', 'system');
  const chatInstructions = includeNovelcrafterComponent(components, 'Chat/DefaultInstructions', 'system');
  return [
    ...systemBlocks,
    ...(chatContext.length ? chatContext : [makePromptBlock('additional-instructions'), makePromptBlock('additional-context')]),
    ...(chatInstructions.length ? chatInstructions : [message('system', 'Respond in Markdown and follow {novel.language} spelling and grammar.')]),
    message('user', workshopMessageMarker),
  ];
}

export function makeGeneralChatPrompt(novel: Novel): PromptBlock[] {
  return makeWorkshopChatPrompt(novel, [
    message('system', [
      'You are a helpful, expert assistant to a novel author.',
      'Answer the author’s questions about their story. Ask a clarifying question when you need more information.',
      'For the author, today is {date.today} and they are working on their story "{novel.title}".',
    ].join('\n\n')),
  ]);
}

export function makeSceneBeatsFromSummaryPrompt(novel: Novel): PromptBlock[] {
  const options = ['4', '8', '12'].map(label => makePromptOption(label));
  const amount: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Amount', message: 'system', text: '', required: true,
    format: 'scene-beat-amount', description: 'How many beats should be generated?',
    choices: { options, defaults: [options[2].id], multiple: false, combineWithText: false },
  };
  const scene: PromptContextBlock = {
    id: uid(), kind: 'context', label: 'Scene', message: 'system', text: '', sources: [], required: true,
    format: 'scene-synopsis', description: 'Choose the scene whose synopsis will guide the beats.',
    context: {
      allowed: ['scene'], multiple: false, buttonLabel: 'Scene', customText: false,
      introduction: 'Develop the beats for the following scene summary.',
    },
  };
  return makeWorkshopChatPrompt(novel, [
    message('system', 'You are an expert plot outline assistant to a novel author. Answer the author’s questions about their story.'),
    amount,
    message('system', [
      'Keep each beat within the events described in the summary. Arrange the beats in a logical, chronological sequence. Use specific actions, reactions, and sensory details. Clarify ambiguities that affect the sequence.',
      'Return a numbered Markdown list with one beat description per item.',
      'Examples of scene beats\n\n' + [
        '1. Alex arrives home soaked and exhausted after walking back from work.',
        '2. Artie shows Alex the spacious bedroom with tapestries on the walls.',
        '3. Alex confronts Jonas. “How could you be so stupid?” Jonas replies, “I’m sorry. I didn’t know.”',
        '4. Use touch and smell to convey the atmosphere of the setting.',
      ].join('\n'),
    ].join('\n\n')),
    scene,
  ]);
}

export function makeDevelopmentalEditorPrompt(novel: Novel): PromptBlock[] {
  const genre: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Genre', message: 'system', text: '', required: true,
    format: 'workshop-genre', description: 'Which genre should guide the editorial feedback?',
    choices: {
      defaults: [], multiple: false, combineWithText: false, presentation: 'select',
      options: houseGenres.slice(0, MAX_PROMPT_CHOICES).map(name => makePromptOption(name)),
    },
  };
  const feedback: PromptTextBlock = {
    id: uid(), kind: 'input', label: 'Feedback', message: 'system', text: '',
    format: 'workshop-feedback', description: 'What kind of feedback would you like?',
    choices: {
      defaults: [], multiple: false, combineWithText: false,
      options: [
        makePromptOption('Pacing', 'Find stretches where tension stalls or important beats pass too quickly. Check the alternation of action and reflection, then recommend where to compress, expand, or move a beat.'),
        makePromptOption('Dialogue', 'Check each speaker’s voice, intent, and subtext. Flag repeated information, unclear speakers, and exposition that sounds unnatural. Show how a specific exchange could better serve the scene.'),
        makePromptOption('Characterization', 'Trace the characters’ goals, motivations, and choices. Check whether their decisions follow from what they know and whether consequences develop their arcs. Point out places where voice or agency needs to be clearer.'),
        makePromptOption('Structural', [
          'Check how scene order, transitions, and the spacing of turning points affect momentum. Consider how action and reflection fit the genre and where a passage can be tightened.',
          'For each scene under review, identify its purpose and what changes by the end. Check how that change advances the plot or develops a character.',
        ].join('\n\n')),
        makePromptOption('Developmental', [
          'Evaluate the premise, its central conflict, and the dramatic question. Check whether the story develops its core idea consistently and expresses the theme through actions and decisions.',
          'Trace the setup, complications, and resolution. Assess whether the stakes escalate, the subplots connect to the main arc, and the climax resolves the central conflict. Ask a focused question when the supplied material leaves a consequential gap.',
        ].join('\n\n')),
      ],
    },
  };
  return makeWorkshopChatPrompt(novel, [
    genre,
    feedback,
    message('system', 'Read the supplied material before commenting. Ground the feedback in specific moments and explain how each issue affects the reader. Prioritize the revisions with the largest effect and suggest practical ways to make them.'),
  ]);
}

export function canIncludeComponent(components: ReadonlyMap<string, PromptLibraryEntry>, ownerId: string, targetId: string) {
  const pending = [targetId];
  const visited = new Set<string>();
  while (pending.length) {
    const id = pending.pop()!;
    if (id === ownerId) return false;
    if (visited.has(id)) continue;
    visited.add(id);
    for (const block of components.get(id)?.node.promptBlocks ?? []) {
      if (block.componentId) pending.push(block.componentId);
    }
  }
  return components.has(targetId);
}

export function promptContextNotes(novel: Novel): Map<string, ContextNote> {
  const notes = new Map<string, ContextNote>();
  const visit = (nodes: NoteNode[], parent: string, section: SectionKey, parentId?: string) => {
    for (const node of nodes) {
      if (node.hidden) continue;
      const path = parent + ' / ' + node.title;
      notes.set(node.id, { node, path, section, parentId });
      visit(node.children, path, section, node.id);
    }
  };
  for (const section of contextSections) {
    visit(novel.sections[section] ?? [], TABS.find(tab => tab.key === section)!.label, section);
  }
  return notes;
}

export function promptContextType(note: ContextNote): PromptContextType | undefined {
  if (note.section === 'codex') return 'codex';
  if (note.section !== 'binder') return undefined;
  const { kind } = note.node;
  return kind === 'act' || kind === 'chapter' || kind === 'scene' ? kind : 'note';
}

export function promptSourceName(source: PromptSource, notes: ReadonlyMap<string, ContextNote>): string | undefined {
  if (source.scope === 'manuscript') return 'Binder / Full manuscript';
  if (source.scope === 'label') return 'Label / ' + source.label;
  return notes.get(source.noteId)?.path;
}

function promptSourceNotes(source: PromptSource, notes: ReadonlyMap<string, ContextNote>): ContextNote[] {
  if (source.scope === 'manuscript') return [...notes.values()].filter(note => note.section === 'binder');
  if (source.scope === 'label') return [...notes.values()].filter(note =>
    (note.section === 'binder' || note.section === 'codex') && note.node.label === source.label);
  const root = notes.get(source.noteId);
  if (!root) return [];
  if (source.scope !== 'branch' || root.section !== 'binder') return [root];
  const branch: ContextNote[] = [];
  const visit = (node: NoteNode) => {
    const note = notes.get(node.id);
    if (!note) return;
    branch.push(note);
    node.children.forEach(visit);
  };
  visit(root.node);
  return branch;
}

// Imported rich text is parsed in an inert template and rendered as text only.
export function promptSourceText(html: string): string {
  if (!html || typeof document === 'undefined') return stripHtml(html).trim();
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('script,style,iframe,object,svg').forEach(node => node.remove());
  template.content.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6,blockquote,pre,tr,section').forEach(node => {
    node.after('\n');
  });
  template.content.querySelectorAll('td,th').forEach(node => node.after('\t'));
  return (template.content.textContent ?? '').replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

const contextFields = { content: 'full_text', synopsis: 'synopsis', notes: 'notes' } as const;
const xmlEntities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function escapePromptXml(value: string, attribute = false): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(attribute ? /[&<>"]/g : /[&<>]/g, character => xmlEntities[character]);
}

function promptXmlBlock(tag: string, body: string, attributes: Record<string, string> = {}): string {
  const fields = Object.entries(attributes).map(([key, value]) => ' ' + key + '="' + escapePromptXml(value, true) + '"').join('');
  return '<' + tag + fields + '>\n' + body + '\n</' + tag + '>';
}

export function isPromptScene(note?: ContextNote): note is ContextNote {
  return note?.section === 'binder' && note.node.kind !== 'act' &&
    (note.node.kind !== 'folder' || !!promptSourceText(note.node.content) || !!promptSourceText(note.node.synopsis));
}

export function isSceneSynopsisSource(note: ContextNote): boolean {
  return isPromptScene(note) && (note.node.kind !== 'chapter' || note.node.children.length === 0);
}

function resolveSceneBeat(notes: ReadonlyMap<string, ContextNote>, beat: PromptSceneBeat) {
  const selected = beat.sceneId ? notes.get(beat.sceneId) : undefined;
  const scene = isPromptScene(selected) ? selected : undefined;
  const ancestors = new Set<string>();
  for (let id = scene?.parentId; id; id = notes.get(id)?.parentId) ancestors.add(id);

  const earlier: ContextNote[] = [];
  if (scene) {
    for (const note of notes.values()) {
      if (note.node.id === scene.node.id) break;
      if (note.section === 'binder') earlier.push(note);
    }
  }
  const earlierIds = new Set(earlier.map(note => note.node.id));
  const renderSummary = ({ node }: ContextNote): string => {
    const children = node.children.filter(child => earlierIds.has(child.id))
      .map(child => renderSummary(notes.get(child.id)!)).filter(Boolean);
    if (node.kind === 'folder' && !isPromptScene(notes.get(node.id))) return children.join('\n');
    const body = children.length ? children.join('\n') : ancestors.has(node.id) ? '' : escapePromptXml(promptSourceText(node.synopsis));
    if (!body) return '';
    return promptXmlBlock(node.kind === 'doc' || node.kind === 'folder' ? 'scene' : node.kind, body, { title: node.title });
  };
  const summaries = earlier.filter(note => !note.parentId).map(renderSummary).filter(Boolean).join('\n');
  const currentText = scene ? promptSourceText(scene.node.content) : '';
  const previous = !currentText
    ? earlier.slice().reverse().find(note => isPromptScene(note) && !ancestors.has(note.node.id))
    : undefined;
  const previousText = previous ? promptSourceText(previous.node.content) : '';
  const preceding = beat.textBefore?.trim() || currentText || (beat.usePreviousScene ? previousText : '');
  const words = preceding.match(/\S+\s*/g) ?? [];
  const pointOfView = beat.pointOfView?.trim();
  const beatText = beat.beat?.trim();
  const instruction: string[] = [];
  if (pointOfView) instruction.push(promptXmlBlock('pointOfView', escapePromptXml(pointOfView)));
  if (beatText) instruction.push(promptXmlBlock('beat', escapePromptXml(beatText)));
  return {
    hasPersonas: false,
    scenePath: scene?.path,
    previousTitle: previousText ? previous?.node.title : undefined,
    storySoFar: summaries ? 'The story so far.\n\n' + promptXmlBlock('storySoFar', summaries) : '',
    textBefore: words.slice(-650).join('').trimEnd(),
    instructions: instruction.length ? promptXmlBlock('instructions', instruction.join('\n')) : '',
  };
}

function resolveSceneSummary(notes: ReadonlyMap<string, ContextNote>, selection?: PromptSceneSummary) {
  const note = selection?.sceneId ? notes.get(selection.sceneId) : undefined;
  const selected = isPromptScene(note) ? note : undefined;
  const text = selected ? promptSourceText(selected.node.content) : '';
  const pointOfView = selection?.pointOfView?.trim();
  const parts: string[] = [];
  if (text) {
    if (pointOfView) parts.push(promptXmlBlock('scenePointOfView', escapePromptXml(pointOfView)));
    parts.push(promptXmlBlock('scene', escapePromptXml(text)));
  }
  return { scenePath: selected?.path, message: parts.join('\n\n'), hasPersonas: false };
}

function resolveTextReplacement(notes: ReadonlyMap<string, ContextNote>, selection?: PromptTextReplacement) {
  const note = selection?.noteId ? notes.get(selection.noteId) : undefined;
  const selected = isPromptScene(note) ? note : undefined;
  const binderText = selected ? promptSourceText(selected.node.content).replace(/\r\n?/g, '\n') : '';
  const text = selection?.text?.trim() ?? '';
  const words = text ? text.split(/\s+/).length : 0;
  const parts: string[] = [];
  if (words) {
    const pointOfView = selection?.pointOfView?.trim();
    const before = (selection?.textBefore?.match(/\S+\s*/g) ?? []).slice(-200).join('').trim();
    const after = (selection?.textAfter?.match(/\S+\s*/g) ?? []).slice(0, 200).join('').trim();
    if (pointOfView) parts.push(promptXmlBlock('pointOfView', escapePromptXml(pointOfView)));
    if (before || after) {
      parts.push('Use the surrounding prose to understand the selection.');
      if (before) parts.push(promptXmlBlock('textBefore', escapePromptXml(before)));
      if (after) parts.push(promptXmlBlock('textAfter', escapePromptXml(after)));
    }
    parts.push(promptXmlBlock('text', escapePromptXml(text), { words: String(words) }));
  }
  return { binderPath: selected?.path, binderText, text, words, message: parts.join('\n\n'), hasPersonas: false };
}

type PromptInputBlock = PromptTextBlock | PromptContextBlock;
export type ResolvedPromptInput = { key: string; block: PromptInputBlock; from?: PromptLibraryEntry };

const MAX_EXPANDED_BLOCKS = 400;
const MAX_COMPONENT_DEPTH = 12;

function promptLanguageLabel(projectLanguage?: string): string {
  const language = projectLanguage?.trim() || 'General English';
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(language)) return language;
  try {
    return new Intl.DisplayNames('en', { type: 'language', fallback: 'none' }).of(language) ?? language;
  } catch {
    return language;
  }
}

export function composePrompt(
  blocks: readonly PromptBlock[],
  notes: ReadonlyMap<string, ContextNote>,
  inputs: ReadonlyMap<string, PromptInput>,
  { components, rootComponent, projectLanguage, projectSeries, projectTitle, today = new Date(),
    sceneBeat, sceneSummary, textReplacement, workshopMessage }: {
    components?: ReadonlyMap<string, PromptLibraryEntry>;
    rootComponent?: string;
    projectLanguage?: string;
    projectSeries?: string;
    projectTitle?: string;
    today?: Date;
    sceneBeat?: PromptSceneBeat;
    sceneSummary?: PromptSceneSummary;
    textReplacement?: PromptTextReplacement;
    workshopMessage?: string;
  } = {},
) {
  const included = new Map<string, PromptLibraryEntry>();
  const definitions = new Map<string, ResolvedPromptInput>();
  const entries: { id: string; block: PromptBlock; role: PromptRole; inputKey: string; from?: PromptLibraryEntry }[] = [];
  const workshop = blocks.some(block =>
    block.kind === 'text' && block.showLabel === false && block.text.trim() === workshopMessageMarker);
  const issues = new Set<string>();
  const visiting = new Set<string>(rootComponent ? [rootComponent] : []);
  let visitedBlocks = 0;
  function collect(items: readonly PromptBlock[], prefix: string, from?: PromptLibraryEntry, role?: PromptRole) {
    for (const block of items) {
      if (++visitedBlocks > MAX_EXPANDED_BLOCKS) {
        issues.add('This prompt exceeds the expanded block limit.');
        return;
      }
      const id = prefix + block.id;
      const destination = role ?? promptBlockRole(block);
      if (isPromptComponentLink(block)) {
        const component = block.componentId ? components?.get(block.componentId) : undefined;
        if (!component) {
          issues.add('Unavailable component · ' + promptBlockLabel(block));
        } else if (visiting.has(component.node.id)) {
          issues.add('Circular component link · ' + component.node.title);
        } else if (visiting.size >= MAX_COMPONENT_DEPTH) {
          issues.add('Component nesting limit · ' + component.node.title);
        } else {
          if (!workshop || !from) included.set(component.node.id, component);
          visiting.add(component.node.id);
          collect(component.node.promptBlocks ?? [], id + '/', component, destination);
          visiting.delete(component.node.id);
        }
        continue;
      }
      const inputKey = from ? JSON.stringify([from.node.id, block.id]) : block.id;
      if (isPromptInput(block) && !definitions.has(inputKey)) definitions.set(inputKey, { key: inputKey, block, from });
      entries.push({ id, block, role: destination, inputKey, from });
    }
  }
  collect(blocks, '', undefined, rootComponent ? 'user' : undefined);
  const scene = entries.some(({ block }) => block.kind === 'text' && block.showLabel === false &&
    ['{storySoFar}', '{textBefore}', '{scene.beat}'].includes(block.text.trim()))
    ? resolveSceneBeat(notes, sceneBeat ?? {}) : undefined;
  const summary = entries.some(({ block }) =>
    block.kind === 'text' && block.showLabel === false && block.text.trim() === sceneSummaryMarker)
    ? resolveSceneSummary(notes, sceneSummary) : undefined;
  const replacementBlock = entries.find(({ block }) =>
    block.kind === 'text' && block.showLabel === false && block.text.trim() === textReplacementMarker)?.block;
  const replacementLabel = replacementBlock?.label.trim();
  const replacement = replacementBlock ? {
    ...resolveTextReplacement(notes, textReplacement),
    label: replacementLabel && replacementLabel !== PROMPT_MESSAGES.user ? replacementLabel : 'Text to expand',
    hasContextInput: entries.some(({ block }) =>
      block.kind === 'text' && block.showLabel === false && block.text.trim() === replacementContextMarker),
  } : undefined;
  const explicitContext = !!(scene || replacement || workshop);

  const sourceText = new Map<string, string>();
  const noteTexts = new Map<string, string>();
  const supplied = { system: new Set<string>(), user: new Set<string>(), assistant: new Set<string>() };
  const selectedCodex = { system: new Set<string>(), user: new Set<string>(), assistant: new Set<string>() };
  const resolveReference = (note: ContextNote, field: PromptSourceField) => {
    const key = JSON.stringify([note.node.id, field]);
    if (!noteTexts.has(key)) noteTexts.set(key, promptSourceText(note.node[field] ?? ''));
    return { key, note, field, body: noteTexts.get(key)! };
  };
  const chosenCodex: Record<PromptRole, ReturnType<typeof resolveReference>[]> = { system: [], user: [], assistant: [] };
  let codexReferences: ReturnType<typeof resolveReference>[] | undefined;
  const withInputs = entries.map(entry => {
    const { inputKey, from } = entry;
    const marker = entry.block.kind === 'text' && entry.block.showLabel === false ? entry.block.text.trim() : '';
    const summarySource = marker === sceneSummaryMarker;
    const replacementContext = marker === replacementContextMarker;
    let block = summarySource || replacementContext ? { ...promptPreviewContext, id: entry.block.id } : entry.block;
    const input: PromptInput | undefined = summarySource ? sceneSummary : replacementContext ? textReplacement?.context : isPromptInput(block)
      ? promptInputForUse(block, block.hideInput ? undefined : inputs.get(inputKey), explicitContext)
      : undefined;
    const glossary = marker === '{codex.context}';
    // Selected material belongs with the chat message. Linked editorial rules stay in the system message.
    const role = workshop && from && (glossary || block.kind === 'context') ? 'user' : entry.role;
    let references: ReturnType<typeof resolveReference>[] = [];
    if (glossary && block.kind === 'text') {
      block = { ...block, kind: 'context', text: '', sources: [], context: {
        deduplicate: true,
        introduction: 'Use the following Codex glossary to keep characters, places, objects, and lore consistent.',
      } };
      if (!explicitContext) {
        codexReferences ??= [...notes.values()].filter(note => note.section === 'codex').map(note => {
          const content = resolveReference(note, 'content');
          return content.body ? content : resolveReference(note, 'synopsis');
        }).filter(reference => reference.body);
        references = codexReferences;
      }
    }
    if (!glossary && block.kind === 'context') {
      const sceneSynopsis = block.format === 'scene-synopsis';
      references = promptContextSelection(block, input?.sources).flatMap(source =>
        promptSourceNotes(source, notes).filter(note => !sceneSynopsis || isSceneSynopsisSource(note))
          .map(note => resolveReference(note, source.field))).filter(reference => reference.body);
      if (block.context?.includeNotes !== false) {
        for (const reference of references) {
          const { note } = reference;
          if (note.section === 'codex') {
            if (explicitContext && block.context?.deduplicate) chosenCodex[role].push(reference);
            if (!explicitContext) selectedCodex[role].add(note.node.id);
          }
          if (!block.context?.deduplicate) supplied[role].add(note.node.id);
        }
      }
    }
    return { ...entry, block, input, references, glossary, summarySource, role };
  });
  let todayLabel: string | undefined;
  const drafts = withInputs.map(({ id, block, role, inputKey, input, references, glossary, summarySource }) => {
    const choicesOnly = block.kind === 'input' && block.format === 'workshop-feedback';
    const text = choicesOnly || (block.kind === 'context' && block.context?.customText === false)
      ? '' : (input?.text ?? block.text).trim();
    const rawText = block.kind === 'text' && block.showLabel === false;
    const contextTemplate = rawText ? text.match(/^\{(personas|series\.context)\}(?:[ \t]*\r?\n([\s\S]*))?$/) : null;
    const contextType = contextTemplate?.[1];
    const contextBody = contextTemplate?.[2]?.trim();
    const counted = isPromptInput(block) && block.sourceText;
    const replacementSource = rawText && text === textReplacementMarker;
    const choices = block.kind === 'input' && block.choices
      ? selectedPromptChoices(block.choices, text, input?.choiceIds) : [];
    if (block.kind === 'input' && (block.wordCount || block.format === 'scene-beat-amount')) {
      const choice = choices[0];
      const count = readPromptWordCount(text || choice?.text.trim() || choice?.label.trim() || '');
      const amount = count?.toLocaleString('en-US');
      const instruction = block.wordCount === 'summary-limit' ? 'Keep the summary within ' : 'Continue the story in about ';
      const direction = block.format === 'scene-beat-amount'
        ? 'When given a chapter or scene summary, develop a list of ' + amount + ' detailed scene beats.'
        : instruction + amount + ' words.';
      return {
        id, block, role, inputKey, structured: false, selected: [],
        content: count ? [direction] : [],
        satisfied: !!count,
      };
    }
    if (counted && text) sourceText.set('input/' + inputKey, text);
    if (replacementSource && replacement?.text) sourceText.set('input/' + inputKey, replacement.text);
    const content: string[] = [];
    if (block.kind === 'context') {
      const groups = new Map<string, string[]>();
      if (text) {
        if (counted) groups.set('source_passage', [promptXmlBlock('text', escapePromptXml(text))]);
        else groups.set('additional_context', [escapePromptXml(text)]);
      }
      const added = new Set<string>();
      const contextReferences = glossary && explicitContext ? chosenCodex[role] : references;
      for (const { key, note, field, body } of block.context?.includeNotes === false ? [] : contextReferences) {
        if (glossary && selectedCodex[role].has(note.node.id)) continue;
        if (added.has(key) || (block.context?.deduplicate && supplied[role].has(note.node.id))) continue;
        added.add(key);
        if (block.context?.deduplicate) supplied[role].add(note.node.id);
        const passage = counted && field === 'content' && note.section === 'binder';
        if (passage) sourceText.set(key, body);
        const codex = note.section === 'codex';
        const group = passage ? 'source_passage' : codex ? 'codex' : note.section === 'binder' ? 'binder' : 'project_notes';
        const kind = note.node.kind;
        const tag = codex ? 'entry' : kind === 'chapter' || kind === 'scene' ? kind : 'note';
        const attributes = { [codex ? 'name' : 'title']: note.node.title, path: note.path, field: contextFields[field] };
        const items = groups.get(group) ?? [];
        items.push(promptXmlBlock(tag, escapePromptXml(body), attributes));
        groups.set(group, items);
      }
      for (const [tag, items] of groups) content.push(promptXmlBlock(tag, items.join('\n\n')));
      const introduction = block.context?.introduction?.trim();
      if (content.length && introduction) content.unshift(introduction);
      if (summarySource && summary?.message) content.unshift(summary.message);
    } else if (contextType === 'personas') {
      if (contextBody) {
        if (scene) scene.hasPersonas = true;
        if (summary) summary.hasPersonas = true;
        if (replacement) replacement.hasPersonas = true;
        if ((!scene || sceneBeat?.includePersonas) && (!summary || sceneSummary?.includePersonas) &&
          (!replacement || textReplacement?.includePersonas)) content.push(
          'Use these author preferences when preparing your response.',
          promptXmlBlock('personas', escapePromptXml(contextBody)),
        );
      }
    } else if (contextType === 'series.context') {
      const series = projectSeries?.trim();
      if (series) {
        content.push('This novel is part of the “' + series + '” series.');
        if (contextBody) content.push(promptXmlBlock('seriesDescription', escapePromptXml(contextBody)));
      }
    } else if (rawText && scene && text === '{storySoFar}') {
      content.push(scene.storySoFar);
    } else if (rawText && scene && text === '{textBefore}') {
      content.push(scene.textBefore);
    } else if (rawText && scene && text === '{scene.beat}') {
      content.push(scene.instructions);
    } else if (replacementSource && replacement) {
      content.push(replacement.message);
    } else if (rawText && workshop && text === workshopMessageMarker) {
      content.push(workshopMessage?.trim() ?? '');
    } else {
      content.push(rawText
        ? text.replace(/\{(?:novel\.language|novel\.title|date\.today|scene\.tense)\}/g, marker => {
          switch (marker) {
            case '{novel.language}': return promptLanguageLabel(projectLanguage);
            case '{novel.title}': return projectTitle?.trim() || 'Untitled';
            case '{date.today}': return todayLabel ??= new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(today);
            default: return sceneBeat?.tense ?? 'the narrative tense of the supplied prose';
          }
        })
        : text);
    }
    return {
      id, block, role, inputKey, content, summarySource, selected: choices, satisfied: !!(text || references.length),
      structured: block.kind === 'context' || !!contextTemplate || replacementSource ||
        (rawText && (text === '{storySoFar}' || text === '{scene.beat}')),
    };
  });
  const sourceWords = [...sourceText.values()].reduce((count, text) => count + text.split(/\s+/).length, 0);
  const missing: { id: string; label: string }[] = [];
  const parts = drafts.flatMap(({ id, block, role, inputKey, content, summarySource, selected, satisfied, structured }) => {
    const format = block.kind === 'input' ? block.format : undefined;
    const shortenLength = format === 'shorten-length';
    const basis = format === 'target-word-count' || shortenLength ? replacement?.words ?? 0 : sourceWords;
    const choices = selected.map(option => {
      const text = option.text.trim() || option.label.trim();
      const multiplier = promptWordMultiplier(option);
      if (!basis || !multiplier) return text;
      const words = Math.round(basis * multiplier).toLocaleString('en-US');
      const target = shortenLength ? 'Keep the result within ' + words + ' words.' : 'Target about ' + words + ' words.';
      return [text, target].filter(Boolean).join(' ');
    });
    const text = [...choices, ...content].filter(Boolean).join('\n\n') || (block.kind === 'input' && block.format === 'expand-instructions'
      ? 'Flesh out the scene with concrete details, fuller descriptions, and context that fits the passage.' : '');
    if (!text) {
      if (!satisfied && isPromptInput(block) && block.required && !missing.some(item => item.id === inputKey)) {
        missing.push({ id: inputKey, label: promptBlockLabel(block) });
      }
      if (format !== 'workshop-genre' && format !== 'workshop-feedback') return [];
    }
    if (format === 'workshop-genre') {
      const introduction = text ? 'You are a developmental editor specializing in “' + text + '”.' :
        'You are a developmental editor for a novel.';
      return [{ id, label: '', role, text: introduction, structured: false }];
    }
    if (format === 'workshop-feedback') {
      const focus = selected.map(option => option.label.trim()).filter(Boolean).join(', ') || 'general advice';
      const advice = text || 'Identify the strongest story elements and the most important opportunities for revision.';
      return [{
        id, label: '', role, structured: true,
        text: 'The author is asking for “' + focus + '”.\n\n' + promptXmlBlock('generalAdvice', escapePromptXml(advice)),
      }];
    }
    if (format === 'target-word-count') {
      const count = readPromptWordCount(text);
      const target = count ? 'Aim for about ' + count.toLocaleString('en-US') + ' words.' : text;
      return [{ id, label: '', text: promptXmlBlock('targetWordCount', escapePromptXml(target)), role, structured: true }];
    }
    if (shortenLength) {
      if (selected.length) return [{ id, label: '', text, role, structured: false }];
      const count = readPromptWordCount(text);
      const target = count ? 'Keep the result within ' + count.toLocaleString('en-US') + ' words.' : text;
      return [{
        id, label: '', role, structured: true,
        text: 'Shorten the selection to the requested length.\n\n' + promptXmlBlock('instructions', escapePromptXml(target)),
      }];
    }
    if (block.kind === 'input' && (block.instructionIntroduction !== undefined || block.format === 'expand-instructions')) {
      const message = [block.instructionIntroduction?.trim(), promptXmlBlock('instructions', escapePromptXml(text))]
        .filter(Boolean).join('\n\n');
      return [{ id, label: '', text: message, role, structured: true }];
    }
    const label = summarySource || block.showLabel === false ||
      (block.kind === 'input' && (block.wordCount || block.format === 'scene-beat-amount')) ? '' : promptBlockLabel(block);
    return [{ id, label, text, role, structured }];
  });
  const inputDefinitions = [...definitions.values()].sort((a, b) =>
    Number(b.block.kind === 'input' && !!b.block.wordCount) - Number(a.block.kind === 'input' && !!a.block.wordCount));
  return { parts, missing, inputDefinitions, included: [...included.values()], issues: [...issues], sourceWords, scene, summary, replacement, workshop };
}
