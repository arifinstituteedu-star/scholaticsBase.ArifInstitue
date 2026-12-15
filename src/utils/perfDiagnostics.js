/**
 * perfDiagnostics.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Lightweight development-mode performance instrumentation for Firebase queries
 * and Result Entry initialization. Strictly gated by import.meta.env.DEV and
 * never logs tokens, passwords, or personal student data.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const isDevEnv = () => {
  try {
    return Boolean(typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV);
  } catch {
    return false;
  }
};

const metrics = {
  operations: [],
  duplicateCounts: new Map(),
  failedRequests: 0,
  totalDocReads: 0,
};

export function startPerfTimer(label) {
  if (!isDevEnv() || typeof performance === 'undefined') {
    return () => {};
  }
  const startMs = performance.now();
  return (meta = {}) => {
    const durationMs = Math.round((performance.now() - startMs) * 100) / 100;
    const docCount = Number(meta.docCount || 0);
    if (docCount > 0) metrics.totalDocReads += docCount;
    if (meta.failed) metrics.failedRequests += 1;
    if (meta.cacheHit !== true) {
      metrics.duplicateCounts.set(label, (metrics.duplicateCounts.get(label) || 0) + 1);
    }
    const entry = {
      label,
      durationMs,
      docCount,
      cacheHit: Boolean(meta.cacheHit),
      failed: Boolean(meta.failed),
      at: Date.now(),
    };
    metrics.operations.push(entry);
    if (metrics.operations.length > 100) metrics.operations.shift();
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(
        `[Perf] ${label}: ${durationMs}ms${docCount ? ` (${docCount} docs)` : ''}${meta.cacheHit ? ' [cache]' : ''}${meta.failed ? ' [FAILED]' : ''}`
      );
    }
  };
}

export function getPerfDiagnosticsSummary() {
  return {
    totalDocReads: metrics.totalDocReads,
    failedRequests: metrics.failedRequests,
    recentOperations: [...metrics.operations],
    operationCounts: Object.fromEntries(metrics.duplicateCounts.entries()),
  };
}
