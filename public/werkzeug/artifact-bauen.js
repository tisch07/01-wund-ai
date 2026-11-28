// Baut aus public/iphone.html die Startseite für den Online-Prototyp (claude.ai-Artifact).
// Aufruf: node public/werkzeug/artifact-bauen.js <Zieldatei>
// Übernimmt den Teil zwischen ARTIFACT-START und ARTIFACT-ENDE, entfernt </head><body>
// (das Artifact ergänzt das HTML-Gerüst selbst) und lädt die App als app.html statt index.html.
const fs = require('fs');
const path = require('path');

const quelle = fs.readFileSync(path.join(__dirname, '..', 'iphone.html'), 'utf8');
const a = quelle.indexOf('-->', quelle.indexOf('<!-- ARTIFACT-START')) + 3;
const b = quelle.indexOf('<!-- ARTIFACT-ENDE');
if (a < 3 || b < 0) throw new Error('Markierungen ARTIFACT-START/ENDE fehlen');
const seite = quelle.slice(a, b)
  .replace(/<\/head>\s*<body>/, '')
  .replace('data-app="index.html"', 'data-app="app.html"')
  .trim() + '\n';
const ziel = process.argv[2];
if (!ziel) throw new Error('Zieldatei angeben');
fs.writeFileSync(ziel, seite);
console.log('geschrieben:', ziel, seite.length, 'Zeichen');
