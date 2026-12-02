import { useEffect } from 'react';
import { IDLE_LOCK_MS, QUICK_LOCK_MS } from '../mock/auth';
import { useStore } from '../state/store';

const ACTIVITY = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

/** Locks the session after 10 min idle (or 30 s when Dev quickLock is enabled). */
export function useIdleLock() {
  const { session, quickLock, dispatch } = useStore();
  const active = session === 'in';
  const ms = quickLock ? QUICK_LOCK_MS : IDLE_LOCK_MS;

  useEffect(() => {
    if (!active) return;
    let timer = window.setTimeout(() => dispatch({ type: 'lock', reason: 'idle' }), ms);
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => dispatch({ type: 'lock', reason: 'idle' }), ms);
    };
    ACTIVITY.forEach((e) => window.addEventListener(e, restart, { passive: true, capture: true }));
    return () => {
      window.clearTimeout(timer);
      ACTIVITY.forEach((e) => window.removeEventListener(e, restart, { capture: true }));
    };
  }, [active, ms, dispatch]);
}
