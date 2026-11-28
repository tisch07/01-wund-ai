// BurnLens · Prototyp-Server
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
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Segmentierungsmodell (public/vendor, läuft im Browser)
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.onnx': 'application/octet-stream',
};

/* ================================================================
   Markier-Werkzeug (nur für öffentliche Testbilder aus daten/).
   Liest Bilder aus daten/testbilder und daten/kontrollbilder und speichert
   Markierungen als JSON nach daten/markierungen/. Schreiben nur vom eigenen Rechner.
   ================================================================ */
const DATEN_DIR = path.join(__dirname, 'daten');
const MARK_DIR = path.join(DATEN_DIR, 'markierungen');
// privat = eigene Fotos des Teams (mit Einwilligung), nur lokal, per .gitignore von GitHub ausgeschlossen
const BILD_ORDNER = ['testbilder', 'privat', 'kontrollbilder'];
const BILD_ENDUNG = /\.(jpe?g|png|webp)$/i;

function listeBilder() {
  const aus = [];
  const lauf = (rel) => {
    const abs = path.join(DATEN_DIR, rel);
    let eintraege = [];
    try { eintraege = fs.readdirSync(abs, { withFileTypes: true }).sort((p, q) => p.name.localeCompare(q.name)); } catch { return; }
    for (const e of eintraege) {
      const r = rel + '/' + e.name;
      if (e.isDirectory()) lauf(r);
      else if (BILD_ENDUNG.test(e.name)) aus.push(r);
    }
  };
  BILD_ORDNER.forEach(lauf);
  return aus; // erst testbilder, dann privat, dann kontrollbilder
}
// Pfad innerhalb von daten/<Bildordner>/ prüfen
function sichererBildPfad(rel) {
  if (typeof rel !== 'string' || !BILD_ENDUNG.test(rel)) return null;
  const abs = path.normalize(path.join(DATEN_DIR, rel));
  const ok = BILD_ORDNER.some((o) => abs.startsWith(path.join(DATEN_DIR, o) + path.sep));
  return ok ? abs : null;
}
const markDatei = (rel) => path.join(MARK_DIR, rel.replace(/[\\/]/g, '__').replace(/[^\w.\-]/g, '_') + '.json');
const vomEigenenRechner = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

async function markierWerkzeug(req, res, url) {
  const json = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  const lokal = vomEigenenRechner(req);
  const istPrivat = (p) => typeof p === 'string' && p.startsWith('privat/');
  if (req.method === 'GET' && url.pathname === '/api/testbilder') {
    // Eigene Fotos (privat/) nur am eigenen Rechner zeigen, nicht im WLAN
    const bilder = listeBilder().filter((p) => lokal || !istPrivat(p)).map((p) => {
      let markierung = null;
      try { const d = JSON.parse(fs.readFileSync(markDatei(p), 'utf8')); markierung = { fertig: !!d.fertig }; } catch { /* keine */ }
      return { pfad: p, markierung };
    });
    return json(200, { bilder });
  }
  if (req.method === 'GET' && url.pathname === '/api/markierung') {
    const p = url.searchParams.get('pfad');
    if (!sichererBildPfad(p)) return json(400, { fehler: 'Ungültiger Pfad' });
    if (istPrivat(p) && !lokal) return json(403, { fehler: 'Nur am eigenen Rechner.' });
    try { return json(200, JSON.parse(fs.readFileSync(markDatei(p), 'utf8'))); } catch { return json(200, null); } // noch keine Markierung
  }
  if (req.method === 'POST' && url.pathname === '/api/markierung') {
    if (!vomEigenenRechner(req)) return json(403, { fehler: 'Speichern nur am eigenen Rechner (localhost).' });
    let d;
    try { d = JSON.parse(await leseBody(req, 3 * 1024 * 1024)); } catch { return json(400, { fehler: 'Ungültige Daten' }); }
    if (!sichererBildPfad(d.pfad) || !Number.isInteger(d.w) || !Number.isInteger(d.h) || typeof d.rle !== 'string' || !/^[0-4]:\d+(,[0-4]:\d+)*$/.test(d.rle)) {
      return json(400, { fehler: 'Ungültige Markierung' });
    }
    if (d.koerper !== undefined && (typeof d.koerper !== 'string' || !/^[01]:\d+(,[01]:\d+)*$/.test(d.koerper))) {
      return json(400, { fehler: 'Ungültiger Körperumriss' });
    }
    fs.mkdirSync(MARK_DIR, { recursive: true });
    const inhalt = { pfad: d.pfad, w: d.w, h: d.h, kante: d.kante, fertig: !!d.fertig, gespeichert: new Date().toISOString(), rle: d.rle };
    if (d.koerper) inhalt.koerper = d.koerper; // Körperumriss (1 = Körper), optional
    if (d.quelle === 'claude') inhalt.quelle = 'claude'; // von Claude vorgeschlagen, vom Team noch zu prüfen
    fs.writeFileSync(markDatei(d.pfad), JSON.stringify(inhalt));
    return json(200, { ok: true });
  }
  if (req.method === 'GET' && url.pathname === '/api/claude-polygone') {
    // Von Claude eingezeichnete Umrisse (liegen in daten/privat, nur am eigenen Rechner)
    if (!lokal) return json(403, { fehler: 'Nur am eigenen Rechner.' });
    try { return json(200, JSON.parse(fs.readFileSync(path.join(DATEN_DIR, 'privat', 'claude_polygone.json'), 'utf8'))); }
    catch { return json(404, { fehler: 'Keine Umrisse vorhanden' }); }
  }
  if (req.method === 'POST' && url.pathname === '/api/modell') {
    // Gelerntes Modell als public/modell.js speichern (nur vom eigenen Rechner)
    if (!lokal) return json(403, { fehler: 'Speichern nur am eigenen Rechner (localhost).' });
    let d;
    try { d = JSON.parse(await leseBody(req, 32 * 1024 * 1024)); } catch { return json(400, { fehler: 'Ungültige Daten' }); }
    const m = d && d.modell;
    const okWald = m && m.art === 'wald' && Array.isArray(m.baeume) && m.baeume.length;
    const okZwei = m && m.art === 'zweistufig' && Array.isArray(m.verbrannt) && m.verbrannt.length && Array.isArray(m.klassen) && m.klassen.length && Number.isFinite(m.schwelle);
    if (!okWald && !okZwei) return json(400, { fehler: 'Ungültiges Modell' });
    const kopf = String(d.info || '').split('\n').map((z) => '// ' + z.replace(/[^\x20-\x7EäöüÄÖÜß%→–·]/g, '')).join('\n');
    // ziel 'sam': Modell mit SAM-Merkmalen in eigene Datei (das bisherige Modell bleibt als Rückfall erhalten)
    const sam = d.ziel === 'sam';
    const inhalt = sam
      ? `// BurnLens · Gelerntes Modell MIT SAM-Merkmalen (SlimSAM, sam.js) für das Burn Depth Mapping (ENTWURF, nicht validiert)\n${kopf}\n// Zum Abschalten: die Zeile unten auskommentieren (dann gilt das bisherige Modell aus modell.js).\nMAPPING.modellSam = ${JSON.stringify(m)};\n`
      : `// BurnLens · Gelerntes Modell für das Burn Depth Mapping (ENTWURF, nicht validiert)\n${kopf}\n// Zum Abschalten: die Zeile unten auskommentieren (dann gelten nur die Farbregeln).\nMAPPING.modell = ${JSON.stringify(m)};\n`;
    fs.writeFileSync(path.join(PUBLIC_DIR, sam ? 'modell-sam.js' : 'modell.js'), inhalt);
    return json(200, { ok: true, bytes: inhalt.length });
  }
  if (req.method === 'GET' && url.pathname.startsWith('/daten/')) {
    const rel = decodeURIComponent(url.pathname.slice('/daten/'.length));
    const abs = sichererBildPfad(rel);
    if (!abs || (istPrivat(rel) && !lokal)) return json(404, { fehler: 'Nicht gefunden' });
    return fs.readFile(abs, (err, inhalt) => {
      if (err) return json(404, { fehler: 'Nicht gefunden' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(abs).toLowerCase()] || 'image/jpeg', 'Cache-Control': 'no-store' });
      res.end(inhalt);
    });
  }
  return json(405, { fehler: 'Nicht erlaubt' });
}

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

/* ================================================================
   KI-Segmentierung: Claude zeichnet Umrisse je Klasse (Burn Depth Mapping).
   Optional mit Beispielbildern des Teams (Foto + Markierung) als Muster und
   mit einer zweiten Runde, in der Claude die eigene Markierung prüft.
   Regeln: prompt/segmentierung.md, spec.md Abschnitt 3d.
   ================================================================ */
const SEG_PROMPT_DATEI = path.join(__dirname, 'prompt', 'segmentierung.md');
const SEG_KLASSEN = ['oberflaechlich', 'blasen', 'weisslich', 'drittgradig'];
const bildBlock = (dataUrl) => {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) throw Object.assign(new Error('Bild ungueltig'), { status: 400 });
  return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } };
};
function segModell() {
  const m = process.env.ANTHROPIC_MODEL_SEGMENTIERUNG || '';
  return m && !m.startsWith('hier-') ? m : modellName();
}
function bereinigeSegmentierung(roh) {
  if (!roh || typeof roh !== 'object') throw new Error('Format');
  const flaechen = (Array.isArray(roh.flaechen) ? roh.flaechen : []).slice(0, 30)
    .filter((f) => f && SEG_KLASSEN.includes(f.klasse) && Array.isArray(f.punkte))
    .map((f) => ({
      klasse: f.klasse,
      punkte: f.punkte.slice(0, 80)
        .filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
        .map(([x, y]) => [Math.max(0, Math.min(1000, Math.round(x))), Math.max(0, Math.min(1000, Math.round(y)))]),
    }))
    .filter((f) => f.punkte.length >= 3);
  const hinweise = (Array.isArray(roh.hinweise) ? roh.hinweise : []).filter((t) => typeof t === 'string').slice(0, 6).map((t) => t.slice(0, 300));
  return { beurteilbar: roh.beurteilbar !== false, flaechen, hinweise };
}
async function fragSegmentierung(e) {
  const system = fs.readFileSync(SEG_PROMPT_DATEI, 'utf8');
  const inhalt = [];
  const beispiele = Array.isArray(e.beispiele) ? e.beispiele.slice(0, 4) : [];
  beispiele.forEach((b, i) => {
    inhalt.push({ type: 'text', text: `Beispiel ${i + 1} vom Team: links das Foto, danach dieselbe Aufnahme mit der Markierung des Teams (Farben wie in der Legende im Systemprompt).` });
    inhalt.push(bildBlock(b.foto));
    inhalt.push(bildBlock(b.markierung));
  });
  if (beispiele.length) inhalt[inhalt.length - 1].cache_control = { type: 'ephemeral' }; // Beispiele zwischenspeichern
  inhalt.push({ type: 'text', text: 'Zu markierendes Foto:' });
  inhalt.push(bildBlock(e.bild));
  if (e.vorher && e.vorher.overlay) {
    inhalt.push({ type: 'text', text: 'Das ist dein erster Entwurf als Überlagerung auf demselben Foto. Prüfe ihn kritisch: Liegen die Ränder genau auf den Wundgrenzen? Fehlen Blasen, weißliche oder dunkle Bereiche? Ist gesunde Haut oder Hintergrund markiert? Gib die vollständig korrigierte Markierung zurück.' });
    inhalt.push(bildBlock(e.vorher.overlay));
    inhalt.push({ type: 'text', text: 'Erster Entwurf als JSON: ' + JSON.stringify({ flaechen: e.vorher.flaechen || [] }).slice(0, 20000) });
  }
  inhalt.push({ type: 'text', text: 'Antworte nur mit dem JSON-Objekt.' });
  const antwort = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: segModell(), max_tokens: 8000, system, messages: [{ role: 'user', content: inhalt }] }),
  });
  if (!antwort.ok) throw Object.assign(new Error('KI-Fehler'), { status: antwort.status });
  const daten = await antwort.json();
  const text = (daten.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  return { ...bereinigeSegmentierung(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))), modell: segModell(), nutzung: daten.usage };
}
async function segmentierung(req, res) {
  const antworte = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (!schluesselDa()) return antworte(503, { fehler: 'Kein API-Schlüssel hinterlegt. Bitte ANTHROPIC_API_KEY in der Datei .env eintragen und den Server neu starten.' });
  let e;
  try { e = JSON.parse(await leseBody(req, 40 * 1024 * 1024)); } catch { return antworte(400, { fehler: 'Die Anfrage war ungültig oder zu groß.' }); }
  for (let versuch = 0; versuch < 2; versuch++) {
    try { return antworte(200, await fragSegmentierung(e)); }
    catch (err) {
      if (err.status === 400) return antworte(400, { fehler: 'Ungültiges Bild.' });
      if (err.status === 401 || err.status === 403) return antworte(502, { fehler: 'Der API-Schlüssel wurde abgelehnt. Bitte in .env prüfen.' });
      if (err.status === 404) return antworte(502, { fehler: 'Das Modell wurde nicht gefunden. Bitte ANTHROPIC_MODEL in .env prüfen.' });
      if (err.status === 429) return antworte(502, { fehler: 'Zu viele Anfragen an die KI. Bitte kurz warten.' });
      if (versuch === 1) return antworte(502, { fehler: 'Die KI hat keine gültige Markierung geliefert. Bitte erneut versuchen.' });
    }
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'POST' && url.pathname === '/api/auswertung') return auswertung(req, res);
  if (req.method === 'POST' && url.pathname === '/api/segmentierung') return segmentierung(req, res);
  // SAM-Bildanalyse für Handys (gleiche Funktion wie online auf Vercel, public/api/sam.js)
  if (url.pathname === '/api/sam') {
    let sam;
    try { sam = require('./public/api/sam.js'); }
    catch { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('SAM-Server nicht verfügbar (in public/ einmal „npm install“ ausführen).'); }
    return sam(req, res);
  }
  if (url.pathname === '/api/testbilder' || url.pathname === '/api/markierung' || url.pathname === '/api/modell' || url.pathname === '/api/claude-polygone' || url.pathname.startsWith('/daten/')) {
    return markierWerkzeug(req, res, url);
  }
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

  // Nur Dateien innerhalb von public/ ausliefern (ohne Server-Code und Pakete)
  if (!datei.startsWith(PUBLIC_DIR + path.sep) || /^[\\/](api|node_modules|package)/.test(pfad)) {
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
      // Modelldateien (rund 29 MB) dürfen im Browser zwischengespeichert werden; alles andere nicht
      'Cache-Control': pfad.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : inhalt);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nBurnLens läuft (Prototyp – nur Testdaten).\n');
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
