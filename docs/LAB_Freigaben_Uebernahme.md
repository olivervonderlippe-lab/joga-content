# JOGA LAB – Sicherung und Übernahme fachlicher Freigaben (Stand 03.12.2026)

Gewählter Weg: **B (Export/Import als Datei), erweitert.** Weg A hätte einen Lesezugriff der Live-Umgebung auf den Testspeicher gebraucht und damit die Trennung aufgeweicht. B kommt ohne jeden Serverweg zwischen Test und Live aus.

## Was übertragen wird
Nur Prüfstände: Bewegungen, Varianten (`id#variante`), JOGA-Namen (`alias:`), Kombinationen (`combo:`), Übergänge (`A>B` inkl. korrigierter Texte, Qualität, Dauer), Atem-Planungswerte. Keine Ideen, Produktionen, Content-Einträge oder sonstigen Testdaten.

## Ablauf
1. **Preview:** BEWEGUNGEN PRÜFEN → FREIGABEN SICHERN → „Freigaben exportieren“. Datei `joga-lab-freigaben-test-<Zeit>.json` (Schema 1). Jeder Eintrag mit stabiler ID, Datensatzversion und Fingerabdruck der fachlichen Daten.
2. **Merge** (erst nach deiner Freigabe).
3. **Live:** FREIGABEN SICHERN → „Freigaben importieren …“ → Datei wählen → **Vorschau**:
   - *wird übernommen*: in Live noch kein Prüfstand
   - *bereits gleich*
   - *Konflikt*: Live hat einen anderen Prüfstand. Wird nur übernommen, wenn du ihn einzeln ankreuzt.
   - *seit Prüfung geändert*: Version oder Fingerabdruck weicht ab, oder die Freigabe galt einer älteren Version. Wird **nicht** übernommen, bleibt offen.
   - *unbekannt*: wird übersprungen
4. „Sichern und übernehmen“: Vorher lädt die App eine Sicherung der Live-Prüfstände herunter und speichert sie zusätzlich in der App (letzte 3). Gelöscht wird nichts.
5. **Ergebnisprotokoll** wird angezeigt und gespeichert (letzte 10). Jede Sicherung lässt sich herunterladen oder wiederherstellen.

## Live-Daten in die Testumgebung kopieren
„Live-Daten kopieren“ ersetzt jetzt nur die übrigen Testdaten. Prüfstände, Korrekturen, Übergänge, Atemwerte, Sicherungen und Protokolle der Testumgebung bleiben erhalten. Wo Live einen anderen Stand hat, gilt der Teststand, und die App listet diese Einträge auf (keine stille Überschreibung). Live wird dabei nur gelesen.

## Grenzen
- Die Übernahme ist ein bewusster Handgriff von dir, nicht automatisch.
- Der Fingerabdruck erkennt jede Änderung an Ausführung, Positionen, Dosis, Belastung, Zuständen und Varianten. Reine Anzeigetexte außerhalb dieser Felder (z. B. Notizen) lösen keinen Konflikt aus.
