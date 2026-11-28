// BurnLens · Training und ehrliche Messung: bisherige Merkmale vs. bisherige + SAM-Merkmale
// Aufruf im Browser auf http://localhost:3000 (nur am eigenen Rechner, private Bilder sind nur dort lesbar):
//   const t = await import('/werkzeug/sam-training.js'); await t.vorbereiten(); await t.kreuzvalidierung(); await t.endmodell();
// Fortschritt: window.SAMTRAINING.status
// Kreuzvalidierung nach Bildgruppen: benachbarte Dateinamen (gleiche Serie/Person) landen in derselben Gruppe,
// gemessen wird immer an Bildern, die das Modell beim Lernen nicht gesehen hat.
await import('../sam.js');

const T = (window.SAMTRAINING = window.SAMTRAINING || { status: 'bereit', bilder: [], ergebnisse: {} });
const GRUPPEN = 7, ALT = 28; // Anzahl bisheriger Merkmale (REGION_MERKMALE)
const warte = () => new Promise((r) => setTimeout(r, 0));

function rleDekodieren(s, n) {
  const a = new Uint8Array(n); let p = 0;
  for (const t of s.split(',')) { const [v, z] = t.split(':').map(Number); a.fill(v, p, p + z); p += z; }
  return a;
}

// 1. Bilder mit fertiger Markierung laden, SAM-Einbettung und Merkmale je Teilfläche berechnen
export async function vorbereiten() {
  const liste = (await (await fetch('/api/testbilder')).json()).bilder.filter((b) => b.markierung && b.markierung.fertig).map((b) => b.pfad).sort();
  T.bilder = [];
  for (let i = 0; i < liste.length; i++) {
    const pfad = liste[i];
    T.status = `Vorbereiten ${i + 1}/${liste.length}: ${pfad}`;
    const img = await ladeBild('/daten/' + encodeURI(pfad));
    const { w, h } = mappingGroesse(img), n = w * h;
    const m = await (await fetch('/api/markierung?pfad=' + encodeURIComponent(pfad))).json();
    if (!m || m.w !== w || m.h !== h) continue;
    const label = rleDekodieren(m.rle, n), koerperLabel = m.koerper ? rleDekodieren(m.koerper, n) : null;
    const einbettung = await SAM.einbettung(img);
    const r = analysiereBild(img, MAPPING.schwellen, false, { modell: null, einbettung, regionen: true });
    const { lab, anzahl, X } = r.regionen;
    // Ziele je Teilfläche
    const z = Array.from({ length: anzahl }, () => [0, 0, 0, 0, 0]), zk = new Float64Array(anzahl), gr = new Float64Array(anzahl);
    for (let p = 0; p < n; p++) { z[lab[p]][label[p]]++; gr[lab[p]]++; if (koerperLabel) zk[lab[p]] += koerperLabel[p]; }
    const ziele = z.map((s, k) => {
      const verbrannt = (gr[k] - s[0]) / gr[k];
      let kl = 1; for (let c = 2; c <= 4; c++) if (s[c] > s[kl]) kl = c;
      return { verbrannt, klasse: kl, dritt: s[4] / gr[k], koerper: koerperLabel ? zk[k] / gr[k] : null, groesse: gr[k] / n };
    });
    T.bilder.push({ pfad, img, w, h, label, koerperLabel, einbettung, X, ziele, gruppe: 0 });
    await warte();
  }
  T.bilder.forEach((b, i) => { b.gruppe = Math.floor(i * GRUPPEN / T.bilder.length); });
  T.status = `vorbereitet: ${T.bilder.length} Bilder, ${T.bilder.filter((b) => b.koerperLabel).length} mit Körperumriss`;
  return T.status;
}

// 2. Zweistufiges Modell lernen (gleiches Verfahren für beide Varianten)
export async function trainiere(bilder, mitSam, opt = {}) {
  // opt.pca: SAM-Merkmale auf so viele Hauptkomponenten verdichten (gelernt nur an den Lernbildern)
  // Merkmalsindizes: 0–27 bisherige, 28–283 SAM voll, ab 284 SAM verdichtet
  // opt.koerper / opt.rest: welche Merkmale der Körper- bzw. die übrigen Wälder nutzen ('voll' | 'pca')
  let samPca = null;
  if (mitSam && opt.pca) samPca = lernePca(bilder.flatMap((b) => b.X.map((v) => v.slice(ALT, ALT + 256))), opt.pca);
  const sel = (v) => (!mitSam ? v.slice(0, ALT) : samPca ? v.slice(0, ALT + 256).concat(samProjektion(samPca, v.slice(ALT, ALT + 256))) : v.slice(0, ALT + 256));
  const bereich = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
  const satz = (art) => (!mitSam ? null : art === 'pca' && samPca ? bereich(0, ALT).concat(bereich(ALT + 256, ALT + 256 + opt.pca)) : bereich(0, ALT + 256));
  const erlaubtKoerper = satz(opt.koerper || (opt.pca ? 'pca' : 'voll')), erlaubtRest = satz(opt.rest || (opt.pca ? 'pca' : 'voll'));
  const baum = { baeume: opt.baeume || 25, tiefe: 10, minBlatt: 8, stufen: 16 };
  const Xk = [], yk = [], gk = [], Xv = [], yv = [], gv = [], Xc = [], yc = [], gc = [], Xd = [], yd = [], gd = [];
  for (const b of bilder) b.ziele.forEach((z, k) => {
    const v = sel(b.X[k]), g = z.groesse * 1000; // Gewicht = Flächenanteil (für unverzerrte Flächen)
    // Körper: Umriss, wo markiert; sonst nur verbrannte Teilflächen als sicherer Körper
    if (z.koerper != null) { Xk.push(v); yk.push(z.koerper >= 0.5 || z.verbrannt >= 0.5 ? 1 : 0); gk.push(g); }
    else if (z.verbrannt >= 0.5) { Xk.push(v); yk.push(1); gk.push(g); }
    Xv.push(v); yv.push(z.verbrannt >= 0.5 ? 1 : 0); gv.push(g);
    if (z.verbrannt >= 0.5) { Xc.push(v); yc.push(z.klasse); gc.push(g); }
    Xd.push(v); yd.push(z.dritt >= 0.5 ? 1 : 0); gd.push(g);
  });
  // Grad 3 ist selten: Gewichte so verteilen, dass Grad 3 ein Viertel des Gesamtgewichts ausmacht
  const s1 = gd.reduce((a, g, i) => a + (yd[i] ? g : 0), 0), s0 = gd.reduce((a, g, i) => a + (yd[i] ? 0 : g), 0);
  if (s1 > 0) for (let i = 0; i < gd.length; i++) gd[i] *= yd[i] ? (s0 / 3) / s1 : 1;
  await warte(); const koerper = lerneWald(Xk, yk, gk, { ...baum, erlaubt: erlaubtKoerper });
  await warte(); const verbrannt = lerneWald(Xv, yv, gv, { ...baum, erlaubt: erlaubtRest });
  await warte(); const klassen = lerneWald(Xc, yc, gc, { ...baum, erlaubt: erlaubtRest });
  await warte(); const drittgradig = s1 > 0 ? lerneWald(Xd, yd, gd, { ...baum, erlaubt: erlaubtRest }) : null;
  return {
    art: 'zweistufig', sam: !!mitSam, samPca, schwelle: opt.schwelle ?? 0.6, sicherKoerper: 0.7, spanneStreng: 0.8, spanneWeit: 0.35,
    regelSonderklassen: true, superpixel: 400, schwelleDritt: opt.schwelleDritt ?? 0.3, dunkelRegel: false,
    koerper, verbrannt, klassen, drittgradig,
  };
}

// 3. Messen an einem Bild
function miss(b, modell, mitSam) {
  return messeErgebnis(b, analysiereBild(b.img, MAPPING.schwellen, false, { modell, einbettung: mitSam ? b.einbettung : undefined }));
}
function messeErgebnis(b, r) {
  const n = b.w * b.h, p = r.klassen, t = b.label;
  let tp = 0, fp = 0, fn = 0, wahr = 0, vor = 0;
  const g3 = [0, 0, 0, 0, 0]; // wahres Grad 3 vorhergesagt als 0..4
  const kon = Array.from({ length: 5 }, () => new Array(5).fill(0));
  for (let i = 0; i < n; i++) {
    const a = t[i] > 0, q = p[i] > 0;
    if (a) wahr++; if (q) vor++;
    if (a && q) tp++; else if (q) fp++; else if (a) fn++;
    if (t[i] === 4) g3[p[i]]++;
    kon[t[i]][p[i]]++;
  }
  let kIoU = null, amKoerperFehler = null;
  if (b.koerperLabel) {
    let ti = 0, tu = 0, kw = 0, kv = 0;
    for (let i = 0; i < n; i++) { const a = b.koerperLabel[i] || t[i] > 0, q = r.koerper[i]; if (a && q) ti++; if (a || q) tu++; if (a) kw++; if (q) kv++; }
    kIoU = tu ? ti / tu : null;
    // Für die VKOF entscheidend: Anteil verbrannt (Grad 2–3) an der sichtbaren Körperfläche
    let w23 = 0, v23 = 0; for (let i = 0; i < n; i++) { if (t[i] >= 2) w23++; if (p[i] >= 2 && r.koerper[i]) v23++; }
    let wAlle = wahr, vAlle = 0; for (let i = 0; i < n; i++) if (p[i] > 0 && r.koerper[i]) vAlle++;
    amKoerperFehler = { alle: (vAlle / Math.max(1, kv) - wAlle / Math.max(1, kw)) * 100, grad23: (v23 / Math.max(1, kv) - w23 / Math.max(1, kw)) * 100 };
  }
  let w23b = 0, v23b = 0; for (let i = 0; i < n; i++) { if (t[i] >= 2) w23b++; if (p[i] >= 2) v23b++; }
  return { flaecheWahr: wahr / n, flaecheVor: vor / n, g23Fehler: (v23b - w23b) / n * 100, iou: tp + fp + fn ? tp / (tp + fp + fn) : null, g3, kon, kIoU, amKoerperFehler };
}

function zusammenfassen(m) {
  const mit = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const fehler = m.map((x) => (x.flaecheVor - x.flaecheWahr) * 100);
  const g3 = m.reduce((a, x) => a.map((v, i) => v + x.g3[i]), [0, 0, 0, 0, 0]), g3s = g3.reduce((a, v) => a + v, 0) || 1;
  const kon = m.reduce((a, x) => a.map((z, i) => z.map((v, j) => v + x.kon[i][j])), Array.from({ length: 5 }, () => new Array(5).fill(0)));
  const klIoU = [1, 2, 3, 4].map((k) => { const tp = kon[k][k], fn = kon[k].reduce((a, v) => a + v, 0) - tp, fp = kon.reduce((a, z) => a + z[k], 0) - tp; return tp + fn + fp ? tp / (tp + fn + fp) : null; });
  const ious = m.map((x) => x.iou).filter((v) => v != null), kious = m.map((x) => x.kIoU).filter((v) => v != null);
  const r1 = (v) => Math.round(v * 10) / 10, pz = (v) => Math.round(v * 100);
  const ak = m.map((x) => x.amKoerperFehler).filter(Boolean);
  return {
    // Anteil verbrannt an der sichtbaren Körperfläche (Grundlage der VKOF), nur Bilder mit Körperumriss
    amKoerperFehlerPp: { alle: r1(mit(ak.map((x) => Math.abs(x.alle)))), alleVerzerrung: r1(mit(ak.map((x) => x.alle))), grad23: r1(mit(ak.map((x) => Math.abs(x.grad23)))), grad23Verzerrung: r1(mit(ak.map((x) => x.grad23))) },
    // Grad-2–3-Fläche in Prozentpunkten des Bildes, alle Bilder
    grad23Pp: { fehler: r1(mit(m.map((x) => Math.abs(x.g23Fehler)))), verzerrung: r1(mit(m.map((x) => x.g23Fehler))) },
    koerperIoU: pz(mit(kious)), verbranntIoU: pz(mit(ious)),
    flaecheVerzerrungPp: r1(mit(fehler)), flaecheMittlererFehlerPp: r1(mit(fehler.map(Math.abs))),
    flaecheMedianFehlerPp: r1(fehler.map(Math.abs).sort((a, b) => a - b)[Math.floor(fehler.length / 2)]),
    klassenIoU: klIoU.map((v) => (v == null ? null : pz(v))),
    grad3: { erkannt: pz(g3[4] / g3s), alsGrad2: pz((g3[2] + g3[3]) / g3s), alsGrad1: pz(g3[1] / g3s), verpasst: pz(g3[0] / g3s) },
  };
}

// 4. Kreuzvalidierung beider Varianten, mehrere Schwellen
export async function kreuzvalidierung({ schwellen = [0.4, 0.5, 0.6, 0.7], dritt = [0.3, 0.5], grad23 = [null], varianten = [{ name: 'bisher', sam: false }, { name: 'mitSam', sam: true }] } = {}) {
  const erg = {};
  for (const variante of varianten) {
    const mitSam = variante.sam, name = variante.name, proSchwelle = {};
    for (let g = 0; g < GRUPPEN; g++) {
      T.status = `Kreuzvalidierung ${name}: Gruppe ${g + 1}/${GRUPPEN} lernen …`;
      const lern = T.bilder.filter((b) => b.gruppe !== g), test = T.bilder.filter((b) => b.gruppe === g);
      if (!test.length) continue;
      const modell = await trainiere(lern, mitSam, variante);
      for (const s of schwellen) for (const d of dritt) for (const g23 of grad23) {
        const key = `${s}/${d}/${g23}`, mm = { ...modell, schwelle: s, schwelleDritt: d, schwelleGrad23: g23 };
        T.status = `Kreuzvalidierung ${name}: Gruppe ${g + 1}/${GRUPPEN} messen (Schwelle ${key}) …`;
        for (const b of test) { (proSchwelle[key] = proSchwelle[key] || []).push(miss(b, mm, mitSam)); await warte(); }
      }
    }
    erg[name] = Object.fromEntries(Object.entries(proSchwelle).map(([k, m]) => [k, zusammenfassen(m)]));
  }
  T.ergebnisse.kreuzvalidierung = Object.assign(T.ergebnisse.kreuzvalidierung || {}, erg);
  T.status = 'Kreuzvalidierung fertig';
  return erg;
}

// 4b. Körperumriss mit dem SAM-Masken-Teil nachzeichnen: vorher/nachher an den Bildern mit Körperumriss
//     (Modelle wieder ohne das jeweilige Testbild gelernt)
export async function koerperTest(variante, { schwelle = 0.4, schwelleDritt = 0.3, sicher = 0.85, anzahl = 6 } = {}) {
  const mitUmriss = T.bilder.filter((b) => b.koerperLabel);
  const gruppen = [...new Set(mitUmriss.map((b) => b.gruppe))];
  const vorher = [], nachher = [];
  for (const g of gruppen) {
    T.status = `Körpertest: Gruppe ${g + 1} lernen …`;
    const modell = { ...(await trainiere(T.bilder.filter((b) => b.gruppe !== g), true, variante)), schwelle, schwelleDritt };
    for (const b of mitUmriss.filter((x) => x.gruppe === g)) {
      T.status = `Körpertest: ${b.pfad}`;
      if (!b.einbettung.roh) b.einbettung = await SAM.einbettung(b.img); // Masken-Teil braucht die vollständige Einbettung
      vorher.push(miss(b, modell, true));
      const r = analysiereBild(b.img, MAPPING.schwellen, false, { modell, einbettung: b.einbettung, regionen: true });
      const k = await koerperMitSam(r, b.einbettung, modell, { sicher, anzahl });
      nachher.push(k ? missMit(b, modell, k) : miss(b, modell, true));
      await warte();
    }
  }
  const erg = { vorher: zusammenfassen(vorher), nachher: zusammenfassen(nachher), bilder: vorher.length };
  T.ergebnisse.koerperTest = erg; T.status = 'Körpertest fertig';
  return erg;
}
function missMit(b, modell, koerperVorgabe) {
  const alt = analysiereBild;
  // gleiche Messung wie miss(), aber mit vorgegebener Körpermaske
  const r = alt(b.img, MAPPING.schwellen, false, { modell, einbettung: b.einbettung, koerperVorgabe });
  return messeErgebnis(b, r);
}

// 5. Endmodell mit SAM an allen Bildern lernen und als public/modell-sam.js speichern
export async function endmodell({ schwelle, schwelleDritt, schwelleGrad23 = null, pca, info }) {
  T.status = 'Endmodell lernen …';
  const modell = { ...(await trainiere(T.bilder, true, { schwelle, schwelleDritt, pca })), schwelleGrad23 };
  const r = await fetch('/api/modell', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ziel: 'sam', modell, info }) });
  T.status = 'Endmodell gespeichert: ' + JSON.stringify(await r.json());
  return T.status;
}
