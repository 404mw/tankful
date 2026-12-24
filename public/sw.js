// Keeps Tankful working without internet after the first visit.
const CACHE = 'tankful-2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));

// The first visit loads before this worker starts, so the page sends the list of files it used
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data?.files)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.files.map(async (url) => { if (!(await c.match(url))) await c.add(url).catch(() => {}); }))));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const save = async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request, res.clone());
    return res;
  };
  // Built files never change, so the saved copy is right. Everything else tries the network first.
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)));
  } else {
    e.respondWith(fetch(e.request).then(save).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('/') : undefined) || Response.error()));
  }
});
