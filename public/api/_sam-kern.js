// BurnLens · SAM-Bildanalyse auf dem Server (für Handys, deren Browser zu wenig Arbeitsspeicher hat)
//
// Eingabe:  das Foto als rohe RGB-Pixel, bereits im Browser verkleinert (längere Seite 1024 Pixel).
//           Aufbau: 2 Byte Breite, 2 Byte Höhe (little endian), dann Breite × Höhe × 3 Byte (R, G, B).
// Ausgabe:  die SAM-Einbettung 256 × 64 × 64 als 16-Bit-Gleitkommazahlen (2 MB).
//
// Das Foto wird nur im Arbeitsspeicher verarbeitet, nicht gespeichert und nicht geloggt.
// Gleiches Modell wie im Browser (public/vendor/models/Xenova/slimsam-77-uniform, Apache-2.0).
const path = require('path');
const ort = require('onnxruntime-web');

ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';

const MODELL = path.join(__dirname, '..', 'vendor', 'models', 'Xenova', 'slimsam-77-uniform', 'onnx', 'vision_encoder_quantized.onnx');
const SEITE = 1024;
const MITTEL = [0.485, 0.456, 0.406], STREUUNG = [0.229, 0.224, 0.225]; // aus preprocessor_config.json

let sitzung = null;
function lade() {
  if (!sitzung) {
    sitzung = ort.InferenceSession.create(MODELL);
    sitzung.catch(() => { sitzung = null; });
  }
  return sitzung;
}

// Wie der SamProcessor: Werte auf 0…1, normalisieren, rechts/unten mit 0 auf 1024 × 1024 auffüllen
function eingabeTensor(puffer) {
  if (puffer.length < 4) throw new Error('Bilddaten fehlen');
  const w = puffer.readUInt16LE(0), h = puffer.readUInt16LE(2);
  if (!w || !h || w > SEITE || h > SEITE || puffer.length !== 4 + w * h * 3) throw new Error('Bildgröße passt nicht');
  const flaeche = SEITE * SEITE, x = new Float32Array(3 * flaeche);
  for (let y = 0; y < h; y++) {
    for (let s = 0; s < w; s++) {
      const q = 4 + (y * w + s) * 3, z = y * SEITE + s;
      for (let k = 0; k < 3; k++) x[k * flaeche + z] = (puffer[q + k] / 255 - MITTEL[k]) / STREUUNG[k];
    }
  }
  return new ort.Tensor('float32', x, [1, 3, SEITE, SEITE]);
}

// 32-Bit-Gleitkomma → 16 Bit (halbe Genauigkeit reicht, die Werte werden ohnehin je Teilfläche gemittelt)
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function halb(v) {
  f32[0] = v; const b = u32[0];
  const vz = (b >>> 16) & 0x8000, e = ((b >>> 23) & 0xff) - 112, m = b & 0x7fffff;
  if (e <= 0) return vz;                         // sehr kleine Werte → 0
  if (e >= 31) return vz | 0x7bff;               // sehr große Werte → größter Wert
  return vz | (e << 10) | ((m + 0x1000) >>> 13 > 0x3ff ? 0x3ff : (m + 0x1000) >>> 13);
}

async function einbettung(puffer) {
  const s = await lade();
  const aus = await s.run({ pixel_values: eingabeTensor(puffer) });
  const d = aus.image_embeddings.data, ergebnis = Buffer.alloc(d.length * 2);
  for (let i = 0; i < d.length; i++) ergebnis.writeUInt16LE(halb(d[i]), i * 2);
  return { daten: ergebnis, dims: aus.image_embeddings.dims };
}

module.exports = { einbettung, lade, SEITE };
