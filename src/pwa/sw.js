// Service Worker der installierbaren Web-App (PWA, docs/PWA.md). scripts/build-pwa.js setzt CACHE und DATEIEN ein.
// Sicherheitsmodell (wie die App: keine Server, keine Daten außerhalb des Geräts):
//  - Zwischengespeichert werden NUR die App-Dateien dieser Fassung (DATEIEN, beim Installieren). Zur Laufzeit wird nichts
//    in den Cache geschrieben (kein cache.put): Eingaben, Ergebnisse und Dokumente landen nie im Service-Worker-Cache.
//  - Der Service Worker baut selbst keine Netzverbindungen auf, außer beim Installieren einer neuen Fassung (DATEIEN von
//    derselben Herkunft). Die Prüfung auf eine neue Fassung (sw.js) macht der Browser, ebenfalls nur auf derselben Herkunft.
//  - Anfragen an andere Adressen (z. B. Texterkennung von cdnjs) und alles, was nicht in DATEIEN steht, gehen unverändert
//    an den Browser (kein respondWith): der Service Worker liest sie nicht und speichert sie nicht.
//  - Eine neue Fassung wartet, bis die Seite „Neu laden“ meldet (Nachricht „neu-laden“); nie mitten in einer Eingabe.
'use strict';
const CACHE = '/*CACHE*/';
const PRAEFIX = CACHE.slice(0, CACHE.indexOf('@') + 1); // eigene Caches dieser Fassung (SoLo und SoLo Pflege & Rente getrennt)
const DATEIEN = /*DATEIEN*/[];
// Werte-Stand (Prüfsumme der Rechenregeln, scripts/build-pwa.js): Die Seite fragt eine wartende Fassung danach. Andere Werte (z. B. Umstellung
// zum 1.1.) → beim nächsten Start sofort übernehmen, bei offener App deutlicher Hinweis ohne „Später“ (Prüfer-Fund 13.12.2026).
const WERTE = '/*WERTE*/';
const basis = () => new URL('./', self.registration.scope);
const adresse = (f) => new URL(f, basis()).href;

self.addEventListener('install', (e) => {
  // cache: 'reload' umgeht den HTTP-Cache des Browsers, damit nie eine alte Datei in die neue Fassung gerät
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((f) => new Request(adresse(f), { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith(PRAEFIX) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'neu-laden') self.skipWaiting();
  else if (e.data === 'werte?' && e.ports && e.ports[0]) e.ports[0].postMessage(WERTE);
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // andere Herkunft: Browser wie ohne Service Worker
  const b = basis();
  let ziel = null;
  if (req.mode === 'navigate') {
    // Start der App (Ordner oder index.html, Suchteil egal): immer die gespeicherte Fassung, auch offline
    if (url.pathname === b.pathname || url.pathname === b.pathname + 'index.html') ziel = adresse('index.html');
  } else if (DATEIEN.some((f) => adresse(f) === url.origin + url.pathname)) {
    ziel = url.origin + url.pathname;
  }
  if (!ziel) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(ziel)).then((r) => r || fetch(req)));
});
