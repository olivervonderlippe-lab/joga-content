# PR 1b – Movement Requirements

Stand: 10.12.2026, Branch `movement-requirements-pr1b`, Basis `main` 21815c4 (nach PR #46).
Freigabe: Implementierungsfreigabe vom 10.12.2026.

## Zweck

Ausschlüsse, verfügbare Trainingsgeräte und Platzbedarf werden technisch an die bestehende Movement Engine durchgereicht,
damit eine Sequenz harte Bewegungsanforderungen nachweisbar erfüllt. Grundlage für PR 3 (Content → Bewegung).
Die Content Engine ist unverändert (CE1-a+c6aea804).

## Versionen

| | vorher | nachher |
|---|---|---|
| Movement Engine | P1-d+876be5ec | P1-d+2a866393 (Zwischenstand der praktischen Abnahme: P1-d+e20ae801) |
| Content Engine | CE1-a+c6aea804 | CE1-a+c6aea804 (unverändert) |

Die neue Movement-Version ist **nicht** technisch gleichwertig mit P1-d+876be5ec: Das Verhalten bei aktiven
Anforderungen ändert sich. Gespeicherte Läufe behalten ihre Version; es gibt keinen Eintrag in `ENGINE_EQUIV`.

Geänderte Versionsgrundlage (`scripts/versions.js`):
- `netlify/lib/brain.mjs` neu in der Movement-Version (steht im System-Prompt jedes Movement-KI-Aufrufs). Inhalt unverändert.
- Prüfstand-Aufbau `labRv()` liegt jetzt als `LAB.reviewState()` im versionierten Kern (`lab_core.js`);
  `labRv()` in `lab_gen.jsx` ruft ihn unverändert auf (identisches Ergebnis, Test).

Prüfskript für diesen PR: `node scripts/check_movement_scope.js` (Movement-Version darf sich ändern, Content-Version und
`brain.mjs` nicht, nur erlaubte Dateien).

## Datenvertrag

Laufparameter (`labEngineRuns[].params`), nur bei aktiven Einschränkungen:

- `req`: `{ excl: [...], equip: [...], space: 'matte' | 'raum' | null }`, normalisiert (sortiert, ohne Dubletten, nur bekannte Werte).
  `excl` aus `hand`, `knie`, `spruenge`, `umkehr`, `rueckbeuge`, `balance`.
- `reqSource`: `{ kind: 'manuell' }` (PR 3: `content` mit Konzept- und Idee-ID).
- `reqCheck` am Lauf: Ergebnis der kostenfreien Vorabprüfung (zulässige Bewegungen, Varianten, Referenzabläufe, Hinweis).
- `result.requirements` (auch an Entwurf und Revision): Status je Anforderung mit Begründung.
- Laufindex: `req` und `reqStatus`, damit eingeschränkte Läufe in INSIGHTS unterscheidbar bleiben.
- Trainingsprofil: `labSettings.training.equip` (Liste grundsätzlich verfügbarer Geräte), Startwert leer.

Ohne Einschränkungen enthält ein Lauf kein `req`; `opt`, Katalog, Prompts und Ergebnis sind identisch zu vorher.

## Umsetzung

- `lab_core.js`: `EXCL`, `equipList()` (Geräte aus den Bibliothekseinträgen, „X oder Y“ als Alternativen),
  `normReq()`, `reqKey()`, `reqText()`, `reqAvoid()`, `reqStatus()`, `reviewState()`.
  `excluded()`: Gerät mit Alternativen gilt als verfügbar, wenn eine Alternative gewählt ist.
  `transition()`/`fullPath()`: Bei Ausschluss von Handstütz oder Kniestand nutzen automatisch gewählte Zwischenschritte
  keine Position mit diesen Stützpunkten; gibt es keinen Weg, ist der Übergang „nicht zulässig“ mit Begründung.
- `lab_engine.js`: Einschränkungen in allen internen Prüfungen (Referenzabläufe und Ausschnitte, Anschlussprüfung,
  Seitenwechsel über Mitten, Wiederholbarkeit, Reparatur-Brücken). Cache-Schlüssel enthält Ausschlüsse, Geräte und Platz
  in Normalform (Reihenfolge egal).
- `lab_pipeline.jsx`: `lpOpt()` übernimmt aktive Einschränkungen; Vorabprüfung vor dem ersten KI-Aufruf; Status je
  Anforderung für Entwurf und Revision; Prompts von Leitidee, Sequenz/Revision und Review nennen die Einschränkungen.
  Einschränkungen gelten bei „Generieren“ und „Überraschen – Vorgaben bleiben“, nie bei „Vollständig überraschen“.
- Oberfläche unter „Gezielt generieren“: eingeklappter Bereich mit sechs Ausschlüssen, Geräten für diesen Lauf
  (aus dem Trainingsprofil, nicht automatisch aktiv), Trainingsprofil zum Bearbeiten, drei Platzzuständen, Zurücksetzen,
  Zusammenfassung. Im Ergebnis: Anforderungen mit Status, Vorabprüfung und Status der nicht gewählten Fassung.

## Vorabprüfung

Blockiert nur, wenn nach den Einschränkungen **keine** zulässige Bewegung bleibt (kein KI-Auftrag, keine Kosten).
Weniger als acht verschiedene Bewegungen ergeben einen Hinweis auf eingeschränkte Vielfalt, keine Ablehnung.
Referenzabläufe werden getrennt gezählt und nicht als zusätzliche Bewegungen gewertet. Eine vollständige
Machbarkeitsprüfung findet nicht statt; die eigentliche Prüfung ist die technische Prüfung der fertigen Sequenz.

## Status je Anforderung und Grenzen

- **technisch bestätigt:** Die Daten belegen die Einhaltung. Gilt für Handstütz und Kniestand (Stützpunkte aller Positionen
  und automatisch gewählten Zwischenschritte) und für Geräte (Gerätefeld), jeweils nur, wenn alle verwendeten Bewegungen
  fachlich freigegeben sind und keine Übergangsbeschreibung Hände bzw. Knie erwähnt.
- **fachliche Bestätigung erforderlich:**
  - Sprünge (nur über den Bewegungsnamen erkannt), Umkehrhaltung und Balance (nur über die Bewegungsfamilie),
    intensive Rückbeuge (Familie und Belastung), Mattenfläche (nur über die Kennzeichnung „Raum“).
  - Handstütz oder Kniestand, wenn eine Übergangsbeschreibung Hände bzw. Knie erwähnt (z. B. „Hände vor die Füße“).
  - Nicht freigegebene oder unbekannte Bewegungsdaten.
- **nicht erfüllt:** Verstoß in der finalen Sequenz (Bewegung oder Übergang). Das Ergebnis ist dann ungültig.

Handstütz zusätzlich: Weist eine verwendete Bewegung Handbelastung aus (`load.h ≥ 1`), bleibt „ohne Handstütz“ bei
„fachliche Bestätigung erforderlich“ (Handkontakt in der Ausführung nicht ausgeschlossen).

## Korrektur der Ausschlusslogik (nach der praktischen Abnahme)

**Vorher (P1-d+e20ae801, aus `main` übernommen):** Handstütz und kniende Position wurden über die Stützpunkte von Position
**und allen möglichen Ein- und Ausstiegen** (`inp`, `out`) geprüft. Warrior II fiel so wegen des möglichen, aber
ungenutzten Ausstiegs ins Dreieck heraus.

**Jetzt (P1-d+2a866393):**
- **Tatsächliche Eigenschaften:** geprüft werden die eigene Position und, bei wandernden Bewegungen, die Endposition
  (`endPos`, z. B. Walkout endet im Liegestütz). Varianten mit eigener Position oder Belastung zählen je Variante.
- **Tatsächlich genutzte Übergänge:** unverändert verbindlich über `transition()` mit `reqAvoid()`. Neu: Ein vom
  Referenzablauf **vorgegebener Zwischenschritt** (`via`, z. B. „Knie absetzen“ über den Knie-Liegestütz) ist ein
  genutzter Weg und wird bei einem passenden Ausschluss „nicht zulässig“. Diese Lücke war vorher verdeckt, weil die
  betroffenen Bewegungen schon über ihre möglichen Anschlüsse ausgeschlossen waren.
- **Keine pauschale Lockerung (Handstütz):** Weist die Bewegung selbst Handbelastung aus (`load.h ≥ 1`) **und** hat sie
  einen möglichen Ein- oder Ausstieg mit Handstütz, bleibt sie ausgeschlossen. Die Stützfunktion der Hände ist in der
  Bibliothek nicht modelliert; diese Daten reichen nicht, um Handkontakt auszuschließen.
- Sprünge, Umkehr, Rückbeuge, Balance, Geräte und Platz: unverändert. Keine Bibliotheksänderung.

**Wieder zulässig** (Bibliothek, alle Formate):
- ohne Handstütz (10): Warrior I, Warrior II, Unterarmstütz (Forearm Plank), Upward Salute, Chair, High Lunge,
  Side Angle (nur Variante „Unterarm am Oberschenkel“), Roll Down (stehend), Twisted Chair, Skandasana.
- ohne kniende Position (5): High Plank, Baby-Kobra, Cobra, High Lunge, Deep Lunge (nur Variante „hoch“).

**Weiter ausgeschlossen, mit Hinderungsgrund** (ohne Handstütz; Position ohne Handstütz, aber Handbelastung in den
Daten und möglicher Handstütz-Anschluss): Halbmond (h 1, Ein-/Ausstieg Dreieck), Deep Lunge (h 1), Baby-Kobra (h 1),
Cobra (h 1), Becken-Welle im Low Lunge (h 1), Side Angle mit Hand am Boden (h 1). Für eine Freigabe fehlt eine
modellierte Stützfunktion der Hände je Bewegung bzw. Variante (fachliche Datenergänzung, nicht Teil von PR 1b).

**Fachlich offen, nicht geändert:** Unterarmstütz gilt in den Daten nicht als Handstütz (Stützpunkt „Unterarme“; bisher
schon so für Delfin und Seitstütz auf dem Unterarm). Ob „ohne Handstütz“ Unterarmstütz einschließen soll, ist eine
fachliche Entscheidung.

**Verfügbar vor → nach der Korrektur** (Bibliothek ohne Freigabefilter, Level mittel; Bewegungen / Varianten /
Referenzabläufe; diese Werte entsprechen der Vorabprüfung der Preview):

| Format | Einschränkung | vorher | nachher |
|---|---|---|---|
| Mini Flow | keine | 121 / 137 / 21 | 121 / 137 / 21 |
| Mini Flow | ohne Handstütz | 73 / 80 / 2 | 83 / 92 / 8 |
| Mini Flow | ohne kniende Position | 99 / 108 / 15 | 104 / 113 / 16 |
| Mini Flow | ohne Handstütz und kniende Position | 67 / 72 / 1 | 77 / 84 / 7 |
| Daily Moves | ohne Handstütz | 39 / 46 / 0 | 46 / 54 / 1 |
| Daily Moves | ohne kniende Position | 60 / 67 / 2 | 62 / 69 / 3 |
| Daily Moves | ohne Sprünge · Wand · Mattenfläche | 62 / 73 / 4 | 62 / 73 / 4 |
| Daily Stretch | ohne Handstütz | 47 / 47 / 0 | 48 / 49 / 0 |
| Daily Stretch | ohne kniende Position | 50 / 52 / 0 | 53 / 55 / 0 |

Alle übrigen Kombinationen (Sprünge, Umkehr, Rückbeuge, Balance je Format, ohne Einschränkung) sind unverändert.
Bausteine aus Referenzabläufen (inkl. Ausschnitten) im Mini Flow ohne Handstütz: 5 → 96 (ohne Einschränkung 504). Neu
sind nur handfreie Ausschnitte, z. B. Warrior Flow bis Side Angle (Unterarm), Sonnengruß A nur „Mountain → Upward Salute“.

**Die drei Abnahmesequenzen gegen die korrigierte Logik** (lokal, ohne KI-Aufruf): keine Verletzung, keine geänderte
Route. Lauf 1 nennt für „ohne Handstütz“ jetzt den eigentlichen Grund der offenen Bestätigung (Handbelastung im
Half-Split Rock). Die gespeicherten Läufe bleiben unverändert mit P1-d+e20ae801.

## Anzeigekorrekturen und Versionsberechnung

- Ohne aktive Geräteauswahl erscheint keine Statuszeile „Geräte: keine“ mehr, sondern ein Hinweis („keine ausgewählt,
  Bewegungen mit Trainingsgeräten bleiben ausgeschlossen“). Die Statuszeile bleibt im Laufprotokoll und erscheint bei
  einem Verstoß weiterhin als „nicht erfüllt“.
- Beidseitig ausgeführte Bewegungen erscheinen in der Liste nicht freigegebener Bewegungen einmal. Sequenz und
  Seitenangaben bleiben unverändert.

**Warum Anzeigekorrekturen die Version verändern könnten:** Die Movement-Version hasht ganze Dateien
(`lab_lib.js`, `lab_core.js`, `lab_engine.js`, `lab-ai.mjs`, `brain.mjs`) und `lab_pipeline.jsx` bis zur Marke
„Export der gespeicherten Läufe“. Jede Änderung in diesen Bereichen – auch an Texten – ändert den Hash. Die Anzeige im
Ergebnis liegt hinter der Marke und ist nicht versioniert. Umsetzung daher: Die Gerätezeile wird nur in der Anzeige
ausgeblendet (`lpEquipDefault`, hinter der Marke; nachgewiesen: Hash mit und ohne diese Änderung identisch). Die
Zusammenfassung der Namen sitzt in `reqStatus()` im Kern, weil die Notiz dort entsteht und im Lauf gespeichert wird; eine
nachträgliche Bereinigung in der Anzeige wäre nicht zuverlässig (Bewegungsnamen enthalten Kommas). Den Hash bestimmt in
dieser Runde ohnehin die Korrektur der Ausschlusslogik. Eine feinere Trennung (Statustexte aus dem Kern auslagern) wäre
eine eigene Entscheidung.

## Nicht Bestandteil

Content → Movement aus CONTENT, Abgleich `movementNeed` → `requirements`, Surprise Me über Weg B (PR 3); neue
Bibliothek oder Neuklassifizierung; exakte Raumgrößen; Statement Engine; hybride Formate; Corporate Design;
Speicherarchitektur; strategische Content-Architektur.

## Tests

- `tests/lab_requirements.test.js` (Normalform, Geräteliste, unverändertes Verhalten ohne Anforderungen, einzelne und
  kombinierte Ausschlüsse im Katalog und in Referenzabläufen, Übergänge, Seitenwechsel und Reparatur-Brücken,
  Geräte- und Platzabhängigkeit des Caches, Reihenfolge, kleine Mengen, Status, unbekannte Eigenschaften,
  echte Läufe nach Reparatur, Prüfstand, Version).
- `tests/browser/movement_requirements.py` mit lokalem KI-Ersatz (Eingabe, Trainingsprofil, Lauf, Prompt, Anzeige,
  Persistenz nach Neuladen, Laufindex, Zurücksetzen, Vollständig überraschen, Überraschen mit Vorgaben, Vorabprüfung).
- Bestehende Tests für LAB, Pipeline-Regression, CONTENT, Backup, Restore, Synchronisierung und Tabs.

## Praktische Abnahme (Deploy Preview #47, 2026-12-10)

Drei bezahlte Läufe im Testspeicher der Preview, Version **P1-d+e20ae801** (Build af7c1fc), Content **CE1-a+c6aea804**. Live-Daten unberührt. Keine Wiederholungsläufe.

| | Lauf 1 | Lauf 2 | Lauf 3 |
|---|---|---|---|
| ID | lp-ve2jo0a | lp-ru850cc | lp-mx6rw4a |
| Format / Ziel | Mini Flow, 45 Sek. | Daily Stretch, 10 Min. (Video 30 Sek.) | Daily Moves, 5 Min. (Video 30 Sek.) |
| Anforderungen (Quelle manuell) | ohne Handstütz | ohne kniende Position | ohne Sprünge · Wand erlaubt · nur Mattenfläche |
| Vorabprüfung | 73 Bewegungen, 80 Varianten, 2 Referenzabläufe | 50 / 52 / 0 | 62 / 73 / 4 |
| Status | gültig, Zeitvorgabe verfehlt | gültig | gültig |
| Ist-Dauer | 64 Sek. (+42 %) | 8,6 Min. (Video 34 Sek.) | 4,3 Min. (Video 32 Sek.) |
| Reparaturen | 0 (2 Entwürfe, 3 Dosisanpassungen) | 2 Ergänzungen, 6 Dosisanpassungen | 1 Ergänzung, 2 Dosisanpassungen |
| Revision | ja, nicht gewählt (3,4 vs. 3,3) | ja, gewählt (schwere Schwächen 1 → 0) | nein (nur mittlere Kritik) |
| Laufzeit / Kosten | 176,0 Sek. / 26,0 Ct. | 155,1 Sek. / 17,8 Ct. | 71,0 Sek. / 8,8 Ct. |

### Lauf 1 – Mini Flow ohne Handstütz
Standing Wave seitlich 8 Sek. → Übergang: großer Schritt zurück, hintere Ferse hoch, hinteres Knie ablegen → Half-Split Rock rechts 2x → Hüftbeuger-Dehnung im Kniestand rechts 3 Sek. → Seitenwechsel im Kniestand (aufrichten, Fuß zurück, Knie ablegen, anderen Fuß vor) → Half-Split Rock links 2x → Hüftbeuger-Dehnung links 3 Sek. → Übergang: Knie anheben, Fuß nach vorn zum vorderen → Standing Wave seitlich 8 Sek.

- Handstütz: keine Position mit Handstütz, auch nicht in Übergängen. Status „fachliche Bestätigung erforderlich“, weil die Hüftbeuger-Dehnung noch nicht fachlich freigegeben ist.
- Qualität: Motiv klar, Übergänge ohne Hände machbar, Seitenwechsel im Kniestand verlangt Balance. 3 Sek. Dehnung ist zu kurz. Zeitziel um 42 % verfehlt; die Revision erreichte ebenfalls 64 Sek. Das Muster bestand schon vor PR 1b (Mini-Flow-Lauf 09:19 ebenfalls „Zeitvorgabe verfehlt“) und wird durch die Einschränkung nicht verursacht.

### Lauf 2 – Daily Stretch ohne kniende Position
Beinrückseite liegend je 30 Sek. → PNF Beinrückseite je 4x → Schmetterling liegend 1 Min. → Becken heben 6x → Übergang: Knie anziehen, über den Rücken zum Sitz rollen → Sitzende Vorbeuge 1 Min. → Sitzender Twist je 30 Sek. → Übergang: Füße heran, Hände vor die Füße, in die Hocke, aufrichten → Breite Vorbeuge 45 Sek. → Side Angle (Unterarm am Oberschenkel) je 30 Sek. mit Seitenwechsel im Stand.

- Kniende Position: weder in Bewegungen noch in Übergängen; auch die beiden automatisch ergänzten Bewegungen (Reparatur) halten die Einschränkung ein. Status fachlich wegen nicht freigegebener Bewegungsdaten.
- Qualität: ruhiger Boden-zu-Stand-Aufbau. Review: Rückwärtsrolle und Aufrichten aus der Hocke sind anspruchsvoll; Schwerpunkt stark am Boden.

### Lauf 3 – Daily Moves ohne Sprünge, Mattenfläche, Wand erlaubt
Katze-Kuh 10x → Übergang: Zehen aufstellen, Knie anheben → Loaded Beast gehalten 30 Sek. → Übergang: Füße zu den Händen, Gesäß absenken → Tiefe Hocke 1 Min. → Übergang: aufrichten → Diagonales Reichen 6x je Seite → Horse Stance 1 Min.

- Sprünge: keine. Status fachlich, da Sprünge nur über den Bewegungsnamen erkannt werden.
- Wand: erlaubt, nicht genutzt (korrekt: verfügbar heißt nicht Pflicht). Wand wurde dafür im Trainingsprofil der Preview angelegt (nur Testspeicher).
- Mattenfläche: alle Stationen bleiben auf der Matte. Status fachlich, da Platzbedarf nur über „Raum“ modelliert ist.
- Qualität: höchste Review-Noten der drei Läufe; Dauer 14 % unter Ziel.

### Befunde
1. Keine Anforderung wurde verletzt; keine Anforderung war „nicht erfüllt“. Kein Lauf erreichte „technisch bestätigt“, weil jeder mindestens eine fachlich nicht freigegebene Bewegung enthielt. Das ist die vereinbarte Regel, keine Schwäche der Prüfung.
2. Die Gerätezeile („Geräte: keine“) erscheint auch, wenn kein Gerät gewählt wurde, und trägt dann ebenfalls „fachliche Bestätigung erforderlich“. Inhaltlich korrekt (ohne Auswahl gilt: keine Geräte), aber für Lauf 1 und 2 eine zusätzliche Zeile, die niemand aktiv gesetzt hat. Korrigiert, siehe „Anzeigekorrekturen“.
3. In der Liste nicht freigegebener Bewegungen stehen seitige Bewegungen doppelt (rechts und links). Korrigiert, siehe „Anzeigekorrekturen“.
4. Zeitkorridor im Mini Flow wird weiterhin verfehlt; unabhängig von PR 1b. Qualitätsbefunde stehen im LAB-Backlog.
