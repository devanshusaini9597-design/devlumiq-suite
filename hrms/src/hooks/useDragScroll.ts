import { useEffect, useRef } from 'react';

/**
 * Attaches click-and-drag horizontal scrolling to a scrollable container.
 * Use the returned ref on the element that has `overflow-x: auto`.
 *
 * Touch devices keep their native swipe behaviour. Pointer devices get a
 * grab cursor and momentum-free drag. Pointer events on form controls
 * (inputs, buttons, links) are ignored so interactive cells still work.
 */
export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let moved = false;

    const isInteractive = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return !!target.closest('button, a, input, select, textarea, [role="button"], [data-no-drag]');
    };

    const onPointerDown = (e: PointerEvent) => {
      // Only let native touch handle scrolling — mouse/pen/unknown all
      // engage the drag handler. (Some browsers report pointerType as "" for
      // ordinary mouse input, so a positive "must be mouse" check fails.)
      if (e.pointerType === 'touch') return;
      if (e.button !== 0) return; // left button only
      if (isInteractive(e.target)) return;
      isDown = true;
      moved = false;
      startX = e.pageX - el.offsetLeft;
      scrollLeft = el.scrollLeft;
      el.classList.add('is-dragging');
      // Stop the browser from starting a text selection. This is the key fix:
      // without preventDefault here, the browser begins selecting text on the
      // very first pointerdown and the subsequent pointermove just extends the
      // selection instead of scrolling.
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      // Also clear any existing selection from a previous interaction.
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - el.offsetLeft;
      const walk = x - startX;
      if (Math.abs(walk) > 4) moved = true;
      el.scrollLeft = scrollLeft - walk;
    };
    const stop = (e?: PointerEvent) => {
      if (isDown && e) {
        try { el.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      isDown = false;
      el.classList.remove('is-dragging');
    };
    const onClickCapture = (e: MouseEvent) => {
      // Suppress the click that fires after a drag so rows aren't accidentally activated.
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointerleave', stop);
    el.addEventListener('pointercancel', stop);
    el.addEventListener('click', onClickCapture, true);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', stop);
      el.removeEventListener('pointerleave', stop);
      el.removeEventListener('pointercancel', stop);
      el.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  return ref;
}
