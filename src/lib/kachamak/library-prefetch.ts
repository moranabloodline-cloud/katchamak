import type { requestJson } from './request-json';

export type LibraryPrefetch = {
  owner: string;
  result: Promise<Awaited<ReturnType<typeof requestJson>> | null>;
  cancel: () => void;
};

declare global {
  interface Window {
    draftopusLibraryPrefetch?: LibraryPrefetch;
  }
}

export function takeLibraryPrefetch() {
  if (typeof window === 'undefined') return;
  const prefetch = window.draftopusLibraryPrefetch;
  delete window.draftopusLibraryPrefetch;
  return prefetch;
}
