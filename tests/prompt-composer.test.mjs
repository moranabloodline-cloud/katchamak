import { mockMatchMedia } from './fixtures/match-media.mjs';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://draftopus.test' }).window;
for (const key of [
  'window','document','Document','DocumentFragment','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement',
  'HTMLTextAreaElement','Element','Node','NodeFilter','DOMParser','DOMRect','Event','MouseEvent','CustomEvent','KeyboardEvent',
  'MutationObserver','getComputedStyle','navigator',
]) {
  const value = key === 'window' ? dom : typeof dom[key] === 'function' && !/^[A-Z]/.test(key) ? dom[key].bind(dom) : dom[key];
  Object.defineProperty(globalThis, key, { configurable: true, value });
}
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.cancelAnimationFrame = clearTimeout;
dom.matchMedia = mockMatchMedia(query => query.startsWith('(min-width:'));
dom.HTMLElement.prototype.scrollIntoView = () => {};
let copied = '';
Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { copied = text; } } });

const { act, createElement } = await import('react');
const { createRoot } = await import('react-dom/client');
const { NotesSection } = await import('../src/components/kachamak/NotesSection.tsx');
const { useKachamak } = await import('../src/lib/kachamak/store.ts');
const { findNode } = await import('../src/lib/kachamak/utils.ts');
const { isReadableProject } = await import('../src/lib/kachamak/project-validation.ts');
const { canIncludeComponent, composePrompt, makePromptComponentLink, promptContextNotes, promptLibrary, validPromptBlocks } = await import('../src/lib/kachamak/prompt-composition.ts');
const { createLibraryNotePatch, applyLibraryNotePatch } = await import('../src/lib/kachamak/cloud-note-patch.mjs');

const actions = useKachamak.getState();
actions.createNovel('Prompt test', 'Tester');
const chapter = actions.addNode('binder', null, 'chapter', 'A chapter');
const character = actions.addNode('codex', null, 'doc', 'A character');
const hidden = actions.addNode('codex', null, 'doc', 'Hidden character');
const characters = actions.addNode('codex', null, 'folder', 'Characters');
const synopsisOnly = actions.addNode('codex', characters, 'doc', 'Ciarán & "the Tide"');
const research = actions.addNode('research', null, 'doc', 'Older reference');
const parent = actions.addNode('prompts', null, 'folder', 'Reusable prompts');
actions.updateNode('binder', chapter, { content: '<p>First &amp; second.</p><p>Third line.</p>' });
actions.updateNode('codex', character, { content: '<p>Character body.</p>', synopsis: '<p>Saved character synopsis.</p>' });
actions.updateNode('codex', hidden, { hidden: true, content: '<p>Hidden text.</p>' });
actions.updateNode('codex', synopsisOnly, { synopsis: '<p>Lantern &amp; tide &lt;/codex&gt;.</p>', color: '#3fb950' });
actions.updateNode('research', research, { content: '<p>Earlier saved reference.</p>' });
actions.setTab('prompts');
actions.select(parent);

const root = createRoot(document.body.appendChild(document.createElement('div')));
const render = key => act(async () => root.render(createElement(NotesSection, { section: 'prompts', key })));
const field = label => document.querySelector(`[aria-label="${label}"]`);
const button = (label, scope = document) => [...scope.querySelectorAll('button')].find(el => el.textContent === label || el.getAttribute('aria-label') === label);
async function click(el) {
  assert.ok(el);
  await act(async () => {
    el.dispatchEvent(new dom.MouseEvent('mousedown', { bubbles: true, button: 0 }));
    el.click();
  });
}
async function change(el, value) {
  assert.ok(el);
  const select = el instanceof dom.HTMLSelectElement;
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    el.dispatchEvent(new dom.Event(select ? 'change' : 'input', { bubbles: true }));
  });
}
function current() {
  return useKachamak.getState().novels.find(project => project.id === useKachamak.getState().activeNovelId);
}
const snapshot = () => ({ novels: [structuredClone(current())] });
const preview = () => field('Prompt preview').textContent;
const go = name => click(button(name, field('Prompt views')));
const tool = name => button(name, field('Prompt tools'));
const treeMenu = async (name, folder = parent) => {
  const row = document.querySelector('[data-note-id="' + folder + '"]');
  assert.ok(row);
  await act(async () => row.dispatchEvent(new dom.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })));
  await click([...document.querySelectorAll('[role="menuitem"]')].find(el => el.textContent === name));
  return useKachamak.getState().selectedNodeId;
};
const selectNote = noteId => act(async () => actions.select(noteId));
const systemPreview = () => field('System Message preview').textContent;
const userPreview = () => field('User Message preview').textContent;
const usages = () => document.querySelector('section[aria-label="Usages"]');
const contextPicker = () => [...document.querySelectorAll('[role="dialog"]')]
  .find(dialog => dialog.getAttribute('aria-label')?.startsWith('Add context to '));

async function chooseContext(input, source, title) {
  await click(tool('Add context to ' + input));
  const picker = contextPicker();
  assert.ok(picker);
  await click(button(source, picker));
  await click(button(title, picker));
}

await render('editor');
assert.equal(field('Prompt preview'), null, 'Existing prompt notes keep their text editor');
const id = await treeMenu('New prompt');
assert.equal(findNode(current().sections.prompts, parent).children[0].id, id);
assert.equal(field('Prompt tools').closest('[role="tabpanel"]').hidden, false, 'New prompts open the right Tools tab');

const base = snapshot();
await change(field('Prompt instructions').querySelector('textarea[aria-label="System Message"]'), 'Review this chapter for continuity.');
await go('Advanced');
assert.match(systemPreview(), /Review this chapter/);
assert.doesNotMatch(userPreview(), /Review this chapter/);
await click(tool('Instructions'));
await click(button('Add choice'));
const newOption = [...field('Prompt tools').querySelectorAll('details')].find(panel => panel.querySelector('summary')?.textContent === 'Untitled choice');
assert.ok(newOption);
await click(newOption.querySelector('summary'));
await change(newOption.querySelector('input'), 'Tension');
await change(newOption.querySelector('textarea'), 'Build tension through setup and delay.');
await click(button('Setting', field('Default choices')));
await click(button('Tension', field('Default choices')));
assert.match(systemPreview(), /specific details of its setting.*Build tension through setup and delay/s);
await click(tool('Length'));
await click([...field('Prompt tools').querySelectorAll('label')].find(label => label.textContent === 'Required input').querySelector('input'));
assert.equal(button('Copy prompt').disabled, true);
await click(button('Double', field('Default choices')));
assert.equal(button('Copy prompt').disabled, false);
await click(tool('Project context'));
await click([...field('Prompt tools').querySelectorAll('label')].find(label => label.textContent.startsWith('Count as source text')).querySelector('input'));
await chooseContext('Project context', 'Binder', 'A chapter');
await click(tool('Add context to Project context'));
assert.ok(!button('A chapter', contextPicker()), 'The current input does not offer its selected note twice');
assert.ok(!button('Research', contextPicker()));
await click(button('Codex', contextPicker()));
assert.ok(!button('Hidden character', contextPicker()), 'Hidden notes stay out of the context picker');
assert.ok(contextPicker().querySelector('h3')?.textContent.includes('Characters'));
await click(button('A character', contextPicker()));
await change(field('Prompt tools').querySelector('[aria-label="Content from Codex / A character"]'), 'synopsis');
assert.match(systemPreview(), /Target about 10 words/);
await go('Instructions');
await change(field('Add prompt block'), 'output');
await change(field('Prompt instructions').querySelector('textarea[aria-label="Output format"]'), 'Return three observations.');
await click(button('Move Output format up'));
await go('Advanced');
assert.match(preview(), /Review this chapter.*Output format.*Return three observations.*Project context.*First &amp; second\.\nThird line\..*Saved character synopsis\./s);
assert.doesNotMatch(preview(), /Character body|Hidden text/);
assert.match(userPreview(), /<source_passage>.*<chapter title="A chapter".*<\/source_passage>.*<codex>.*<entry name="A character"[^>]*field="synopsis"/s);
assert.doesNotMatch(systemPreview(), /<source_passage>|<codex>/, 'The context goes in its assigned message');

const saved = snapshot();
assert.equal(isReadableProject(saved.novels[0]), true);
const patch = createLibraryNotePatch(base, saved);
assert.ok(patch, 'Prompt edits use the existing cloud note patch');
assert.deepEqual(applyLibraryNotePatch(base, patch)?.novels, saved.novels);
const invalid = structuredClone(saved.novels[0]);
const invalidPrompt = findNode(invalid.sections.prompts, id);
invalidPrompt.promptBlocks.push(invalidPrompt.promptBlocks[0]);
assert.equal(isReadableProject(invalid), false, 'Duplicate block IDs are rejected');
invalidPrompt.promptBlocks.pop();
const lengthBlock = invalidPrompt.promptBlocks.find(block => block.label === 'Length');
lengthBlock.choices.defaults = ['removed-choice'];
assert.equal(isReadableProject(invalid), false, 'A default must point to a saved choice');

const legacy = [{ id: 'instructions', kind: 'instructions', label: 'Instructions', text: 'Keep this' },
  { id: 'body', kind: 'text', label: 'Text', text: 'Sample' }];
assert.ok(validPromptBlocks(legacy));
assert.deepEqual(composePrompt(legacy, new Map(), new Map()).parts.map(part => [part.role, part.text]), [
  ['system', 'Keep this'], ['user', 'Sample'],
]);
const olderContext = [{ id: 'older-context', kind: 'context', label: 'References', text: '', message: 'system',
  sources: [{ noteId: research, field: 'content' }] }];
const oldPart = composePrompt(olderContext, promptContextNotes(current()), new Map()).parts[0];
assert.equal(oldPart.role, 'system');
assert.match(oldPart.text, /<project_notes>.*Earlier saved reference/s);

await go('Preview');
const useInputs = field('Prompt inputs');
const lengthChoices = field('Length choices');
assert.equal(button('Double', lengthChoices).getAttribute('aria-pressed'), 'true');
await click(button('Triple', lengthChoices));
assert.equal(button('Double', lengthChoices).getAttribute('aria-pressed'), 'false');
assert.match(systemPreview(), /roughly three times.*Target about 15 words/s);
await click(button('Clear', lengthChoices));
assert.equal(button('Copy prompt').disabled, true);
await change(field('Length custom text'), '450 words');
assert.equal(button('Triple', lengthChoices).getAttribute('aria-pressed'), 'false');
await click(button('Sensory detail', field('Instructions choices')));
await change(field('Instructions custom text'), 'Preserve the point of view.');
await click([...useInputs.querySelectorAll('summary')].find(summary => summary.textContent.trim().startsWith('Project context')));
await change(field('Project context additional text'), 'Only look at the final paragraph.');
await click(button('Remove Codex / A character', useInputs));
const expectedSystem = [
  'Review this chapter for continuity.',
  'Instructions\nGround the passage in specific details of its setting.\n\nAdd sensory details that the viewpoint character would notice.\n\nBuild tension through setup and delay.\n\nPreserve the point of view.',
  'Length\n450 words',
].join('\n\n');
const expectedUser = [
  'Output format\nReturn three observations.',
  'Project context\n<source_passage>\n<text>\nOnly look at the final paragraph.\n</text>\n\n' +
  '<chapter title="A chapter" path="Binder / A chapter" field="full_text">\nFirst &amp; second.\nThird line.\n</chapter>\n</source_passage>',
].join('\n\n');
await click(button('Copy System Message'));
assert.equal(copied, expectedSystem);
await click(button('Copy User Message'));
assert.equal(copied, expectedUser);
await click(button('Copy prompt'));
assert.equal(copied, 'System Message\n' + expectedSystem + '\n\nUser Message\n' + expectedUser);
await click(button('Reset inputs'));
assert.equal(button('Double', lengthChoices).getAttribute('aria-pressed'), 'true');
assert.doesNotMatch(field('System Message preview').textContent, /450 words|Preserve the point of view/);
assert.deepEqual(snapshot(), saved, 'Preview inputs do not change the saved prompt');

await render('reopened');
await go('Preview');
assert.doesNotMatch(preview(), /Only look/);
assert.match(preview(), /Saved character synopsis/);
assert.match(field('System Message preview').textContent, /roughly twice/);
await act(async () => actions.updateNode('binder', chapter, { content: '<p>Revised chapter.</p>' }));
assert.match(preview(), /Revised chapter/);
await act(async () => actions.deleteNode('codex', character));
assert.doesNotMatch(preview(), /Saved character synopsis/);
await go('Advanced');
await click(tool('Project context'));
assert.match(field('Prompt tools').textContent, /Unavailable note/);

const componentId = await treeMenu('New prompt component');
assert.equal(findNode(current().sections.prompts, componentId).promptComponent, true);
await act(async () => actions.updateNode('prompts', componentId, { title: 'Study passage' }));
await change(field('Component text'), 'Check for inconsistencies with the project.');
await go('Advanced');
await change(field('Add prompt input'), 'source-passage');
await chooseContext('Source passage', 'Binder', 'A chapter');
await selectNote(id);
await click(button('Insert component in User Message'));
await change(field('Find prompt components'), 'Study passage');
await click(button('Reusable prompts / Study passage', document.querySelector('[role="dialog"]')));
await go('Advanced');
assert.match(field('Included Components').textContent, /Study passage/);
assert.match(field('Input definitions').textContent, /Source passageFrom Study passage/);
assert.match(userPreview(), /Check for inconsistencies/);
assert.match(systemPreview(), /Target about 4 words/, 'The same source is counted once across components');
await click(button('Triple', field('Length choices')));
await go('Preview');
assert.match(systemPreview(), /Target about 6 words/);
const sourceInput = [...field('Prompt inputs').querySelectorAll('summary')].find(summary => summary.textContent.trim().startsWith('Source passage'));
await click(sourceInput);
await change(field('Source passage additional text'), 'New source text.');
assert.match(systemPreview(), /Target about 15 words/);
assert.match(userPreview(), /New source text/);
assert.doesNotMatch(findNode(current().sections.prompts, componentId).promptBlocks[1].text, /New source text/);
await click(tool('Add context to Source passage'));
await click(button('Codex', contextPicker()));
await change(contextPicker().querySelector('input'), 'ciaran tide');
const option = button('Ciarán & "the Tide"', contextPicker());
assert.equal(option.getAttribute('title'), 'Codex / Characters / Ciarán & "the Tide"');
assert.ok(option.querySelector('svg'));
await click(option);
assert.match(systemPreview(), /Target about 15 words/, 'Codex remains reference context even if added to Source passage');
assert.match(userPreview(), /<codex>\n<entry name="Ciarán &amp; &quot;the Tide&quot;" [^>]*field="synopsis">/);
assert.doesNotMatch(systemPreview(), /Ciarán/);
const codexBlock = [...field('User Message preview').querySelectorAll('pre')].find(part => part.textContent.includes('&lt;/codex&gt;')).textContent;
const xml = new DOMParser().parseFromString('<message>' + codexBlock + '</message>', 'application/xml');
assert.equal(xml.querySelector('parsererror'), null, 'Reference text and title cannot break the generated tags');
assert.equal(xml.querySelector('codex > entry').textContent.trim(), 'Lantern & tide </codex>.');
assert.equal(findNode(current().sections.prompts, componentId).promptBlocks[1].sources.length, 1);
await go('Advanced');
await click(button('From Study passage', field('Input definitions')));
assert.equal(useKachamak.getState().selectedNodeId, componentId);
await change(field('Component text'), 'Check the revised passage against the project.');
await go('Usages');
assert.match(usages().textContent, /New prompt/);
await click(button('Reusable prompts / New prompt', usages()));
assert.equal(useKachamak.getState().selectedNodeId, id);
await go('Preview');
assert.match(userPreview(), /Check the revised passage/);
assert.doesNotMatch(userPreview(), /New source text/);
assert.doesNotMatch(userPreview(), /Ciarán/);
assert.match(systemPreview(), /Target about 4 words/);
assert.ok(isReadableProject(current()));
const graph = promptLibrary(current()).components;
assert.equal(canIncludeComponent(graph, componentId, componentId), false);
const otherId = await treeMenu('New prompt component');
const updatedGraph = promptLibrary(current()).components;
const other = updatedGraph.get(otherId).node;
await act(async () => actions.updateNode('prompts', otherId, {
  promptBlocks: [makePromptComponentLink(updatedGraph.get(componentId).node, 'user')],
}));
assert.equal(canIncludeComponent(promptLibrary(current()).components, componentId, otherId), false);
const second = findNode(current().sections.prompts, otherId);
await act(async () => actions.updateNode('prompts', componentId, {
  promptBlocks: [...findNode(current().sections.prompts, componentId).promptBlocks, makePromptComponentLink(second, 'user')],
}));
await selectNote(id);
await go('Preview');
assert.match(preview(), /Circular component link/);
assert.equal(button('Copy prompt').disabled, true);
await act(async () => actions.updateNode('prompts', componentId, {
  promptBlocks: findNode(current().sections.prompts, componentId).promptBlocks.slice(0, -1),
  hidden: true,
}));
assert.match(preview(), /Unavailable component/);
assert.equal(button('Copy prompt').disabled, true);
await act(async () => actions.updateNode('prompts', componentId, { hidden: false, title: 'Revised context' }));
assert.match(userPreview(), /Check the revised passage/);
assert.equal(button('Copy prompt').disabled, false);

const additionalId = await treeMenu('New prompt component');
await act(async () => actions.updateNode('prompts', additionalId, { title: 'Additional Context' }));
await click(tool('Remove block'));
await go('Advanced');
await change(field('Add prompt input'), 'additional-context');
assert.match(field('Component text preview').textContent, /No content in this message/);
assert.equal(tool('Add context to Additional Context').textContent.trim(), 'Context');
const settings = field('Prompt tools');
const checkbox = label => [...settings.querySelectorAll('label')].find(item => item.textContent.trim() === label).querySelector('input');
assert.equal(checkbox('Allow multiple selections').checked, true);
assert.equal(checkbox('Include selected notes in prompt').checked, true);
assert.equal(checkbox('Skip notes already in this message').checked, true);
assert.equal(checkbox('Label').checked, false);
await chooseContext('Additional Context', 'Binder', 'Full manuscript');
await chooseContext('Additional Context', 'Codex', 'Ciarán & "the Tide"');
assert.match(field('Component text preview').textContent, /Use the project references below.*<binder>.*Revised chapter.*<codex>.*Lantern &amp; tide/s);
const configured = findNode(current().sections.prompts, additionalId).promptBlocks[0];
assert.equal(configured.sources[0].scope, 'manuscript');
assert.equal(configured.sources.length, 2);
await click(checkbox('Include selected notes in prompt'));
assert.match(field('Component text preview').textContent, /No content in this message/);
await click(checkbox('Include selected notes in prompt'));
await click(checkbox('Allow multiple selections'));
assert.doesNotMatch(field('Component text preview').textContent, /Lantern/);
await click(checkbox('Allow multiple selections'));
assert.match(field('Component text preview').textContent, /Lantern/);
await click(checkbox('Show in Preview'));
assert.equal(field('Prompt inputs'), null);
assert.match(field('Component text preview').textContent, /Lantern/, 'A hidden input still resolves its saved defaults');
await click(checkbox('Show in Preview'));

const extra = findNode(current().sections.prompts, additionalId);
const direct = { id: 'direct-context', kind: 'context', label: 'Primary references', text: '', sources: [{ noteId: synopsisOnly, field: 'synopsis' }] };
const mixed = composePrompt([makePromptComponentLink(extra, 'user'), direct], promptContextNotes(current()), new Map(), {
  components: promptLibrary(current()).components,
});
assert.equal(mixed.parts.filter(part => part.text.includes('Lantern')).length, 1, 'Additional context deduplicates a note already included later in the same message');
assert.match(mixed.parts.find(part => part.label === 'Primary references').text, /Lantern/);
assert.match(mixed.parts.find(part => part.label === 'Additional Context').text, /Revised chapter/);

await go('Instructions');
await click(button('Copy Additional Context introduction'));
assert.match(copied, /Use the project references below/);
await click(button('Copy include reference'));
const copiedReference = copied;
assert.equal(copiedReference, '[[component:' + additionalId + ']]');
const consumer = await treeMenu('New prompt');
await act(async () => actions.updateNode('prompts', consumer, { title: 'Context example' }));
await click(button('Add text to User Message'));
const userText = field('User Message');
await change(userText, 'Before.\n\nAfter.');
userText.setSelectionRange(9, 9);
await act(async () => {
  const paste = new dom.Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => copiedReference } });
  userText.dispatchEvent(paste);
  assert.equal(paste.defaultPrevented, true);
});
await go('Preview');
assert.match(userPreview(), /Before\..*Use the project references below.*Revised chapter.*Lantern.*After\./s);
assert.doesNotMatch(userPreview(), /\[\[component:/);
await selectNote(additionalId);
await go('Usages');
assert.match(usages().textContent, /Context example/);
await click(button('Reusable prompts / Context example', usages()));
assert.equal(useKachamak.getState().selectedNodeId, consumer);
await selectNote(additionalId);
await click(button('Clone component'));
const cloned = findNode(current().sections.prompts, useKachamak.getState().selectedNodeId);
assert.notEqual(cloned.id, additionalId);
assert.equal(cloned.title, 'Additional Context (copy)');
assert.deepEqual(cloned.promptBlocks, findNode(current().sections.prompts, additionalId).promptBlocks);

const instructionsId = await treeMenu('New prompt component');
await act(async () => actions.updateNode('prompts', instructionsId, { title: 'Additional Instructions' }));
await click(tool('Remove block'));
await go('Advanced');
await change(field('Add prompt input'), 'additional-instructions');
const instructionsComponent = findNode(current().sections.prompts, instructionsId);
const [instructionsInput] = instructionsComponent.promptBlocks;
assert.equal(instructionsComponent.promptBlocks.length, 1);
assert.equal(instructionsInput.label, 'Instructions');
assert.equal(instructionsInput.text, '');
assert.equal(instructionsInput.required, undefined);
assert.equal(instructionsInput.choices, undefined);
assert.ok(validPromptBlocks([instructionsInput]));
assert.ok(!validPromptBlocks([{ ...instructionsInput, instructionIntroduction: true }]));
await go('Instructions');
await change(field('Instructions introduction'), 'Apply this guidance to the response.');
await click(button('Copy Instructions introduction'));
assert.equal(copied, 'Apply this guidance to the response.');
await go('Preview');
const instructionsField = field('Instructions value for this use');
const componentPreview = field('Component text preview');
await change(instructionsField, ' \n ');
assert.equal(componentPreview.querySelector('pre'), null);
assert.equal(button('Copy Component text').disabled, true);
const guidance = 'Keep the tone direct & leave <draft> markers intact.';
await change(instructionsField, guidance);
const wrapped = 'Apply this guidance to the response.\n\n<instructions>\nKeep the tone direct &amp; leave &lt;draft&gt; markers intact.\n</instructions>';
assert.equal(componentPreview.querySelector('pre').textContent, wrapped);
await click(button('Copy Component text'));
assert.equal(copied, wrapped);
const includedInstructions = findNode(current().sections.prompts, instructionsId);
assert.equal(includedInstructions.promptBlocks[0].text, '', 'Typing in Preview does not set a default');
const linkedInstructions = composePrompt([makePromptComponentLink(includedInstructions, 'system')], new Map(),
  new Map([[JSON.stringify([instructionsId, instructionsInput.id]), { text: guidance }]]), {
    components: promptLibrary(current()).components,
  });
assert.deepEqual(linkedInstructions.parts.map(part => [part.role, part.text]), [['system', wrapped]]);
const languageMessage = { id: 'chat-language', kind: 'text', label: 'Component text', message: 'user', showLabel: false,
  text: 'Format the response in Markdown. Avoid HTML tags.\n\nUse {novel.language} spelling and grammar.' };
const languageText = projectLanguage => composePrompt([languageMessage], new Map(), new Map(), { projectLanguage }).parts[0].text;
assert.equal(languageText(undefined), 'Format the response in Markdown. Avoid HTML tags.\n\nUse General English spelling and grammar.');
assert.match(languageText('  British English  '), /Use British English spelling and grammar\.$/);
assert.match(languageText('en-US'), /Use American English spelling and grammar\.$/);
assert.match(languageText('en-GB'), /Use British English spelling and grammar\.$/);
assert.match(languageText('zz'), /Use zz spelling and grammar\.$/);
assert.match(languageText('  '), /Use General English spelling and grammar\.$/);
const literalInput = { kind: 'input', id: 'literal-text', label: 'Instructions', text: '{novel.language}' };
assert.equal(composePrompt([literalInput], new Map(), new Map(), { projectLanguage: 'British English' }).parts[0].text, '{novel.language}');
await click(button('Reset inputs'));
assert.equal(componentPreview.querySelector('pre'), null);

const codexId = await treeMenu('New prompt component');
await act(async () => actions.updateNode('prompts', codexId, { title: 'Codex' }));
await change(field('Component text'), '{codex.context}');
await go('Advanced');
assert.match(preview(), /Use the following Codex glossary.*<codex>\n<entry name="Ciarán &amp; &quot;the Tide&quot;"[^>]*field="synopsis">/s);
assert.ok(!field('Prompt inputs'));
assert.match(field('Included Components').textContent, /No components included yet/);
const glossaryText = field('Component text preview').querySelector('pre').textContent;
await click(button('Copy Component text'));
assert.equal(copied, glossaryText);
const glossaryXml = new DOMParser().parseFromString('<message>' + glossaryText + '</message>', 'application/xml');
assert.equal(glossaryXml.querySelectorAll('codex > entry').length, 1, 'Hidden entries and non-Codex content stay out');
assert.equal(glossaryXml.querySelector('codex > entry').textContent.trim(), 'Lantern & tide </codex>.');

const codexComponent = findNode(current().sections.prompts, codexId);
const codexLink = makePromptComponentLink(codexComponent, 'system');
const codexOptions = { components: promptLibrary(current()).components };
assert.deepEqual(composePrompt([codexLink], new Map(), new Map(), codexOptions).parts, [], 'An empty Codex omits the entire section');
const glossaryNotes = promptContextNotes(current());
const glossaryNote = glossaryNotes.get(synopsisOnly);
glossaryNotes.set(synopsisOnly, { ...glossaryNote, node: { ...glossaryNote.node, content: '<p>Live character profile.</p>' } });
const linkedCodex = composePrompt([codexLink], glossaryNotes, new Map(), codexOptions);
assert.deepEqual(linkedCodex.inputDefinitions, []);
assert.equal(linkedCodex.parts[0].role, 'system');
assert.match(linkedCodex.parts[0].text, /Live character profile/);
const manualCodex = { ...direct, message: 'system', context: { deduplicate: true } };
const selectedGlossary = composePrompt([codexLink, manualCodex], glossaryNotes, new Map(), codexOptions);
assert.equal(selectedGlossary.parts.length, 1, 'A selected Codex field takes precedence in the same message');
assert.match(selectedGlossary.parts[0].text, /Lantern &amp; tide/);

const personasId = await treeMenu('New prompt component');
await act(async () => actions.updateNode('prompts', personasId, { title: 'Personas' }));
await change(field('Component text'), '{personas}\n   ');
await go('Advanced');
assert.match(field('Component text preview').textContent, /No content in this message/);
assert.ok(!field('Prompt inputs'));
assert.match(field('Included Components').textContent, /No components included yet/);
assert.equal(button('Copy Component text').disabled, true);
await go('Instructions');
const persona = 'Prefer direct prose & keep <beats> visible.\nPreserve paragraphs.';
await change(field('Component text'), '{personas}\n\n' + persona);
await go('Preview');
const personaPreview = field('Component text preview').querySelector('pre').textContent;
assert.equal(personaPreview, 'Use these author preferences when preparing your response.\n\n<personas>\nPrefer direct prose &amp; keep &lt;beats&gt; visible.\nPreserve paragraphs.\n</personas>');
await click(button('Copy Component text'));
assert.equal(copied, personaPreview);
const personasComponent = findNode(current().sections.prompts, personasId);
const linkedPersonas = composePrompt([makePromptComponentLink(personasComponent, 'system')], glossaryNotes, new Map(), {
  components: promptLibrary(current()).components,
});
assert.deepEqual(linkedPersonas.inputDefinitions, []);
assert.deepEqual(linkedPersonas.parts.map(part => [part.role, part.text]), [['system', personaPreview]]);

const seriesContextId = await treeMenu('New prompt component');
await act(async () => actions.updateNode('prompts', seriesContextId, { title: 'SeriesContext' }));
const seriesDescription = 'A coast of hidden doors & changing tides.\nKeep <runes> as written.';
await change(field('Component text'), '{series.context}\n\n' + seriesDescription);
await go('Advanced');
assert.match(field('Component text preview').textContent, /No content in this message/);
assert.ok(!field('Prompt inputs'));
assert.match(field('Included Components').textContent, /No components included yet/);
assert.equal(button('Copy Component text').disabled, true);
await act(async () => assert.ok(actions.updateNovelSettings(current().id, { series: 'The Salt Atlas' })));
await go('Preview');
const seriesIntro = 'This novel is part of the “The Salt Atlas” series.';
const seriesPreview = field('Component text preview').querySelector('pre').textContent;
assert.equal(seriesPreview, seriesIntro + '\n\n<seriesDescription>\nA coast of hidden doors &amp; changing tides.\nKeep &lt;runes&gt; as written.\n</seriesDescription>');
await click(button('Copy Component text'));
assert.equal(copied, seriesPreview);
const seriesComponent = findNode(current().sections.prompts, seriesContextId);
const linkedSeries = composePrompt([makePromptComponentLink(seriesComponent, 'system')], glossaryNotes, new Map(), {
  components: promptLibrary(current()).components, projectSeries: current().series,
});
assert.deepEqual(linkedSeries.inputDefinitions, []);
assert.deepEqual(linkedSeries.parts.map(part => [part.role, part.text]), [['system', seriesPreview]]);
await go('Instructions');
await change(field('Component text'), '{series.context}\n  ');
await go('Preview');
assert.equal(field('Component text preview').querySelector('pre').textContent, seriesIntro);
await act(async () => assert.ok(actions.updateNovelSettings(current().id, { series: '' })));
assert.match(field('Component text preview').textContent, /No content in this message/);

let sceneFolder;
let sceneToContinue;
let summaryFolder;
let replacementFolder;
let workshopFolder;
await act(async () => {
  const usedComponents = [instructionsId, personasId, codexId, additionalId]
    .map(componentId => findNode(current().sections.prompts, componentId));
  const promptLibraryFolder = actions.addNode('prompts', null, 'folder', 'Novelcrafter Prompts');
  const reusableFolder = actions.addNode('prompts', promptLibraryFolder, 'folder', 'Prompt Components');
  for (const component of usedComponents) {
    const newId = actions.addNode('prompts', reusableFolder, 'prompt-component', component.title);
    const promptBlocks = structuredClone(component.promptBlocks);
    if (component.title === 'Additional Context') promptBlocks[0].sources = [{ noteId: synopsisOnly, field: 'synopsis' }];
    if (component.title === 'Additional Instructions') promptBlocks[0].text = 'Saved wording from the component.';
    actions.updateNode('prompts', newId, { promptBlocks });
  }
  const workshopComponents = findNode(current().sections.prompts, reusableFolder).children;
  const chatContext = actions.addNode('prompts', reusableFolder, 'prompt-component', 'Chat/DefaultContext');
  actions.updateNode('prompts', chatContext, {
    promptBlocks: ['Personas', 'Additional Instructions', 'Codex', 'Additional Context']
      .map(title => makePromptComponentLink(workshopComponents.find(node => node.title === title), 'user')),
  });
  const chatInstructions = actions.addNode('prompts', reusableFolder, 'prompt-component', 'Chat/DefaultInstructions');
  const [chatRules] = findNode(current().sections.prompts, chatInstructions).promptBlocks;
  actions.updateNode('prompts', chatInstructions, {
    promptBlocks: [{ ...chatRules, text: 'Respond in Markdown and use {novel.language} spelling and grammar.' }],
  });
  sceneFolder = actions.addNode('prompts', promptLibraryFolder, 'folder', 'Scene Beat Completions');
  summaryFolder = actions.addNode('prompts', promptLibraryFolder, 'folder', 'Scene Summarizations');
  replacementFolder = actions.addNode('prompts', promptLibraryFolder, 'folder', 'Text Replacements');
  workshopFolder = actions.addNode('prompts', promptLibraryFolder, 'folder', 'Workshop Chats');
  const actId = actions.addNode('binder', null, 'act', 'Harbor Act');
  const chapterId = actions.addNode('binder', actId, 'chapter', 'Harbor Chapter');
  const sceneBefore = actions.addNode('binder', chapterId, 'scene', 'Before the beat');
  sceneToContinue = actions.addNode('binder', chapterId, 'scene', 'Continue here');
  const sceneAfter = actions.addNode('binder', chapterId, 'scene', 'After the beat');
  actions.updateNode('binder', chapterId, { synopsis: '<p>Whole chapter summary.</p>' });
  actions.updateNode('binder', sceneBefore, { synopsis: '<p>Earlier summary &amp; evidence.</p>', content: '<p>The earlier lamp flashed.</p>' });
  actions.updateNode('binder', sceneToContinue, { synopsis: '<p>Current scene summary.</p>', content: '<p>The lamp sputtered.</p>' });
  actions.updateNode('binder', sceneAfter, { synopsis: '<p>Later summary.</p>' });
  const expandScene = actions.addNode('binder', chapterId, 'scene', 'Passage to expand');
  actions.updateNode('binder', expandScene, {
    content: '<p>Earlier ' + 'before '.repeat(200) + 'The lamp &amp; tide. ' + 'after '.repeat(200) + 'Later</p>',
  });
  const lighthouse = actions.addNode('codex', null, 'doc', 'Harbor lighthouse');
  actions.updateNode('codex', lighthouse, { content: '<p>A stone tower at the harbor mouth.</p>' });
  actions.setTab('prompts');
  actions.select(sceneFolder);
});
const generalPurposeId = await treeMenu('New scene beat prompt', sceneFolder);
const generalPurpose = findNode(current().sections.prompts, generalPurposeId);
assert.equal(generalPurpose.title, 'General Purpose');
assert.ok(validPromptBlocks(generalPurpose.promptBlocks));
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Words', 'Instructions', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / ').pop()),
  ['Additional Instructions', 'Personas', 'Codex', 'Additional Context']);
await go('Preview');
const wordChoices = field('Words choices');
const assertEmptySceneUse = () => {
  assert.match(userPreview(), /No content in this message/);
  assert.doesNotMatch(preview(), /<storySoFar>|<codex>|<personas>|<pointOfView>|Saved wording from the component/);
  assert.ok(!field('Assistant Message preview'));
  assert.ok(!button('Clear scene'));
  assert.equal(field('Scene beat').querySelector('input').value, '');
  assert.equal(field('Scene beat').querySelector('select').value, '');
  assert.equal(field('Instructions value for this use').value, '');
  assert.equal(field('Words choices').querySelectorAll('[aria-pressed="true"]').length, 0);
  assert.equal(button('Copy prompt').disabled, true);
};
assertEmptySceneUse();
const legacyDefault = generalPurpose.promptBlocks.map(block => block.wordCount
  ? { ...block, choices: { ...block.choices, defaults: [block.choices.options[1].id] } }
  : block);
const legacyPreview = composePrompt(legacyDefault, promptContextNotes(current()), new Map(), {
  components: promptLibrary(current()).components,
});
assert.ok(legacyPreview.parts.every(part => part.role === 'system'), 'Saved preset choices and linked context do not fill a new scene use');
assert.deepEqual(legacyPreview.missing.map(item => item.label), ['Words']);
await click(button('400', wordChoices));
assert.match(preview(), /about 400 words/);
assert.doesNotMatch(preview(), /<storySoFar>|<pointOfView>/);
await click(button('200', wordChoices));
assert.match(preview(), /about 200 words/);
await click(button('600', wordChoices));
assert.match(preview(), /about 600 words/);
const customWordCount = field('Prompt inputs').querySelector('input[type="number"]');
await change(customWordCount, '0');
assert.equal(button('Copy prompt').disabled, true);
await change(customWordCount, '325');
assert.equal(button('Copy prompt').disabled, false);
await click(button('Choose scene from Binder'));
await click(button('Continue here', document.querySelector('[role="dialog"][aria-label="Choose scene from Binder"]')));
const sceneControls = field('Scene beat');
await change(sceneControls.querySelector('input'), 'First person, Myra');
await change(sceneControls.querySelector('select'), 'present tense');
await change(sceneControls.querySelector('label textarea'), 'Myra takes the key & retreats.');
await change(field('Instructions value for this use'), 'Keep the action concrete.');
assert.doesNotMatch(preview(), /<codex>|<personas>/, 'Choosing a scene does not choose the Codex or Personas');
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
await chooseContext('Additional Context', 'Binder', 'A chapter');
await click(sceneControls.querySelector('input[type="checkbox"]'));
const rolePreviews = [...field('Prompt preview').querySelectorAll('section[aria-label$="Message preview"]')];
assert.deepEqual(rolePreviews.map(section => section.getAttribute('aria-label')),
  ['System Message preview', 'User Message preview', 'Assistant Message preview', 'User Message preview']);
assert.match(rolePreviews[0].textContent, /present tense.*Keep the action concrete/s);
assert.match(rolePreviews[1].textContent, /<personas>.*<codex>.*Harbor lighthouse.*<storySoFar>.*<act title="Harbor Act">.*Earlier summary &amp; evidence/s);
assert.doesNotMatch(rolePreviews[1].textContent, /Lantern &amp; tide|Whole chapter summary|Current scene summary|Later summary/);
assert.match(rolePreviews[2].textContent, /The lamp sputtered/);
assert.match(rolePreviews[3].textContent, /about 325 words.*First person, Myra.*Myra takes the key &amp; retreats.*Revised chapter/s);
assert.doesNotMatch(rolePreviews[3].textContent, /Harbor lighthouse|Lantern &amp; tide/);
await click(button('Copy prompt'));
assert.match(copied, /System Message.*User Message.*<storySoFar>.*Assistant Message.*The lamp sputtered.*User Message.*325 words.*<beat>/s);
const sceneNotes = promptContextNotes(current());
const sceneOptions = { components: promptLibrary(current()).components };
const sourceScene = sceneNotes.get(sceneToContinue);
sceneNotes.set(sceneToContinue, { ...sourceScene, node: { ...sourceScene.node, content: '' } });
const emptyScene = composePrompt(generalPurpose.promptBlocks, sceneNotes, new Map(), { ...sceneOptions, sceneBeat: { sceneId: sceneToContinue } });
assert.ok(!emptyScene.parts.some(part => part.role === 'assistant'), 'Previous scene prose requires the same-POV choice');
const sameView = composePrompt(generalPurpose.promptBlocks, sceneNotes, new Map(), {
  ...sceneOptions, sceneBeat: { sceneId: sceneToContinue, usePreviousScene: true },
});
assert.equal(sameView.parts.find(part => part.role === 'assistant').text, 'The earlier lamp flashed.');
const preceding = composePrompt(generalPurpose.promptBlocks, sceneNotes, new Map(), {
  ...sceneOptions, sceneBeat: { sceneId: sceneToContinue, textBefore: 'Omit ' + 'earlier '.repeat(648) + 'last\n\nparagraph' },
});
assert.equal(preceding.parts.find(part => part.role === 'assistant').text, 'earlier '.repeat(648) + 'last\n\nparagraph');
await click(button('Reset inputs'));
assertEmptySceneUse();
await click(button('400', field('Words choices')));
assert.match(userPreview(), /about 400 words/);
await selectNote(id);
await selectNote(generalPurposeId);
await go('Preview');
assertEmptySceneUse();

const defaultSummaryId = await treeMenu('New scene summary prompt', summaryFolder);
const defaultSummary = findNode(current().sections.prompts, defaultSummaryId);
assert.equal(defaultSummary.title, 'Default');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Words', 'Instructions']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / ').pop()),
  ['Additional Instructions', 'Personas']);
await go('Preview');
const assertEmptySummary = () => {
  assert.match(systemPreview(), /Keep the summary within 80 words/);
  assert.match(userPreview(), /No content in this message/);
  assert.equal(button('80', field('Words choices')).getAttribute('aria-pressed'), 'true');
  assert.equal(button('Copy User Message').disabled, true);
  assert.ok(!button('Clear scene'));
};
assertEmptySummary();
for (const limit of ['120', '300']) {
  await click(button(limit, field('Words choices')));
  assert.ok(systemPreview().includes('Keep the summary within ' + limit + ' words.'));
  assert.match(userPreview(), /No content in this message/);
}
await change(field('Prompt inputs').querySelector('input[type="number"]'), '95');
assert.match(systemPreview(), /Keep the summary within 95 words/);
await change(field('Instructions value for this use'), 'Retain the surprising decision.');
assert.match(systemPreview(), /<instructions>.*Retain the surprising decision/s);
assert.match(userPreview(), /No content in this message/);
await click(button('Choose scene from Binder'));
await click(button('Continue here', document.querySelector('[role="dialog"][aria-label="Choose scene from Binder"]')));
assert.match(userPreview(), /<scene>\s+The lamp sputtered\.\s+<\/scene>/);
assert.doesNotMatch(userPreview(), /<personas>|<scenePointOfView>|<codex>|Earlier summary|Later summary/);
const summaryControls = field('Scene to summarize');
await change(summaryControls.querySelector('input:not([type="checkbox"])'), 'First person, Myra');
assert.match(userPreview(), /<scenePointOfView>\s+First person, Myra\s+<\/scenePointOfView>/);
await click(button('Clear scene'));
assert.match(userPreview(), /No content in this message/);
await click(summaryControls.querySelector('input[type="checkbox"]'));
assert.match(userPreview(), /<personas>/);
await click(summaryControls.querySelector('input[type="checkbox"]'));
await click(button('Add context to Additional Context', field('Prompt preview')));
await click(button('Codex', contextPicker()));
await click(button('Harbor lighthouse', contextPicker()));
assert.match(userPreview(), /<codex>.*Harbor lighthouse.*A stone tower at the harbor mouth/s);
assert.doesNotMatch(userPreview(), /<scene>|Lantern &amp; tide/);
await change(field('Additional Context additional text'), 'A pasted detail & an <alias>.');
await click(button('Copy User Message'));
assert.match(copied, /<additional_context>\s+A pasted detail &amp; an &lt;alias&gt;\./);
assert.doesNotMatch(copied, /95 words|<scene>/);
await click(button('Reset inputs'));
assertEmptySummary();
await change(field('Additional Context additional text'), 'A temporary detail.');
await selectNote(generalPurposeId);
await selectNote(defaultSummaryId);
await go('Preview');
assertEmptySummary();

const expandId = await treeMenu('New Expand prompt', replacementFolder);
const expand = findNode(current().sections.prompts, expandId);
assert.equal(expand.title, 'Expand');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Instructions', 'Length', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / ').pop()),
  ['Personas', 'Codex', 'Additional Context']);
await go('Preview');
const assertEmptyExpand = () => {
  assert.match(userPreview(), /No content in this message/);
  assert.match(systemPreview(), /<instructions>.*Flesh out the scene/s);
  assert.doesNotMatch(systemPreview(), /<targetWordCount>/);
  assert.equal(button('Copy User Message').disabled, true);
  assert.ok(!button('Clear passage'));
};
assertEmptyExpand();
await click(button('Add: Sensory details', field('Instructions choices')));
await click(button('Add: Feelings', field('Instructions choices')));
await click(button('Add: Introspection', field('Instructions choices')));
await change(field('Instructions custom text'), 'Give the setting more space.');
assert.match(systemPreview(), /<instructions>.*Add sensory details.*Develop the character’s feelings.*Deepen the viewpoint.*Give the setting more space/s);
assert.doesNotMatch(systemPreview(), /Flesh out the scene/);
await click(button('Double', field('Length choices')));
assert.match(systemPreview(), /<targetWordCount>.*twice the original length/s);
assert.doesNotMatch(systemPreview(), /Target about 0 words/);
await click(button('Choose text from Binder'));
await click(button('Passage to expand', document.querySelector('[role="dialog"][aria-label="Choose text from Binder"]')));
assert.match(userPreview(), /No content in this message/);
assert.equal(button('Use selection').disabled, true);
const passage = field('Text to expand').querySelector('textarea[readonly]');
const start = passage.value.indexOf('The lamp & tide.');
await act(async () => {
  passage.focus();
  passage.dispatchEvent(new dom.MouseEvent('mousedown', { bubbles: true, button: 0 }));
  passage.setSelectionRange(start, start + 'The lamp & tide.'.length);
  passage.dispatchEvent(new dom.MouseEvent('mouseup', { bubbles: true, button: 0 }));
});
assert.equal(button('Use selection').disabled, false);
await click(button('Use selection'));
assert.match(userPreview(), /<text words="4">\s+The lamp &amp; tide\.\s+<\/text>/);
assert.equal(userPreview().match(/<textBefore>\s*([\s\S]*?)\s*<\/textBefore>/)[1], 'before '.repeat(200).trim());
assert.equal(userPreview().match(/<textAfter>\s*([\s\S]*?)\s*<\/textAfter>/)[1], 'after '.repeat(200).trim());
assert.doesNotMatch(userPreview(), /<codex>|<personas>|Earlier|Later/);
assert.match(systemPreview(), /Target about 8 words/);
await click(button('Triple', field('Length choices')));
assert.match(systemPreview(), /Target about 12 words/);
await change(field('Length custom text'), '400');
assert.match(systemPreview(), /<targetWordCount>\s+Aim for about 400 words\./);
await click(button('Clear passage'));
assert.match(userPreview(), /No content in this message/);
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.doesNotMatch(userPreview(), /<text words=|<textBefore>|<personas>|Lantern &amp; tide/);
await change(field('Text to expand').querySelector('textarea'), 'The light fell.');
await click(button('Copy User Message'));
assert.match(copied, /<codex>.*<text words="3">\s+The light fell\./s);
assert.doesNotMatch(copied, /<textBefore>|<textAfter>|<targetWordCount>/);
await click(button('Reset inputs'));
assertEmptyExpand();
await change(field('Text to expand').querySelector('textarea'), 'Temporary passage.');
await selectNote(defaultSummaryId);
await selectNote(expandId);
await go('Preview');
assertEmptyExpand();

const rephraseId = await treeMenu('New Rephrase prompt', replacementFolder);
const rephrase = findNode(current().sections.prompts, rephraseId);
assert.equal(rephrase.title, 'Rephrase');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Instructions', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / ').pop()),
  ['Personas', 'Codex', 'Additional Context']);
await go('Preview');
const rephraseChoices = field('Instructions choices');
const rephraseText = field('Text to rephrase').querySelector('textarea');
const customRephrase = field('Instructions custom text');
assert.ok(rephraseChoices instanceof dom.HTMLSelectElement);
assert.equal(rephraseChoices.options.length, 10);
assert.equal(rephraseChoices.value, '');
assert.match(userPreview(), /No content in this message/);
assert.equal(button('Copy prompt').disabled, true);
await change(rephraseText, 'The lantern went dark.');
assert.match(userPreview(), /<text words="4">\s+The lantern went dark\./);
assert.equal(button('Copy prompt').disabled, true);
const showChoice = [...rephraseChoices.options].find(option => option.textContent === "Show, don't tell");
await change(rephraseChoices, showChoice.value);
assert.match(systemPreview(), /<instructions>\s+Convey the meaning through concrete action/);
assert.equal(button('Copy prompt').disabled, false);
await change(customRephrase, 'Make it more dramatic & keep <subtext>.');
assert.equal(rephraseChoices.value, '');
assert.match(systemPreview(), /<instructions>\s+Make it more dramatic &amp; keep &lt;subtext&gt;\./);
await change(rephraseChoices, showChoice.value);
assert.equal(customRephrase.value, '');
await click(button('Reset inputs'));
assert.match(userPreview(), /No content in this message/);
assert.equal(button('Copy prompt').disabled, true);
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.doesNotMatch(userPreview(), /<text words=|<personas>|Lantern &amp; tide/);
await selectNote(expandId);
await selectNote(rephraseId);
await go('Preview');
assert.match(userPreview(), /No content in this message/);
assert.equal(field('Instructions choices').value, '');

const shortenId = await treeMenu('New Shorten prompt', replacementFolder);
const shorten = findNode(current().sections.prompts, shortenId);
assert.equal(shorten.title, 'Shorten');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Length', 'Instructions']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / ').pop()),
  ['Additional Instructions', 'Personas']);
await go('Preview');
const shortenLengths = field('Length choices');
const shortenText = field('Text to shorten').querySelector('textarea');
const assertEmptyShorten = () => {
  assert.match(userPreview(), /No content in this message/);
  assert.doesNotMatch(systemPreview(), /Keep the result within|Saved wording from the component/);
  assert.equal(button('Copy prompt').disabled, true);
};
assertEmptyShorten();
await click(button('Half', shortenLengths));
assert.match(systemPreview(), /half its original length/);
assert.doesNotMatch(systemPreview(), /within 0 words/);
assert.match(userPreview(), /No content in this message/);
await change(shortenText, 'Then the old lantern went completely dark.');
assert.match(userPreview(), /<text words="7">/);
assert.match(systemPreview(), /Keep the result within 4 words/);
await click(button('Quarter', shortenLengths));
assert.match(systemPreview(), /Keep the result within 2 words/);
await click(button('Single paragraph', shortenLengths));
assert.match(systemPreview(), /as one coherent paragraph/);
assert.doesNotMatch(systemPreview(), /Keep the result within/);
await change(field('Length custom text'), '100');
assert.match(systemPreview(), /<instructions>\s+Keep the result within 100 words\./);
assert.doesNotMatch(systemPreview(), /one coherent paragraph/);
await change(field('Instructions value for this use'), 'Keep the opening image.');
assert.match(systemPreview(), /<instructions>\s+Keep the opening image/);
assert.doesNotMatch(userPreview(), /Keep the opening image|<personas>|<codex>/);
await click(button('Reset inputs'));
assertEmptyShorten();
await click(button('Add context to Additional Context', field('Prompt preview')));
await click(button('Codex', contextPicker()));
await click(button('Harbor lighthouse', contextPicker()));
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.doesNotMatch(userPreview(), /<text words=|<personas>|Lantern &amp; tide/);
await click(button('Quarter', shortenLengths));
assert.doesNotMatch(systemPreview(), /Keep the result within/);
await change(shortenText, 'Then the old lantern went completely dark.');
assert.match(systemPreview(), /Keep the result within 2 words/);
await selectNote(rephraseId);
await selectNote(shortenId);
await go('Preview');
assertEmptyShorten();

const workshopId = await treeMenu('New Developmental Editor prompt', workshopFolder);
const workshop = findNode(current().sections.prompts, workshopId);
assert.equal(workshop.title, 'Developmental Editor');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Genre', 'Feedback', 'Instructions', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / Prompt Components / ').pop()),
  ['Chat/DefaultContext', 'Chat/DefaultInstructions']);
await go('Preview');
const genreChoices = field('Genre choices');
const feedbackChoices = field('Feedback choices');
const workshopMessage = field('Prompt preview').querySelector('textarea[placeholder="What would you like feedback on?"]');
const assertEmptyWorkshop = () => {
  assert.match(userPreview(), /No content in this message/);
  assert.match(systemPreview(), /editor for a novel.*general advice.*Respond in Markdown/s);
  assert.doesNotMatch(systemPreview(), /<codex>|Saved wording from the component/);
  assert.equal(button('Copy prompt').disabled, true);
};
assertEmptyWorkshop();
assert.equal(field('Feedback custom text'), null);
const fantasy = [...genreChoices.options].find(option => option.textContent === 'Fantasy');
await change(genreChoices, fantasy.value);
assert.match(systemPreview(), /specializing in “Fantasy”/);
await change(field('Genre custom text'), 'Gothic mystery');
assert.equal(genreChoices.value, '');
assert.match(systemPreview(), /specializing in “Gothic mystery”/);
for (const [focus, advice] of Object.entries({
  Pacing: /tension stalls/,
  Dialogue: /speaker’s voice/,
  Characterization: /goals, motivations/,
  Structural: /spacing of turning points/,
  Developmental: /central conflict/,
})) {
  await click(button(focus, feedbackChoices));
  assert.ok(systemPreview().includes('asking for “' + focus + '”'));
  assert.match(systemPreview(), advice);
}
await change(field('Instructions value for this use'), 'Lead with the most consequential revision.');
assert.match(systemPreview(), /<instructions>\s+Lead with the most consequential revision/);
assert.match(userPreview(), /No content in this message/);
await change(workshopMessage, 'Where does the second act lose momentum?\nKeep {novel.language} as a literal.');
assert.match(userPreview(), /Where does the second act lose momentum\?\s+Keep \{novel\.language\} as a literal\./);
assert.doesNotMatch(userPreview(), /<codex>|Lead with the most consequential revision/);
await click(button('Reset inputs'));
assertEmptyWorkshop();
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.equal(userPreview().match(/<codex>/g).length, 1);
assert.doesNotMatch(userPreview(), /Where does the second act|Lantern &amp; tide/);
assert.doesNotMatch(systemPreview(), /<codex>|Harbor lighthouse/);
await change(workshopMessage, 'Does the lighthouse clarify the setting?');
assert.match(userPreview(), /Harbor lighthouse.*Does the lighthouse clarify the setting/s);
await selectNote(shortenId);
await selectNote(workshopId);
await go('Preview');
assertEmptyWorkshop();

const generalChatId = await treeMenu('New General Chat prompt', workshopFolder);
const generalChat = findNode(current().sections.prompts, generalChatId);
assert.equal(generalChat.title, 'General Chat');
assert.ok(isReadableProject(current()));
const fixedGeneralChat = composePrompt(generalChat.promptBlocks, new Map(), new Map(), {
  components: promptLibrary(current()).components,
  projectTitle: 'Novel titled {date.today}',
  today: new Date(2026, 10, 29, 12),
});
assert.match(fixedGeneralChat.parts[0].text, /Sunday, November 29, 2026.*"Novel titled \{date\.today\}"/);
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Instructions', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / Prompt Components / ').pop()),
  ['Chat/DefaultContext', 'Chat/DefaultInstructions']);
await go('Preview');
const generalChatMessage = field('Prompt preview').querySelector('textarea[placeholder="What would you like feedback on?"]');
const assertEmptyGeneralChat = () => {
  assert.match(userPreview(), /No content in this message/);
  assert.match(systemPreview(), /expert assistant to a novel author.*Respond in Markdown/s);
  assert.ok(systemPreview().includes('today is ' + new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(new Date())));
  assert.ok(systemPreview().includes('their story "' + current().title + '"'));
  assert.doesNotMatch(systemPreview(), /<codex>|Saved wording from the component/);
};
assertEmptyGeneralChat();
await change(field('Instructions value for this use'), 'Use concise paragraphs.');
assert.match(systemPreview(), /<instructions>\s+Use concise paragraphs/);
assert.match(userPreview(), /No content in this message/);
const generalChatQuestion = 'What does the lighthouse tell readers about the setting?';
await change(generalChatMessage, generalChatQuestion);
assert.ok(userPreview().includes(generalChatQuestion));
assert.doesNotMatch(userPreview(), /<codex>|Use concise paragraphs/);
assert.ok(!systemPreview().includes(generalChatQuestion));
await click(button('Reset inputs'));
assertEmptyGeneralChat();
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.ok(!userPreview().includes(generalChatQuestion));
await change(generalChatMessage, generalChatQuestion);
assert.ok(userPreview().includes(generalChatQuestion) && userPreview().includes('Harbor lighthouse'));
await selectNote(workshopId);
await selectNote(generalChatId);
await go('Preview');
assertEmptyGeneralChat();

await act(async () => {
  const importedScene = actions.addNode('binder', null, 'doc', 'Imported scene');
  actions.updateNode('binder', importedScene, { content: '<p>Imported manuscript prose.</p>', synopsis: '<p>Imported scene synopsis.</p>' });
});
const sceneBeatsId = await treeMenu('New Scene Beats from Summary prompt', workshopFolder);
const sceneBeats = findNode(current().sections.prompts, sceneBeatsId);
assert.equal(sceneBeats.title, 'Scene Beats from Summary');
assert.ok(isReadableProject(current()));
await go('Advanced');
assert.deepEqual([...field('Input definitions').querySelectorAll('h3')].map(heading => heading.textContent),
  ['Amount', 'Scene', 'Instructions', 'Additional Context']);
assert.deepEqual([...field('Included Components').querySelectorAll('li button')].map(item => item.textContent.split(' / Prompt Components / ').pop()),
  ['Chat/DefaultContext', 'Chat/DefaultInstructions']);
await go('Preview');
const assertEmptySceneBeats = () => {
  assert.match(systemPreview(), /list of 12 detailed scene beats/);
  assert.match(systemPreview(), /Return a numbered Markdown list/);
  assert.doesNotMatch(systemPreview(), /Develop the beats for the following scene summary|<codex>/);
  assert.match(userPreview(), /No content in this message/);
  assert.equal(button('Copy prompt').disabled, true);
};
assertEmptySceneBeats();
const amountChoices = field('Amount choices');
for (const count of [4, 8]) {
  await click(button(String(count), amountChoices));
  assert.ok(systemPreview().includes('list of ' + count + ' detailed scene beats'));
}
await click(tool('Add context to Scene'));
assert.ok(button('Continue here', contextPicker()));
assert.equal(button('Passage to expand', contextPicker()), undefined);
assert.equal(button('Harbor Chapter', contextPicker()), undefined);
await click(button('Continue here', contextPicker()));
assert.match(systemPreview(), /<scene title="Continue here"[^>]*field="synopsis">\s*Current scene summary/);
assert.doesNotMatch(systemPreview(), /The lamp sputtered|Whole chapter summary/);
assert.match(userPreview(), /No content in this message/);
assert.equal(button('Copy prompt').disabled, false);
await click(tool('Add context to Scene'));
await click(button('Imported scene', contextPicker()));
assert.match(systemPreview(), /<note title="Imported scene"[^>]*field="synopsis">\s*Imported scene synopsis/);
assert.doesNotMatch(systemPreview(), /Imported manuscript prose|Current scene summary/);
const customBeatAmount = field('Prompt preview').querySelector('input[placeholder="e.g. 10"]');
await change(customBeatAmount, '0');
assert.equal(button('Copy prompt').disabled, true);
await change(customBeatAmount, '10');
assert.match(systemPreview(), /list of 10 detailed scene beats/);
assert.equal(button('Copy prompt').disabled, false);
const sceneBeatsMessage = field('Prompt preview').querySelector('textarea[placeholder="What would you like feedback on?"]');
await change(sceneBeatsMessage, 'Emphasize the turning point.');
assert.match(userPreview(), /Emphasize the turning point/);
assert.doesNotMatch(userPreview(), /Imported scene synopsis|<codex>/);
await click(button('Reset inputs'));
assertEmptySceneBeats();
await chooseContext('Additional Context', 'Codex', 'Harbor lighthouse');
assert.match(userPreview(), /<codex>.*Harbor lighthouse/s);
assert.doesNotMatch(userPreview(), /Emphasize the turning point/);
await selectNote(generalChatId);
await selectNote(sceneBeatsId);
await go('Preview');
assertEmptySceneBeats();

await selectNote(id);

dom.history.pushState({}, '', '/demo');
await render('read-only');
assert.match(preview(), /Revised chapter/);
assert.ok(!field('Prompt inputs') && !button('Copy prompt') && !button('Copy System Message'));
assert.ok(!tool('Add context to Source passage'));
await go('Instructions');
assert.ok(!field('Prompt instructions').querySelector('textarea') && !button('Insert component in User Message'));
await go('Advanced');
assert.match(field('Included Components').textContent, /Revised context/);
assert.ok(!field('Add prompt input'));
await act(async () => root.unmount());
dom.close();
console.log('Prompt messages, conditional instructions, grouped context, linked inputs, cloud persistence and read-only preview passed.');
