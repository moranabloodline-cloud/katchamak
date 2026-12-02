import { normalizeNovelSections, useKachamak } from './store';
import {canvasLocation, projectHomeNote} from './planning-canvas';
import {homepageRows, planningCanvasNode} from './homepage';
import type { NoteNode, Novel } from './types';

export const isDemoWorkspace = () => typeof window !== 'undefined' && window.location.pathname === '/demo';

const demoScope = '[data-demo-workspace], [data-slot="dialog-content"], [data-slot="popover-content"], [role="menu"]';
const demoControl = 'button, [role="button"], [role^="menuitem"], select, input, textarea';
const editAction = /^(?:add|new|create|edit|delete|rename|remove|move|reorder|duplicate|paste|import|upload|replace|save|apply|change|export|draw|calibrate|lock|unlock|publish|restore|change icon|choose cover|empty trash|format|undo|redo|attach|detach|set (?:color|status|priority)|mark (?:complete|incomplete|done)|insert)(?:\b|$)/i;

function isDemoEditControl(control: Element) {
  if (control.closest('[data-demo-view-action], [aria-label="Workspace sections"]')) return false;
  if (control.closest('[data-demo-edit-action]')) return true;
  if (control.matches('input[type="file"], input[type="color"], button[type="submit"]')) return true;
  if (control.matches('input[type="checkbox"], input[type="radio"]') &&
      !control.closest('[aria-label="Timeline workspace"]')) return true;
  const label = control.getAttribute('aria-label') || control.getAttribute('title') || control.textContent?.trim() || '';
  return editAction.test(label) || /^actions for /i.test(label) || /\b(?:card|column|note|project) actions$/i.test(label);
}

export function lockDemoControls() {
  const locked = new Map<Element, {ariaDisabled: string | null; tabIndex: string | null}>();
  const restore = (element: Element, previous: {ariaDisabled: string | null; tabIndex: string | null}) => {
    element.removeAttribute('data-demo-locked');
    for (const [name, value] of [['aria-disabled', previous.ariaDisabled], ['tabindex', previous.tabIndex]] as const) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
    locked.delete(element);
  };
  const refresh = () => {
    for (const [element, previous] of locked) {
      if (!element.isConnected || !element.closest(demoScope) || !isDemoEditControl(element)) restore(element, previous);
    }
    for (const control of document.querySelectorAll(demoControl)) {
      if (!control.closest(demoScope) || !isDemoEditControl(control)) continue;
      if (!locked.has(control)) locked.set(control, {ariaDisabled:control.getAttribute('aria-disabled'), tabIndex:control.getAttribute('tabindex')});
      if (!control.hasAttribute('data-demo-locked')) control.setAttribute('data-demo-locked', '');
      if (control.getAttribute('aria-disabled') !== 'true') control.setAttribute('aria-disabled', 'true');
      if (control.getAttribute('tabindex') !== '-1') control.setAttribute('tabindex', '-1');
    }
  };
  refresh();
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  });
  observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true,
    attributeFilter:['aria-label','title','aria-disabled','tabindex','data-demo-view-action','data-demo-edit-action']});

  const stop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const handle = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !target.closest(demoScope)) return;
    if (event.type === 'submit') {
      if (!target.matches('form[data-demo-view-action]')) stop(event);
      return;
    }
    if (['dragstart','drop','contextmenu'].includes(event.type)) return stop(event);
    const control = target.closest(demoControl);
    const key = event instanceof KeyboardEvent ? event.key : '';
    if (control && isDemoEditControl(control) &&
        (event.type !== 'keydown' || key === 'Enter' || key === ' ' || key.startsWith('Arrow'))) return stop(event);
    const field = target.closest('input, textarea, [contenteditable="true"]');
    if (!field || field.closest('[data-demo-view-action]') ||
        field.matches('[data-project-search], input[type="search"], input[role="combobox"]')) return;
    if (event.type === 'beforeinput' || key === ' ' || key === 'Enter') return stop(event);
    if (event.type === 'click' && field.matches('input[type="checkbox"],input[type="radio"]') &&
        !field.closest('[aria-label="Timeline workspace"]')) stop(event);
  };
  const events = ['dragstart','drop','contextmenu','beforeinput','keydown','pointerdown','click','submit'];
  events.forEach(type => document.addEventListener(type, handle, true));
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    events.forEach(type => document.removeEventListener(type, handle, true));
    locked.forEach((previous, element) => restore(element, previous));
  };
}

const navigation = new Set([
  'setTab', 'setView', 'select', 'openHomePage', 'openProjectHome', 'showSection',
  'setLeftPanelWidth', 'setRightPanelWidth', 'toggleLeftPanel', 'toggleRightPanel', 'setRightPanelOpen',
  'setActivePane', 'setSplitRatio', 'setPanelZoom', 'setInfoSynopsisRatio', 'setTreeScope',
  'setSubtreeCollapsed', 'setAllNodesCollapsed', 'selectCanvasInspectorTab', 'selectInspectorTab',
]);
const timelineNavigation = new Set(['display', 'detail', 'compact', 'pinnedRootId', 'center', 'span', 'toolsHidden', 'eventScope', 'hiddenDisplayButtons']);

export function openDemoWorkspace(project: Novel) {
  if (typeof project?.id !== 'string' || !project.sections) throw new Error('Invalid demo project');
  const state = useKachamak.getState();
  const actions: Record<string, unknown> = {};
  for (const [name, action] of Object.entries(state)) {
    if (typeof action === 'function' && !navigation.has(name)) actions[name] = () => false;
  }
  actions.updateNode = (section: Parameters<typeof state.updateNode>[0], id: string, patch: Partial<NoteNode>) => {
    if (Object.keys(patch).length === 1 && typeof patch.collapsed === 'boolean') {
      state.updateNode(section, id, {collapsed:patch.collapsed});
    }
  };
  actions.setTimeline = (patch: Parameters<typeof state.setTimeline>[0]) => {
    const changes = Object.entries(patch).filter(([key]) => timelineNavigation.has(key));
    if (changes.length) state.setTimeline(Object.fromEntries(changes));
  };
  const novel: Novel = {
    ...project, hiddenSections: [], hiddenTabs: [], mapsEnabled: true, publishEnabled: true,
    financeCurrency: project.financeCurrency ?? 'EUR', trash: [],
    ...(project.homepage ? {homepage:{...project.homepage, locked:true}} : {}),
    homePages: project.homePages?.map(page => ({...page, locked:true})),
  };
  normalizeNovelSections(novel);
  const firstCanvas = homepageRows(novel)[0];
  const home = projectHomeNote(novel) ?? (firstCanvas ? planningCanvasNode(novel,firstCanvas.id) : undefined);
  const location = home ? canvasLocation(state,home) : {activeTab:'binder' as const, view:'write' as const, selectedNodeId:null};
  useKachamak.setState({...actions, novels:[novel], activeNovelId:novel.id, paneAId:null, paneBId:null, renamingNodeId:null, ...location});
}
