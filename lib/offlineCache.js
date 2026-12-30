'use client';

const PREFIX = 'cresoa_offline_v1:';
const MAX_ENTRIES = 60;
const TTL_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 12000;
const EVENT = 'cresoa:cache-fallback';

const SKIP_PATHS = [
  '/api/paystack/verify',
  '/api/payments/resolve-account',
];

function toApiPath(input) {
  if (typeof input === 'string') {
    if (input.startsWith('/api/')) return input;
    try {
      const u = new URL(input);
      if (u.pathname.startsWith('/api/')) return u.pathname + u.search;
    } catch {}
  }
  return null;
}

function shouldCachePath(path) {
  if (!path || !path.startsWith('/api/')) return false;
  for (const s of SKIP_PATHS) if (path.startsWith(s)) return false;
  return true;
}

function keyFor(path) { return PREFIX + path; }

function readCache(path) {
  try {
    const raw = localStorage.getItem(keyFor(path));
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry.ts !== 'number') return null;
    if (Date.now() - entry.ts > TTL_MS) {
      localStorage.removeItem(keyFor(path));
      return null;
    }
    return entry;
  } catch { return null; }
}

function pruneIfNeeded() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    if (keys.length < MAX_ENTRIES) return;
    const entries = keys.map(k => {
      try {
        const e = JSON.parse(localStorage.getItem(k) || '{}');
        return { k, ts: e.ts || 0 };
      } catch { return { k, ts: 0 }; }
    }).sort((a, b) => a.ts - b.ts);
    entries.slice(0, keys.length - MAX_ENTRIES + 5).forEach(e => localStorage.removeItem(e.k));
  } catch {}
}

function writeCache(path, bodyText, status) {
  try {
    pruneIfNeeded();
    localStorage.setItem(keyFor(path), JSON.stringify({ ts: Date.now(), status: status || 200, body: bodyText }));
  } catch {
    try {
      pruneIfNeeded();
      localStorage.setItem(keyFor(path), JSON.stringify({ ts: Date.now(), status: 200, body: bodyText }));
    } catch {}
  }
}

function syntheticResponse(entry, isOffline) {
  return new Response(entry.body, {
    status: entry.status || 200,
    headers: {
      'Content-Type': 'application/json',
      'X-Cresoa-Cache': isOffline ? 'offline' : 'stale',
    },
  });
}

function notifyFallback(isOffline) {
  try {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { isOffline } }));
  } catch {}
}

export function clearOfflineCache() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach(k => localStorage.removeItem(k));
  } catch {}
}

export function installOfflineFetch(base) {
  if (typeof window === 'undefined') return;
  if (window.__cresoaOfflinePatched) return;
  window.__cresoaOfflinePatched = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init) => {
    const method = (init && init.method ? String(init.method) : 'GET').toUpperCase();
    const rawUrl = typeof input === 'string' ? input : (input && input.url) || '';

    let url = input;
    if (base && typeof input === 'string' && input.startsWith('/api/')) {
      url = `${base}${input}`;
    }

    const apiPath = toApiPath(rawUrl);

    // Writes untouched (Level 2 covers write queue)
    if (method !== 'GET') return originalFetch(url, init);

    const cacheable = !!apiPath && shouldCachePath(apiPath);
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    if (isOffline && cacheable) {
      const entry = readCache(apiPath);
      if (entry) { notifyFallback(true); return syntheticResponse(entry, true); }
      return new Response(
        JSON.stringify({ error: 'You are offline and no cached data is available.', code: 'OFFLINE' }),
        { status: 503, headers: { 'Content-Type': 'application/json', 'X-Cresoa-Cache': 'miss' } }
      );
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
    const mergedInit = controller && (!init || !init.signal) ? { ...(init || {}), signal: controller.signal } : init;

    try {
      const res = await originalFetch(url, mergedInit);
      if (timeoutId) clearTimeout(timeoutId);

      if (cacheable && res.ok) {
        try {
          const text = await res.clone().text();
          if (text && text.length < 500000) writeCache(apiPath, text, res.status);
        } catch {}
      }
      return res;
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      if (cacheable) {
        const entry = readCache(apiPath);
        if (entry) { notifyFallback(false); return syntheticResponse(entry, false); }
      }
      throw err;
    }
  };
}
