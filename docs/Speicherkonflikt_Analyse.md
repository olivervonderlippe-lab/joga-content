# Wiederkehrender Speicherkonflikt – Ursachenanalyse (08.12.2026)

## Befund
Der Konflikt im regulären Browser kam nach „Serverstand laden“ zurück, weil **ein zweiter, noch offener Tab** im alten Konfliktzustand seinen veralteten Stand erneut in die gemeinsame lokale Kopie (`joga_state_v2`) geschrieben hat.
- localStorage ist für alle Tabs derselben Domain gemeinsam. Jeder Tab hielt seinen eigenen Stand im Arbeitsspeicher.
- Sobald der veraltete Tab speicherte (Eingabe, Fokus, erneuter Versuch), schrieb er `pending: true` mit seiner alten Basis zurück.
- Beim nächsten Laden sah die App wieder einen ungespeicherten Stand mit fremder Basis und meldete erneut den Konflikt.

Nachgestellt im Browsertest (`tests/browser/tabs_regression.py`). Ohne Korrektur zeigte ein neu geöffneter Tab nach dem Auflösen wieder „Konflikt“. Die lokale Kopie enthielt dann `base: null, pending: true` mit dem Stand des veralteten Tabs.

## Antworten auf die Prüffragen
| Frage | Ergebnis |
|---|---|
| Setzt „Serverstand laden“ pending, Basis-ETag und Revision zurück? | Ja, im Test nachgewiesen. |
| Können ältere offene Tabs einen veralteten Stand zurückschreiben? | Ja, das war die Ursache. Jetzt behoben. |
| Lösen Start, Migration, Neuladen oder Deploy Speichervorgänge aus? | Laden, Neuladen und Navigation: nein (Test). Einzige Ausnahme: das Öffnen des LAB kann den Laufindex abgleichen und dadurch speichern. Ein Deploy speichert nichts. Er lädt die App nur neu, wenn der Tab neu geladen wird. |
| Welche Rolle spielt Revision 0? | Keine für die Erkennung. Konflikte werden über den ETag erkannt. Revision 0 heißt nur, dass das Dokument noch nie mit Revisionszähler geschrieben wurde. |
| Sind lokale Kopie, Sync-Meta und Server konsistent? | Nach der Korrektur ja: jede lokale Kopie trägt Schreiber-Tab, Stempel und Inhalts-Hash. Ein Tab darf nur überschreiben, was er zuletzt gesehen hat. |
| Exakt dieselben 9 Einträge und 2 Nutzungseinträge? | Offen. Dafür wird der Export von 10:05 benötigt. |

## Korrektur
- Die lokale Kopie trägt zusätzlich `writer` (Tab-Kennung), `stamp` und `hash`. Dazu kommt ein Meta-Schlüssel `joga_state_v2_meta` für die Benachrichtigung anderer Tabs.
- `mayWrite`: Ein Tab überschreibt die lokale Kopie nur, wenn sie von ihm selbst stammt, er ihren Stempel kennt, der Inhalt gleich ist oder kein ungespeicherter fremder Stand vorliegt.
- Andere Tabs reagieren auf Änderungen:
  - Gleicher Stand: nichts tun.
  - Beide ohne ungespeicherte Änderungen: den neuen Stand übernehmen.
  - Dieser Tab hat selbst ungespeicherte Änderungen: Hinweis „Tab veraltet“, keine weiteren Schreibvorgänge, mit Download des eigenen Arbeitsstands und „Tab neu laden“.
- Es wird nichts automatisch überschrieben, und die Konflikterkennung bleibt unverändert.

## Tests
- `tests/store_sync.test.js`: Schreibrecht zwischen Tabs, Stempel, Hash, Übergang von Kopien ohne Kennung.
- `tests/browser/tabs_regression.py` (11 Prüfungen), `tests/browser/pwsync.py` (42) und der Backup-Browsertest (17): alle bestanden.

## Offene Möglichkeit
Ein anderer Browser hat eine eigene lokale Kopie, z. B. der Browser, in dem der Konflikt zuvor aufgelöst wurde. Er kann denselben Konflikt unabhängig zeigen. Die Korrektur wirkt nur zwischen Tabs desselben Browsers. In einem anderen Browser bleibt es beim normalen Konfliktdialog, ohne stilles Überschreiben.
