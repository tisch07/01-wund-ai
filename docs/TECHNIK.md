# Technik, Modell und Messwerte

[← zurück zur Übersicht](../README.md) · [Bedienung](BEDIENUNG.md) · [Medizinische Vorgaben](../spec.md) · [Literatur](../LITERATUR.md)

## Inhalt

1. [Grundsätze](#grundsätze)
2. [Architektur](#architektur)
3. [Server und Schnittstellen](#server-und-schnittstellen)
4. [Bildauswertung Schritt für Schritt](#bildauswertung-schritt-für-schritt)
5. [Von der Markierung zur VKOF](#von-der-markierung-zur-vkof)
6. [Tiefenprofil](#tiefenprofil)
7. [Entscheidungsunterstützung](#entscheidungsunterstützung)
8. [Kinder](#kinder)
9. [Modifizierter ABSI](#modifizierter-absi)
10. [Messwerte](#messwerte)
11. [Modell neu trainieren](#modell-neu-trainieren)
12. [Hosting](#hosting)
13. [Entscheidungen und verworfene Wege](#entscheidungen-und-verworfene-wege)
14. [Offene Punkte](#offene-punkte)

---

## Grundsätze

- **Keine Build-Schritte, keine npm-Pakete.** Die App besteht aus HTML, CSS und JavaScript ohne Framework. Der Server nutzt nur Node.js-Bordmittel.
- **Foto bleibt am Laptop auf dem Gerät.** Die Bildauswertung läuft im Browser (WebAssembly). Auf Handys geht nur für SAM ein verkleinertes Bild an die Server-Funktion `/api/sam` (siehe unten). Nichts wird gespeichert oder geloggt.
- **Medizinische Inhalte an einer Stelle.** Alle Schwellen, Texte und Formeln stehen in `VORGABEN` in `public/index.html`, mit Quellenkürzeln. Geändert werden sie nur auf Anweisung des Medizin-Teams ([spec.md](../spec.md)).
- **Ehrlich messen.** Modellvarianten werden mit derselben Kreuzvalidierung verglichen, immer an Bildern, die das Modell nicht gesehen hat.

## Architektur

```mermaid
flowchart LR
  subgraph Gerät["Browser (Handy oder Laptop)"]
    A[Foto] --> B[Bildprüfung<br/>Auflösung, Schärfe, Belichtung]
    B --> C[SlimSAM<br/>sam.js · WebAssembly]
    B --> D[Farbanalyse und Teilflächen<br/>mapping.js]
    C -->|256 Merkmale je Bildfeld| E[Entscheidungswälder<br/>modell-sam.js]
    D -->|28 Merkmale je Teilfläche| E
    E --> F[Markierung: Körper,<br/>Grad 1 / Blasen / weißlich / Grad 3]
    F --> G[ärztliche Korrektur]
    G --> H[VKOF nach Lund und Browder]
    H --> I[Entscheidungsunterstützung<br/>VORGABEN.cdss]
    J[Klinik, Risikofaktoren, Alter] --> I
    J --> K[Tiefenprofil]
    F --> K
    I --> L[Bericht]
    K --> L
  end
  S[(server.js<br/>liefert Dateien aus)] -.-> Gerät
  V[(Vercel<br/>statische Dateien)] -.-> Gerät
```

| Datei | Größe | Aufgabe |
|---|---|---|
| `public/index.html` | ≈ 125 KB | Oberfläche, Ablauf, `VORGABEN` (medizinische Werte), Entscheidungsunterstützung, Bericht |
| `public/mapping.js` | ≈ 55 KB | Farbanalyse, Teilflächen (SLIC), Merkmale, Entscheidungswälder, Körpermaske, Nachbearbeitung |
| `public/sam.js` | ≈ 5 KB | Lädt SlimSAM über transformers.js, liefert Bild-Einbettung und Masken |
| `public/modell-sam.js` | ≈ 577 KB | Gelernte Wälder mit SAM-Merkmalen |
| `public/modell.js` | ≈ 690 KB | Gelernte Wälder ohne SAM (Rückfall) |
| `public/api/sam.js`, `public/api/_sam-kern.js` | klein | Server-Funktion: SAM für Handys (braucht `onnxruntime-web` aus `public/package.json`) |
| `public/vendor/` | ≈ 29 MB | transformers.js 4.3.2, ONNX Runtime Web, SlimSAM (quantisiert) |

## Server und Schnittstellen

`server.js` liefert `public/` aus und bietet einige Schnittstellen. Start: `node --env-file=.env server.js`, Port `PORT` (Standard 3000), lauscht im ganzen WLAN.

| Weg | Wer darf | Zweck |
|---|---|---|
| `GET /…` | alle | Dateien aus `public/`. `Cache-Control: no-store`, außer `/vendor/` (7 Tage) |
| `GET /api/status` | alle | `{ ki: true/false }`, ob ein Claude-API-Schlüssel hinterlegt ist |
| `POST /api/auswertung` | alle | Optional: Tiefenprofil durch Claude (`ANTHROPIC_MODEL`, Standard `claude-sonnet-5-5`) |
| `POST /api/segmentierung` | alle | Optional: Markierung durch Claude (`ANTHROPIC_MODEL_SEGMENTIERUNG`) |
| `POST /api/sam` | alle (auch online auf Vercel) | SAM-Einbettung für ein verkleinertes Bild (Handys). Nichts gespeichert oder geloggt |
| `GET /api/testbilder` | alle; `daten/privat` nur am eigenen Rechner | Bilderliste für das Markier-Werkzeug |
| `GET /daten/<pfad>` | alle; private Bilder nur am eigenen Rechner | Bilder |
| `GET /api/markierung?pfad=…` | alle | gespeicherte Markierung eines Bildes |
| `POST /api/markierung` | nur am eigenen Rechner | Markierung speichern (`daten/markierungen/`) |
| `POST /api/modell` | nur am eigenen Rechner | gelerntes Modell speichern: `modell.js`, mit `ziel: "sam"` als `modell-sam.js` |
| `GET /api/claude-polygone` | nur am eigenen Rechner | von Claude eingezeichnete Umrisse der privaten Bilder |

„Eigener Rechner“ heißt: Anfrage von `127.0.0.1` oder `::1`. Umgebungsvariablen stehen in `.env` (nicht auf GitHub): `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_MODEL_SEGMENTIERUNG`, `PORT`. Ohne Schlüssel arbeitet die App vollständig lokal.

## Bildauswertung Schritt für Schritt

Alle Schritte in `analysiereBild()` in `mapping.js`. Das Foto wird zuerst auf höchstens 1600 Pixel verkleinert, ausgewertet wird auf **360 Pixel längster Kante**.

1. **Bildprüfung:** kürzere Seite ≥ 480 Pixel, Schärfe (Laplace-Varianz) ≥ 40, mittlere Helligkeit 60–210, höchstens 15 % fast weiße Pixel.
2. **Farbraum:** Umrechnung nach CIELAB, 3 × 3-Weichzeichner.
3. **Gesunde Haut als Bezug:** hautähnliche Pixel (Farbton, Sättigung, Helligkeit), davon die 40 % am wenigsten roten und helleren. Bezugswerte L, a, b.
4. **Regel-Klassen je Pixel** (Literaturregeln): gerötet (Farbton röter als Bezug), Blasen (Glanzpunkte und gelblich-durchscheinende Flüssigkeit), weißlich (heller und blasser als Bezug), dunkel/verkohlt.
5. **Teilflächen (SLIC-Superpixel):** etwa 400 farblich einheitliche Flächen je Bild.
6. **Merkmale je Teilfläche:** 28 Werte (Farbe, Abstand zur gesunden Haut, Glanz, Streuung, Anteil der Regel-Klassen, Größe, Lage, Nachbarschaft) plus **256 SAM-Werte**: SlimSAM beschreibt das Bild in einem 64 × 64-Raster mit je 256 Zahlen; diese werden je Teilfläche gemittelt.
7. **Vier Entscheidungswälder** (je 25 Bäume, CART mit Gini, Tiefe 10):

   | Wald | Frage | Schwelle |
   |---|---|---|
   | Körper | gehört die Teilfläche zum Körper? | 0,5 (Löcher füllen, Splitter verwerfen) |
   | verbrannt | ist sie verbrannt? | **0,4** der Bäume |
   | drittgradig | imponiert sie drittgradig? | **0,3** der Bäume, hat Vorrang |
   | Klasse | Grad 1, Blasen, weißlich oder Grad 3? | Grad 2–3, sobald **30 %** der Bäume dafür stimmen |

8. **Sonderklassen aus den Regeln:** Blasen und weißlich aus den Farbregeln bleiben erhalten; Grad 3 wird nie herabgestuft.
9. **Nachbearbeitung:** außerhalb des Körpers nichts markieren, 5 × 5-Mehrheitsfilter, Flächen unter 0,3 % des Bildes entfernen, dunkle Flächen nur nahe anderer Wundbereiche.
10. **Spanne:** verbrannter Anteil bei strenger (0,8) und großzügiger (0,35) Schwelle.

Ohne SAM (Modell lädt nicht) gilt automatisch `modell.js` mit den 28 Merkmalen.

**Handys und Tablets: SAM rechnet auf dem Server.** SAM braucht beim Rechnen rund 1,6 GB Arbeitsspeicher (gemessen: WebAssembly-Speicher wächst von 83 MB auf 1641 MB). Grund ist die Aufmerksamkeit über alle 4096 Bildfelder auf einmal. Das schafft der Browser auf dem iPhone nicht: Er lud die Seite neu und der Ablauf ging verloren. Seit 28.11.2026 (`samOrt()` in `mapping.js`):
- **Laptop:** wie bisher, SAM rechnet im Browser (`sam.js`), das Foto bleibt auf dem Gerät.
- **iPhone, iPad, Android:** `sam.js` wird nicht geladen. Das Handy verkleinert das Foto auf 1024 Pixel (längere Seite), schickt die rohen RGB-Pixel an `POST /api/sam` und bekommt die Einbettung 256 × 64 × 64 als 16-Bit-Zahlen zurück (2 MB). Die Entscheidungswälder (`modell-sam.js`) und alles Weitere laufen wieder auf dem Handy.
- **Server-Funktion:** `public/api/sam.js` + `public/api/_sam-kern.js`, ONNX Runtime (`onnxruntime-web`, MIT, einziges npm-Paket, nur für diese Funktion), dasselbe Modell `vision_encoder_quantized.onnx`. Auf Vercel rund 1,8 GB Speicher, 18 s beim ersten Aufruf, danach etwa 13 s. Lokal beantwortet `server.js` dieselbe Adresse (vorher einmal `npm install` im Ordner `public/`).
- **Gleiches Ergebnis:** Einbettung vom Server und aus dem Browser stimmen zu 99,86 % überein (Korrelation, gleiches Bild).
- **Datenschutz:** Das Bild wird nur im Arbeitsspeicher verarbeitet, nicht gespeichert, nicht geloggt (`Cache-Control: no-store`).
- **Adresse zum Testen:** `?sam=server` (Server erzwingen), `?sam=1` (Browser erzwingen), `?sam=0` (ohne SAM).
- **Absturz-Schutz:** Vor der SAM-Rechnung im Browser wird `burnlens-sam-laeuft` im Sitzungsspeicher gesetzt und danach gelöscht. Steht die Markierung beim nächsten Laden noch da, ist die Seite abgestürzt; für den Rest der Sitzung rechnet SAM auf dem Server. Gespeichert wird nur diese Markierung.
- **Ohne Internet:** Ist der Server nicht erreichbar, rechnet die App ohne SAM (`modell.js`) und sagt das unter der Tiefenkarte.

## Von der Markierung zur VKOF

```
sichtbare Körperoberfläche = Σ  Anteil der Region (Lund und Browder, Alter) × Sichtfaktor
                              Regionen im Foto        Sichtfaktor: eine Seite ½, rundum 1

VKOF = (Pixel Grad 2 + Blasen + weißlich + Grad 3) / Körperpixel × sichtbare Körperoberfläche
```

Grad 1 zählt nicht. Rumpf vorne, Rücken, Gesäß und Genitalbereich gelten standardmäßig als „ganz“ sichtbar, alle anderen als „eine Seite“. Beispiel: 23 % der Körperfläche im Foto sind Grad 2–3, das Foto zeigt Arm rechts von einer Seite (7 % × ½ = 3,5 %) → VKOF ≈ 0,8 %.

**Lund und Browder** (% der Körperoberfläche je Region; Spalten 0, 1, 5, 10, 15 Jahre, Erwachsene ab 18):

| Region | 0 | 1 | 5 | 10 | 15 | Erw. |
|---|---|---|---|---|---|---|
| Kopf (ohne Hals) | 19 | 17 | 13 | 11 | 9 | 7 |
| Oberschenkel (je Seite) | 5,5 | 6,5 | 8 | 8,5 | 9 | 9,5 |
| Unterschenkel (je Seite) | 5 | 5 | 5,5 | 6 | 6,5 | 7 |
| Hals 2 · Rumpf vorne 13 · Rücken 13 · Gesäß 5 · Genital 1 · Oberarm 4 · Unterarm 3 · Hand 2,5 · Fuß 3,5 | | | | | | |

Zwischen den Spalten wird nach dem **genauen Alter linear gemittelt** (4 Jahre: Kopf mit Hals 16 % statt 19 %).

**Mehrere Fotos (Mehrfachaufnahme, spec.md 3m):** bis zu 6 Fotos, jedes mit eigener Auswertung. `zustand.fotos` hält je Foto Bild, Prüfung, Regionen, Markierung, Korrektur und Tiefenprofil. `zustand.foto`, `zustand.mapping` usw. sind Zugriffe auf das gewählte Foto (`zustand.aktiv`), deshalb laufen Prüfung, Korrektur und Tiefenprofil unverändert. Die Fotos werden nacheinander ausgewertet (`sorgeFuerMapping`, das gewählte zuerst), damit nie zwei SAM-Rechnungen gleichzeitig Speicher belegen.

```
Gesamt-VKOF = Σ  VKOF des Fotos × Anteil, der zählt
              Fotos
Anteil, der zählt = Σ (sichtbare KOF der Region / max(1, Summe der Sichtfaktoren dieser Region über alle Fotos)) / sichtbare KOF des Fotos
```

**Kontrollschätzung (spec.md 3o):** `kontrollWert()` / `kontrollVergleich()` in `index.html`; Körperschema aus `figur()` (Schritt 2) mit `data-ks="vorne:arm_re"`; Werte in `zustand.kontrolle`; Abweichungsschwelle `VORGABEN.kontrolle.abweichungPp`.

**Offline (spec.md 3r):** `public/sw.js`, Cache `burnlens-v1` (bei Änderungen der Liste Namen hochzählen). Vorab gespeichert: Seiten, Skripte, `modell.js`, `modell-sam.js`, Icons, MediaPipe. SAM-Dateien für den Laptop werden beim ersten Gebrauch gespeichert. Strategie stale-while-revalidate; `/api/`, `/daten/` und Range-Anfragen nie. Vercel liefert `sw.js` mit `Cache-Control: no-cache`. Offline auf dem Handy überspringt `berechneMapping` die Server-Anfrage (`navigator.onLine === false`).

**Körperregion automatisch (spec.md 3n):** `public/koerper.js` lädt MediaPipe Pose Landmarker lite (`vendor/mediapipe/`, 21 MB: `vision_bundle.mjs`, `wasm/vision_wasm_internal.{js,wasm}`, `pose_landmarker_lite.task`), erst wenn das erste Foto ausgewertet ist. Nach der Markierung eines Fotos: `punkte(bild)` → 33 Punkte (x, y, Sichtbarkeit) → `regionenAusPunkten(punkte, mapping)`: Körperteile als Strecken mit Dicke (relativ zur Schulterbreite), Rumpf als Viereck aus Schultern und Hüften, Kopf als Kreis; jedes 2. Körperpixel geht an das nächste Teil. Ansicht vorne/hinten über das Vorzeichen des Kreuzprodukts (rechte → linke Schulter) × (Schultermitte → Hüftmitte). Rechenzeit etwa 0,1 s pro Foto. Ergebnis je Foto in `regionenQuelle` (`auto` | `hand`), `regionenErkennung`, `regionenBestaetigt`.

Beispiel: Rumpf vorne auf Foto 1 „ganz“ und auf Foto 2 nochmal „ganz“ → Summe 2 → jedes Foto zählt für den Rumpf zur Hälfte. Arm rechts auf Foto 1 „eine Seite“ und auf Foto 2 „eine Seite“ → Summe 1 → nichts wird gekürzt (`gesamtVkof()` in `index.html`).

## Tiefenprofil

Das Foto liefert eine Wahrscheinlichkeit je Schicht (Grad 1, 2a, 2b, 3). Jede klinische Angabe hat einen **Passungsfaktor** je Schicht ([spec.md 3c](../spec.md)). Profil = Foto × Produkt der Faktoren, jeder Faktor gedämpft mit Exponent 0,5, dann auf 100 % normiert, keine Schicht unter 1 %. Bei **mehreren Angaben zu einem Merkmal** zählt je Schicht der höchste Faktor. Korridor: alle Schichten ≥ 10 %.

## Entscheidungsunterstützung

Alle Werte in `VORGABEN.cdss`. Quellenkürzel: **[LL-E]** AWMF 044-001 Version 8.0 (Update 2025) · **[LL-K]** AWMF 006-128 Version 3.0 (2024) · **[SEK]** Sekundärquelle · **PLATZHALTER** keine Leitlinienzahl gefunden.

| Baustein | Regel | Quelle |
|---|---|---|
| Kind | unter 16 Jahren | Entwurf |
| Zentrum, Fläche | Grad 2 ≥ 15 % oder Grad 3 ≥ 10 % VKOF; Kinder ≥ 10 % / ≥ 5 %. Grad 3 aus dem Foto wird zusätzlich gegen die Grad-3-Schwelle geprüft. Gesamt-VKOF zählt gegen die Grad-2-Schwelle (Grad 3 wird im Foto oft als Grad 2 markiert). | [LL-E] [LL-K] |
| Zentrum, Grenzfall | ab 70 % der Schwelle oder obere Spanne über der Schwelle → „Prüfen“ | PLATZHALTER |
| Zentrum, Lokalisation | Gesicht/Hals, Hände, Füße, Anogenitalregion, große Gelenke/Achsel | [LL-E] |
| Zentrum, weitere | zirkulär, Strom inkl. Blitz, Verätzung, Inhalationstrauma (auch Verdacht), Begleitverletzungen/-erkrankungen | [LL-E] |
| Zeitpunkt | abhängig von Zustand, Strecke, Transportrisiko; primär ins Zentrum oder Traumazentrum mit Sekundärverlegung; Bettenvermittlung über die Zentrale Anlaufstelle | [LL-E] [SEK] |
| Intensivstation | Inhalationstrauma/Verdacht, gestörtes ABCD, Strom/Blitz, VKOF ≥ 20 % (Kinder ≥ 10 %), modifizierter ABSI ≥ 6 (nur Erwachsene) | PLATZHALTER |
| Volumen, Beginn | ab 10 % VKOF (oder gestörter Kreislauf); 5–10 % „erwägen“ | PLATZHALTER, [SEK] |
| Volumen, Erwachsene | 1000 ml balancierte, vorgewärmte Vollelektrolytlösung in den ersten 2 h; präklinisch keine Formeln; Noradrenalin bei anhaltender Hypotonie | [LL-E] |
| Volumen, Klinik Erwachsene | Parkland 4 ml × kg × % VKOF in 24 h, Hälfte in 8 h (nur Orientierung, bei Verzögerung) | [LL-E] |
| Kühlen | kleine Flächen kurz lauwarm; ab 10 % VKOF nicht großflächig, Wärmeerhalt | [LL-E], Grenze PLATZHALTER |
| Débridement | bei Zentrumsindikation: vor Verlegung nur abdecken, im Zentrum Wundreinigung / Dusch-Débridement; tiefe Anteile → frühes operatives oder enzymatisches Débridement prüfen | Entwurf |

## Kinder

| Thema | Umsetzung | Quelle |
|---|---|---|
| Körperanteile | Lund und Browder nach genauem Alter (lineare Mittelung) | [LL-K], Studienlage |
| Hinweise im Bericht | Neunerregel passt nicht; Handfläche mit Fingern ≈ 1 % (gemessen 0,94 %); Fläche wird oft überschätzt | Nagel & Schunk 1997, Kurzfassung [LL-K] 2025 |
| Schätzgewicht | unter 1 Jahr 0,5 × Monate + 4 · 1–5 Jahre 2 × Alter + 8 · 6–15 Jahre 3 × Alter + 7 | APLS 2011 |
| Präklinisch | 10 ml/kg KG pro Stunde | Inselspital Bern |
| Klinik (Orientierung) | Erhaltung Holliday-Segar 4-2-1 (4 ml/kg/h bis 10 kg, 2 ml/kg/h bis 20 kg, 1 ml/kg/h darüber) mit glukosehaltiger Lösung, plus 2–4 ml/kg/% VKOF in 24 h, Hälfte in 8 h | AWMF 040-016, Inselspital Bern |
| ABSI | nicht berechnet | für Kinder nicht validiert |

Beispiel 4 Jahre, ohne Gewicht: Schätzgewicht 16 kg → präklinisch etwa 160 ml/h.

## Modifizierter ABSI

Nur Erwachsene. Punkte: weiblich 1 · Alter 0–20: 1, 21–40: 2, 41–60: 3, 61–80: 4, über 80: 5 · Inhalationstrauma 1 · vollschichtige Verbrennung 1 · VKOF je angefangene 10 % ein Punkt (höchstens 10). **Modifikation (Entwurf):** der Vollschicht-Punkt zählt erst ab 20 % VKOF (Heidelberger Daten). Fehlende Angaben ergeben eine Spanne. Überlebensbänder: 2–3 ≥ 99 % · 4–5 ≈ 98 % · 6–7 80–90 % · 8–9 50–70 % · 10–11 20–40 % · ≥ 12 ≤ 10 %.

## Messwerte

Kreuzvalidierung über **7 Bildgruppen** (benachbarte Dateinamen in derselben Gruppe, damit Bilder einer Serie nicht gleichzeitig beim Lernen und Messen sind), **49 Bilder** (36 Team-Markierungen, 13 eigene Fotos, von Claude markiert), davon **13 mit Körperumriss**. Gemessen am 27./28.11.2026 mit `public/werkzeug/sam-training.js`.

**Varianten bei Schwelle verbrannt 0,4 / Grad 3 0,3:**

| Variante | Körperumriss | verbrannt (Überdeckung) | Fläche, mittlerer Fehler | Anteil verbrannt an Körper, Fehler | Grad 3 erkannt |
|---|---|---|---|---|---|
| ohne SAM (28 Merkmale) | 69 % | 46 % | 9,7 Pp | 19,0 Pp | 7 % |
| SAM verdichtet (16 Hauptkomponenten) | 73 % | 46 % | 9,0 Pp | 17,0 Pp | 10 % |
| SAM kombiniert (Körper voll, Rest verdichtet) | 76 % | 46 % | 9,2 Pp | 17,8 Pp | 12 % |
| **SAM voll (256 Merkmale)** | **80 %** | 45 % | **8,9 Pp** | **15,1 Pp** | **17 %** |

**Schwelle für Grad 2–3 (SAM voll, verbrannt 0,4):**

| Grad-2–3-Schwelle | Verzerrung Grad 2–3 an Körper (13 Bilder) | Fehler | Verzerrung Grad 2–3 im Bild (49 Bilder) |
|---|---|---|---|
| Mehrheit (bisher) | −14,6 Pp | 21,3 Pp | −1,0 Pp |
| 0,4 | −6,1 Pp | 18,2 Pp | +1,8 Pp |
| **0,3 (gewählt)** | **−3,6 Pp** | **17,9 Pp** | +3,2 Pp |
| 0,2 | −1,1 Pp | 17,8 Pp | +5,4 Pp |

Gewählt wurde 0,3 als Kompromiss: kaum noch Unterschätzung an der Körperfläche, nur leichte Überschätzung über alle Bilder. Die Endwerte stehen auch im Kopf von `public/modell-sam.js`.

**Getestet und verworfen:** SAM zeichnet den Körperumriss aus sicheren Punkten nach. Körperumriss 78 → 79 %, aber Fehler beim verbrannten Anteil 16,2 → 18,1 Pp, daher aus.

Schwankungen von 1–2 Prozentpunkten zwischen Läufen sind normal (zufällige Bäume). 13 Bilder mit Körperumriss sind wenig; mehr markierte Körperumrisse verbessern die Aussagekraft am stärksten.

## Modell neu trainieren

1. Im Markier-Werkzeug weitere Bilder markieren, auch den **Körperumriss** (Taste `O`), und mit „Fertig“ abschließen.
2. Server starten und http://localhost:3000 öffnen.
3. In der Browser-Konsole (F12):
   ```js
   const t = await import('/werkzeug/sam-training.js');
   await t.vorbereiten();                    // SAM für alle fertigen Bilder, ca. 5 s je Bild
   await t.kreuzvalidierung({ schwellen: [0.4], dritt: [0.3], grad23: [null, 0.3],
     varianten: [{ name: 'bisher', sam: false }, { name: 'mitSam', sam: true }] });
   SAMTRAINING.ergebnisse.kreuzvalidierung   // Messwerte ansehen
   await t.endmodell({ schwelle: 0.4, schwelleDritt: 0.3, schwelleGrad23: 0.3,
     info: 'Gelernt am … an … Bildern, Messwerte …' });   // schreibt public/modell-sam.js
   ```
4. Fortschritt steht in `SAMTRAINING.status`. Den Tab dabei im Vordergrund lassen, sonst bremst der Browser.
5. Messwerte in den Kopf von `modell-sam.js` und in diese Datei übernehmen, dann committen.

## Hosting

| Weg | Adresse | Hinweise |
|---|---|---|
| Lokal | http://localhost:3000 | mit Markier-Werkzeug und optional Claude-API |
| Vercel | https://wund-ai.vercel.app | Projekt „wund-ai“, Root Directory `public`, Framework „Other“, kein Build. Jeder Push auf `main` veröffentlicht neu. `/` leitet auf `/iphone.html` weiter. `noindex`, `robots.txt`, Markier-Werkzeug umgeleitet, `werkzeug/` ausgeschlossen. |
| claude.ai-Artifact | https://claude.ai/artifact/A5NvpbZLuRdXiwMCxzPUcU | privat, Freigabe über Teilen-Menü. Startseite mit `node public/werkzeug/artifact-bauen.js <Ziel>` erzeugen. Artifacts liefern kein `.onnx` aus; die Modelldateien liegen dort als `.onnx.wasm`, `sam.js` fällt automatisch darauf zurück. |

**QR-Code** zur Online-Adresse: `docs/bilder/qr-wund-ai.svg` und `.png`, Kopie für die Präsentationsseite in `public/qr-wund-ai.svg`. Erzeugt mit `public/werkzeug/qr-erzeugen.js` (eigener Generator ohne Zusatzpakete: Byte-Modus, Fehlerkorrektur Stufe Q, Version 3 mit 29 × 29 Modulen).

**Präsentationsseite** `public/iphone.html`: breit Text links und zwei Geräte in Bildschirmhöhe, Tablet Geräte oben, Handy (≤ 640 px) nur die App im Schnellmodus. Helles und dunkles Design.

**Hinweis zu GitHub:** Der Geheimnis-Scanner meldet in `public/vendor/transformers.min.js` fälschlich einen „Mistral AI API Key“ (dort stehen nur Klassennamen wie `MistralModel`). Die Meldung wurde als Fehlalarm freigegeben. Fehlt die Datei, lädt `node vendor-laden.js` sie nach.

**Backup:** Stand vor dem Einbau von SAM als Git-Markierung `backup-vor-segmentierungsmodell`; lokale Kopie mit privaten Markierungen in `backup/` (nicht auf GitHub).

## Entscheidungen und verworfene Wege

| Datum | Entscheidung | Begründung |
|---|---|---|
| 27.11.2026 | VKOF nur noch aus dem Foto, keine ärztliche Flächeneingabe | Hauptziel der App laut Teamleitung |
| 27.11.2026 | Entscheidungsunterstützung im Bericht | Anweisung der Teamleitung; ersetzt die frühere Regel „keine Therapieempfehlung“ |
| 27.11.2026 | Klinische Befundmatrix mit Mehrfachauswahl | gemischt tiefe Wunden |
| 28.11.2026 | SlimSAM statt nnU-Net | kein öffentliches nnU-Net für Verbrennungsfotos; Training bräuchte GPU und mehr Daten |
| 28.11.2026 | Schwelle für Grad 2–3 | starke Unterschätzung von Grad 2–3 behoben |
| 28.11.2026 | SAM-Nachzeichnen des Körpers aus | kein Gewinn in der Messung |
| 28.11.2026 | Kinder: Lund und Browder nach genauem Alter, Schätzgewicht, Flüssigkeit, kein ABSI | Studienlage, Anweisung der Teamleitung |
| 28.11.2026 | Schnellmodus, iPhone-Darstellung, Vercel | schnelle Bedienung, Präsentation |
| 28.11.2026 | Nüchterne Gestaltung | weg von typischer KI-Optik |

## Offene Punkte

Für das Medizin-Team (Details in [LITERATUR.md](../LITERATUR.md) Abschnitt 6b):

- Alle Werte in `VORGABEN.cdss` gegen die Leitlinien im Volltext prüfen (≥ oder >).
- Platzhalter festlegen: Intensivstation, Volumenbeginn, Kühlgrenze, Grenzbereich 70 %.
- Kinder-Werte gegen AWMF 006-128 prüfen, Formel für Säuglinge.
- Welche Variante des modifizierten ABSI gemeint ist.
- Passungsfaktoren der Befundmatrix und die Regel „höchster Faktor“ bei Mehrfachauswahl bestätigen.

Für die Technik:

- Mehr Bilder mit Körperumriss und mit drittgradigen Arealen markieren, verschiedene Hauttöne.
- Erkennen, welche Körperregion das Foto zeigt (heute wählt der Mensch).
- nnU-Net prüfen, sobald GPU und ausreichend Daten vorhanden sind.
