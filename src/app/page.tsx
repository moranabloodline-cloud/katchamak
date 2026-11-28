"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useKachamak } from "@/lib/kachamak/store";
import { DraftopusLoading } from "@/components/kachamak/DraftopusLoading";
import { Dashboard } from "@/components/kachamak/Dashboard";
import { ProjectFileStorage } from "@/components/kachamak/ProjectFileStorage";
import { Workspace } from "@/components/kachamak/Workspace";
import { isDemoWorkspace, openDemoWorkspace } from "@/lib/kachamak/demo-workspace";

const emptySubscribe = () => () => {};

/** True once the persisted store has been rehydrated from localStorage. */
function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const unsub = useKachamak.persist.onFinishHydration(onStoreChange);
      // if hydration already finished before we subscribed, notify once
      if (useKachamak.persist.hasHydrated()) {
        const t = setTimeout(onStoreChange, 0);
        return () => {
          clearTimeout(t);
          unsub();
        };
      }
      return unsub;
    },
    () => useKachamak.persist.hasHydrated(),
    () => false
  );
}

function DemoWorkspace() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/demo-workspace', {signal:controller.signal, cache:'no-store'});
        if (!response.ok) throw new Error('Demo unavailable');
        const {project} = await response.json();
        if (controller.signal.aborted) return;
        openDemoWorkspace(project);
        setState('ready');
      } catch {
        if (!controller.signal.aborted) setState('error');
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  if (state === 'ready') return <Workspace/>;
  if (state === 'error') return <main className="grid min-h-screen place-content-center gap-4 p-6 text-center"><h1>Could not load the read-only workspace</h1><a className="underline" href="/demo">Try again</a><a className="underline" href="/demo?reader=1">Open the reader</a></main>;
  return <DraftopusLoading/>;
}

export default function Page() {
  const activeNovelId = useKachamak((s) => s.activeNovelId);
  const hydrated = useStoreHydrated();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted || !hydrated) return <DraftopusLoading />;
  if (isDemoWorkspace()) return <DemoWorkspace/>;

  return <ProjectFileStorage>{activeNovelId ? <Workspace /> : <Dashboard />}</ProjectFileStorage>;
}

