# Wiederkehrender Speicherkonflikt – Ursachenanalyse (08.12.2026)

## Zwei Ursachen auseinanderhalten
1. **Nachgewiesener Tab-Fehler (behoben in PR #39):** Ein offener Tab im alten Konfliktzustand konnte nach der Auflösung den alten Stand in die lokale Kopie zurückschreiben.
2. **Wahrscheinliche Ursache des konkreten Konflikts vom 08.12.:** Wechsel zwischen Safari und dem ChatGPT-Browser. Jeder Browser hat seine eigene lokale Kopie. Wird in Browser A gespeichert, während Browser B eine Kopie mit ungespeicherten Änderungen auf einem älteren Serverstand hat, zeigt B beim nächsten Laden zu Recht den Konflikt. Das ist das vorgesehene Verhalten, kein Fehler. Welche der beiden Ursachen zutraf, lässt sich erst am Export von 10:05 belegen (Basis-ETag, Zeitpunkt, Inhalt der 9 Einträge).

## Tab-Fehler im Einzelnen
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

## Browserübergreifend (Safari, ChatGPT-Browser, weitere Geräte)
Die vorhandene ETag-Logik reicht aus, eine zusätzliche Synchronisationsarchitektur ist nicht nötig:
- Der Server liest den Stand stark konsistent (kein Edge-Cache) und schreibt nur mit `onlyIfMatch` auf den Basis-ETag des Browsers. Das ist atomar, auch bei gleichzeitigen Anfragen. Ohne Basis-ETag wird abgelehnt (428).
- Ein Browser mit veraltetem Stand bekommt immer den Konflikt (409). Seine Änderungen bleiben lokal erhalten und lassen sich herunterladen. Überschreiben ist nur bewusst nach Gegenüberstellung möglich.
- Grenze: Ungespeicherte Änderungen eines Browsers liegen nur in diesem Browser. Der andere Browser sieht sie nicht, bis sie gespeichert sind. Das ist kein Datenverlust, erklärt aber, warum der Konflikt nach einem Browserwechsel auftaucht.
- Belegt durch `pwsync.py` (Fälle 7 bis 10 und 14) und `tabs_regression.py` (zwei Geräte gleichzeitig).

## Abdeckung der Prüffälle (Browsertest `tabs_regression.py`, 23 Prüfungen)
| Fall | Ergebnis |
|---|---|
| Alter Tab wird nach Auflösung wieder aktiv (Fokus, Sichtbarkeit, online, Eingabe) | Schreibt weder lokal noch auf den Server; Eingabe → „Tab veraltet“ mit Download. |
| Zwei Tabs speichern nahezu gleichzeitig (Server verzögert) | Genau ein Stand gespeichert, der andere Tab veraltet, Eingabe herunterladbar. Vorher wurden beide Tabs als veraltet markiert; korrigiert. |
| Zwei Geräte speichern gleichzeitig | Einer gespeichert, der andere Konflikt, nichts überschrieben. |
| Veralteter Tab mit erhaltenswerten Änderungen | Eingabe bleibt im Tab sichtbar und ist im Download enthalten. |
| Tab mit altem JavaScript (vor dem Deploy geöffnet) | Neuer Code überschreibt dessen Stand nicht still, zeigt Konflikt oder „Tab veraltet“, Eingaben bleiben herunterladbar. Grenze: Der alte Code selbst kann nicht mehr korrigiert werden. Er kann die lokale Kopie noch einmal zurückschreiben; der neue Code zeigt dann den Konfliktdialog. Empfehlung nach dem Deploy: alte Tabs einmal neu laden. |

Beim Test mit altem Code gefunden und behoben: Die Tab-Kennung (`joga_state_v2_meta`) wurde auch dann verwendet, wenn der alte Code die Kopie danach ohne Kennung geschrieben hatte. Die Kennung gilt jetzt nur, wenn die Kopie sie trägt. Außerdem sind Stempel jetzt auch bei zwei Schreibvorgängen in derselben Millisekunde eindeutig.
