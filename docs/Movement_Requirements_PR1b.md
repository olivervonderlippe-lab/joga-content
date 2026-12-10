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
| Movement Engine | P1-d+876be5ec | P1-d+<neu, siehe Build> |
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

Bekannte Eigenschaft der bestehenden Ausschlusslogik (unverändert übernommen): Ein Ausschluss trifft auch Bewegungen,
die in eine Position mit diesem Stützpunkt **führen können** (mögliche Ein- und Ausstiege), z. B. Warrior II wegen des
möglichen Ausstiegs ins Dreieck. Das ist vorsichtig, verkleinert aber die Auswahl deutlich (Mini Flow ohne Handstütz:
504 → 5 Referenzabläufe einschließlich Ausschnitten). Eine Verfeinerung wäre eine eigene Entscheidung.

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
