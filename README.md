# 01 · Wund-AI

> Prototyp für den AKKI Hackathon 2026. Nur Testbilder, kein Medizinprodukt, kein Ersatz für ärztliche Beurteilung.

**Bereich:** Präklinisch und stationär

**Idee:** Wundfoto hochladen, die KI zeigt ein Wahrscheinlichkeitsprofil der Verbrennungstiefe an. Keine feste Einschätzung, keine Diagnose.

**Für wen:** Ärztinnen und Ärzte sowie Notfallsanitäterinnen und Notfallsanitäter. Langfristig vielleicht auch ambulant für nicht medizinisches Personal.

## Warum
Die Einschätzung der Verbrennungstiefe hängt stark von der untersuchenden Person ab und ist für die Therapieentscheidung zeitkritisch.

## Was am Ende stehen soll
Ablauf in 5 Screens plus Bericht (Details in `KONZEPT.md`):
1. **Patientenassessment:** Alter, Geschlecht, Unfallzeitpunkt
2. **Body Mapping:** betroffene Körperregion(en) auswählen, vor dem Foto
3. **Image Acquisition:** standardisierte Fotografie mit Kameraführung, Prüfung von Bildschärfe, Belichtung und Vollständigkeit
4. **Clinical Assessment:** klinische Befundmatrix zum Anklicken
   - Wundgrund: rosig, marmoriert, weißlich, nekrotisch, unklar
   - Blasenbildung: vorhanden, fehlend, unklar
   - Rekapillarisierung: erhalten, verzögert, fehlend, unklar
   - Sensibilität: erhalten, reduziert, aufgehoben, unklar
   - Wundoberfläche: feucht, trocken, lederartig, unklar
5. **Burn Depth Profiling:** anatomische Tiefenskala (Burn Depth Scale mit Hautquerschnitt), KI-generierte Segmentierungsmaske als topografische Tiefenkarte (Burn Depth Mapping), Wahrscheinlichkeitsprofil, diagnostischer Tiefenkorridor, sichtbare Unsicherheiten
6. **Burn Assessment Report:** Zusammenfassung auf einer Seite

Immer gilt: keine Ampel, keine feste Diagnose. Im Ergebnis stehen immer „Eine vollschichtige Schädigung kann nicht sicher ausgeschlossen werden.“ und „Eine klinische Mitbeurteilung ist erforderlich.“ Der Hinweis „Prototyp“ ist jederzeit sichtbar.

**Gestaltung:** Farbkonzept „Clinical Blue“. **Zielplattform:** Flutter-App für iPhone, Android und iPad. Für den Hackathon: Web-Prototyp im Browser.

**Erfolgskriterium:** Demo mit den vorhandenen Testbildern des Teams.

## So startet ihr
1. Oben auf **Code → Download ZIP** klicken und entpacken.
2. Im entpackten Ordner ein Terminal öffnen und `claude` eingeben.
3. `SPICKZETTEL.md` öffnen und mit Block 1 beginnen.
4. Zwischenstände hochladen: siehe `GITHUB_ANLEITUNG.md`.

## Was in diesem Repo liegt
| Datei | Wofür |
|---|---|
| `SPICKZETTEL.md` | Umsetzungsplan für 8 Stunden, Block für Block |
| `KONZEPT.md` | App-Konzept: 5 Screens, Bericht, Farbkonzept, Technik, Umsetzungsstand |
| `spec.md` | Medizinische Vorgaben: Burn Depth Scale, Pflichtsätze, was die App nie tut. Nur das Medizin-Team ändert sie. |
| `server.js` | Kleiner Server, liefert die Seite aus. Start: `node --env-file=.env server.js` |
| `vendor-laden.js` | Nur falls `public/vendor/transformers.min.js` fehlt: `node vendor-laden.js` lädt sie nach (0,6 MB, Apache-2.0). GitHubs Geheimnis-Scanner meldet in dieser Datei fälschlich einen API-Schlüssel (dort stehen nur Klassennamen wie „MistralModel“); sie wurde nach Prüfung als Fehlalarm freigegeben. Ohne sie läuft die App ohne SAM mit dem bisherigen Modell. |
| `public/index.html` | Die App: Foto-Upload, Vorschau, Befund mit Burn Depth Scale. Beispielbefunde unter `?demo=1` |
| `public/mapping.js` | Farbanalyse für das Burn Depth Mapping (Regeln und Schwellen, siehe `spec.md` 3d). Wird von App und Markier-Werkzeug genutzt. |
| `public/modell.js` | Gelerntes zweistufiges Modell (verbrannt ja/nein mit hoher Sensitivität, dann Klasse), aus den Team-Markierungen gelernt; Messwerte stehen im Dateikopf |
| `public/iphone.html` | Präsentation: zwei bedienbare iPhone-Mockups mit der echten App (vollständige Erfassung und Schnellmodus). Öffnen: `http://localhost:3000/iphone.html`. Online ohne Laptop (läuft komplett im Browser, ohne Claude-API): https://claude.ai/artifact/A5NvpbZLuRdXiwMCxzPUcU – privat, Freigabe über das Teilen-Menü. Dort liegen die Modelldateien als `.onnx.wasm` (Artifacts liefern kein `.onnx` aus; `sam.js` fällt automatisch darauf zurück). |
| `public/sam.js` | Anbindung des vortrainierten Segmentierungsmodells SlimSAM (Apache-2.0). Läuft im Browser, lädt nichts aus dem Internet, das Foto verlässt das Gerät nicht. Liefert Bildmerkmale und zeichnet den Körperumriss nach. |
| `public/modell-sam.js` | Gelerntes Modell, das zusätzlich die SAM-Merkmale nutzt. Fehlt SAM, gilt automatisch `modell.js`. Messwerte im Dateikopf. |
| `public/vendor/` | Mitgelieferte Dateien: transformers.js 4.3.2, ONNX Runtime (WebAssembly), SlimSAM-Modell (zusammen ca. 29 MB, Apache-2.0) |
| `public/vercel.json`, `public/robots.txt`, `public/.vercelignore` | **Online: https://wund-ai.vercel.app** (öffentlich, nicht in Suchmaschinen; Projekt „wund-ai“ im Vercel-Konto Tisch07). Kostenloses Hosting auf Vercel (Hobby): Projekt aus GitHub importieren, **Root Directory `public`**, Framework „Other“, kein Build-Befehl. Startseite `/` = iPhone-Mockup (am Handy die App bildschirmfüllend), App unter `/index.html`. Suchmaschinen ausgesperrt, Markier-Werkzeug online ausgeblendet. Jeder Push auf GitHub wird automatisch neu veröffentlicht. Die Claude-Anbindung ist online nicht aktiv. |
| `public/werkzeug/artifact-bauen.js` | Erzeugt aus `public/iphone.html` die Startseite des Online-Prototyps (claude.ai-Artifact): `node public/werkzeug/artifact-bauen.js <Zieldatei>` |
| `public/werkzeug/sam-training.js` | Training und ehrliche Messung (Kreuzvalidierung nach Bildgruppen) der Modelle mit und ohne SAM, nur am eigenen Rechner |
| `backup/` | Lokale Sicherung vor dem Einbau von SAM (nicht auf GitHub, enthält private Markierungen). Git-Markierung: `backup-vor-segmentierungsmodell` |
| `public/markieren.html` | Markier-Werkzeug fürs Team: Testbilder aus `daten/` markieren (Pinsel, Zauberstab, Tastenkürzel), mit dem App-Vorschlag vergleichen, Farbschwellen abstimmen. Nur über den Server öffnen: `http://localhost:3000/markieren.html` |
| `daten/markierungen/` | Vom Team gespeicherte Markierungen (eine JSON-Datei pro Bild), Grundlage zum Abstimmen der Farbanalyse |
| `daten/privat/` | Eigene Fotos des Teams (mit Einwilligung). **Nur lokal:** per `.gitignore` von GitHub ausgeschlossen, ebenso ihre Markierungen (`daten/markierungen/privat__*`). Der Server zeigt sie nur am eigenen Rechner, nicht im WLAN. |
| `LITERATUR.md` | Literaturgrundlage für die medizinischen Vorgaben (Entwurf) |
| `prompt/system.md` | Systemprompt für die KI-Auswertung (Entwurf) |
| `CLAUDE.md`, `AGENTS.md` | Dieselben Regeln für den Coding-Agenten (Claude Code liest die erste, Codex die zweite Datei) |
| `GITHUB_ANLEITUNG.md` | Eure Arbeit auf GitHub bringen, ohne Git-Kenntnisse |
| `daten/QUELLEN.md` | Herkunft, Lizenz und Grenzen der Bilder. Bitte vor dem Testen lesen. |
| `daten/testbilder/` | 25 frei lizenzierte Fotos von Verbrennungen und ähnlichen Hautschäden mit `referenz.csv` |
| `daten/kontrollbilder/` | 100 Kontrollbilder: gesunde Haut und Wunden, die keine Verbrennungen sind |

## Stolpersteine
- Wenig eigenes Bildmaterial verfügbar
- Beleuchtung und Bildqualität beeinflussen das Ergebnis stark
- Ein Foto zeigt nie die ganze Klinik (Rekapillarisierung, Sensibilität, Verlauf): Das gehört in die Limitationen
- Verbrennungen und Verbrühungen sind dynamisch: Innerhalb von 24–72 Stunden kann es zu einer Nachtiefung kommen. Ein Foto ist nur eine Momentaufnahme, deshalb wird der Unfallzeitpunkt erfasst.

## Für Erfahrene
- Freie Modellwahl: Claude Vision oder ein anderes Bildmodell
- Zusätzlich die betroffene Körperoberfläche schätzen lassen
- Zwei Modelle auf denselben Testbildern vergleichen
