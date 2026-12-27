// Offline support for the installed app. Version is stamped at build time.
const CACHE = 'corpus-__VERSION__';
const CORE = ['app.html', 'js/species.js', 'js/cells-kidney.js', 'js/cells-other.js', 'js/tours.js', 'js/speech.js', 'js/narration.js', 'js/structures.js', 'js/structures-more.js', 'js/structures-regional.js', 'js/regions.js', 'js/zengine.js', 'js/regional-data.js', 'js/regional-kb.js', 'js/regional-kb-ul.js', 'js/regional-kb-ll.js', 'js/regional-kb-ax.js', 'js/regional-kb-nerves.js', 'js/regional-kb-vessels.js', 'js/regional-kb-regions.js', 'js/regional.js', 'js/cells-more.js', 'js/histology.js', 'js/histo-photos.js', 'js/cellview.js', 'js/anatomy3d.js', 'js/body3d.js',
  'js/kidney.js', 'js/heart.js', 'js/lung.js', 'js/neuro.js', 'js/app.js', 'vendor/three.min.js', 'vendor/OrbitControls.js',
  'icons/icon.svg', 'icons/icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate';
  if (url.origin === location.origin && !isPage){
    e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => { if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })));
  } else if (isPage){
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('app.html'))));
  } else if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
  }
});
