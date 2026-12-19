/// <reference lib="webworker" />

export {};

interface PrecacheEntry {
  readonly url: string;
  readonly revision: string | null;
}

declare global {
  interface Window {
    __WB_MANIFEST: PrecacheEntry[];
  }
}

const sw = self as unknown as ServiceWorkerGlobalScope;

const CACHE_NAME = 'pee-master-precache-v1';
const PRECACHE_ENTRIES: PrecacheEntry[] = self.__WB_MANIFEST;

sw.addEventListener('install', (event: ExtendableEvent) => {
  const uniqueUrls = Array.from(
    new Set(
      PRECACHE_ENTRIES.map((entry) => {
        const normalized = entry.url.startsWith('/') ? entry.url : `/${entry.url}`;
        return normalized === '/' ? '/index.html' : normalized;
      })
    )
  );
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(uniqueUrls))
      .then(() => sw.skipWaiting())
  );
});

sw.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim())
  );
});

sw.addEventListener('fetch', (event: FetchEvent) => {
  if (event.request.method !== 'GET') {
    return;
  }
  const url = new URL(event.request.url);
  if (url.origin !== sw.location.origin) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(url.pathname, { ignoreSearch: true }).then((cached) => {
        if (cached !== undefined) {
          return cached;
        }
        if (event.request.mode === 'navigate') {
          return cache.match('/index.html').then((fallback) => {
            return fallback ?? fetch(event.request);
          });
        }
        return fetch(event.request);
      })
    )
  );
});
