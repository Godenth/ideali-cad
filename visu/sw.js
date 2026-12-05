var CACHE = 'ideali-visualizador-v1';
var ARQUIVOS = [
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './lib/three.min.js',
  './lib/OrbitControls.js',
  './lib/STLLoader.js',
  './lib/PLYLoader.js',
  './lib/OBJLoader.js',
  './lib/BufferGeometryUtils.js',
  './lib/jszip.min.js',
  './fontes/figtree-400.woff2',
  './fontes/figtree-500.woff2',
  './fontes/figtree-600.woff2',
  './fontes/figtree-700.woff2',
  './fontes/plus-jakarta-sans-700.woff2',
  './fontes/plus-jakarta-sans-800.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(
    ARQUIVOS.map(p => c.add(new URL(p, self.registration.scope).href))
  )).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(resp => {
      if (resp && resp.ok && e.request.url.startsWith(self.registration.scope)){
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return resp;
    }))
  );
});
