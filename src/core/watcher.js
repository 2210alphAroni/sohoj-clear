'use strict';
/**
 * Real-time folder watching.
 *
 * When a file or folder is created, deleted or renamed — inside the
 * app or outside it (for example in the Mint file manager) — the
 * interface must update by itself, with no manual refresh.
 *
 * Design:
 * - fs.watch on each watched directory (recursive where the platform
 *   supports it, plain otherwise), so deep changes are seen too.
 * - Events are debounced per area and coalesced: a burst of hundreds
 *   of filesystem events becomes one "this area changed" callback,
 *   and only the affected area is rescanned by the caller.
 * - A slow safety poll compares directory mtimes, so a missed event
 *   (watcher limits, network mounts) still converges within seconds.
 * - Watcher errors never crash the app; the poll keeps working.
 *
 * The watch function is injectable for tests.
 */
const fs = require('node:fs');

/**
 * @param {object} opts
 * @param {Array<{id: string, dir: string}>} opts.dirs  Areas to watch.
 * @param {(changedIds: string[]) => void} opts.onChange
 * @param {number} [opts.debounceMs]  Quiet period before reporting.
 * @param {number} [opts.pollMs]      Safety-poll interval (0 = off).
 * @param {Function} [opts.watchFn]   fs.watch replacement (tests).
 * @param {Function} [opts.statFn]    fs.statSync replacement (tests).
 * @returns {{ close: () => void, watchedCount: number }}
 */
function createWatcher(opts) {
  const debounceMs = opts.debounceMs == null ? 450 : opts.debounceMs;
  const pollMs = opts.pollMs == null ? 20000 : opts.pollMs;
  const watchFn = opts.watchFn || fs.watch;
  const statFn = opts.statFn || fs.statSync;

  const pending = new Set();
  const watchers = [];
  const mtimes = new Map();
  let timer = null;
  let pollTimer = null;
  let closed = false;
  let paused = false;

  function schedule(id) {
    if (closed || paused) return;
    pending.add(id);
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (closed || !pending.size) return;
      const changed = Array.from(pending);
      pending.clear();
      try {
        opts.onChange(changed);
      } catch {
        // A UI callback failure must not kill the watcher.
      }
    }, debounceMs);
    if (timer.unref) timer.unref();
  }

  function dirMtime(dir) {
    try {
      return statFn(dir).mtimeMs;
    } catch {
      return null;
    }
  }

  for (const { id, dir } of opts.dirs || []) {
    mtimes.set(id, dirMtime(dir));
    let watcher = null;
    // Recursive watching sees changes deep inside subfolders. If the
    // platform or filesystem refuses it, fall back to the top level;
    // the safety poll still catches the rest.
    for (const recursive of [true, false]) {
      try {
        watcher = watchFn(dir, { recursive, persistent: false }, () => schedule(id));
        break;
      } catch {
        watcher = null;
      }
    }
    if (watcher) {
      if (typeof watcher.on === 'function') {
        watcher.on('error', () => {
          // Directory deleted or watch limit hit: drop this watcher,
          // the poll below keeps the area honest.
          try { watcher.close(); } catch { /* already closed */ }
        });
      }
      watchers.push(watcher);
    }
  }

  if (pollMs > 0) {
    pollTimer = setInterval(() => {
      if (closed || paused) return;
      for (const { id, dir } of opts.dirs || []) {
        const now = dirMtime(dir);
        if (now !== mtimes.get(id)) {
          mtimes.set(id, now);
          schedule(id);
        }
      }
    }, pollMs);
    if (pollTimer.unref) pollTimer.unref();
  }

  return {
    watchedCount: watchers.length,
    /** Pause while the window is hidden/minimized: near-zero idle cost. */
    pause() { paused = true; pending.clear(); if (timer) { clearTimeout(timer); timer = null; } },
    resume() {
      if (!paused) return;
      paused = false;
      // One catch-up check: report every area once so the UI resyncs.
      for (const { id } of opts.dirs || []) schedule(id);
    },
    get paused() { return paused; },
    close() {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pollTimer) clearInterval(pollTimer);
      for (const watcher of watchers) {
        try { watcher.close(); } catch { /* already closed */ }
      }
      watchers.length = 0;
    },
  };
}

module.exports = { createWatcher };
