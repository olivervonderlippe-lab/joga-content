# Speicher S2 – Aufbewahrung der KI-Aufträge

Stand: 20.12.2026 · **S2a: nur lesender Probelauf** · S2b (tatsächliche Bereinigung) ausdrücklich zurückgestellt.
Kreative Logik, Prompts, KI-Aufrufe, Movement Engine und Content Engine unverändert. Keine neue Speicherarchitektur.

## Ist-Stand (20.12.2026, nur lesend über den Netlify-Blobs-Browser ermittelt)
| | LIVE `joga-lab` | TEST `joga-lab-test` |
|---|---|---|
| Aufträge `job/<id>` | 29 | 142 |
| Movement Engine (`lab-…`) | 29 (2.–4.12.2026) | 100 |
| Content Engine (`ce-…`, `cd-…`) | 0 | 15 + 27 |
| Größe | ca. 62 KB | ca. 1,15 MB |

Die bisherige Speicheranzeige schätzte pauschal 20 KB je Auftrag (LIVE „ca. 580 KB“). Sie zeigt jetzt nur noch die Anzahl; die Größe
wird im Probelauf gemessen.

## S2a – Umfang
- `GET /api/ce?action=jobs` (APP_PIN, Umgebung serverseitig wie alle Endpunkte): liest Auftragsspeicher, Dokument und Konzept-Objekte
  **derselben** Umgebung und liefert einen Bericht. Keine Schreibzugriffe (im Test über Schreibprotokoll nachgewiesen).
- Speicheranzeige: Schaltfläche „KI-Aufträge prüfen (Probelauf)“, Übersicht je Kategorie, Bericht als JSON herunterladbar.
- Dateien: `netlify/lib/jobs.mjs` (`jobIdTime`, `jobRefsOf`, `classifyJob`, `buildJobReport`), `netlify/functions/ce.mjs`,
  `src/ce_view.jsx`, `tests/jobs_retention.test.mjs`, Anpassung `tests/ce_store.test.mjs` (Größenanzeige).
- Nicht in S2a: `compactJob`, jede Schreib- oder Löschfunktion, Movement-Regeln, Schalter für die Bereinigung.

## Regeln (nur Content-Engine-Aufträge)
| Kategorie | Bedingung |
|---|---|
| bereinigungsfähig (90 Tage) | Status `done`, `finishedAt` gültig und passend zur Startzeit aus der ID, mindestens 90 Tage alt, als **aktueller** Auftrag einer **fertigen** Stufe/Operation eines Konzepts übernommen, kein weiterer Verweis als Fehlversuch |
| bereinigungsfähig (180 Tage) | Status `error`, mindestens 180 Tage alt, im Konzept als Fehlversuch dokumentiert, Stufe/Operation nicht mehr offen; mit gespeicherter Rohantwort nur, wenn genau diese Rohantwort verarbeitet wurde (`recovered`) |
| noch nicht fällig | Regel erfüllt, Frist noch nicht erreicht (Fälligkeitsdatum im Bericht) |
| geschützt | alles andere, insbesondere: laufend, unbekannter Status/Typ, Widerspruch zwischen ID-Präfix und Typ, fehlende/ungültige/widersprüchliche Zeit, verwaist (kein Verweis), Übernahme nicht eindeutig, Rohantwort noch verarbeitbar, Konzept läuft, Datensatz nicht lesbar |
| Movement Engine | nur erfasst und gemessen, nie bereinigungsfähig |

**Übernahmenachweis** je verweisendem Konzept: Objekt vorhanden und lesbar, ID passt, Status `active`, SHA-256 des Inhalts = Prüfsumme
in den Metadaten, Verweis in `labConceptRefs` vorhanden mit gleicher Revision und Prüfsumme. Ist das Dokument nicht im Objektmodus
oder die Objektliste unvollständig, gilt kein Nachweis – alle Content-Aufträge bleiben geschützt.

## Tests
`tests/jobs_retention.test.mjs` (12, in `npm test`): Zeit aus ID, Verweise, Fristgrenzen exakt (90 Tage bereinigungsfähig, 1 ms davor
nicht; 180/179 Tage), Fehlerfälle mit/ohne Rohantwort, 19 Zweifelsfälle, Movement, Probelauf über den echten Handler mit künstlichen
Zeitangaben (alle Kategorien, Größe gemessen = tatsächliche Bytes), keine Schreibzugriffe, Trennung TEST/LIVE, eingebettete Speicherung
und unvollständige Liste, manipulierter Objektinhalt, ohne PIN 401.

## Offene, dokumentierte Anforderungen
1. **`labUsage` ist auf 500 Einträge begrenzt** (`src/lab_gen.jsx`). Ältere Kosteneinträge fallen aus Dokument und Backup heraus.
   Ungelöst; kompakte Auftragseinträge außerhalb des Backups würden diese Lücke nicht automatisch schließen.
2. **Nicht im Backup:** sämtliche Auftragsdatensätze – darunter nicht abgeholte bzw. nicht übernommene Ergebnisse und verarbeitbare
   Rohantworten fehlgeschlagener Aufträge. Status, Fehler und Kosten liegen teilweise in Konzept-Objekten (Backup v2) und in `labUsage`.
3. **Vor S2b** ist ein belastbares Sicherungs- und Wiederherstellungskonzept für entfernte Rohdaten vorzulegen.
4. **Movement-Aufträge** (LIVE 29, TEST 100) brauchen eigene Regeln; nicht Teil von S2a.

## S2b – zurückgestellt
Frühestens relevant, wenn LIVE tatsächlich bereinigungsfähige Content-Aufträge enthält (erster LIVE-Auftrag + 90 Tage, also nicht vor
März 2027). März 2027 ist kein Termin. Maßgeblich ist der Probelauf in LIVE.

## Rückweg
S2a liest nur. Revert des PR genügt; keine Daten betroffen.
