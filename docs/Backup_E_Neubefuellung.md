# Schritt E: Neubefüllung der Testumgebung aus Live

„Live-Daten kopieren …“ in der Testumgebung öffnet die Auswahl mit Vorschau. Live wird dabei nur gelesen.

| Bereich | Standard | Regel |
|---|---|---|
| Freigaben und Prüfstände | an | Bei Abweichung gilt der Teststand. Abweichungen werden gemeldet, nicht still übernommen. |
| Laufindex | an | Vereinigung über die Lauf-ID |
| Bewertungen | an | Je Lauf Vereinigung über die Ereignis-ID. Keine Bewertung geht verloren, keine wird verändert. |
| Volle Laufdetails | an | Vereinigung, die neuesten 40 aus beiden Beständen |
| Testideen | aus | nur auf ausdrücklichen Wunsch |
| Test-Pieces | aus | nur auf ausdrücklichen Wunsch |

- **Keine Duplikate:** Gleiche IDs werden nie doppelt übernommen. Bei gleicher ID gilt der Live-Eintrag, außer bei Freigaben.
- **Herkunft:** Einträge, die nur im Teststand existieren, tragen `env: 'test'`. Neue Läufe und Bewertungen in der Testumgebung werden beim Anlegen so markiert. Der Teststand vermerkt jede Neubefüllung in `labSeed`: Zeitpunkt, Live-Stand, Auswahl, Ergebnis und Sicherung (die letzten 10).
- **INSIGHTS:** Gibt es Testdaten, zeigt INSIGHTS standardmäßig „nur Live-Läufe“. Testläufe und Testbewertungen, auch Testbewertungen von Live-Läufen, zählen dann nicht mit. Der Filter „auch Testläufe“ nimmt sie hinzu. Live-INSIGHTS enthält nie Testdaten, weil Testdaten nicht nach Live gelangen.
- **Vorschau:** je Bereich, was aus Live kommt, was aus dem Teststand bleibt und was entfällt. Dazu die abweichenden Freigaben.
- **Sicherung:** Vorher legt der Server zwingend die geprüfte Sicherung „Vor Live-Kopie“ an. Scheitert sie, wird nicht kopiert.
- **Atomar:** nur auf dem Basisstand, den der Browser kennt. Sonst 409, nichts überschrieben.
- **Rückgängig:** Nach dem Kopieren führt „Rückgängig machen …“ zur Wiederherstellung dieser Sicherung, mit Prüfung, Bestätigung und Admin-PIN.

## Tests
- `tests/preview_seed.test.mjs` (7)
- INSIGHTS-Herkunft in `tests/lab_insights.test.js`
- `tests/browser/preview_seed.py` (9)
- Regressionen: Backup, Sync, Tabs, Live-Restore
