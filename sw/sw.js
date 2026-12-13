// ChatWrapped service worker: keeps the app on the device so it opens with no internet,
// and receives chats shared from WhatsApp's or Arattai's share menu (Android). Chats are never sent anywhere.
const VERSION = '__VERSION__';
const SHELL = __FILES__;
const CACHE = 'chatwrapped-' + VERSION;
const INBOX = 'chatwrapped-inbox';
// A shared chat is picked up by the page within seconds. Anything older was never picked up: delete it.
const INBOX_MAX_AGE = 10 * 60 * 1000;
// Match saved files whatever the query string or the host's Vary header says.
const LOOSE = { ignoreSearch: true, ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // All or nothing (one retry): a half-saved app would open offline as a blank page.
    // If this fails, the browser simply tries again on the next visit.
    const save = () => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })));
    try { await save(); } catch (e) { await save(); }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Keep this version and the one before it (a tab still open on the old version may need its files),
    // delete anything older.
    const old = (await caches.keys()).filter((k) => k.startsWith('chatwrapped-') && k !== CACHE && k !== INBOX);
    for (const key of old.slice(0, -1)) await caches.delete(key);
    await clearOldInbox();
    await self.clients.claim();
  })());
});

const clearOldInbox = async () => {
  try {
    const inbox = await caches.open(INBOX);
    for (const req of await inbox.keys()) {
      const res = await inbox.match(req);
      const at = Number(res && res.headers.get('x-saved-at')) || 0;
      if (Date.now() - at > INBOX_MAX_AGE) await inbox.delete(req);
    }
  } catch (e) { /* nothing to clear */ }
};

const isHtml = (res) => (res.headers.get('content-type') || '').includes('text/html');
// This version's saved copy first; the previous version's only for files it alone has
// (a tab still open on the old version).
const saved = async (req) => (await (await caches.open(CACHE)).match(req, LOOSE)) || caches.match(req, LOOSE);
// Saving a copy must never cost the user the answer (for example when storage is full).
const keep = async (req, res) => { try { await (await caches.open(CACHE)).put(req, res); } catch (e) { /* not saved this time */ } };

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // A shared chat: keep it in the device's cache for the page to pick up, then open the app.
  if (req.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith((async () => {
      try {
        const form = await req.formData();
        const file = form.getAll('chat').find((f) => typeof f !== 'string');
        if (file) {
          const inbox = await caches.open(INBOX);
          await inbox.put('/shared-chat', new Response(file, { headers: { 'x-file-name': encodeURIComponent(file.name || 'chat.txt'), 'x-saved-at': String(Date.now()) } }));
          return Response.redirect('/?shared=1', 303);
        }
      } catch (e) { /* A failed share must not open an older chat. */ }
      return Response.redirect('/', 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;

  // Pages: always the newest version from the network; the saved copy only when offline or the host fails.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        // Only the app's own page is saved as "the app", and only a good answer:
        // never /robots.txt, a redirect or an error page.
        if (url.pathname === '/' && fresh.ok && !fresh.redirected && isHtml(fresh)) {
          await keep('/', fresh.clone());
        } else if (url.pathname === '/' && fresh.status >= 500) {
          return (await saved('/')) || fresh;
        }
        return fresh;
      } catch (e) {
        return (await saved('/')) || Response.error();
      }
    })());
    return;
  }

  // Files: from the device first (they never change: their names carry a hash), else the network.
  event.respondWith((async () => {
    const hit = await saved(req);
    if (hit) return hit;
    const res = await fetch(req);
    // Some hosts answer a missing file with the app page and status 200. Never save that as a script.
    if (res.ok && !isHtml(res) && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/'))) {
      await keep(req, res.clone());
    }
    return res;
  })());
});
