import type { LibraryPrefetch } from './library-prefetch';
import { libraryStartupPath } from './library-projects';
import { requestJson } from './request-json';

const owner = document.currentScript?.getAttribute('data-library-owner');
if (owner && !window.draftopusLibraryPrefetch) {
  const controller = new AbortController();
  const prefetch: LibraryPrefetch = {
    owner,
    cancel: () => controller.abort(),
    result: requestJson(libraryStartupPath('/api/library/demo/install', location.hash), {
      method: 'POST',
      headers: {'X-Katchamak-Account': owner},
      signal: controller.signal,
    }, 60000).then(result => result.response.ok ? result : null, () => null),
  };
  window.draftopusLibraryPrefetch = prefetch;
}
