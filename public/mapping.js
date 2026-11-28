// BurnLens · Burn Depth Mapping (wird von index.html und markieren.html genutzt)
// Regeln: spec.md, Abschnitt 3d. ENTWURF, nicht validiert.

/* ================================================================
   Burn Depth Mapping: Markierung im Foto aus Pixeln und Farbunterschieden
   (spec.md, Abschnitt 3d, ENTWURF). Alle Schwellen vorläufig, nicht validiert.
   ================================================================ */
const MAPPING = {
  modell: null,      // gelernter Entscheidungsbaum, wird von modell.js gesetzt
  // Körpermaske: nur Haut/Extremitäten/Rumpf werden ausgewertet (Hintergrund nie)
  koerper: {
    crMin: 133, crMax: 192, cbMin: 70, cbMax: 130, // Hautbereich in YCrCb (für Rötung nach oben erweitert)
    minSaettigung: 8, tonMin: -25, tonMax: 70,      // Lab: Mindestsättigung und Farbton der Haut
    minFlaeche: 0.02, grossOhneWunde: 0.15,         // Körperflächen ohne Wunde nur, wenn groß (Anteil am Bild)
  },
  kante: 360,        // Auswertung auf verkleinertem Bild
  randAnteil: 0.08,  // Bildrand als Bezug für gesunde Haut
  klassen: [
    { id: 'oberflaechlich', name: 'Oberflächlich (Grad 1): gerötet, Haut intakt, keine Blasen', farbe: [143, 184, 232] },
    { id: 'blasen',         name: 'Grad 2, Blasen: Wundgrund nicht beurteilbar, 2a und 2b nicht sicher unterscheidbar', farbe: [47, 117, 194] },
    { id: 'weisslich',      name: 'Weißlich: dringend klinisch beurteilen (Rekapillarisierungszeit)', farbe: [190, 140, 230] },
    { id: 'drittgradig',    name: 'Imponiert drittgradig (Grad 3)', farbe: [11, 47, 92] },
  ],
  schwellen: {
    farbabstand: 14,     // Lab-Abstand zur gesunden Haut, ab dem ein Pixel als verändert gilt
    farbabstandGlanz: 6, // kleinerer Abstand im Umkreis von Glanzpunkten
    dunkelAbsolut: 42,   // L darunter = sehr dunkel
    dunkelRelativ: 30,   // oder so viel dunkler als die gesunde Haut
    weisslichHeller: 8,  // L mindestens so viel heller als die Haut ...
    weisslichBlasser: 6, // ... und Farbsättigung mindestens so viel geringer (blasser)
    roetung: 6,          // a mindestens so viel größer als die Haut ...
    roetungFarbton: 10,  // ... und Farbton mindestens so viele Grad röter = gerötet (Schatten: meist < 10°)
    hautMinL: 35,        // dunklere Pixel gelten nicht als Haut (Hintergrund)
    hautMaxTon: 72,      // gelbere Farbtöne (Grad) gelten nicht als Haut (beige Wände, Holz)
    bezugTonBreite: 15,  // Bezug nur aus Hautpixeln, deren Farbton so nah am Median liegt
    bezugRotQuantil: 0.4, // gesunde Haut = die 40 % am wenigsten roten Hautpixel (und eher hell)
    glanzUmgebung: 0.017, // Umgebung für den Glanzvergleich (Anteil der längeren Bildkante)
    glanzKontrast: 10,   // Glanzpunkt: mindestens so viel heller als die Umgebung ...
    glanzEntsaettigung: 6, // ... und so viel farbloser
    glanzUmgebungRoeter: 3, // ... und die Umgebung im Mittel so viel röter (a) als gesunde Haut
    blasenGelbTon: 8,    // Blasenflüssigkeit: Farbton mindestens so viele Grad gelber als gesunde Haut ...
    blasenGelbSaettigung: 22, // ... und Farbsättigung so viel kräftiger (orange Haut liegt meist darunter)
    dunkelNaheWunde: 3,  // dunkle Fläche muss so nah (Pixel) an anderen Wundbereichen liegen
    glanzMaxFlaeche: 0.004, // größere helle Flächen zählen nicht als Glanzpunkt
    glanzRadius: 0.04,   // Rückfall-Kreis um Glanzpunkte
    blaseMaxFaktor: 2.5, // Blase wächst höchstens so weit (x Rückfall-Radius) von den Glanzpunkten
    blaseTonUnterschied: 2, // Mindestunterschied im Farbton (Grad) Blasendecke vs. Umgebung  // Umkreis um Glanzpunkte (Anteil der längeren Bildkante)
    minFlaeche: 0.003,   // kleinere Flächen werden entfernt (Anteil der Bildfläche)
    minMarkiert: 0.015,  // weniger markierte Fläche = nichts abgrenzbar
    aussageAnteil: 0.02, // Anteil der markierten Fläche, ab dem der Satz erscheint
  },
  saetze: {
    weisslich: 'Weißlich imponierende Bereiche sollten dringend klinisch beurteilt werden (Rekapillarisierungszeit).',
    blasen: 'Wo Blasen sichtbar sind, ist der Wundgrund auf dem Foto nicht beurteilbar. Eine sichere Unterscheidung zwischen Grad 2a und 2b ist nicht möglich.',
  },
};

function rgbZuLab(r, g, b) {
  const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const R = f(r), G = f(g), B = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const fx = t(X), fy = t(Y), fz = t(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function median(a) { const s = Float32Array.from(a).sort(); return s[Math.floor(s.length / 2)]; }

function weichzeichnen(feld, w, h) { // 3x3-Mittelwert
  const aus = new Float32Array(feld.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h) { s += feld[yy * w + xx]; n++; }
    }
    aus[y * w + x] = s / n;
  }
  return aus;
}

function mehrheitsfilter(kl, w, h) { // 5x5, Werte 0..4
  const aus = new Uint8Array(kl.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const z = [0, 0, 0, 0, 0];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h) z[kl[yy * w + xx]]++;
    }
    let best = 0; for (let k = 1; k < 5; k++) if (z[k] > z[best]) best = k;
    aus[y * w + x] = best;
  }
  return aus;
}

function kleineFlaechenEntfernen(kl, w, h, minPx) { return flaechenFiltern(kl, w, h, (g) => g >= minPx); }

// Behält nur zusammenhängende Flächen, für die behalte(größe, berührtRand, wert) wahr ist.
function flaechenFiltern(kl, w, h, behalte) {
  const gesehen = new Uint8Array(kl.length), stapel = [];
  for (let s = 0; s < kl.length; s++) {
    if (gesehen[s] || kl[s] === 0) continue;
    const wert = kl[s], teile = [];
    let rand = false;
    stapel.push(s); gesehen[s] = 1;
    while (stapel.length) {
      const i = stapel.pop(); teile.push(i);
      const x = i % w, y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) rand = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
        const j = yy * w + xx;
        if (!gesehen[j] && kl[j] === wert) { gesehen[j] = 1; stapel.push(j); }
      }
    }
    if (!behalte(teile.length, rand, wert, teile)) for (const i of teile) kl[i] = 0;
  }
  return kl;
}

// Abstand (in Schritten) jedes Pixels zum nächsten Pixel einer Maske, bis maxD.
function abstandZu(maske, w, h, maxD) {
  const n = w * h, dist = new Int16Array(n).fill(-1), q = new Int32Array(n);
  let kopf = 0, ende = 0;
  for (let i = 0; i < n; i++) if (maske[i]) { dist[i] = 0; q[ende++] = i; }
  while (kopf < ende) {
    const i = q[kopf++]; if (dist[i] >= maxD) continue;
    const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
      const j = yy * w + xx;
      if (dist[j] < 0) { dist[j] = dist[i] + 1; q[ende++] = j; }
    }
  }
  return dist;
}

function blasenFlaeche(glanz, L, A, B, haut, w, h, gr, S) {
  const n = w * h, zone = new Uint8Array(n);
  const ton = (i) => Math.atan2(B[i], A[i]) * 180 / Math.PI;
  const maxR = Math.round(gr * S.blaseMaxFaktor);
  const dist = abstandZu(glanz, w, h, maxR + gr * 2);
  // Farbton der Blasendecke (dicht an den Glanzpunkten) und der Umgebung (weiter weg)
  const innen = [], aussen = [];
  for (let i = 0; i < n; i++) {
    if (!haut[i] || dist[i] < 0) continue;
    if (dist[i] >= 1 && dist[i] <= Math.max(2, Math.round(gr / 2))) innen.push(ton(i));
    else if (dist[i] >= maxR && dist[i] <= maxR + gr * 2) aussen.push(ton(i));
  }
  const kreis = () => { // Rückfall: Kreis um die Glanzpunkte
    for (let i = 0; i < n; i++) if (dist[i] >= 0 && dist[i] <= gr) zone[i] = 1;
    return zone;
  };
  if (innen.length < 5 || aussen.length < 5) return kreis();
  const tInnen = median(innen), tAussen = median(aussen);
  if (Math.abs(tInnen - tAussen) < S.blaseTonUnterschied) return kreis();
  const grenze = (tInnen + tAussen) / 2, richtung = Math.sign(tInnen - tAussen);
  // Von den Glanzpunkten aus über passende Pixel wachsen
  const q = []; for (let i = 0; i < n; i++) if (glanz[i]) { zone[i] = 1; q.push(i); }
  while (q.length) {
    const i = q.pop(); const x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
      const j = yy * w + xx;
      if (zone[j] || dist[j] < 0 || dist[j] > maxR || !haut[j]) continue;
      if ((ton(j) - grenze) * richtung > 0) { zone[j] = 1; q.push(j); }
    }
  }
  // Löcher schließen / Ränder glätten
  const glatt = mehrheitsfilter(zone, w, h);
  for (let i = 0; i < n; i++) zone[i] = glatt[i] || glanz[i] ? 1 : 0;
  return zone;
}

function ladeBild(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Bildfehler'));
    img.onload = () => resolve(img);
    img.src = dataUrl;
  });
}

// Größe, in der ausgewertet wird (auch die Größe der Markierungen im Markier-Werkzeug)
function mappingGroesse(img) {
  const f = Math.min(1, MAPPING.kante / Math.max(img.width, img.height));
  return { w: Math.max(8, Math.round(img.width * f)), h: Math.max(8, Math.round(img.height * f)) };
}

/* ---------- Wo das Bildmodell SAM rechnet ----------
   SAM braucht beim Rechnen rund 1,6 GB Arbeitsspeicher. Am Laptop rechnet der Browser selbst (sam.js),
   das Foto bleibt auf dem Gerät. Handys und Tablets schaffen das nicht (der Browser lädt die Seite neu).
   Deshalb schicken sie ein verkleinertes Bild an die Server-Funktion /api/sam (public/api/sam.js), die mit
   demselben Modell rechnet und nur die Bildbeschreibung zurückgibt. Das Bild wird dort nicht gespeichert
   und nicht geloggt. Die Entscheidungswälder (modell-sam.js) laufen danach wieder auf dem Handy.
   Adresse mit ?sam=0: ohne SAM · ?sam=1: SAM im Browser · ?sam=server: SAM auf dem Server.
   Absturz-Schutz: Vor der SAM-Rechnung im Browser wird eine Markierung im Sitzungsspeicher gesetzt und danach
   gelöscht. Steht sie beim nächsten Laden noch da, ist die Seite dabei abgestürzt → für den Rest der
   Sitzung rechnet der Server. Gespeichert wird nur diese Markierung, kein Foto und keine Eingabe. */
const SAM_SPEICHER = { laeuft: 'burnlens-sam-laeuft', aus: 'burnlens-sam-aus' };
const sitzung = {
  lies(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  setze(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ohne Speicher: kein Schutz, aber kein Fehler */ } },
  loesche(k) { try { sessionStorage.removeItem(k); } catch { /* egal */ } },
};
// Beim Laden: lief SAM beim letzten Mal noch, als die Seite verschwand? Dann war es ein Absturz.
if (sitzung.lies(SAM_SPEICHER.laeuft)) { sitzung.loesche(SAM_SPEICHER.laeuft); sitzung.setze(SAM_SPEICHER.aus, 'absturz'); }

function istMobilgeraet() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPadOS meldet sich als Mac
}
// 'geraet' = im Browser, 'server' = Server-Funktion, '' = ohne SAM
function samOrt() {
  const p = new URLSearchParams(location.search).get('sam');
  if (p === '0') return '';
  if (p === 'server') return 'server';
  if (sitzung.lies(SAM_SPEICHER.aus)) return 'server';
  if (p === '1') return 'geraet';
  return istMobilgeraet() ? 'server' : 'geraet';
}
function samErlaubt() { return samOrt() !== ''; }
function samGrund() {
  if (samOrt() !== 'server') return '';
  return sitzung.lies(SAM_SPEICHER.aus) === 'absturz'
    ? 'Die SAM-Bildanalyse lief nach einem Speicherproblem auf dem Server (Bild nicht gespeichert).'
    : 'Die SAM-Bildanalyse lief auf dem Server, weil Handys dafür zu wenig Arbeitsspeicher haben. Das verkleinerte Bild wird dort nicht gespeichert.';
}

// SAM über die Server-Funktion: gleiche Rückgabe wie window.SAM.einbettung in sam.js
const SAM_SERVER = {
  seite: 1024,
  async einbettung(bild) {
    const bw = bild.naturalWidth || bild.width, bh = bild.naturalHeight || bild.height;
    const f = this.seite / Math.max(bw, bh);                     // wie der SamProcessor: längere Seite = 1024
    const w = Math.min(this.seite, Math.round(bw * f)), h = Math.min(this.seite, Math.round(bh * f));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bild, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    const koerper = new Uint8Array(4 + w * h * 3);
    koerper[0] = w & 255; koerper[1] = w >> 8; koerper[2] = h & 255; koerper[3] = h >> 8;
    for (let i = 0, j = 4; i < px.length; i += 4, j += 3) { koerper[j] = px[i]; koerper[j + 1] = px[i + 1]; koerper[j + 2] = px[i + 2]; }
    const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), 90000);
    let antwort;
    try {
      antwort = await fetch('api/sam', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: koerper, signal: abbruch.signal, cache: 'no-store' });
    } finally { clearTimeout(uhr); }
    if (!antwort.ok) throw new Error('Server ' + antwort.status);
    const form = (antwort.headers.get('X-Sam-Form') || '1x256x64x64').split('x').map(Number);
    const roh = new Uint16Array(await antwort.arrayBuffer());
    if (roh.length !== form[1] * form[2] * form[3]) throw new Error('Antwort unvollständig');
    const daten = new Float32Array(roh.length);
    for (let i = 0; i < roh.length; i++) {                     // 16-Bit-Gleitkomma → Zahl
      const v = roh[i], e = (v >> 10) & 31, m = v & 1023;
      const z = e === 0 ? m * 5.960464477539063e-8 : (1 + m / 1024) * Math.pow(2, e - 15);
      daten[i] = v & 0x8000 ? -z : z;
    }
    return { daten, kanaele: form[1], raster: form[2], skala: w / bw, breite: bw, hoehe: bh };
  },
};

// Mit vortrainiertem Segmentierungsmodell (SlimSAM), wenn erlaubt und geladen; sonst wie bisher.
async function berechneMapping(dataUrl) {
  const img = await ladeBild(dataUrl);
  const ort = samOrt();
  // Ohne Internet kann der Server nicht rechnen: sofort ohne SAM (statt auf eine Zeitüberschreitung zu warten)
  if (ort === 'server' && navigator.onLine === false) { const m = analysiereBild(img); m.samFehler = true; return m; }
  if (MAPPING.modellSam && ort && (ort === 'server' || window.SAM)) {
    if (ort === 'geraet') sitzung.setze(SAM_SPEICHER.laeuft, '1');
    try {
      const einbettung = await (ort === 'server' ? SAM_SERVER : window.SAM).einbettung(img);
      const m = analysiereBild(img, MAPPING.schwellen, true, { einbettung });
      m.mitSam = true; m.samOrt = ort;
      return m;
    } catch (e) { console.warn('SAM nicht verfügbar, Auswertung ohne SAM:', e && e.message); }
    finally { if (ort === 'geraet') sitzung.loesche(SAM_SPEICHER.laeuft); }
    const m = analysiereBild(img); m.samFehler = true; return m;
  }
  return analysiereBild(img);
}

// Körperumriss mit dem Masken-Teil von SAM nachzeichnen: sichere Körper- und Hintergrund-Teilflächen
// (laut Körpermodell) werden als Punkte übergeben; von den drei SAM-Vorschlägen gilt der, der am besten
// zum Körpermodell passt. Passt keiner ausreichend, bleibt die Maske des Körpermodells.
async function koerperMitSam(r, einbettung, modell, { anzahl = 6, sicher = 0.85, minPassung = 0.6 } = {}) {
  const { lab, anzahl: nSp, X } = r.regionen, w = r.w, h = r.h, n = w * h;
  const p = X.map((v) => waldAnteil(modell.koerper, v, 1));
  const cx = new Float64Array(nSp), cy = new Float64Array(nSp), z = new Float64Array(nSp);
  for (let i = 0; i < n; i++) { const k = lab[i], x = i % w; cx[k] += x; cy[k] += (i - x) / w; z[k]++; }
  const zentren = (bed) => [...Array(nSp).keys()].filter((k) => z[k] > 0 && bed(k)).map((k) => [cx[k] / z[k], cy[k] / z[k], k]);
  // möglichst weit verteilte Punkte wählen (immer den, der am weitesten von den bisher gewählten liegt)
  const verteilt = (kand, m) => {
    if (!kand.length) return [];
    kand.sort((a, b) => z[b[2]] - z[a[2]]);
    const wahl = [kand[0]];
    while (wahl.length < Math.min(m, kand.length)) {
      let best = null, bestD = -1;
      for (const c of kand) { const d = Math.min(...wahl.map((q) => Math.hypot(c[0] - q[0], c[1] - q[1]))); if (d > bestD) { bestD = d; best = c; } }
      wahl.push(best);
    }
    return wahl;
  };
  const pos = verteilt(zentren((k) => p[k] >= sicher), anzahl), neg = verteilt(zentren((k) => p[k] <= 1 - sicher), anzahl);
  if (!pos.length) return null;
  const vorschlaege = await window.SAM.masken(einbettung, pos.map(([x, y]) => [x, y, 1]).concat(neg.map(([x, y]) => [x, y, 0])), w, h);
  let best = null;
  for (const v of vorschlaege) {
    let s = 0, u = 0; for (let i = 0; i < n; i++) { const a = v.maske[i], b = r.koerper[i]; if (a && b) s++; if (a || b) u++; }
    const passung = u ? s / u : 0;
    if (!best || passung > best.passung) best = { maske: v.maske, passung };
  }
  return best && best.passung >= minPassung ? best.maske : null;
}

// Verdichtung der SAM-Merkmale: (v − Mittelwert) · Hauptkomponenten
function samProjektion(pca, v) {
  return pca.komponenten.map((c) => {
    let s = 0; for (let i = 0; i < c.length; i++) s += (v[i] - pca.mittel[i]) * c[i];
    return Math.round(s * 1000) / 1000;
  });
}
// Hauptkomponenten lernen (Potenzmethode mit Deflation) aus einer Liste von Vektoren
function lernePca(vektoren, anzahl) {
  const d = vektoren[0].length, n = vektoren.length, mittel = new Float64Array(d);
  for (const v of vektoren) for (let i = 0; i < d; i++) mittel[i] += v[i] / n;
  const C = Array.from({ length: d }, () => new Float64Array(d));
  for (const v of vektoren) {
    const z = v.map((x, i) => x - mittel[i]);
    for (let i = 0; i < d; i++) { const zi = z[i]; if (!zi) continue; const Ci = C[i]; for (let j = 0; j < d; j++) Ci[j] += zi * z[j]; }
  }
  const komponenten = [];
  for (let k = 0; k < anzahl; k++) {
    let b = Array.from({ length: d }, () => Math.random() - 0.5);
    for (let it = 0; it < 60; it++) {
      const nb = new Array(d).fill(0);
      for (let i = 0; i < d; i++) { let s = 0; const Ci = C[i]; for (let j = 0; j < d; j++) s += Ci[j] * b[j]; nb[i] = s; }
      const norm = Math.hypot(...nb) || 1; b = nb.map((x) => x / norm);
    }
    let lam = 0; for (let i = 0; i < d; i++) { let s = 0; for (let j = 0; j < d; j++) s += C[i][j] * b[j]; lam += b[i] * s; }
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) C[i][j] -= lam * b[i] * b[j];
    komponenten.push(b.map((x) => Math.round(x * 1e5) / 1e5));
  }
  return { mittel: Array.from(mittel, (x) => Math.round(x * 1e4) / 1e4), komponenten };
}

// Mittelwert der SAM-Einbettung (256 Zahlen) je Teilfläche.
// Pixel (x, y) der Auswertungsgröße w × h → Feld im 64 × 64-Raster der SAM-Eingabe (16 px je Feld).
function samMerkmale(sp, w, h, e) {
  const { lab, anzahl } = sp, K = e.kanaele, R = e.raster, flaeche = R * R;
  const feldBreite = 1024 / R;
  const fx = new Int32Array(w), fy = new Int32Array(h);
  for (let x = 0; x < w; x++) fx[x] = Math.min(R - 1, Math.floor(((x + 0.5) * e.breite / w) * e.skala / feldBreite));
  for (let y = 0; y < h; y++) fy[y] = Math.min(R - 1, Math.floor(((y + 0.5) * e.hoehe / h) * e.skala / feldBreite));
  // je Teilfläche zählen, wie oft jedes Rasterfeld vorkommt, dann gewichtet mitteln
  const zaehl = Array.from({ length: anzahl }, () => new Map());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = lab[y * w + x], f = fy[y] * R + fx[x], z = zaehl[k];
    z.set(f, (z.get(f) || 0) + 1);
  }
  return zaehl.map((z) => {
    const v = new Array(K).fill(0); let n = 0;
    for (const [f, c] of z) { n += c; for (let ch = 0; ch < K; ch++) v[ch] += e.daten[ch * flaeche + f] * c; }
    for (let ch = 0; ch < K; ch++) v[ch] = Math.round(v[ch] / Math.max(1, n) * 1000) / 1000;
    return v;
  });
}

/* ================================================================
   Gelerntes Modell (Entscheidungsbaum je Pixel), trainiert an den
   Team-Markierungen in daten/markierungen/. Steht in modell.js.
   Ohne Modell gelten die festen Regeln unten.
   ================================================================ */
const MERKMALE = ['L', 'a', 'b', 'Farbton', 'Sättigung', 'dL', 'da', 'Farbton röter', 'Sättigung mehr',
  'Glanzzone', 'Haut', 'Helligkeit vs. Umgebung', 'Umgebung röter', 'Regel-Klasse', 'Haut-L', 'Haut-a'];

function baumKlasse(knoten, m) {
  let k = knoten;
  while (k.f !== undefined) k = m[k.f] <= k.t ? k.l : k.r;
  return k.k;
}

// Entscheidungsbaum lernen (CART, Gini). X: Array von Merkmalsvektoren, y: Klassen, g: Gewichte.
function lerneBaum(X, y, g, { tiefe = 9, minBlatt = 40, stufen = 24, mtry = 0, idx0 = null, erlaubt = null } = {}) {
  // erlaubt: nur diese Merkmale (Indizes) verwenden
  const alle = erlaubt || [...Array(X[0].length).keys()], nf = alle.length;
  // mtry > 0: an jedem Knoten nur eine zufällige Auswahl an Merkmalen prüfen (für den Entscheidungswald)
  const merkmalAuswahl = () => {
    if (!mtry || mtry >= nf) return alle.slice();
    const a = alle.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, mtry);
  };
  const blatt = (idx) => {
    const s = [0, 0, 0, 0, 0]; for (const i of idx) s[y[i]] += g[i];
    let k = 0; for (let c = 1; c < 5; c++) if (s[c] > s[k]) k = c;
    return { k };
  };
  const gini = (s, t) => { if (t <= 0) return 0; let q = 1; for (const v of s) q -= (v / t) * (v / t); return q; };
  const bau = (idx, d) => {
    if (d >= tiefe || idx.length < 2 * minBlatt) return blatt(idx);
    const ges = [0, 0, 0, 0, 0]; let tg = 0; for (const i of idx) { ges[y[i]] += g[i]; tg += g[i]; }
    if (Math.max(...ges) / tg > 0.995) return blatt(idx);
    let best = null; const basis = gini(ges, tg);
    for (const f of merkmalAuswahl()) {
      const werte = idx.map((i) => X[i][f]).sort((a, b) => a - b);
      const kand = new Set(); for (let s = 1; s < stufen; s++) kand.add(werte[Math.floor(werte.length * s / stufen)]);
      for (const t of kand) {
        const li = [0, 0, 0, 0, 0]; let tl = 0, nl = 0;
        for (const i of idx) if (X[i][f] <= t) { li[y[i]] += g[i]; tl += g[i]; nl++; }
        if (nl < minBlatt || idx.length - nl < minBlatt) continue;
        const re = ges.map((v, c) => v - li[c]), tr = tg - tl;
        const gewinn = basis - (tl / tg) * gini(li, tl) - (tr / tg) * gini(re, tr);
        if (!best || gewinn > best.gewinn) best = { f, t, gewinn };
      }
    }
    if (!best || best.gewinn < 1e-4) return blatt(idx);
    const L = [], R = []; for (const i of idx) (X[i][best.f] <= best.t ? L : R).push(i);
    return { f: best.f, t: Math.round(best.t * 1000) / 1000, l: bau(L, d + 1), r: bau(R, d + 1) };
  };
  return bau(idx0 || X.map((_, i) => i), 0);
}

// Entscheidungswald: viele Bäume auf zufälligen Stichproben und Merkmalsauswahlen, Mehrheitsentscheid
function lerneWald(X, y, g, { baeume = 25, tiefe = 10, minBlatt = 8, stufen = 16, mtry = 0, erlaubt = null } = {}) {
  const n = X.length, m = mtry || Math.max(2, Math.round(Math.sqrt(erlaubt ? erlaubt.length : X[0].length)));
  const wald = [];
  for (let t = 0; t < baeume; t++) {
    const idx = Array.from({ length: n }, () => Math.floor(Math.random() * n)); // Bootstrap
    wald.push(lerneBaum(X, y, g, { tiefe, minBlatt, stufen, mtry: m, idx0: idx, erlaubt }));
  }
  return wald;
}
function waldKlasse(wald, v) {
  const s = [0, 0, 0, 0, 0];
  for (const baum of wald) s[baumKlasse(baum, v)]++;
  return s.indexOf(Math.max(...s));
}

/* ---------- Superpixel (SLIC): Bild in farblich einheitliche Teilflächen zerlegen ---------- */
function superpixel(L, A, B, w, h, anzahl = 400, kompakt = 12) {
  const n = w * h, S = Math.max(4, Math.round(Math.sqrt(n / anzahl)));
  const zentren = [];
  for (let y = Math.floor(S / 2); y < h; y += S) for (let x = Math.floor(S / 2); x < w; x += S) {
    const i = y * w + x; zentren.push([L[i], A[i], B[i], x, y]);
  }
  const lab = new Int32Array(n).fill(-1), dist = new Float32Array(n);
  const m2 = (kompakt / S) ** 2;
  for (let iter = 0; iter < 6; iter++) {
    dist.fill(Infinity);
    zentren.forEach(([l, a, b, cx, cy], k) => {
      const x0 = Math.max(0, Math.round(cx - 2 * S)), x1 = Math.min(w, Math.round(cx + 2 * S));
      const y0 = Math.max(0, Math.round(cy - 2 * S)), y1 = Math.min(h, Math.round(cy + 2 * S));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * w + x;
        const d = (L[i] - l) ** 2 + (A[i] - a) ** 2 + (B[i] - b) ** 2 + ((x - cx) ** 2 + (y - cy) ** 2) * m2;
        if (d < dist[i]) { dist[i] = d; lab[i] = k; }
      }
    });
    const summe = zentren.map(() => [0, 0, 0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      const k = lab[i]; if (k < 0) continue;
      const s = summe[k], x = i % w; s[0] += L[i]; s[1] += A[i]; s[2] += B[i]; s[3] += x; s[4] += (i - x) / w; s[5]++;
    }
    summe.forEach((s, k) => { if (s[5]) zentren[k] = [s[0] / s[5], s[1] / s[5], s[2] / s[5], s[3] / s[5], s[4] / s[5]]; });
  }
  // Zusammenhängende Teilflächen neu nummerieren, sehr kleine an den Nachbarn hängen
  const neu = new Int32Array(n).fill(-1), minGr = Math.max(4, Math.round(S * S / 4));
  let anzahlNeu = 0;
  for (let s = 0; s < n; s++) {
    if (neu[s] >= 0) continue;
    const alt = lab[s], teile = [s], st = [s]; neu[s] = anzahlNeu;
    let nachbar = -1;
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
        const j = yy * w + xx;
        if (neu[j] < 0 && lab[j] === alt) { neu[j] = anzahlNeu; st.push(j); teile.push(j); }
        else if (neu[j] >= 0 && neu[j] !== anzahlNeu) nachbar = neu[j];
      }
    }
    if (teile.length < minGr && nachbar >= 0) for (const i of teile) neu[i] = nachbar;
    else anzahlNeu++;
  }
  return { lab: neu, anzahl: anzahlNeu };
}

// Merkmale je Teilfläche (aus den Pixelmerkmalen und der Nachbarschaft)
const REGION_MERKMALE = ['L', 'a', 'b', 'Farbton', 'Sättigung', 'dL', 'da', 'Farbton röter', 'Sättigung mehr', 'Glanzzone', 'Haut',
  'Helligkeit vs. Umgebung', 'Umgebung röter', 'Streuung L', 'Streuung a', 'Glanzpunkte', 'Regel Grad 1', 'Regel Blasen',
  'Regel weißlich', 'Regel drittgradig', 'Größe', 'am Rand', 'Abstand zur Mitte', 'Nachbarn heller', 'Nachbarn röter',
  'Nachbarn Farbton', 'Haut-L', 'Haut-a'];
function regionMerkmale(sp, merkmale, regelKl, glanz, w, h) {
  const { lab, anzahl } = sp, n = w * h;
  const sum = Array.from({ length: anzahl }, () => new Float64Array(13)), sq = Array.from({ length: anzahl }, () => [0, 0]);
  const zahl = new Int32Array(anzahl), gl = new Int32Array(anzahl), regel = Array.from({ length: anzahl }, () => [0, 0, 0, 0, 0]);
  const rand = new Uint8Array(anzahl), cx = new Float64Array(anzahl), cy = new Float64Array(anzahl);
  const nach = Array.from({ length: anzahl }, () => new Set());
  for (let i = 0; i < n; i++) {
    const k = lab[i], m = merkmale[i], x = i % w, y = (i - x) / w;
    for (let f = 0; f < 13; f++) sum[k][f] += m[f];
    sq[k][0] += m[0] * m[0]; sq[k][1] += m[1] * m[1];
    zahl[k]++; gl[k] += glanz[i]; regel[k][regelKl[i]]++; cx[k] += x; cy[k] += y;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) rand[k] = 1;
    if (x + 1 < w && lab[i + 1] !== k) { nach[k].add(lab[i + 1]); nach[lab[i + 1]].add(k); }
    if (y + 1 < h && lab[i + w] !== k) { nach[k].add(lab[i + w]); nach[lab[i + w]].add(k); }
  }
  const mittel = sum.map((s, k) => Array.from(s, (v) => v / Math.max(1, zahl[k])));
  const Lr = merkmale[0][14], Ar = merkmale[0][15];
  return mittel.map((mw, k) => {
    const z = Math.max(1, zahl[k]);
    const sdL = Math.sqrt(Math.max(0, sq[k][0] / z - mw[0] ** 2)), sdA = Math.sqrt(Math.max(0, sq[k][1] / z - mw[1] ** 2));
    const nb = [...nach[k]];
    const nbMittel = (f) => (nb.length ? nb.reduce((a, j) => a + mittel[j][f], 0) / nb.length : mw[f]);
    return [...mw, sdL, sdA, gl[k] / z, regel[k][1] / z, regel[k][2] / z, regel[k][3] / z, regel[k][4] / z,
      z / n, rand[k], Math.hypot(cx[k] / z / w - 0.5, cy[k] / z / h - 0.5),
      nbMittel(0) - mw[0], nbMittel(1) - mw[1], nbMittel(3) - mw[3], Lr, Ar];
  });
}

// Wertet ein geladenes Bild aus. schwellen kann zum Kalibrieren ersetzt werden.
// optionen.modell: Entscheidungsbaum (Standard: MAPPING.modell, null = nur Regeln)
// optionen.merkmale: true = Merkmale je Pixel mit zurückgeben (zum Lernen)
function analysiereBild(img, schwellen = MAPPING.schwellen, mitOverlay = true, optionen = {}) {
      // Modell mit SAM-Merkmalen nur, wenn die SAM-Einbettung vorliegt (sonst fehlen ihm Merkmale)
      let modell = optionen.modell !== undefined ? optionen.modell : ((optionen.einbettung && MAPPING.modellSam) || MAPPING.modell);
      if (modell && modell.sam && !optionen.einbettung) modell = MAPPING.modell;
      const { w, h } = mappingGroesse(img);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      const n = w * h, S = schwellen;

      const L0 = new Float32Array(n), A0 = new Float32Array(n), B0 = new Float32Array(n);
      for (let i = 0; i < n; i++) { const lab = rgbZuLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); L0[i] = lab[0]; A0[i] = lab[1]; B0[i] = lab[2]; }
      const L = weichzeichnen(L0, w, h), A = weichzeichnen(A0, w, h), B = weichzeichnen(B0, w, h);

      // 1. Hautähnliche Pixel (Farbton zwischen Rot und Gelb, nicht zu dunkel).
      //    Hintergrund (dunkel, grau, Stoff) gehört nicht dazu.
      const haut = new Uint8Array(n);
      const C0 = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        C0[i] = Math.hypot(A0[i], B0[i]);
        const winkel = Math.atan2(B[i], A[i]) * 180 / Math.PI;
        // Farbton 15–80° = typische Haut; kräftiges Rot bis Magenta (-20–15°) zählt auch (starke Rötung)
        const tonOk = (winkel > 15 && winkel < S.hautMaxTon && B[i] > 3) || (winkel > -20 && winkel <= 15 && A[i] > 15);
        if (L[i] > S.hautMinL && A[i] > 3 && A[i] < 60 && B[i] < 55 && tonOk) haut[i] = 1;
      }

      // 2. Bezug "gesunde Haut": die weniger roten und helleren hautähnlichen Pixel.
      //    Fallback: Bildrand, wenn kaum Haut erkannt wird.
      let Lr, Ar, Br;
      let hautIdx = []; for (let i = 0; i < n; i++) if (haut[i]) hautIdx.push(i);
      // Nur die vorherrschende Hautfarbe (Farbton nahe am Median) – schließt beige Wände, Holz usw. aus
      if (hautIdx.length > n * 0.03) {
        const tonMed = median(hautIdx.map((i) => Math.atan2(B[i], A[i]) * 180 / Math.PI));
        const kern = hautIdx.filter((i) => Math.abs(Math.atan2(B[i], A[i]) * 180 / Math.PI - tonMed) <= S.bezugTonBreite);
        if (kern.length > n * 0.02) hautIdx = kern;
      }
      if (hautIdx.length > n * 0.03) {
        const aSort = hautIdx.map((i) => A[i]).sort((p, q) => p - q);
        const lSort = hautIdx.map((i) => L[i]).sort((p, q) => p - q);
        const aGrenze = aSort[Math.floor(aSort.length * S.bezugRotQuantil)];
        const lGrenze = lSort[Math.floor(lSort.length * 0.5)];
        const sel = hautIdx.filter((i) => A[i] <= aGrenze && L[i] >= lGrenze);
        const basis = sel.length > 50 ? sel : hautIdx.filter((i) => A[i] <= aGrenze);
        Lr = median(basis.map((i) => L[i])); Ar = median(basis.map((i) => A[i])); Br = median(basis.map((i) => B[i]));
      } else {
        const rx = Math.max(2, Math.round(w * MAPPING.randAnteil)), ry = Math.max(2, Math.round(h * MAPPING.randAnteil));
        const rl = [], ra = [], rb = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (x < rx || x >= w - rx || y < ry || y >= h - ry) { const i = y * w + x; rl.push(L[i]); ra.push(A[i]); rb.push(B[i]); }
        }
        Lr = median(rl); Ar = median(ra); Br = median(rb);
      }

      // 3. Glanzpunkte (Hinweis auf Blasen / feuchten Wundgrund): heller UND farbloser als die
      //    direkte Umgebung, nicht am Rand zu dunklem Hintergrund, kleine Flächen.
      const r = Math.max(3, Math.round(Math.max(w, h) * S.glanzUmgebung));
      const intL = new Float64Array((w + 1) * (h + 1)), intC = new Float64Array((w + 1) * (h + 1)), intD = new Float64Array((w + 1) * (h + 1)), intA = new Float64Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) {
        let sL = 0, sC = 0, sD = 0, sA = 0;
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          sL += L0[i]; sC += C0[i]; sD += L0[i] < S.hautMinL ? 1 : 0; sA += A0[i];
          const k = (y + 1) * (w + 1) + x + 1;
          intL[k] = intL[k - w - 1] + sL; intC[k] = intC[k - w - 1] + sC; intD[k] = intD[k - w - 1] + sD; intA[k] = intA[k - w - 1] + sA;
        }
      }
      const box = (arr, x0, y0, x1, y1) => arr[y1 * (w + 1) + x1] - arr[y0 * (w + 1) + x1] - arr[y1 * (w + 1) + x0] + arr[y0 * (w + 1) + x0];
      const glanz = new Uint8Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r + 1), y1 = Math.min(h, y + r + 1);
        const anz = (x1 - x0) * (y1 - y0);
        if (box(intD, x0, y0, x1, y1) > 0) continue; // dunkler Hintergrund in der Nähe
        const mL = box(intL, x0, y0, x1, y1) / anz, mC = box(intC, x0, y0, x1, y1) / anz, mA = box(intA, x0, y0, x1, y1) / anz;
        // Glanz auf gesunder Haut (z. B. Fingerknöchel) zählt nicht: Umgebung muss geröteter sein als gesunde Haut
        if (L0[i] - mL > S.glanzKontrast && C0[i] < mC - S.glanzEntsaettigung && L0[i] > Lr - 10 && mA > Ar + S.glanzUmgebungRoeter) glanz[i] = 1;
      }
      flaechenFiltern(glanz, w, h, (g) => g <= n * S.glanzMaxFlaeche);
      // Blasenfläche: von den Glanzpunkten aus wachsen, solange der Farbton dem der Blasendecke
      // entspricht (die Blase hat meist einen anderen Farbton als die gerötete Haut drumherum).
      const gr = Math.max(2, Math.round(Math.max(w, h) * S.glanzRadius));
      const glanzZone = blasenFlaeche(glanz, L, A, B, haut, w, h, gr, S);

      // 4. Einteilung: 0 nichts, 1 oberflächlich, 2 Blasen, 3 weißlich, 4 drittgradig
      //    Rötung wird am FARBTON gemessen, nicht an der Helligkeit: Schatten machen Haut
      //    dunkler, verschieben den Farbton aber kaum. Gerötete Haut ist deutlich "röter" im Farbton.
      const tonRef = Math.atan2(Br, Ar) * 180 / Math.PI;
      const cRef = Math.hypot(Ar, Br);
      let kl = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const dL = L[i] - Lr, dA = A[i] - Ar, dB = B[i] - Br;
        const dE = Math.sqrt(dL * dL + dA * dA + dB * dB);
        const tonDiff = tonRef - Math.atan2(B[i], A[i]) * 180 / Math.PI; // > 0 = röter als gesunde Haut
        if (L[i] < Math.min(Lr - S.dunkelRelativ, S.dunkelAbsolut)) { kl[i] = 4; continue; }
        if (glanzZone[i] && haut[i] && dE >= S.farbabstandGlanz) { kl[i] = 2; continue; }
        // Gelblich-durchscheinende Blasenflüssigkeit: deutlich gelber UND kräftiger gefärbt als gesunde Haut
        const Ci = Math.hypot(A[i], B[i]);
        const tonI = tonRef - tonDiff;
        if (L[i] > S.hautMinL && tonDiff <= -S.blasenGelbTon && tonI < 80 && Ci > cRef + S.blasenGelbSaettigung && L[i] > Lr - 25) { kl[i] = 2; continue; }
        if (dL > S.weisslichHeller && Math.hypot(A[i], B[i]) < cRef - S.weisslichBlasser && L[i] > S.hautMinL) kl[i] = 3;
        else if (haut[i] && tonDiff >= S.roetungFarbton && dA > S.roetung) kl[i] = 1;
      }

      // 5. Merkmale je Pixel (Reihenfolge wie MERKMALE) und Teilflächen (Superpixel)
      const merkmale = new Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r + 1), y1 = Math.min(h, y + r + 1);
        const anz = (x1 - x0) * (y1 - y0);
        const Ci = Math.hypot(A[i], B[i]), ton = Math.atan2(B[i], A[i]) * 180 / Math.PI;
        merkmale[i] = [L[i], A[i], B[i], ton, Ci, L[i] - Lr, A[i] - Ar, tonRef - ton, Ci - cRef,
          glanzZone[i], haut[i], L0[i] - box(intL, x0, y0, x1, y1) / anz, box(intA, x0, y0, x1, y1) / anz - Ar, kl[i], Lr, Ar];
      }
      const regelKl = kl.slice();
      const sp = superpixel(L, A, B, w, h, (modell && modell.superpixel) || 400);
      const regionen = { lab: sp.lab, anzahl: sp.anzahl, X: regionMerkmale(sp, merkmale, regelKl, glanz, w, h) };
      // SAM-Merkmale (Index 28 … 283) anhängen, wenn vorhanden. Ältere Modelle nutzen nur Index 0 … 27.
      if (optionen.einbettung) {
        const s = samMerkmale(sp, w, h, optionen.einbettung);
        // Index 28 … 283: alle 256 SAM-Zahlen; ab 284: verdichtet auf Hauptkomponenten (falls das Modell sie nutzt)
        const pca = modell && modell.samPca;
        regionen.X = regionen.X.map((v, k) => v.concat(s[k], pca ? samProjektion(pca, s[k]) : []));
      }

      // 6. Körpermaske: nur Haut/Extremitäten/Rumpf auswerten, Hintergrund nie.
      //    Mit gelerntem Körpermodell (aus markierten Körperumrissen) statt der Hautregeln.
      const koerperModell = optionen.koerperModell !== undefined ? optionen.koerperModell : (modell && modell.koerper);
      // optionen.koerperVorgabe: fertige Körpermaske (z. B. von SAM nachgezeichnet, siehe koerperMitSam)
      const koerper = optionen.koerperVorgabe ? optionen.koerperVorgabe.slice()
        : koerperModell
        ? koerperAusWald(sp, regionen.X, koerperModell, w, h)
        : koerperMaske(px, sp, regelKl, haut, w, h);
      regionen.imKoerper = koerperAnteilJeRegion(sp, koerper);

      // 7. Gelerntes Modell
      const istWald = !!(modell && modell.art === 'wald');
      const istZweistufig = !!(modell && modell.art === 'zweistufig');
      const verbranntP = new Float32Array(sp.anzahl); // Anteil der Bäume, die "verbrannt" sagen
      let spanne = null;
      let schutz4 = null; // Grad-3-Flächen aus der Literaturregel (werden nicht weggefiltert)
      if (istZweistufig) {
        // Stufe 1: verbrannt ja/nein (auf hohe Sensitivität eingestellt), Stufe 2: welche Klasse
        for (let k = 0; k < sp.anzahl; k++) verbranntP[k] = waldAnteil(modell.verbrannt, regionen.X[k], 1);
        // Eigener Grad-3-Erkenner (drittgradig imponierend): hat Vorrang und erfasst Grad 3 auch dort,
        // wo Stufe 1 unsicher ist (dunkler/weißlich-lederartiger Schorf wird sonst leicht verpasst)
        const p3 = new Float32Array(sp.anzahl);
        if (modell.drittgradig) for (let k = 0; k < sp.anzahl; k++) p3[k] = waldAnteil(modell.drittgradig, regionen.X[k], 1);
        const istDritt = (k) => !!modell.drittgradig && p3[k] >= modell.schwelleDritt && verbranntP[k] >= (modell.mindestVerbranntDritt || 0);
        // Klasse einer verbrannten Teilfläche. Mit schwelleGrad23: Grad 2–3 schon dann, wenn mindestens dieser
        // Anteil der Bäume für Blasen/weißlich/drittgradig stimmt (gegen die Unterschätzung von Grad 2–3)
        const klasseVon = (v) => {
          if (modell.schwelleGrad23 == null) return Math.max(1, waldKlasse(modell.klassen, v));
          const s = [0, 0, 0, 0, 0]; for (const b of modell.klassen) s[baumKlasse(b, v)]++;
          if ((s[2] + s[3] + s[4]) / modell.klassen.length < modell.schwelleGrad23) return 1;
          let kk = 2; for (const c of [3, 4]) if (s[c] > s[kk]) kk = c;
          return kk;
        };
        const kr = regionen.X.map((v, k) => (istDritt(k) ? 4 : (verbranntP[k] >= modell.schwelle ? klasseVon(v) : 0)));
        for (let i = 0; i < n; i++) if (istDritt(sp.lab[i]) && regionen.imKoerper[sp.lab[i]] >= 0.3) koerper[i] = 1;
        // Literaturregel: sehr dunkle (braun-schwarze, verkohlte) Flächen, die überwiegend von Körper umgeben
        // sind, imponieren drittgradig – unabhängig von Stufe 1. Dunkle Flächen am Körperrand ohne
        // Hautumgebung (Kleidung, Möbel) zählen nicht.
        // Nur eingeschaltet, wenn das Modell es vorsieht: in der Messung (27.11.2026) erzeugte die Regel mehr
        // Fehlmarkierungen (Schatten, Haare) als zusätzliche Treffer.
        const dunkelG3 = modell.dunkelRegel ? dunkleSchorfFlaechen(regelKl, koerper, w, h, modell.dunkelUmgebungKoerper || 0.6) : new Uint8Array(n);
        for (let i = 0; i < n; i++) if (dunkelG3[i]) koerper[i] = 1;
        schutz4 = dunkelG3;
        // Was das Modell sicher für verbrannt hält, gehört immer zum Körper (falls die Hautregeln es verpasst haben)
        const sicher = Math.max(modell.schwelle, modell.sicherKoerper || 0.6);
        for (let i = 0; i < n; i++) if (verbranntP[sp.lab[i]] >= sicher) koerper[i] = 1;
        regionen.p3 = p3;
        // Spanne der verbrannten Fläche (Anteil am Körper) bei strenger und großzügiger Schwelle:
        // zeigt, wie sicher das Modell ist (enge Spanne = sicher)
        const spX = new Float64Array(sp.anzahl); let kpx = 0;
        for (let i = 0; i < n; i++) if (koerper[i]) { spX[sp.lab[i]]++; kpx++; }
        const anteilBei = (t) => { let s2 = 0; for (let k = 0; k < sp.anzahl; k++) if (verbranntP[k] >= t) s2 += spX[k]; return kpx ? s2 / kpx : 0; };
        spanne = { niedrig: anteilBei(modell.spanneStreng || 0.8), hoch: anteilBei(modell.spanneWeit || 0.35) };
        for (let i = 0; i < n; i++) {
          const k = kr[sp.lab[i]];
          if (dunkelG3[i]) { kl[i] = 4; continue; }
          // Grad 3 wird nicht durch die Farbregeln herabgestuft
          kl[i] = k === 0 ? 0 : (k === 4 ? 4 : (modell.regelSonderklassen && regelKl[i] >= 2 ? regelKl[i] : k));
        }
      }
      if (istWald || (modell && !istZweistufig)) {
        if (istWald) {
          // Entscheidungswald entscheidet je Teilfläche über die Klasse
          const kr = regionen.X.map((v) => waldKlasse(modell.baeume, v));
          // regelSonderklassen: Blasen, weißlich, drittgradig aus den Farbregeln bleiben erhalten
          for (let i = 0; i < n; i++) if (!(modell.regelSonderklassen && kl[i] >= 2)) kl[i] = kr[regionen.lab[i]];
        } else if (modell && modell.nurRoetung) {
          // Mischform: Blasen, weißlich, drittgradig aus den Regeln; das Modell entscheidet nur "gerötet oder nicht"
          for (let i = 0; i < n; i++) if (kl[i] < 2) kl[i] = baumKlasse(modell.baum, merkmale[i]) === 1 ? 1 : 0;
        } else if (modell) {
          for (let i = 0; i < n; i++) kl[i] = baumKlasse(modell.baum || modell, merkmale[i]);
        }
      }
      // Außerhalb des Körpers wird nichts markiert
      for (let i = 0; i < n; i++) if (!koerper[i]) kl[i] = 0;
      kl = mehrheitsfilter(kl, w, h);
      for (let i = 0; i < n; i++) if (!koerper[i]) kl[i] = 0;
      // Kleine Flächen entfernen. (Der Hintergrund ist schon durch die Körpermaske ausgeschlossen;
      // Wundflächen dürfen den Bildrand berühren, z. B. wenn ein Arm aus dem Bild läuft.)
      const minPx = Math.round(n * S.minFlaeche);
      kl = flaechenFiltern(kl, w, h, (g) => g >= minPx);
      // Dunkle Flächen nur behalten, wenn sie an andere Wundbereiche grenzen (sonst Schatten, Haare, Gegenstände)
      const nahWunde = new Uint8Array(n);
      for (let i = 0; i < n; i++) if (kl[i] >= 1 && kl[i] <= 3) nahWunde[i] = 1;
      const abstWunde = abstandZu(nahWunde, w, h, S.dunkelNaheWunde);
      kl = flaechenFiltern(kl, w, h, (g, rand, wert, teile) => wert !== 4 || teile.some((i) => abstWunde[i] >= 0 || (schutz4 && schutz4[i])));

      const zaehler = [0, 0, 0, 0, 0];
      for (let i = 0; i < n; i++) zaehler[kl[i]]++;
      const markiert = n - zaehler[0];
      const gefunden = markiert / n >= S.minMarkiert;

      if (!gefunden) kl.fill(0);
      let koerperPx = 0; for (let i = 0; i < n; i++) koerperPx += koerper[i];
      return {
        w, h, gefunden, klassen: kl, bezug: { L: Lr, a: Ar, b: Br },
        anteile: [1, 2, 3, 4].map((k) => (markiert ? zaehler[k] / markiert : 0)),
        markiertAnteil: markiert / n,
        // Flächen bezogen auf die im Foto sichtbare Körperoberfläche (für die VKOF-Hochrechnung)
        koerper, koerperAnteil: koerperPx / n,
        flaecheJeKlasse: [1, 2, 3, 4].map((k) => (koerperPx ? zaehler[k] / koerperPx : 0)),
        spanne, // { niedrig, hoch }: verbrannter Anteil am Körper bei strenger/großzügiger Schwelle (nur mit Modell)
        overlay: mitOverlay ? klassenBild(kl, w, h, 140) : null,
        koerperOverlay: mitOverlay ? koerperBild(koerper, w, h) : null,
        merkmale: optionen.merkmale ? merkmale : undefined,
        regionen: optionen.regionen ? { ...regionen, verbranntP } : undefined,
      };
}

/* ---------- Körpermaske: welche Pixel gehören zum Körper (Haut, auch verbrannt)? ---------- */
// Hautfarbe nach YCrCb (Bereich für Rötung erweitert) ODER Lab-Hautregel ODER von den Regeln
// als Wunde erkannt; je Teilfläche entschieden, dann Lücken geschlossen, Löcher gefüllt,
// kleine Splitter verworfen.
function koerperMaske(px, sp, regelKl, haut, w, h, K = MAPPING.koerper) {
  const n = w * h, hautPx = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const R = px[i * 4], G = px[i * 4 + 1], B = px[i * 4 + 2];
    const Y = 0.299 * R + 0.587 * G + 0.114 * B, Cr = (R - Y) * 0.713 + 128, Cb = (B - Y) * 0.564 + 128;
    const ycc = Y > 35 && Cr >= K.crMin && Cr <= K.crMax && Cb >= K.cbMin && Cb <= K.cbMax;
    const [, a, b] = rgbZuLab(R, G, B);
    const ton = Math.atan2(b, a) * 180 / Math.PI, c = Math.hypot(a, b);
    // Haut hat eine gewisse Farbsättigung (weiße/graue Laken und Wände nicht) und einen rötlichen bis
    // gelblich-braunen Farbton (beige Wände, Holz sind gelber)
    const hautTon = c >= K.minSaettigung && ton >= K.tonMin && ton <= K.tonMax;
    hautPx[i] = (ycc && hautTon) || (regelKl[i] >= 1 && regelKl[i] <= 3) ? 1 : 0; // dunkle Flächen (Regel-Klasse 4) nicht: Schorf wird über das Füllen von Löchern erfasst
  }
  // je Teilfläche: Körper, wenn mindestens die Hälfte der Pixel hautähnlich ist
  const z = new Int32Array(sp.anzahl), s = new Int32Array(sp.anzahl);
  for (let i = 0; i < n; i++) { z[sp.lab[i]]++; s[sp.lab[i]] += hautPx[i]; }
  let m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = s[sp.lab[i]] * 2 >= z[sp.lab[i]] ? 1 : 0;
  // Lücken schließen (Dilatation, dann Erosion)
  const r = Math.max(2, Math.round(Math.max(w, h) * 0.015));
  const dAus = abstandZu(m, w, h, r);
  const dil = new Uint8Array(n); for (let i = 0; i < n; i++) dil[i] = dAus[i] >= 0 ? 1 : 0;
  const nicht = new Uint8Array(n); for (let i = 0; i < n; i++) nicht[i] = dil[i] ? 0 : 1;
  const dIn = abstandZu(nicht, w, h, r);
  for (let i = 0; i < n; i++) m[i] = dil[i] && dIn[i] < 0 ? 1 : (m[i] && dil[i] ? 1 : 0);
  // Löcher füllen (z. B. dunkler Schorf mitten in der Haut): alles, was vom Rand aus nicht erreichbar ist
  const erreicht = new Uint8Array(n), q = [];
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = y * w + x; if (!m[i] && !erreicht[i]) { erreicht[i] = 1; q.push(i); } }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = y * w + x; if (!m[i] && !erreicht[i]) { erreicht[i] = 1; q.push(i); } }
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
      const j = yy * w + xx; if (!m[j] && !erreicht[j]) { erreicht[j] = 1; q.push(j); }
    }
  }
  for (let i = 0; i < n; i++) if (!m[i] && !erreicht[i]) m[i] = 1;
  // Zusammenhängende Körperflächen: behalten, wenn sie eine von den Regeln erkannte Wunde enthalten
  // oder groß sind; kleine Splitter (Gegenstände, Möbel in Hautfarbe) verwerfen
  const wunde = new Uint8Array(n); for (let i = 0; i < n; i++) if (regelKl[i] >= 1 && regelKl[i] <= 3) wunde[i] = 1;
  // größte Körperfläche immer behalten (das ist fast immer die fotografierte Körperregion)
  let groesste = 0;
  flaechenFiltern(m.slice(), w, h, (g) => { groesste = Math.max(groesste, g); return true; });
  m = flaechenFiltern(m, w, h, (g, rand, wert, teile) =>
    g === groesste || (g >= n * K.minFlaeche && (g >= n * K.grossOhneWunde || teile.some((i) => wunde[i]))));
  return m;
}
// Körpermaske aus einem gelernten Entscheidungswald je Teilfläche; Löcher füllen, Splitter verwerfen
function koerperAusWald(sp, X, wald, w, h) {
  const n = w * h, jaK = X.map((v) => waldAnteil(wald, v, 1) >= 0.5);
  let m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = jaK[sp.lab[i]] ? 1 : 0;
  const erreicht = new Uint8Array(n), q = [];
  const start = (i) => { if (!m[i] && !erreicht[i]) { erreicht[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { start(x); start((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { start(y * w); start(y * w + w - 1); }
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i - x) / w;
    if (x > 0) start(i - 1); if (x < w - 1) start(i + 1); if (y > 0) start(i - w); if (y < h - 1) start(i + w);
  }
  for (let i = 0; i < n; i++) if (!m[i] && !erreicht[i]) m[i] = 1;
  let groesste = 0; flaechenFiltern(m.slice(), w, h, (g) => { groesste = Math.max(groesste, g); return true; });
  return flaechenFiltern(m, w, h, (g) => g === groesste || g >= n * 0.03);
}

function koerperAnteilJeRegion(sp, koerper) {
  const z = new Int32Array(sp.anzahl), s = new Int32Array(sp.anzahl);
  for (let i = 0; i < koerper.length; i++) { z[sp.lab[i]]++; s[sp.lab[i]] += koerper[i]; }
  return Array.from(z, (v, k) => (v ? s[k] / v : 0));
}
// Dunkle Flächen (Regel-Klasse 4), deren Umgebung zu mindestens 'anteil' aus Körper besteht
function dunkleSchorfFlaechen(regelKl, koerper, w, h, anteil) {
  const n = w * h, aus = new Uint8Array(n), gesehen = new Uint8Array(n);
  for (let s0 = 0; s0 < n; s0++) {
    if (gesehen[s0] || regelKl[s0] !== 4) continue;
    const teile = [], st = [s0]; gesehen[s0] = 1; let rk = 0, rn = 0;
    while (st.length) {
      const i = st.pop(); teile.push(i); const x = i % w, y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || xx >= w || yy < 0 || yy >= h) { rn++; continue; } // Bildrand zählt als "nicht Körper" (Hintergrund läuft aus dem Bild)
        const j = yy * w + xx;
        if (regelKl[j] === 4) { if (!gesehen[j]) { gesehen[j] = 1; st.push(j); } }
        else { rn++; if (koerper[j]) rk++; }
      }
    }
    if (teile.length >= n * 0.002 && rn && rk / rn >= anteil) for (const i of teile) aus[i] = 1;
  }
  return aus;
}

// Anteil der Bäume, die für eine bestimmte Klasse stimmen
function waldAnteil(wald, v, klasse) {
  let s = 0; for (const baum of wald) if (baumKlasse(baum, v) === klasse) s++;
  return s / wald.length;
}

// Klassenfeld als durchsichtiges PNG (für die Anzeige über dem Foto)
// Abdunklung außerhalb des Körpers als durchsichtiges PNG (zeigt, welcher Teil ausgewertet wurde)
function koerperBild(koerper, w, h) {
  const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
  const octx = oc.getContext('2d'); const od = octx.createImageData(w, h);
  for (let i = 0; i < koerper.length; i++) if (!koerper[i]) { od.data[i * 4] = 19; od.data[i * 4 + 1] = 35; od.data[i * 4 + 2] = 58; od.data[i * 4 + 3] = 150; }
  octx.putImageData(od, 0, 0);
  return oc.toDataURL('image/png');
}

function klassenBild(kl, w, h, alpha) {
  const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
  const octx = oc.getContext('2d'); const od = octx.createImageData(w, h);
  for (let i = 0; i < kl.length; i++) {
    if (kl[i] === 0) continue;
    const farbe = MAPPING.klassen[kl[i] - 1].farbe;
    od.data[i * 4] = farbe[0]; od.data[i * 4 + 1] = farbe[1]; od.data[i * 4 + 2] = farbe[2]; od.data[i * 4 + 3] = alpha;
  }
  octx.putImageData(od, 0, 0);
  return oc.toDataURL('image/png');
}

/* ================================================================
   KI-Segmentierung mit Claude (über den Server, /api/segmentierung)
   1. Claude zeichnet Umrisse je Klasse (optional mit Team-Beispielen als Muster)
   2. optional zweite Runde: Claude prüft die eigene Markierung auf dem Foto
   3. Kanten werden an die echten Farbgrenzen im Bild angelegt
   ================================================================ */
const KI_KLASSEN = ['oberflaechlich', 'blasen', 'weisslich', 'drittgradig']; // = Klasse 1..4
const KI = { maxKante: 1024, band: 0.02, verfeinern: true, zweiteRunde: false };

// Bild verkleinert als JPEG (für die KI)
function bildAlsJpeg(img, maxKante = KI.maxKante) {
  const f = Math.min(1, maxKante / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}
// Foto mit farbiger Markierung (für Team-Beispiele und die Prüfrunde)
function markierungAlsJpeg(img, kl, w, h, maxKante = KI.maxKante) {
  const f = Math.min(1, maxKante / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
  const m = document.createElement('canvas'); m.width = w; m.height = h;
  const mctx = m.getContext('2d'); const d = mctx.createImageData(w, h);
  for (let i = 0; i < kl.length; i++) {
    if (!kl[i]) continue;
    const fb = MAPPING.klassen[kl[i] - 1].farbe;
    d.data[i * 4] = fb[0]; d.data[i * 4 + 1] = fb[1]; d.data[i * 4 + 2] = fb[2]; d.data[i * 4 + 3] = 150;
  }
  mctx.putImageData(d, 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(m, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

// Claude-Umrisse (0..1000) in ein Klassenfeld w x h umwandeln. Reihenfolge = Vorrang.
function kiKlassenfeld(flaechen, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const kl = new Uint8Array(w * h);
  for (let k = 1; k <= 4; k++) {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#000';
    let gibt = false;
    for (const f of flaechen) {
      if (f.klasse !== KI_KLASSEN[k - 1]) continue;
      ctx.beginPath(); f.punkte.forEach(([x, y], j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, x / 1000 * w, y / 1000 * h));
      ctx.closePath(); ctx.fill(); gibt = true;
    }
    if (!gibt) continue;
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < kl.length; i++) if (d[i * 4 + 3] >= 128) kl[i] = k;
  }
  return kl;
}

// Kanten an Farbgrenzen anlegen: In einem schmalen Band um jeden Rand entscheidet,
// ob ein Pixel farblich eher zur Fläche (innen) oder zur Umgebung (außen) passt.
function kantenVerfeinern(kl, img, w, h, bandAnteil = KI.band) {
  const n = w * h, band = Math.max(2, Math.round(Math.max(w, h) * bandAnteil));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const L0 = new Float32Array(n), A0 = new Float32Array(n), B0 = new Float32Array(n);
  for (let i = 0; i < n; i++) { const l = rgbZuLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); L0[i] = l[0]; A0[i] = l[1]; B0[i] = l[2]; }
  const L = weichzeichnen(L0, w, h), A = weichzeichnen(A0, w, h), B = weichzeichnen(B0, w, h);
  const aus = kl.slice();
  for (let k = 1; k <= 4; k++) {
    const innen = new Uint8Array(n), aussen = new Uint8Array(n);
    let anzahl = 0;
    for (let i = 0; i < n; i++) { if (kl[i] === k) { innen[i] = 1; anzahl++; } else aussen[i] = 1; }
    if (anzahl < 20) continue;
    const dInnen = abstandZu(innen, w, h, band * 2), dAussen = abstandZu(aussen, w, h, band * 2);
    // Farbe der Fläche (Kern) und der Umgebung (Ring außen)
    const kern = [], ring = [];
    for (let i = 0; i < n; i++) {
      if (innen[i] && dAussen[i] > band) kern.push(i);
      else if (aussen[i] && dInnen[i] > band && dInnen[i] <= band * 2) ring.push(i);
    }
    const kernIdx = kern.length > 20 ? kern : Array.from({ length: n }, (_, i) => i).filter((i) => innen[i]);
    if (!ring.length) continue;
    const med = (idx) => [median(idx.map((i) => L[i])), median(idx.map((i) => A[i])), median(idx.map((i) => B[i]))];
    const fi = med(kernIdx), fa = med(ring);
    // Klasse der Umgebung (z. B. Rötung rund um eine Blase) – dorthin fällt ein Randpixel zurück
    const zr = [0, 0, 0, 0, 0]; for (const i of ring) zr[kl[i]]++;
    const ringKlasse = zr.indexOf(Math.max(...zr));
    const abst = (i, f) => (L[i] - f[0]) ** 2 + (A[i] - f[1]) ** 2 + (B[i] - f[2]) ** 2;
    for (let i = 0; i < n; i++) {
      const imBand = (innen[i] && dAussen[i] >= 0 && dAussen[i] <= band) || (aussen[i] && dInnen[i] >= 0 && dInnen[i] <= band);
      if (!imBand) continue;
      const zuInnen = abst(i, fi) < abst(i, fa);
      if (zuInnen && aus[i] < k) aus[i] = k;            // Fläche wächst bis zur Farbgrenze
      else if (!zuInnen && aus[i] === k && kl[i] === k) aus[i] = ringKlasse; // Fläche schrumpft
    }
  }
  return aus;
}

// Ergebnis in dieselbe Form wie analysiereBild bringen
function kiErgebnis(kl, w, h, mitOverlay = true, hinweise = [], koerper = null) {
  kl = mehrheitsfilter(kl, w, h);
  kl = kleineFlaechenEntfernen(kl, w, h, Math.round(w * h * 0.001));
  // nur innerhalb des Körpers (Körpermaske aus der Farbanalyse), Wundflächen gehören immer dazu
  if (!koerper) koerper = new Uint8Array(w * h).fill(1);
  for (let i = 0; i < kl.length; i++) if (kl[i]) koerper[i] = 1;
  const z = [0, 0, 0, 0, 0]; for (const v of kl) z[v]++;
  const markiert = w * h - z[0];
  let koerperPx = 0; for (const v of koerper) koerperPx += v;
  return {
    w, h, klassen: kl, quelle: 'ki', hinweise,
    gefunden: markiert / (w * h) >= MAPPING.schwellen.minMarkiert,
    anteile: [1, 2, 3, 4].map((k) => (markiert ? z[k] / markiert : 0)),
    markiertAnteil: markiert / (w * h),
    koerper, koerperAnteil: koerperPx / (w * h),
    flaecheJeKlasse: [1, 2, 3, 4].map((k) => (koerperPx ? z[k] / koerperPx : 0)),
    overlay: mitOverlay ? klassenBild(kl, w, h, 140) : null,
    koerperOverlay: mitOverlay ? koerperBild(koerper, w, h) : null,
  };
}

// Ganze KI-Segmentierung für ein geladenes Bild.
// beispiele: [{ foto: dataUrl, markierung: dataUrl }] (Team-Muster, optional)
async function kiSegmentierung(img, { beispiele = [], zweiteRunde = KI.zweiteRunde, verfeinern = KI.verfeinern, mitOverlay = true } = {}) {
  const { w, h } = mappingGroesse(img);
  const anfrage = async (zusatz) => {
    const r = await fetch('/api/segmentierung', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bild: bildAlsJpeg(img), beispiele, ...zusatz }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.fehler || 'KI-Segmentierung fehlgeschlagen');
    return d;
  };
  let d = await anfrage({});
  let kl = kiKlassenfeld(d.flaechen, w, h);
  if (zweiteRunde && d.beurteilbar) {
    d = await anfrage({ vorher: { overlay: markierungAlsJpeg(img, kl, w, h), flaechen: d.flaechen } });
    kl = kiKlassenfeld(d.flaechen, w, h);
  }
  if (!d.beurteilbar) kl.fill(0);
  if (verfeinern) kl = kantenVerfeinern(kl, img, w, h);
  // Hintergrund nie markieren: Körpermaske aus der lokalen Analyse
  const koerper = analysiereBild(img, MAPPING.schwellen, false).koerper;
  for (let i = 0; i < kl.length; i++) if (!koerper[i]) kl[i] = 0;
  return { ...kiErgebnis(kl, w, h, mitOverlay, d.hinweise, koerper), roh: d };
}
