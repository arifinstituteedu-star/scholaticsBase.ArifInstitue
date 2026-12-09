import { useState, useEffect } from 'react';

/**
 * Executes an optimistic UI mutation with automatic rollback on failure.
 *
 * @param {Object} options
 * @param {Function} options.applyOptimistic - Immediately updates local UI state; may return a snapshot for rollback.
 * @param {Function} options.commit - Async database write function.
 * @param {Function} [options.rollback] - Called with the snapshot returned by applyOptimistic if commit throws.
 * @param {Function} [options.onSuccess] - Called with commit result when confirmed.
 * @param {Function} [options.onError] - Called with error after rollback.
 */
export async function runOptimisticMutation({
  applyOptimistic,
  commit,
  rollback,
  onSuccess,
  onError,
}) {
  let snapshot;
  try {
    if (typeof applyOptimistic === 'function') {
      snapshot = applyOptimistic();
    }
    const result = await commit();
    if (typeof onSuccess === 'function') {
      onSuccess(result);
    }
    return result;
  } catch (err) {
    if (typeof rollback === 'function') {
      try {
        rollback(snapshot);
      } catch (rbErr) {
        console.warn('[OptimisticSync] Rollback warning:', rbErr);
      }
    }
    if (typeof onError === 'function') {
      onError(err);
    }
    throw err;
  }
}

/**
 * Delays showing a skeleton loader by `delayMs` (default 150ms) so fast
 * cached loads never flash skeletons, without delaying real data rendering.
 */
export function useDelayedLoading(isLoading, delayMs = 150) {
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowSkeleton(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setShowSkeleton(true);
    }, Math.max(0, Number(delayMs) || 0));

    return () => clearTimeout(timer);
  }, [isLoading, delayMs]);

  return isLoading && showSkeleton;
}
