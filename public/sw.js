// BurnLens · Offline-Betrieb (Service Worker)
//
// Speichert die App-Dateien im Browser, damit BurnLens auch ohne Internet startet und rechnet
// (z. B. im Rettungswagen oder im Keller). Gespeichert werden NUR Programmdateien und Modelle,
// nie Fotos, Eingaben oder Ergebnisse. Anfragen an /api/ (Server-Bildanalyse) und /daten/ gehen immer
// direkt ans Netz und werden nie gespeichert.
//
// Strategie: Datei sofort aus dem Speicher liefern und im Hintergrund aus dem Netz erneuern
// („stale-while-revalidate“). Neue Versionen sind damit ab dem nächsten Öffnen aktiv.
const CACHE = 'burnlens-v3';

// Beim ersten Öffnen sofort gespeichert (alles, was auf dem Handy für den ganzen Ablauf nötig ist, ca. 23 MB)
const SOFORT = [
  'index.html', 'iphone.html', 'mapping.js', 'modell.js', 'modell-sam.js', 'koerper.js', 'zentren.js',
  'logo.svg', 'favicon.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'qr-wund-ai.svg',
  'vendor/mediapipe/vision_bundle.mjs', 'vendor/mediapipe/wasm/vision_wasm_internal.js',
  'vendor/mediapipe/wasm/vision_wasm_internal.wasm', 'vendor/mediapipe/pose_landmarker_lite.task',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Einzeln laden: fehlt eine Datei, sollen die anderen trotzdem gespeichert werden
    await Promise.all(SOFORT.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Nur eigene alte Versionen löschen (nicht z. B. den Modell-Speicher „transformers-cache“ von sam.js)
    for (const k of await caches.keys()) if (k.startsWith('burnlens-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/daten/')) return; // nie speichern
  if (req.headers.has('range')) return;
  if (url.pathname.endsWith('.pptx')) return; // Präsentation immer frisch aus dem Netz (sonst evtl. alte Fassung)

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // Seitenaufrufe ohne Dateiname (z. B. „/“ oder „/index.html#schnell“) auf die gespeicherte Seite abbilden
    const schluessel = url.pathname === '/' ? new Request('index.html') : new Request(url.pathname);
    const gespeichert = await c.match(schluessel);
    const netz = fetch(req).then((antwort) => {
      if (antwort && antwort.ok && antwort.type === 'basic' && !antwort.redirected) c.put(schluessel, antwort.clone()).catch(() => {});
      return antwort;
    }).catch(() => null);
    if (gespeichert) { e.waitUntil(netz); return gespeichert; }
    const antwort = await netz;
    if (antwort) return antwort;
    return new Response('Offline: Diese Datei ist noch nicht gespeichert. Bitte einmal mit Internet öffnen.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  })());
});
