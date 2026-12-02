import type { PersistStorage, StorageValue } from 'zustand/middleware';

export const isWebSession = () => typeof window !== 'undefined' && !('__TAURI_INTERNALS__' in window);

/** Account storage owns persistence. Retain the session state without copying its manuscript and images into JSON. */
export function createSessionStorage<State>(): PersistStorage<State> {
  const memory = new Map<string, StorageValue<State>>();
  return {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => { memory.set(key, value); },
    removeItem: key => { memory.delete(key); },
  };
}
let saved = () => false;
export const registerFolderStorage = (check: () => boolean) => { saved = check; };
export const folderSaved = () => saved();
