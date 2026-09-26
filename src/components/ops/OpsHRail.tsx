'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Horizontal card rail with drag-scroll and Previous / Next controls.
 * Use `plain` for wide tables (no carousel buttons).
 */
export default function OpsHRail({
  children,
  className = '',
  plain = false,
  label = 'Browse cards',
}: {
  children: ReactNode;
  className?: string;
  plain?: boolean;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateNav = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let dragging = false;
    let startX = 0;
    let startScroll = 0;

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, button, a, select, textarea, label')) return;
      dragging = true;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      el.classList.add('is-dragging');
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      el.scrollLeft = startScroll - (e.clientX - startX);
      updateNav();
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      el.classList.remove('is-dragging');
      try { el.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      updateNav();
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('scroll', updateNav, { passive: true });
    window.addEventListener('resize', updateNav);
    updateNav();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateNav) : null;
    ro?.observe(el);

    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('scroll', updateNav);
      window.removeEventListener('resize', updateNav);
      ro?.disconnect();
    };
  }, [updateNav, children]);

  const scrollByCard = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector(':scope > *') as HTMLElement | null;
    const step = card ? card.offsetWidth + 14 : Math.max(240, Math.floor(el.clientWidth * 0.7));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
    window.setTimeout(updateNav, 320);
  };

  if (plain) {
    return (
      <div ref={ref} className={`ops-h-rail is-plain ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div className={`ops-h-rail-wrap ${className}`} role="group" aria-label={label}>
      <button
        type="button"
        className="ops-icon-btn ops-h-rail-side ops-h-rail-side-prev"
        disabled={!canPrev}
        onClick={() => scrollByCard(-1)}
        aria-label="Previous"
      >
        <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
      </button>
      <button
        type="button"
        className="ops-icon-btn ops-h-rail-side ops-h-rail-side-next"
        disabled={!canNext}
        onClick={() => scrollByCard(1)}
        aria-label="Next"
      >
        <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
      </button>
      <div ref={ref} className="ops-h-rail">
        {children}
      </div>
    </div>
  );
}
