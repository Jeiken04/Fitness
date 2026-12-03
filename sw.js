/* DailyForm Android offline app shell. Never intercepts data export or localStorage. */
'use strict';
const CACHE = 'dailyform-android-shell-v35';
const CORE = ['index.html','local-account.js?v=35','account.js?v=35','cloud-sync.js?v=35','cloud-foundation.js?v=35','health-insights.css?v=35','health-insights.js?v=35','strength-dashboard.css?v=35','strength-analytics.js?v=35','analytics.js?v=35','backup-security.js?v=35','reliability.js?v=35','reliability.css?v=35','style.css?v=32','phase24.css?v=35','phase24.js?v=35','app.js?v=35','navigation.js?v=35','phase1.js?v=35','polish.js?v=35','phase12.js?v=35','unified.js?v=35','android.js?v=35','phase20.js?v=35','phase21.js?v=35','phase22.js?v=35','activity.css?v=35','activity.js?v=35','boxing-studio.css?v=35','boxing-studio.js?v=35','boxing-programs.js?v=35','boxing-programs.css?v=35','boxing-tabs.js?v=35','storage-health.js?v=35','manifest.json?v=35','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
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
