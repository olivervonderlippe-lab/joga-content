# Content Engine 1.0 – PR 1: Creative Core

Stand: 09.12.2026, Branch `content-engine-pr1`, Basis `main` 0738492. Nur Preview zur kreativen und funktionalen Abnahme.

## Umfang

- LAB-Reiter **CONTENT** mit vier Starts: mit vorhandener Bewegung (Weg A), eigene Idee, visuelle Aufgabe, Surprise Me
  (vollständig oder mit Vorgaben). Zusätzlich „Content-Konzept entwickeln“ an jedem gültigen Movement-Ergebnis und
  „CONTENT SURPRISE ME“ auf HEUTE. Bestehende Einstiege und Reiter unverändert.
- Optionale Steuerung: Ziel, Mechanik, Erzählweise, Tonalität, filmische Umsetzung, visueller Stil, Videodauer,
  Produktionsaufwand, Freitext. Jeder gesetzte Wert ist **verbindlich** (wird geprüft) oder **Präferenz** (nicht geprüft).
- Ein KI-Auftrag je Lauf (`ceExplore`): benennt und verwirft naheliegende Ideen, entwickelt vier Grundideen, wählt begründet aus.
- Deterministische Prüfung je Idee, Auswahl, drei getrennte Qualitätsebenen, redaktionelle Entscheidungen ohne KI.
- Nicht enthalten (spätere PRs): vollständiges Konzept mit Dreh- und Schnittplan, Caption, Overlays, Produktionsprofil-Editor,
  unabhängige kreative Prüfung, Revision (PR 2); Movement-Lauf für Weg B (PR 3, Ausschlüsse ab PR 1b); Workflow (PR 4);
  Feedback und INSIGHTS (PR 5).

## Dateien

| Datei | Rolle | Version |
|---|---|---|
| `src/content_engine.js` | Repertoire, Profil-Startwerte, Start, Context Builder, Gedächtnis, Ablauf mit Wiederaufnahme, Prüfung, Speicher, Index | CE |
| `netlify/lib/content-ai.mjs` | Markenmodul, Regeln, Prompt, Schema, KI-Aufruf | CE |
| `src/content_view.jsx` | Oberfläche, Transport mit fester Auftrags-ID | – |
| `netlify/functions/lab-background.mjs` | leitet Aufträge `ce…` an `content-ai.mjs`, alles andere unverändert an `lab-ai.mjs` | – |
| `scripts/versions.js` | gemeinsame Versionsberechnung für Build und Prüfskripte | – |
| `scripts/check_content_scope.js` | prüft: Movement-Version und `brain.mjs` unverändert | – |

## Versionen

- Movement Engine bleibt `P1-d+876be5ec` (Prüfskript und Unit-Test). `brain.mjs` und `lab-ai.mjs` sind unverändert.
- Content Engine: `CE1-a+<hash>` aus `src/content_engine.js` und `netlify/lib/content-ai.mjs`. Das Modul ist bewusst
  unabhängig von `brain.mjs` und `lab-ai.mjs` (eigene Schemaprüfung, eigener Aufruf).
- Jeder Konzeptlauf speichert: Content-Engine-Version, Modell, Movement-Version der App und Movement-Version der verwendeten Sequenz.
- Lesend genutzte Movement-Teile (Bewegungsnamen und Dosistexte aus `lab_lib.js`/`lab_core.js`) sind über die gespeicherte
  Movement-Version nachvollziehbar.

## Datenverträge

- `labConcepts`: volle Details je Lauf (Parameter, Kontext-Zusammenfassung, Stufen mit Auftrags-ID, Kosten, Dauer, vier Ideen,
  verworfene naheliegende Ideen, Auswahl, Prüfung, Qualitätsstatus, Größe). Volle Details bleiben **immer** für gespeicherte,
  ausgewählte, geschützte, übernommene und laufende Konzepte; von den übrigen die neuesten 30. Die Anzahl der nur noch im Index
  geführten Läufe wird in der Oberfläche angezeigt.
- `labConceptIndex`: dauerhaft, **ohne Obergrenze**; Kennzahlen (Kosten, Dauer, Größe, Status), gewählte Idee mit Ebenen,
  Alternativen kompakt (Gedächtnis), Bewegungsreferenz.
- `labMoveSnaps`: ein kompakter Snapshot je verwendeter Sequenz (`runId:seqKey`): Bewegungen mit Namen und Dosistext,
  Übergänge, Zeitachse, Trainings- und Videodauer, Movement-Version, Beschreibung. Eine Konzeptreferenz bleibt damit gültig,
  wenn der volle Movement-Lauf aus `labEngineRuns` (40) fällt. Mehrere Konzepte derselben Sequenz teilen einen Snapshot.
- KI-Rohantworten werden nicht zusätzlich gespeichert; das Ergebnis wird nach Abholung in das Konzept übernommen.
  Dauerhaft benötigte Daten hängen nicht vom Auftragsspeicher `joga-lab` ab.
- Backup und Restore sichern das ganze Dokument (Test belegt die neuen Bereiche). Neubefüllung: Option „Test-Konzepte der
  Content Engine behalten“ (Standard an), Testeinträge markiert, keine Duplikate, Live hat Vorrang.

## Wiederaufnahme

- Die Auftrags-ID wird im Lauf gespeichert, **bevor** der Auftrag startet. Wird die App geschlossen, rechnet nur der einzelne
  KI-Auftrag auf dem Server zu Ende; der Lauf selbst läuft nicht im Hintergrund weiter.
- „Fortsetzen“ fragt das Ergebnis über die gespeicherte ID ab; abgeschlossene Stufen und Aufträge werden nicht wiederholt.
- Kosten werden je Auftrag zugewiesen, nicht angehängt: doppelte Wiederaufnahme bucht nichts doppelt. Fehlgeschlagene,
  abgeschlossene Aufträge werden mit ihren gemeldeten Kosten festgehalten. Nach Zeitüberschreitung oder Netzfehler wird nur
  erneut abgefragt („Ergebnis erneut abfragen“); ein neuer Auftrag entsteht nur über „Erneut versuchen“ mit Kostenhinweis.

## Prüfung (Ideenebene, deterministisch)

Format und Sequenzbezug, Videodauer im Formatrahmen, alle neun Erzählebenen bewusst entschieden, Bewegung nicht abgewählt,
Text-Hook nur bei Sprache oder Text (ohne Emoji und Hashtag), sprachlicher Einstieg mit Wortlaut, Pflichtangaben, DO-Ideen mit
Vermittlung von Dosierung und Trainingsdauer, verbindliche Vorgaben, Zeitangaben gegen die Sequenz (öffentliche Texte hart,
interne Beschreibung als Hinweis), Equipment gegen das Profil, Ähnlichkeit zu früheren Konzepten und identische Hooks
(Hinweise), Unterscheidbarkeit der vier Ideen (Hinweis). Ist die KI-Auswahl technisch ungültig, wird die nächste gültige Idee
im KI-Ranking angezeigt und das vermerkt.

Harte Bewegungsanforderungen (Weg B): je Anforderung Prüfbarkeit (technisch, nachträglich technisch, nur fachlich) und Status
(offen, technisch bestätigt, fachliche Bestätigung erforderlich, nicht erfüllt). Ohne Movement-Lauf wird nichts bestätigt.
Requisiten wie „Glas in beiden Händen“ sind „fachliche Bestätigung erforderlich“. Ausschlüsse werden gegen den Katalog
gezählt; reicht der Katalog nicht, ist die Anforderung „nicht erfüllt“ und die Idee ungültig.

## Qualitätsstatus

1. Technische Gültigkeit (deterministisch, oben).
2. Kreative Qualität: in PR 1 nur die begründete KI-Auswahl, ausdrücklich nicht unabhängig. Die unabhängige Prüfung folgt in PR 2.
3. Redaktionelle Auswahl: offen, ausgewählt, gespeichert, verworfen (nur durch Oliver).

## Produktionsprofil (Startwerte)

Aus dem Briefing; editierbar ab PR 2. Unbestätigt und nicht eingeplant: weitere Insta-Kamera, weiteres Mikrofon-Equipment.
Aus früheren Angaben, zu bestätigen: Wohnzimmer, draußen/unterwegs, kein Dreh im Studio, Yogablöcke.

## Tests

- `tests/content_engine.test.js` (15), `tests/content_ai.test.mjs` (7), angepasst `tests/preview_seed.test.mjs`.
- Browser: `tests/browser/content_engine.py` (34 Prüfungen) mit lokalem KI-Ersatz in `syncserver.mjs` (`/__cestub`).
- Alle bestehenden Unit- und Browser-Regressionen grün.

## Überarbeitung nach der kreativen Zwischenabnahme (10.12.2026)

Content-Engine-Version danach: `CE1-a+5ba96e60` (Movement Engine unverändert `P1-d+876be5ec`).

- **Idee vor Inszenierung, JOGA-Handschrift, tragende Texte:** Prompt um die fünf Entwicklungsfragen, die Handschrift ohne Vorgabe und ein Verbot von Kalendersprüchen ergänzt. Neue Felder `principle` (tragender Gedanke), `pattern` (dramaturgisches Muster), `keyTexts` (alle tragenden Texte im Wortlaut). Prüfung: Sprache oder Overlay ohne ausformulierten Text, Platzhalter und Wirkung „von einem Satz“ ohne Satz sind Fehler.
- **Persönliche Angaben:** keine erfundenen Jahreszahlen, Altersangaben oder Erlebnisse; Jahreszahl oder Herkunft in tragenden Texten ist ein Fehler, Altersangaben ein Hinweis.
- **Mitmachen:** Ziel DO verlangt Vermittlung im Video (`doseChannel` Sprache, Overlay, End-Card oder Bild). Auf Weg B sind Trainingszeiten Zielwerte.
- **Harte Bewegungsanforderungen:** zusammengesetzte Bedingungen werden zerlegt. Technisch prüfbar nur mit Bibliotheksschlüssel und ohne nicht modellierten Teil; Begriffe wie Hände, Halten, Requisite oder Verschütten sichern zusätzlich ab. Neuer Status „praktische Prüfung erforderlich“.
- **Zeitangaben:** Spannen bleiben Spannen; Einordnung als Trainingsdauer, Videodauer oder Abschnitt aus dem Umfeld. Hinweis „Video länger als Sequenz“ nur bei Mini Flow ohne gedehnte Wiedergabe.
- **Produktion:** Schreibweisen vereinheitlicht; Prüfung auch der beschriebenen Inszenierung (Drehteller, Galgen, zweite Kamera, Draufsicht, Kamerakreis); Voraussetzungen in `production` (vorhandenes Equipment, zusätzliches Equipment, zusätzliche Person, praktische Prüfung) mit realistischer Alternative.
- **Gedächtnis:** sechs Dimensionen je Idee, Status ehrlich („frühere Alternative, nicht verworfen“), erkannte Inszenierungsmuster je Idee und eine Liste häufiger Muster über alle Sequenzen. Ähnlichkeitshinweis über gleiche Muster, Mechanik und Erzählweise statt nur Wortüberschneidung.
- **Surprise Me:** Ausgangspunkt „FREI“ wählbar; beide Richtungen; seltener verwendete Sequenzen deutlich bevorzugt, ohne starre Rotation; Zufallsimpulse als inhaltliche Ausgangsfelder; gewählte Richtung wird im Lauf dokumentiert.
- **Laufzeit:** Tokenbudget 14.000 / 20.000, Wartezeit 600 Sek., Anzeige „etwa 3 bis 5 Minuten“. Antwortfelder gestrafft (kürzere Beschreibungen, `hybrid` und `effortNote` entfallen).

### Korrekturen nach den Nachtests (10.12.2026, CE1-a+26ec69ef)

- Zeitangaben: Die Art (Training, Video, Abschnitt) entscheidet das nächste Signalwort im selben Satz, nicht das weitere Umfeld. „Runden“, „Wiederholungen“ und „täglich“ markieren Trainingsangaben; „gekürzt“, „je Phase“ und „Ausschnitt“ markieren Abschnitte.
- Mitmachen: Die Pflicht zur Dosierung im Video gilt auch für DO als Zweitziel. Eine Dosierung in einem tragenden Text (End-Card, Overlay, Sprache) erfüllt sie, auch wenn das Feld doseCommunication leer ist.
- Belegt durch Unit-Tests mit den Originaltexten aus den Nachtests; keine bezahlte Wiederholung.
