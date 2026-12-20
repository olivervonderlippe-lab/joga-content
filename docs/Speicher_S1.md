# Speicherarchitektur S1 – Konzept-Objekte der Content Engine

Stand: 19.12.2026 · **S1 abgeschlossen, TEST und LIVE im Objektmodus** (siehe „Abschluss S1 – LIVE“) · ursprünglich Branch `storage-s1` · Movement Engine `P1-d+2a866393` und `brain.mjs` unverändert ·
Content Engine `CE2-a+484e3e82` → `CE2-a+a2326cc9` (siehe „Versionswechsel“). Kreative Logik, Prompts und KI-Aufrufe unverändert.

## Ziel und Umfang
Variante B aus dem Architekturvorschlag: Jeder Konzeptlauf liegt als eigenes Objekt im bestehenden, umgebungsspezifischen
Netlify-Blobs-Store; das zentrale Dokument behält einen kompakten, dauerhaften Index. Keine externe Datenbank, keine neue
Infrastruktur, keine inhaltsadressierten Versionen, keine inkrementellen Backups.

**S1 enthält:** Objekte + Index-Verweise, bedingtes Zwei-Schritt-Speichern mit Wiederholungsschutz, lokale Zwischenablage
(IndexedDB) mit vier Zuständen, Index-Prüfung/-Reparatur, Aufbewahrung „neueste 100“, Backup v2, gestufte Wiederherstellung
(v1-kompatibel) mit serverseitiger Schreibsperre, Kopie aus Live für Objekte, ausdrückliche Umstellung nur in TEST mit
Verifikation, Rückweg und vollständigem Export, Speicheranzeige.
**Nicht in S1 (→ S2):** Aufbewahrung von KI-Aufträgen und Rohantworten. In S1 wird kein Auftrag und keine Rohantwort gelöscht.

## Datenmodell
| Ort | Inhalt |
|---|---|
| `ce/<konzeptId>.json` (Store `joga-content[-test]`) | vollständiger Konzeptlauf, **unverändertes bisheriges Format**: Ideen, Auswahl, Snapshot-Verweis, Ausarbeitungen, Varianten, Versionen, Reviews, Prüfbefunde und -historie, Revisionsangaben, Auftrags-IDs, Freigaben, Schutz |
| Objekt-Metadaten | `id, rev` (je Objekt aufsteigend), `sha` (SHA-256 des Inhalts), `bytes, wid` (Schreib-ID), `prevSha, savedAt, client, state` (`active` · `removed` · `excluded`), `reason` |
| Dokument `state.json` | `ceStore.mode = 'objects'`, `labConceptRefs[id] = { rev, sha, bytes, at, created, kept, devs }`, `labConceptIndex` (unverändertes Format, ohne Obergrenze), `labMoveSnaps` (Bewegungs-Snapshots bleiben im Dokument), Protokolle `ceStore.migrations / repairs / retention` |
| `lock.json`, `restore-journal.json` | Schreibsperre der Umgebung und Protokoll der Wiederherstellung |

IDs und Inhalte bleiben gleich. Übersicht, Kreativgedächtnis, INSIGHTS und Kosten lesen nur den Index; die Übersicht lädt keine
Objekte. Volle Läufe werden beim Öffnen geladen (Prüfsumme und Status geprüft). Im Objektmodus enthalten weder Dokument noch
lokale Kopie (`localStorage`) volle Läufe; der Server lehnt ein Dokument im Objektmodus mit eingebetteten Läufen ab (400).

## Schreiben und Konsistenz
1. Änderung eines Konzepts → sofort in die **IndexedDB-Zwischenablage** (`joga-ce-pending-<env>`, TEST/LIVE getrennt) → Zustand **lokal gesichert**.
2. `PUT /api/ce?id=…` bedingt auf den bekannten Objektstand (`onlyIfMatch` bzw. `onlyIfNew`) mit Schreib-ID → Zustand **Synchronisation ausstehend**.
3. Verweis (rev, sha) im Dokument → normales bedingtes Speichern (ETag, Mehr-Tab-Schutz wie bisher).
4. Erst wenn der Server das Dokument **mit genau diesem Verweis** bestätigt, wird die Zwischenablage bereinigt → **gespeichert**.

Die Kopfzeile zeigt „nicht vollständig gespeichert · Konzepte: …“, solange ein Konzept nicht vollständig gespeichert ist; vor
kostenpflichtigen Aufträgen wartet die App zusätzlich auf vollständige Konzept-Speicherung.

| Fall | Verhalten |
|---|---|
| Objekt gespeichert, Index-Aktualisierung fehlgeschlagen | Eintrag bleibt „Synchronisation ausstehend“; Verweis wird erneut gespeichert; nach Absturz repariert die Index-Prüfung (Objekt weiter als Verweis) |
| Verbindungsabbruch, Neuladen, Schließen/Öffnen | Zwischenablage bleibt; Wiederholung mit Backoff; beim Neuladen desselben Tabs sofort übernommen (Sitzungskennung), verwaiste Sicherungen geschlossener Tabs nach 2 Minuten |
| Antwort verloren / doppeltes Absenden | gleiche Schreib-ID → Server bestätigt statt doppelt zu schreiben; frühere eigene Schreib-IDs werden erkannt |
| Gleiches Konzept in zwei Tabs/Geräten | zweiter Schreibvorgang 409 mit Serverstand → **Konflikt**, nichts überschrieben; Lösung nur ausdrücklich (Serverfassung laden / eigene Fassung bewusst speichern / herunterladen) |
| Verschiedene Konzepte bzw. andere Bereiche | unabhängig (eigene Objekte); Dokument wie bisher über ETag |
| Veralteter lokaler Index | Cache wird nur behalten, wenn er zum neuen Verweis passt, sonst neu geladen |
| Fehlendes/beschädigtes Objekt, abweichende Revision/Prüfsumme | beim Laden gemeldet, nicht angezeigt; Index-Prüfung meldet „fehlend“ |
| Entfernte/ausgeschlossene Objekte | normales Speichern und Markieren reaktivieren nie (409 `inactive`) |
| Lokaler Speicherfehler (z. B. voll) | sichtbar gemeldet; Speichern auf dem Server läuft weiter; Download des Arbeitsstands enthält ungespeicherte Fassungen |

**Index-Prüfung** (beim Start und manuell): übernimmt nur eindeutige Fälle (Objekt weiter als Verweis; aktives Objekt ohne
Verweis), mit 90 s Schonfrist für gerade schreibende Tabs; über das bedingte Dokument-Speichern geschützt; wiederholbar;
protokolliert (letzte 20). Löscht nichts, reaktiviert keine entfernten oder ausgeschlossenen Objekte.

## Aufbewahrung (Objektmodus)
Die neuesten **100** nicht gespeicherten Läufe ohne Ausarbeitung bleiben vollständig. Ältere ungeschützte Läufe: Inhalt wird vorher
gelesen und geprüft (Prüfsumme, nicht gespeichert/ausgewählt/geschützt, keine Ausarbeitung, kein laufender Auftrag, keine
Verwendung in Pieces), dann als `removed` markiert (Inhalt bleibt auf dem Server), Verweis entfernt, Indexeintrag bleibt mit
„Details verdichtet“. Keine Regel für Bewegungs-Snapshots. Im eingebetteten Modus gilt dieselbe Grenze 100 (vorher 30).

## Backup v2
Im Objektmodus enthält jede Sicherung Dokument, alle aktiven Objekte (auch „voraus“ und „ohne Verweis“) und ein Manifest
(`env, backupId, createdAt, formatVersion, complete, attempts, reason, docRev, docBytes, docSha256, objects[{key, id, rev, refRev,
refSha, bytes, sha256, status}], objectBytes, ahead, unreferenced, movementSnapshots, notIncluded`). Eingebettete Stände werden
weiter als v1 gesichert.
- Konsistenter Schnappschuss mit höchstens **3 Versuchen** (Dokument lesen, Objekte lesen, Dokument erneut prüfen).
- Tages-, Monats- und Vorab-Sicherungen werden nur vollständig geschrieben; sonst Fehler sichtbar, nichts als Erfolg gemeldet.
- Eine manuelle Sicherung darf inkonsistent gespeichert werden, ist dann eindeutig als **INKONSISTENT – nicht wiederherstellbar** gekennzeichnet.
- Aufbewahrung unverändert: 30 Tages-, 12 Monatssicherungen, manuelle und Vorab-Sicherungen; neue Art „Vor Speicherumstellung“ (nicht löschbar).
- Nicht enthalten: KI-Auftragsdaten und Rohantworten (`joga-lab[-test]`). Übernommene Ergebnisse stehen vollständig in den
  Objekten; noch nicht übernommene bleiben bis S2 unbefristet im Auftragsspeicher und lassen sich über „Fortsetzen“ abholen.

## Wiederherstellung
1. **Sperre** der Umgebung (`lock.json`). Ab jetzt lehnen **alle** schreibenden Endpunkte der Umgebung mit 423 ab:
   Dokument, Konzept-Objekte, Markieren, Backup anlegen, Kopie aus Live. Lesen bleibt möglich; Clients pausieren und behalten ihre Zwischenablage.
2. Basisstand prüfen (ETag aus der Vorschau), **Vorab-Sicherung** (v2, unter Sperre konsistent).
3. **Zwischenablage** `staging/<id>/…` (Objekte und Dokument), jeweils zurückgelesen und geprüft.
4. **Abschluss**: Objekte schreiben (Schreib-ID `restore:<id>:…`, wiederholbar), nicht enthaltene aktive Objekte als `excluded`
   markieren (nicht gelöscht), Dokument zuletzt.
5. Fehler im Abschluss → Rücknahme aus dem Vorab-Stand; gleichzeitige Änderung → 409, nichts überschrieben. Scheitert auch die
   Rücknahme oder bricht die Funktion ab, bleibt die Sperre bestehen (auch nach Fristablauf, solange das Protokoll offen ist) und die
   App zeigt „Wiederherstellung unterbrochen“ mit **Fortsetzen** oder **Auf den Stand davor zurücksetzen** (beides Admin-PIN, protokolliert).

v1-Sicherungen bleiben lesbar und wiederherstellbar (alle Objekte werden dann ausgeschlossen, nicht gelöscht). Alle bestehenden
LIVE-Schutzregeln der Wiederherstellung gelten unverändert.

## Umstellung, Rückweg, Export
- **Umstellung** nur ausdrücklich über „Speicher anzeigen → Auf Konzept-Objekte umstellen (nur TEST)“, nie automatisch beim Start:
  Warten auf vollständiges Speichern → geschützte Sicherung „Vor Speicherumstellung“ → jedes Konzept als Objekt (gleiche ID, byte-
  genauer Inhalt) → Zurücklesen und Prüfsummen-Verifikation → Indexeinträge für das Gedächtnis anreichern → erst dann Dokument
  umstellen. Wiederholbar (identische Objekte werden erkannt). Während der Umstellung werden Läufe nur aus einer Quelle gelesen; keine Doppelzählung.
- **Rückweg:** alle verwiesenen Objekte laden und prüfen, wieder eingebettet speichern (nur wenn alle passen). Objekte bleiben erhalten.
- **Vollständiger Export:** Dokument + alle aktiven Objekte + lokal ungespeicherte Fassungen (getrennt gekennzeichnet).

## Kopie aus Live (TEST)
LIVE wird nur gelesen (eingebettet oder Objekte). Die Kopie sperrt TEST während des Schreibens, sichert vorher, übernimmt die
Mischlogik, schreibt kopierte Konzepte als TEST-Objekte (keine Verweise über Umgebungen hinweg) und übernimmt laufende oder
abholbare LIVE-Aufträge **nicht ausführbar** (Status abgebrochen/Fehler, Auftrags-ID nur als `liveJobId`).

## LIVE
Serverseitiger Schalter `CE_OBJECTS_LIVE` (Standard aus): ohne ihn lehnt `/api/ce` in LIVE jedes Schreiben ab (403
`live-disabled`). Die Umstellung wird in der App nur in TEST angeboten. LIVE-Aktivierung erst nach gesonderter Freigabe und
erneuter Prüfung der LIVE-Konzeptdaten (aktuell 0).

## Speicheranzeige
Dokument, lokale Zwischenablage (gemessen) und Browser-Speicher insgesamt (Angabe des Browsers), Objekte (Anzahl, Summe, größtes;
gemessen aus Metadaten), Index und Verweise (gemessen), Aufträge (gezählt, Größe **geschätzt** ca. 20 KB je Auftrag), Backups
(gemessen aus Dateigröße), ausstehende Synchronisationen. Bestehende Grenzwerte des Dokuments unverändert.

## Kosten Netlify
Blobs sind in allen Tarifen enthalten und verbrauchen Monats-Credits; Netlify veröffentlicht keinen eigenen Preis je GB oder je
Vorgang. Der Tarif ist unbekannt; Bewertung vor der Produktion (siehe Abnahmebericht). Kein Tarifwechsel.

## Versionswechsel
`CE2-a+484e3e82` → `CE2-a+a2326cc9` allein durch Speicheranpassungen in `src/content_engine.js`: Grenze vollständiger nicht
gespeicherter Läufe 30 → 100 (vereinbart), Export `enrichIndex` (für die Umstellung), Kommentar. Prompts, Schemas, Auswahl,
Prüfungen und `src/content_dev.js` / `netlify/lib/content-ai.mjs` unverändert.

## Konsistenz (Korrektur nach der ersten TEST-Abnahme)
In der echten Netlify-Umgebung lieferte die Objektliste direkt nach der Umstellung 0 statt 15 Objekte: Ohne `consistency: 'strong'`
beantwortet Netlify Blobs `list()` und `getMetadata()` aus einem Zwischenspeicher (bis zu 60 s alt). Korrektur: `storeFactory` öffnet
neben den Backup-Stores auch die Daten-Stores `joga-content[-test]` (Dokument, Konzept-Objekte, `lock.json`, Protokoll) stark konsistent –
für `/api/ce`, `/api/data`, Backup, Wiederherstellung und Kopie aus Live. Die Objektliste meldet `consistency: 'strong'`; die
Index-Prüfung läuft nur mit dieser Angabe und schreibt sonst weder Protokoll noch Reparatur. Regressionstests mit einer Attrappe, die
den Netlify-Zwischenspeicher nachbildet (schlägt ohne Korrektur fehl).

### Zusammenspiel von Sperre, ETags und Schreib-IDs (zweite Korrekturrunde)
Starke Lesekonsistenz allein schützt nicht vor konkurrierenden Schreibvorgängen. Deshalb zusätzlich:
- **Sperre und Protokoll** werden je Aufruf stark gelesen (unabhängig vom Store) – eine gerade gesetzte Sperre ist sofort wirksam.
- **Wartefenster** (1,5 s) nach dem Setzen der Sperre: Schreibvorgänge, die die Sperrprüfung kurz vorher passiert haben, kommen an und
  sind damit in der Vorab-Sicherung enthalten.
- **Abschluss nur auf den Stand der Vorab-Sicherung:** Jedes Objekt wird nur geschrieben bzw. ausgeschlossen, wenn sein ETag noch dem
  Stand der Vorab-Sicherung entspricht; ein später Nachzügler oder ein neu angelegtes Objekt führt zu 409 und vollständiger Rücknahme,
  nichts wird überschrieben. Unmittelbar vor dem Dokument wird erneut geprüft, dass kein aktives Objekt außerhalb des Ziels hinzukam.
- **Clients** schreiben Objekte bedingt (ETag) mit Schreib-ID und das Dokument bedingt (ETag): Was nach dem Abschluss ankommt, scheitert am
  geänderten ETag (Konflikt, lokal gesichert), statt die Wiederherstellung zu überschreiben.
- **Unvollständige oder fehlgeschlagene Objektliste** (gelistete Objekte ohne Metadaten, Fehler des Blob-Dienstes): Die Liste meldet
  `complete: false` bzw. 502. Daraufhin: keine Index-Reparatur, kein Protokolleintrag, keine Wiederherstellung (503, nichts geändert),
  kein Ausschluss, Backup als inkonsistent gekennzeichnet. Es wird nie aufgrund einer Liste gelöscht.

### Historischer Fehlbefund
Der Eintrag „15 fehlend“ vom 13.12.2026 17:33 UTC (Index-Prüfung „Start“) bleibt im Protokoll erhalten. Die nächste stark konsistente
Index-Prüfung kennzeichnet Einträge ohne starke Konsistenz, deren gemeldete Objekte nachweislich vorhanden sind, mit `invalid: true` und
einer Begründung; die Speicheranzeige zeigt ihn als „UNGÜLTIG“. Der ursprüngliche Befund selbst wird nicht verändert.

## Ältere Previews (Deploys vor S1)
**Prüfung:** Eine serverseitige Schema- oder Versionsprüfung im neuen Code kann ältere Deploys **nicht** ausschließen. Jeder Netlify-
Deploy führt seine eigenen, eingefrorenen Functions aus; ein älterer Deploy schreibt mit seinem alten `/api/data` direkt in denselben
TEST-Store und kennt weder Sperre noch Prüfung. Auch PIN oder Umgebungsvariablen helfen nicht (sie gelten je Deploy). Eine zuverlässige
Sperre allein im Code ginge nur über eine Trennung der Datenablage (anderer Dokumentschlüssel je Speicherart) – das betrifft Laden,
Speichern, Backup, Wiederherstellung, Kopie aus Live, Umstellung und Rückweg und ist für S1 zu umfangreich und riskant.

**Umgesetzt (klein, verlustfrei):**
- Jeder Dokument-Schreibvorgang von S1-Code trägt die Kennung `schema: s1` in den Metadaten; `/api/data` meldet beim Laden
  `x-joga-writer: s1` oder `alt`.
- Hat zuletzt ein älterer Deploy gespeichert, zeigt die App beim Laden eine Warnung.
- Im Objektmodus kann nur ein älterer Deploy eingebettete Läufe schreiben (der S1-Server lehnt das ab). Solche Läufe werden nicht
  verworfen, sondern wie neue Änderungen lokal gesichert und als Objekte mit Verweis übernommen (Browser-Test).

**Erforderliche Absicherung (Vorschlag):** Ältere Deploys in Netlify löschen (Site → Deploys → Deploy → Options → „Delete deploy“;
für Owner/Collaborator in jedem Tarif möglich): alle Deploy Previews und Branch-Deploys vor PR #49, die gegen TEST schreiben. **Vor einer
LIVE-Aktivierung** zusätzlich alle älteren Produktions-Deploys (Permalinks `<id>--joga-content.netlify.app` schreiben gegen LIVE); der
aktuell veröffentlichte Deploy lässt sich nicht löschen und ist ohnehin der neue. Zusätzlich optional: Deploy-Aufbewahrung begrenzen.

## Bekannte Grenzen
- Ältere Deploys (vor S1) können technisch weiter schreiben, bis sie in Netlify gelöscht sind (siehe oben); ihre Schreibvorgänge werden
  erkannt und eingebettete Läufe übernommen, sie respektieren aber die Wiederherstellungssperre nicht (ein solcher Schreibvorgang führt
  dort zu 409 und Rücknahme).
- Ein Tab-Duplikat teilt die Sitzungskennung; doppelte Schreibvorgänge werden über Schreib-IDs abgefangen.
- Restore läuft synchron in einer Function; bei sehr vielen Objekten ist eine Zeitüberschreitung möglich – dann greift „unterbrochen“ mit Fortsetzen/Zurücksetzen.
- Konsistenz von Backups ist optimistisch (begrenzte Wiederholungen), kein globaler Lesezeitpunkt.

## Tests
- Server: `tests/ce_store.test.mjs` (29), Client-Logik gegen den echten Handler: `tests/ce_sync.test.mjs` (17), beide in `npm test`.
- Browser: `tests/browser/ce_storage.py` (43) – Umstellung, Index-Übersicht, Laden bei Bedarf, Zwei-Schritt-Speichern, Offline +
  Neuladen, verlorene Antwort, Sperre, zweiter Tab, Konflikt, Fortsetzen eines laufenden Laufs ohne neuen KI-Auftrag,
  unterbrochene Wiederherstellung, Backup v2, Export, Rückweg.
- Bestehende Regressionen unverändert grün.

## Abschluss S1 (15.12.2026)
- **Abnahme:** fachlich und funktional abgenommen am 15.12.2026 nach drei Abnahmerunden in Netlify TEST:
  - Migration (13.12.)
  - Konsistenzkorrektur (14.12.)
  - Wiederherstellung einer v2-Sicherung, Rückweg zur eingebetteten Speicherung und erneute Migration (15.12.)
  - In jedem Schritt waren alle 15 Konzeptläufe nach Prüfsumme identisch, ebenso das Kreativgedächtnis.
- **Merge:** PR #49 auf Basis des geprüften Commits `8b1663e` als Merge-Commit `bb9f6cc`.
- **Produktion (nur lesend geprüft):**
  - Build `bb9f6cc` aktiv; Movement Engine `P1-d+2a866393`; Content Engine `CE2-a+a2326cc9`; `brain.mjs` unverändert.
  - Objekt-Schreiben in LIVE gesperrt (`liveObjects: false`).
  - LIVE-Dokument unverändert seit 13.12.2026 18:03 UTC (Rev. 1): eingebettet, 0 Konzeptläufe, 326 Pieces.
  - 0 Konzept-Objekte, 3 Backups (keins seit dem Merge), 29 Aufträge.
- **TEST-Endstand:** Objektmodus, 15 Objekte (908.198 B), Dokument 987.764 B (Rev. 131).
  Sicherung des Endstands: `backups/manual/2026-12-15T09-35-40-813Z-25d100.json` (v2, vollständig, geprüft).
- **Nicht in S1:** Aufbewahrung der KI-Aufträge (S2). Die LIVE-Aktivierung ist am 19.12.2026 erfolgt (siehe unten).

## Vorbereitung der LIVE-Freigabe (noch nicht ausgeführt)

### Ältere Deploys – Bestandsaufnahme
Netlify hält jeden Deploy dauerhaft erreichbar. Previews sind über `deploy-preview-<PR>--joga-content.netlify.app` erreichbar,
jeder einzelne Deploy zusätzlich über einen Permalink `<deploy-id>--joga-content.netlify.app`. Jeder Deploy führt seine eigenen Functions aus.
Die Speicherumgebung hängt vom Deploy-Kontext und vom Code-Stand ab:

| Gruppe | Deploys | Schreibt in | Bewertung |
|---|---|---|---|
| A | Previews/Branch-Deploys der PRs #24–#48 (03.–13.12.2026, vor S1) | TEST | **inkompatibel mit TEST im Objektmodus** (jetzt aktiv): bettet neue Läufe ein, ignoriert Sperren. Wird erkannt und übernommen, aber nicht verhindert |
| B | Previews der PRs #1–#23 und alle Deploys vor PR #24 „P0: Test- und Live-Daten getrennt“ (bis 03.12.2026) | **LIVE** (Store `joga-content`, damals ohne Trennung) | **bereits heute ein LIVE-Risiko**, unabhängig von S1: ein Speichern dort überschreibt das LIVE-Dokument mit einem alten Stand |
| C | Ältere Produktions-Deploys (Permalinks) von PR #24 bis Merge PR #48 (`3db128d` … `e77600f`) | LIVE | heute kompatibel (LIVE eingebettet); **nach LIVE-Aktivierung inkompatibel** (wie A) |
| D | Produktion `bb9f6cc`, Preview #49 | LIVE bzw. TEST | kompatibel |

**Was beim Löschen verloren geht:**
- **Gruppe C:** die sofortige Netlify-Rücknahme („Publish deploy“) auf ältere Produktionsstände. Ersatz ist ein Revert im Repository mit neuem Deploy: dauert Minuten statt Sekunden, der Code bleibt vollständig in Git.
- **Gruppen A und B:** die Möglichkeit, alte PR-Stände anzusehen. Code und Historie bleiben in Git; ein PR lässt sich bei Bedarf als neuer Branch erneut deployen.
- **In keiner Gruppe:** Daten und Backups. Sie liegen in Netlify Blobs und sind vom Löschen eines Deploys nicht betroffen.

**Maßnahmen in Netlify (nach gesonderter Freigabe):**
1. **Gruppe B zuerst** (bestehendes LIVE-Risiko): Site → Deploys → betroffene Deploys → Options → „Delete deploy“.
   Bei vielen Deploys alternativ über die Netlify-API mit einem persönlichen Token von dir (Liste der Deploy-IDs, dann löschen).
2. **Gruppe A:** ebenso, solange TEST im Objektmodus ist.
3. **Gruppe C:** unmittelbar vor der LIVE-Aktivierung. Den zuletzt veröffentlichten Deploy kann Netlify nicht löschen; das ist ohnehin der aktuelle.
4. **Optional, statt oder zusätzlich zum Löschen:** Zugangsschutz für Nicht-Produktions-Deploys (Netlify „Visitor access“ bzw. Passwortschutz, je nach Tarif). Er betrifft aber auch die jeweils aktuelle Preview und schützt nicht die Produktions-Permalinks.

### Weitere Punkte für die LIVE-Freigabe
- **Netlify-Verbrauch:** Netlify → Team → Usage (Blobs-Speicher, Blobs-Vorgänge, Function-Aufrufe, Credits) für die Tage mit TEST im
  Objektmodus ablesen.
  - Bekannte Mengen: TEST ca. 0,9 MB Objekte und 13 Backups; LIVE 0,66 MB Dokument und 3 Backups.
  - Je Konzeptänderung entsteht 1 zusätzlicher Objekt-Schreibvorgang. Das Dokument halbiert sich.
  - Bewertung erst mit den abgelesenen Werten und deinem Tarif.
- **LIVE-Datenbestand:** aktuell 0 Konzeptläufe, 0 Objekte. Die Umstellung betrifft also nur Dokument und Index. Unmittelbar vor der Aktivierung erneut prüfen.
- **Vollständige Sicherung vor der Aktivierung:** manuelle LIVE-Sicherung über die App. Sie bleibt v1, solange LIVE eingebettet ist. Mit Server-Prüfung „wiederherstellbar“ dokumentieren.
- **Aktivierung:**
  1. Gruppe C löschen.
  2. Umgebungsvariable `CE_OBJECTS_LIVE=1` setzen (nur Production) und neu deployen.
  3. Die App bietet „LIVE auf Konzept-Objekte umstellen …“ erst an, wenn der Server die Freigabe meldet (`/api/ce?action=status` → `liveObjects: true`). Bestätigung durch Eingabe von „LIVE UMSTELLEN“. Umgesetzt in PR „LIVE-Aktivierung S1 vorbereiten“.
  4. Umstellung ausdrücklich auslösen und wie in TEST prüfen.
- **Rückweg:**
  1. „Zurück zur eingebetteten Speicherung“ in der App (ohne Datenverlust, in TEST nachgewiesen).
  2. Danach `CE_OBJECTS_LIVE` entfernen.
  3. Notfalls die LIVE-Sicherung von vor der Aktivierung wiederherstellen (LIVE-Wiederherstellung mit den bestehenden Schutzregeln).

### LIVE-Aktivierung – technische Vorbereitung (PR nach #50, noch nicht aktiviert)
- **Server (`/api/data`):** In LIVE wird ein Dokument im Objektmodus nur mit Freigabe `CE_OBJECTS_LIVE` angenommen (sonst 403 `live-disabled`).
  - Ein bereits umgestelltes LIVE-Dokument bleibt auch ohne Freigabe speicherbar, damit der Rückweg nie blockiert ist.
  - TEST ist davon nicht betroffen.
- **Server (`/api/ce`):** Objekt-Schreiben in LIVE nur mit Freigabe, solange LIVE nicht nachweislich im Objektmodus ist (Dokument stark gelesen). Ein bereits umgestelltes LIVE bleibt auch ohne Freigabe vollständig bearbeitbar – dieselbe Regel wie `/api/data`. Authentifizierung, Konflikt- und Restore-Sperren unverändert. `action=status` meldet `liveObjects`.
- **App:** Die Umstellungs-Schaltfläche erscheint in LIVE nur bei gemeldeter Freigabe, mit Eingabe „LIVE UMSTELLEN“. Ablauf danach wie in TEST: Sicherung „Vor Speicherumstellung“, Objekte, Prüfung, Dokument. Ohne Freigabe sieht LIVE genau aus wie bisher.
- **Aktivierungsschritte (jeweils mit gesonderter Freigabe):**
  1. LIVE-Bestand prüfen.
  2. Manuelle LIVE-Sicherung anlegen und prüfen.
  3. Ältere Produktions-Deploys (Gruppe C) bewerten bzw. löschen.
  4. In Netlify `CE_OBJECTS_LIVE=1` für den Kontext *Production* setzen und Production neu deployen (Umgebungsvariablen gelten erst ab dem nächsten Deploy).
  5. In der App umstellen.
  6. Kontrolle wie in TEST: IDs, Prüfsummen, Index, Kreativgedächtnis, Objektliste, v2-Sicherung.
- **Rückweg:**
  1. „Zurück zur eingebetteten Speicherung“.
  2. `CE_OBJECTS_LIVE` entfernen und neu deployen.
  3. Notfalls die Sicherung von vor der Aktivierung über die LIVE-Wiederherstellung einspielen (bestehende Schutzregeln, eigener Schalter).

## Bereinigung älterer Deploys (17.–18.12.2026)
- Gelöscht über die Netlify-Oberfläche (API-DELETE liefert mit persönlichem Token 401), je Deploy geprüft: ID, Projekt `joga-content`
  (nicht `joga-content-lab-studio`), Commit, Kontext, nicht veröffentlicht. Protokolle `loeschprotokoll_{A,B,C}_ui.json`.
  - **Gruppe B:** 57 Deploys (31 Previews PR #1–#23, 26 Produktions-Deploys vor P0).
  - **Gruppe A:** 80 Previews (PR #24–#48 und zwei frühe Stände von PR #49).
  - **Gruppe C:** 29 Produktions-Deploys: 25 Merges PR #24–#48 und 4 Produktions-Deploys aus dem September 2026
    (`206ab08`, `f8e65d4`, `0f8fbea`, `1b9979e`; je 2 Functions, schrieben gegen LIVE). Die vier September-Stände sind vorher als
    Deploy-Dateien und Quellcode lokal archiviert (6 ZIP-Dateien, geprüft). `6b113c31` (`c7355cf`) war ein übersprungener Deploy ohne
    Dateien und wurde nach gesonderter Prüfung einzeln gelöscht.
  - Insgesamt 166 Deploys. Geschützt und erhalten: Produktion `4d22511`, `7d951c1`, `bb9f6cc`, Previews #49 (`8b1663e`), #50, #51 (2).
- **Verifikation** mit `netlify_cleanup.mjs` 3.2/3.3 (nur lesend), je Gruppe „Alles wie erwartet“: Permalinks und Functions 404,
  nicht mehr in der Deploy-Liste, Preview-Adressen weg bzw. auf geschützten Deploy, Produktion 200, veröffentlichter Deploy unverändert,
  Abgleich mit der Freigabeliste. Netlify hält gelöschte Deploys als Datensatz vor: `GET /deploys/{id}` liefert 200 mit
  `state: "deleted"` (Diagnose 17.12.); 3.2 wertet das als gelöscht, jeder andere Status bleibt Fehler.

## Abschluss S1 – LIVE (19.12.2026)
- **Vorher:** LIVE Rev. 3 (gespeichert 18.12., 20:26), eingebettet, 0 Konzeptläufe, 326 Pieces, 0,63 MB. Manuelle Sicherung
  `manual/2026-12-19T16-25-27-646Z-3ece37` (Rev. 3), beim Anlegen und beim Download serverseitig geprüft. Referenz-Prüfsummen
  (SHA-256) aller 31 Datenbereiche des Dokuments erfasst.
- **Aktivierung:** Auto-Publishing gesperrt; `CE_OBJECTS_LIVE=1` nur im Kontext *Production* („All scopes“ – eine Beschränkung auf
  Functions ist im Personal-Tarif nicht verfügbar; gelesen wird die Variable nur in `data.mjs` und `ce.mjs`). Genau ein
  Produktions-Deploy `6b26b1f34634b55c92ba17fa` auf `main@4d22511` (geänderte Datei nur `build-info.mjs`, Zeitstempel `builtAt`),
  nach Prüfung manuell veröffentlicht. Die App bot danach die LIVE-Umstellung an (`liveObjects: true`).
- **Migration** 19.12.2026, 17:52: Bestätigung „LIVE UMSTELLEN“ durch Oliver. Sicherung „Vor Speicherumstellung“
  `backups/pre-migration/2026-12-19T16-52-19-644Z-8936c7.json` (Rev. 3, geprüft). Ergebnis Rev. 4, Speicherart Konzept-Objekte,
  0 Konzepte umgestellt (LIVE hatte keine).
- **Prüfung nach Neuladen (Serverstand Rev. 4):** alle 31 Datenbereiche prüfsummengleich, darunter 326 Content-Pieces,
  Stundenwerkstatt, Moves, Oli-Content, Kostenprotokoll. Neu nur `ceStore` (Modus `objects`), `labConceptIndex` (leer),
  `labConceptRefs` (leer). Index 0, Objekte 0, keine ausstehenden Synchronisationen. v2-Sicherung
  `manual/2026-12-19T16-53-50-296Z-d045f9` (Rev. 4, v2 mit 0 Konzept-Objekten, geprüft).
- **Regulärer Speichertest in LIVE (ohne KI, ohne Konzepte):** Abhaken einer Produktionsaufgabe im Objektmodus gespeichert und vom
  Server bestätigt (Rev. 5); Rücknahme versehentlich zunächst nicht gegriffen, danach im Piece-Editor korrigiert (Rev. 6).
  Nachweis: Gegenüber Rev. 4 weicht ausschließlich `updated` des Pieces `sf-wintersonnenwende` ab (`2026-12-01` → `2026-12-19`, von
  Oliver akzeptiert); mit dem alten Wert ergibt sich exakt die Prüfsumme von Rev. 4.
- **Nicht in LIVE geprüft:** Operationen mit Konzept-Objekten (Anlegen, Zwei-Schritt-Speichern, Konflikt, Index-Reparatur, Rückweg
  mit Objekten). Sie sind in TEST nachgewiesen (Abnahmen 13.–15.12., Browser-Tests `ce_storage.py`); in LIVE wurden bewusst keine
  künstlichen Konzepte erzeugt. Das erste echte LIVE-Konzept ist der erste Praxisfall.
- **Endstand:** LIVE Rev. 6, Objektmodus seit 19.12., 17:52. Abschließende v2-Sicherung `manual/2026-12-19T17-19-08-585Z-bbb210`
  (Rev. 6, geprüft). Auto-Publishing wieder an, veröffentlicht `6b26b1f3` (`main@4d22511`). `CE_OBJECTS_LIVE=1` bleibt dauerhaft
  für Production; `LIVE_RESTORE_ENABLED` bleibt aus. Netlify Personal, automatische Aufladung aus.
- **Rückweg (falls nötig):** zuerst in der App „Zurück zur eingebetteten Speicherung“, erst danach ggf. einen älteren Deploy
  veröffentlichen und `CE_OBJECTS_LIVE` entfernen; notfalls Wiederherstellung einer Sicherung (Live-Wiederherstellung gesondert
  freischalten). Ältere S1-Deploys ohne Schalter (`6b2153cf`, `7d951c1`, `bb9f6cc`) beschädigen keine Daten; in `7d951c1`/`bb9f6cc`
  lehnt `/api/ce` LIVE-Konzeptänderungen mit 403 ab.
