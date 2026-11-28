// QR-Code ohne Zusatzpakete erzeugen (ISO/IEC 18004: Byte-Modus, Reed-Solomon, Maskenwahl), Versionen 1–10.
// Aufruf: node public/werkzeug/qr-erzeugen.js <Text/URL> <Zielordner> [Dateiname ohne Endung]
// Schreibt <Name>.svg und <Name>.png (PNG über zlib aus Node).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Fehlerkorrektur-Stufe Q (bis ~25 % Beschädigung lesbar). Tabellen je Version 1–10 (Index 0 unbenutzt).
const ECC_JE_BLOCK = [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24];
const BLOECKE = [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8];
const FORMAT_BITS_Q = 3;

function rohModule(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
const datenCodewoerter = (v) => Math.floor(rohModule(v) / 8) - ECC_JE_BLOCK[v] * BLOECKE[v];

// Galois-Feld GF(256), Polynom 0x11D
function gfMal(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; }
function rsDivisor(grad) {
  const r = new Array(grad).fill(0); r[grad - 1] = 1; let wurzel = 1;
  for (let i = 0; i < grad; i++) {
    for (let j = 0; j < r.length; j++) { r[j] = gfMal(r[j], wurzel); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
    wurzel = gfMal(wurzel, 0x02);
  }
  return r;
}
function rsRest(daten, divisor) {
  const r = divisor.map(() => 0);
  for (const b of daten) { const f = b ^ r.shift(); r.push(0); divisor.forEach((c, i) => { r[i] ^= gfMal(c, f); }); }
  return r;
}

function kodiere(text) {
  const bytes = [...Buffer.from(text, 'utf8')];
  let v = 1; while (v <= 10 && datenCodewoerter(v) * 8 < 4 + 8 + bytes.length * 8) v++;
  if (v > 10) throw new Error('Text zu lang');
  const kap = datenCodewoerter(v) * 8, bits = [];
  const schreib = (wert, n) => { for (let i = n - 1; i >= 0; i--) bits.push((wert >>> i) & 1); };
  schreib(0b0100, 4); schreib(bytes.length, 8); bytes.forEach((b) => schreib(b, 8));
  schreib(0, Math.min(4, kap - bits.length)); schreib(0, (8 - bits.length % 8) % 8);
  for (let pad = 0xec; bits.length < kap; pad ^= 0xec ^ 0x11) schreib(pad, 8);
  const daten = []; for (let i = 0; i < bits.length; i += 8) daten.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  // Blöcke mit Fehlerkorrektur, verschränkt
  const nBl = BLOECKE[v], eccLen = ECC_JE_BLOCK[v], roh = Math.floor(rohModule(v) / 8);
  const nKurz = nBl - roh % nBl, kurzLen = Math.floor(roh / nBl), div = rsDivisor(eccLen), bloecke = [];
  for (let i = 0, k = 0; i < nBl; i++) {
    const dat = daten.slice(k, k + kurzLen - eccLen + (i < nKurz ? 0 : 1)); k += dat.length;
    const ecc = rsRest(dat, div); if (i < nKurz) dat.push(null); bloecke.push(dat.concat(ecc));
  }
  const folge = [];
  for (let i = 0; i < bloecke[0].length; i++) bloecke.forEach((b) => { if (b[i] !== null) folge.push(b[i]); });

  // Matrix mit Funktionsmustern
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(false)), fkt = Array.from({ length: n }, () => new Array(n).fill(false));
  const setze = (x, y, dunkel) => { m[y][x] = dunkel; fkt[y][x] = true; };
  for (let i = 0; i < n; i++) { setze(6, i, i % 2 === 0); setze(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
    if (x >= 0 && x < n && y >= 0 && y < n) setze(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  const ausricht = [];
  if (v > 1) { const k = Math.floor(v / 7) + 2, schritt = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2; ausricht.push(6); for (let p = n - 7; ausricht.length < k; p -= schritt) ausricht.splice(1, 0, p); }
  ausricht.forEach((ax, i) => ausricht.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === ausricht.length - 1) || (i === ausricht.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setze(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const format = (maske) => {
    const d = (FORMAT_BITS_Q << 3) | maske; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = (i) => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) setze(8, i, bit(i));
    setze(8, 7, bit(6)); setze(8, 8, bit(7)); setze(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setze(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setze(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setze(8, n - 15 + i, bit(i));
    setze(8, n - 8, true);
  };
  format(0); // Platz reservieren
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const bt = ((b >>> i) & 1) === 1, a = n - 11 + i % 3, c = Math.floor(i / 3); setze(a, c, bt); setze(c, a, bt); } }

  // Daten im Zickzack eintragen
  let i = 0;
  for (let rechts = n - 1; rechts >= 1; rechts -= 2) {
    if (rechts === 6) rechts = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = rechts - j, hoch = ((rechts + 1) & 2) === 0, y = hoch ? n - 1 - vert : vert;
      if (!fkt[y][x] && i < folge.length * 8) { m[y][x] = ((folge[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }

  // Maske wählen (Strafpunkte nach Norm, vereinfacht: Läufe, 2×2-Blöcke, Finder-ähnliche Muster, Balance)
  const maskeFn = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
  const wende = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fkt[y][x] && maskeFn[k](x, y)) m[y][x] = !m[y][x]; };
  const strafe = () => {
    let s = 0;
    const lauf = (get) => { for (let a = 0; a < n; a++) { let farbe = null, len = 0; for (let b = 0; b < n; b++) { const c = get(a, b); if (c === farbe) { len++; if (len === 5) s += 3; else if (len > 5) s++; } else { farbe = c; len = 1; } } } };
    lauf((a, b) => m[a][b]); lauf((a, b) => m[b][a]);
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) s += 3; }
    const muster = [true, false, true, true, true, false, true, false, false, false, false], umk = muster.slice().reverse();
    const passt = (get, a, b, p) => p.every((w, k) => get(a, b + k) === w);
    for (let a = 0; a < n; a++) for (let b = 0; b + 11 <= n; b++) {
      const zeile = (r, c) => m[r][c], spalte = (r, c) => m[c][r];
      if (passt(zeile, a, b, muster) || passt(zeile, a, b, umk)) s += 40;
      if (passt(spalte, a, b, muster) || passt(spalte, a, b, umk)) s += 40;
    }
    let dunkel = 0; m.forEach((z) => z.forEach((c) => { if (c) dunkel++; }));
    s += Math.floor(Math.abs(dunkel * 20 - n * n * 10) / (n * n)) * 10;
    return s;
  };
  let beste = 0, besteStrafe = Infinity;
  for (let k = 0; k < 8; k++) { wende(k); format(k); const s = strafe(); if (s < besteStrafe) { beste = k; besteStrafe = s; } wende(k); }
  wende(beste); format(beste);
  return { matrix: m, version: v, maske: beste };
}

// PNG ohne Zusatzpakete
function png(matrix, rand, px, dunkel, hell) {
  const n = matrix.length, g = (n + 2 * rand) * px, zeilen = [];
  for (let y = 0; y < g; y++) {
    const z = Buffer.alloc(1 + g * 3); z[0] = 0;
    const my = Math.floor(y / px) - rand;
    for (let x = 0; x < g; x++) {
      const mx = Math.floor(x / px) - rand, d = my >= 0 && my < n && mx >= 0 && mx < n && matrix[my][mx];
      (d ? dunkel : hell).forEach((c, k) => { z[1 + x * 3 + k] = c; });
    }
    zeilen.push(z);
  }
  const crcTab = Array.from({ length: 256 }, (_, k) => { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTab[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const block = (typ, daten) => { const l = Buffer.alloc(4); l.writeUInt32BE(daten.length); const td = Buffer.concat([Buffer.from(typ), daten]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(g, 0); ihdr.writeUInt32BE(g, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), block('IHDR', ihdr), block('IDAT', zlib.deflateSync(Buffer.concat(zeilen))), block('IEND', Buffer.alloc(0))]);
}

function svg(matrix, rand, text) {
  const n = matrix.length, g = n + 2 * rand; let d = '';
  matrix.forEach((z, y) => z.forEach((c, x) => { if (c) d += `M${x + rand} ${y + rand}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g} ${g}" shape-rendering="crispEdges"><title>QR-Code: ${text}</title><rect width="${g}" height="${g}" fill="#ffffff"/><path fill="#13233a" d="${d}"/></svg>\n`;
}

if (require.main === module) {
  const [text, ziel, name = 'qr'] = process.argv.slice(2);
  if (!text || !ziel) { console.error('Aufruf: node qr-erzeugen.js <Text> <Zielordner> [Name]'); process.exit(1); }
  const { matrix, version, maske } = kodiere(text);
  fs.mkdirSync(ziel, { recursive: true });
  fs.writeFileSync(path.join(ziel, name + '.svg'), svg(matrix, 4, text));
  fs.writeFileSync(path.join(ziel, name + '.png'), png(matrix, 4, 16, [0x13, 0x23, 0x3a], [0xff, 0xff, 0xff]));
  console.log(`QR-Code für ${text}: Version ${version} (${matrix.length}×${matrix.length} Module), Maske ${maske}, Stufe Q`);
}
module.exports = { kodiere, svg, png };
