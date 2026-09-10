'use client';

import { useCallback, useEffect, useRef } from 'react';

type Axis = 'x' | 'y' | 'both';

/**
 * Click-and-drag scrolling for overflow containers.
 * Ignores interactive targets (buttons, links, inputs, drag handles).
 */
export function useDragScroll<T extends HTMLElement>(axis: Axis = 'x') {
  const ref = useRef<T | null>(null);
  const state = useRef({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false,
  });

  const isInteractive = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest(
        'button, a, input, textarea, select, [role="button"], [data-no-drag-scroll], [data-dnd-handle]',
      ),
    );
  };

  const onPointerDown = useCallback(
    (e: PointerEvent) => {
      const el = ref.current;
      if (!el || e.button !== 0 || isInteractive(e.target)) return;
      state.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        scrollLeft: el.scrollLeft,
        scrollTop: el.scrollTop,
        moved: false,
      };
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('cursor-grabbing');
      el.style.userSelect = 'none';
    },
    [],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const el = ref.current;
      if (!el || !state.current.active) return;
      const dx = e.clientX - state.current.startX;
      const dy = e.clientY - state.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) state.current.moved = true;
      if (axis === 'x' || axis === 'both') {
        el.scrollLeft = state.current.scrollLeft - dx;
      }
      if (axis === 'y' || axis === 'both') {
        el.scrollTop = state.current.scrollTop - dy;
      }
    },
    [axis],
  );

  const endDrag = useCallback((e: PointerEvent) => {
    const el = ref.current;
    if (!el || !state.current.active) return;
    state.current.active = false;
    el.classList.remove('cursor-grabbing');
    el.style.userSelect = '';
    try {
      el.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add('cursor-grab');
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    // End on window so drag continues if pointer leaves the element
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      el.classList.remove('cursor-grab', 'cursor-grabbing');
    };
  }, [onPointerDown, onPointerMove, endDrag]);

  return ref;
}
