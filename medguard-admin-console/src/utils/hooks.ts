import { useEffect, useState } from 'react';
import { mockFetch } from '../mock/api';
import { useStore } from '../state/store';

/** Current epoch ms, refreshed every `ms`. */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}

/**
 * Simulates initial data load on each screen: skeleton, then ready, or error if Dev panel "Force errors" is on.
 */
export function useMockLoad() {
  const { forceErrors, forceLoading } = useStore();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (forceLoading) {
      setStatus('loading');
      return;
    }
    let alive = true;
    setStatus('loading');
    mockFetch(null, { forceError: forceErrors, delay: 260 })
      .then(() => alive && setStatus('ready'))
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, forceLoading]);

  return {
    loading: status === 'loading',
    error: status === 'error',
    retry: () => setAttempt((a) => a + 1),
  };
}
