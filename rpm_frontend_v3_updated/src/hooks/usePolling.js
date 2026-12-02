import { useEffect, useRef } from 'react';

/**
 * Shared polling helper for the live dashboards.
 *
 * - Calls `callback` once on mount (and again whenever its identity changes,
 *   which is how filter / patient switches trigger a reload - so always pass a
 *   `useCallback`-stable function).
 * - Then re-runs it on `intervalMs`, but only while the tab is visible: a
 *   hidden tab no longer keeps hitting the backend every few seconds.
 * - Refreshes once immediately when the tab becomes visible again, so the user
 *   never comes back to stale data.
 * - Pass `enabled = false` to stop the timer without unmounting (e.g. the
 *   "Auto Refresh" checkbox on the monitoring page).
 */
export default function usePolling(callback, intervalMs, enabled = true) {
  // Keep the latest callback without restarting the interval on every render.
  const savedCallback = useRef(callback);
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Initial load + reload when the callback identity changes.
  useEffect(() => {
    callback();
  }, [callback]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;

    let timer = null;

    const start = () => {
      if (timer == null) {
        timer = setInterval(() => savedCallback.current(), intervalMs);
      }
    };
    const stop = () => {
      if (timer != null) {
        clearInterval(timer);
        timer = null;
      }
    };

    if (document.visibilityState === 'visible') start();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        savedCallback.current();
        start();
      } else {
        stop();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, enabled]);
}
