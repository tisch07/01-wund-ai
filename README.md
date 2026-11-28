<img src="public/logo.svg" width="96" height="96" alt="BurnLens Logo" align="right">

# BurnLens

**Verbrennungen einschätzen: verbrannte Körperoberfläche aus dem Foto, Empfehlung nach Leitlinie.**
Prototyp für den AKKI Hackathon 2026.

> **Prototyp – nur Testdaten. Kein Ersatz für ärztliche Beurteilung.**
> Kein Medizinprodukt. Alle medizinischen Schwellen und Empfehlungen sind ein Entwurf und vom Medizin-Team zu prüfen.

| | |
|---|---|
| **Online ausprobieren** | **https://wund-ai.vercel.app** (am Laptop zwei bedienbare iPhones, am Handy die App bildschirmfüllend) · QR-Code unten |
| **Präsentation** | [PowerPoint herunterladen](https://wund-ai.vercel.app/burnlens-praesentation.pptx) (2,7 MB, auch auf der Präsentationsseite verlinkt) |
| **Lokal starten** | `node --env-file=.env server.js`, dann http://localhost:3000 |
| **Für wen** | Notärztinnen und Notärzte, Notfallsanitäterinnen und Notfallsanitäter, Klinik (Notaufnahme, Verbrennungsmedizin) |
| **Ausführlich** | [Bedienung Schritt für Schritt](docs/BEDIENUNG.md) · [Technik, Modell und Messwerte](docs/TECHNIK.md) · [Medizinische Vorgaben](spec.md) · [Literatur](LITERATUR.md) |

![Präsentationsseite mit zwei bedienbaren iPhones](docs/bilder/12-praesentation.jpg)

<table><tr>
<td><img src="docs/bilder/qr-wund-ai.svg" width="150" alt="QR-Code zu https://wund-ai.vercel.app"></td>
<td><b>Mit dem Handy scannen</b><br>öffnet https://wund-ai.vercel.app<br><sub>Zum Drucken: <a href="docs/bilder/qr-wund-ai.svg">SVG</a> (beliebig groß) · <a href="docs/bilder/qr-wund-ai.png">PNG</a> (592 × 592 Pixel).<br>Neu erzeugen: <code>node public/werkzeug/qr-erzeugen.js https://wund-ai.vercel.app docs/bilder qr-wund-ai</code></sub></td>
</tr></table>

---

## Worum es geht

Bei Verbrennungen entscheidet die **verbrannte Körperoberfläche (VKOF)** über fast alles: ob der Patient in ein Zentrum für Schwerbrandverletzte gehört, wie viel Volumen er braucht, ob die Intensivstation nötig ist. Am Einsatzort wird die VKOF häufig falsch geschätzt, bei Kindern meist zu hoch. Eine Unterschätzung führt zu zu wenig Therapie, eine Überschätzung bindet Plätze in den Zentren.

BurnLens errechnet die VKOF **automatisch aus einem Foto** und leitet daraus Empfehlungen nach den AWMF-Leitlinien **044-001** (Erwachsene) und **006-128** (Kinder) ab. Das Foto wird **auf dem Gerät** ausgewertet und nie hochgeladen.

## So sieht es aus

Ablauf im **Schnellmodus**: Alter, Region, Foto, Bericht.

<table>
<tr>
<td align="center" width="25%"><img src="docs/bilder/01-start-schnellmodus.jpg" width="200" alt="Start im Schnellmodus"><br><sub><b>1 · Start</b><br>Schnellmodus oder vollständige Erfassung</sub></td>
<td align="center" width="25%"><img src="docs/bilder/02-region.jpg" width="200" alt="Regionswahl am Körperschema"><br><sub><b>2 · Region</b><br>welche Körperregion das Foto zeigt</sub></td>
<td align="center" width="25%"><img src="docs/bilder/03-foto-vkof.jpg" width="200" alt="Automatische Markierung und VKOF"><br><sub><b>3 · Foto</b><br>Markierung und VKOF automatisch, mit Spanne</sub></td>
<td align="center" width="25%"><img src="docs/bilder/04-bericht-vkof.jpg" width="200" alt="Bericht mit VKOF"><br><sub><b>4 · Bericht</b><br>VKOF groß, Grundlage, Grad-3-Anteil</sub></td>
</tr>
</table>

Ablauf **vollständig**, Beispiel: Kind, 4 Jahre, Verbrühung an Rumpf und Hand.

<table>
<tr>
<td align="center" width="25%"><img src="docs/bilder/06-risikofaktoren.jpg" width="200" alt="Unfallhergang und Risikofaktoren"><br><sub><b>Risikofaktoren</b><br>Mechanismus, Inhalationstrauma, zirkulär …</sub></td>
<td align="center" width="25%"><img src="docs/bilder/07-klinik-mehrfachauswahl.jpg" width="200" alt="Klinische Befundmatrix mit Mehrfachauswahl"><br><sub><b>Klinik</b><br>Befundmatrix mit Mehrfachauswahl</sub></td>
<td align="center" width="25%"><img src="docs/bilder/08-korrektur.jpg" width="200" alt="Ärztliche Korrektur der Markierung"><br><sub><b>Korrektur</b><br>Markierung ärztlich prüfen und bestätigen</sub></td>
<td align="center" width="25%"><img src="docs/bilder/09-tiefenskala.jpg" width="200" alt="Tiefenskala mit Wahrscheinlichkeitsprofil"><br><sub><b>Tiefenprofil</b><br>Hautschichten, Wahrscheinlichkeit, Korridor</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/bilder/10-bericht-kind.jpg" width="200" alt="Bericht für ein Kind"><br><sub><b>Bericht Kind</b><br>Lund und Browder nach Alter, kein ABSI</sub></td>
<td align="center"><img src="docs/bilder/11-bericht-zentrum.jpg" width="200" alt="Empfehlung Verbrennungszentrum"><br><sub><b>Zentrum</b><br>Kriterien und Zeitpunkt der Verlegung</sub></td>
<td align="center"><img src="docs/bilder/05-bericht-empfehlungen.jpg" width="200" alt="Empfehlungen Intensivstation, Volumen, Débridement"><br><sub><b>Empfehlungen</b><br>Intensivstation, Volumen, Débridement</sub></td>
<td></td>
</tr>
</table>

<sub>Fotos in den Bildschirmbildern: <a href="https://commons.wikimedia.org/wiki/File:Second_Degree_Burn_on_Shoulder.jpg">„Second Degree Burn on Shoulder“</a> von Edge1665, CC0, und <a href="https://commons.wikimedia.org/wiki/File:Soup_burn.jpg">„Soup burn“</a> von Cjr80, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>; die Bilder mit diesem Foto (06–11) stehen deshalb ebenfalls unter CC BY-SA 3.0.</sub>

## Was die App kann

| Bereich | Inhalt |
|---|---|
| **VKOF aus dem Foto** | Erkennt Körper und verbrannte Areale im Foto und rechnet über die Tabelle nach **Lund und Browder** in Prozent der Körperoberfläche um. Mehrere Regionen pro Foto, je „eine Seite“ oder „rundum“. Ausgabe mit Spanne. Grad 1 zählt nicht zur VKOF. |
| **Bildmodell** | Vortrainiertes Segmentierungsmodell **SlimSAM** (Apache-2.0) plus Entscheidungswälder, die an den Markierungen des Teams gelernt wurden. Am Laptop läuft alles im Browser. Handys haben für SAM zu wenig Arbeitsspeicher: dort rechnet SAM auf dem Vercel-Server (Funktion `/api/sam`, etwa 13 Sekunden), der Rest wieder auf dem Handy. |
| **Mehrfachaufnahme** | Bis zu 6 Fotos (z. B. Vorder- und Rückseite), jedes einzeln ausgewertet und korrigierbar. Die VKOF wird über alle Fotos zusammengezählt, doppelt gewählte Regionen zählen nur einmal. |
| **Kontrollschätzung** | Zweite Schätzung von Hand: Körperschema antippen (¼ bis ganz) plus Handflächenregel. Weicht sie deutlich vom Foto ab, warnt die App. |
| **Ohne Internet** | Nach dem ersten Öffnen startet und rechnet die App auch offline (Bildanalyse dann ohne Server-SAM). |
| **Übergabe** | Kurze Übergabe nach ATMIST oben im Bericht: kopieren, teilen, drucken. |
| **Handschuhe** | Große Knöpfe und Auswahlfelder auf Touch-Geräten; im Schnellmodus sechs Ja/Nein-Fragen statt der Formulare. |
| **Nächstes Zentrum** | Bei Verlegungsindikation: Bettenvermittlung der Feuerwehr Hamburg zum Anrufen und, über den Standort des Geräts, die 3 nächsten Zentren für Schwerbrandverletzte (Kinder oder Erwachsene) mit Entfernung und Telefonnummer (Liste der DGV). |
| **Körperregion automatisch** | Zeigt das Foto genug vom Körper, erkennt ein vortrainiertes Modell (MediaPipe Pose, im Browser) die Körperhaltung und schlägt die sichtbaren Regionen vor, mit Ansicht von vorne oder hinten. Ärztlich bestätigen oder ändern. Bei Nahaufnahmen gibt es keinen Vorschlag. |
| **Ärztliche Kontrolle** | Markierung mit Pinsel, Zauberstab oder Polygon korrigieren und bestätigen. Die VKOF rechnet sich sofort neu. |
| **Entscheidungsunterstützung** | Verbrennungszentrum (mit Kriterien und Zeitpunkt), Intensivstation, Volumentherapie, Débridement / Dusch-Débridement, präklinische Maßnahmen als Checkliste. |
| **Kinder** | Lund und Browder für das **genaue Alter**, Kinder-Schwellen (Grad 2 ≥ 10 %, Grad 3 ≥ 5 %), Schätzgewicht nach APLS, Flüssigkeit nach Gewicht (präklinisch 10 ml/kg/h, Klinik Holliday-Segar plus 2–4 ml/kg/% VKOF), **kein ABSI**. |
| **Modifizierter ABSI** | Für Erwachsene, mit Spanne bei fehlenden Angaben (Entwurf). |
| **Tiefenprofil** | Wahrscheinlichkeit je Hautschicht (Grad 1, 2a, 2b, 3), verrechnet mit der klinischen Befundmatrix (Mehrfachauswahl für gemischt tiefe Wunden). |
| **Schnellmodus** | Nur Alter, Region und Foto, wenig Text, direkt zum Bericht. |
| **iPhone** | Für das Handy gebaut, als Web-App zum Home-Bildschirm hinzufügbar. |

## Schnellstart

**Online:** https://wund-ai.vercel.app öffnen. Fertig.

**Lokal** (Windows, macOS, Linux):

1. [Node.js](https://nodejs.org) ab Version 20 installieren.
2. Repository herunterladen (oben **Code → Download ZIP**) oder klonen.
3. Im Projektordner:
   ```bash
   node --env-file=.env server.js
   ```
   Falls es noch keine `.env` gibt, eine leere Datei `.env` anlegen. Ein Claude-API-Schlüssel (`ANTHROPIC_API_KEY=…`) ist **optional**; ohne ihn läuft alles mit dem lokalen Bildmodell.
4. Im Browser öffnen:
   - http://localhost:3000 · die App
   - http://localhost:3000/iphone.html · Präsentation mit iPhones
   - http://localhost:3000/markieren.html · Markier-Werkzeug fürs Team
5. Im selben WLAN ist die App auch auf dem Handy erreichbar; die Adresse zeigt der Server beim Start an.

## Wie gut ist die Fotoauswertung?

Gemessen mit Kreuzvalidierung über 7 Bildgruppen an 49 markierten Bildern, also immer an Bildern, die das Modell beim Lernen nicht gesehen hat. Beide Varianten wurden mit demselben Verfahren gemessen.

| Messgröße | ohne SAM | **mit SAM** |
|---|---|---|
| Körperumriss erkannt (Überdeckung) | 69 % | **78 %** |
| Anteil verbrannt an der Körperfläche, mittlerer Fehler | 19,0 Pp | **15,7 Pp** |
| Anteil Grad 2–3 an der Körperfläche, Verzerrung | −18,2 Pp | **−3,6 Pp** |
| Grad 3 als Grad 3 erkannt | 7 % | **13 %** |

Pp = Prozentpunkte. Die starke Unterschätzung von Grad 2–3 ist behoben. Am einzelnen Bild bleiben die Abweichungen aber groß, und Grad 3 wird weiterhin oft verpasst. **Die Markierung muss deshalb ärztlich geprüft werden.** Mehr dazu in [docs/TECHNIK.md](docs/TECHNIK.md#messwerte).

## Datenschutz und Sicherheit

- Am Laptop werden Fotos **auf dem Gerät** ausgewertet und nicht hochgeladen.
- Auf Handys und Tablets geht ein **verkleinertes Bild** (längere Seite 1024 Pixel) an die Server-Funktion `/api/sam`. Sie rechnet nur im Arbeitsspeicher und gibt die Bildbeschreibung zurück. Das Bild wird **nicht gespeichert und nicht geloggt**.
- Fotos und Eingaben werden nirgends gespeichert oder geloggt.
- Der Standort (für das nächste Zentrum) wird nur nach Erlaubnis bestimmt, bleibt auf dem Gerät und wird weder gespeichert noch gesendet.
- Keine Namen, keine Kennungen. Alle Eingaben leben nur im Arbeitsspeicher des Browsers.
- Private Fotos des Teams (`daten/privat/`) und ihre Markierungen liegen **nicht** auf GitHub (`.gitignore`). Der Server zeigt sie nur am eigenen Rechner, nicht im WLAN.
- Die Online-Version ist für Suchmaschinen gesperrt (`noindex`, `robots.txt`). Das Markier-Werkzeug ist online nicht erreichbar.
- Ein API-Schlüssel steht nur in `.env`, nie im Browser-Code und nie auf GitHub.

## Grenzen

- **Kein Medizinprodukt.** Empfehlungen sind ein Entwurf, die Schwellen für Intensivstation, Volumenbeginn und Kühlung sind Platzhalter (siehe [spec.md](spec.md), Abschnitt 3i).
- Ein Foto zeigt keine Rekapillarisierung, keine Sensibilität und keinen Verlauf. Verbrennungen können innerhalb von 24–72 Stunden nachtiefen.
- Gewölbte Flächen erscheinen im Foto verkürzt, verdeckte Seiten fehlen. Welche Region das Foto zeigt, wählt der Mensch.
- Die Trainingsdaten sind klein (49 Bilder, 13 mit Körperumriss) und zeigen überwiegend helle Haut.
- Ein vortrainiertes nnU-Net für Verbrennungsfotos gibt es öffentlich nicht; dafür bräuchte es eine GPU und mehr markierte Bilder.

## Aufbau des Repositorys

| Pfad | Inhalt |
|---|---|
| `public/index.html` | Die App (eine Datei: Oberfläche, medizinische Vorgaben `VORGABEN`, Entscheidungsunterstützung) |
| `public/mapping.js` | Bildauswertung: Farbanalyse, Teilflächen, Körpermaske, Entscheidungswälder, VKOF-Grundlagen |
| `public/sam.js` | Anbindung des Bildmodells SlimSAM im Browser |
| `public/modell-sam.js` · `public/modell.js` | Gelernte Modelle mit und ohne SAM (Messwerte im Dateikopf) |
| `public/vendor/` | transformers.js 4.3.2, ONNX Runtime (WebAssembly), SlimSAM-Modell (zusammen rund 29 MB) |
| `public/iphone.html` | Präsentationsseite mit iPhone-Geräten |
| `public/markieren.html` | Markier-Werkzeug zum Einzeichnen von Verbrennungen und Körperumriss |
| `public/werkzeug/` | `sam-training.js` (Training und Messung), `artifact-bauen.js` (claude.ai-Prototyp) |
| `public/vercel.json` · `robots.txt` · `.vercelignore` | Online-Hosting auf Vercel |
| `server.js` | Kleiner Node-Server ohne Zusatzpakete (Seiten, Bilder, Markierungen, optional Claude-API) |
| `spec.md` | Medizinische Vorgaben (Entwurf, nur vom Medizin-Team zu ändern) |
| `LITERATUR.md` | Quellen: Leitlinien, Studien, Formeln |
| `KONZEPT.md` | Konzept und Umsetzungsstand |
| `daten/testbilder/` | 25 frei lizenzierte Verbrennungsfotos, Herkunft in `referenz.csv` |
| `daten/kontrollbilder/` | 100 Kontrollbilder (gesunde Haut, andere Wunden) |
| `daten/markierungen/` | Markierungen des Teams (eine JSON-Datei je Bild) |
| `docs/` | [Bedienung](docs/BEDIENUNG.md), [Technik](docs/TECHNIK.md), Bilder |
| `daten/QUELLEN.md` | Herkunft, Lizenz und Grenzen der Bilder |
| `prompt/` | Prompts für die optionale Claude-Auswertung (`system.md`, `segmentierung.md`) |
| `ergebnisse/` | Ältere Vorschaubilder aus der Hackathon-Phase |
| `vendor-laden.js` | Lädt `transformers.min.js` nach, falls sie fehlt |
| `SPICKZETTEL.md` · `GITHUB_ANLEITUNG.md` | Umsetzungsplan für den Hackathon-Tag, Anleitung für GitHub ohne Git-Kenntnisse |
| `CLAUDE.md` · `AGENTS.md` | Regeln für Coding-Agenten |

## Lizenzen der mitgelieferten Teile

| Teil | Lizenz |
|---|---|
| SlimSAM ([Xenova/slimsam-77-uniform](https://huggingface.co/Xenova/slimsam-77-uniform)) | Apache-2.0 |
| [transformers.js](https://github.com/huggingface/transformers.js) 4.3.2 | Apache-2.0 |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) | MIT |
| [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (lite) und `@mediapipe/tasks-vision` 1.2.3 | Apache-2.0 |
| Schrift IBM Plex (Präsentationsseite, über Google Fonts) | SIL Open Font License |
| Testbilder | einzeln in `daten/testbilder/referenz.csv` (CC0, CC BY, CC BY-SA, gemeinfrei) |

## Team und Rahmen

Entstanden beim **AKKI Hackathon 2026**. Medizinische Inhalte stammen aus den AWMF-Leitlinien und der Literatur in [LITERATUR.md](LITERATUR.md) und sind vom Medizin-Team freizugeben. Umsetzung mit Unterstützung von Claude Code.
