// ChatWrapped service worker: keeps the app on the device so it opens with no internet,
// and receives chats shared from WhatsApp's share menu (Android). Chats are never sent anywhere.
const VERSION = '__VERSION__';
const SHELL = __FILES__;
const CACHE = 'chatwrapped-' + VERSION;
const INBOX = 'chatwrapped-inbox';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('chatwrapped-') && key !== CACHE && key !== INBOX) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // A chat shared from WhatsApp: keep it in the device's cache for the page to pick up, then open the app.
  if (req.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith((async () => {
      try {
        const form = await req.formData();
        const file = form.getAll('chat').find((f) => typeof f !== 'string');
        if (file) {
          const inbox = await caches.open(INBOX);
          await inbox.put('/shared-chat', new Response(file, { headers: { 'x-file-name': encodeURIComponent(file.name || 'chat.txt') } }));
        }
      } catch (e) { /* fall through to the app */ }
      return Response.redirect('/?shared=1', 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put('/', fresh.clone());
        return fresh;
      } catch (e) {
        return (await caches.match('/', { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/'))) {
      const cache = await caches.open(CACHE);
      cache.put(req, res.clone());
    }
    return res;
  })());
});
