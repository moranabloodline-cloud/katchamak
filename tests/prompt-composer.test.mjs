import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://draftopus.test' }).window;
for (const key of [
  'window','document','Document','DocumentFragment','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement',
  'HTMLTextAreaElement','Element','Node','NodeFilter','DOMParser','Event','MouseEvent','CustomEvent','KeyboardEvent',
  'MutationObserver','getComputedStyle','navigator',
]) {
  const value = key === 'window' ? dom : typeof dom[key] === 'function' && !/^[A-Z]/.test(key) ? dom[key].bind(dom) : dom[key];
  Object.defineProperty(globalThis, key, { configurable: true, value });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.cancelAnimationFrame = clearTimeout;
dom.matchMedia = () => ({ matches: true });
dom.HTMLElement.prototype.scrollIntoView = () => {};
let copied = '';
Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { copied = text; } } });

const { act, createElement } = await import('react');
const { createRoot } = await import('react-dom/client');
const { NotesSection } = await import('../src/components/kachamak/NotesSection.tsx');
const { useKachamak } = await import('../src/lib/kachamak/store.ts');
const { findNode } = await import('../src/lib/kachamak/utils.ts');
const { isReadableProject } = await import('../src/lib/kachamak/project-validation.ts');
const { composePrompt, validPromptBlocks } = await import('../src/lib/kachamak/prompt-composition.ts');
const { createLibraryNotePatch, applyLibraryNotePatch } = await import('../src/lib/kachamak/cloud-note-patch.mjs');

const actions = useKachamak.getState();
actions.createNovel('Prompt test', 'Tester');
const chapter = actions.addNode('binder', null, 'chapter', 'A chapter');
const character = actions.addNode('codex', null, 'doc', 'A character');
const hidden = actions.addNode('codex', null, 'doc', 'Hidden character');
const parent = actions.addNode('prompts', null, 'folder', 'Reusable prompts');
actions.updateNode('binder', chapter, { content: '<p>First &amp; second.</p><p>Third line.</p>' });
actions.updateNode('codex', character, { content: '<p>Character body.</p>', synopsis: '<p>Saved character synopsis.</p>' });
actions.updateNode('codex', hidden, { hidden: true, content: '<p>Hidden text.</p>' });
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
const textarea = () => field('Prompt tools').querySelector('textarea');

await render('editor');
assert.equal(field('Prompt preview'), null, 'Existing prompt notes keep their text editor');
const row = document.querySelector(`[data-note-id="${parent}"]`);
assert.ok(row);
await act(async () => row.dispatchEvent(new dom.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })));
const action = [...document.querySelectorAll('[role="menuitem"]')].find(el => el.textContent === 'New prompt');
await click(action);
const id = useKachamak.getState().selectedNodeId;
assert.equal(findNode(current().sections.prompts, parent).children[0].id, id);
assert.equal(field('Prompt tools').closest('[role="tabpanel"]').hidden, false, 'New prompts open the right Tools tab');
assert.equal(button('Copy prompt').disabled, true);

const base = snapshot();
await change(textarea(), 'Review this chapter for continuity.');
assert.match(field('System Message preview').textContent, /Review this chapter/);
assert.doesNotMatch(field('User Message preview').textContent, /Review this chapter/);
await click(button('Instructions'));
await click(button('Add choice'));
const newOption = [...field('Prompt tools').querySelectorAll('details')].find(panel => panel.querySelector('summary')?.textContent === 'Untitled choice');
assert.ok(newOption);
await click(newOption.querySelector('summary'));
await change(newOption.querySelector('input'), 'Tension');
await change(newOption.querySelector('textarea'), 'Build tension through setup and delay.');
await click(button('Setting', field('Default choices')));
await click(button('Tension', field('Default choices')));
assert.match(field('System Message preview').textContent, /specific details of its setting.*Build tension through setup and delay/s);
await click(button('Length'));
await click([...field('Prompt tools').querySelectorAll('label')].find(label => label.textContent === 'Required input').querySelector('input'));
assert.equal(button('Copy prompt').disabled, true);
await click(button('Double', field('Default choices')));
assert.equal(button('Copy prompt').disabled, false);
await click(button('Project context'));
await click(button('Binder / A chapter'));
assert.ok(!button('Codex / Hidden character'), 'Hidden notes stay out of the context picker');
await click(button('Codex / A character'));
await change(field('Content from Codex / A character'), 'synopsis');
await change(field('Add prompt block'), 'output');
await change(textarea(), 'Return three observations.');
await click(button('Move Output format up'));
assert.match(preview(), /Review this chapter.*Output format.*Return three observations.*Project context.*First & second\.\nThird line\..*Saved character synopsis\./s);
assert.doesNotMatch(preview(), /Character body|Hidden text/);
assert.match(field('User Message preview').textContent, /Return three observations/);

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

await click(button('Use'));
const useInputs = field('Prompt inputs');
const lengthChoices = field('Length choices');
assert.equal(button('Double', lengthChoices).getAttribute('aria-pressed'), 'true');
await click(button('Triple', lengthChoices));
assert.equal(button('Double', lengthChoices).getAttribute('aria-pressed'), 'false');
assert.match(field('System Message preview').textContent, /roughly three times/);
await click(button('Clear', lengthChoices));
assert.equal(button('Copy prompt').disabled, true);
await change(field('Length custom text'), '450 words');
assert.equal(button('Triple', lengthChoices).getAttribute('aria-pressed'), 'false');
await click(button('Sensory detail', field('Instructions choices')));
await change(field('Instructions custom text'), 'Preserve the point of view.');
await click([...useInputs.querySelectorAll('summary')].find(summary => summary.textContent.trim() === 'Project context'));
await change(field('Project context additional text'), 'Only look at the final paragraph.');
await click(button('Remove Codex / A character', useInputs));
const expectedSystem = [
  'Review this chapter for continuity.',
  'Instructions\nGround the passage in specific details of its setting.\n\nAdd sensory details that the viewpoint character would notice.\n\nBuild tension through setup and delay.\n\nPreserve the point of view.',
  'Length\n450 words',
].join('\n\n');
const expectedUser = [
  'Output format\nReturn three observations.',
  'Project context\nOnly look at the final paragraph.\n\nBinder / A chapter\nFirst & second.\nThird line.',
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
assert.deepEqual(snapshot(), saved, 'Use does not change the saved prompt');

await render('reopened');
assert.doesNotMatch(preview(), /Only look/);
assert.match(preview(), /Saved character synopsis/);
assert.match(field('System Message preview').textContent, /roughly twice/);
await act(async () => actions.updateNode('binder', chapter, { content: '<p>Revised chapter.</p>' }));
assert.match(preview(), /Revised chapter/);
await act(async () => actions.deleteNode('codex', character));
assert.doesNotMatch(preview(), /Saved character synopsis/);
await click(button('Project context'));
assert.match(field('Prompt tools').textContent, /Unavailable note/);

dom.history.pushState({}, '', '/demo');
await render('read-only');
assert.match(preview(), /Revised chapter/);
assert.ok(!textarea() && !field('Add prompt block') && !button('Use') && !button('Copy prompt') && !button('Copy System Message'));
await act(async () => root.unmount());
dom.close();
console.log('Prompt messages, choices and defaults, cloud persistence, reuse and read-only preview passed.');
