'use client';

import {useLayoutEffect} from 'react';
import {usePhoneWorkspace} from './use-phone-workspace';

const visibleTop = '--workspace-phone-top';
const visibleHeight = '--workspace-phone-height';

function revealFocusedInput() {
  const field = document.activeElement;
  if (!(field instanceof HTMLElement) || !field.matches('input, textarea, [contenteditable="true"]')) return;

  const scroller = field.closest<HTMLElement>('[data-workspace-scroll-area], [data-workspace-input-scroll]');
  if (!scroller || !scroller.offsetHeight || scroller.scrollHeight <= scroller.clientHeight) return;

  const selection = field.isContentEditable ? window.getSelection() : null;
  let fieldBounds = field.getBoundingClientRect();
  if (selection?.rangeCount && field.contains(selection.anchorNode)) {
    const caret = selection.getRangeAt(0).cloneRange();
    caret.collapse(true);
    fieldBounds = caret.getBoundingClientRect();
    if (!fieldBounds.height) return;
  }
  const bounds = scroller.getBoundingClientRect();
  const scale = bounds.height / scroller.offsetHeight;
  if (!scale) return;

  const padding = 8;
  if (fieldBounds.top < bounds.top + padding) {
    scroller.scrollTop -= (bounds.top + padding - fieldBounds.top) / scale;
  } else if (fieldBounds.bottom > bounds.bottom - padding) {
    scroller.scrollTop += (fieldBounds.bottom - bounds.bottom + padding) / scale;
  }
}

export function usePhoneWorkspaceViewport() {
  const phone = usePhoneWorkspace();

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!phone || !viewport) return;

    const root = document.documentElement;
    let frame = 0;
    let lastTop = -1;
    let lastHeight = -1;
    const reset = () => {
      root.style.removeProperty(visibleTop);
      root.style.removeProperty(visibleHeight);
      lastTop = lastHeight = -1;
    };
    const fit = () => {
      frame = 0;
      // With pinch zoom, let the browser handle panning and magnification.
      if (!viewport.height || Math.abs(viewport.scale - 1) > 0.01) {
        if (lastHeight !== -1) reset();
        return;
      }

      const top = Math.max(0, Math.round(viewport.offsetTop));
      const height = Math.floor(viewport.height);
      if (top === lastTop && height === lastHeight) return;
      const contracted = height < (lastHeight >= 0 ? lastHeight : root.clientHeight);
      root.style.setProperty(visibleTop, `${top}px`);
      root.style.setProperty(visibleHeight, `${height}px`);
      if (contracted || top !== lastTop && lastTop >= 0) revealFocusedInput();
      lastTop = top;
      lastHeight = height;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };

    fit();
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reset();
    };
  }, [phone]);
}
