# Content Engine – PR 2: Creative Development

Stand: 12.12.2026, Branch `content-dev-pr2`, Basis `main` ff891ae (nach PR #47). Grundlage: konsolidiertes Implementierungsbriefing
und Implementierungsfreigabe Version 2.0 vom 12.12.2026. Nur Preview, keine Live-Daten, keine bezahlten KI-Läufe.

## Versionen

| | vorher | nachher |
|---|---|---|
| Movement Engine | P1-d+2a866393 | P1-d+2a866393 (unverändert, Prüfskript und Unit-Test) |
| Content Engine | CE1-a+c6aea804 | CE2-a+<Hash im Build> (bewusst neu) |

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

## Speicher
Ausarbeitungen liegen im Konzeptsatz; Backup, Restore und TEST-Neubefüllung (Konzepte behalten) erfassen sie ohne Änderung.
Konzepte mit nicht verworfener Ausarbeitung oder laufendem Auftrag bleiben immer vollständig. Der Index erhält eine kompakte
Zusammenfassung je Ausarbeitung. Die Speicheranzeige nennt Ausarbeitungen, Versionen und Größe.
Messung im Test (Stub-Inhalte): 1 Konzeptlauf mit 3 Ausarbeitungen und 6 Versionen = 48,7 KB, davon Ausarbeitungen 37,5 KB.
Reale Größen werden in der kreativen Abnahme gemessen.

## Tests
- Unit: `tests/content_dev.test.js` (28), angepasst `tests/content_engine.test.js` (18), `tests/lab_requirements.test.js`.
- Browser: `tests/browser/content_dev.py` (40) mit lokalem KI-Ersatz in `syncserver.mjs` (Ausarbeitung, Review, Regenerierung
  aus Fixtures; Auftragsabsicherung über `jobs.mjs`); angepasst `content_engine.py` (Version CE2-a).
- Alle bestehenden Unit- und Browser-Regressionen grün (Ergebnisse im Abnahmebericht).
