/* DailyForm Android offline app shell. Never intercepts data export or localStorage. */
'use strict';
const CACHE = 'dailyform-android-shell-v34';
const CORE = ['index.html','local-account.js?v=34','account.js?v=34','cloud-sync.js?v=34','cloud-foundation.js?v=34','health-insights.css?v=34','health-insights.js?v=34','strength-dashboard.css?v=34','strength-analytics.js?v=34','analytics.js?v=34','backup-security.js?v=34','reliability.js?v=34','reliability.css?v=34','style.css?v=32','phase24.css?v=34','phase24.js?v=34','app.js?v=34','navigation.js?v=34','phase1.js?v=34','polish.js?v=34','phase12.js?v=34','unified.js?v=34','android.js?v=34','phase20.js?v=34','phase21.js?v=34','phase22.js?v=34','activity.css?v=34','activity.js?v=34','boxing-studio.css?v=34','boxing-studio.js?v=34','boxing-programs.js?v=34','boxing-programs.css?v=34','boxing-tabs.js?v=34','storage-health.js?v=34','manifest.json?v=34','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
const root = new URL('./', self.registration.scope);
const urls = CORE.map(path => new URL(path, root).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));
    // Wait for existing app windows to close before activating.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('dailyform-android-shell-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== root.origin) return;
  const url = new URL(request.url);
  if (!url.pathname.startsWith(root.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(new URL('index.html', root).href)) || fetch(request);
    })());
    return;
  }
  if (!urls.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || fetch(request);
  })());
});
