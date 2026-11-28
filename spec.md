# Medizinische Vorgaben (spec.md)

> Diese Datei legt fest, was die App sagen darf. Claude Code übernimmt Inhalte von hier **wortgetreu** und ändert sie nicht eigenmächtig.
> Status: Entwurf. Gegengelesen von: _____ und _____

## 1. Grundsatzentscheidung: keine Ampel
Die App zeigt **keine Ampel**. Eine Ampel suggeriert bei Verbrennungen eine eindeutige Risikoklassifikation.

Stattdessen:
- **Anatomische Einteilung** der Verbrennungstiefe nach dem Gewebeschaden (Burn Depth Scale) mit bildlicher Darstellung eines Hautquerschnitts.
- **Wahrscheinlichkeitsprofil** statt einer festen Einschätzung: Für jede Schicht wird angegeben, wie wahrscheinlich die Schädigung bis dorthin reicht.
- **Vorsichtige Aussagen**, z. B. „Eine vollschichtige Schädigung kann nicht sicher ausgeschlossen werden.“

### Zielgruppe und Einsatz
Präklinisch und stationär. Für Ärztinnen und Ärzte sowie Notfallsanitäterinnen und Notfallsanitäter, langfristig vielleicht ambulant für nicht medizinisches Personal.

### Weitere geplante Bausteine (Ablauf siehe `KONZEPT.md`)
- **Körperregion vor dem Foto** erfassen (Body Mapping), damit sie in die Einschätzung einfließt
- **KI-gestützte Segmentierung** der Verbrennung im Foto als topografische Tiefenkarte (Burn Depth Mapping)
- **Darstellung diagnostischer Unsicherheiten**
- **Diagnostischer Tiefenkorridor** auf der Tiefenskala. _Offen: Regel, wie der Korridor bestimmt wird (z. B. welche Schichten ab welcher Wahrscheinlichkeit dazugehören)._

## 2. Burn Depth Scale (Schichten)
| Klasse | Tiefste geschädigte Schicht | Sichtbare Zeichen (mit Quelle) |
|---|---|---|
| Grad 1 | Epidermis | Gerötet, trocken, Haut intakt, keine Blasen; Rekapillarisierung rasch; schmerzhaft [Q1, Q2, Q3] |
| Grad 2a | Oberflächliche Dermis | Blasen typisch; Wundgrund rosa bis rot, feucht; Rekapillarisierung rasch; sehr schmerzhaft [Q1, Q2, Q3, Q4] |
| Grad 2b | Tiefe Dermis | Wundgrund fleckig rot oder weißlich; Rekapillarisierung verzögert oder fehlend; Sensibilität reduziert [Q1, Q2, Q4] |
| Grad 3 | Vollschichtig (bis Subkutis) | Trocken, weiß, braun oder verkohlt, lederartig; kein Abblassen; Rekapillarisierung fehlt; Sensibilität aufgehoben; bei offener Haut ggf. Subkutis sichtbar [Q1, Q2, Q4] |

**Stand: Entwurf aus der Literatur.** Die Zeichen wurden aus den unten genannten Quellen zusammengestellt, aber nicht aus den Volltexten übernommen. Das Medizin-Team prüft sie gegen die Originalquellen und die AWMF-Leitlinie, bevor sie als verbindlich gelten. Ein Foto zeigt nur Farbe, Oberfläche, Blasen und Ausdehnung. Rekapillarisierung und Sensibilität kommen aus Screen 4, nicht aus dem Foto.

Quelle(n) (Details und Grenzen in `LITERATUR.md`):
- **Q1** NHS North Bristol: Burns Assessment (Merkblatt zur Verbrennungstiefe). https://www.nbt.nhs.uk/sites/default/files/attachments/Burns%20Assessment.pdf
- **Q2** ACI NSW: Recognising burn depths (Poster). https://aci.health.nsw.gov.au/__data/assets/pdf_file/0005/959027/ACI-CCBC-Recognising-burn-depths-poster.pdf
- **Q3** LHSC London (Kanada): Burn classification (Lehrmaterial). https://www.lhsc.on.ca/critical-care-trauma-centre/edubrief-burn-classification
- **Q4** AWMF-Leitlinie 044-001: Behandlung thermischer Verletzungen des Erwachsenen (S2k), Kapitel 7.3 Beurteilung der Verbrennungstiefe. https://register.awmf.org/assets/guidelines/044-001l_S2k_Behandlung-thermische-Verletzungen-Erwachsenen_2025-11.pdf (Kapitel noch nicht im Volltext gegengelesen)
- **Q5** Assessment of burn depth and burn wound healing potential (Übersichtsarbeit, 2008, PubMed 18511202). https://pubmed.ncbi.nlm.nih.gov/18511202/
- **Q6** Convolutional Neural Networks for Burn Segmentation and Classification Tasks Using RGB Photographs: A Five-Year Systematic Review (medRxiv 2025, Preprint, nicht peer-reviewed). https://www.medrxiv.org/content/10.1101/2025.07.08.25331144.full.pdf

## 3. Aussagen der App (wortgetreu)
- Erscheint **immer**: „Eine vollschichtige Schädigung kann nicht sicher ausgeschlossen werden.“
- Erscheint **immer**: „Eine klinische Mitbeurteilung ist erforderlich.“
- Bei Grad 2b ab Schwellenwert: „Eine tief dermale Schädigung kann nicht sicher ausgeschlossen werden.“ _(Formulierung prüfen)_
- Nicht beurteilbar: „Die Verbrennungstiefe ist auf diesem Bild nicht beurteilbar.“ _(Formulierung prüfen)_

**Schwellenwert für den Satz zu Grad 2b:** _offen, vom Medizin-Team festlegen._ Im Code steht derzeit ein Platzhalter von 10 %.

## 3a. Klinische Befundmatrix (Screen 4, zum Anklicken)
| Merkmal | Auswahl |
|---|---|
| Wundgrund | rosig, marmoriert, weißlich, nekrotisch, unklar |
| Blasenbildung | vorhanden, fehlend, unklar |
| Rekapillarisierung (Rekapillarisierungszeit) | erhalten, verzögert, fehlend, unklar |
| Sensibilität | erhalten, reduziert, aufgehoben, unklar |
| Wundoberfläche | feucht, trocken, lederartig, unklar |

**Mehrfachauswahl** (Anweisung der Teamleitung, 27.11.2026): Gemischt tiefe Verbrennungen zeigen oft mehrere Befunde nebeneinander (z. B. Wundgrund marmoriert und weißlich, Grad 2b bis 3). Deshalb kann je Merkmal mehr als ein Wert angeklickt werden. „unklar“ schließt die anderen Werte aus.

Die Angaben werden mit dem Foto verrechnet, Regel siehe Abschnitt 3c.

## 3c. Verrechnung von Foto und klinischen Angaben (Entwurf)
> Entwurf auf Grundlage der Zeichen in Abschnitt 2 und `LITERATUR.md`. Die Zahlen sind **keine gemessenen Werte**, sondern gesetzte Passungsfaktoren. Das Medizin-Team prüft und ändert sie. Im Code stehen sie in `VORGABEN.klinikFaktoren` in `public/index.html`.

**Ablauf**
1. Die KI liefert aus dem Foto ein Wahrscheinlichkeitsprofil über die vier Schichten (ohne Kenntnis der klinischen Angaben).
2. Zu jeder ausgefüllten klinischen Angabe gibt es einen Passungsfaktor je Schicht (Tabelle unten). 1 = passt gut, kleinere Werte = passt weniger. „unklar“ und nicht ausgefüllte Angaben haben keinen Einfluss.
2a. **Mehrere Werte bei einem Merkmal (ENTWURF):** Je Schicht zählt der **höchste** Passungsfaktor der angeklickten Werte. Begründung: Jeder angeklickte Befund liegt irgendwo in der Wunde vor, also bleibt jede dazu passende Tiefe möglich. Beispiel Wundgrund „marmoriert + nekrotisch“: Faktoren 0,05 · 0,3 · 1 · 1.
3. Für jede Schicht: Fotowahrscheinlichkeit × Produkt der Faktoren. Jeder Faktor wird vorher mit **0,5 potenziert** (Dämpfung, weil die Angaben nicht unabhängig voneinander sind).
4. Die vier Werte werden auf 100 % normiert. Keine Schicht fällt unter **1 %** (eine tiefere Schädigung wird nie ganz ausgeschlossen).
5. Ist das Foto nicht beurteilbar, wird nichts verrechnet. Die klinischen Angaben stehen dann nur im Bericht.
6. Die Anzeige nennt immer die Grundlage („Foto“ oder „Foto und klinische Angaben“) und zeigt bei Verrechnung auch das Profil nur nach Foto.
7. Maske, sichtbare Zeichen und Unsicherheiten kommen unverändert aus dem Foto. Pflichtsätze, Schwellenwert für den Satz zu Grad 2b und Tiefenkorridor werden auf das **verrechnete** Profil angewendet.

**Passungsfaktoren** (Reihenfolge: Grad 1, 2a, 2b, 3)
| Angabe | Wert | Faktoren |
|---|---|---|
| Wundgrund | rosig | 0,6 · 1 · 0,4 · 0,05 |
| | marmoriert | 0,05 · 0,3 · 1 · 0,3 |
| | weißlich | 0,05 · 0,2 · 0,8 · 0,8 |
| | nekrotisch | 0,01 · 0,02 · 0,2 · 1 |
| Blasenbildung | vorhanden | 0,1 · 1 · 0,5 · 0,1 |
| | fehlend | 1 · 0,4 · 0,6 · 1 |
| Rekapillarisierung | erhalten | 1 · 1 · 0,3 · 0,03 |
| | verzögert | 0,1 · 0,3 · 1 · 0,3 |
| | fehlend | 0,02 · 0,05 · 0,5 · 1 |
| Sensibilität | erhalten | 1 · 1 · 0,4 · 0,05 |
| | reduziert | 0,1 · 0,3 · 1 · 0,3 |
| | aufgehoben | 0,02 · 0,05 · 0,4 · 1 |
| Wundoberfläche | feucht | 0,5 · 1 · 0,7 · 0,1 |
| | trocken | 1 · 0,1 · 0,5 · 0,8 |
| | lederartig | 0,02 · 0,03 · 0,2 · 1 |

**Begründung:** Die Zuordnung folgt den Zeichen in Abschnitt 2 (Q1–Q4). Rekapillarisierung und Sensibilität sind laut Quellen die wichtigsten Unterscheidungsmerkmale zwischen oberflächlicher und tiefer Dermis und kommen nicht aus dem Foto, deshalb tragen sie viel zum Profil bei. Ein Wert wie 0,3 für „Grad 2b bei erhaltener Rekapillarisierung“ ist eine Setzung, keine Studienzahl. Die Wirkung der Regel ist **nicht gegen Patientendaten validiert**.

**Offen für das Medizin-Team:** Faktoren prüfen, Regel „höchster Faktor“ bei Mehrfachauswahl bestätigen, Dämpfung (0,5) und Untergrenze (1 %) bestätigen, ob die Zeit seit dem Unfall das Profil zusätzlich verändern soll.

## 3b. Dynamik der Verbrennung (wortgetreu)
- Verbrennungen und Verbrühungen sind dynamisch: Innerhalb von 24–72 Stunden kann es zu einer Nachtiefung kommen.
- Deshalb wird der **Unfallzeitpunkt** im Patientenassessment erfasst (Screen 1) und im Bericht mit der Zeit seit dem Unfall angezeigt.
- Bei den Grenzen im Ergebnis und im Bericht steht immer: „Verbrennungen und Verbrühungen sind dynamisch: Innerhalb von 24–72 Stunden kann es zu einer Nachtiefung kommen. Die Einschätzung gilt nur für den Zeitpunkt der Aufnahme.“

## 3d. Burn Depth Mapping im Foto (Entwurf)
> Entwurf. Das Mapping wird **im Browser aus den Pixeln und Farbunterschieden** des Fotos berechnet, nicht von der KI gezeichnet. Die Farbgrenzen sind vorläufig und **nicht an Patientenbildern validiert**. Im Code: `MAPPING` in `public/index.html`. Grundlage der Zeichen: Abschnitt 2.

**Vier Markierungen** (Clinical-Blue-Töne und Violett, keine Ampelfarben):
| Markierung | Was im Foto erkannt wird | Aussage |
|---|---|---|
| Oberflächlich (Grad 1) | gerötete Fläche, kein Glanz, keine Blasenzeichen (Haut intakt) | oberflächliche Verbrennung |
| Grad 2, Blasen | gerötete oder durchscheinende Fläche mit Glanzpunkten, die auf Blasen oder feuchten Wundgrund hindeuten | Grad 2; **Wundgrund nicht beurteilbar, Grad 2a und 2b nicht sicher unterscheidbar** |
| Weißlich | Fläche heller und weniger rot als die gesunde Haut | **dringend klinisch beurteilen (Rekapillarisierungszeit)** |
| Imponiert drittgradig (Grad 3) | sehr dunkle (braune bis schwarze, verkohlte) Fläche | drittgradig imponierend |

**Verfahren**
1. Zuerst werden hautähnliche Pixel bestimmt (Farbton zwischen Rot und Gelb, nicht zu dunkel). Hintergrund wie dunkle Flächen, graue Wände oder Stoff zählt nicht dazu.
2. Als Bezug „gesunde Haut“ dienen die weniger roten (unterste 40 % im Rotanteil) und eher hellen hautähnlichen Pixel. Nur wenn kaum Haut erkannt wird, dient der Bildrand als Bezug.
3. Jeder Pixel wird im Farbraum CIELAB mit dem Bezug verglichen (Helligkeit L, Rot-Grün a, Gelb-Blau b). Pixel mit deutlichem Farbabstand gelten als verändert.
4. Glanzpunkte (Hinweis auf Blasen) sind kleine Stellen, die heller **und** farbloser als ihre direkte Umgebung sind und nicht an dunklem Hintergrund liegen. Von den Glanzpunkten aus wächst die Blasenfläche über Pixel, deren Farbton dem der Blasendecke entspricht (gemessen dicht an den Glanzpunkten, abgegrenzt gegen den Farbton der Umgebung), höchstens bis zum 2,5-fachen Suchradius. Unterscheidet sich der Farbton nicht (unter 2°), wird ersatzweise ein Kreis um die Glanzpunkte markiert. Die Fläche wird als „Grad 2, Blasen“ markiert.
5. Einteilung der übrigen Pixel (Schwellen in `MAPPING.schwellen`): **Rötung** wird am Farbton gemessen (mindestens 10° röter als gesunde Haut und deutlich höherer Rotanteil), nicht an der Helligkeit. So werden Schatten nicht als Rötung markiert. **Weißlich** = heller und blasser als gesunde Haut. **Drittgradig** = sehr dunkel. Danach werden Einzelpixel geglättet und sehr kleine Flächen entfernt.
6. Blasen-, weißliche und dunkle Flächen, die den Bildrand berühren, gelten als Hintergrund und werden nicht markiert. Die Wunde muss deshalb vollständig im Bild sein (wird in Screen 3 bestätigt).

**Abstimmen mit Markierungen:** Mit `public/markieren.html` markiert das Team Testbilder von Hand. Das Werkzeug misst die Überdeckung (IoU) je Klasse zwischen Team-Markierung und App und kann die Schwellen in `MAPPING.schwellen` automatisch abstimmen. Neue Werte werden erst nach Prüfung durch das Team in `public/mapping.js` übernommen.

**Auswertung an 11 Team-Markierungen (27.11.2026, 16:30):** Mittlere Überdeckung je Klasse (IoU) der Regeln: 15 % (Grad 1: 19 %, Blasen: 17 %, weißlich: 0 %, drittgradig: 25 %). Geprüft wurden außerdem, jeweils an Bildern, die beim Lernen nicht dabei waren:
- ein gelernter Entscheidungsbaum je Pixel: 6–11 % (bei Grad 1 bis 27 %, bei seltenen Klassen 0 %),
- eine Mischform (Baum nur für Rötung): 12–14 %,
- abgestimmte Schwellen (an einer Hälfte gelernt, an der anderen getestet): schlechter als vorher (10 → 5 % und 17 → 13 %).

Folgerung: Mit 11 Bildern verbessert keine Anpassung die Erkennung auf neuen Bildern. Die Regeln bleiben unverändert. Die Lernfunktion (`lerneBaum`, `MAPPING.modell`) ist in `mapping.js` vorbereitet und wird erst eingesetzt, wenn sie an nicht gesehenen Bildern nachweislich besser ist.

**KI-Segmentierung mit Claude (vorbereitet, braucht API-Schlüssel):**
1. Claude zeichnet Umrisse je Klasse (Prompt: `prompt/segmentierung.md`, Koordinaten 0–1000).
2. Optional: bis zu 3 fertig markierte, öffentliche Team-Bilder werden als Muster mitgeschickt (Foto + Markierung), damit Claude im Stil des Teams markiert. Eigene Fotos (`daten/privat/`) werden nie an die KI geschickt.
3. Optional: zweite Runde, in der Claude die eigene Markierung auf dem Foto prüft und korrigiert.
4. Die Ränder werden an die Farbgrenzen im Foto angelegt (`kantenVerfeinern` in `mapping.js`): In einem schmalen Band um jeden Rand entscheidet die Farbe, ob ein Pixel zur Fläche oder zur Umgebung gehört. Simulationstest an 36 Team-Markierungen (grobe Umrisse aus den Team-Markierungen erzeugt): Überdeckung 56 % → 63 %.
5. Ohne Schlüssel oder bei Fehlern gilt die Farbanalyse.
Gemessen wird im Markier-Werkzeug („KI messen“) an allen fertigen Bildern außer den Musterbildern.

**Auswertung an 36 Team-Markierungen (27.11.2026, ca. 17:30), 6 Gruppen, getestet jeweils an nicht gesehenen Bildern:**

| Verfahren | Rötung | Blasen | weißlich | drittgradig | Wunde ja/nein |
|---|---|---|---|---|---|
| Regeln | 15 % | 13 % | 3 % | 8 % | 28 % |
| Mischung: Baum nur für Rötung, Rest Regeln | 21 % | 14 % | 2 % | 7 % | 32 % |
| Baum für alle Klassen | 23–28 % | 1–4 % | 0–1 % | 7–8 % | 36–38 % |

Eingesetzt ist die Mischung (`public/modell.js`). Die Verbesserung ist klein. Eine reine Farbanalyse je Pixel stößt hier an eine Grenze: Blasen und gerötete oder orange Haut haben oft fast dieselbe Farbe.

**Ergänzungen nach Test an 25 Bildern aus `daten/testbilder` (27.11.2026)**
- Als Haut gilt ein Farbton von 15–72° sowie kräftiges Rot bis Magenta. Der Bezug „gesunde Haut“ wird nur aus Pixeln mit der vorherrschenden Hautfarbe gebildet (höchstens 15° vom Median), damit beige Wände oder Holz nicht als Haut zählen.
- Glanzpunkte zählen nur, wenn ihre Umgebung geröteter ist als gesunde Haut (sonst z. B. Glanz auf Fingerknöcheln).
- Gelblich-durchscheinende Blasenflüssigkeit: mindestens 8° gelber und deutlich kräftiger gefärbt als gesunde Haut wird als „Grad 2, Blasen“ markiert.
- Dunkle Flächen werden nur markiert, wenn sie an andere Wundbereiche grenzen (sonst Schatten, Haare, Gegenstände).

**Ergebnis des Tests** (Bildebene, Grad laut Bildquelle, keine pixelgenaue Referenz):
- Grad 1 (3 Bilder): 2 richtig als Rötung ohne Blasen, 1 ohne Markierung.
- Grad 2 (10 Bilder): in 8 Bildern Blasen markiert, in 2 nicht (02, 07).
- Grad 3 (1 Bild): Schorf nur zu einem kleinen Teil als drittgradig markiert.
- Nicht erkannt: blasse Blasen ohne Glanz (01, 28), großflächige Rötung ohne gesunde Haut im Bild (18, 22), farbiges Licht (29).
4. Die Anteile je Markierung beziehen sich auf die markierte Fläche, nicht auf die Körperoberfläche.

**Wortgetreue Aussagen zum Mapping**
- Bei weißlichen Bereichen (Anteil ab Platzhalter 2 % der markierten Fläche): „Weißlich imponierende Bereiche sollten dringend klinisch beurteilt werden (Rekapillarisierungszeit).“
- Bei Bereichen mit Blasen (Anteil ab Platzhalter 2 %): „Wo Blasen sichtbar sind, ist der Wundgrund auf dem Foto nicht beurteilbar. Eine sichere Unterscheidung zwischen Grad 2a und 2b ist nicht möglich.“

**Bekannte Grenzen:** Beleuchtung, Hauttyp, Schatten, Blut, Kleidung, Salben und Verbände verfälschen Farben. Glanz ist nur ein Hinweis auf Blasen. Eine Markierung ist ein Vorschlag zur Orientierung, keine Messung. **Offen für das Medizin-Team:** Schwellen, Anteilsgrenzen und ob weitere Markierungen nötig sind.

## 3e. Tiefenprofil ohne KI (Entwurf)
> Wird genutzt, solange keine KI angebunden ist (kein API-Schlüssel). Entwurf, nicht validiert. Im Code: `profilAusMapping` in `public/index.html`.

1. Grundlage ist das Mapping aus Abschnitt 3d. Jede Markierung verteilt ihren Flächenanteil auf die Schichten:
   - Oberflächlich → Grad 1
   - Grad 2, Blasen → je zur Hälfte Grad 2a und 2b (nicht sicher unterscheidbar)
   - Weißlich → je zur Hälfte Grad 2b und 3 (ohne Rekapillarisierung nicht unterscheidbar)
   - Imponiert drittgradig → Grad 3
2. Wegen der Unsicherheit einer reinen Farbanalyse wird das Ergebnis zu **80 %** daraus und zu **20 %** aus einer Gleichverteilung über alle vier Schichten gebildet.
3. Danach wird wie in Abschnitt 3c mit den klinischen Angaben verrechnet.
4. Werden keine abgrenzbaren Veränderungen erkannt, gilt das Bild als nicht beurteilbar.
5. Die Anzeige nennt als Grundlage „Farbanalyse des Fotos (ohne KI)“.

**Grenze:** Flächenanteile sind keine Wahrscheinlichkeiten für die Tiefe. Eine kleine tiefe Stelle kann klinisch entscheidend sein, auch wenn ihr Anteil klein ist. Deshalb stehen die Pflichtsätze immer dabei.

## 3f. Verbrannte Körperoberfläche (VKOF) – nur aus dem Foto (Entwurf)
> Grundlage: `LITERATUR.md`, Abschnitt 5. Im Code: `VORGABEN.vkof` in `public/index.html`.

1. **Keine manuelle Schätzung** (Lund-und-Browder-Prozente je Region, Handflächenregel und Grad-3-Feld wurden am 27.11.2026 auf Anweisung der Teamleitung entfernt). Die VKOF wird ausschließlich aus der Bildauswertung errechnet (Abschnitte 3g und 3i).
2. Die Tabelle nach Lund und Browder (altersabhängig, Alter aus Screen 1; ohne Alter Erwachsene) liefert nur den Anteil der im Foto gezeigten Regionen an der Körperoberfläche.
3. **Kinder (Anweisung der Teamleitung 28.11.2026, ENTWURF):** Grundlage AWMF 006-128 (Lund und Browder oder Handflächenregel) und Studienlage (Lund und Browder ist bei Kindern am genauesten; die Neunerregel für Erwachsene bildet kindliche Proportionen nicht ab; Handfläche mit Fingern gemessen 0,94 % ≈ 1 %; Fläche wird bei Kindern initial häufig überschätzt). Die Tabelle gibt Werte für 0, 1, 5, 10, 15 Jahre und Erwachsene; die App mittelt **nach dem genauen Alter linear** zwischen den Spalten (Erwachsenenwerte ab 18 Jahren). Beispiel Kopf mit Hals: 1 Jahr 19 %, 4 Jahre 16 %, 5 Jahre 15 %. Der Bericht zeigt bei Kindern drei Hinweise (`VORGABEN.vkof.kinderHinweise`). Der **ABSI wird bei Kindern nicht berechnet** (für Erwachsene entwickelt, für Kinder nicht validiert) und fließt nicht in die Intensivstation-Einschätzung ein.
4. Wortgetreu immer dabei: „Grad 1 (nur Rötung) zählt nicht zur VKOF.“ und „Schätzung, keine Messung: Die Ausdehnung wird in den ersten Tagen häufig überschätzt.“

**Offen für das Medizin-Team:** Werte der Tabelle prüfen.

## 3g. Nur den Körper auswerten und markierte Fläche in Körperoberfläche umrechnen (Entwurf)
> Im Code: `koerperMaske` und `MAPPING.koerper` in `public/mapping.js`, `fotoVkof` in `public/index.html`, Modell in `public/modell.js`.

**Körpermaske:** Ausgewertet werden nur Haut, Extremitäten und Rumpf, der Hintergrund (Wände, Laken, Möbel, Kleidung, Gras) nie.
1. Haut = Farbbereich nach YCrCb (für Rötung erweitert) **und** Lab-Farbton −25° bis 70° mit Mindestsättigung 8; außerdem alle von den Farbregeln als Rötung, Blase oder weißlich erkannten Pixel.
2. Entscheidung je Teilfläche (Superpixel): Körper, wenn mindestens die Hälfte hautähnlich ist. Danach werden Lücken geschlossen und Löcher gefüllt, damit Schorf mitten in der Haut dazugehört.
3. Behalten werden die größte Körperfläche, Flächen mit erkannter Wunde und Flächen ab 15 % des Bildes. Was das Modell sicher für verbrannt hält (mindestens 60 % der Bäume), gehört immer zum Körper.
4. Die Abdunklung im Ergebnis zeigt, was nicht bewertet wurde.

**Erkennung der Verbrennungsareale (zweistufiges Modell):** Stufe 1 entscheidet je Teilfläche „verbrannt ja/nein“. Sie ist auf **vollständige Erfassung** eingestellt: verbrannt, sobald 18 % der Bäume zustimmen. Stufe 2 bestimmt die Klasse. Blasen, weißlich und drittgradig aus den Farbregeln haben Vorrang.

Messung an 36 Team-Markierungen, getestet jeweils an nicht gesehenen Bildern (6 Gruppen):

| | Sensitivität (Anteil der Team-Wundfläche gefunden) | Präzision (Anteil der Markierung, die das Team auch markiert hat) | Überdeckung Wunde |
|---|---|---|---|
| Farbregeln mit Körpermaske | 41 % | 41 % | 26 % |
| zweistufiges Modell | **82 %** | 44 % | 40 % |

Bei 27 von 36 Bildern werden mindestens 80 % der Team-Wundfläche gefunden. Die hohe Sensitivität geht auf Kosten der Präzision: Angrenzende Haut wird oft mitmarkiert. Bekannte Schwächen: farbiges Licht (wunde_29), Hand vor Gras (wunde_10), helle gesunde Fußsohlen werden teils als „weißlich“ markiert. Die Klassen (Grad 1 / Blasen / weißlich / drittgradig) bleiben unsicher.

**Fläche im Foto → Körperoberfläche:**
1. Anteil je Klasse = markierte Pixel / Pixel der Körpermaske (sichtbare Körperfläche).
2. Die Region, die das Foto zeigt, wird in Screen 5 gewählt (Vorgabe: erste Region aus Screen 2). Ihr Anteil an der Körperoberfläche kommt aus der Lund-Browder-Tabelle (Abschnitt 3f, altersabhängig).
3. Sichtbarer Anteil: Bei Kopf, Armen, Händen, Beinen und Füßen zeigt ein Foto **eine Seite ≈ halbe Region** (umstellbar auf „ganze Region“). Rumpf vorne, Rücken, Gesäß und Genitalbereich gelten als ganze Region.
4. Ausgegeben werden: **alle markierten Areale in % Körperoberfläche**, davon **Grad 2–3 = geschätzte VKOF aus dem Foto**, davon Grad 1 (zählt nicht zur VKOF).
5. Wortgetreu dabei: „Hochrechnung aus einem einzelnen 2D-Foto: Gewölbte Flächen erscheinen verkürzt, verdeckte Seiten fehlen.“, „Die Markierung ist auf vollständige Erfassung eingestellt und kann die Fläche eher überschätzen.“ und „Klinische Bestimmung (z. B. Lund und Browder) bleibt maßgeblich.“

**Körperumriss im Markier-Werkzeug:** Ebene „Körperumriss“ (Taste `O`). Die App schlägt den Umriss vor, das Team korrigiert ihn (Radierer = Hintergrund). Der Umriss wird mit der Markierung gespeichert (`koerper` in der JSON-Datei) und dient zum Lernen einer besseren Körpermaske.

**Überarbeitung 27.11.2026 (Ziel: Fläche weder über- noch unterschätzen):**
- 13 eigene Fotos des Teams von Claude markiert (Verbrennungsareale + Körperumriss, Quelle „claude“, bitte im Markier-Werkzeug prüfen). Typische Fehlerquellen darin: Wundverbände mit Gitter, EKG-Elektroden, Uhren, Netz-Wundauflagen, Personal im Bild, Abdeckungen, abfotografierter Bildschirm.
- Körpermaske jetzt **gelernt** (Entscheidungswald je Teilfläche): Überdeckung mit dem Körperumriss an nicht gesehenen Bildern 62 % → **80 %**.
- Schwelle „verbrannt“ auf **0,6** gesetzt (vorher 0,18): Die mittlere Verzerrung der verbrannten Fläche sinkt von +10,8 auf **+0,3 Prozentpunkte** des Bildes, bei Grad 2–3 auf **−0,9**. Mittlerer Fehler pro Bild 9,7 Pp, Median 6,3 Pp, 90 % der Bilder unter 24 Pp; 21 von 49 Bildern ≤ 5 Pp.
- Die App zeigt zur Fläche eine **Spanne** (strenge Schwelle 0,8 bis großzügige 0,35). Eine breite Spanne bedeutet: Das Modell ist unsicher.
- Weiterhin fehleranfällig: natürlich rosige Haut (Handfläche, Fußsohle) wird teils als Grad 1 markiert; großflächige Rötung ohne gesunde Vergleichshaut.

**Grad 3 (Überarbeitung 27.11.2026):** Eigener Grad-3-Erkenner (Entscheidungswald, Schwelle 0,3, Vorrang vor Grad 1/2; Grad 3 wird von den Farbregeln nicht herabgestuft). Meine Markierung von IMG_1932 korrigiert (gelblich-lederartige Areale = drittgradig imponierend). Gemessen an nicht gesehenen Bildern, nur Verbrennungsbilder:

| | erkannt als Grad 3 | als Grad 2 | als Grad 1 | nicht erkannt |
|---|---|---|---|---|
| vorher | 7 % | 12 % | 41 % | 39 % |
| jetzt | 14 % | 11 % | 38 % | 37 % |

Eine zusätzliche Regel „sehr dunkle Fläche, von Körper umgeben = Grad 3“ wurde getestet und **nicht** eingeschaltet: Sie markierte vor allem Schatten und Haare (Verzerrung der Grad-3-Fläche +3,2 Pp). **Die Grad-3-Erkennung aus dem Foto ist nicht zuverlässig.** Grund: nur 7 Verbrennungsbilder mit Grad 3. Wortgetreu unter der Tiefenkarte: „Die Tiefeneinteilung aus dem Foto ist unsicher: Drittgradige Areale werden häufig nicht oder als Grad 1–2 markiert. Jede markierte und unmarkierte Fläche klinisch prüfen (Rekapillarisierung, Sensibilität, Konsistenz).“

**Offen für das Medizin-Team:** Von Claude markierte Bilder prüfen; mehr klinische Fotos mit Körperumriss markieren; vor allem **weitere Fotos mit drittgradigen Verbrennungen** (Schorf weiß, gelb, braun, schwarz) markieren. Annahme „eine Seite = halbe Region“ prüfen. Mindestens 20–30 Bilder mit Körperumriss markieren, damit die Körpermaske gelernt werden kann.

## 3h. Ärztliche Prüfung und Korrektur der Markierung (Screen 5)
Die automatische Markierung ist ein **Vorschlag**. In Screen 5 prüft und korrigiert die Ärztin oder der Arzt sie direkt im Foto:
- Klasse wählen (Grad 1, Grad 2 Blasen, weißlich, drittgradig, Radierer = keine Verbrennung); Werkzeuge Pinsel, Zauberstab (Fläche ähnlicher Farbe füllen), Polygon; „Rückgängig“, „Vorschlag wiederherstellen“.
- **„Markierung bestätigen“**: Flächen, Profil ohne KI und VKOF aus dem Foto beruhen dann auf der bestätigten Markierung. Nach einer Korrektur gilt keine Modell-Spanne mehr.
- Anzeige und Bericht nennen die Grundlage wortgetreu: „ärztlich geprüfte und bestätigte Markierung“ bzw. „Vorschlag der App – bitte oben prüfen, korrigieren und bestätigen“; im Bericht „Markierung nicht ärztlich bestätigt (Vorschlag der App).“
- Foto und Korrekturen werden **nicht gespeichert** (Projektregel). Korrekturen fließen deshalb nicht automatisch ins Lernen ein; dafür gibt es das Markier-Werkzeug mit Testbildern.

## 3i. Entscheidungsunterstützung im Bericht (Clinical Decision Support, ENTWURF)
**Auf ausdrückliche Anweisung der Teamleitung (27.11.2026)** zeigt der Bericht jetzt ganz oben Empfehlungen nach den AWMF-Leitlinien. Das ersetzt die frühere Regel „keine Therapieempfehlung“ (Abschnitt 4). Alle Zahlen und Texte stehen in `public/index.html` → `VORGABEN.cdss` mit Quellenkürzeln: [LL-E] = AWMF 044-001 Erwachsene (Version 8.0, Update 2025), [LL-K] = AWMF 006-128 Kinder (Version 3.0, 2024), [SEK] = Sekundärquelle, PLATZHALTER = keine Leitlinienzahl gefunden. **Vom Medizin-Team gegen den Originaltext zu prüfen.** Quellen: `LITERATUR.md` Abschnitt 7.

**VKOF automatisch aus dem Foto (Hauptziel der App, Anweisung 27.11.2026):** Die Auswertung startet sofort nach dem Hochladen; die VKOF erscheint schon in Schritt 3 unter dem Foto. Ein Foto darf mehrere Regionen zeigen (Standard: alle in Schritt 2 gewählten); je Region „eine Seite“ (× ½) oder „rundum / ganz“. Sichtbare Körperoberfläche = Summe der sichtbaren Regionsanteile nach Lund und Browder; VKOF = Anteil Grad 2–3 an der Körperfläche im Foto × sichtbare Körperoberfläche. Korrekturen in Schritt 5 rechnen automatisch neu. **Eine manuelle ärztliche VKOF-Schätzung gibt es nicht mehr** (Anweisung der Teamleitung, 27.11.2026: Die VKOF soll ausschließlich aus der Bildauswertung kommen). Schritt 2 dient nur noch der Wahl der Körperregion(en), die das Foto zeigt.

Reihenfolge im Bericht:
1. **VKOF groß** (Grad 2–3), ausschließlich automatisch aus dem Foto, mit Spanne; dazu der im Foto drittgradig markierte Anteil. Ohne auswertbares Foto steht „?“ mit Grund. Da Grad 3 im Foto oft als Grad 2 markiert wird, gilt für die Verlegung die Gesamt-VKOF ab der Grad-2-Schwelle; der Foto-Grad-3-Anteil wird zusätzlich gegen die Grad-3-Schwelle geprüft. Vollschichtige Anteile (ABSI): Grad 3 im Foto markiert oder klinische Zeichen (nekrotisch, lederartig, Rekapillarisierung fehlend, Sensibilität aufgehoben).
2. **Verbrennungszentrum:** Kriterien Grad 2 ≥ 15 % / Grad 3 ≥ 10 % VKOF (Kinder unter 16 Jahren: ≥ 10 % / ≥ 5 %); Gesicht/Hals, Hände, Füße, Anogenitalregion, große Gelenke/Achsel; zirkuläre Verbrennung; Strom einschließlich Blitz; Verätzung; Inhalationstrauma (auch Verdacht); Begleitverletzungen oder relevante Vorerkrankungen. Ohne Aufteilung Grad 2/3 gilt die Gesamt-VKOF ab der Grad-2-Schwelle als erfüllt (vorsichtig). Ab 70 % der Schwelle: „Grenzfall, Rücksprache“ (PLATZHALTER). Zeitpunkt: abhängig von Zustand, Strecke und Transportrisiko; primär ins Zentrum oder Erstversorgung im Traumazentrum mit Sekundärverlegung [LL-E].
3. **Intensivstation:** Inhalationstrauma oder Verdacht, gestörtes ABCD, Strom/Blitz (Monitoring), VKOF ≥ 20 % (Kinder ≥ 10 %), modifizierter ABSI ≥ 6. **Alle Schwellen PLATZHALTER.**
4. **Volumentherapie:** ab 10 % VKOF (PLATZHALTER; [SEK]: Schock ab etwa 10 % möglich). Erwachsene 1000 ml balancierte, vorgewärmte Vollelektrolytlösung in den ersten 2 h, präklinisch keine Formeln, Noradrenalin bei anhaltender Hypotonie trotz Volumen [LL-E]. Kinder etwa 10 ml/kg KG [SEK]. Parkland nur als Orientierung für die Klinik bei Verzögerung oder Versorgung außerhalb eines Zentrums [LL-E].
5. **Débridement / Dusch-Débridement:** bei Zentrumsindikation vor Verlegung nur abdecken, im Zentrum Wundreinigung und Débridement (z. B. Dusch-Débridement in Analgosedierung); bei Hinweisen auf Grad 2b/3 frühes operatives oder enzymatisches Débridement prüfen. („Depredemordusche“ aus der Anweisung so verstanden – bitte bestätigen.)
6. **Präklinische Maßnahmen:** Eigenschutz, Hitzequelle stoppen; ABCDE [LL-E Kap. 8]; nur kleine Flächen kurz lauwarm kühlen, ab 10 % VKOF (PLATZHALTER) nicht großflächig kühlen, Wärmeerhalt; sauber abdecken, keine Salben; Analgesie [LL-E Kap. 11.5]; Zugang bei Volumenbedarf; je nach Angabe Sauerstoff/Atemweg (Inhalation), Spülen (Verätzung), EKG (Strom), Durchblutungskontrolle (zirkulär), Wärmeerhalt (Kinder); Dokumentation.
7. **Modifizierter ABSI:** Original nach Tobiasen 1982 (weiblich 1; Alter 0–20 = 1 … 81–100 = 5; Inhalationstrauma 1; vollschichtig 1; VKOF je angefangene 10 % = 1 Punkt, höchstens 10). Modifikation (ENTWURF): Punkt „vollschichtig“ erst ab 20 % VKOF (Heidelberger Daten). Eine verbindliche Definition des „modifizierten ABSI“ wurde nicht gefunden – das Team muss festlegen, welche Variante gemeint ist. Fehlende Angaben ergeben eine Spanne.

Neue Eingaben: Schritt 1 Gewicht, Mechanismus, Inhalationstrauma, zirkulär, große Gelenke/Achsel, Begleitverletzungen/Vorerkrankungen, gestörtes ABCD. Schritt 2 nur noch Regionswahl (keine Flächeneingabe).

**Kinder (ENTWURF, Anweisung der Teamleitung 28.11.2026):**
- Ohne Gewichtsangabe Schätzgewicht aus dem Alter nach APLS (aktualisiert 2011): unter 1 Jahr 0,5 × Monate + 4; 1–5 Jahre 2 × Alter + 8; 6–15 Jahre 3 × Alter + 7. Immer als „geschätzt – möglichst wiegen“ gekennzeichnet.
- Präklinisch 10 ml/kg KG pro Stunde balancierte Vollelektrolytlösung bis zur Klinikaufnahme (Inselspital Bern).
- Zur Orientierung für die Klinik: Erhaltungsbedarf nach Holliday-Segar (4-2-1: 4 ml/kg/h für die ersten 10 kg, 2 ml/kg/h für 10–20 kg, 1 ml/kg/h darüber; AWMF 040-016) mit glukosehaltiger Lösung, plus verbrennungsbedingt 2–4 ml/kg/% VKOF in 24 h, Hälfte in den ersten 8 h (modifizierte Parkland-Formel, Inselspital Bern).
- Offen: gegen AWMF 006-128 prüfen; Formel für Säuglinge (Erhaltung bis 6 ml/kg/h möglich).

## 3j. Quick-Modus
In Schritt 1 wählbar. Erfasst werden nur Alter, Körperregion(en) und Foto; danach direkt der Bericht (Schritte Klinik und Tiefenprofil entfallen, das Profil kommt dann ohne KI aus der Foto-Auswertung). „Zum Bericht“ erst, wenn das Foto ausgewertet ist. Der Bericht trägt den Hinweis, dass Unfallhergang, Risikofaktoren und klinische Befunde fehlen und die Empfehlungen unvollständig sind. Kinder: Schätzgewicht aus dem Alter.
**Weniger Text im Quick-Modus:** Erklärungen sind durch Einzeiler ersetzt; ausgeblendet werden Foto-Anleitung, Legende und Rechenweg der VKOF, Platzhalter-Hinweise in den Empfehlungskacheln, ABSI, Patientendaten und Fotoauswertung im Bericht. Sichtbar bleiben: VKOF groß, die vier Empfehlungskacheln, präklinische Maßnahmen, Kinder-Hinweise, Prototyp-Hinweis. Direktaufruf: `http://localhost:3000/?schnell=1`.

## 3l. Bedienung auf dem iPhone und Präsentation
Die App ist für Handys ausgelegt: Schrittleiste ohne Seitwärts-Scrollen, Eingaben mit 16 px (kein automatisches Zoomen auf iOS), Knöpfe mindestens 44 px hoch, Kamerakerbe und Home-Leiste werden freigehalten (`viewport-fit=cover`, `safe-area-inset`), als Web-App zum Home-Bildschirm hinzufügbar (Titel „BurnLens“). Präsentationsseite mit zwei bedienbaren iPhone-Mockups (vollständig und Quick-Modus): `http://localhost:3000/iphone.html`. Sie passt sich dem Bildschirm an: breit (Laptop, Beamer) Text links und zwei iPhones rechts, die die Bildschirmhöhe füllen; mittel (Tablet) iPhones oben, Text darunter; Handy ohne Rahmen, die App füllt den Bildschirm und startet im Quick-Modus. Helles und dunkles Design. Online-Prototyp (claude.ai-Artifact, privat, über das Teilen-Menü freigeben): https://claude.ai/artifact/A5NvpbZLuRdXiwMCxzPUcU – Startseite wird mit `node public/werkzeug/artifact-bauen.js <Ziel>` aus `iphone.html` erzeugt.
Optik der App (28.11.2026): Moduswahl als iOS-Umschalter, Karten mit weichem Schatten, Navigationsleiste in Milchglas-Optik, Logo-Marke, kürzerer Untertitel, im Quick-Modus einzeiliges Entwurfs-Band.

## 3k. Vortrainiertes Segmentierungsmodell (SAM) für die Foto-Auswertung
Auf Anweisung der Teamleitung (27./28.11.2026) zur Qualitätssteigerung. Backup des vorherigen Stands: Git-Markierung `backup-vor-segmentierungsmodell` und Ordner `backup/`.
- **SlimSAM** (Apache-2.0) läuft im Browser (`public/sam.js`, Dateien in `public/vendor/`), lädt nichts aus dem Internet; das Foto verlässt das Gerät nicht. Rechenzeit etwa 5–10 Sekunden pro Foto. Auf Handys und Tablets (zu wenig Arbeitsspeicher) rechnet dasselbe Modell auf dem Server (`public/api/sam.js`): verkleinertes Bild hin, Bildbeschreibung zurück, nichts gespeichert oder geloggt; etwa 13 Sekunden.
- SAM beschreibt jede Bildstelle mit 256 Zahlen; je Teilfläche gemittelt, ergänzen sie die 28 bisherigen Farb- und Formmerkmale der Entscheidungswälder (`public/modell-sam.js`). Ohne SAM gilt automatisch `modell.js`.
- Neu: **Schwelle für Grad 2–3** – eine verbrannte Teilfläche gilt als Grad 2–3, wenn mindestens 30 % der Bäume dafür stimmen (vorher Mehrheit). Grund: Der Grad-2–3-Anteil an der Körperfläche wurde stark unterschätzt.
- Gemessen mit Kreuzvalidierung nach 7 Bildgruppen, beide Varianten gleich (Werkzeug `public/werkzeug/sam-training.js`), bisher → mit SAM: Körperumriss 69 % → 78 %; Grad 3 erkannt 7 % → 13 %; Anteil verbrannt an der Körperfläche mittlerer Fehler 19,0 → 15,7 Pp; Grad-2–3-Anteil an der Körperfläche Verzerrung −18,2 → −3,6 Pp, mittlerer Fehler 21,8 → 17,9 Pp.
- Ehrliche Grenzen: Fehler am einzelnen Bild bleiben groß (im Mittel 15–18 Pp beim Anteil an der Körperfläche, nur 13 Bilder mit Körperumriss); Grad 3 bleibt unzuverlässig. Getestet und verworfen: SAM zeichnet den Körperumriss nach (kein Gewinn).
- nnU-Net: Kein öffentliches vortrainiertes Modell für Verbrennungs-/Wundfotos gefunden; eigenes Training braucht eine NVIDIA-Grafikkarte und mehr markierte Bilder. Entscheidung Team: zunächst SAM-Weg.

## 3m. Mehrfachaufnahme: mehrere Fotos, eine VKOF (Entwurf)

Auf Wunsch der Teamleitung (28.11.2026). Vom Medizin-Team zu prüfen.

- In Schritt 3 lassen sich **bis zu 6 Fotos** aufnehmen, z. B. Vorder- und Rückseite oder verschiedene Körperregionen.
- **Jedes Foto wird einzeln ausgewertet** (Markierung, Bildprüfung, Vollständigkeit, Regionen, Korrektur und Bestätigung in Schritt 5, Tiefenprofil).
- Das erste Foto übernimmt die Regionen aus Schritt 2. **Jedes weitere Foto startet ohne Region**: Für jedes Foto muss gewählt werden, welche Regionen es zeigt (sonst geht es nicht weiter).
- **Gesamt-VKOF = Summe der Fotos.** Jedes Foto trägt bei: verbrannter Anteil (Grad 2–3) × sichtbare Körperoberfläche dieses Fotos (wie 3g).
- **Keine Fläche doppelt zählen:** Ist eine Region auf allen Fotos zusammen mehr als einmal gewählt (z. B. zweimal „rundum“ oder „eine Seite“ + „rundum“), werden die Beiträge dieser Region anteilig gekürzt, sodass sie höchstens einmal ganz zählt. Die App zeigt dann einen Hinweis. Vorder- und Rückseite je als „eine Seite“ zählen zusammen genau einmal.
- Spanne, drittgradiger Anteil und Grad 1 werden genauso addiert.
- Im Bericht stehen die Gesamt-VKOF mit Beitrag je Foto, danach je Foto: Bild, Markierung, Bildprüfung, Tiefenprofil. Die Bestätigung wird je Foto gezählt („auf 1 von 2 Fotos ärztlich bestätigt“).
- Débridement-Hinweis „tiefes Profil“: gilt, wenn das Tiefenprofil auf **irgendeinem** Foto tief ist.

## 3n. Körperregion automatisch erkennen (Entwurf)

Auf Wunsch der Teamleitung (28.11.2026): Fotos sollen der Körperregion zugeordnet werden, die VKOF wird daraus addiert, der Clinical Decision Support rechnet mit der Gesamt-VKOF.

- Vortrainiertes Modell **MediaPipe Pose Landmarker (lite)**, Apache-2.0, läuft im Browser (`public/koerper.js`, Dateien in `public/vendor/mediapipe/`), das Foto verlässt das Gerät nicht.
- Das Modell findet 33 Körperpunkte. Daraus werden Körperteile gebaut (Kopf/Hals, Rumpf, Arme, Hände, Beine, Füße, Gesäß) und jedes Körperpixel der Markierung dem nächsten Körperteil zugeordnet.
- **Vorschlag:** Regionen mit mindestens 5 % der Körperfläche im Foto, verbrannte Regionen schon ab 20 % der Verbrennung. Eine Region zählt nur, wenn einer ihrer eigenen Punkte (z. B. Knie oder Knöchel beim Bein) sichtbar im Bild liegt.
- **Vorne / hinten:** aus der Lage von linker und rechter Schulter zur Hüfte (Rumpf vorne bzw. Rücken; Gesäß nur von hinten). Ein gespiegeltes Foto würde vertauscht.
- **Sichtbarkeit** (eine Seite / rundum) wird nicht erkannt: Standard wie bisher (Rumpf, Rücken, Gesäß, Genital „ganz“, sonst „eine Seite“).
- Der Vorschlag ersetzt die Regionen aus Schritt 2 für dieses Foto. Er muss **ärztlich bestätigt** („Regionen stimmen“) oder geändert werden. Jede Änderung gilt als ärztlich gewählt. Bericht und Entscheidungsunterstützung nennen, ob erkannte Regionen bestätigt sind.
- **Keine Körperhaltung erkennbar** (Nahaufnahme, nur Hand oder Fuß): kein Vorschlag, Hinweis „bitte wählen“. Erstes Foto: Regionen aus Schritt 2; weitere Fotos: von Hand wählen.
- **Messung an den Testbildern (28.11.2026):** 39 Fotos (26 öffentliche, 13 eigene). Nur 2 zeigen genug vom Körper (Oberkörper von vorne, Arm mit Rumpf); beide richtig erkannt (nach Einführung der Regel „eigene Punkte im Bild“; vorher waren bei einem Foto zusätzlich beide Beine falsch vorgeschlagen). Die 37 Nahaufnahmen ergaben richtig keinen Vorschlag. Die Datenbasis ist zu klein für eine Trefferquote.
- Schwellen (`KOERPER_VORGABEN` in `koerper.js`) sind vorläufig.

## 3o. Kontrollschätzung von Hand: Körperschema zum Einzeichnen (Entwurf)

Auf Wunsch der Teamleitung (28.11.2026). Vom Medizin-Team zu prüfen.

- In Schritt 3 (beide Modi), aufklappbar und freiwillig. Unabhängig vom Foto.
- Körperschema Vorder- und Rückseite (gleiche Regionen wie Schritt 2). Jedes Antippen einer Region: ¼ → ½ → ¾ → ganz → leer verbrannt (Grad 2–3).
- Jede Region im Schema ist eine Seite (Faktor ½ wie in 3g). Rumpf vorne, Rücken, Gesäß und Genitalbereich gibt es nur in einer Ansicht und zählen dort ganz.
- **Handflächenregel:** Zähler für Handflächen des Patienten mit Fingern, je **1 %** Körperoberfläche, für kleine oder verstreute Areale.
- **Kontroll-VKOF** = Σ Lund-und-Browder-Anteil (Alter, wie 3f) × Seitenfaktor × eingezeichneter Anteil + Handflächen × 1 %.
- **Die VKOF für die Empfehlungen bleibt die aus dem Foto** (Anweisung der Teamleitung, 3f). Die Kontrollschätzung erzeugt nur Prüfhinweise:
  - Foto und Kontrolle weichen um **≥ 5 Prozentpunkte** ab (PLATZHALTER) → Hinweis in Schritt 3, im Bericht und unter „Verbrennungszentrum · Prüfen“.
  - Kontrolle erreicht die Grad-2-Schwelle für das Zentrum, das Foto nicht (oder das Foto fehlt) → „Prüfen“.

## 3p. Ja/Nein-Fragen im Quick-Modus

- Schritt 1 im Quick-Modus: „Kurz abfragen“ mit sechs Ja/Nein-Fragen. Sie sind Kurzformen der vorhandenen Felder „Unfallhergang und Risikofaktoren“ und schreiben in dieselben Angaben, es gibt **keine neuen Kriterien**:
  - Atemweg, Atmung, Kreislauf oder Bewusstsein gestört? → „instabil“ ja/nein
  - Verdacht auf Inhalationstrauma? → „Verdacht“/„nein“
  - Strom oder Blitz? → Mechanismus „Strom“
  - Verätzung (Chemie)? → Mechanismus „Chemie (Verätzung)“ (schließt Strom aus, gleiches Feld)
  - Zirkulär? → ja/nein
  - Begleitverletzungen oder relevante Vorerkrankungen? → ja/nein
- Unbeantwortet = „unklar“ (wie bisher vorsichtig gewertet).
- Offen (braucht Vorgaben des Medizin-Teams): Verdacht auf Misshandlung bei Kindern, Rauchgas (CO/Cyanid).

## 3q. Kurze Übergabe (ATMIST)

- Oben im Bericht (beide Modi): **A**lter/Geschlecht/Gewicht · **T**Unfallzeit · **M**echanismus und Inhalationstrauma · **I**: VKOF aus dem Foto mit Spanne, Grad 3, Kontrollschätzung, Regionen, zirkulär, Begleitverletzungen · **S**: ABCD gestört · **T**: Empfehlung Zentrum und Volumen. Dazu Hinweise, wenn Markierung oder erkannte Regionen nicht bestätigt sind.
- Knöpfe: Kopieren, Teilen (übergibt nur den Text an eine App der Wahl, z. B. Messenger), Drucken/PDF. Kein Foto, BurnLens speichert nichts.

## 3r. Ohne Internet nutzbar

- Ein Service Worker (`public/sw.js`) speichert beim ersten Öffnen die App-Dateien und Modelle im Browser (ca. 23 MB). Danach startet und rechnet BurnLens auch ohne Netz.
- Gespeichert werden **nur Programmdateien**, nie Fotos, Eingaben oder Ergebnisse. `/api/` und `/daten/` gehen nie in den Speicher.
- Ohne Netz kann die Server-Bildanalyse (SAM auf dem Handy, 3k) nicht laufen: Die App rechnet sofort ohne SAM (ungenauer) und sagt das in Schritt 3 und unter der Tiefenkarte.
- Neue Versionen werden im Hintergrund geladen und sind ab dem nächsten Öffnen aktiv.

## 3s. Bedienung mit Handschuhen

- Auf Touch-Geräten: Knöpfe mindestens 54 px hoch (Navigation 58 px), Auswahlfelder 50 px, größere Schrift, größere Häkchen.
- Körperschema auf schmalen Bildschirmen groß, Vorder-/Rückseite zum Wischen.

## 3t. Nächstes Zentrum für Schwerbrandverletzte (Entwurf)

Auf Wunsch der Teamleitung (28.11.2026).

- Erscheint im Bericht in der Kachel „Verbrennungszentrum“, wenn die Verlegung **indiziert** ist oder als **Grenzfall** geprüft werden soll.
- Immer oben: **Zentrale Anlaufstelle für die Vermittlung von Betten für Schwerbrandverletzte (Feuerwehr Hamburg), 040 42851-4950**, als Knopf zum direkten Anrufen. Nummer laut Startseite und Zentrenliste der DGV.
- Knopf „Nächstes Zentrum über meinen Standort finden“: Standort des Geräts (nach Erlaubnis). Er bleibt im Arbeitsspeicher und wird nicht gespeichert oder gesendet. Bei „Neue Erfassung“ wird er vergessen.
- Gezeigt werden die **3 nächsten Zentren mit Betten für die Altersgruppe** (Kinder unter 16 Jahren: Kinder-Betten; sonst und bei fehlendem Alter: Erwachsenen-Betten). Dazu Entfernung (**Luftlinie, keine Fahrzeit**), Adresse, Bettenzahl und die Telefonnummer als Knopf. Das nächste Zentrum erscheint auch in der kurzen Übergabe.
- **Daten:** `public/zentren.js`, 38 Einträge aus der Liste der Deutschen Gesellschaft für Verbrennungsmedizin (DGV), https://www.verbrennungsmedizin.de/brandverletztenzentren, abgerufen 28.11.2026. Koordinaten der Adressen über OpenStreetMap (Nominatim).
- **Grenzen (bitte prüfen):**
  - Die DGV-Seite heißt „Einige Brandverletztenzentren in Deutschland“ und ist vielleicht nicht vollständig.
  - Die Telefonnummer ist die **allgemeine Nummer des Zentrums** laut DGV. Eine eigene Nummer der Notaufnahme oder des Schockraums ist dort nicht gelistet. Für die Ankündigung sollten das Team bzw. die Zentren die richtige Nummer bestätigen.
  - Unfallkrankenhaus Berlin: Nummer vom Team auf **030 5681-4145** korrigiert (28.11.2026); die DGV-Liste nennt noch 030 5681-3501.
  - Ausnahmen laut DGV: München Bogenhausen mit Dienstarzt-Nummer (Stützpunkt 089 9270-6250), Mannheim (Kinder) nur mit Terminnummer, Koblenz zurzeit 0 Betten (wird deshalb nicht vorgeschlagen).
  - Freie Betten kennt die App nicht, deshalb vor dem Transport anmelden bzw. die Bettenvermittlung anrufen.
  - Ältere Quellen nennen für die Feuerwehr Hamburg 040 42851-3998. Die DGV-Seite nennt aktuell -4950.

## 4. Was die App nie tut
- ~~Keine Therapieempfehlung~~ → ersetzt durch Abschnitt 3i (Entwurf, auf Anweisung). Keine Medikamentendosierungen außer den Volumenangaben der Leitlinie.
- Keine eindeutige Diagnose, keine Ampel für die Verbrennungstiefe
- Der ABSI wird nie zur Therapiebegrenzung verwendet (Bevölkerungsstatistik).
- _weitere Punkte ergänzen_

## 5. Im Zweifel die sichere Seite
_Literaturstand (siehe `LITERATUR.md`, Abschnitt 2): Die Quellen widersprechen sich, ob die Tiefe eher über- oder unterschätzt wird. Entscheidung liegt beim Medizin-Team._
_Überlegung des Medizin-Teams: Lieber Übertriage (tiefer einschätzen) oder Untertriage? Begründung:_
