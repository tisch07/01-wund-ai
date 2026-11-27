// Wund-AI · Prototyp-Server
// Liefert die Seite aus public/ aus. Hochgeladene Bilder werden weder gespeichert noch geloggt.
// Start: node --env-file=.env server.js

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Nicht erlaubt.');
  }

  let pfad = decodeURIComponent(url.pathname);
  if (pfad === '/') pfad = '/index.html';
  const datei = path.join(PUBLIC_DIR, path.normalize(pfad));

  // Nur Dateien innerhalb von public/ ausliefern
  if (!datei.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Kein Zugriff.');
  }

  fs.readFile(datei, (err, inhalt) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Seite nicht gefunden.');
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(datei)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : inhalt);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nWund-AI läuft (Prototyp – nur Testdaten).\n');
  console.log(`  Am Laptop:            http://localhost:${PORT}`);
  for (const liste of Object.values(os.networkInterfaces())) {
    for (const a of liste || []) {
      if (a.family === 'IPv4' && !a.internal) {
        console.log(`  Handy im selben WLAN: http://${a.address}:${PORT}`);
      }
    }
  }
  console.log(`\n  Beispielbefunde:      http://localhost:${PORT}/?demo=1`);
  console.log('\nBeenden mit Strg+C.\n');
});
