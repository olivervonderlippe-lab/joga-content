# Backup & Restore – Abschluss für JOGA LAB 1.0 (09.12.2026)

Der Entwicklungsblock ist abgeschlossen. Dieses Dokument fasst den Stand zusammen. Details stehen in den Einzeldokumenten:
- `Speicher_Schritt_A.md`
- `Backup_C_D1.md`
- `Speicherkonflikt_Analyse.md`
- `Backup_D2_Live_Restore.md`
- `Backup_E_Neubefuellung.md`

## Umgesetzte Schritte
| Schritt | PR | Inhalt |
|---|---|---|
| A Speicherabsicherung | #36 | Lokale Kopie mit Fehlerbehandlung, Größenwächter, ETag-Schutz gegen Überschreiben, Konfliktdialog, APP_PIN/ADMIN_PIN, Sperre nach Fehlversuchen |
| C + D1 Backup | #38 | Server-Backups (Tag 30, Monat 12, vor Live-Kopie 10, manuell und vor Wiederherstellung unbegrenzt), Prüfsumme, Download nur geprüfter Backups, Wiederherstellung in der Testumgebung |
| Tab-Abgleich | #39 | Veraltete Tabs schreiben keinen alten Stand zurück; gleichzeitiges Speichern, Tabs mit altem Code |
| D2 Live-Wiederherstellung | #40 | Schalter (Standard aus), sofortige Sperre, nur Live-Backups, Bestätigungswort, Pflicht-Vorab-Sicherung, CAS, Protokoll, Rückgängig |
| E Neubefüllung | #41 | Auswahl und Vorschau, Erhalt von Testläufen und -bewertungen, Herkunft, INSIGHTS-Filter, Rückgängig |
| B Auslagerung LAB-Daten | – | zurückgestellt (siehe Backlog) |

## Datenschutz gegen Verlust: wie es zusammenwirkt
1. **Speichern:** nur auf dem bekannten Serverstand (ETag, `onlyIfMatch`). Ein veralteter Browser, Tab oder ein anderes Gerät bekommt einen Konflikt; nichts wird still überschrieben.
2. **Lokal:** Ungespeicherte Änderungen bleiben im Browser und überleben das Neuladen. Sie lassen sich jederzeit als Arbeitsstand herunterladen.
3. **Täglich:** Vor der ersten Änderung des Tages entsteht eine Sicherung, dazu monatlich eine.
4. **Vor jedem Eingriff:** Vor einer Wiederherstellung oder einer Live-Kopie in die Testumgebung entsteht eine geprüfte Sicherung. Scheitert sie, findet der Eingriff nicht statt.
5. **Wiederherstellen:**
   - In der Testumgebung jederzeit möglich.
   - Auf Live nur mit Schalter, ohne Sperre, aus einem Live-Backup, mit Bestätigungswort und Admin-PIN.
   - Jede Wiederherstellung lässt sich über die Vorab-Sicherung rückgängig machen.

## Betriebsstand Live
- **Live-Wiederherstellung:** ausgeschaltet. `LIVE_RESTORE_ENABLED` ist nicht gesetzt, und ohne diesen Wert lehnt der Server jede Live-Wiederherstellung ab (403, protokolliert). Prüfbar in der App unter Speicherstatus → Backups: „Live-Wiederherstellung: aus“.
- **Ernstfall:** Schalter setzen und neu deployen, wiederherstellen, danach „Sofort sperren“ und Schalter entfernen (`Backup_D2_Live_Restore.md`).
- **Geprüfte Live-Sicherung:** Die Sicherung vom 08.12.2026, 10:07 Uhr, wurde unabhängig geprüft. Am 09.12. wurde sie automatisiert isoliert im Teststand wiederhergestellt: byte-genau, alle 31 Bereiche identisch.
- Auf Live wurde keine Wiederherstellung durchgeführt.

## Tests
- **Unit:** `npm test`, 12 Suiten, darunter `backup.test.mjs`, `live_restore.test.mjs`, `preview_seed.test.mjs`, `store_sync.test.js` und `data_env.test.mjs`.
- **Browser:** `tests/browser/` mit Playwright und `syncserver.mjs`, der echte Functions über einen Speicher im Arbeitsspeicher bedient.
  - `pwsync.py` 42, `tabs_regression.py` 23, `backup_regression.py` 17, `live_restore.py` 17, `preview_seed.py` 9.
  - `real_backup_restore.py` läuft mit echtem Backup über `JOGA_LIVE_BACKUP`.
- Produktive Daten liegen nicht im Repository. Tests mit echten Daten bekommen den Dateipfad über Umgebungsvariablen.

## Bewusst zurückgestellt
Siehe `LAB_Backlog.md`, Abschnitt „Technischer Backlog: Backup & Restore“.
