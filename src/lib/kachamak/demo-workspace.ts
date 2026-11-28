import { useKachamak } from './store';
import type { NoteNode, Novel } from './types';

export const isDemoWorkspace = () => typeof window !== 'undefined' && window.location.pathname === '/demo';

const editAction = /^(?:add|new|create|edit|delete|rename|remove|move|reorder|duplicate|paste|import|upload|save|unlock|publish|restore|change icon|empty trash|format|undo|redo)(?:\b|$)/i;

export function lockDemoControls() {
  const insideWorkspace = (element: Element) => !!element.closest('[data-demo-workspace], [data-slot="dialog-content"], [role="menu"]');
  const stop = (event: Event) => {event.preventDefault();event.stopImmediatePropagation();};
  const block = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !insideWorkspace(target)) return;
    if (['dragstart','drop','contextmenu'].includes(event.type)) return stop(event);
    const field = target.closest('input,textarea,[contenteditable="true"]');
    const search = field?.matches('[data-project-search], input[type="search"], input[role="combobox"]');
    if (event.type === 'beforeinput' && field && !search) return stop(event);
    if (event.type === 'keydown') {
      const key = (event as KeyboardEvent).key;
      if (field && !search && (key === ' ' || key === 'Enter')) return stop(event);
      return;
    }
    if (field?.matches('input[type="file"],input[type="color"]') ||
        field?.matches('input[type="checkbox"],input[type="radio"]') && !field.closest('[aria-label="Timeline workspace"]')) return stop(event);
    const button = target.closest('button,[role="menuitem"],[role="button"]');
    if (!button || button.hasAttribute('data-demo-view-action') || button.closest('[aria-label="Workspace sections"],[role="treeitem"]')) return;
    const label = button.getAttribute('aria-label') || button.getAttribute('title') || button.textContent?.trim() || '';
    if (editAction.test(label) || /\b(?:card|column|note|project) actions$/i.test(label)) stop(event);
  };
  const events = ['dragstart','drop','contextmenu','beforeinput','keydown','click','submit'];
  const handle = (event: Event) => event.type === 'submit' && event.target instanceof Element && insideWorkspace(event.target) ? stop(event) : block(event);
  events.forEach(type => document.addEventListener(type, handle, true));
  return () => events.forEach(type => document.removeEventListener(type, handle, true));
}

const navigation = new Set([
  'setTab', 'setView', 'select', 'openHomePage', 'showSection',
  'setLeftPanelWidth', 'setRightPanelWidth', 'toggleLeftPanel', 'toggleRightPanel', 'setRightPanelOpen',
  'setActivePane', 'setSplitRatio', 'setPanelZoom', 'setInfoSynopsisRatio', 'setTreeScope',
  'setSubtreeCollapsed', 'setAllNodesCollapsed', 'selectCanvasInspectorTab', 'selectInspectorTab',
]);
const timelineNavigation = new Set(['display', 'detail', 'compact', 'pinnedRootId', 'center', 'span', 'toolsHidden', 'eventScope']);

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
  useKachamak.setState({...actions, novels:[novel], activeNovelId:novel.id, activeTab:'binder', view:'homepage',
    selectedNodeId:null, paneAId:null, paneBId:null, renamingNodeId:null});
}
