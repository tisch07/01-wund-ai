// Vercel-Funktion POST /api/sam: SAM-Einbettung für ein verkleinertes Foto (siehe _sam-kern.js).
// Nichts wird gespeichert oder geloggt.
const { einbettung } = require('./_sam-kern.js');

const MAX_BYTES = 4 + 1024 * 1024 * 3;

function lies(req) {
  return new Promise((ok, fehler) => {
    const teile = []; let laenge = 0;
    req.on('data', (t) => { laenge += t.length; if (laenge > MAX_BYTES) { fehler(new Error('zu groß')); req.destroy(); } else teile.push(t); });
    req.on('end', () => ok(Buffer.concat(teile)));
    req.on('error', fehler);
  });
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('Nur POST'); }
  try {
    const puffer = Buffer.isBuffer(req.body) ? req.body : await lies(req);
    const { daten, dims } = await einbettung(puffer);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Sam-Form', dims.join('x'));
    res.end(daten);
  } catch (e) {
    res.statusCode = 400;
    res.end('SAM fehlgeschlagen: ' + (e && e.message ? e.message : 'unbekannt'));
  }
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
