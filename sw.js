// Service worker: guarda la app en el movil para que abra sin cobertura.
// Los datos NO pasan por aqui, viven en IndexedDB.

const CACHE = 'depuradores-v1';
const ESENCIALES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icono.svg',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(ESENCIALES.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;

  const url = new URL(req.url);
  // Las llamadas a Supabase nunca se cachean: o hay red, o la app
  // tira de su copia local y encola el cambio.
  if(url.hostname.endsWith('.supabase.co')) return;

  // Para la app: primero la red, y si falla, la copia guardada.
  e.respondWith(
    fetch(req)
      .then(res => {
        if(res && res.status === 200 && (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net')){
          const copia = res.clone();
          caches.open(CACHE).then(c => c.put(req, copia));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
