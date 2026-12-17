/* subtext service worker: keeps the app working offline.
   index.html is fetched fresh whenever you're online, so uploading a new version to GitHub just works.
   Bump VERSION only if you change a cached asset (fonts, icons, vendor, manifest). */
const VERSION = 'subtext-v3';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/icon.svg',
  './vendor/jspdf.umd.min.js',
  './fonts/HankenGrotesk-400.woff2', './fonts/HankenGrotesk-500.woff2', './fonts/HankenGrotesk-600.woff2',
  './fonts/Newsreader-500.woff2', './fonts/Newsreader-700.woff2', './fonts/Newsreader-400i.woff2',
  './fonts/Jost-400.woff2', './fonts/Jost-500.woff2',
  './fonts/CourierPrime-Regular.woff2', './fonts/CourierPrime-Bold.woff2', './fonts/CourierPrime-Italic.woff2', './fonts/CourierPrime-BoldItalic.woff2',
  './fonts/CourierPrime-Regular.ttf', './fonts/CourierPrime-Bold.ttf', './fonts/CourierPrime-Italic.ttf', './fonts/CourierPrime-BoldItalic.ttf'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; /* Google sign-in and Drive always go straight to the network */
  if (r.mode === 'navigate' || u.pathname.endsWith('/index.html')) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 4000))]);
        if (res && res.ok) { c.put('./index.html', res.clone()); return res; }
      } catch (err) {}
      return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) caches.open(VERSION).then(c => c.put(r, res.clone())); return res; })));
});
