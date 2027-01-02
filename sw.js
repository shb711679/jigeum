// 전파가 약한 여행지에서도 열리도록 화면을 폰에 담아 둔다. 4초 안에 답이 없으면 담아 둔 것을 쓴다.
const C = 'jigeum-6d4a921ab3';
const CORE = ['./', 'style.css', 'app.js', 'boot.js', 'logic.js', 'art.js', 'map.js', 'data.js', 'title.woff2', 'title-latin.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('jigeum-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const old = () => caches.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; });
  e.respondWith((async () => {
    const hit = await old();
    try { return hit ? await Promise.race([net, new Promise((_, no) => { setTimeout(no, 4000); })]) : await net; } catch {
      net.catch(() => {});
      return hit || (e.request.mode === 'navigate' ? Response.redirect(self.registration.scope) : Response.error()); // 담지 않은 쪽이면 첫 화면으로
    }
  })());
});
