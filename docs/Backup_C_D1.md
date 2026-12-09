# Backup und Wiederherstellung – Schritt C + D1

## Speicher
- Stores: `joga-backups` (Live) und `joga-backups-test` (Previews). Getrennt wird nach der serverseitigen Umgebungsregel, wie bei den Daten.
- Schlüssel: `backups/<art>/<name>.json`.
- Arten: `daily`, `monthly`, `manual`, `pre-restore`, `pre-seed`.
- Format `joga-backup` v1:
  - `id`, `kind`, `createdAt`, `env`, `app.commit`
  - `source` (ETag, Revision, Speicherzeit), `counts`, `bytes`
  - `checksum`: SHA-256 über `data`
  - `data`: das Dokument unverändert als Text
- Metadaten (höchstens 2 KB) nur für die Liste.

## Entstehung und Aufbewahrung
| Art | Wann | Aufbewahrung |
|---|---|---|
| Tagessicherung | ausgelöst vom ersten Speicherversuch des Tages (Europe/Berlin), noch vor dessen Schreiben, auch wenn dieser Versuch danach abgelehnt wird; gesichert ist der Stand vor der ersten erfolgreichen Änderung des Tages; `onlyIfNew` | 30 |
| Monatssicherung | mit der ersten Tagessicherung des Monats | 12 |
| Vor Live-Kopie | vor jeder Kopie aus Live in die Preview; Pflicht, sonst keine Kopie | 10 |
| Manuell | Knopf „Backup jetzt erstellen“ | bis zur Löschung |
| Vor Wiederherstellung | vor jeder Wiederherstellung; Pflicht, sonst keine Wiederherstellung | bis zur Löschung |

- Jede Sicherung wird nach dem Schreiben zurückgelesen und geprüft.
- Ältere Sicherungen werden erst danach entfernt, und nur bei Arten mit Aufbewahrungsregel.
- Ein Backup liest Dokument und ETag in einem Lesevorgang. Es ist damit immer ein konsistenter Stand.
- Scheitert die Tagessicherung, wird trotzdem gespeichert. Der Fehler steht in der Antwort und im Status (`status.json`), die App zeigt ihn an.
  - Der nächste Speichervorgang holt die Sicherung nach.
  - Sie enthält dann den Stand zum Zeitpunkt des Nachholens und ist im Feld `note` als „Nachgeholt“ gekennzeichnet.
- Inhalt, ETag und Revision einer Sicherung stammen aus einem Lesevorgang. In `source` sind sie eindeutig zugeordnet.
- Download: Ausgeliefert werden nur geprüfte Backups. Ein beschädigtes Backup ergibt 422 mit Fehlermeldung, aber keine Datei.

## Endpunkt `/api/backup`
| Aktion | Berechtigung |
|---|---|
| `list`, `create`, `download`, `check` | APP_PIN |
| `DELETE` (nur manual, pre-restore, pre-seed) | ADMIN_PIN |
| `restore` (nur Testumgebung, auf Live serverseitig 403) | ADMIN_PIN |

## Wiederherstellung (Testumgebung)
1. Prüfung durch den Server: Format, Version, Prüfsumme, Größe, Pflichtbereiche.
2. Prüfung in der App: Migration probehalber und Gegenüberstellung mit dem aktuellen Stand.
3. Bestätigung: Häkchen, WIEDERHERSTELLEN und die Admin-PIN.
4. Server:
   - Er prüft den Basisstand.
   - Er legt die Vorab-Sicherung an und prüft sie.
   - Er schreibt mit `onlyIfMatch`, mit neuer Revision.
5. Rückkehr zum vorherigen Stand: die Sicherung „Vor Wiederherstellung“ wiederherstellen.

## Versionskennung
- Jedes Backup enthält `app.commit`, `app.engineVersion`, `app.builtAt` und `app.deployId`.
- `COMMIT_REF` stellt Netlify nur beim Build bereit, nicht zur Laufzeit der Functions. Deshalb schreibt `build.js` die Kennung beim Netlify-Build in `netlify/lib/build-info.mjs`. Lokal bleibt sie leer.
- Die Deploy-ID kommt zur Laufzeit aus dem Functions-Kontext.

## Abschluss PR #38 (08.12.2026)
- Gemergt als Merge-Commit `50e0ef6` nach ausdrücklicher Freigabe.
- Produktion geprüft: Backup-Liste lädt. Live-Sicherung vom 08.12., 10:07 Uhr, unabhängig bestätigt: Format, Datenversion, SHA-256, acht Datenzähler, 658.805 Bytes, 326 Content-Pieces mit eindeutigen IDs, 31 Datenfelder, Commit `50e0ef6`, Engine `P1-d+876be5ec`, Umgebung LIVE. Ein Restore dieser Datei wurde nicht durchgeführt.
- Wiederherstellung auf Live bleibt serverseitig gesperrt (403 `live-restore-blocked`). D2 ist ein eigener Schritt.
- **Deploy-ID-Zuordnung nicht bestätigt:** Die Sicherung trägt die Deploy-ID `6b17bf98104a4a1ac55ada34`. Ohne Zugriff auf das Netlify-Konto und ohne GitHub-Deployment-Status lässt sich nicht nachweisen, dass diese ID der Production-Deploy von `50e0ef6` ist.
- Prüfweg in Netlify: Site → Deploys → Production-Deploy von `50e0ef6` öffnen; die ID steht in der Deploy-URL (`/deploys/<id>`). Stimmt sie mit der ID im Backup überein, ist die Zuordnung belegt.

## Engine-Version: Korrektur nach PR #41 (09.12.2026)
- **Regel:** Die Kennung `P1-d+<hash>` bildet nur generierungsrelevante Logik ab: `lab_lib`, `lab_core`, `lab_engine`, `lab-ai` und den Pipeline-Teil vor „Export der gespeicherten Läufe“. Herkunftsmarkierungen, Speicherfunktionen und Oberfläche gehören nicht dazu.
- **Was passiert ist:** PR #41 (E) hat die Herkunftsmarkierung `env: 'test'` in den Laufdatensatz innerhalb dieses Teils geschrieben. Die Kennung wurde dadurch `P1-d+fe52401f`, obwohl sich an der Generierung nichts geändert hat.
- **Korrektur (PR #44):** Die Markierung wird jetzt beim Speichern gesetzt, außerhalb des Engine-Teils. Der Engine-Teil ist wieder byte-gleich mit dem Stand von `50e0ef6`, die Kennung ist wieder `P1-d+876be5ec`.
- **Gleichwertigkeit:** `P1-d+fe52401f` und `P1-d+876be5ec` erzeugen identische Sequenzen. Bereits gespeicherte Läufe behalten ihre ursprüngliche Kennung. INSIGHTS zeigt im Engine-Filter „P1-d+fe52401f (technisch gleich P1-d+876be5ec)“ (`LABI.ENGINE_EQUIV`).
