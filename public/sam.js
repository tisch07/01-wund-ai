// BurnLens · Bildmerkmale aus dem vortrainierten Segmentierungsmodell SlimSAM (Apache-2.0)
// Läuft komplett im Browser (ONNX Runtime, WebAssembly). Alle Dateien liegen in public/vendor/,
// es wird nichts aus dem Internet geladen und das Foto verlässt das Gerät nicht.
//
// SAM zerlegt das Bild in ein Raster von 64 × 64 Feldern und beschreibt jedes Feld mit 256 Zahlen
// („Einbettung“). Diese Beschreibung kennt Objekte, Ränder und Oberflächen aus Millionen Fotos.
// mapping.js mittelt sie je Teilfläche und gibt sie den Entscheidungswäldern als zusätzliche Merkmale.
import { env, SamModel, AutoProcessor, RawImage, Tensor } from './vendor/transformers.min.js';

env.allowRemoteModels = false;          // nie aus dem Internet laden
env.allowLocalModels = true;
env.localModelPath = new URL('./vendor/models/', import.meta.url).href;
// Genau die mitgelieferten Laufzeitdateien verwenden (keine anderen Varianten nachladen)
env.backends.onnx.wasm.wasmPaths = {
  mjs: new URL('./vendor/ort-wasm-simd-threaded.mjs', import.meta.url).href,
  wasm: new URL('./vendor/ort-wasm-simd-threaded.wasm', import.meta.url).href,
};
env.backends.onnx.wasm.numThreads = 1;  // ohne besondere Server-Header nur ein Thread möglich

// Manche Hosts (z. B. claude.ai-Artifacts) liefern keine .onnx-Dateien aus. Dort liegen die Modelldateien
// zusätzlich als „….onnx.wasm“ (gleicher Inhalt). Fehlt die .onnx-Datei, wird dieser Name versucht.
{
  const f0 = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    const s = typeof u === 'string' ? u : (u && u.url) || String(u);
    if (!/\.onnx(\?|$)/.test(s)) return f0(u, o);
    const r = await f0(u, o).catch(() => null);
    return r && r.ok ? r : f0(s.replace(/\.onnx(\?|$)/, '.onnx.wasm$1'), o);
  };
}

const MODELL = 'Xenova/slimsam-77-uniform';
let laden = null;

function lade() {
  if (!laden) {
    laden = Promise.all([
      SamModel.from_pretrained(MODELL, { dtype: 'q8', device: 'wasm' }),
      AutoProcessor.from_pretrained(MODELL),
    ]).then(([model, processor]) => ({ model, processor }));
    laden.catch(() => { laden = null; });
  }
  return laden;
}

// Einbettung für ein Bild (HTMLImageElement oder Canvas).
// Rückgabe: { daten: Float32Array (256 × 64 × 64, Kanal zuerst), raster: 64, kanaele: 256, skala }
//   skala: Pixel des Originalbilds → Pixel der SAM-Eingabe (längere Seite = 1024)
async function einbettung(bild) {
  const { model, processor } = await lade();
  const c = document.createElement('canvas');
  c.width = bild.naturalWidth || bild.width; c.height = bild.naturalHeight || bild.height;
  c.getContext('2d').drawImage(bild, 0, 0);
  const raw = RawImage.fromCanvas(c);
  const eingabe = await processor(raw);
  const roh = await model.get_image_embeddings(eingabe);
  const [, kanaele, raster] = roh.image_embeddings.dims;
  const groesse = eingabe.reshaped_input_sizes[0]; // [h, w] nach dem Skalieren
  return {
    daten: roh.image_embeddings.data, kanaele, raster,
    skala: groesse[1] / c.width, breite: c.width, hoehe: c.height,
    roh, original_sizes: eingabe.original_sizes, reshaped_input_sizes: eingabe.reshaped_input_sizes,
  };
}

// Maske aus Punkten: punkte = [[x, y, 1 = gehört dazu | 0 = gehört nicht dazu], …] in Pixeln der
// Auswertungsgröße w × h. Rückgabe: drei Masken-Vorschläge (Uint8Array w × h) mit SAM-Gütewert.
async function masken(e, punkte, w, h) {
  const { model, processor } = await lade();
  const fx = e.breite / w * e.skala, fy = e.hoehe / h * e.skala;
  const input_points = new Tensor('float32', Float32Array.from(punkte.flatMap(([x, y]) => [(x + 0.5) * fx, (y + 0.5) * fy])), [1, 1, punkte.length, 2]);
  const input_labels = new Tensor('int64', BigInt64Array.from(punkte.map((p) => BigInt(p[2]))), [1, 1, punkte.length]);
  const aus = await model({ ...e.roh, input_points, input_labels });
  const [m] = await processor.post_process_masks(aus.pred_masks, e.original_sizes, e.reshaped_input_sizes);
  const [, anzahl, H, W] = m.dims, d = m.data, guete = Array.from(aus.iou_scores.data);
  const ergebnis = [];
  for (let k = 0; k < anzahl; k++) {
    const a = new Uint8Array(w * h), basis = k * H * W;
    for (let y = 0; y < h; y++) {
      const yy = Math.min(H - 1, Math.floor((y + 0.5) * H / h));
      for (let x = 0; x < w; x++) a[y * w + x] = d[basis + yy * W + Math.min(W - 1, Math.floor((x + 0.5) * W / w))] ? 1 : 0;
    }
    ergebnis.push({ maske: a, guete: guete[k] });
  }
  return ergebnis;
}

window.SAM = { lade, einbettung, masken, name: MODELL };
window.dispatchEvent(new Event('sam-bereit'));
