# Literaturgrundlage (LITERATUR.md)

> Stand: Entwurf, Recherche vom 27.11.2026. Grundlage für `spec.md`. **Die Quellen wurden über eine Websuche gefunden und in Zusammenfassungen gelesen, nicht im Volltext geprüft.** Das Medizin-Team prüft Aussagen und Zahlen vor der Verwendung gegen die Originale. Nichts hier ist eine Therapieempfehlung.

## 1. Einteilung und sichtbare Zeichen
Mehrere klinische Merkblätter beschreiben die Tiefen übereinstimmend (Begriffe und Heilungszeiten weichen leicht ab):

| Tiefe | Zeichen laut Quellen | Heilung laut Quellen |
|---|---|---|
| Epidermal (Grad 1) | gerötet, Haut intakt, keine Blasen, rasche Rekapillarisierung | etwa 3–7 Tage |
| Oberflächlich dermal (2a) | Blasen, rosa bis roter feuchter Wundgrund, rasche Rekapillarisierung, sehr schmerzhaft | etwa 14 Tage (eine britische Quelle: 2–3 Wochen) |
| Tief dermal (2b) | fleckig rot oder weißlich, träge oder fehlende Rekapillarisierung, reduzierte Sensibilität, verzögerte Blutung auf Nadelstich | langsam, oft Narben, oft chirurgische Behandlung |
| Vollschichtig (3) | trocken, weiß, braun oder verkohlt, kein Abblassen, keine Rekapillarisierung, Haut unempfindlich | chirurgische Behandlung |

Die Heilungszeiten dienen nur der Einordnung und werden von der App **nicht** ausgegeben.

Quellen: NHS North Bristol, Burns Assessment · ACI NSW, Recognising burn depths · LHSC, Burn classification · patient.info, Burns assessment and management · Wounds UK (content_9498). Links siehe `spec.md` und unten.

## 2. Wie zuverlässig ist die klinische Tiefenbeurteilung?
- Die klinische Beurteilung ist laut Übersichten in etwa 60–75 % der Fälle zutreffend. Eine Quelle nennt etwa 50 % bei wenig erfahrenen und etwa 75 % bei erfahrenen Verbrennungschirurgen.
- Eine Studie an 40 Verbrennungen mittlerer Tiefe fand an Tag 3 eine klinische Genauigkeit von 53 % gegenüber 95 % mit Laser-Doppler-Bildgebung. An Tag 0, 1 und 8 war der Unterschied nicht signifikant. Das ist eine einzelne kleine Studie.
- Eine Studie (Burns 2018) fand 24 Stunden nach der Verbrennung mit Histologie als Referenz eine klinische Genauigkeit von 83 %.
- Die Fehler gehen in den Quellen in beide Richtungen. Eine Übersicht nennt die Überschätzung der Tiefe als häufigste Fehlerursache. Ein Fachartikel zur AWMF-Leitlinie (Pharmazeutische Zeitung) berichtet, dass die Tiefe bei Erwachsenen häufig unterschätzt wird.

**Folgerung für die App:** Die Genauigkeit eines Fotos kann nicht höher sein als die der klinischen Beurteilung, an der es sich orientiert. Deshalb zeigt die App ein Wahrscheinlichkeitsprofil mit Unsicherheiten und keine feste Aussage.

## 3. Dynamik
- Nach dem Modell von Jackson (1953) hat eine Verbrennung drei Zonen: Koagulation (nicht rettbar), Stase (potenziell rettbar) und Hyperämie (erholt sich). In der Stasezone kann es zur Nachtiefung („burn wound conversion“) kommen.
- Quellen nennen dafür die ersten 24–48 Stunden. Die Vorgabe der App (24–72 Stunden) steht in `spec.md` Abschnitt 3b. Eine Quelle, die genau 48–72 Stunden als Fenster der Nachtiefung nennt, wurde nicht gefunden. Das Medizin-Team entscheidet über die Formulierung.

## 4. KI-Auswertung von Fotos (Stand der Literatur)
- Ein systematischer Review (medRxiv 2025, Preprint, nicht peer-reviewed) berichtet für die Tiefenklassifikation Genauigkeiten von 68,9 % bis 95,4 % (gepoolt: Sensitivität 90,8 %, Spezifität 84,4 %) und für die Segmentierung 76,0 % bis 99,4 %.
- Die Arbeiten haben ein hohes Verzerrungsrisiko. Viele Studien nutzen Bilder aus dem Internet ohne gesicherte Diagnose. Die Referenz („Expertenurteil“) ist selbst nur zu etwa 70–80 % richtig. Die oberen Werte sind daher wahrscheinlich zu optimistisch.
- Eine Studie in Scientific Reports (2023) nennt Genauigkeiten von 81–95 % bei der Tiefenklassifikation einschließlich gesunder Haut und weist auf dieselben Datenprobleme hin.

**Folgerung für die App:** Ein Sprachmodell wie Claude ist für diese Aufgabe nicht validiert. Die App zeigt deshalb nur Testdaten, keine Zahlen zur Genauigkeit und immer den Hinweis „Prototyp – nur Testdaten. Kein Ersatz für ärztliche Beurteilung.“

## 5. Offene Punkte für das Medizin-Team
1. Zeichen in `spec.md` Abschnitt 2 gegen die Originalquellen und AWMF-Leitlinie Kapitel 7.3 prüfen.
2. Übertriage oder Untertriage (`spec.md` Abschnitt 5): Die Quellen widersprechen sich. Entscheidung nötig.
3. Schwellenwerte (Satz zu Grad 2b, Tiefenkorridor): Aus der Literatur ergibt sich kein Wert. Platzhalter 10 % bleibt, bis das Team entscheidet.
4. Zeitfenster der Nachtiefung (24–48 oder 24–72 Stunden).
5. Weitere Literatur: AWMF-Leitlinie Kinder (006-128, 2024), ABA-Kriterien, Studien zu Hautfarben und Fotobeurteilung (nicht gesucht).

## Quellenverzeichnis
- NHS North Bristol, Burns Assessment: https://www.nbt.nhs.uk/sites/default/files/attachments/Burns%20Assessment.pdf
- ACI NSW, Recognising burn depths: https://aci.health.nsw.gov.au/__data/assets/pdf_file/0005/959027/ACI-CCBC-Recognising-burn-depths-poster.pdf
- LHSC, Burn classification: https://www.lhsc.on.ca/critical-care-trauma-centre/edubrief-burn-classification
- patient.info, Burns assessment and management: https://patient.info/doctor/burns-assessment-and-management
- Wounds UK: https://wounds-uk.com/wp-content/uploads/2023/02/content_9498.pdf
- AWMF 044-001 S2k Thermische Verletzungen des Erwachsenen: https://register.awmf.org/assets/guidelines/044-001l_S2k_Behandlung-thermische-Verletzungen-Erwachsenen_2025-11.pdf
- Assessment of burn depth and burn wound healing potential (2008): https://pubmed.ncbi.nlm.nih.gov/18511202/
- Laser Doppler Imaging als Prädiktor der Verbrennungstiefe (PubMed 22955162): https://pubmed.ncbi.nlm.nih.gov/22955162/
- CNN-Review RGB-Fotos (medRxiv 2025, Preprint): https://www.medrxiv.org/content/10.1101/2025.07.08.25331144.full.pdf
- Scientific Reports 2023, Tiefenklassifikation per Deep Learning: https://link.springer.com/article/10.1038/s41598-023-28164-4
- Burn wound progression (PMC10948199): https://pmc.ncbi.nlm.nih.gov/articles/PMC10948199/
