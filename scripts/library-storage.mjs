import {applyLibraryNotePatch, createLibraryNotePatch} from '../src/lib/kachamak/cloud-note-patch.mjs';
import {libraryProjectCard} from '../src/lib/kachamak/library-projects.ts';
import {projectImageSrc} from '../src/lib/kachamak/project-image.ts';

const maxNoteLayers = 12;
const objectName = /^[\w.-]+\.json(?:\.gz)?$/;

export function savedLibraryKey(key, prefix) {
  return typeof key === 'string' && key.startsWith(prefix) && objectName.test(key.slice(prefix.length));
}

export function libraryCover(novel) {
  const src = novel && projectImageSrc(novel.gallery, novel.cover?.image);
  return typeof src === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(src) ? src : '';
}

export function storedProjectCard(novel) {
  return libraryProjectCard(novel, libraryCover(novel) ? '/api/library/covers/' + encodeURIComponent(novel.id) : '');
}

export function openStoredLibrary(bucket, prefix, pointer, measure) {
  async function read(key) {
    if (!savedLibraryKey(key, prefix)) throw new Error('Invalid saved library reference.');
    const get = () => bucket.get(key);
    const object = await (measure ? measure('r2.readSnapshot', get) : get());
    if (!object) throw new Error('The saved library could not be read. Please retry.');
    return key.endsWith('.gz')
      ? new Response(object.body.pipeThrough(new DecompressionStream('gzip'))).json()
      : JSON.parse(await object.text());
  }

  let statePromise;
  function state() {
    return statePromise ??= (async () => {
      const value = pointer ? await read(pointer) : {novels: [], collections: []};
      if (pointer?.endsWith('-index.json')) {
        if (value.version !== 1 || !value.metadata || !Array.isArray(value.projects)) throw new Error('Invalid library index.');
        return {metadata: value.metadata, projects: value.projects};
      }
      const {novels, ...metadata} = value;
      return {metadata, projects: novels.map(novel => ({card: storedProjectCard(novel), novel}))};
    })();
  }

  async function project(entry) {
    const base = entry.novel ?? await read(entry.base);
    if (base?.id !== entry.card.id) throw new Error('The saved project does not match its library entry.');
    let current = base;
    for (const key of entry.layers ?? []) {
      const next = applyLibraryNotePatch({novels: [current]}, await read(key));
      if (!next) throw new Error('The saved note changes could not be read.');
      current = next.novels[0];
    }
    return {base, current};
  }

  async function loadProject(id) {
    const entry = (await state()).projects.find(entry => entry.card.id === id);
    return entry ? (await project(entry)).current : null;
  }

  async function readProjects(entries) {
    const novels = [];
    for (const entry of entries) novels.push((await project(entry)).current);
    return novels;
  }

  async function prepareIndex(metadata, projects, put) {
    // Legacy project objects are migrated once, when the revision pointer flips.
    const entries = [];
    for (const entry of projects) entries.push(entry.novel
      ? {card: entry.card, base: await put(entry.novel, 'project')}
      : entry);
    return {version: 1, metadata, projects: entries};
  }

  async function patchProject(entry, patch, next, base, current, put) {
    let saved = entry;
    if ((entry.layers?.length ?? 0) >= maxNoteLayers) {
      // Bound reads from a project. Fold only prior note changes when possible.
      // An unusual remove/reinsert key order may require checkpointing this one project.
      const packed = createLibraryNotePatch({novels: [base]}, {novels: [current]});
      saved = packed
        ? {...entry, layers: [await put(packed, 'notes')]}
        : {card: entry.card, base: await put(current, 'project')};
    }
    const {novel, ...descriptor} = saved;
    return {
      ...descriptor, card: storedProjectCard(next),
      base: descriptor.base ?? await put(novel, 'project'),
      layers: [...(descriptor.layers ?? []), await put(patch, 'notes')],
    };
  }

  return {state, project, loadProject, readProjects, prepareIndex, patchProject};
}
