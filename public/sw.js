// Sofortstart und Offline-Betrieb: Alles kommt aus dem Speicher des Geräts. LAGER trägt den Fingerabdruck der Dateien
// (werkzeug/stempel.mjs). Ändert er sich, lädt der Browser die neue Fassung im Hintergrund, sie gilt ab dem nächsten Start.
const LAGER = 'gemdala-d464faf40a57';
const DATEIEN = [
  './', 'app.css', 'manifest.webmanifest', 'bilder/katalog.json', 'bilder/motive.json', 'bilder/schliffe.bin',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/bild.js', 'js/generator.js', 'js/kippen.js', 'js/malen.js', 'js/stand.js', 'js/steine.js', 'js/zeichner.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(LAGER).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('gemdala-') && n !== LAGER).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: LAGER }).then((da) => da ?? fetch(e.request)));
});
