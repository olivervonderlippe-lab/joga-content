# Schritt D2: Wiederherstellung auf Live

## Bedingungen (alle serverseitig geprüft)
1. **Schalter** `LIVE_RESTORE_ENABLED` in den Netlify-Umgebungsvariablen. Standard: nicht gesetzt = aus. Nur `true`, `1`, `on`, `ja` oder `yes` schalten ein.
2. **Keine Sperre.** „Sofort sperren“ in der App (Admin-PIN) wirkt sofort und ohne Deploy. Die Sperre hat Vorrang vor dem Schalter. Aufheben ist nur mit Admin-PIN möglich.
3. **Quelle:** nur Backups, die auf dem Live-Server liegen und als Live-Backup gekennzeichnet sind. Hochgeladene Dateien und Test-Backups werden auf Live abgelehnt. Die Preview erreicht keine Live-Backups und schreibt nur in den Teststand.
4. **Bestätigung:** Häkchen, Bestätigungswort `LIVE WIEDERHERSTELLEN` (prüft auch der Server) und Admin-PIN für genau diese Aktion. Die PIN wird nicht gespeichert.
5. **Prüfung:** Format, Formatversion, SHA-256-Prüfsumme, Größe, lesbares Dokument, Datenversion (`v`, höchstens 1), Pflichtbereiche. Die Übernahmefähigkeit (Migration) prüft die App vor der Vorschau.
6. **Vorschau:** neu hinzukommende, geänderte und entfallende Einträge je Bereich. Auf Live nur bei Status „gespeichert“, also nur gegenüber dem tatsächlichen Serverstand.
7. **Vorab-Sicherung** des aktuellen Live-Stands als „Vor Wiederherstellung“. Sie wird geschrieben, zurückgelesen und geprüft. Schlägt das fehl, wird nicht wiederhergestellt.
8. **Atomares Schreiben** auf den Basisstand der Vorschau (`onlyIfMatch`) mit neuer Revision. Hat sich der Server inzwischen geändert, gibt es 409 und nichts wird überschrieben.
9. **Protokoll** (`restore-log.json` im Backup-Speicher, 200 Einträge): jeder Versuch, auch abgelehnte, außerdem Sperren und Entsperren. Erfasst werden Zeit, Quelle, Ergebnis, Revision und ETag vorher und nachher, die Vorab-Sicherung und eine gekürzte IP-Kennung. Keine PIN, keine IP im Klartext.

## Rückgängig machen
Die Sicherung „Vor Wiederherstellung“ unter denselben Bedingungen wiederherstellen. Nach einer Wiederherstellung bietet der Dialog dafür „Rückgängig machen …“ an. Dabei entsteht wieder eine eigene Vorab-Sicherung.

## Andere geöffnete Browser und Geräte
- Sie arbeiten danach auf einem veralteten Stand. Ihr nächster Speicherversuch wird als Konflikt abgelehnt (ETag). Die dortige Eingabe bleibt erhalten und lässt sich herunterladen.
- Der Konfliktdialog weist auf die Wiederherstellung hin. Danach dort „Serverstand laden“ wählen.
- Tabs im selben Browser übernehmen den neuen Stand automatisch, sofern sie keine eigenen ungespeicherten Änderungen haben.

## Ablauf im Ernstfall
1. In Netlify `LIVE_RESTORE_ENABLED=true` setzen und neu deployen. Nur dann ist der Schalter wirksam.
2. In der App: Speicherstatus → Backups → Live-Backup wählen → Vorschau prüfen → Bestätigungswort und Admin-PIN eingeben.
3. Danach „Sofort sperren“ und die Variable wieder entfernen.

## Abschalten
- Sofort: „Sofort sperren“ in der App.
- Dauerhaft: Umgebungsvariable entfernen und neu deployen.

## Offene Entscheidung
Eine Live-Wiederherstellung aus einer **hochgeladenen Datei** ist bewusst nicht möglich. Der Server kann nicht nachweisen, dass eine Datei wirklich ein Live-Backup ist: Die Prüfsumme sichert nur den Inhalt, nicht die Herkunft. Wenn der Backup-Speicher selbst verloren ginge, bräuchte es dafür eine eigene Lösung, etwa eine Signatur der Backups.

## Tests
- `tests/live_restore.test.mjs`, 11 Tests: Schalter, Quelle, Bestätigung, Prüfung, Basisstand, Gleichzeitigkeit, Vorab-Sicherung, Sperre, Protokoll, Rückkehr, andere Browser, Live-Stand realer Größe isoliert im Teststand.
  - Produktive Daten liegen nicht im Repository. Pfad über `JOGA_LIVE_BACKUP` (Backup-Datei) oder `JOGA_LIVE_STATE`.
- `tests/browser/live_restore.py`, 17 Prüfungen, Live-Simulation über die Hauptadresse mit Production-Kontext.
- Regressionen: `backup_regression.py`, `tabs_regression.py`, `pwsync.py`.
