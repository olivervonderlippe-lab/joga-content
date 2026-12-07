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
| Tagessicherung | beim ersten Speichern eines Tages (Europe/Berlin), bisheriger Stand, `onlyIfNew` | 30 |
| Monatssicherung | mit der ersten Tagessicherung des Monats | 12 |
| Vor Live-Kopie | vor jeder Kopie aus Live in die Preview; Pflicht, sonst keine Kopie | 10 |
| Manuell | Knopf „Backup jetzt erstellen“ | bis zur Löschung |
| Vor Wiederherstellung | vor jeder Wiederherstellung; Pflicht, sonst keine Wiederherstellung | bis zur Löschung |

- Jede Sicherung wird nach dem Schreiben zurückgelesen und geprüft.
- Ältere Sicherungen werden erst danach entfernt, und nur bei Arten mit Aufbewahrungsregel.
- Ein Backup liest Dokument und ETag in einem Lesevorgang. Es ist damit immer ein konsistenter Stand.
- Scheitert die Tagessicherung, wird trotzdem gespeichert. Der Fehler steht in der Antwort und im Status (`status.json`), die App zeigt ihn an.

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
