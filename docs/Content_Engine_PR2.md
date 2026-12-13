# Content Engine – PR 2: Creative Development

Stand: 12.12.2026, Branch `content-dev-pr2`, Basis `main` ff891ae (nach PR #47). Grundlage: konsolidiertes Implementierungsbriefing
und Implementierungsfreigabe Version 2.0 vom 12.12.2026. Nur Preview, keine Live-Daten, keine bezahlten KI-Läufe.

## Versionen

| | vorher | nachher |
|---|---|---|
| Movement Engine | P1-d+2a866393 | P1-d+2a866393 (unverändert, Prüfskript und Unit-Test) |
| Content Engine | CE1-a+c6aea804 | CE2-a+608c3024 (Zwischenabnahme) → CE2-a+5b46d55c (Korrekturen 1–6) → CE2-a+82538300 (Korrekturauftrag, Endabnahme) → CE2-a+484e3e82 (finale Korrekturrunde) |

- Content-Version: `src/content_engine.js`, **neu `src/content_dev.js`**, `netlify/lib/content-ai.mjs`. Reine Darstellung
  (`src/content_view.jsx`, **neu `src/content_dev_view.jsx`**) ist nicht im Hash.
- `brain.mjs`, `lab-ai.mjs` und alle Movement-Dateien unverändert. Prüfung: `node scripts/check_content_scope.js` (Basis jetzt `origin/main`).
- Gespeicherte Konzepte behalten ihre Version; Creative-Core-Läufe ab jetzt mit CE2-a (neues Profil, neue Zeitkorridore).

## Umfang

### Produktionsprofil (Abschnitte 9–13)
- Startwerte ersetzt: iPhone, Insta360 Luna Pro, Insta360 GO Ultra, DJI Neo 2 (Kameradrohne), iFootage Pico Pro (Slider),
  C-Rope CreatorPod, Pro-Mikrofon (Modell offen), ChillBeam, NEEWER 80 W COB, NEEWER Parabol-Softbox 90 cm, 72-Wh-Akku,
  100-W-PD-Adapter, Yogamatte, Yogablöcke (unbestätigt). **Entfernt** (nicht nur unbestätigt): DJI Pocket 3, iPhone Duo,
  DJI Mic 2 und die offenen Platzhalter. Ein früher bearbeitetes v1-Profil verliert beim Lesen nur diese Geräte.
- Status je Gerät: vorhanden, einsatzbereit, unbestätigt; **praktisch bestätigt** sind nur die genannten Anwendungen (`uses`).
  Angenommene Startbestätigungen: iPhone „statische Aufnahme auf Stativ (Setup A)“ und CreatorPod „statische Kamera“
  (Standardaufbau laut Briefing). Drohne und Slider: keine bestätigte Anwendung, offene Prüfungen hinterlegt.
- Räumliches Profil der Altbauwohnung, Setups A–E und die internen Kamerabewegungen (JOGA FLOW … PERSPECTIVE) als
  editierbare Texte, ohne eigene Verwaltung.
- Kompakter Editor im CONTENT-Reiter („Produktionsprofil“), getrennt vom Trainingsprofil; Startwerte wiederherstellbar.
- Geräteabgleich schreibweisen-tolerant (z. B. „NEEWER 80W“ = „NEEWER 80 W LED …“); Slider und Drohne im Profil werden im
  Creative Core nicht mehr als „nicht im Profil“ gemeldet.

### Produktionsstufen
QUICK 5–10, CREATIVE 10–25, SIGNATURE 25–60 Minuten Gesamtaufwand (vorläufige Korridore). QUICK ist Standard.

### Creative Development (`src/content_dev.js`)
- **Datenmodell im bestehenden Konzeptsatz** (`labConcepts[].devs[]`), kein neuer Speicherschlüssel. Je Ausarbeitung:
  Referenz auf Lauf, Idee (Kopie der Ideenfelder; die Idee selbst bleibt unverändert) und Bewegungsfassung (`moveRef.snap`),
  Art (Ausarbeitung, Alternative, Content-Familie), Einstellungen (Stufe, Automatik, Zusatzvorgabe), Versionen, gewählte
  Version, gewählte Produktionsvariante, Bestätigungen, Aufträge, redaktioneller Status mit Verlauf, ggf. Familienkennung.
- **Acht Bereiche als Speicher- und Bearbeitungseinheiten**: `concept`, `dramaturgy`, `visual`, `language`, `sound`,
  `caption` (gemeinsam, einmal gespeichert) und `minimal`, `enhanced` (produktionsabhängig: Inszenierung, Einstellungen,
  Kamera, Licht, Equipment, Drehort, Setup, Dreh- und Schnittreihenfolge, Anweisung, Aufwand, Voraussetzungen).
  Die fachlichen Bereiche „Regie und Kamera“ und „Produktionsplan“ werden aus der gewählten Variante angezeigt.
  *Abweichung vom Plan:* Die acht Speicherschlüssel entsprechen nicht 1:1 den acht fachlichen Bereichen, weil Regie und
  Produktionsplan je Variante gelten; so bleiben gemeinsame Daten einmalig und beide Varianten getrennt bearbeitbar.
- **ENHANCED** darf mit Begründung entfallen (`enhanced.skip`); ohne Begründung ungültig. ENHANCED ohne konkreten
  Mehrwert ist ungültig.
- **Versionen**: gespeichert werden nur geänderte Bereiche; jede Version trägt Prüfwerte aller acht Bereiche und wird bei
  jedem Zugriff gegen sie rekonstruiert (Manipulation oder fehlende Vorgänger werden erkannt). Geschützt: erste
  Ausarbeitung, gewählte, freigegebene (auch frühere Freigaben), geprüfte, manuell bearbeitete und neueste Version.
  Ab 12 Versionen werden nicht geschützte Zwischenstände verdichtet: alle geschützten Versionen werden zuerst vollständig
  rekonstruiert, neu verkettet und erneut geprüft; schlägt das fehl, bleibt alles unverändert. Eine Regenerierung ohne
  inhaltliche Änderung erzeugt keine Version.
- **Technische Prüfung** (deterministisch): Struktur, Bewegungsreferenz, Aussagen über die Sequenz und Trainingszeiten gegen
  den Snapshot, Zeiten von Texten, Dramaturgie und Einstellungen im Video, Textregeln (Wortlaut, Platzhalter, Emojis,
  höchstens fünf Hashtags), persönliche Aussagen, Messwerte und Gesundheitsversprechen als Bestätigungen, DO-Pflichten
  (gemeinsam und je Variante), Movement Requirements (übernommen, nie aufgewertet; zusätzliche Inszenierung, die einen
  Ausschluss berührt, nur fachlich bestätigbar), Stufen und Abweichung, Equipment gegen das Profil (fehlend, unbestätigt,
  Anwendung nicht bestätigt, Slider-Aufbau, Drohnen-Sicherheit, zweite Person, Drehort, Requisite).
  Status gemeinsam: technisch gültig / Bestätigung erforderlich / ungültig; je Variante: technisch bereit /
  Voraussetzungen offen / blockiert / ungültig / entfällt. Variantenprobleme blockieren nur ihre Variante.
- **Status getrennt**: technisch (oben), kreativ (nicht geprüft, überzeugend, Verbesserungsbedarf, nicht überzeugend,
  veraltet nach relevanter Änderung; immer an eine Version gebunden), redaktionell (Entwurf, ausgewählt, zurückgestellt,
  redaktionell freigegeben, verworfen; nur durch Oliver). „Produktionsbereit“ nur, wenn die Variante technisch bereit ist
  **und** genau diese Version und Variante freigegeben sind. Eine neue Version hebt eine Freigabe auf (Verlauf vermerkt).
- **Abhängigkeiten**: Kreativkonzept → alle; Dramaturgie → Sprache, Ton, Varianten; Sprache → Ton, Varianten; Ton → Sprache;
  visuelle Gestaltung → Varianten; Caption, MINIMAL, ENHANCED → nur sich selbst. Vor einer Regenerierung angezeigt und
  einzeln freigebbar; die KI meldet weitere Folgeänderungen (`followUps`), statt geschützte Bereiche zu ändern.
- **Selektive Änderungen sind durch Konstruktion geschützt**: übernommen werden nur die Zielbereiche; andere Bereiche aus der
  Antwort werden ignoriert und protokolliert (`meta.ignored`).
- **Ablauf**: Standard = `ceDevelop` → technische Prüfung → `ceReview` (zwei KI-Aufrufe). Mit Automatik höchstens eine
  Revision (nur bei schwerem, behebbarem Mangel außerhalb des Kreativkonzepts), dann technische Prüfung und nur bei gültiger
  Revision ein zweites Review; die Revision wird nur gewählt, wenn sie im erneuten Review nicht schwächer ist.
  Schrittweise: manuelle Bearbeitung (ohne KI), gezielte Regenerierung, Empfehlungen umsetzen, erneut prüfen, Alternative,
  Content-Familie – je ein bzw. zwei Aufrufe.

### KI-Aufrufe (`netlify/lib/content-ai.mjs`)
- `ceDevelop` (Ausarbeitung, Regenerierung, Review-Umsetzung, Revision, Alternative, Familienmitglied; MINIMAL und ENHANCED im
  selben Aufruf) und `ceReview` (beide Varianten im selben Aufruf). Modell unverändert `claude-sonnet-4-6`.
- Tokenbudget: Ausarbeitung 16.000 (Wiederholung nach Abschneiden 24.000), Review 6.000 (10.000).
- Eigene Arbeitsregeln ohne Referenzbeispiele (Test: keine Klappstuhl-, Kühlschrank- oder ACHSE-Vorlagen). Das Review erhält
  Markenwissen ohne die Rolle der entwickelnden Instanz und nie deren Selbsteinschätzung.

### Aufträge, Serverbestätigung, Doppelstart
- Jede Stufe hat eine eigene Auftrags-ID (`cd-…`) und Auftragsart (Ausarbeitung, Review, Revision, erneutes Review,
  Regenerierung, Empfehlung, Alternative, Familie).
- **Vor jedem Start** wartet die App, bis der Server genau den Stand mit der Auftrags-ID bestätigt hat
  (`ensureSaved` in `app.jsx`); sonst startet nichts („nicht gestartet“, keine Kosten). Damit ist die Wiederaufnahme auch
  auf einem anderen Gerät möglich.
- **Serverseitig** (`netlify/lib/jobs.mjs`, `lab-background`): Content-Aufträge werden vor dem KI-Aufruf atomar mit
  `onlyIfNew` angelegt; dieselbe Auftrags-ID läuft nie zweimal, auch bei gleichzeitigen Starts. Movement-Aufträge unverändert.
- Unterbrochene Aufträge werden nur abgefragt („Fortsetzen“). Unklarer Status (Zeitüberschreitung, Netz, Start, Server kennt
  den Auftrag nicht) bleibt sichtbar; ein neuer Auftrag entsteht nur über „Erneut versuchen“ mit Kostenhinweis, der alte
  wird als aufgegeben protokolliert. Fehlgeschlagenes Review: Ausarbeitung bleibt, keine Neugenerierung.
- Kosten je Auftrag zugewiesen (keine Doppelbuchung), mit Token, Laufzeit, Wiederholungen und Fehlern; KOSTEN-Reiter zeigt
  zusätzlich die Content Engine (aus den Konzeptprotokollen).

### Oberfläche
- Im bestehenden CONTENT-Bereich an der gewählten Idee: „Kreativ ausarbeiten“ (Stufe QUICK vorgewählt, Automatik aus,
  optionale Zusatzvorgabe). Kopf mit Titel, Leitidee, Format, Ziel, Videodauer, Routinedauer, Stufe, Aufwand, Version,
  Prüfstatus, offenen Voraussetzungen und nächster sinnvoller Aktion; MINIMAL/ENHANCED mit kompakter Gegenüberstellung;
  acht Bereiche aufklappbar mit „Bearbeiten“; technische Prüfung mit Bestätigen; Review mit Empfehlungen zum Umsetzen;
  gezielte Regenerierung mit Abhängigkeiten; Versionen mit Wählen und Vergleich; redaktionelle Aktionen; Alternative und
  Content-Familie; Aufträge mit Kosten und Größe. Keine neue Navigation, nur bestehende Bausteine und Theme-Variablen.
- Ausarbeitungen sind in PR 2 nur für Konzepte mit Bewegungssequenz möglich; Ideen ohne Sequenz folgen mit PR 3 (Hinweis).

### Snapshot
Erweitert um Pausen, Runden und Movement Requirements (Quelle, Ausschlüsse, Geräte, Platz, Status). Läufe vor PR 1b:
„nicht erfasst“ (nicht „keine“). Erkannt über die Movement-Version (e20ae801, 2a866393) bzw. Läufe ab 11.12.2026.

## Kreative Zwischenabnahme (12.12.2026)
17 bezahlte Aufrufe (freigegeben: 14, erhöht auf 16 und 17), 1,996 $, nur Preview #48 / TEST-Speicher. Bericht als Claude Doc
„PR #48 – Kreative Zwischenabnahme“. Ergebnis: alle sechs Testfälle mit Ergebnis; drei Aufrufe ohne Ergebnis (Schemafehler, 38,0 Ct.).
Gemessen: Ausarbeitung 111–168 s, 11.300–12.100 Token rein, 5.200–9.000 raus, 11,9–17,6 Ct.; Review 76–97 s, 12.800–15.300 rein,
3.300–4.400 raus, 9,0–11,2 Ct.; Review-Umsetzung 56 s, 8,8 Ct. Kein Aufruf am Tokenlimit.

| Fall | Befund | Folge |
|---|---|---|
| T1 Schattendreher | Bewegungsname-Prüfer las Dosierung („8 Sek.“) als Namen; Regie/Produktionsplan als „–“; Solo-Widerspruch (Oliver schwenkt die Kamera auf sich selbst) unerkannt | Korrektur 1; Solo-Prüfung im Korrekturauftrag |
| T2 Die Anleitung, die keiner braucht | Haltezeit „Unterarmstütz 1 Min.“ als Gesamtdauer gewertet; DO ohne sichtbare Dosierung | Korrektur 2; DO-Regeln im Korrekturauftrag |
| T2b Familie | Schema verwarf begründet entfallenes ENHANCED | Korrektur 3 |
| T3 Schlechter Moment | Schema verwarf ENHANCED mit leeren Feldern; DO als Nebenziel ohne Anleitung; erfundener Link („Full Routine in der Bio“); Aufwand unterschätzt | Korrektur 4; Korrekturauftrag |
| T4 SIGNATURE | KI ließ den Aufwand in Minuten weg, Ergebnis verworfen | Korrektur 5 |
| T5 Alternative | dieselbe Idee minus ein Element | Alternative-Regeln und Review-Abgrenzung |
| T6 Selektive Revision | Empfehlungen ohne Varianten → DO-Mangel strukturell nicht behebbar; volle Länge als Trainingsdauer etikettiert; Änderungsnotiz widersprach dem Ergebnis | Revisionsplan, Nachprüfung, Zeitklassen, Änderungsprotokoll |

### Korrekturen während der Abnahme
1. Bewegungsname: Name in `move` oder `value`, Dosierungsangaben sind kein Name; Anzeige der Variantenbereiche; doppelte Bezeichnung.
2. Zeitangabe, die genau der Dosierung eines Schritts entspricht, ist Haltezeit (Hinweis statt Fehler).
3. Schema: ENHANCED darf ohne Einstellungen entfallen; optionale Gestaltungsfelder null.
4. Begründet entfallenes ENHANCED wird auf die Begründung reduziert; null bei optionalen Feldern erlaubt.
5. Fehlende Aufwandsschätzung verwirft das Ergebnis nicht.
6. Schema-Validierung trennt tragende Abweichungen (Typfehler, Kernfelder → verwerfen) von Nebenabweichungen (übernommen, als
   Hinweis sichtbar); vollständige Rohantwort im Auftragsdatensatz; Exploration (PR 1) unverändert streng.

## Korrekturauftrag nach der Zwischenabnahme
Leitsatz „Think like a Creative Director. Produce like a Creator.“ Alle zwölf Vorschläge umgesetzt, ohne bezahlte Aufrufe.

- **Arbeitsregeln (`content-ai.mjs`)**: Bandbreite statt Schablone (ein Satz + Bewegung + One Take zulässig, nicht Standard); QUICK =
  Aufwand, nicht Ambition; MINIMAL = einfachste vollwertige Umsetzung (Tageslicht, iPhone, Stativ können genügen); ENHANCED nur mit
  nachvollziehbarer Funktion, eine Zusatzkamera allein ist kein Mehrwert, begründetes Entfallen erwünscht; MINIMAL/ENHANCED keine
  Synonyme für QUICK/SIGNATURE; Aufwand inkl. tatsächlicher Aufnahmedauer (`recording`); persönliche Markierung nur für reale
  Erfahrungen; Alternative ≠ Inszenierungs-/Produktionsvariante ≠ Revision ≠ Familie; Familie ohne Vorwissen verständlich, Zusatz- vs.
  Gesamtaufwand; Zeitklassen; Solo-Ablauf mit `operator` je Einstellung; Profil maßgeblich, veraltetes Equipment nie vorhanden;
  keine erfundenen Links; Änderungsnotiz = tatsächliche Änderungen.
- **DO (primär oder Nebenziel)**: `language.doseItems` je Übung (Schritt, Dosierung, Kanal, Zeitpunkt), `doseInfo.trainingSec`,
  `doseInfo.videoVsTraining`, je Variante `doseVisible` + `doseHow`. Deterministisch: jede Übung abgedeckt (Caption zählt nicht),
  Dosierung = Sequenz, Seitenwechsel vermittelt, Trainingsdauer passend (Rundung zulässig), Video-/Trainingsdauer unterschieden.
  Ziel nie eigenständig ändern (Fehler bei Abweichung von der Idee); Konflikt in `goalConflict` als Hinweis.
- **Prüfung (`content_dev.js`)**: Korridor-Überschreitung als Hinweis; Schätzung unter der Aufnahmedauer als Hinweis; fehlende Schätzung
  = offener Punkt (blockiert Produktionsbereitschaft, nicht das Konzept); Solo-Konflikt (Kamera von Hand während der eigenen Übung im
  Bild) = Sperre; veraltetes Equipment = Fehler; Verweise auf Links/Angebote = Bestätigung; Sequenzaussagen „falsch klassifiziert“
  (Wert gegen die richtige Größe geprüft); KI-Markierung „persönlich“ ohne Ich-Bezug wird nicht als biografische Aussage gezählt.
- **Creative Quality Gate (Review)**: eigenständige Bewertung der Prüfbefunde (`techFindings`), Einordnung `level` (schwach … außergewöhnlich),
  zehn Dimensionen, `solo`, `doCheck`, `alternativeCheck`; bei Alternative/Familie erhält das Review die Vorlage.
- **Selektive Revision**: `applyPlan` zeigt vor dem Aufruf Umfang aus den Empfehlungen, notwendige Zusatzbereiche mit Grund (DO →
  Dramaturgie, Sprache, beide Varianten), mögliche Folgeänderungen; Ausschlüsse bleiben unverändert, nicht vollständig umsetzbare
  Empfehlungen werden vorab genannt und an die KI gegeben. Danach: Nachprüfung (behoben / weiterhin offen / neu), automatisches
  Änderungsprotokoll (`diff`), Abgleich der Änderungsnotiz (`noteMismatch`). Vorversion bleibt vollständig.
- **Kostenfreie erneute Prüfung**: „Ohne KI erneut prüfen“ (`recheckAll`). Befund trägt Prüferstand und Datum; frühere Befunde bleiben
  in `techHistory`; Bereiche, Prüfwerte und Reviews unverändert. Reviews merken sich den gesehenen Befund (`techSeen`); beruht ein Review
  auf einem inzwischen korrigierten Befund, wird das gekennzeichnet (`reviewBasis`). Ersetzt kein neues Review.
- **Anzeige**: fehlende Minuten verständlich, doppelte Bezeichnungen entfernt, fehlgeschlagene leere Ausarbeitungen ausblendbar
  (Daten, Kosten, Diagnose bleiben), Abbruchgrund sichtbar.
- **Wiederholungen**: Ausarbeitung und Review lösen bei Abschneiden keine automatische zweite Anfrage mehr aus (`CE_NO_AUTO_RETRY`; Tokenlimit dafür 20.000 bzw. 10.000, abgerechnet wird nur die tatsächliche Ausgabe);
  Exploration unverändert. Fehlgeschlagene Aufträge mit vollständiger Rohantwort lassen sich ohne KI erneut verarbeiten
  (`POST /api/lab-job?reprocess=1`, `jobs.mjs/reprocessJob`, `CD.reprocessOp`): Kosten bleiben einmal gebucht, ursprünglicher
  Befund bleibt (`reprocessed.previous`), ein Review startet nicht automatisch. Neuer Versuch nur ausdrücklich.

## Kreative Endabnahme (12./13.12.2026)
10 bezahlte Aufrufe, 1,36 $, keine Fehlschläge (Bericht als Doc). Ergebnis: bedingte Abnahme; finale Korrekturrunde ohne KI-Aufrufe.

## Finale Korrekturrunde (13.12.2026, ohne KI-Aufrufe)
- **DO-Trainingsdauer im Video** (`check`): Bei DO als Haupt- oder Nebenziel muss die tatsächliche Trainingsdauer in einem Videoelement
  stehen (Sprache, Voiceover, Overlay, Endcard) – mit Zeitfenster und Dauer innerhalb des Videos. Geprüft wird der Wortlaut der Elemente
  (Zahlwörter und Rundungen wie „Fünf Minuten“ für 5,3 Min. zulässig, eine einzelne Haltezeit zählt nicht als Gesamtdauer). Caption,
  `doseInfo.trainingSec` und rechnerisch ableitbare Haltezeiten genügen nicht. Dosierungsnachweise ohne wahrnehmbares Zeitfenster
  zählen nicht. „45 Sek. je Seite“ deckt die Gegenseite derselben Übung ab (gleiche Übung, andere Seite, gleiche Dosierung, eindeutige
  „je Seite“-Angabe); keine doppelten Overlays nötig.
- **Review und DO** (`reviewConflicts`, Anzeige): Bewertet ein Review DO als „erfüllt“, während die Prüfung DO-Befunde meldet, wird
  das sichtbar; DO gilt dann nicht als vollständig erfüllt. Das Review bleibt unverändert. Arbeitsregel des Reviews um einen Satz ergänzt.
- **Befunde mit stabiler Art** (`findingsOf`, `compareFindings`, `reviewBasis`): Vergleich über Befundart, Bereich/Variante und
  Schritt/Text/Einstellung statt Meldungstext. Unterschieden: unverändert, umformuliert, entfallen, neu, geänderte Bewertung.
  Ein umformulierter, weiter bestehender Mangel erscheint nie als korrigiert. Historische Reviews und Befunde bleiben unverändert.
- **Revision** (`revisionStatus`, Anzeige `data-cd-revstatus`): neue Version vorhanden, technische Nachprüfung (Basis mit demselben
  Prüfer), behoben / weiterhin offen / neu (live, über stabile Befundarten), Stand zum Zeitpunkt der Revision, Review der neuen Version
  ausstehend. Meldet der aktuelle Prüfer einen damals behobenen Befund auch in der Basis nicht mehr (geänderte Regel, z. B. „je Seite“
  in E2 V1), wird das als Regeländerung gekennzeichnet, nicht als Behebung. Kein automatisches kostenpflichtiges Review. Ein Review der Vorgängerversion erscheint nur zugeklappt als solches.
- **Versionsnotiz** (`noteCheck`): verbindlich ist das automatische Änderungsprotokoll. Deterministisch geprüft: genannte Bereiche gegen
  den Feldvergleich, „unverändert/bleibt“-Aussagen, Zeitangaben gegen tatsächlich vorkommende Zeiten, genannte Geräte gegen das
  Equipment. Inhaltliche Freitext-Aussagen werden ausdrücklich als ohne KI nicht zuverlässig prüfbar gekennzeichnet (Abnahme E3).
- **Aufwand** (`effortFloor`): Richtwert für die gesamte Solo-Produktion aus Bausteinen (Vorbereitung, je Kameraposition, je Licht, Ton,
  Testaufnahme, Aufnahme vollständig oder je Clip, Schnitt je Clip, Overlays, Export), bewusst grob und niedrig. Liegt die Schätzung
  deutlich darunter: Hinweis mit den Bausteinen, keine Sperre. Fehlende Schätzung bleibt offene Voraussetzung. Doppelte
  Korridor-Meldung entfernt (gewählte Stufe nur, wenn sie von der Variantenstufe abweicht).
- **Zeitliche Konsistenz**: Text ohne sichtbare Dauer oder erst am Videoende (z. B. Endcard 55–55 Sek.) ist Fehler (gesprochen: Hinweis)
  und kein DO-Nachweis; Dramaturgie-Ende gegen Videodauer, Lücken/Überschneidungen, in einem Abschnitt genannte Sekunden außerhalb
  des Abschnitts, Einstellungen, die das Video nicht abdecken (Hinweise). Keine pauschalen Mindestzeiten für Overlays.
- **Hashtags**: eigenständiger Hashtag `#yoga` (jede Schreibweise) ist Fehler; Yoga-Begriffe im Text bleiben erlaubt; höchstens fünf,
  doppelte zählen einmal; keine Emojis. Historische Captions werden nicht überschrieben, Verstöße bei der Neuprüfung gekennzeichnet.
  Arbeitsregel ergänzt.

## Speicher
Ausarbeitungen liegen im Konzeptsatz (Datenbestand `state.json`, 6-MB-Grenze); Backup, Restore und TEST-Neubefüllung erfassen sie.
Gemessen in der Zwischenabnahme (reale Inhalte): vollständige Ausarbeitung mit Review 32,6–43,3 KB, jede selektive Version etwa 13 KB
(T2: 35,3 → 61,2 KB mit V2 und zweitem Review), leere fehlgeschlagene Ausarbeitung 4,7–5,3 KB. 15 Konzeptläufe mit 9 Ausarbeitungen
und 7 Versionen: 687,7 KB (Ausarbeitungen 264,9 KB).

**Auftragsdatensätze** (Store `joga-lab[-test]`, Schlüssel `job/<id>`): je Auftrag das vollständige Ergebnis bzw. bei Fehlern die
vollständige Rohantwort. Schätzung aus den gemessenen Ausgaben (5.200–9.000 Token Ausarbeitung, 3.300–4.400 Review): etwa 20–35 KB
je Ausarbeitung, 10–15 KB je Review, also rund 40–50 KB je Konzept mit Review. Nicht im 6-MB-Datenbestand, nicht im Backup,
keine Aufbewahrungsregel (werden nie gelöscht). Für Wiederherstellung nicht nötig (der Datenbestand enthält alle übernommenen
Ergebnisse); für Diagnose und kostenfreie Neuverarbeitung nützlich, solange sie existieren.

Gemessen in der Endabnahme: 15 Konzeptläufe 886,9 KB, davon 13 Ausarbeitungen mit 12 Versionen 464,1 KB; neue Ausarbeitung mit Review
33,6–45,4 KB, mit selektiver Version und zweitem Review 76,6 KB. Die eigenständige Speicher-Architekturentscheidung wird nach
Abschluss von PR #48 vorbereitet (siehe `LAB_Backlog.md`), nicht in PR #48 umgesetzt.

**Architekturvorschlag (nicht umgesetzt):** vollständige Ausarbeitungen (Versionen, Reviews) je Ausarbeitung in eigene Blobs
(`dev/<conceptId>/<devId>`) auslagern; im Datenbestand bleiben Zusammenfassung, gewählte Version, Status und Prüfwerte. Bedingungen:
Backup und Restore erfassen die Ausarbeitungs-Blobs (Manifest mit Prüfwerten), Wiederherstellung prüft jede geschützte Version
exakt; Laden bei Bedarf; Auftragsdatensätze mit Aufbewahrung (z. B. 90 Tage für erfolgreiche, unbefristet für fehlgeschlagene mit
Rohantwort bis zur Klärung). Keine Löschung geschützter Versionen, keine Produktionsmigration in PR 2.

## Tests
- Unit: `tests/content_dev.test.js` (48, davon 12 aus den realen Fällen T1–T6 des Korrekturauftrags und 8 aus E1–E5 und der Content-Familie der Endabnahme), `tests/content_ai.test.mjs` (14,
  u. a. Schema-Regressionsmatrix, keine automatische Wiederholung, Annahme ohne KI, Arbeitsregeln), `tests/content_engine.test.js` (18),
  `tests/lab_requirements.test.js`.
- Browser: `tests/browser/content_dev.py` (51) mit lokalem KI-Ersatz in `syncserver.mjs` (inkl. Schemafehler-Modus und echter
  Neuverarbeitung aus `jobs.mjs`); `content_engine.py` (38) und alle bestehenden Regressionen grün.
- Technische Tests weisen keine kreative Qualität nach; diese prüft die kreative Endabnahme.

## Abschluss PR 2 (13.12.2026)
- **Abgenommen und gemergt:** PR #48 nach ausdrücklicher Freigabe als Merge-Commit `e77600f` (Basis `5d917b9` / `e9a6c1c`).
  Content Engine `CE2-a+484e3e82`, Movement Engine `P1-d+2a866393`, `brain.mjs` unverändert.
- **Live geprüft (nur lesend, keine Datenänderung):** Produktions-Build `e77600f` mit beiden Versionen, Navigation in Ordnung,
  LIVE ohne Konzeptläufe (TEST: 15), Speicherstatus „gespeichert“.
- **KI-Kosten der kreativen Abnahmen insgesamt:** 3,36 $ (ausschließlich TEST). Die finale Korrekturrunde lief ohne KI-Aufrufe.
- **Nachfolger:** Speicherarchitektur als eigenständiger Schritt (S1: Konzept-Objekte, Index, Zwischenablage, Backup v2, gestufte
  Wiederherstellung; S2: Aufbewahrung der KI-Aufträge). Siehe `docs/Speicher_S1.md`. Die 100er-Regel aus S1 ersetzt die 30er-Regel
  dieses PRs (dadurch neue Content-Engine-Version, kreative Logik unverändert).
