// BurnLens · Körperregion im Foto automatisch erkennen (Vorschlag, ärztlich zu bestätigen)
//
// Das vortrainierte Modell „MediaPipe Pose Landmarker (lite)“ von Google (Apache-2.0) findet 33 Körperpunkte
// (Gesicht, Schultern, Ellbogen, Handgelenke, Finger, Hüfte, Knie, Knöchel, Ferse, Zehen).
// Läuft komplett im Browser (WebAssembly), alle Dateien liegen in public/vendor/mediapipe/, das Foto verlässt
// das Gerät nicht. Aus den Punkten werden Körperteile als Linien bzw. Flächen gebaut; jedes Körperpixel der
// Markierung (mapping.js) wird dem nächstgelegenen Körperteil zugeordnet. Regionen mit genug Fläche werden
// vorgeschlagen. Bei Nahaufnahmen ohne erkennbare Körperhaltung gibt es keinen Vorschlag.
import { FilesetResolver, PoseLandmarker } from './vendor/mediapipe/vision_bundle.mjs';

const GRUND = new URL('./vendor/mediapipe/', import.meta.url).href;

// Vorläufige Werte (ENTWURF, an den Testbildern prüfen)
export const KOERPER_VORGABEN = {
  minSichtbar: 0.5,      // Punkt gilt als gesehen ab dieser Sichtbarkeit (0–1)
  minPunkte: 4,          // so viele gesehene Punkte braucht ein Vorschlag mindestens
  minAnteil: 0.05,       // Region wird vorgeschlagen ab diesem Anteil an der Körperfläche im Foto
  beckenAnteil: 0.3,     // Gesäß: oberes Drittel zwischen Hüfte und Knie (nur Ansicht von hinten)
};

let laden = null;
export function lade() {
  if (!laden) {
    laden = (async () => {
      const dateien = await FilesetResolver.forVisionTasks(GRUND + 'wasm');
      return PoseLandmarker.createFromOptions(dateien, {
        baseOptions: { modelAssetPath: GRUND + 'pose_landmarker_lite.task', delegate: 'CPU' },
        runningMode: 'IMAGE', numPoses: 1,
      });
    })();
    laden.catch(() => { laden = null; });
  }
  return laden;
}

// Körperpunkte für ein Bild (HTMLImageElement/Canvas). Rückgabe: Liste mit {x, y, sichtbar} (x, y: 0–1) oder null.
export async function punkte(bild) {
  const modell = await lade();
  const e = modell.detect(bild);
  const p = e && e.landmarks && e.landmarks[0];
  if (!p) return null;
  return p.map((q) => ({ x: q.x, y: q.y, sichtbar: q.visibility == null ? 1 : q.visibility }));
}

const abstandZuStrecke = (px, py, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l)) : 0;
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
};
function imVieleck(px, py, ecken) {
  let drin = false;
  for (let i = 0, j = ecken.length - 1; i < ecken.length; j = i++) {
    const a = ecken[i], b = ecken[j];
    if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x) drin = !drin;
  }
  return drin;
}
const mitte = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Aus Körperpunkten und Markierung (w × h, koerper = 1 für Körperpixel, klassen > 0 = verbrannt) die Regionen ableiten.
// Rückgabe: { regionen: [...ids], anteile: {id: Anteil an der Körperfläche}, verbrannt: {id: Anteil an der Verbrennung},
//            ansicht: 'vorne' | 'hinten', punkteGesehen } oder { regionen: [], grund }
export function regionenAusPunkten(p, m, V = KOERPER_VORGABEN) {
  if (!p) return { regionen: [], grund: 'keine Körperhaltung erkannt' };
  const { w, h } = m;
  const P = p.map((q) => ({ x: q.x * w, y: q.y * h, s: q.sichtbar }));
  const gesehen = (i) => P[i].s >= V.minSichtbar;
  const anzahl = P.filter((q) => q.s >= V.minSichtbar && q.x >= 0 && q.x <= w && q.y >= 0 && q.y <= h).length;
  if (anzahl < V.minPunkte) return { regionen: [], grund: 'zu wenig Körper im Bild (Nahaufnahme?)' };

  // Ansicht: rechte → linke Schulter gekreuzt mit Schulter → Hüfte. Positiv = von vorne (auch bei liegenden Personen).
  const sMitte = mitte(P[11], P[12]), hMitte = mitte(P[23], P[24]);
  const s = { x: P[11].x - P[12].x, y: P[11].y - P[12].y }, d = { x: hMitte.x - sMitte.x, y: hMitte.y - sMitte.y };
  const vorne = s.x * d.y - s.y * d.x >= 0;
  const rumpf = vorne ? 'rumpf_vorne' : 'ruecken';
  const breite = Math.max(1, Math.hypot(s.x, s.y));

  // Körperteile: Strecken mit halber Dicke; Rumpf als Viereck; Kopf als Kreis
  const teile = [];
  const strecke = (region, i, j, dicke) => { if (Math.max(P[i].s, P[j].s) >= 0.3) teile.push({ region, a: P[i], b: P[j], r: dicke * breite }); };
  strecke('arm_li', 11, 13, 0.14); strecke('arm_li', 13, 15, 0.11);
  strecke('arm_re', 12, 14, 0.14); strecke('arm_re', 14, 16, 0.11);
  strecke('hand_li', 15, 19, 0.1); strecke('hand_li', 15, 17, 0.1); strecke('hand_li', 15, 21, 0.08);
  strecke('hand_re', 16, 20, 0.1); strecke('hand_re', 16, 18, 0.1); strecke('hand_re', 16, 22, 0.08);
  strecke('bein_li', 23, 25, 0.22); strecke('bein_li', 25, 27, 0.15);
  strecke('bein_re', 24, 26, 0.22); strecke('bein_re', 26, 28, 0.15);
  strecke('fuss_li', 27, 29, 0.1); strecke('fuss_li', 29, 31, 0.1); strecke('fuss_li', 27, 31, 0.1);
  strecke('fuss_re', 28, 30, 0.1); strecke('fuss_re', 30, 32, 0.1); strecke('fuss_re', 28, 32, 0.1);
  if (!vorne && Math.max(P[25].s, P[26].s) >= 0.3) {
    const k = mitte(P[25], P[26]), u = { x: hMitte.x + (k.x - hMitte.x) * V.beckenAnteil, y: hMitte.y + (k.y - hMitte.y) * V.beckenAnteil };
    teile.push({ region: 'gesaess', a: hMitte, b: u, r: 0.35 * breite });
  }
  const gesicht = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => P[i].s >= 0.3).map((i) => P[i]);
  const kopf = gesicht.length ? { x: gesicht.reduce((a, q) => a + q.x, 0) / gesicht.length, y: gesicht.reduce((a, q) => a + q.y, 0) / gesicht.length } : null;
  if (kopf) {
    teile.push({ region: 'kopf', a: kopf, b: kopf, r: Math.max(0.35 * breite, gesehen(7) && gesehen(8) ? 0.6 * Math.hypot(P[7].x - P[8].x, P[7].y - P[8].y) : 0) });
    teile.push({ region: 'kopf', a: kopf, b: sMitte, r: 0.12 * breite }); // Hals
  }
  const rumpfEcken = [P[11], P[12], P[24], P[23]];
  const mitRumpf = Math.max(P[11].s, P[12].s) >= 0.3 && Math.max(P[23].s, P[24].s) >= 0.3;

  // Jedes Körperpixel (jedes 2. in jeder Richtung) dem nächsten Körperteil zuordnen
  const flaeche = {}, brand = {};
  let summe = 0, summeBrand = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = y * w + x;
      if (m.koerper && !m.koerper[i]) continue;
      let beste = null, bAbst = Infinity;
      if (mitRumpf && imVieleck(x, y, rumpfEcken)) { beste = rumpf; bAbst = 0; }
      for (const t of teile) {
        const a = abstandZuStrecke(x, y, t.a, t.b) - t.r;
        if (a < bAbst) { bAbst = a; beste = t.region; }
      }
      if (mitRumpf && bAbst > 0) {
        // Abstand zum Rumpf-Rand
        let r = Infinity;
        for (let k = 0; k < 4; k++) r = Math.min(r, abstandZuStrecke(x, y, rumpfEcken[k], rumpfEcken[(k + 1) % 4]));
        if (r < bAbst) { bAbst = r; beste = rumpf; }
      }
      if (!beste) continue;
      flaeche[beste] = (flaeche[beste] || 0) + 1; summe++;
      if (m.klassen && m.klassen[i] > 0) { brand[beste] = (brand[beste] || 0) + 1; summeBrand++; }
    }
  }
  if (!summe) return { regionen: [], grund: 'kein Körper im Bild erkannt' };
  const anteile = {}, verbrannt = {};
  for (const k of Object.keys(flaeche)) anteile[k] = flaeche[k] / summe;
  for (const k of Object.keys(brand)) verbrannt[k] = brand[k] / summeBrand;
  // Eine Region gilt nur, wenn mindestens einer IHRER Punkte gesehen wurde und im Bild liegt
  // (sonst „errät“ das Modell z. B. Knie unterhalb des Bildrands).
  const imBild = (i) => gesehen(i) && P[i].x >= 0 && P[i].x <= w && P[i].y >= 0 && P[i].y <= h;
  const EIGENE = {
    kopf: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rumpf_vorne: [11, 12, 23, 24], ruecken: [11, 12, 23, 24], gesaess: [23, 24],
    arm_li: [13, 15], arm_re: [14, 16], hand_li: [17, 19, 21], hand_re: [18, 20, 22],
    bein_li: [25, 27], bein_re: [26, 28], fuss_li: [29, 31], fuss_re: [30, 32],
  };
  const belegt = (k) => (EIGENE[k] || []).some(imBild);
  // Regionen mit genug Körperfläche; verbrannte Regionen auch bei kleiner Fläche (sonst fehlt die Wunde)
  const regionen = Object.keys(anteile).filter((k) => belegt(k) && (anteile[k] >= V.minAnteil || (verbrannt[k] || 0) >= 0.2));
  if (!regionen.length) return { regionen: [], grund: 'Körperregion nicht sicher erkannt', anteile, verbrannt };
  return { regionen, anteile, verbrannt, ansicht: vorne ? 'vorne' : 'hinten', punkteGesehen: anzahl };
}

// Komplett: Bild → Vorschlag
export async function erkenne(bild, m) {
  return regionenAusPunkten(await punkte(bild), m);
}
