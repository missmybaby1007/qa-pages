'use strict';
// 只截本目录下 x/<槽> 的 GET 请求，其余一律不碰（照常走网络）。不发任何请求。
importScripts('core.js');
const scope = self.registration.scope;
const store = ZQDL.makeStore(scope);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const slot = ZQDL.slotOf(e.request.url, scope);
  if (slot) e.respondWith(ZQDL.handle(slot, store));
});
