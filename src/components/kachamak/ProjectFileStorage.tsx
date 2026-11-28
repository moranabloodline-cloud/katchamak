'use client';
import type { ReactNode } from 'react';
import { WebLibraryStorage } from './WebLibraryStorage';
import { useWebLibrary } from '@/lib/kachamak/cloud-library';
export function ProjectFileStorage({ children }: { children: ReactNode }) { return <WebLibraryStorage>{children}</WebLibraryStorage>; }
export function ProjectFileStatus() {
  const state = useWebLibrary();
  return <>{state.retrying ? 'Retrying save…' : state.error ? 'Save failed' : state.busy || state.pending ? 'Saving…' : state.onDevice?'Saved on this device':'Saved to your account'}</>;
}
