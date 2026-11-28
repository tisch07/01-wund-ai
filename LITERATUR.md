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

## 5. Verbrannte Körperoberfläche (VKOF) berechnen
> Recherche vom 27.11.2026, Quellen über Websuche gefunden und in Zusammenfassungen gelesen, nicht im Volltext geprüft.

**Was zählt:** Nur zweit- und drittgradige Flächen gehen in die VKOF ein. Grad 1 (Rötung ohne Blasen) zählt nicht (StatPearls/NCBI „Burn Evaluation and Management“, Merck Manual).

**Methoden**
- **Neunerregel nach Wallace (Erwachsene):** Kopf/Hals 9 %, je Arm 9 %, Rumpf vorne 18 %, Rumpf hinten 18 %, je Bein 18 %, Genitalbereich 1 %. Schnell, aber ungenau, besonders bei Kindern und mit zunehmendem Übergewicht (Unterschätzung von Rumpf und Beinen).
- **Tabelle nach Lund und Browder (Kinder und Erwachsene):** berücksichtigt das Alter. Der Kopf wird mit dem Alter kleiner, die Beine größer. Für Kinder empfohlen (AWMF 006-128, Kapitel zur Verbrennungsausdehnung).

  | % der Körperoberfläche | < 1 J. | 1–4 J. | 5–9 J. | 10–14 J. | 15 J. | Erwachsene |
  |---|---|---|---|---|---|---|
  | Kopf (ohne Hals) | 19 | 17 | 13 | 11 | 9 | 7 |
  | Oberschenkel, je Seite | 5,5 | 6,5 | 8 | 8,5 | 9 | 9,5 |
  | Unterschenkel, je Seite | 5 | 5 | 5,5 | 6 | 6,5 | 7 |

  Altersunabhängig: Hals 2, Rumpf vorne 13, Rumpf hinten 13, Gesäß 5 (2 × 2,5), Genitalbereich 1, Oberarm je 4, Unterarm je 3, Hand je 2,5, Fuß je 3,5. Die Quellen weichen im Detail voneinander ab. Vor dem klinischen Einsatz gegen die Originaltabelle oder die AWMF-Leitlinie prüfen.
- **Handflächenregel:** Handfläche des Patienten einschließlich Finger ≈ 1 % der Körperoberfläche, für kleine oder verstreute Flächen. Studien finden eher 0,8–0,9 % (Erwachsene, bei hohem BMI bis etwa 0,64 %), die Handfläche ohne Finger nur etwa 0,5 %. Die Regel überschätzt daher eher.

**Genauigkeit:** Die Ausdehnung wird in den ersten Tagen häufig überschätzt (Fachartikel zur AWMF-Leitlinie). In einer Studie mit simulierten Verbrennungen von 25–35 % überschätzten Handflächenregel, Neunerregel und Lund-Browder-Tabelle im Mittel um 10,6, 19,7 und 8,3 %. Eine Smartphone-App mit 3D-Modell lag im Mittel 1,9 % darunter (Burns & Trauma 2018, kleine Studie). Eine Studie an Puppen (2023) fand für eine App die geringste Abweichung.

**Fläche aus Fotos:** Eine Hochrechnung aus einem einzelnen 2D-Foto ist grundsätzlich ungenau: Gewölbte Körperteile erscheinen verkürzt, die abgewandte Seite fehlt. Die oben genannten Studien zeigen, dass Verfahren mit 3D-Körpermodell (Smartphone-Apps) genauer sind als die klassischen Faustregeln, allerdings nur an simulierten Verbrennungen getestet. Die App nutzt deshalb die Lund-Browder-Anteile als Bezug und zeigt die Annahmen offen an (`spec.md` Abschnitt 3g).

**Abbildungen aus der Literatur:** Fotos aus Fachartikeln und Leitlinien sind urheberrechtlich geschützt und wurden nicht verwendet. Grundlage für die Bildauswertung sind die frei lizenzierten Testbilder (`daten/testbilder/referenz.csv`) und die Markierungen des Teams.

**Inzwischen in der App:** Verlegungskriterien und Volumentherapie sind seit 27.11.2026 auf Anweisung der Teamleitung als Entscheidungsunterstützung im Bericht enthalten (Abschnitt 7, `spec.md` Abschnitt 3i).

## 7. Entscheidungsunterstützung (Zentrum, Intensivstation, Volumen, Präklinik, ABSI)
Recherche vom 27.11.2026. Die Leitlinien-PDFs konnten nicht im Volltext gelesen werden; die Werte stammen aus Inhaltsverzeichnissen, Zusammenfassungen und Sekundärquellen. **Vor dem Einsatz gegen den Originaltext prüfen.**
- **Verlegung ins Zentrum** (AWMF 044-001, Update 2025, Zusammenfassung foamio; Sekundärquellen DocCheck, Thieme): Grad 2 ≥ 15 % VKOF, Grad 3 ≥ 10 %; Kinder Grad 2 ≥ 10 %, Grad 3 ≥ 5 %; Gesicht/Hals, Hände, Füße, Anogenitalregion, Achsel, große Gelenke; zirkuläre Verbrennungen; Strom einschließlich Blitz; Verätzungen; Inhalationstrauma; relevante Begleitverletzungen/-erkrankungen. Verlegung abhängig von Zustand, Strecke und Transportrisiko; Erstversorgung im regionalen Traumazentrum mit Sekundärverlegung möglich. Einzelne Quellen schreiben „>“ statt „≥“.
- **Volumen präklinisch, Erwachsene** (AWMF 044-001, 2021 und Update 2025): 1000 ml in den ersten 2 h, balancierte kristalloide Vollelektrolytlösung, vorgewärmt; präklinisch keine Formeln (Parkland/Baxter); Formeln nur bei Verzögerung oder Erstversorgung außerhalb eines Zentrums; Noradrenalin bei anhaltender Hypotonie trotz Volumen.
- **Volumen Kinder:** etwa 10 ml/kg KG (rd-factsheets, Sekundärquelle). Schweizer Übersicht: unter 10 % VKOF und kurzem Transport kann auf den Zugang verzichtet werden. Wert in AWMF 006-128 prüfen.
- **Ab welcher VKOF Volumen:** keine Leitlinienzahl gefunden; Sekundärquelle: Volumenmangelschock ab etwa 10 % möglich → PLATZHALTER 10 %.
- **Präklinik** (AWMF 044-001 Kapitel 8 ABCDE, Kapitel 11.5 Analgesie; ältere S1-Leitlinie; Pharmazeutische Zeitung): kleine Flächen mit (lauwarmem) Wasser kühlen bis zur Schmerzlinderung, bei größeren Flächen Unterkühlung vermeiden; sterile Abdeckung.
- **Intensivstation:** keine Kriterien mit Zahlen gefunden → alle Schwellen PLATZHALTER.
- **Kinder, Flüssigkeit** (Recherche 28.11.2026): Inselspital Bern (Richtlinie Verbrennung/Verbrühung): präklinisch 10 ml/kg/h Ringerlösung bis zur Klinikaufnahme; ab 10 % (bzw. 15 %) VKOF Erhaltungsbedarf nach Holliday-Segar plus am ersten Tag 2–4 ml/kg/% VKOF (modifizierte Parkland-Formel), Lösung mit 1 % Glukose. AWMF 040-016 (Infusionstherapie bei Kindern): 4-2-1-Regel, bei kleinen Säuglingen 4–6 ml/kg/h. Hamburger Dissertation: Parkland plus modifizierte Holliday-Segar-Regel.
- **VKOF bei Kindern** (Recherche 28.11.2026): AWMF 006-128 (Version 3.0, 2024) nennt Handflächenregel (Handfläche mit Fingern ≈ 1 %) oder Lund und Browder (altersabhängig, Tabelle im Anhang). Lund und Browder gilt als genaueste Methode bei Kindern (UpToDate); die Neunerregel bildet kindliche Proportionen nicht ab. Handfläche mit Fingern bei 91 Kindern (1–13 Jahre) im Mittel 0,94 %, ohne Finger 0,52 % (Nagel & Schunk 1997). Die Ausdehnung wird in der Erstversorgung oft überschätzt (Kinder-Kurzfassung der Leitlinie, Monatsschrift Kinderheilkunde 2025; „Burn size estimation in children: still a problem“), v. a. kleine, verstreute Flächen. Validierungsstudie aller Altersgruppen: mittlerer Fehler Lund und Browder 4,4 %, Neunerregel 5,1 %, Handflächenregel 3,9 % (größte Streuung). Lineare Mittelung zwischen den Altersspalten ist eine Verfeinerung der App (Entwurf), keine Leitlinienvorgabe.
- **Schätzgewicht Kinder:** APLS (aktualisiert 2011): 0,5 × Monate + 4 (1–12 Monate), 2 × Alter + 8 (1–5 Jahre), 3 × Alter + 7 (6–12, laut Autoren bis 13 Jahre). Genauigkeit je nach Population unterschiedlich (Best-Guess-Formel teils besser, auf Intensivstation ungenau) → nur Orientierung.
- **ABSI** (Tobiasen 1982; Tabellen in PMC9302604 und Kaisheva et al.): Punkte für Geschlecht, Alter, Inhalationstrauma, vollschichtige Verbrennung, VKOF; Überlebensbänder 2–3 ≥ 99 %, 4–5 98 %, 6–7 80–90 %, 8–9 50–70 %, 10–11 20–40 %, ≥ 12 ≤ 10 %. Validierung: höchste AUC unter verglichenen Scores (PMC5446902).
- **Modifizierter ABSI:** Hamburger Dissertation zum modifizierten ABSI (Inhalt der Änderung nicht einsehbar); Heidelberger Studie: unter 20 % VKOF ändert der Vollschicht-Punkt die Prognose nicht. Die App nutzt diese Variante als ENTWURF – Team muss die gemeinte Definition festlegen.

## 6b. Offene Punkte zur Entscheidungsunterstützung
1. Alle Werte in `VORGABEN.cdss` gegen AWMF 044-001 (Version 8.0) und 006-128 (Version 3.0) im Volltext prüfen, insbesondere „≥“ oder „>“.
2. Intensivstation-Kriterien, Volumen-Startschwelle, Kühlgrenze und Grenzbereich (70 %) festlegen (derzeit PLATZHALTER).
3. Kinder-Volumen (10 ml/kg – pro Stunde oder gesamt?) aus 006-128 übernehmen.
4. Welche Variante ist mit „modifizierter ABSI“ gemeint?
5. „Depredemordusche“ = Dusch-Débridement? Bestätigen.

## 6. Offene Punkte für das Medizin-Team
1. Zeichen in `spec.md` Abschnitt 2 gegen die Originalquellen und AWMF-Leitlinie Kapitel 7.3 prüfen.
2. Übertriage oder Untertriage (`spec.md` Abschnitt 5): Die Quellen widersprechen sich. Entscheidung nötig.
3. Schwellenwerte (Satz zu Grad 2b, Tiefenkorridor): Aus der Literatur ergibt sich kein Wert. Platzhalter 10 % bleibt, bis das Team entscheidet.
4. Zeitfenster der Nachtiefung (24–48 oder 24–72 Stunden).
5. Weitere Literatur: AWMF-Leitlinie Kinder (006-128, 2024), ABA-Kriterien, Studien zu Hautfarben und Fotobeurteilung (nicht gesucht).

6. VKOF: Lund-Browder-Werte gegen AWMF-Leitlinien 044-001 und 006-128 prüfen; entscheiden, ob die Handflächenregel mit 1 % oder 0,8 % rechnen soll.

## Quellenverzeichnis

- Deutsche Gesellschaft für Verbrennungsmedizin (DGV): Brandverletztenzentren (Übersicht nach Stadt, mit Telefon und Bettenzahl). https://www.verbrennungsmedizin.de/brandverletztenzentren (abgerufen 28.11.2026). Grundlage für `public/zentren.js`, Telefon der Zentralen Anlaufstelle (Feuerwehr Hamburg) 040/42851-4950 laut https://www.verbrennungsmedizin.de.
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
- AWMF 006-128 S2k Thermische Verletzungen im Kindesalter (2024): https://register.awmf.org/assets/guidelines/006-128l_S2K_Behandlung-thermische-Verletzungen-Kinder-Verbrennung-Verbruehung_2024-08.pdf
- Thieme-Übersicht Verbrennungen (Neunerregel, Handflächenregel): https://www.thieme-connect.com/products/ejournals/pdf/10.1055/a-1957-4457.pdf
- Übersicht thermische Verletzungen bei Kindern (Springer, Monatsschrift Kinderheilkunde): https://link.springer.com/content/pdf/10.1007/s00112-016-0113-z.pdf
- StatPearls, Burn Evaluation and Management (NCBI): https://www.ncbi.nlm.nih.gov/books/NBK430741/
- Merck Manual, Burns: https://www.merckmanuals.com/professional/injuries-poisoning/burns/burns
- Wallace rule of nines (StatPearls): https://www.ncbi.nlm.nih.gov/books/NBK513287/
- Lund-Browder-Tabelle Kinder (Joint Trauma System): https://jts.health.mil/assets/docs/forms/PEDIATRIC_LUND_BROWDER_BURN_ESTIMATE_DIAGRAM.pdf
- Lund-Browder-Tabelle Kinder (University of South Alabama): https://www.southalabama.edu/colleges/com/departments/surgery/resources/burn-initial/lund-and-browder-pediatric.pdf
- Handflächenregel, Studienübersicht (BestBets): https://bestbets.org/bets/bet.php?id=01516
- Handflächenregel bei Kindern (Nagel & Schunk 1997, NEJM Journal Watch): https://clinician.nejm.org/EM199711010000015
- Handfläche als Anteil der Körperoberfläche (Indian J Plast Surg 2010): https://thieme-connect.de/products/ejournals/abstract/10.1055/s-0039-1699403?lang=en
- 3D-App zur VKOF (Burns & Trauma 2018): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5828346/
- App-Studie an Puppen (2023, PubMed 36639224): https://www.pubmed.gov/36639224/
- AWMF 044-001, Fassung 2021 (Volumen präklinisch): https://register.awmf.org/assets/guidelines/044-001l_S2k_Behandlung-thermischer-Verletzungen-des-Erwachsenen_2021-07.pdf
- foamio, Zusammenfassung Leitlinie Erwachsene Update 2025: https://foamio.org/leitlinie-behandlung-thermischer-verletzungen-des-erwachsenen-der-dgv-update-2025/
- DGV, Leitlinienübersicht: https://verbrennungsmedizin.de/leitlinien-verletzungen
- rd-factsheets, Verbrennungstrauma (Sekundärquelle): https://rd-factsheets.de/fs/thermischer-schaden-verbrennungstrauma/
- DocCheck Flexikon, Verbrennungszentrum (Sekundärquelle): https://flexikon.doccheck.com/de/Verbrennungszentrum
- Schweizer Übersicht Verbrennungen bei Kindern (rosenfluh): https://rosenfluh.ch/?p=51110
- S1-Leitlinie Verbrennung (2010, veraltet; Kühlung): https://www.dgpraec.de/wp-content/uploads/2018/03/S1_Leitlinie_Verbrennung.pdf
- ABSI-Tabelle und Mortalität (Cureus, PMC9302604): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9302604/
- ABSI-Überlebensbänder (Kaisheva et al.): https://core.ac.uk/download/389004088.pdf
- ABSI-Validierung (PMC5446902): https://pmc.ncbi.nlm.nih.gov/articles/PMC5446902
- Modifizierter ABSI, Dissertation Universität Hamburg: https://ediss.sub.uni-hamburg.de/bitstream/ediss/10791/1/dissertation.pdf
- Prognostische Relevanz vollschichtiger Verbrennungen im ABSI (Heidelberg): https://heibib.ub.uni-heidelberg.de/search/Record/1919808469
- Inselspital Bern, Richtlinie Verbrennung/Verbrühung (Kinder): https://kindernotfallzentrum.insel.ch/fileadmin/Kindernotfallzentrum/Dokumente/Richtlinien/Verbrennung_Verbruehung_NZKJ.pdf
- AWMF 040-016 Intravenöse Flüssigkeitstherapie bei Kindern (2022): https://register.awmf.org/assets/guidelines/040-016l_S2k_Intravenoese_Fluessigkeitstherapie-bei-Kindern-jenseits-der-Neugeborenenperiode_2022-11.pdf
- Dissertation Hamburg (Flüssigkeitsbedarf Kinder): https://ediss.sub.uni-hamburg.de/bitstream/ediss/12303/2/Dissertation.pdf
- APLS-Gewichtsschätzung, Vergleichsstudie (PubMed 20659877): https://pubmed.ncbi.nlm.nih.gov/20659877/
- Best-Guess-Methode (PubMed 18021105): https://pubmed.ncbi.nlm.nih.gov/18021105/
- Versorgung thermisch verletzter Kinder, Kurzfassung AWMF 006-128 (Monatsschrift Kinderheilkunde 2025): https://link.springer.com/article/10.1007/s00112-025-02177-x
- Aktualisierte Handlungsempfehlung thermisch verletzte Kinder (2025): https://link.springer.com/article/10.1007/s00112-025-02194-w
- foamio, Leitlinie Kinder Update 2024: https://foamio.org/leitlinie-behandlung-thermischer-verletzungen-im-kindesalter-verbrennung-verbruehung-der-dgkch-update-2024/
- UpToDate, Assessment and classification of burn injury: https://www.uptodate.com/contents/assessment-and-classification-of-burn-injury/print
- Burn size estimation in children: still a problem: https://www.researchgate.net/publication/223969290_Burn_size_estimation_in_children_Still_a_problem
- SlimSAM (Hugging Face, Apache-2.0): https://huggingface.co/Xenova/slimsam-77-uniform
- nnU-Net (Nature Methods 2021): https://www.nature.com/articles/s41592-020-01008-z
