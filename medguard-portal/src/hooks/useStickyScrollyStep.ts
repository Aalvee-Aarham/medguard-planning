import { useEffect, useRef, useState, type RefObject } from 'react';

interface StickyScrollyOptions {
  count: number;
  sectionRef: RefObject<HTMLElement | null>;
  stickyRef: RefObject<HTMLElement | null>;
  itemRefs: RefObject<(HTMLElement | null)[]>;
  dataAttr: string;
  initialIndex: number | null;
  pinTopPx?: number;
  prePinViewportRatio?: number;
  onStepChange?: (idx: number | null) => void;
}

/**
 * Tracks sequential step index across a sticky desktop scroll runway and falls
 * back to viewport-center IntersectionObserver on smaller screens or reduced motion.
 */
export function useStickyScrollyStep({
  count,
  sectionRef,
  stickyRef,
  itemRefs,
  dataAttr,
  initialIndex,
  pinTopPx = 80,
  prePinViewportRatio = 0.4,
  onStepChange,
}: StickyScrollyOptions) {
  const [scrollIdx, setScrollIdx] = useState<number | null>(initialIndex);
  const lastIdxRef = useRef<number | null>(initialIndex);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const applyIdx = (nextIdx: number | null) => {
      if (lastIdxRef.current !== nextIdx) {
        lastIdxRef.current = nextIdx;
        setScrollIdx(nextIdx);
        onStepChangeRef.current?.(nextIdx);
      }
    };

    const updateFromScroll = () => {
      rafId = 0;
      if (!desktopMq.matches || reducedMq.matches) return;
      const rect = sectionEl.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const stickyHeight = stickyRef.current?.offsetHeight ?? vh;
      const runway = rect.height - stickyHeight;

      if (rect.top > vh * prePinViewportRatio || rect.bottom <= 0) {
        applyIdx(initialIndex);
        return;
      }
      if (rect.top > pinTopPx || runway <= 0) {
        applyIdx(0);
        return;
      }
      const progress = Math.min(1, Math.max(0, (pinTopPx - rect.top) / runway));
      const idx = Math.min(count - 1, Math.floor(progress * count));
      applyIdx(idx);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    let io: IntersectionObserver | null = null;
    const setupObserver = () => {
      io?.disconnect();
      io = null;
      if (desktopMq.matches && !reducedMq.matches) {
        updateFromScroll();
        return;
      }
      if (typeof IntersectionObserver === 'undefined') return;
      const els = itemRefs.current.filter((x): x is HTMLElement => !!x);
      if (!els.length) return;
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const raw = (entry.target as HTMLElement).dataset[dataAttr];
              const idx = Number(raw);
              if (!Number.isNaN(idx)) applyIdx(idx);
            }
          }
        },
        { rootMargin: '-32% 0px -42% 0px', threshold: 0.25 },
      );
      els.forEach((el) => io?.observe(el));
    };

    setupObserver();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', setupObserver, { passive: true });
    desktopMq.addEventListener('change', setupObserver);
    reducedMq.addEventListener('change', setupObserver);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', setupObserver);
      desktopMq.removeEventListener('change', setupObserver);
      reducedMq.removeEventListener('change', setupObserver);
    };
  }, [count, dataAttr, initialIndex, itemRefs, pinTopPx, prePinViewportRatio, sectionRef, stickyRef]);

  const syncScrollIdx = (idx: number | null) => {
    lastIdxRef.current = idx;
    setScrollIdx(idx);
  };

  return [scrollIdx, syncScrollIdx] as const;
}
