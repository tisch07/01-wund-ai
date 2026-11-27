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

/* ================================================================
   KI-Auswertung. Der API-Schlüssel bleibt hier im Server.
   Bilder und Angaben werden weder gespeichert noch geloggt.
   ================================================================ */
const SYSTEM_PROMPT_DATEI = path.join(__dirname, 'prompt', 'system.md');
const GRADE = ['grad1', 'grad2a', 'grad2b', 'grad3'];

function modellName() {
  const m = process.env.ANTHROPIC_MODEL || '';
  return m && !m.startsWith('hier-') ? m : 'claude-sonnet-5-5';
}
function schluesselDa() {
  const k = process.env.ANTHROPIC_API_KEY || '';
  return k && !k.startsWith('hier-');
}

function leseBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const teile = []; let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > maxBytes) { reject(new Error('zu gross')); req.destroy(); return; }
      teile.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(teile).toString('utf8')));
    req.on('error', reject);
  });
}

function pruefePunkte(s) {
  if (typeof s !== 'string') return null;
  const paare = s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  if (paare.length < 3 || paare.length > 12) return null;
  if (paare.some((p) => p.length !== 2 || p.some((v) => !Number.isFinite(v)))) return null;
  return paare.map(([x, y]) => `${Math.max(0, Math.min(100, Math.round(x * 10) / 10))},${Math.max(0, Math.min(100, Math.round(y * 10) / 10))}`).join(' ');
}

function bereinige(roh) {
  if (!roh || typeof roh !== 'object' || typeof roh.beurteilbar !== 'boolean') throw new Error('Format');
  const texte = (a) => (Array.isArray(a) ? a.filter((t) => typeof t === 'string' && t.trim()).slice(0, 8).map((t) => t.trim().slice(0, 300)) : []);
  const befund = { beurteilbar: roh.beurteilbar, profil: null, maske: [], sichtbare_zeichen: texte(roh.sichtbare_zeichen), unsicherheiten: texte(roh.unsicherheiten) };
  if (!roh.beurteilbar) return befund;
  const p = roh.profil;
  if (!p) throw new Error('Profil fehlt');
  const werte = GRADE.map((g) => Number(p[g]));
  if (werte.some((v) => !Number.isFinite(v) || v < 0)) throw new Error('Profil ungueltig');
  const summe = werte.reduce((a, b) => a + b, 0);
  if (summe <= 0) throw new Error('Profil leer');
  befund.profil = Object.fromEntries(GRADE.map((g, i) => [g, werte[i] / summe]));
  befund.maske = (Array.isArray(roh.maske) ? roh.maske : []).slice(0, 6)
    .filter((m) => m && GRADE.includes(m.grad))
    .map((m) => ({ grad: m.grad, punkte: pruefePunkte(m.punkte) }))
    .filter((m) => m.punkte);
  return befund;
}

async function fragKI(eingabe) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(eingabe.bild || '');
  if (!m) throw new Error('Bild ungueltig');
  const system = fs.readFileSync(SYSTEM_PROMPT_DATEI, 'utf8');
  const angaben = [
    `Alter: ${Number.isFinite(Number(eingabe.alter)) && eingabe.alter !== '' ? eingabe.alter : 'nicht angegeben'}`,
    `Geschlecht: ${String(eingabe.geschlecht || 'nicht angegeben').slice(0, 30)}`,
    `Körperregion(en): ${Array.isArray(eingabe.regionen) && eingabe.regionen.length ? eingabe.regionen.map((r) => String(r).slice(0, 40)).join(', ') : 'nicht angegeben'}`,
    `Zeit seit dem Unfall: ${String(eingabe.seitUnfall || 'nicht angegeben').slice(0, 60)}`,
  ].join('\n');

  const antwort = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: modellName(),
      max_tokens: 2000,
      system,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } },
        { type: 'text', text: `Angaben zum Fall:\n${angaben}\n\nWerte das Foto aus. Antworte nur mit dem JSON-Objekt.` },
      ] }],
    }),
  });
  if (!antwort.ok) {
    const e = new Error('KI-Fehler'); e.status = antwort.status; throw e;
  }
  const daten = await antwort.json();
  const text = (daten.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return bereinige(JSON.parse(json));
}

async function auswertung(req, res) {
  const antworte = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (!schluesselDa()) return antworte(503, { fehler: 'Kein API-Schlüssel hinterlegt. Bitte ANTHROPIC_API_KEY in der Datei .env eintragen und den Server neu starten.' });
  let eingabe;
  try { eingabe = JSON.parse(await leseBody(req, 12 * 1024 * 1024)); } catch { return antworte(400, { fehler: 'Die Anfrage war ungültig oder das Bild zu groß.' }); }
  for (let versuch = 0; versuch < 2; versuch++) {
    try { return antworte(200, await fragKI(eingabe)); }
    catch (e) {
      if (e.status === 401 || e.status === 403) return antworte(502, { fehler: 'Der API-Schlüssel wurde abgelehnt. Bitte in .env prüfen.' });
      if (e.status === 404) return antworte(502, { fehler: 'Das Modell wurde nicht gefunden. Bitte ANTHROPIC_MODEL in .env prüfen.' });
      if (versuch === 1) return antworte(502, { fehler: 'Die KI hat keine gültige Antwort geliefert. Bitte erneut versuchen.' });
    }
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'POST' && url.pathname === '/api/auswertung') return auswertung(req, res);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ki: Boolean(schluesselDa()) }));
  }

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
