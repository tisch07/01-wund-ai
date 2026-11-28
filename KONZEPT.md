# App-Konzept BurnLens

> Zielbild der App. Medizinische Inhalte (Klassen, Pflichtsätze, Schwellenwerte) stehen verbindlich in `spec.md`.
> Status: Entwurf des Teams.

## Grundidee
Foto der Verbrennung aufnehmen, die App wertet es aus und zeigt **keine feste Diagnose**, sondern ein **Wahrscheinlichkeitsprofil der Verbrennungstiefe**:
- als **topografische Tiefenkarte** im Foto (Burn Depth Mapping): wo welcher Grad am wahrscheinlichsten ist
- als **anatomische Tiefenskala** (Burn Depth Scale): bis zu welcher Hautschicht der Schaden am wahrscheinlichsten reicht

Immer sichtbar im Ergebnis:
- „Eine vollschichtige Schädigung kann nicht sicher ausgeschlossen werden.“
- „Eine klinische Mitbeurteilung ist erforderlich.“

Keine Ampel, keine Risikostufe, keine Therapieempfehlung.

## Zielgruppe und Einsatz
Präklinisch und stationär: Ärztinnen und Ärzte, Notfallsanitäterinnen und Notfallsanitäter. Langfristig vielleicht ambulant für nicht medizinisches Personal.

## Ablauf in 5 Screens plus Bericht

| Nr. | Screen | Inhalt |
|---|---|---|
| 1 | **Patientenassessment** | Alter, Geschlecht, Unfallzeitpunkt. Kein Name, keine Kennung. Der Unfallzeitpunkt ist wichtig, weil es innerhalb von 24–72 Stunden zu einer Nachtiefung kommen kann. |
| 2 | **Body Mapping** | Betroffene Körperregion(en) auf einer Körperskizze antippen. Die Region wird **vor** dem Foto erfasst, damit sie in die Auswertung und die klinische Einordnung einfließen kann. |
| 3 | **Image Acquisition** | Standardisierte Fotografie mit Kameraführung (Abstand, Winkel, Rahmen). Automatische Prüfung von **Bildschärfe**, **Belichtung** und **Vollständigkeit** der Wunde. Bei Mängeln: Hinweis und neues Foto. |
| 4 | **Clinical Assessment** | Klinische Befundmatrix zum Anklicken: Wundgrund, Blasenbildung, Rekapillarisierung(szeit), Sensibilität, Wundoberfläche (Auswahl siehe `spec.md`, Abschnitt 3a). Ergänzt die Informationen aus dem Foto. |
| 5 | **Burn Depth Profiling** | Anatomische Tiefenskala mit Hautquerschnitt, **KI-generierte Segmentierungsmaske** als Tiefenkarte über dem Foto, **Wahrscheinlichkeitsprofil** je Schicht, **diagnostischer Tiefenkorridor**, Pflichtsätze, sichtbare Unsicherheiten. |
| – | **Burn Assessment Report** | Zusammenfassung aller Angaben auf einer Seite: Patientendaten, Region, Foto mit Maske, klinische Befunde, Tiefenprofil, Unsicherheiten, Pflichtsätze, Prototyp-Hinweis. |

### Begriffe
- **Burn Depth Mapping / Segmentierungsmaske:** Die KI markiert im Foto die verbrannte Fläche und färbt Bereiche nach der wahrscheinlichsten Tiefe ein (wie eine Höhenkarte).
- **Burn Depth Scale:** Hautquerschnitt mit Epidermis, oberflächlicher Dermis, tiefer Dermis und Subkutis; daneben die Wahrscheinlichkeit je Schicht.
- **Diagnostischer Tiefenkorridor:** Der Bereich zwischen der flachsten und der tiefsten Schicht, die nach Foto und klinischen Angaben in Frage kommt, auf der Tiefenskala als Band eingezeichnet. _Wie der Korridor genau bestimmt wird, legt das Medizin-Team in `spec.md` fest._

## Gestaltung
- **Farbkonzept „Clinical Blue“:** ruhiges, professionelles Blau als Leitfarbe für Knöpfe, Überschriften und Balken; viel Weiß und helle Blautöne als Flächen. Keine Ampelfarben (Rot, Gelb, Grün) für Ergebnisse.
- Große Bedienelemente, auch mit Handschuhen bedienbar.
- Prototyp-Hinweis auf jedem Screen sichtbar: „Prototyp – nur Testdaten. Kein Ersatz für ärztliche Beurteilung.“

| Farbe | Wert | Verwendung |
|---|---|---|
| Clinical Blue | `#0B5CAD` | Leitfarbe, Knöpfe, Balken |
| Clinical Blue dunkel | `#083F78` | Überschriften, gedrückte Knöpfe |
| Clinical Blue hell | `#E8F1FB` | Flächen, Hinweisboxen |
| Hintergrund | `#F5F8FC` | Seitenhintergrund |
| Text | `#13233A` | Fließtext |

## Technik
- **Zielbild:** Frontend in **Flutter** für iPhone, Android und iPad, mit Kamera, Body Mapping und klinischen Befunden.
- **Hackathon-Prototyp:** Web-App (`server.js` + `public/index.html`), läuft im Browser auf Laptop, Handy und Tablet ohne Installation. Sie dient als Klick-Prototyp und Vorlage für die spätere Flutter-App.
- **KI:** Der Server schickt das Foto an ein Bildmodell. Der API-Schlüssel bleibt immer auf dem Server, nie in der App.
- **Datenschutz:** Keine Speicherung von Fotos oder Angaben, nur Testdaten.

## Umsetzungsstand
| Baustein | Stand |
|---|---|
| Ablauf mit 5 Screens und Bericht, Weiter/Zurück, Fortschrittsleiste | im Web-Prototyp vorhanden |
| Screen 1 Patientenassessment (Alter, Geschlecht, Unfallzeitpunkt) | vorhanden |
| Schnellmodus (nur Alter, Region, Foto → Bericht, wenig Text) | vorhanden (spec.md 3j) |
| Handy-Bedienung (iPhone) und Präsentation mit iPhone-Mockups (`/iphone.html`) | vorhanden (spec.md 3l) |
| Kinder: Lund und Browder nach genauem Alter, Schätzgewicht, Flüssigkeit nach Gewicht, kein ABSI | vorhanden, Entwurf (spec.md 3f, 3i) |
| Screen 1 Unfallhergang und Risikofaktoren (Gewicht, Mechanismus, Inhalation, zirkulär, Gelenke, Begleitverletzungen, ABCD) | vorhanden, für die Entscheidungsunterstützung |
| Screen 2 Body Mapping (Vorder- und Rückseite, 13 Regionen) | vorhanden; VKOF wird ausschließlich automatisch aus dem Foto errechnet (spec.md 3f/3g) |
| Foto-Auswertung mit vortrainiertem Segmentierungsmodell SlimSAM + gelernten Entscheidungswäldern | vorhanden, im Browser; Messwerte spec.md 3k |
| Bericht: VKOF, Entscheidungsunterstützung (Zentrum, Intensivstation, Volumen inkl. Kinder, Débridement, Präklinik), modifizierter ABSI | vorhanden, ENTWURF (spec.md 3i), vom Medizin-Team zu prüfen |
| Screen 3 Foto mit Anleitung, Hilfsrahmen, Prüfung von Auflösung, Schärfe, Belichtung; Vollständigkeit zum Bestätigen | vorhanden. Prüfwerte vorläufig, an Testbildern geprüft |
| Screen 4 Klinische Befundmatrix | vorhanden, wird mit dem Foto verrechnet (spec.md 3c, Entwurf) |
| Screen 5 Tiefenkarte (nur Körper, gelerntes Modell, ärztliche Korrektur und Bestätigung), Burn Depth Scale, Profil, Tiefenkorridor, Pflichtsätze, Unsicherheiten, Fläche im Foto → % Körperoberfläche | vorhanden; Werte Entwurf (spec.md 3d–3g) |
| Burn Assessment Report mit Drucken / PDF | vorhanden |
| KI-Auswertung (Claude über den Server) | vorbereitet, braucht API-Schlüssel |
| nnU-Net | offen: kein öffentliches vortrainiertes Modell; braucht GPU und mehr markierte Bilder |
| Regel für den Tiefenkorridor | Platzhalter (Schichten ab 10 %), Medizin-Team |
| Flutter-App | offen (nach dem Hackathon) |

