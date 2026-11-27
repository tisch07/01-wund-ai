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
| Grad 1 | Epidermis | _vom Medizin-Team ergänzen_ |
| Grad 2a | Oberflächliche Dermis | _vom Medizin-Team ergänzen_ |
| Grad 2b | Tiefe Dermis | _vom Medizin-Team ergänzen_ |
| Grad 3 | Vollschichtig (bis Subkutis) | _vom Medizin-Team ergänzen_ |

Quelle(n): _____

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

**Offen:** Ob und wie diese Angaben das Wahrscheinlichkeitsprofil verändern, legt das Medizin-Team fest. Bis dahin werden sie nur erfasst und angezeigt.

## 3b. Dynamik der Verbrennung (wortgetreu)
- Verbrennungen und Verbrühungen sind dynamisch: Innerhalb von 24–72 Stunden kann es zu einer Nachtiefung kommen.
- Deshalb wird der **Unfallzeitpunkt** im Patientenassessment erfasst (Screen 1) und im Bericht mit der Zeit seit dem Unfall angezeigt.
- Bei den Grenzen im Ergebnis und im Bericht steht immer: „Verbrennungen und Verbrühungen sind dynamisch: Innerhalb von 24–72 Stunden kann es zu einer Nachtiefung kommen. Die Einschätzung gilt nur für den Zeitpunkt der Aufnahme.“

## 4. Was die App nie tut
- Keine Therapieempfehlung, keine Medikamente
- Keine eindeutige Diagnose, keine Ampel oder Risikostufe
- _weitere Punkte ergänzen_

## 5. Im Zweifel die sichere Seite
_Überlegung des Medizin-Teams: Lieber Übertriage (tiefer einschätzen) oder Untertriage? Begründung:_
