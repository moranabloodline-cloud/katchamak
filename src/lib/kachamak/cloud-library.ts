'use client';
import { migrateBookArtwork, migrateLibraryArtwork } from './migrate-gallery-images';
import { readWorkspaceRoute, writeWorkspaceRoute } from './workspace-route';
import {HOME_ROOT, planningCanvasNode} from './homepage';
import {canvasLocation, migratePlanningCanvases, projectHomeNote} from './planning-canvas';
import { create } from 'zustand';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { useKachamak, isUsableBackup, normalizeNovelSections, exportNovelJson } from './store';
import { libraryRequestLimit, libraryRequestLimitMiB } from './cloud-library-limits';
import { validCloudLibrary } from './cloud-write-validation.mjs';
import { createLibraryNotePatch, type LibraryNotePatch } from './cloud-note-patch.mjs';
import { useCollections, type Collection } from './collections-store';
import { findNode, findNodeInNovel } from './utils';
import { legacyKanbanSelection, migratePlanningKanban } from './planning-kanban';
import { findPlanningStoryBoard, migratePlanningStoryBoards } from './planning-story-boards';
import { revealWorkspaceTab } from './workspace-tabs';
import { useLibraryPreferences } from './library-preferences';
import { newNovel } from './seed';
import type { NoteNode, Novel, ViewMode, TabKey, WorkspaceTabKey } from './types';
import { isWebSession, registerFolderStorage } from './session-storage';
import { useAppearancePreferences } from './appearance-preferences';
import { useAccountPreferences } from './account-preferences';
import {DEFAULT_EDITOR_APPEARANCE,validEditorAppearance,type EditorAppearance} from './page-format';
import { requestJson, RequestTimeoutError, InvalidResponseError } from './request-json';
import { takeLibraryPrefetch, type LibraryPrefetch } from './library-prefetch';
import {libraryOverviewPath, libraryProjectCard, libraryStartupPath, type LibraryProjectCard} from './library-projects';
import { draftStorage, lockLocalRecovery, recoveryStorageError, useLocalRecovery, type LocalDraft, type DraftSummary } from './local-recovery';
import {runWorkspaceAction,setHistoryOwner,historyStoreChanged,flushBookHistories,discardBookHistory} from './workspace-history';
import { cloneWorkspaceTab } from './clone-workspace-tab';
import { cloneLayout, withExistingTexts } from './clone-text-recovery';
import { mergeLibraryVersions, sameLibraryValue } from './library-reconciliation';
import {deviceLibrary, deviceRevision, initializeDevice, saveDevice, deviceFile, deviceFiles, storeDeviceFiles, syncJobs, updateJob, enableSync, disableSync, acceptRemote, LocalConflict, type DeviceFile} from './device-library';
import {cloudStatus, readCloudStatus, invalidateCloudStatus, projectHistory, restoreProject, drainSync, resumeCloudSync, deleteCloudCopy, acknowledgeCloudRecoveryNotice} from './project-sync';
import {originalImageId,originalImageLimit,originalImageType,validOriginalImageId} from './original-image';

type Navigation = Pick<ReturnType<typeof useKachamak.getState>, 'activeNovelId' | 'activeTab' | 'selectedNodeId' | 'paneAId' | 'paneBId' | 'activePane'> & {activeHomePageId?: string};
type LibraryLocation = { selectedCollection: string | null; expanded: string[] };
type LibraryContent = { novels: Novel[]; collections: Collection[]; editorAppearance?: EditorAppearance };
type Snapshot = LibraryContent & { view?: ViewMode; navigation?: Navigation; location?: LibraryLocation };
export const useWebLibrary = create<{ email: string; admin?:boolean; onDevice:boolean; ready: boolean; busy: boolean; pending: boolean; retrying: boolean; error: string | null; conflict: boolean; needsReview: boolean; deferredProjects: LibraryProjectCard[] | null }>(() => ({ email: '', onDevice:false, ready: false, busy: false, pending: false, retrying: false, error: null, conflict: false, needsReview: false, deferredProjects:null }));

export function useLibraryProjects() {
  const novels = useKachamak(state => state.novels);
  const deferred = useWebLibrary(state => state.deferredProjects);
  return useMemo(() => [...novels.map(novel => libraryProjectCard(novel)), ...(deferred ?? [])], [novels, deferred]);
}
let revision = 0, saved = '', applying = false, subscribed = false;
let initializing: Promise<void> | null = null, running: Promise<void> | null = null, refreshing: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let saveRetry: ReturnType<typeof setTimeout> | null = null;
let retryDelay = 1000;
type WriteReceipt = { payload: string } | { writeId: string };
type PendingWrite = WriteReceipt & { value: string; draft: LocalDraft | null };
let unconfirmedWrite: PendingWrite | null = null;
let reviewingConflict = false;
let accountId='';
let deviceMode=false,hasSyncJobs=false,lastSessionCheck=0;
let cloudRetryAt=0,cloudRetryDelay=1500;
let cloudIntervalMs=30000;
let cloudStorageWarning=0;
let syncing:Promise<void>|undefined;
let gzipLibrarySave = false;
let notePatchEnabled = false, exactServerBaseline = false;
let accountEpoch = 0, writerId = crypto.randomUUID();
let activeDraft: LocalDraft | null = null, localTimer: ReturnType<typeof setTimeout> | null = null;
let localWrites: Promise<void> = Promise.resolve();
let refreshController: AbortController | null = null;
let snapshotDirty=true,cachedSnapshot='';
const serializeLibrary = ({novels,collections,editorAppearance}: LibraryContent) =>
  JSON.stringify({novels,collections,editorAppearance});
function editorAppearanceFromState({editorFont:font,editorSize:size,editorSpacing:spacing,pageFormat:page,editorSpellCheck:spellCheck}: ReturnType<typeof useKachamak.getState>): EditorAppearance {
  return {font,size,spacing,page,spellCheck};
}
// Only content and account-wide editor appearance participate in cloud dirty checks.
const snapshot = () => {
  if(subscribed&&!snapshotDirty)return cachedSnapshot;
  const state = useKachamak.getState();
  cachedSnapshot=serializeLibrary({novels:state.novels,collections:useCollections.getState().collections,editorAppearance:editorAppearanceFromState(state)});
  snapshotDirty=false;
  return cachedSnapshot;
};
function libraryLocation(): LibraryLocation {
  const {selectedCollection,expanded}=useLibraryPreferences.getState();
  return {selectedCollection,expanded};
}
function locationStorageKey() { return 'kachamak-library-location:' + accountId; }
function rememberLibraryLocation() {
  try { window.sessionStorage.setItem(locationStorageKey(),JSON.stringify(libraryLocation())); }
  catch { /* Navigation stays usable when browser storage is blocked. */ }
}
function rememberedLibraryLocation(): LibraryLocation | undefined {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(locationStorageKey()) ?? 'null');
    if (value && Array.isArray(value.expanded)) return value;
  } catch { /* Older cloud locations remain the fallback. */ }
}
function snapshotNavigation() {
  const {view,activeNovelId,activeTab,selectedNodeId,paneAId,paneBId,activePane,activeHomePageId} = useKachamak.getState();
  const navigation = {activeNovelId,activeTab,selectedNodeId,paneAId,paneBId,activePane,
    ...(view==='homepage' && activeHomePageId!==HOME_ROOT ? {activeHomePageId} : {})};
  return {view,navigation,location:libraryLocation()};
}
function snapshotWithNavigation(value: string) {
  // Add the latest navigation to a real save without re-encoding the manuscript.
  return value.slice(0,-1) + ',' + JSON.stringify(snapshotNavigation()).slice(1);
}
// Check this project's upload request without counting other saved projects.
export function checkGalleryUploadSize(projectId: string, entries:import('./gallery').GalleryEntry[],replaced?:import('./gallery').GalleryEntry) {
  if (!isWebSession() || deviceMode) return;
  const state = useKachamak.getState();
  const project = state.novels.find(novel => novel.id === projectId);
  if (!project) return;
  const {collections} = useCollections.getState();
  const editorAppearance = editorAppearanceFromState(state);
  const bytes = new Blob([JSON.stringify({upsert:[project],collections,editorAppearance,...snapshotNavigation()}),JSON.stringify(entries)]).size -
    (replaced ? new Blob([JSON.stringify(replaced)]).size : 0);
  if (bytes + 128 > libraryRequestLimit) throw new Error(`These images would exceed the ${libraryRequestLimitMiB} MiB limit for one project save request. Choose fewer or smaller images.`);
}
const fail = (error: unknown) => useWebLibrary.setState({ busy: false, pending: snapshot() !== saved, error: error instanceof Error ? error.message : String(error) });

function clearSaveRetry() {
  if (saveRetry !== null) clearTimeout(saveRetry);
  saveRetry = null;
}

function scheduleSaveRetry() {
  if (timer !== null) { clearTimeout(timer); timer = null; }
  const epoch = accountEpoch;
  saveRetry = setTimeout(() => {
    saveRetry = null;
    const state = useWebLibrary.getState();
    if (epoch === accountEpoch && state.ready && state.pending && !state.conflict) void flushWebLibrary().catch(() => {});
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, 30000);
  useWebLibrary.setState({ retrying: true });
}
// Recovery protects project/collection data, not transient navigation or account preferences.
const projectPayload = (value: string) => {
  const data = JSON.parse(value) as LibraryContent;
  if (useWebLibrary.getState().deferredProjects === null) return JSON.stringify({novels:data.novels,collections:data.collections});
  const ids = new Set(data.novels.map(novel => novel.id));
  // A draft exports complete opened projects. Membership for unopened projects
  // stays in the account library and is never copied into a recovery snapshot.
  const collections = data.collections.map(collection => ({...collection, projectIds:collection.projectIds.filter(id => ids.has(id))}));
  return JSON.stringify({novels:data.novels,collections});
};
let recoveryBase = '', recoveryBasePayload = '';
async function fingerprint(serialized: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(serialized));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
// Throttled independently of cloud debounce: continuous typing still checkpoints.
export function checkpointLocalDraft(clone?: { key: string; base: Novel }) {
  if (localTimer) { clearTimeout(localTimer); localTimer = null; }
  if (!accountId || !saved || !unconfirmedWrite && snapshot() === saved) return localWrites;
  if (recoveryBase !== saved) { recoveryBase = saved; recoveryBasePayload = projectPayload(saved); }
  const value = projectPayload(snapshot());
  if (!unconfirmedWrite && value === recoveryBasePayload) return localWrites;
  if (activeDraft?.snapshot === value) return localWrites;
  const draft: LocalDraft = { version: 1, owner: accountId, id: writerId, generation: crypto.randomUUID(), updatedAt: Date.now(), revision, snapshot: value };
  if (clone) draft.clone = { key: clone.key, destinationId: clone.base.id, baseHash: '' };
  activeDraft = draft;
  useLocalRecovery.setState({ writing: true });
  localWrites = localWrites.then(async () => {
    if (clone && draft.clone) {
      [draft.clone.baseHash, draft.clone.layoutHash] = await Promise.all([
        fingerprint(JSON.stringify(clone.base)), fingerprint(cloneLayout(clone.base)),
      ]);
    }
    await draftStorage.put(draft);
  }).then(() => {
    if (useLocalRecovery.getState().owner === draft.owner && activeDraft === draft) useLocalRecovery.setState({ writing: false, error: null });
  }).catch(error => { if (activeDraft === draft) activeDraft = null; if (useLocalRecovery.getState().owner === draft.owner) recoveryStorageError(error); });
  return localWrites;
}
function lockAccount() {
  setHistoryOwner(null);
  void checkpointLocalDraft();
  invalidateCloudStatus(accountId);
  accountEpoch++;
  gzipLibrarySave = false;
  notePatchEnabled = false;
  clearSaveRetry();
  retryDelay = 1000;
  unconfirmedWrite = null;
  if (timer) { clearTimeout(timer); timer = null; }
  lockLocalRecovery();
  useWebLibrary.setState({ ready: false, busy: false, retrying: false, needsReview: false, email: '', error: 'Sign in again to access your library and local recovery drafts.' });
}
type ConfirmedLibrary = { revision: number; snapshot: Snapshot };
async function checkClone(draft: LocalDraft, source: Snapshot, remote: ConfirmedLibrary) {
  const { destinationId, baseHash, layoutHash } = draft.clone!;
  const copy = source.novels.find(n => n.id === destinationId);
  const book = remote.snapshot.novels.find(n => n.id === destinationId);
  if (!book || !copy || remote.revision < draft.revision) return {committed:false, copy:undefined};
  if (remote.revision === draft.revision) return {committed:false, copy};
  // Copies from concurrent windows share IDs but record their actual creation
  // times. Keep the timestamps and prose of the already committed batch.
  if (cloneLayout(book, false) === cloneLayout(copy, false)) return {committed:true, copy:undefined};
  if (layoutHash && await fingerprint(cloneLayout(book)) === layoutHash)
    return {committed:false, copy:withExistingTexts(copy, book)};
  // Earlier drafts have only the exact pre-clone fingerprint.
  return {committed:false, copy:await fingerprint(JSON.stringify(book)) === baseHash ? copy : undefined};
}
async function loadLocalDrafts(confirmed?: ConfirmedLibrary) {
  const owner = useLocalRecovery.getState().owner, epoch = accountEpoch;
  if (!owner || owner !== accountId) return;
  try {
    const drafts = (await draftStorage.list(owner)).filter(draft => draft.id !== writerId);
    const summaries: DraftSummary[] = [];
    for (const draft of drafts) {
      if (epoch !== accountEpoch || useLocalRecovery.getState().owner !== owner) return;
      const summary: DraftSummary = { id: draft.id, generation: draft.generation, updatedAt: draft.updatedAt };
      if (draft.clone) {
        summary.cloneKey = draft.clone.key;
        summary.retryClone = true;
        if (confirmed) {
          let source: Snapshot;
          try { source = readDraft(draft); }
          catch { summaries.push({...summary, retryClone:false}); continue; }
          const {committed, copy} = await checkClone(draft, source, confirmed);
          if (committed) {
            await draftStorage.remove(owner, draft.id, draft.generation);
            continue;
          }
          summary.retryClone = !!copy;
        }
      }
      summaries.push(summary);
    }
    if (epoch === accountEpoch && useLocalRecovery.getState().owner === owner) useLocalRecovery.setState({ drafts: summaries.sort((a,b) => b.updatedAt-a.updatedAt) });
  } catch (error) { if (epoch === accountEpoch && useLocalRecovery.getState().owner === owner) recoveryStorageError(error); }
}
export async function refreshLocalDrafts() {
  await verifyRecoveryOwner();
  const checkClones = useWebLibrary.getState().ready && useLocalRecovery.getState().drafts.some(d => d.retryClone !== undefined);
  await loadLocalDrafts(checkClones ? await api('/api/library') : undefined);
}
async function removeAcknowledgedDraft(draft: LocalDraft | null, value: string) {
  if (!draft || draft.snapshot !== projectPayload(value)) return;
  try {
    await localWrites;
    await draftStorage.remove(draft.owner, draft.id, draft.generation);
    // Another window may have already removed this confirmed generation.
    if (activeDraft?.generation === draft.generation) activeDraft = null;
  }
  catch (error) { if (useLocalRecovery.getState().owner === draft.owner) recoveryStorageError(error); }
}
class LibraryConflictError extends Error {}
function requireSaveReview(message: string): never {
  useWebLibrary.setState({conflict: true, needsReview: true, retrying: false});
  throw new LibraryConflictError(message);
}
class TemporaryCloudError extends Error {}
class UnsupportedLibraryEncodingError extends Error {}
class UnsupportedNotePatchError extends Error {}
const GZIP_LIBRARY_TYPE = 'application/vnd.katchamak.snapshot+gzip';
const NOTE_PATCH_TYPE = 'application/vnd.katchamak.notes+json';
const PROJECT_CHANGES_TYPE = 'application/vnd.katchamak.projects+json';
async function serverApi(path: string, init?: RequestInit, prefetch?: LibraryPrefetch['result']) {
  const epoch = accountEpoch;
  const headers=new Headers(init?.headers);
  if(path.startsWith('/api/library')&&accountId)headers.set('X-Katchamak-Account',accountId);
  const largeTransfer = path.includes('/demo/') || path.startsWith('/api/library/projects/') || init?.body instanceof FormData;
  const result = await (prefetch ?? requestJson(path, { ...init, headers }, largeTransfer ? 60000 : 30000)).catch(error => {
    const invalidLibraryResponse = error instanceof InvalidResponseError && path.split('?')[0] === '/api/library';
    if (!init?.signal?.aborted && (error instanceof RequestTimeoutError || error instanceof TypeError || invalidLibraryResponse)) {
      throw new TemporaryCloudError(error.message);
    }
    throw error;
  });
  if (epoch !== accountEpoch) throw new Error('The account session changed. Please sign in again.');
  if (!result) throw new TemporaryCloudError('The early library request could not complete.');
  const { response, data } = result;
  if(data.accountChanged || response.status === 401 || response.status === 403) {
    lockAccount();
    throw new Error(data.accountChanged ? 'Your signed-in account changed. Sign in again to access your library and local recovery drafts.' : 'Sign in again to access your library and local recovery drafts.');
  }
  if (!response.ok) {
    const message=data.error || 'Cloud storage could not be reached. Retry saving.';
    if (headers.get('Content-Type') === NOTE_PATCH_TYPE) {
      if (response.status === 415) {
        notePatchEnabled = false;
        throw new UnsupportedNotePatchError(message);
      }
      if (response.status === 422 && data.notePatchUnsupported === true) throw new UnsupportedNotePatchError(message);
    }
    if(response.status===415&&headers.get('Content-Type')===GZIP_LIBRARY_TYPE)throw new UnsupportedLibraryEncodingError(message);
    if(response.status===409&&data.conflict===true)throw new LibraryConflictError(message);
    if(response.status===408||response.status===429||response.status>=500)throw new TemporaryCloudError(message);
    throw new Error(message);
  }
  return data;
}
async function api(path:string,init?:RequestInit) {
  if (!deviceMode || path.split('?')[0]!=='/api/library') return serverApi(path,init);
  const owner=accountId,epoch=accountEpoch;
  if (!owner || useLocalRecovery.getState().owner!==owner)throw new Error('Sign in again to access this device library.');
  if(!init?.method || init.method==='GET'){
    const known=new URLSearchParams(path.split('?')[1]).get('revision');
    const rev=known===null?undefined:await deviceRevision(owner);
    if(rev!==undefined&&known===String(rev)&&epoch===accountEpoch)return {revision:rev,unchanged:true};
    const data=await deviceLibrary(owner);
    if(epoch!==accountEpoch || !data)throw new Error('The device library could not be opened.');
    return data;
  }
  const input=JSON.parse(String(init.body));
  try {
    const next=await saveDevice(owner,input.revision,input.snapshot);
    return {revision:next.revision};
  } catch(error) {
    if(error instanceof LocalConflict)throw new LibraryConflictError(error.message);
    throw new Error('Could not save on this device. Keep the window open and export a backup. '+(error instanceof Error?error.message:''));
  }
}
async function writeLibrarySnapshot(value: string, baseRevision: number) {
  if (gzipLibrarySave && value.length >= 256 * 1024 && typeof CompressionStream !== 'undefined') {
    const owner = accountId, epoch = accountEpoch;
    const checkSession = () => {
      if (owner !== accountId || epoch !== accountEpoch || !useWebLibrary.getState().ready) {
        throw new Error('The account session changed. Please sign in again.');
      }
    };
    let body: Blob | undefined;
    try {
      const raw = new Blob([value]);
      const compressed = await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).blob();
      if (compressed.size < raw.size) body = compressed;
    } catch {
      // Compression is optional. Keep the exact same snapshot for a JSON upload.
    }
    checkSession();
    if (body) {
      try {
        return await api('/api/library', {
          method: 'POST',
          headers: { 'Content-Type': GZIP_LIBRARY_TYPE, 'X-Katchamak-Revision': String(baseRevision) },
          body,
        });
      } catch (error) {
        if (!(error instanceof UnsupportedLibraryEncodingError)) throw error;
        checkSession();
        gzipLibrarySave = false;
      }
    }
  }
  return api('/api/library', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: `{"revision":${baseRevision},"snapshot":${value}}`,
  });
}
function writeLibraryNotePatch(notePatch: LibraryNotePatch, writeId: string, baseRevision: number) {
  return api('/api/library', {
    method: 'POST',
    headers: { 'Content-Type': NOTE_PATCH_TYPE },
    body: JSON.stringify({ revision: baseRevision, writeId, notePatch, ...snapshotNavigation() }),
  });
}
function writeLibraryProjectChanges(value: string, writeId: string, baseRevision: number) {
  const next = JSON.parse(value) as LibraryContent;
  const before = new Map((JSON.parse(saved) as LibraryContent).novels.map(novel => [novel.id,novel]));
  const current = new Set(next.novels.map(novel => novel.id));
  const upsert = next.novels.filter(novel => !sameLibraryValue(before.get(novel.id),novel));
  const remove = [...before.keys()].filter(id => !current.has(id));
  return serverApi('/api/library', {
    method: 'POST',
    headers: { 'Content-Type': PROJECT_CHANGES_TYPE },
    body: JSON.stringify({revision:baseRevision,writeId,upsert,remove,collections:next.collections,editorAppearance:next.editorAppearance,...snapshotNavigation()}),
  });
}
type LibraryResponse = { revision: number; snapshot: Snapshot; projectIndex?: LibraryProjectCard[]; demoReplacement?: {from:string;to:string}; demoUnavailable?: string };

function loadedLibraryPath(path: string) {
  if (useWebLibrary.getState().deferredProjects === null) return path;
  const base = saved ? (JSON.parse(saved) as LibraryContent).novels : [];
  return libraryOverviewPath(path, [...new Set([...base,...useKachamak.getState().novels].map(novel => novel.id))]);
}

function initialLibraryPath(path: string) {
  return libraryStartupPath(path, typeof window === 'undefined' ? '' : window.location.hash);
}

const projectCopiesPath = '/api/library/project-copies';

async function receiveProjectCopies(initial: LibraryResponse, pending: unknown): Promise<LibraryResponse> {
  if (!Array.isArray(pending) || !pending.length) return initial;
  if (initial.projectIndex !== undefined) {
    for (let attempt = 0; ; attempt++) {
      try {
        const path = libraryOverviewPath(projectCopiesPath+'?receive=1', initial.snapshot.novels.map(novel => novel.id));
        return {...initial,...await serverApi(path,{method:'POST'})};
      } catch (error) {
        if (!(error instanceof LibraryConflictError) || attempt >= 2) throw error;
      }
    }
  }
  const copies: Novel[] = [];
  for (const id of pending) {
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) continue;
    const {novel} = await serverApi(projectCopiesPath + '?id=' + id);
    if (novel?.id === id && isUsableBackup(novel)) {
      normalizeNovelSections(novel);
      copies.push(migrateBookArtwork(novel));
    }
  }
  if (!copies.length) return initial;
  let current = initial;
  for (let attempt = 0; ; attempt++) {
    const additions = copies.filter(novel => !current.snapshot.novels.some(existing => existing.id === novel.id));
    if (!additions.length) break;
    const next = {...current.snapshot, novels:[...current.snapshot.novels,...additions]};
    try {
      const saved = await api('/api/library', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({revision:current.revision,snapshot:next}),
      });
      if (saved.revision !== current.revision + 1) throw new Error('Could not confirm the received project copy.');
      current = {...current,revision:saved.revision,snapshot:next};
      break;
    } catch (error) {
      if (!(error instanceof LibraryConflictError) || attempt >= 2) throw error;
      current = {...current,...await api('/api/library')};
    }
  }
  await Promise.allSettled(copies.map(novel => serverApi(projectCopiesPath + '?id=' + novel.id,{method:'POST'})));
  return current;
}

export async function sendProjectCopy(projectId: string, email: string) {
  const owner = signedOwner();
  await flushWebLibrary();
  const files = await projectAttachments(projectId);
  sameOwner(owner);
  if (files.length) throw new Error('Project copies include Gallery images. Download the separate Project files and use a JSON backup for this project.');
  const novel = await loadWebProject(projectId);
  return serverApi(projectCopiesPath, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email,novel}),
  }) as Promise<{status:'pending'|'delivered';email:string}>;
}

async function openLibraryWithDemo(prefetch?: LibraryPrefetch['result'], useOverview = false): Promise<LibraryResponse> {
  const path = useOverview ? initialLibraryPath : (value: string) => value;
  try {
    return await serverApi(path('/api/library/demo/install'),{method:'POST'},prefetch);
  } catch (error) {
    if (!(error instanceof LibraryConflictError || error instanceof TemporaryCloudError)) throw error;
    return api(path('/api/library'));
  }
}

function prepareStoredLibrary(data: LibraryResponse) {
  if (!Number.isSafeInteger(data.revision) || data.revision < 0 || !Array.isArray(data.snapshot?.novels) || !data.snapshot.novels.every(isUsableBackup) || !Array.isArray(data.snapshot.collections)) throw new Error('The saved library could not be read.');
  if (data.snapshot.editorAppearance!==undefined && !validEditorAppearance(data.snapshot.editorAppearance)) throw new Error('The saved page format could not be read.');
  if (data.projectIndex !== undefined) {
    const cards = data.projectIndex;
    if (!Array.isArray(cards) || cards.some(card => !card || typeof card.id !== 'string' || typeof card.title !== 'string' ||
        typeof card.author !== 'string' || !Number.isSafeInteger(card.words) || card.words < 0 ||
        card.coverImage && (typeof card.coverImage !== 'string' || !card.coverImage.startsWith('/api/library/covers/'))))
      throw new Error('The library overview could not be read.');
    const ids = new Set(cards.map(card => card.id));
    if (ids.size !== cards.length || data.snapshot.novels.some(novel => !ids.has(novel.id)) ||
        data.snapshot.collections.some(collection => !Array.isArray(collection?.projectIds) || collection.projectIds.some(id => !ids.has(id))))
      throw new Error('The library overview did not match the saved projects.');
  }
  const serverBaseline = serializeLibrary(data.snapshot);
  data.snapshot.novels.forEach(normalizeNovelSections);
  const { font, size, spacing, page, spellCheck } = data.snapshot.editorAppearance ?? DEFAULT_EDITOR_APPEARANCE;
  const value: LibraryContent = {
    novels: data.snapshot.novels, collections: data.snapshot.collections,
    editorAppearance: { font, size, spacing, page: {...page}, spellCheck: spellCheck ?? true },
  };
  return { value, serverBaseline };
}

function apply(data: LibraryResponse, resolved?: {stored: ReturnType<typeof prepareStoredLibrary>; value: LibraryContent}) {
  const stored = resolved?.stored ?? prepareStoredLibrary(data);
  const active = useKachamak.getState().activeNovelId;
  const route = !useWebLibrary.getState().ready ? readWorkspaceRoute() : null;
  const legacyKanban = (route?.navigation ?? data.snapshot.navigation)?.activeTab === 'kanban';
  const preferredView = legacyKanban ? 'write' : route?.view ?? data.snapshot.view;
  const restoredView = !useWebLibrary.getState().ready && ['write','split','corkboard','list','continuous','timeline','family','homepage'].includes(preferredView ?? '') ? { view: preferredView! } : {};
  const appearance=resolved?.value.editorAppearance??stored.value.editorAppearance??DEFAULT_EDITOR_APPEARANCE;
  const restoredAppearance={editorFont:appearance.font,editorSize:appearance.size,editorSpacing:appearance.spacing,pageFormat:{...appearance.page},editorSpellCheck:appearance.spellCheck??true};
  const navigation: Partial<Navigation> = {};
  if (!useWebLibrary.getState().ready && (route || data.snapshot.navigation)) {
    const saved = route?.navigation ?? data.snapshot.navigation!;
    const replacement = data.demoReplacement;
    const projectId = replacement && saved.activeNovelId === replacement.from ? replacement.to : saved.activeNovelId;
    const novel = data.snapshot.novels.find(n => n.id === projectId);
    const note = (id: string | null) => novel && typeof id === 'string' && Object.values(novel.sections).some(nodes => findNode(nodes, id)) ? id : null;
    navigation.activeNovelId = novel?.id ?? null;
    navigation.activeTab = ['binder','codex','planning','research','templates','prompts','timeline','family','finance','kanban','publish','maps','gallery','trash'].includes(saved.activeTab) ? saved.activeTab as TabKey : novel && typeof saved.activeTab === 'string' && saved.activeTab.startsWith('note:') && findNodeInNovel(novel,saved.activeTab.slice(5)) ? saved.activeTab as TabKey : 'binder';
    const homeId = 'activeHomePageId' in saved ? saved.activeHomePageId : undefined;
    navigation.activeHomePageId = HOME_ROOT;
    navigation.selectedNodeId = note(saved.selectedNodeId);
    if(preferredView==='timeline'&&(!navigation.selectedNodeId||novel&&findNodeInNovel(novel,navigation.selectedNodeId)?.section==='timeline')&&navigation.activeTab!=='trash')navigation.activeTab='timeline';
    navigation.paneAId = note(saved.paneAId); navigation.paneBId = note(saved.paneBId);
    navigation.activePane = saved.activePane === 'b' ? 'b' : 'a';
    if (legacyKanban) {
      restoredView.view = 'write';
      navigation.activeTab = 'planning';
      navigation.selectedNodeId = legacyKanbanSelection(novel, navigation.selectedNodeId);
      if (navigation.activePane === 'a') navigation.paneAId = navigation.selectedNodeId;
      else navigation.paneBId = navigation.selectedNodeId;
    } else if (preferredView === 'homepage' && novel) {
      const pageId = homeId ?? HOME_ROOT;
      const page = planningCanvasNode(novel, pageId) ?? findPlanningStoryBoard(novel, pageId) ??
        (homeId ? undefined : projectHomeNote(novel));
      if (page) {
        const {view, ...location} = canvasLocation({activePane:navigation.activePane},page);
        restoredView.view = view;
        Object.assign(navigation,location);
      } else {
        restoredView.view = 'write';
        navigation.activeTab = 'planning';
      }
    }
    if (novel && (legacyKanban || preferredView === 'homepage')) {
      data.snapshot.novels = data.snapshot.novels.map(n => n === novel ? revealWorkspaceTab(n, 'planning') : n);
    }
  }
  const location = !useWebLibrary.getState().ready && (rememberedLibraryLocation() ?? data.snapshot.location);
  if (location) {
    const exists = (id: string) => data.snapshot.collections.some(c => c.id === id);
    useLibraryPreferences.setState({selectedCollection: location.selectedCollection && exists(location.selectedCollection) ? location.selectedCollection : null, expanded: Array.isArray(location.expanded) ? location.expanded.filter(exists) : []});
  }
  const next = resolved?.value ?? data.snapshot;
  const loaded = new Set([...data.snapshot.novels,...next.novels].map(novel => novel.id));
  const deferredProjects = data.projectIndex?.filter(card => !loaded.has(card.id)) ?? null;
  applying = true;
  try { useKachamak.setState({ ...restoredView,...restoredAppearance, novels: next.novels, activeNovelId: next.novels.some(n => n.id === active) ? active : null, ...navigation }); useCollections.setState({ collections: next.collections }); }
  finally { applying = false; }
  snapshotDirty=true;
  revision = data.revision;
  saved = resolved ? serializeLibrary(stored.value) : snapshot();
  exactServerBaseline = stored.serverBaseline === saved;
  useWebLibrary.setState({ ready: true, busy: false, pending: snapshot()!==saved, error: null, conflict: false, needsReview: false, deferredProjects });
  // Retain the acknowledged snapshot as the CAS baseline. This change then uses
  // the same autosave, offline draft and retry path as edits in the workspace.
  const acknowledgedNovels = migrateLibraryArtwork(data.snapshot.novels);
  if (acknowledgedNovels !== data.snapshot.novels) {
    // The upgrade can be replayed from the server after an offline reload. Only
    // subsequent changes by the writer need a separate local recovery copy.
    recoveryBase = saved;
    recoveryBasePayload = JSON.stringify({ novels: acknowledgedNovels, collections: data.snapshot.collections });
  }
  const novels = next.novels===data.snapshot.novels ? acknowledgedNovels : migrateLibraryArtwork(next.novels);
  if (novels !== next.novels) useKachamak.setState({ novels });
}
export async function initializeWebLibrary() {
  if (initializing) return initializing;
  if (useWebLibrary.getState().ready) return;
  const prefetch = takeLibraryPrefetch();
  let localDrafts: Promise<void> | undefined;
  initializing = (async () => {
    lockLocalRecovery();
    useWebLibrary.setState({ busy: true, error: null });
    const account = await api('/api/account');
    if(typeof account.id!=='string'||!account.id||typeof account.email!=='string')throw new Error('The signed-in account could not be read. Please retry.');
    if(accountId&&accountId!==account.id&&snapshot()!==saved){lockAccount();throw new Error('Sign back in to the original account to save the changes left open in this window.');}
    let resumePending = false;
    if (subscribed && accountId === account.id && useWebLibrary.getState().pending && snapshot() !== saved) {
      const current = JSON.parse(snapshot()) as Snapshot, base = JSON.parse(saved) as Snapshot;
      // Navigation alone is restored through the workspace URL as before.
      resumePending = JSON.stringify([current.novels,current.collections,current.editorAppearance]) !== JSON.stringify([base.novels,base.collections,base.editorAppearance]);
    }
    if (accountId !== account.id) {
      writerId = crypto.randomUUID(); activeDraft = null;
      cloudRetryAt=0;cloudRetryDelay=1500;cloudIntervalMs=30000;cloudStorageWarning=0;
    }
    accountId=account.id;
    deviceMode=account.libraryPersistence==='local';
    // A request started by the signed page can be used only after this
    // window verifies the same owner and rules out unsaved in-memory edits.
    const matchingPrefetch = !deviceMode && !resumePending && prefetch?.owner === account.id ? prefetch : undefined;
    if (!matchingPrefetch) prefetch?.cancel();
    if(deviceMode && account.license?.active!==true){lockAccount();throw new Error('An active Draftopus license is required for this device library.');}
    hasSyncJobs=false;
    lastSessionCheck=Date.now();
    gzipLibrarySave = !deviceMode && account.librarySaveEncoding === 'gzip';
    notePatchEnabled = !deviceMode && account.libraryNotePatch === 1;
    useLocalRecovery.setState({ owner: account.id, drafts: [], error: null });
    localDrafts = loadLocalDrafts();
    useWebLibrary.setState({ email: account.email, onDevice:deviceMode, admin:account.role === 'admin' });
    useAccountPreferences.setState({displayName: account.displayName, photo: account.avatar || null});
    useAppearancePreferences.setState({theme: account.preferences?.lightTheme?'light':'dark',interfaceSize:account.preferences?.smallInterface?'small':account.preferences?.largeInterface?'large':'normal'});
    useKachamak.setState({ defaultAuthor: account.displayName || '' });
    // Reauthenticating the same window must not replace its pending prose with the last cloud copy.
    if (resumePending) {
      setHistoryOwner(account.id);
      historyStoreChanged(useKachamak.getState());
      // Reauthentication retains this window's text, but never silently uploads it.
      useWebLibrary.setState({ready:true,busy:false,conflict:true,needsReview:false,error:'Unsaved changes were kept after sign-in. Choose Retry save to save them, or export backups.'});
      return;
    }
    // The inbox uses the authenticated account, but does not depend on the
    // library snapshot. Claim copies only after the snapshot has been read.
    const copyInbox = serverApi(projectCopiesPath).then(
      data => ({pending:data.pending}),
      error => ({error}),
    );
    const receivingOwner = accountId, receivingEpoch = accountEpoch;
    let confirmed:LibraryResponse;
    if(deviceMode) {
      const existing=await deviceLibrary(accountId);
      if(existing)confirmed=existing;
      else{
        const previous=await serverApi('/api/library');
        if(!validCloudLibrary(previous.snapshot))throw new Error('Your previous library could not be verified. Retry to open it on this device.');
        confirmed=await initializeDevice(accountId,previous.snapshot);
      }
    } else confirmed=await openLibraryWithDemo(matchingPrefetch?.result, account.libraryOverview === 1);
    try {
      const inbox = await copyInbox;
      if (receivingOwner !== accountId || receivingEpoch !== accountEpoch) throw new Error('The account session changed. Please sign in again.');
      if ('error' in inbox) throw inbox.error;
      confirmed = await receiveProjectCopies(confirmed,inbox.pending);
    }
    catch (error) {
      if (receivingOwner !== accountId || receivingEpoch !== accountEpoch) throw error;
      if (!(error instanceof TemporaryCloudError)) toast.info('Any pending project copies can be retried when you reopen the library.');
    }
    if (receivingOwner !== accountId || receivingEpoch !== accountEpoch) throw new Error('The account session changed. Please sign in again.');
    if (!subscribed) {
      subscribed = true;
      const changed = () => {
        snapshotDirty=true;
        if (applying || !useWebLibrary.getState().ready) return;
        useWebLibrary.setState({ pending: true });
        if (!localTimer) localTimer = setTimeout(() => { void checkpointLocalDraft(); }, 150);
        if (useWebLibrary.getState().retrying) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => { timer = null; if (!useWebLibrary.getState().conflict) void flushWebLibrary().catch(() => {}); }, 600);
      };
      const navigationFields=['view','activeNovelId','activeHomePageId','activeTab','selectedNodeId','paneAId','paneBId','activePane'] as const;
      const savedFields=['novels','editorFont','editorSize','editorSpacing','pageFormat','editorSpellCheck'] as const;
      useKachamak.subscribe((state,before)=>{
        if(!applying && useWebLibrary.getState().ready && navigationFields.some(field=>state[field]!==before[field]))writeWorkspaceRoute();
        if(savedFields.some(field=>state[field]!==before[field]))changed();
      });
      useCollections.subscribe((state,before)=>{if(state.collections!==before.collections)changed();});
      useLibraryPreferences.subscribe((state,before)=>{
        if(!applying && useWebLibrary.getState().ready && (state.selectedCollection!==before.selectedCollection||state.expanded!==before.expanded))rememberLibraryLocation();
      });
    }
    setHistoryOwner(account.id);
    apply(confirmed);
    const owner=accountId;
    if(typeof indexedDB!=='undefined')void syncJobs(owner).then(jobs=>{
      if(owner===accountId){hasSyncJobs=jobs.some(j=>j.enabled);if(hasSyncJobs)void runProjectSync();}
    }).catch(()=>{});
    writeWorkspaceRoute();
    if (confirmed.demoUnavailable) toast.info(confirmed.demoUnavailable);
    await localDrafts;
    if (useLocalRecovery.getState().drafts.some(d => d.retryClone)) {
      // A deferred destination cannot verify a clone receipt until it is read.
      await loadLocalDrafts(confirmed.projectIndex ? undefined : confirmed);
    }
  })().catch(async error => {
    // If the account was verified, make its recovery actions available on
    // the library error screen even when the network fails before IndexedDB.
    await localDrafts;
    fail(error);
    throw error;
  }).finally(() => { prefetch?.cancel(); initializing = null; });
  return initializing;
}
export async function flushWebLibrary() {
  if (reviewingConflict) throw new Error('Wait for the save conflict review to finish.');
  if (timer) { clearTimeout(timer); timer = null; }
  if (running) return running;
  clearSaveRetry();
  running = (async () => {
    if (!useWebLibrary.getState().ready) throw new Error('Open your account library before saving.');
    // Saving takes priority over a background read. CAS still checks the latest server revision.
    if (refreshing) { refreshController?.abort(); await refreshing.catch(() => {}); }
    if (!useWebLibrary.getState().ready) throw new Error('Open your account library before saving.');
    let retries=0;
    const state=useWebLibrary.getState();
    if (state.needsReview) throw new LibraryConflictError(state.error ?? 'Review this save conflict before continuing.');
    if(useWebLibrary.getState().conflict)await reconcileRevision();
    if (unconfirmedWrite) {
      const attempt = unconfirmedWrite;
      const expectedWriteId = 'writeId' in attempt ? attempt.writeId : null;
      const remote = await api(loadedLibraryPath('/api/library?revision=' + revision + (expectedWriteId ? '&writeId=' + expectedWriteId : '')));
      const confirmedPatch = expectedWriteId !== null && remote.revision === revision + 1 && remote.writeId === expectedWriteId;
      if (!Number.isSafeInteger(remote.revision) || remote.revision < revision ||
          (remote.confirmedWrite === true ? !confirmedPatch
            : remote.unchanged === true ? remote.revision !== revision
            : !Array.isArray(remote.snapshot?.novels) || !Array.isArray(remote.snapshot?.collections))) {
        throw new TemporaryCloudError('The server did not confirm the saved library revision.');
      }
      // A failed response may follow a committed write. A patch receipt identifies
      // that exact commit. Existing full writes are still checked against their payload.
      if (confirmedPatch || ('payload' in attempt && remote.revision === revision + 1 && JSON.stringify(remote.snapshot) === attempt.payload)) {
        revision = remote.revision;
        saved = attempt.value;
        exactServerBaseline = true;
        await removeAcknowledgedDraft(attempt.draft, attempt.value);
      }
      unconfirmedWrite = null;
    }
    while (true) {
      const value = snapshot();
      await flushBookHistories();
      if(value===saved){
        await removeAcknowledgedDraft(activeDraft, value);
        if(snapshot()===value)break;
        continue;
      }
      await checkpointLocalDraft();
      const checkpoint = activeDraft;
      if (!useWebLibrary.getState().ready) throw new Error('Sign in again before saving.');
      const notePatch = notePatchEnabled && exactServerBaseline
        ? createLibraryNotePatch(JSON.parse(saved) as Snapshot, JSON.parse(value) as Snapshot)
        : null;
      const baseRevision = revision;
      let receipt: WriteReceipt | undefined;
      let data;
      useWebLibrary.setState({ busy: true, pending: true });
      try {
        if (notePatch) {
          const writeId = crypto.randomUUID();
          receipt = { writeId };
          try { data = await writeLibraryNotePatch(notePatch, writeId, baseRevision); }
          catch (error) {
            if (!(error instanceof UnsupportedNotePatchError)) throw error;
            receipt = undefined;
          }
        }
        if (!receipt && useWebLibrary.getState().deferredProjects !== null) {
          const writeId = crypto.randomUUID();
          receipt = { writeId };
          data = await writeLibraryProjectChanges(value, writeId, baseRevision);
        }
        if (!receipt) {
          const payload = snapshotWithNavigation(value);
          receipt = { payload };
          data = await writeLibrarySnapshot(payload, baseRevision);
        }
        if (!Number.isSafeInteger(data.revision) || data.revision !== baseRevision + 1 ||
            ('writeId' in receipt && data.writeId !== receipt.writeId)) {
          throw new TemporaryCloudError('The server did not confirm this save. Your edits are kept in this window.');
        }
      }
      catch(error){
        if (receipt && error instanceof TemporaryCloudError && useWebLibrary.getState().ready) unconfirmedWrite = { ...receipt, value, draft: checkpoint };
        if(!(error instanceof LibraryConflictError))throw error;
        if(retries++>=2)requireSaveReview('The saved library kept changing during the save. Your edits are still open.');
        await reconcileRevision();continue;
      }
      revision = data.revision; saved = value;
      if(!deviceMode&&hasSyncJobs)await mirrorLegacySyncProjects(accountId,JSON.parse(value).novels);
      exactServerBaseline = true;
      await removeAcknowledgedDraft(checkpoint, value);
    }
    retryDelay = 1000;
    useWebLibrary.setState({ busy: false, pending: false, retrying: false, error: null, conflict: false, needsReview: false });
    if(hasSyncJobs)void runProjectSync();
  })().catch(error => {
    fail(error);
    const state = useWebLibrary.getState();
    if (error instanceof TemporaryCloudError && state.ready && (state.pending || unconfirmedWrite) && !state.conflict) {
      useWebLibrary.setState({ pending: true });
      scheduleSaveRetry();
      void checkpointLocalDraft();
    }
    else {
      retryDelay = 1000;
      useWebLibrary.setState({ retrying: false });
    }
    throw error;
  }).finally(() => { running = null; });
  return running;
}
export const saveWebLibrary = flushWebLibrary;
export function saveWorkspaceClone(source: Novel, sourceTab: WorkspaceTabKey, destination: Novel, destinationTab: WorkspaceTabKey) {
  const key = JSON.stringify([source.id, sourceTab, destination.id, destinationTab]);
  if (activeDraft?.owner === accountId && activeDraft.clone?.key === key && activeDraft.snapshot === projectPayload(snapshot()))
    return {count: null, saving: flushWebLibrary()};
  const prior = useLocalRecovery.getState().drafts.find(draft => draft.cloneKey === key);
  if (prior) {
    if (!prior.retryClone) throw new Error('The destination changed. Review the previous clone in Settings → Data & Privacy → Cloud storage.');
    return {count: null, saving: recoverLocalDraft(prior)};
  }
  // A scoped retry is safe only when this clone accounts for all unsaved project data.
  const clean = projectPayload(snapshot()) === projectPayload(saved);
  const result = cloneWorkspaceTab(source, sourceTab, destination, destinationTab, clean);
  runWorkspaceAction(useKachamak.getState,'cloneTab',[],()=>
    useKachamak.setState(s => ({novels: s.novels.map(n => n.id === destination.id ? result.novel : n)})));
  void checkpointLocalDraft(clean ? {key, base: destination} : undefined);
  return {count: result.count, saving: flushWebLibrary()};
}
function validReconciledLibrary(value: LibraryContent, local: LibraryContent, stored: LibraryContent, index?: LibraryProjectCard[]) {
  const loaded = new Set(stored.novels.map(novel => novel.id));
  const deferred = new Set(index?.filter(card => !loaded.has(card.id)).map(card => card.id));
  const collections = value.collections.map(collection => ({...collection,projectIds:collection.projectIds.filter(id => !deferred.has(id))}));
  if (!validCloudLibrary({...value,collections})) return false;
  return value.novels.every(book => {
    if (local.novels.includes(book) || stored.novels.includes(book)) return true;
    const alsoInTree = (node:NoteNode):boolean =>
      Boolean(findNodeInNovel(book,node.id)) || node.children.some(alsoInTree);
    return !(book.trash ?? []).some(entry => alsoInTree(entry.node));
  });
}

async function reconcileRevision(keepDraft = false) {
  const owner = accountId, epoch = accountEpoch, expected = revision;
  const remote: LibraryResponse = await api(loadedLibraryPath('/api/library'));
  if (remote.revision < expected) throw new TemporaryCloudError('The server returned an older library revision. Your edits are still open.');
  const stored = prepareStoredLibrary(remote);
  const value = snapshot(), checkpoint = activeDraft;
  const assertCurrent = () => {
    if (epoch !== accountEpoch || expected !== revision || value !== snapshot() || !useWebLibrary.getState().ready)
      throw new Error('Your edits changed during the save review. The latest edits are still open.');
  };
  const local = JSON.parse(value) as LibraryContent;
  const base = JSON.parse(saved) as LibraryContent;
  let mine = local, before = base;

  // Rebase the artwork upgrade against the latest version instead of treating it as a manual edit.
  const upgradedArtwork = migrateLibraryArtwork(base.novels);
  if (upgradedArtwork !== base.novels && sameLibraryValue(upgradedArtwork, local.novels))
    mine = {...local,novels:base.novels};

  const clone = checkpoint?.snapshot === projectPayload(value) ? checkpoint.clone : undefined;
  let cloneBase: Novel | undefined, unverifiedClone = false;
  if (checkpoint && clone && !sameLibraryValue(stored.value.novels, base.novels) &&
      !sameLibraryValue(stored.value.novels, local.novels)) {
    const result = await checkClone(checkpoint, local, remote);
    assertCurrent();
    const copy = result.copy && migratePlanningCanvases(migratePlanningStoryBoards(migratePlanningKanban(result.copy)));
    cloneBase = copy && stored.value.novels.find(n => n.id === copy.id);
    unverifiedClone = !result.committed && !cloneBase;
    before = {...base,novels:stored.value.novels,collections:stored.value.collections};
    mine = {...local,novels:stored.value.novels.map(n => n.id===copy?.id ? copy : n),
      collections:stored.value.collections};
  }

  const result = mergeLibraryVersions(before, mine, stored.value);
  const alreadySaved = sameLibraryValue(result.value, stored.value);
  const valid = alreadySaved || validReconciledLibrary(result.value, local, stored.value, remote.projectIndex);
  const needsReview = result.needsReview || !valid || unverifiedClone;
  if (needsReview && !keepDraft)
    requireSaveReview('Some edits could not be combined with the saved library. Your edits are still open.');

  if (needsReview) {
    // A separate generation survives applying the saved library and later acknowledgements.
    const draft: LocalDraft = {version:1,owner,id:crypto.randomUUID(),generation:crypto.randomUUID(),
      updatedAt:Date.now(),revision:expected,snapshot:value};
    try { await draftStorage.put(draft); }
    catch (error) {
      recoveryStorageError(error);
      throw new Error('Could not keep a recoverable draft. Your edits are still open. Export a backup before continuing.');
    }
    void loadLocalDrafts();
  }
  assertCurrent();
  const next = alreadySaved || !valid ? stored.value : result.value;
  apply(remote, {stored,value:next});
  unconfirmedWrite = null;
  if (needsReview || alreadySaved) await removeAcknowledgedDraft(checkpoint, value);
  if (clone && cloneBase && !needsReview) void checkpointLocalDraft({key:clone.key,base:cloneBase});
}

export async function keepLibraryConflictDraft() {
  if (reviewingConflict || running || !useWebLibrary.getState().needsReview)
    throw new Error('The save conflict is no longer available for review.');
  reviewingConflict = true;
  try {
    await verifyRecoveryOwner();
    await reconcileRevision(true);
  } finally { reviewingConflict = false; }
  await flushWebLibrary();
}
export async function refreshWebLibrary() {
  if (refreshing) return refreshing;
  if (running || reviewingConflict) return;
  if (!useWebLibrary.getState().ready) { if (useLocalRecovery.getState().owner) await verifyRecoveryOwner(); return; }
  if(deviceMode && Date.now()-lastSessionCheck>30000){lastSessionCheck=Date.now();await verifyRecoveryOwner();}
  if(hasSyncJobs)void runProjectSync();
  if (useWebLibrary.getState().pending || useWebLibrary.getState().error) { await verifyRecoveryOwner(true); return; }
  const before = snapshot();
  const controller = new AbortController(); refreshController = controller;
  refreshing = (async () => {
    const data = await api(loadedLibraryPath('/api/library?revision='+revision), { signal: controller.signal });
    if(!Number.isSafeInteger(data.revision)||data.revision<0)throw new Error('The saved library could not be read.');
    if(data.unchanged===true){if(data.revision!==revision)throw new Error('The saved library revision could not be verified.');return;}
    if (snapshot() === before && !useWebLibrary.getState().pending && data.revision !== revision) apply(data);
  })().catch(error => { if (!controller.signal.aborted && !(error instanceof TemporaryCloudError)) lockAccount(); throw error; }).finally(() => { refreshing = null; refreshController = null; });
  return refreshing;
}
async function verifyRecoveryOwner(openWindow=false) {
  const owner = useLocalRecovery.getState().owner;
  if (!owner || owner !== accountId) throw new Error('Sign in again to access local recovery.');
  if((openWindow||deviceMode) && useWebLibrary.getState().ready && typeof navigator!=='undefined' && navigator.onLine===false)return owner;
  let account;
  try { account = await api('/api/account'); }
  catch (error) {
    if (error instanceof TemporaryCloudError && (openWindow||deviceMode) && useWebLibrary.getState().ready) return owner;
    lockAccount(); throw error;
  } // Only a window that previously verified this account can keep working offline.
  if (account.id !== owner) { lockAccount(); throw new Error('Your signed-in account changed. Sign in again to access local recovery.'); }
  if(deviceMode && account.license?.active!==true){lockAccount();throw new Error('An active application license is required. Sign in to your Draftopus account.');}
  return owner;
}
async function selectedDraft(summary: DraftSummary) {
  const owner = await verifyRecoveryOwner(), epoch = accountEpoch;
  const draft = await draftStorage.get(owner, summary.id);
  if (epoch !== accountEpoch || useLocalRecovery.getState().owner !== owner) throw new Error('Sign in again to access local recovery.');
  if (!draft || draft.generation !== summary.generation) { await refreshLocalDrafts(); throw new Error('This local draft changed. Select its latest version.'); }
  return draft;
}
function readDraft(draft: LocalDraft): Snapshot {
  const value = JSON.parse(draft.snapshot);
  if (draft.version !== 1 || !Array.isArray(value?.novels) || !value.novels.every(isUsableBackup) || !Array.isArray(value.collections)) throw new Error('This local draft cannot be recovered. It has been kept.');
  return value;
}
export async function exportPendingBackups() {
  await verifyRecoveryOwner(true);
  for (const novel of useKachamak.getState().novels) exportNovelJson(novel);
}
export async function exportWebProjectBackup(projectId: string) {
  exportNovelJson(await loadWebProject(projectId));
}
export async function exportLocalDraft(summary: DraftSummary) {
  const draft = await selectedDraft(summary), value = readDraft(draft);
  for (const novel of value.novels) exportNovelJson(novel);
}
export async function discardLocalDraft(summary: DraftSummary) {
  const draft = await selectedDraft(summary);
  await draftStorage.remove(draft.owner, draft.id, draft.generation);
  await refreshLocalDrafts();
}
let recovering = false;
export async function recoverLocalDraft(summary: DraftSummary) {
  if (recovering) throw new Error('A recovery is already in progress.');
  recovering = true;
  try {
    const draft = await selectedDraft(summary), source = readDraft(draft), epoch = accountEpoch;
    if (!useWebLibrary.getState().ready) throw new Error('Open the cloud library before recovering copies. You can still export this draft.');
    await flushWebLibrary();
    if (epoch !== accountEpoch || useLocalRecovery.getState().owner !== draft.owner) throw new Error('Sign in again to recover this draft.');
    if (summary.retryClone && draft.clone) {
      const remote: ConfirmedLibrary = await api('/api/library');
      if (!Number.isSafeInteger(remote.revision) || remote.revision < draft.revision || !Array.isArray(remote.snapshot?.novels) || !remote.snapshot.novels.every(isUsableBackup) || !Array.isArray(remote.snapshot.collections))
        throw new Error('The saved library could not be verified. Your clone draft was kept.');
      const {copy, committed} = await checkClone(draft, source, remote);
      if (!committed) {
        if (!copy) {
          await loadLocalDrafts(remote);
          throw new Error('The destination changed. Your draft is still available to recover separately.');
        }
        if (epoch !== accountEpoch || useLocalRecovery.getState().owner !== draft.owner) throw new Error('Sign in again to retry this clone.');
        const next = {...remote.snapshot, novels: remote.snapshot.novels.map(n => n.id === copy.id ? copy : n)};
        const ack = await api('/api/library', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({revision:remote.revision,snapshot:next})});
        if (!Number.isSafeInteger(ack.revision) || ack.revision !== remote.revision + 1) throw new Error('The server did not confirm this clone. Retry saving.');
      }
      await draftStorage.remove(draft.owner, draft.id, draft.generation);
      await refreshWebLibrary();
      await refreshLocalDrafts();
      return;
    }
    // A draft generation is immutable. Its copy IDs must also survive retries and reloads.
    const root = 'recovered-' + draft.generation;
    const ids = new Map(source.novels.map((n, index) => [n.id, root + '-book-' + index]));
    const folders = new Map(source.collections.map((c, index) => [c.id, root + '-folder-' + index]));
    if (folders.size !== source.collections.length || source.collections.some(c => typeof c.name !== 'string' || !Array.isArray(c.projectIds) || c.projectIds.some(id => !ids.has(id)) || c.parentId !== null && !folders.has(c.parentId))) throw new Error('This draft has invalid collections. Export its project backups instead.');
    const novels = source.novels.map(n => { const copy = { ...n, id: ids.get(n.id)!, title: n.title + ' (Recovered)', author: n.author ?? '', trash: n.trash ?? [], statuses: n.statuses ?? [], labels: n.labels ?? [] }; normalizeNovelSections(copy); return migrateBookArtwork(copy); });
    const assigned = new Set(source.collections.flatMap(c => c.projectIds));
    const current = { novels: useKachamak.getState().novels, collections: useCollections.getState().collections };
    const groupName = current.collections.find(c => c.id === root)?.name ?? 'Recovered · ' + new Date(draft.updatedAt).toLocaleString();
    const collections: Collection[] = [
      { id: root, name: groupName, parentId: null, projectIds: source.novels.filter(n => !assigned.has(n.id)).map(n => ids.get(n.id)!), createdAt: draft.updatedAt, updatedAt: draft.updatedAt },
      ...source.collections.map(c => ({ ...c, id: folders.get(c.id)!, parentId: c.parentId === null ? root : folders.get(c.parentId)!, projectIds: c.projectIds.map(id => ids.get(id)!) })),
    ];
    const matches = (available: Snapshot) => {
      if (!Array.isArray(available?.novels) || !Array.isArray(available.collections)) return false;
      const books = new Map(available.novels.map(n => [n.id, n]));
      const groups = new Map(available.collections.map(c => [c.id, c]));
      return novels.every(n => JSON.stringify(books.get(n.id)) === JSON.stringify(n))
        && collections.every(c => JSON.stringify(groups.get(c.id)) === JSON.stringify(c));
    };
    const copyIds = new Set([...ids.values(), ...folders.values(), root]);
    if (current.novels.some(n => copyIds.has(n.id)) || useWebLibrary.getState().deferredProjects?.some(n => copyIds.has(n.id)) ||
        current.collections.some(c => copyIds.has(c.id))) {
      // A retry may be using a stale window. Confirm the copies on the server
      // before releasing their source, even if this window has no edits to save.
      if (!matches((await api('/api/library')).snapshot) ||
          current.novels.some(n => copyIds.has(n.id) && !novels.some(copy => copy.id===n.id && sameLibraryValue(copy,n)))) {
        throw new Error('Previously recovered copies have changed. Your draft is still available to export.');
      }
    } else {
      useKachamak.setState(s => ({ novels: [...s.novels, ...novels] }));
      useCollections.setState(s => ({ collections: [...s.collections, ...collections] }));
    }
    await flushWebLibrary();
    // Only this exact selected generation, and only after its copies are acknowledged.
    const acknowledged = JSON.parse(saved) as Snapshot;
    if (!matches(acknowledged)) throw new Error('The recovered copies changed during saving. Your draft is still available to export.');
    await draftStorage.remove(draft.owner, draft.id, draft.generation);
    await refreshLocalDrafts();
  } finally { recovering = false; }
}
export async function reloadWebLibrary(discard = false) {
  if (running) await running;
  if (snapshot() !== saved && !discard) throw new Error('Save or export your unsaved edits before reloading.');
  const before = snapshot(), discardedDraft = activeDraft;
  const pausedRetry = saveRetry !== null;
  if (pausedRetry) clearSaveRetry();
  try {
    const data = await api(loadedLibraryPath('/api/library'));
    // Discard applies only to edits present at the click, never to text typed while waiting.
    if (snapshot() !== before || data.revision < revision) throw new Error('The library changed while reloading. Your current edits were kept. Save them before retrying.');
    apply(data);
    retryDelay = 1000;
    unconfirmedWrite = null;
    useWebLibrary.setState({ retrying: false });
    if (discard) await removeAcknowledgedDraft(discardedDraft, before);
  } catch (error) {
    if (pausedRetry && useWebLibrary.getState().retrying && saveRetry === null && !running) scheduleSaveRetry();
    throw error;
  }
}
export async function createWebCollection(name: string, parentId: string | null, onCreated?: (id: string) => void) {
  const id = useCollections.getState().addCollection(name, parentId);
  if (!id) return null;
  onCreated?.(id);
  await flushWebLibrary();
  return id;
}
export async function createWebProject(title: string, author: string, collectionId: string | null) {
  const novel = newNovel(title, author); addNovel(novel, collectionId); await flushWebLibrary(); return novel.id;
}
function addNovel(novel: Novel, collectionId: string | null) {
  useKachamak.setState(s => ({novels:[...s.novels, novel]}));
  useKachamak.getState().openNovel(novel.id);
  if (collectionId) useCollections.getState().setMembership(collectionId, novel.id, true);
}
export async function prepareWebImport(_collectionId: string | null) { await flushWebLibrary(); }
export async function importWebProject(file: string | Blob, collectionId: string | null) {
  const owner = accountId, epoch = accountEpoch;
  if (!owner || !useWebLibrary.getState().ready) throw new Error('Open your account library before importing.');
  const json = typeof file === 'string' ? file : await file.text();
  if (owner !== accountId || epoch !== accountEpoch || !useWebLibrary.getState().ready)
    throw new Error('Your account session changed. Choose the backup again.');
  let input;
  try { input = JSON.parse(json); }
  catch { throw new Error('Could not read this JSON backup.'); }
  const value = input?.format === 'katchamak-project' ? input.novel : input;
  if (!isUsableBackup(value)) throw new Error('Not a Draftopus project.');
  // Match the established store.importNovel defaults for older JSON backups.
  const novel: Novel = { ...value, id: crypto.randomUUID(), author: value.author ?? '', trash: value.trash ?? [], statuses: value.statuses ?? [], labels: value.labels ?? [] };
  normalizeNovelSections(novel);
  if (!validCloudLibrary({novels:[novel],collections:[]}))
    throw new Error('This backup contains project data that cannot be saved to your cloud library.');
  addNovel(migrateBookArtwork(novel), collectionId); await flushWebLibrary();
}
function filesPath(id: string | null) {
  if (!id) throw new Error('Open a project first.');
  const files = typeof window !== 'undefined' && window.location.pathname === '/demo' ? '/api/demo-workspace/files/' : '/api/library/files/';
  return files + encodeURIComponent(id);
}
function signedOwner() {
  if(!accountId||!useWebLibrary.getState().ready||useLocalRecovery.getState().owner!==accountId)throw new Error('Sign in again to access your projects.');
  return accountId;
}
function sameOwner(owner:string) { if(signedOwner()!==owner)throw new Error('Your signed-in account changed.'); }
export async function loadWebProject(id: string): Promise<Novel> {
  const owner = signedOwner(), epoch = accountEpoch;
  const current = () => useKachamak.getState().novels.find(novel => novel.id === id);
  for (let attempt = 0; attempt < 3; attempt++) {
    if (running) await running;
    sameOwner(owner);
    if (epoch !== accountEpoch) throw new Error('Your signed-in account changed. Reopen the project.');
    const cached = current();
    if (cached) return cached;
    if (!useWebLibrary.getState().deferredProjects?.some(project => project.id === id)) throw new Error('This project is no longer in your library.');
    const data = await serverApi('/api/library/projects/'+encodeURIComponent(id));
    if (running) await running;
    sameOwner(owner);
    if (epoch !== accountEpoch) throw new Error('Your signed-in account changed. Reopen the project.');
    if (!Number.isSafeInteger(data.revision)) throw new Error('The project revision could not be read.');
    if (data.revision !== revision) {
      if (data.revision > revision) {
        if (useWebLibrary.getState().pending) await flushWebLibrary();
        await refreshWebLibrary();
      }
      continue;
    }
    const alreadyLoaded = current();
    if (alreadyLoaded) return alreadyLoaded;
    if (!isUsableBackup(data.project) || data.project.id !== id) throw new Error('The saved project could not be read. Please retry.');
    const fromServer = JSON.stringify(data.project);
    normalizeNovelSections(data.project);
    const baseline = JSON.parse(saved) as LibraryContent;
    saved = serializeLibrary({...baseline,novels:[...baseline.novels,data.project]});
    exactServerBaseline = exactServerBaseline && fromServer === JSON.stringify(data.project);
    applying = true;
    try {
      useKachamak.setState(state => ({novels:[...state.novels,data.project]}));
      useWebLibrary.setState(state => ({deferredProjects:state.deferredProjects?.filter(project => project.id !== id) ?? null}));
    } finally { applying = false; }
    snapshotDirty = true;
    const project = migrateBookArtwork(data.project);
    if (project !== data.project) useKachamak.setState(state => ({novels:state.novels.map(novel => novel.id===id ? project : novel)}));
    return project;
  }
  throw new Error('The library changed while opening this project. Please retry.');
}

export async function openWebProject(id: string) {
  const owner = signedOwner();
  await loadWebProject(id);
  sameOwner(owner);
  useKachamak.getState().openNovel(id);
}
async function copyLegacyFiles(owner:string,id:string) {
  const path=filesPath(id);
  const {files}=await serverApi(path);
  const cached=await deviceFiles(owner,id),additions:DeviceFile[]=[];
  for(const item of files){
    if(cached.some(f=>f.id===item.id&&f.blob.size===item.size))continue;
    sameOwner(owner);
    const r=await fetch(path+'/'+encodeURIComponent(item.id),{credentials:'same-origin',cache:'no-store',headers:{'X-Katchamak-Account':owner},signal:AbortSignal.timeout(60000)});
    if(!r.ok)throw new Error('An existing project attachment could not be copied to this device. Retry while online.');
    const blob=await r.blob();
    if(blob.size!==item.size)throw new Error('An existing attachment was incomplete. Retry while online.');
    additions.push({id:item.id,name:item.name,blob});
  }
  sameOwner(owner);
  if(deviceMode||additions.length)await storeDeviceFiles(owner,id,additions,deviceMode);
}
async function ensureFiles(owner:string,id:string){
  if(!deviceMode || (await deviceLibrary(owner))?.legacyFiles.includes(id))await copyLegacyFiles(owner,id);
}
export async function projectAttachments(projectId = useKachamak.getState().activeNovelId): Promise<{ id: string; name: string; size: number }[]> {
  if(deviceMode && projectId) {
    const owner=signedOwner();await ensureFiles(owner,projectId);sameOwner(owner);
    return (await deviceFiles(owner,projectId)).map(f=>({id:f.id,name:f.name,size:f.blob.size}));
  }
  return (await api(filesPath(projectId))).files;
}
export async function addProjectAttachment(file: File, projectId = useKachamak.getState().activeNovelId) {
  const path = filesPath(projectId), epoch = accountEpoch;
  await flushWebLibrary();
  if (epoch !== accountEpoch || !useWebLibrary.getState().ready) throw new Error('Sign in again before adding a file.');
  if(deviceMode && projectId){
    const owner=signedOwner();await storeDeviceFiles(owner,projectId,[{id:crypto.randomUUID(),name:file.name,blob:file}]);
    if(hasSyncJobs)void runProjectSync();return;
  }
  const data = new FormData();
  data.set('file', file);
  await api(path, { method: 'POST', body: data });
  if(projectId&&hasSyncJobs&&(await syncJobs(accountId)).some(j=>j.enabled&&j.projectId===projectId)){
    const owner=signedOwner();await copyLegacyFiles(owner,projectId);
    const novel=useKachamak.getState().novels.find(n=>n.id===projectId);
    if(novel){await enableSync(owner,novel);void runProjectSync(true);}
  }
}
export function attachmentUrl(id: string, projectId = useKachamak.getState().activeNovelId) {
  return filesPath(projectId) + '/' + encodeURIComponent(id);
}

export async function addGalleryOriginals(files: File[], projectId:string):Promise<string[]> {
  const owner=signedOwner();
  const epoch=accountEpoch;
  if (window.location.pathname === '/demo') throw new Error('Open an account project to keep original images.');
  const originals = await Promise.all(files.map(async file=>{
    if (!file.size || file.size>originalImageLimit) throw new Error('Choose images up to 20 MB each.');
    const type=originalImageType(new Uint8Array(await file.slice(0,12).arrayBuffer()));
    if (!type) throw new Error('Choose PNG, JPEG or WebP originals.');
    return {file,type};
  }));
  await flushWebLibrary();
  const path=filesPath(projectId);
  const local:DeviceFile[]=[];
  for (const {file,type} of originals) {
    sameOwner(owner);
    if (epoch!==accountEpoch) throw new Error('Your signed-in account changed.');
    let id:string;
    if (deviceMode) id=await originalImageId(await file.arrayBuffer());
    else {
      const form=new FormData();
      form.set('file',file);
      form.set('galleryOriginal','1');
      const receipt=await api(path,{method:'POST',body:form});
      if (!validOriginalImageId(receipt.id)) throw new Error('The original upload was not confirmed.');
      id=receipt.id;
    }
    local.push({id,name:file.name,blob:file.type===type?file:file.slice(0,file.size,type)});
  }
  sameOwner(owner);
  if (epoch!==accountEpoch) throw new Error('Your signed-in account changed.');
  if (deviceMode || hasSyncJobs && (await syncJobs(owner)).some(job=>job.enabled&&job.projectId===projectId)) {
    sameOwner(owner);
    if (epoch!==accountEpoch) throw new Error('Your signed-in account changed.');
    await storeDeviceFiles(owner,projectId,local);
  }
  return local.map(file=>file.id);
}

export async function readGalleryOriginal(projectId:string,id:string,signal?:AbortSignal):Promise<Blob> {
  const owner=signedOwner(),epoch=accountEpoch;
  if (!validOriginalImageId(id)) throw new Error('This original is unavailable.');
  let blob:Blob|undefined;
  if (deviceMode) {
    let file=await deviceFile(owner,projectId,id);
    if (!file) {
      await ensureFiles(owner,projectId);
      file=await deviceFile(owner,projectId,id);
    }
    blob=file?.blob;
  } else {
    const timeout=AbortSignal.timeout(60_000);
    const r=await fetch(attachmentUrl(id,projectId),{credentials:'same-origin',cache:'no-store',
      headers:{'X-Katchamak-Account':owner},signal:signal?AbortSignal.any([signal,timeout]):timeout});
    if(r.ok)blob=await r.blob();
  }
  sameOwner(owner);
  if (epoch!==accountEpoch || !blob?.size || blob.size>originalImageLimit) throw new Error('This original is unavailable.');
  signal?.throwIfAborted();
  const type=originalImageType(new Uint8Array(await blob.slice(0,12).arrayBuffer()));
  sameOwner(owner);
  signal?.throwIfAborted();
  if (epoch!==accountEpoch || !type) throw new Error('This original is unavailable.');
  return blob.type===type?blob:blob.slice(0,blob.size,type);
}

export async function downloadAttachment(id:string,name:string,projectId:string){
  if(!deviceMode){const a=document.createElement('a');a.href=attachmentUrl(id,projectId);a.download=name;a.click();return;}
  const owner=signedOwner(),file=(await deviceFiles(owner,projectId)).find(f=>f.id===id);
  if(!file)throw new Error('This attachment is unavailable on this device.');
  const url=URL.createObjectURL(file.blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function mirrorLegacySyncProjects(owner:string,novels:Novel[]) {
  for(const job of await syncJobs(owner)){
    if(!job.enabled)continue;
    const novel=novels.find(n=>n.id===job.projectId);
    if(!novel){
      if (!useWebLibrary.getState().deferredProjects?.some(project => project.id === job.projectId)) await disableSync(owner,job.projectId);
      continue;
    }
    const hash=await fingerprint(JSON.stringify(novel));
    if(hash===job.localFingerprint)continue;
    await updateJob(owner,novel.id,j=>j?.enabled?{...j,novel,title:novel.title,writeId:crypto.randomUUID(),localFingerprint:hash}:j);
  }
}
export async function projectCloudView(owner:string, includeJobs:boolean){
  sameOwner(owner);
  const jobs=includeJobs?await syncJobs(owner):[];
  sameOwner(owner);
  const status=await readCloudStatus(owner);
  sameOwner(owner);
  return {status,jobs};
}
export async function selectCloudProject(id:string,enable:boolean){
  const owner=signedOwner();
  if(enable){
    const status=await cloudStatus(owner);if(!status.canWrite)throw new Error('An active Draftopus Cloud subscription is required to synchronize.');
    await flushWebLibrary();await ensureFiles(owner,id);sameOwner(owner);
    const novel=await loadWebProject(id);
    const tombstone=status.projects.find(p=>p.projectId===id&&p.deleted);
    await enableSync(owner,novel,tombstone?.revision,deviceMode?undefined:await fingerprint(JSON.stringify(novel)));
    hasSyncJobs=true;await runProjectSync(true);
  }else{await disableSync(owner,id);hasSyncJobs=(await syncJobs(owner)).some(j=>j.enabled);}
}
function normalizeDownloadedProject(novel:Novel){
  // Opening an older version upgrades local representations before the sync
  // baseline is recorded. Reading a backup must not publish an edit from this device.
  normalizeNovelSections(novel);
  return migrateBookArtwork(novel);
}
export async function runProjectSync(force=false):Promise<void>{
  if(syncing)return syncing;
  if(!hasSyncJobs||(!force&&Date.now()<cloudRetryAt)||!useWebLibrary.getState().ready)return;
  const owner=signedOwner();
  syncing=(async()=>{
    await resumeCloudSync(owner);
    sameOwner(owner);
    if(!deviceMode){
      // Include attachments newly added through another window of the existing library.
      for(const j of await syncJobs(owner))if(j.enabled&&j.writeId&&!j.paused&&!j.inFlight) {
        try{await copyLegacyFiles(owner,j.projectId);}
        catch(e){
          await updateJob(owner,j.projectId,job=>job&&{...job,error:'Could not read all project files. '+(e instanceof Error?e.message:'Retry when online.')});
          throw e;
        }
      }
    }
    await drainSync(owner);
    const jobs=(await syncJobs(owner)).filter(j=>j.enabled);sameOwner(owner);
    const transient=jobs.some(j=>j.error&&!j.paused);
    cloudRetryDelay=transient?Math.min(120000,cloudRetryDelay*2):1500;
    cloudRetryAt=Date.now()+(transient?cloudRetryDelay:cloudIntervalMs);
    if(!jobs.length)return;
    const status=await cloudStatus(owner);
    sameOwner(owner);
    const warning=status.remainingBytes===0?2:status.usedBytes/status.quotaBytes*100>=(status.warningPercent??85)?1:0;
    if(warning>cloudStorageWarning)toast.warning(warning===2?'Cloud storage is full. Local writing and project export are still available.':
      'Cloud storage is nearly full. Review space in Settings → Cloud storage.');
    cloudStorageWarning=warning;
    if(status.syncIntervalSeconds)cloudIntervalMs=status.syncIntervalSeconds*1000;
    if(!deviceMode||useWebLibrary.getState().pending)return;
    for(const job of jobs){
      const head=status.projects.find(p=>p.projectId===job.projectId);
      if(!head || job.writeId || head.revision<=job.revision || useWebLibrary.getState().pending)continue;
      if(head.deleted){await disableSync(owner,job.projectId);continue;}
      const localRev=revision, before=snapshot();
      let restored:Awaited<ReturnType<typeof restoreProject>>;
      try{restored=await restoreProject(owner,job.projectId,head.revision);}
      catch(e){
        await updateJob(owner,job.projectId,j=>j&&!j.writeId&&j.revision===job.revision?{...j,error:'Could not download the newer revision. '+(e instanceof Error?e.message:'Retry when online.')}:j);
        throw e;
      }
      sameOwner(owner);if(snapshot()!==before || useWebLibrary.getState().pending)continue;
      const updated=await acceptRemote(owner,job.projectId,localRev,job.revision,head.revision,head.updatedAt,normalizeDownloadedProject(restored.novel),restored.files);
      if(updated && snapshot()===before && !useWebLibrary.getState().pending){sameOwner(owner);apply(updated);}
    }
  })().catch(()=>{cloudRetryDelay=Math.min(120000,cloudRetryDelay*2);cloudRetryAt=Date.now()+cloudRetryDelay;}).finally(()=>{syncing=undefined;});
  return syncing;
}
export function readCloudHistory(id:string){return projectHistory(signedOwner(),id);}
export function acknowledgeCloudNotice(orderId:string,paidThrough:number){
  return acknowledgeCloudRecoveryNotice(signedOwner(),orderId,paidThrough);
}
export async function prepareDeviceProjectExport(id:string) {
  const owner=signedOwner();
  await ensureFiles(owner,id);
  sameOwner(owner);
}
export async function exportCloudVersion(id:string,version:number){
  const owner=signedOwner();
  const {novel,files}=await restoreProject(owner,id,version);
  const {downloadProjectArchive}=await import('./project-archive');
  sameOwner(owner);
  downloadProjectArchive(novel,files,version);
}
export async function removeCloudVersionHistory(id:string,head:number){
  const owner=signedOwner();await disableSync(owner,id);await deleteCloudCopy(owner,id,head);
}
export async function restoreCloudCopy(id:string,rev:number,asOriginal=false){
  const owner=signedOwner(),restored=await restoreProject(owner,id,rev);
  await flushWebLibrary();sameOwner(owner);
  const existing=useKachamak.getState().novels.some(n=>n.id===id);
  const sameId=asOriginal && !existing && deviceMode;
  const novel:Novel={...normalizeDownloadedProject(restored.novel),id:sameId?id:crypto.randomUUID(),title:sameId?restored.novel.title:restored.novel.title+' (Recovered)'};
  if(deviceMode){
    const before=snapshot();
    const next=await saveDevice(owner,revision,{...JSON.parse(before),novels:[...useKachamak.getState().novels,novel]}, {
      projectId:novel.id,files:restored.files,remote:sameId?{revision:rev,updatedAt:restored.updatedAt}:undefined,
    });
    sameOwner(owner);if(snapshot()!==before)throw new Error('A recovered copy was saved on this device while the editor changed. Export open edits before reloading.');
    apply(next);
    if(sameId)hasSyncJobs=true;
  } else {
    addNovel(novel,null);await flushWebLibrary();
    for(const file of restored.files){sameOwner(owner);await addProjectAttachment(new File([file.blob],file.name),novel.id);}
  }
  return novel.id;
}
export async function keepBothCloudVersions(id:string){
  const owner=signedOwner();
  if(!deviceMode)throw new Error('Restore the Cloud version as a separate project in this library.');
  await flushWebLibrary();await ensureFiles(owner,id);
  const job=(await syncJobs(owner)).find(j=>j.projectId===id),head=(await cloudStatus(owner)).projects.find(p=>p.projectId===id&&!p.deleted);
  if(!job?.paused||!job.writeId||!head||head.revision<=job.revision)throw new Error('Refresh the Cloud status and choose the current conflict.');
  const before=snapshot(),base=revision,restored=await restoreProject(owner,id,head.revision);
  sameOwner(owner);if(snapshot()!==before)throw new Error('The editor changed during recovery. Save and retry.');
  const next=await acceptRemote(owner,id,base,job.revision,head.revision,head.updatedAt,normalizeDownloadedProject(restored.novel),restored.files,crypto.randomUUID());
  if(!next)throw new Error('This project changed during recovery. Refresh the library and retry.');
  sameOwner(owner);
  if(snapshot()===before)apply(next);
  else throw new Error('Both versions were saved while the editor changed. Export open edits before reloading.');
}
registerFolderStorage(() => useWebLibrary.getState().ready && !useWebLibrary.getState().error && !useWebLibrary.getState().pending && snapshot() === saved);

export async function removeWebProject(id:string) {
  await flushWebLibrary();
  await loadWebProject(id);
  const state=useKachamak.getState(),novel=state.novels.find(n=>n.id===id);if(!novel)throw new Error('Project not found.');
  const backup=structuredClone(novel),memberships=useCollections.getState().collections.filter(c=>c.projectIds.includes(id)).map(c=>c.id);
  const navigation={activeNovelId:state.activeNovelId,activeHomePageId:state.activeHomePageId,activeTab:state.activeTab,selectedNodeId:state.selectedNodeId,paneAId:state.paneAId,paneBId:state.paneBId,activePane:state.activePane};
  state.deleteNovel(id);memberships.forEach(collectionId=>useCollections.getState().setMembership(collectionId,id,false));
  try{await flushWebLibrary();}catch(error){
    useKachamak.setState(s=>({novels:s.novels.some(n=>n.id===id)?s.novels:[...s.novels,backup],...(!s.activeNovelId&&navigation.activeNovelId===id?navigation:{})}));
    useCollections.setState(s=>({collections:s.collections.map(c=>memberships.includes(c.id)?{...c,projectIds:[...new Set([...c.projectIds,id])]}:c)}));
    throw error;
  }
  discardBookHistory(id);
  await flushBookHistories();
}

export async function publishDemoProject(projectId:string) {
  await saveWebLibrary();
  const result=await api('/api/library/demo/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projectId})});
  await saveWebLibrary();
  const before=snapshot(),data=await api(loadedLibraryPath('/api/library/demo/install'),{method:'POST'});
  if(snapshot()===before)apply(data);
  return result as {title:string;chapterCount:number;canvasPageCount:number;version:number};
}

export async function publishedDemoStats() {
  return api('/api/library/demo?details=canvas') as Promise<{available:boolean;title?:string;version?:number;canvasPageCount?:number}>;
}
