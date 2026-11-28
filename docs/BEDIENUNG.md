# Bedienung

[← zurück zur Übersicht](../README.md) · [Technik und Messwerte](TECHNIK.md)

> **Prototyp – nur Testdaten. Kein Ersatz für ärztliche Beurteilung.**

Diese Anleitung beschreibt jeden Schritt der App, den Bericht, die Korrekturwerkzeuge, das Markier-Werkzeug fürs Team und das Einrichten auf dem iPhone.

## Inhalt

1. [Zwei Arten der Erfassung](#zwei-arten-der-erfassung)
2. [Schritt 1 · Patient](#schritt-1--patient)
3. [Schritt 2 · Region](#schritt-2--region)
4. [Schritt 3 · Foto](#schritt-3--foto)
5. [Schritt 4 · Klinik](#schritt-4--klinik)
6. [Schritt 5 · Tiefenprofil und Korrektur](#schritt-5--tiefenprofil-und-korrektur)
7. [Der Bericht](#der-bericht)
8. [Auf dem iPhone](#auf-dem-iphone)
9. [Markier-Werkzeug fürs Team](#markier-werkzeug-fürs-team)
10. [Häufige Fragen](#häufige-fragen)

---

## Zwei Arten der Erfassung

Ganz oben in Schritt 1 wird umgeschaltet.

| | Schnellmodus | Vollständig |
|---|---|---|
| Schritte | Patient → Region → Foto → Bericht | Patient → Region → Foto → Klinik → Tiefenprofil → Bericht |
| Eingaben | nur Alter | Alter, Geschlecht, Unfallzeit, Gewicht, Unfallhergang, Risikofaktoren, klinischer Befund |
| Texte | Einzeiler, kompakter Bericht | ausführliche Erklärungen, Rechenweg, ABSI |
| Empfehlungen | unvollständig (Hinweis im Bericht) | vollständig |
| Direkt öffnen | `…/index.html?schnell=1` oder `…/index.html#schnell` | `…/index.html` |

Die gewählte Art bleibt bei „Neue Erfassung“ erhalten.

---

## Schritt 1 · Patient

<img src="bilder/01-start-schnellmodus.jpg" width="220" align="right" alt="Schritt 1 im Schnellmodus">

- **Alter (Jahre):** wichtig für Kinder. Unter 16 Jahren gelten die Kinder-Werte (Schwellen, Flüssigkeit, kein ABSI). Die Körperanteile nach Lund und Browder werden für das **genaue Alter** berechnet. Ohne Alter rechnet die App mit Erwachsenenwerten.
- **Geschlecht** (nur vollständig): fließt in den ABSI ein.
- **Unfallzeitpunkt** (nur vollständig): „Jetzt“ setzt die aktuelle Uhrzeit. Die App zeigt, wie lange der Unfall her ist. Liegt er mehr als 2 Stunden zurück, erscheint im Bericht der Hinweis auf die Volumenberechnung nach Formel.

Keine Namen und keine Kennungen eingeben.

<br clear="right">

### Unfallhergang und Risikofaktoren (nur vollständig)

<img src="bilder/06-risikofaktoren.jpg" width="220" align="right" alt="Risikofaktoren">

| Feld | Auswahl | Wirkung im Bericht |
|---|---|---|
| Körpergewicht | kg, geschätzt | ml-Angaben; bei Kindern sonst Schätzgewicht aus dem Alter |
| Mechanismus | Flamme, Verbrühung, Kontakt, Explosion, Strom, Blitz, Chemie, unklar | Strom/Blitz und Chemie sind Verlegungskriterien; Strom bringt EKG-Hinweis, Chemie „spülen“ |
| Inhalationstrauma | ja, Verdacht, nein, unklar | Verlegung, Intensivstation, Sauerstoff, Atemweg |
| Zirkuläre Verbrennung | ja, nein, unklar | Verlegung, Durchblutungskontrolle, Escharotomie prüfen |
| Große Gelenke oder Achsel | ja, nein, unklar | Verlegungskriterium |
| Begleitverletzungen / Vorerkrankungen | ja, nein, unklar | Verlegungskriterium |
| Atemweg, Atmung, Kreislauf oder Bewusstsein gestört | ja, nein, unklar | Intensivstation, Volumen, Atemweg vor Transport sichern |

„unklar“ und keine Angabe erscheinen im Bericht unter „Noch offen bzw. unklar“.

<br clear="right">

---

## Schritt 2 · Region

<img src="bilder/02-region.jpg" width="220" align="right" alt="Regionswahl">

Die Körperregion(en) antippen, **die das Foto zeigt**. Vorder- und Rückseite, 13 Regionen, Mehrfachauswahl.

Das ist wichtig für die Rechnung: Aus den Regionen ergibt sich, wie viel Körperoberfläche im Foto zu sehen ist. Eine zu viel gewählte Region macht die VKOF zu klein, eine fehlende macht sie zu groß.

Hände, Füße, Kopf/Hals und Genitalbereich sind zugleich besondere Lokalisationen für die Verlegung ins Zentrum.

<br clear="right">

---

## Schritt 3 · Foto

<img src="bilder/03-foto-vkof.jpg" width="220" align="right" alt="Automatische Markierung und VKOF">

1. **„Wunde fotografieren / Bild wählen“** öffnet am Handy die Kamera, am Laptop die Dateiauswahl.
2. Die App prüft **Auflösung, Schärfe und Belichtung**. Bei Mängeln: neues Foto oder „Bild trotz Hinweisen verwenden“.
3. Bestätigen, dass die ganze Wunde mit etwas gesunder Haut am Rand im Bild ist.
4. Die Auswertung startet **sofort nach dem Hochladen**. Mit dem Bildmodell dauert sie etwa 5–10 Sekunden, beim allerersten Mal länger, weil rund 30 MB Modelldateien geladen werden.

Darunter erscheinen:

- das Foto mit der **automatischen Markierung**, abgedunkelt außerhalb des Körpers;
- die **VKOF in Prozent** (nur Grad 2–3) mit **Spanne**;
- **„Welche Körperregionen zeigt das Foto?“**: hier lässt sich die Auswahl aus Schritt 2 anpassen und je Region zwischen „eine Seite“ (zählt halb) und „rundum / ganz“ wählen;
- im vollständigen Modus der Rechenweg, zum Beispiel *23 % der sichtbaren Körperfläche sind Grad 2–3 × 3,5 % Körperoberfläche sichtbar (Arm rechts 7 % × ½)*.

**Mehrere Fotos (Mehrfachaufnahme):** Mit **„+ Weiteres Foto aufnehmen“** kommen bis zu 6 Fotos dazu, z. B. Vorder- und Rückseite oder Arm und Rumpf. Oben erscheint eine **Bildleiste**: antippen wechselt das Foto, darunter stehen je Foto die VKOF. „Dieses Foto ersetzen“ und „Dieses Foto entfernen“ betreffen nur das gewählte Foto.

- Für jedes weitere Foto unter **„Welche Körperregionen zeigt Foto 2?“** die Regionen wählen. Ohne Region geht es nicht weiter.
- Die **Gesamt-VKOF aus allen Fotos** steht im blau umrandeten Kasten, mit dem Beitrag jedes Fotos.
- Dieselbe Region auf zwei Fotos (Vorder- und Rückseite): je Foto **„eine Seite“** wählen. Ist eine Region zusammen mehr als einmal gewählt, kürzt die App sie, damit nichts doppelt zählt, und weist darauf hin.
- Jedes Foto braucht seine eigene Bestätigung „Die ganze Wunde ist im Bild“.
- In Schritt 5 lässt sich über dieselbe Bildleiste jedes Foto einzeln prüfen, korrigieren und bestätigen.

**Körperregion automatisch erkannt:** Zeigt ein Foto genug vom Körper (z. B. Oberkörper, ganzer Arm mit Schulter), erkennt die App die Körperhaltung und trägt die sichtbaren Regionen selbst ein, mit „Ansicht von vorne“ oder „von hinten“. Darunter steht, wo die Verbrennung vor allem liegt. Bitte prüfen: **„Regionen stimmen“** antippen oder unten ändern. Bei Nahaufnahmen (nur Wunde, Hand, Finger) erkennt die App keine Region und bittet darum, sie zu wählen.

**Kontrollschätzung von Hand (aufklappen, freiwillig):** Im Körperschema die verbrannten Flächen antippen. Jedes Antippen färbt stärker: ¼ → ½ → ¾ → ganz → wieder leer. Auf dem Handy zur Rückseite wischen. Kleine oder verstreute Areale mit **+ / −** als Handflächen zählen (eine Patientenhand mit Fingern ≈ 1 %). Die App vergleicht mit dem Foto. Bei 5 Prozentpunkten Unterschied oder mehr erscheint ein Hinweis, auch im Bericht. Die Empfehlungen rechnen weiter mit der VKOF aus dem Foto.

**Ohne Internet:** Einmal mit Internet öffnen, danach geht es auch offline. Ohne Netz ist die Bildanalyse auf dem Handy ungenauer (ohne SAM). Die App zeigt das an.

**Tipps für gute Fotos:** senkrecht über der Wunde, ganze Wunde im Bild, gleichmäßiges Licht ohne harte Schatten, nicht gegen das Licht, ruhig halten.

<br clear="right">

**Farben der Markierung**

| Farbe | Klasse | Bedeutung |
|---|---|---|
| hellblau | Oberflächlich (Grad 1) | gerötet, Haut intakt, keine Blasen; zählt **nicht** zur VKOF |
| blau | Grad 2, Blasen | Wundgrund nicht beurteilbar, 2a und 2b nicht sicher unterscheidbar |
| violett | Weißlich | dringend klinisch beurteilen (Rekapillarisierungszeit) |
| dunkelblau | Imponiert drittgradig (Grad 3) | wird im Foto oft unterschätzt |

---

**Schnellmodus, Schritt 1 „Kurz abfragen“:** sechs Ja/Nein-Fragen (ABCD gestört, Inhalationstrauma, Strom/Blitz, Verätzung, zirkulär, Begleitverletzungen). Sie füllen dieselben Angaben wie im vollständigen Modus. Unbeantwortet gilt als „unklar“.

**Kurze Übergabe:** Oben im Bericht steht die Übergabe nach ATMIST (Alter, Zeit, Mechanismus, Verletzungen, Zeichen, Therapie). **Kopieren**, **Teilen** (nur Text an eine App deiner Wahl) oder **Drucken / PDF**.

**Nächstes Zentrum:** Ist eine Verlegung ins Zentrum indiziert oder zu prüfen, stehen im Bericht in der Kachel „Verbrennungszentrum“:
- oben der Knopf **„Bettenvermittlung anrufen: 040 42851-4950“** (Feuerwehr Hamburg, vermittelt freie Betten bundesweit);
- **„Nächstes Zentrum über meinen Standort finden“**: Das Handy fragt einmal nach der Standort-Erlaubnis. Danach erscheinen die 3 nächsten Zentren für Kinder bzw. Erwachsene mit Entfernung (Luftlinie), Adresse und **Anrufen**-Knopf. Das nächste Zentrum steht auch in der kurzen Übergabe.

## Schritt 4 · Klinik

<img src="bilder/07-klinik-mehrfachauswahl.jpg" width="220" align="right" alt="Klinische Befundmatrix">

Klinische Befundmatrix (nur vollständig). **Je Merkmal sind mehrere Angaben möglich**, weil gemischt tiefe Wunden oft verschiedene Befunde nebeneinander zeigen.

| Merkmal | Auswahl |
|---|---|
| Wundgrund | rosig, marmoriert, weißlich, nekrotisch, unklar |
| Blasenbildung | vorhanden, fehlend, unklar |
| Rekapillarisierung | erhalten, verzögert, fehlend, unklar |
| Sensibilität | erhalten, reduziert, aufgehoben, unklar |
| Wundoberfläche | feucht, trocken, lederartig, unklar |

„unklar“ hebt die anderen Angaben eines Merkmals auf und hat keinen Einfluss. Die Angaben verschieben das Tiefenprofil. Nekrotisch, lederartig, fehlende Rekapillarisierung oder aufgehobene Sensibilität gelten außerdem als Zeichen vollschichtiger Anteile (ABSI, Débridement).

<br clear="right">

---

## Schritt 5 · Tiefenprofil und Korrektur

<img src="bilder/08-korrektur.jpg" width="220" align="right" alt="Korrektur der Markierung">

**Markierung prüfen und korrigieren.** Die automatische Markierung ist ein Vorschlag.

| Werkzeug | So geht's |
|---|---|
| Klasse wählen | Radierer (keine Verbrennung), Grad 1, Grad 2 Blasen, Weißlich, Grad 3 |
| Pinsel | im Foto malen; Größe mit dem Regler |
| Zauberstab | tippt eine Stelle an und füllt die zusammenhängende Fläche ähnlicher Farbe |
| Polygon | Punkte setzen; Doppelklick oder Enter schließt, Esc bricht ab, Rücktaste löscht den letzten Punkt |
| Rückgängig | letzten Schritt zurücknehmen |
| Vorschlag wiederherstellen | zurück zur automatischen Markierung |
| **Markierung bestätigen** | VKOF und Bericht beruhen dann auf der ärztlich bestätigten Markierung |

Jede Korrektur rechnet Flächen und VKOF sofort neu. Foto und Korrekturen werden nicht gespeichert.

<br clear="right">

<img src="bilder/09-tiefenskala.jpg" width="220" align="right" alt="Tiefenskala">

**Burn Depth Scale.** Links der Hautquerschnitt (Epidermis, oberflächliche Dermis, tiefe Dermis, Subkutis), daneben die Wahrscheinlichkeit je Schicht und der **diagnostische Tiefenkorridor**: alle Schichten von der flachsten bis zur tiefsten mit mindestens 10 % Wahrscheinlichkeit (vorläufige Regel, Medizin-Team). Darunter steht, worauf das Profil beruht (Foto und klinische Angaben) und das Profil nur nach Foto zum Vergleich.

Immer dabei: „Eine vollschichtige Schädigung kann nicht sicher ausgeschlossen werden.“ und „Eine klinische Mitbeurteilung ist erforderlich.“

<br clear="right">

---

## Der Bericht

<img src="bilder/10-bericht-kind.jpg" width="220" align="right" alt="Bericht Kind">

Reihenfolge von oben nach unten:

1. **VKOF groß**, automatisch aus dem Foto, mit Spanne, Grundlage (Regionen, ärztlich bestätigt ja/nein) und dem im Foto drittgradig markierten Anteil.
2. Bei Kindern: Hinweise zu Lund und Browder, Handfläche ≈ 1 %, häufige Überschätzung.
3. **Verbrennungszentrum:** erfüllte Kriterien, Grenzfälle („Prüfen“), Zeitpunkt und Weg der Verlegung, offene Angaben.
4. **Intensivstation:** Gründe (Inhalationstrauma, gestörtes ABCD, Strom, große VKOF, hoher ABSI).
5. **Volumentherapie:** Menge und Lösung. Erwachsene 1000 ml in den ersten 2 Stunden; Kinder 10 ml/kg/h präklinisch, dazu Orientierung für die Klinik.
6. **Débridement / Dusch-Débridement:** vor der Verlegung nur abdecken, im Zentrum Wundreinigung und Débridement.
7. **Präklinische Maßnahmen** als nummerierte Checkliste.
8. **Modifizierter ABSI** (Erwachsene; bei Kindern nicht angewendet).
9. Patientendaten, Fotoauswertung, klinischer Befund, Tiefenprofil.

Farbpunkte vor den Kachelüberschriften: **rot** = indiziert, **orange** = prüfen / erwägen, **grün** = kein Kriterium, **blau** = Information oder nicht beurteilbar.

**Drucken / als PDF sichern** öffnet den Druckdialog des Browsers (nicht im claude.ai-Prototyp). **Neue Erfassung** braucht einen zweiten Klick zur Bestätigung und verwirft alle Eingaben.

<br clear="right">

<img src="bilder/11-bericht-zentrum.jpg" width="220" alt="Empfehlung Zentrum"> <img src="bilder/05-bericht-empfehlungen.jpg" width="220" alt="Weitere Empfehlungen">

---

## Auf dem iPhone

1. https://wund-ai.vercel.app in **Safari** öffnen. Am Handy erscheint die App bildschirmfüllend im Schnellmodus.
2. Teilen-Symbol → **„Zum Home-Bildschirm“** → Hinzufügen. Die App heißt dort „BurnLens“ und öffnet ohne Browserleiste.
3. Das Foto direkt mit der Kamera aufnehmen oder aus den Fotos wählen.

Die Oberfläche hält Kamerakerbe und Home-Leiste frei, Eingabefelder zoomen nicht, alle Knöpfe sind mindestens 44 Punkte hoch.

Im selben WLAN wie der Laptop geht es auch lokal: Der Server zeigt beim Start die Adresse für das Handy an (zum Beispiel `http://192.168.x.x:3000`). Private Bilder des Teams sind dort aus Sicherheitsgründen nicht sichtbar.

---

## Markier-Werkzeug fürs Team

http://localhost:3000/markieren.html (nur am eigenen Rechner, online nicht verfügbar).

Hier zeichnet das Team auf Testbildern ein, was verbrannt ist und wo der Körper ist. Daraus lernt das Modell. Jede Änderung wird automatisch in `daten/markierungen/` gespeichert.

| Taste | Funktion |
|---|---|
| `1` `2` `3` `4` | Klasse Grad 1, Blasen, Weißlich, Grad 3 |
| `0` oder `E` | Radierer |
| `B` | Pinsel |
| `W` | Zauberstab |
| `P` | Polygon (Enter schließt, Esc bricht ab, Rücktaste löscht Punkt) |
| `[` `]` | Pinsel kleiner / größer |
| `O` | Ebene umschalten: Wunde ↔ Körperumriss |
| `Z` | Rückgängig |
| `V` | App-Vorschlag übernehmen |
| `K` | KI-Vorschlag holen (nur mit API-Schlüssel) |
| `Enter` | Fertig, nächstes Bild |
| `←` `→` | Bild zurück / vor |

Weitere Funktionen: **Vergleich** (Überdeckung der App mit euren Markierungen je Klasse), **Kalibrieren** (Farbschwellen automatisch abstimmen), Löschen mit zweitem Klick. Eigene Fotos in `daten/privat/` erscheinen mit Schloss und bleiben auf dem Rechner. Wie aus den Markierungen ein neues Modell wird, steht in [TECHNIK.md](TECHNIK.md#modell-neu-trainieren).

---

## Häufige Fragen

**Die Seite zeigt oben einen roten Hinweis „als Datei geöffnet“.**
Die App wurde direkt als Datei geöffnet. Bitte über http://localhost:3000 oder die Online-Adresse öffnen.

**Auf dem Handy lud die Seite immer wieder neu.**
Das war ein Speicherabsturz durch das große Bildmodell SAM. Auf Handys und Tablets rechnet SAM deshalb jetzt auf dem Server: Ein verkleinertes Bild wird dorthin geschickt, ausgewertet und nicht gespeichert. Die Auswertung dauert dadurch etwa 15 Sekunden und braucht Internet. Ohne Internet rechnet die App ohne SAM (ungenauer) und sagt das unter der Tiefenkarte.

**Die erste Auswertung dauert lange.**
Beim ersten Mal lädt der Browser das Bildmodell (rund 30 MB). Danach liegt es eine Woche im Zwischenspeicher.

**Die VKOF ist offensichtlich zu klein oder zu groß.**
Zuerst die Regionen unter dem Foto prüfen („eine Seite“ oder „rundum“). Dann in Schritt 5 die Markierung korrigieren und bestätigen.

**Warum fehlt der ABSI?**
Bei Kindern unter 16 Jahren wird er bewusst nicht berechnet; im Schnellmodus ist er ausgeblendet.

**Funktioniert die App ohne Internet?**
Lokal ja: Server und Modelldateien liegen auf dem Laptop, das Handy braucht nur dasselbe WLAN. Die Online-Version braucht zum Laden der Seite eine Verbindung; die Auswertung selbst läuft danach auf dem Gerät.
