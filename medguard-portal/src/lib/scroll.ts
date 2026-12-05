import { useEffect, useRef, useSyncExternalStore } from 'react';

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Live media query (e.g. reduced motion or the desktop breakpoint). */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');

/** Adds .in to every .appear element the first time it scrolls into view (CSS does the easing). */
export function useAppearAll() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('.appear:not(.in)')];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/**
 * Calls onFrame (at most once per animation frame) while the element is near the viewport and the page
 * scrolls or resizes. onFrame writes styles straight to the DOM; nothing re-renders per frame.
 */
export function useScrollFrame<T extends HTMLElement>(onFrame: (el: T, rect: DOMRect, vh: number) => void, deps: unknown[] = []) {
  const ref = useRef<T>(null);
  const cb = useRef(onFrame);
  cb.current = onFrame;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let visible = true;
    const run = () => {
      raf = 0;
      cb.current(el, el.getBoundingClientRect(), window.innerHeight);
    };
    const req = () => {
      if (visible && !raf) raf = requestAnimationFrame(run);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        req();
      },
      { rootMargin: '25% 0px' },
    );
    io.observe(el);
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    run();
    return () => {
      io.disconnect();
      removeEventListener('scroll', req);
      removeEventListener('resize', req);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
