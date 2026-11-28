// Lädt die Bibliothek transformers.js (Apache-2.0) nach public/vendor/, falls sie fehlt.
// Sie liegt nicht im Git-Repository, weil GitHubs Geheimnis-Scanner in der Datei fälschlich einen
// API-Schlüssel meldet (es sind nur Klassennamen wie „MistralModel“).
// Aufruf einmalig nach dem Klonen:  node vendor-laden.js
// Ohne diese Datei läuft die App trotzdem, dann ohne SAM mit dem bisherigen Modell (modell.js).
const fs = require('fs');
const path = require('path');

const DATEIEN = [
  {
    ziel: path.join(__dirname, 'public', 'vendor', 'transformers.min.js'),
    url: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js',
  },
];

(async () => {
  for (const d of DATEIEN) {
    if (fs.existsSync(d.ziel)) { console.log('vorhanden:', path.relative(__dirname, d.ziel)); continue; }
    const r = await fetch(d.url);
    if (!r.ok) throw new Error(`Download fehlgeschlagen (${r.status}): ${d.url}`);
    fs.mkdirSync(path.dirname(d.ziel), { recursive: true });
    fs.writeFileSync(d.ziel, Buffer.from(await r.arrayBuffer()));
    console.log('geladen:', path.relative(__dirname, d.ziel));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
