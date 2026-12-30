// オフライン用: アプリのファイルを保存して返す（記録は localStorage にあり、ここでは触らない）。
// アプリを直したら VERSION を上げて push する → 使っている人の画面に「更新する」が出る
const VERSION = 'v3';
const CACHE = 'kiroku-' + VERSION;
const FILES = ['./', './index.html', './manifest.json', './icons/kaiju.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
const URLS = FILES.map(f => new URL(f, self.registration.scope).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// 同じドメインに別のアプリがあるので、このアプリの古い版だけ消す
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('kiroku-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true, cacheName: CACHE });
    if (hit) return hit;
    const res = await fetch(e.request);
    // 保存分が消えていたら入れ直す
    const clean = url.origin + url.pathname;
    if (res.ok && URLS.includes(clean)) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(clean, copy))); }
    return res;
  })());
});
