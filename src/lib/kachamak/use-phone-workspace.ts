'use client';

import {useSyncExternalStore} from 'react';

// Use the legacy media-query syntax on iOS Safari versions that predate media ranges.
const phoneQuery = '(max-width: 47.999rem)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(phoneQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export function usePhoneWorkspace() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(phoneQuery).matches, () => false);
}
