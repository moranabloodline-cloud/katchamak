"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { ZoomPanel } from "@/lib/kachamak/workspace-zoom";
import { usePanelZoom } from "./CtrlZoom";

function ZoomReading({ panel, label }: { panel: ZoomPanel; label: string }) {
  const percent = Math.round(usePanelZoom(panel) * 100);
  return (
    <span className="min-w-[4.5ch] text-center first:text-left" title={label}>
      <span className="sr-only">{label} </span>
      {percent}%
    </span>
  );
}

const slash = <span aria-hidden="true">/</span>;

interface Props {
  split: boolean;
  leadingAction?: ReactNode;
  metrics?: ReactNode;
  viewModes: ReactNode;
  trailingAction?: ReactNode;
}

export function WorkspaceStatusBar({ split, leadingAction, metrics, viewModes, trailingAction }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<HTMLDivElement>(null);
  const modesRef = useRef<HTMLDivElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const track = bar?.firstElementChild;
    const zoom = zoomRef.current;
    const metrics = metricsRef.current;
    const modes = modesRef.current;
    const trailing = trailingRef.current;
    if (!bar || !track || !zoom || !metrics || !modes || !trailing) return;

    const align = () => {
      const width = (element: Element) => element.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).columnGap);
      const available = width(bar) - width(zoom) - width(metrics) - 2 * gap;
      const commandsWidth = Math.min(width(modes) + width(trailing), Math.max(0, available));
      bar.style.setProperty("--workspace-status-commands", `${commandsWidth}px`);
    };
    align();
    const observer = new ResizeObserver(align);
    for (const element of [bar, zoom, metrics, modes, trailing]) observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={barRef} data-workspace-chrome className="@container workspace-status-bar h-10 shrink-0 border-t border-amber-500/25">
      <div className="workspace-status-track">
        <div ref={zoomRef} className="flex w-max items-center pl-2">
          {leadingAction}
          <div role="group" aria-label="Panel zoom" className="flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
            <ZoomReading panel="left" label="Left panel" />
            {slash}
            {split ? (
              <>
                <ZoomReading panel="paneA" label="Left editor" />
                {slash}
                <ZoomReading panel="paneB" label="Right editor" />
              </>
            ) : <ZoomReading panel="mid" label="Center workspace" />}
            {slash}
            <ZoomReading panel="right" label="Right panel" />
          </div>
        </div>
        <div ref={metricsRef} className="flex w-max items-center gap-2">
          {metrics}
        </div>
        <div className="flex h-full min-w-0 items-center justify-end">
          <div role="toolbar" aria-label="View mode" className="workspace-status-modes min-w-0 overflow-x-auto">
            <div ref={modesRef} className="flex h-full w-max items-center gap-0.5 px-1 @[440px]:px-2">
              {viewModes}
            </div>
          </div>
          <div ref={trailingRef} className="flex shrink-0">{trailingAction}</div>
        </div>
      </div>
    </div>
  );
}
