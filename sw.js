// Service worker: primero la red, preguntando siempre al servidor si hay versión nueva («no-cache»: si no ha
// cambiado responde 304 y no se vuelve a descargar) y, sin conexión, lo guardado.
const CACHE = 'f11-v22';
const PRECACHE = ['./', 'index.html', 'manifest.webmanifest', 'iconos/icon-192.png', 'iconos/icon-512.png', 'iconos/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\.pdf$/i.test(url.pathname)) return;               // los PDF van directos, sin tocarlos
  // La comprobación de versión («?_=hora») no se guarda: dejaba una copia de la app en cada arranque.
  if (url.searchParams.has('_')) return;
  // «?v=versión» es la propia app: se guarda como index.html en vez de como una copia más.
  const clave = url.searchParams.has('v') ? 'index.html' : req;
  e.respondWith(
    fetch(req, {cache: 'no-cache'}).then(res => {
      if (res && res.status === 200) {
        const copia = res.clone();
        caches.open(CACHE).then(c => c.put(clave, copia));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
