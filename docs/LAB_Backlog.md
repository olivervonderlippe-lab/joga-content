# JOGA LAB – Backlog

## Fachlich geprüfte Körperbereiche in der Bewegungsbibliothek
- **Stand (06.12.2026):** Die Engine leitet Körperbereiche (Beine, Hüfte, Wirbelsäule, Schultern, Core) provisorisch aus Bewegungsname, JOGA-Name und Familie ab (`LABE.regionsOf`). Das ist eine dokumentierte Übergangslösung.
- **Verwendung:** ausschließlich als Qualitätshinweis („Abdeckung“) bei Daily Moves und Daily Stretch und zur Auswahl sinnvoller Ergänzungen bei verfehlter Zielzeit. Keine Ausschluss- oder harten Regeln.
- **Die aufrechte Oberkörpermobilisierung** ist nur ein kontextabhängiger Hinweis. Er erscheint nur, wenn die Sequenz Teile im Stand oder aufrechten Kniestand enthält. Reine Bodenroutinen sind ausdrücklich zulässig.
- **Offen:**
  - Feld `regions` je Bewegung (und Variante) in der Bibliothek ergänzen.
  - Die Werte fachlich prüfen und versioniert freigeben, wie bei den übrigen Freigaben.
  - Danach `regionsOf` auf die geprüften Daten umstellen. Die Namensableitung bleibt nur als Rückfall für ungeprüfte Bewegungen.

## Übergang Vorbeuge → breiter Stand
- Bleibt bewusst zweischrittig: Vorbeuge → Stand → breiter Stand. Keine Datenänderung (Entscheidung 06.12.2026).

## Content Engine: Befunde aus der Abnahme von PR #34 (06.12.2026)
Werden mit der Content Engine gelöst, nicht in PR #34.

| Befund | Wert | Ursache laut Code |
|---|---|---|
| Geplante Videodauer der Engine | 26 Sek. | `planVideo`: 2 Sek. Einstieg + Summe der Clips |
| Summe der Clips in der Idee | 24 Sek. | Die Idee zeigt nur die Clips, der Einstieg von 2 Sek. fehlt |
| Summe der Shots im Produktionsplan | 27 Sek. | `labToPiece` setzt `(x.clip \|\| 3)` |
| Clip mit 0 Sek. wird zum Shot mit 3 Sek. | – | Die Engine gibt der Gegenseite derselben Übung bewusst 0 Sek. (gemeinsamer Clip). Der Produktionsplan behandelt 0 als „fehlt“ |
| Benötigte Moves im Produktionsplan nicht zugeordnet | – | `labToPiece` füllt `moveIds` nicht. LAB-Bewegungen und Moves der Content-App sind getrennte Bibliotheken ohne Zuordnung |

Zu klären in der Content Engine:
- eine verbindliche Videozeit für Idee und Piece, inklusive Einstieg
- Clips mit 0 Sek. als gemeinsamen Shot übernehmen
- Zuordnung LAB-Bewegung → Move der Content-App, sonst ausdrücklich als „nicht zugeordnet“ kennzeichnen

## Technischer Backlog: Backup & Restore (offen, 09.12.2026)
**Wiederherstellung auf Live aus externen, authentifizierten Backup-Dateien bei vollständigem Verlust des Backup-Speichers.**
- **Heute:** Auf Live werden nur Backups wiederhergestellt, die auf dem Server liegen (D2). Hochgeladene Dateien lehnt der Server ab. Die SHA-256-Prüfsumme belegt den unveränderten Inhalt, aber nicht die Herkunft aus Live.
- **Lücke:** Gehen die Live-Backups im Netlify-Speicher selbst verloren, gibt es keinen freigegebenen Weg zurück, obwohl heruntergeladene Backup-Dateien vorhanden sind.
- **Zu klären:** wie eine Datei ihre Herkunft belegt, etwa durch eine serverseitige Signatur (HMAC mit eigenem Geheimnis) im Backup-Kopf. Außerdem: Umgang mit älteren Backups ohne Signatur, Ablauf im Notfall und Freigabe durch den Admin.
- Keine Umsetzung in D2 oder E.

Weitere bewusst zurückgestellte Punkte (Abschluss LAB 1.0, 09.12.2026):

| Punkt | Stand und Grund | Auslöser für die Umsetzung |
|---|---|---|
| Schritt B: LAB-Daten auslagern | Gemessen 0,63 MB, weit unter den Grenzen (5 MB Browser, 6 MB Übertragung). Der Größenwächter warnt rechtzeitig. | Warnung des Größenwächters oder deutlich mehr LAB-Läufe |
| Erste echte Live-Wiederherstellung | Nur in der Live-Simulation und isoliert im Teststand getestet. Auf Live wurde bewusst nie wiederhergestellt. | Ernstfall, oder eine geplante Übung mit Freigabe |
| Deploy-ID-Zuordnung | `6b17bf98104a4a1ac55ada34` ist ohne Netlify-Zugang nicht dem Production-Deploy zugeordnet. | Kurzprüfung in Netlify unter Deploys |
| Schalter braucht einen Deploy | `LIVE_RESTORE_ENABLED` wirkt erst nach einem Deploy. Sofort wirkt nur die Sperre. | nur bei Bedarf schnelleren Einschaltens |
| Protokoll ohne Atomarität | Das Wiederherstellungsprotokoll wird gelesen und neu geschrieben. Zwei gleichzeitige Einträge könnten einen überschreiben. Die Wiederherstellung selbst ist atomar. | Mehrere Admins, die parallel arbeiten |
| Browserübergreifend keine Synchronisation | Ungespeicherte Änderungen liegen nur im jeweiligen Browser. Ein Browserwechsel kann deshalb einen Konflikt auslösen, aber keinen Datenverlust. Entschieden: keine zusätzliche Architektur. | Nur bei häufigen Konflikten im Alltag |
| Tabs mit altem Code nach einem Deploy | Sie können die lokale Kopie einmal zurückschreiben. Der neue Code zeigt dann den Konfliktdialog, nichts geht verloren. | – (Empfehlung: nach Deploys alte Tabs neu laden) |
| Offener lokaler Konflikt vom 08.12. | Der Feldvergleich des Konfliktexports von 10:05 steht aus. | Upload des Exports |
| Herkunftsmarkierung für Pieces | Pieces, die in der Testumgebung aus LAB-Läufen entstehen, werden beim Anlegen nicht als Test markiert. Erst bei einer Neubefüllung, falls ausgewählt. Kein Einfluss auf Live. | Falls Test-Pieces in Auswertungen relevant werden |
| Kostenprotokoll in der Testumgebung | `labUsage` und `labLog` kommen bei einer Neubefüllung aus Live, Testeinträge entfallen. | Falls Testkosten nachvollzogen werden sollen |
| Speicherkontingent | Backup-Größen stehen in der Liste. Es gibt keine automatische Warnung bei Netlify-Kontingenten. Etwa 26 MB bei 0,63 MB je Backup. | Starkes Wachstum der Backups |
| Browsertests nicht in CI | Die Playwright-Tests laufen lokal. `npm test` deckt Unit und Integration ab. | Einrichtung einer CI mit Browser |

## Technischer Backlog: LAB-Tests (offen, 09.12.2026)
| Punkt | Stand und Grund | Ziel |
|---|---|---|
| Automatischer Test der Herkunftsmarkierung beim Speichern | Seit PR #44 wird `env: 'test'` beim Speichern eines Laufs gesetzt, außerhalb des Engine-Teils. Geprüft per Code-Review und Build-Kennung. Ein Browsertest bräuchte heute einen echten KI-Lauf. | Simulierter Lauf ohne echten KI-Aufruf, zum Beispiel ein Test-Stub für `/api/lab-ai` im lokalen Testserver: Lauf in der Testumgebung starten, gespeicherten Lauf und Index auf `env: 'test'` prüfen, Engine-Version unverändert. Kein Merge-Blocker. |

## Movement Engine: Qualitätsbefunde aus der praktischen Abnahme von PR 1b (10.12.2026)
Drei Läufe in der Preview mit Movement-Version P1-d+e20ae801 (lp-ve2jo0a, lp-ru850cc, lp-mx6rw4a). Werden nicht in PR 1b behoben.
Die kreative und choreografische Weiterentwicklung der Movement Engine ist eine eigene Aufgabe.

| Befund | Lauf | Wert | Anmerkung |
|---|---|---|---|
| Mini Flow: erhebliche Zeitabweichung | lp-ve2jo0a | Ziel 45 Sek., Ist 64 Sek. (+42 %, Korridor ±8 %) | Zweiter Entwurf und Revision erreichen ebenfalls 64 Sek. Bestand schon vor PR 1b (Mini Flow vom 10.12., 09:19). |
| Mini Flow: unklare Funktion der Hüftbeuger-Dehnung | lp-ve2jo0a | 3 Sek. je Seite gehalten | Als gehaltene Station kaum wirksam, als Durchgangsposition nicht ausgewiesen (Review: „kaum spürbar“). |
| Daily Stretch: teilweise anspruchsvolle Positionswechsel | lp-ru850cc | Rolle aus der Rückenlage zum Sitz, Aufrichten aus der Hocke | Vom Review benannt. |
| Daily Moves: hoher statischer Anteil | lp-mx6rw4a | 150 von 259 Sek. gehalten (≈ 58 %): Loaded Beast 30 Sek., Tiefe Hocke 60 Sek., Horse Stance 60 Sek. | Daily Moves ist überwiegend dynamisch definiert. |

## Content Engine: kreative Bandbreite (verbindliche Entwicklungsaufgabe aus der Endabnahme von PR #48, 13.12.2026)
**Produktionsökonomie ist keine kreative Stilvorgabe.**

Die Endabnahme zeigt eine zu starke Konzentration auf statische Kamera, Originalton, keine Musik, stille Bewegung und einen einzelnen
trockenen Satz. Einzelne Konzepte überzeugen, in ihrer Gesamtheit entsteht ein wiederkehrendes Muster.

- Menschliche Nahbarkeit, Solo-Produktion und geringer Aufwand dürfen nicht automatisch zu einer reduzierten Inszenierung führen.
- Musikalische Choreografien, visueller Humor, Rhythmus, spielerische Inszenierungen, Interaktion, Mini-Sketches, Experimente,
  überraschende Perspektiven und reine Bewegungsfaszination bleiben gleichberechtigte kreative Möglichkeiten.
- Keine verpflichtenden Stilquoten, keine künstliche Zufallsauswahl, keine neuen starren Kreativschablonen.
- Das Creative Review muss stärker unterscheiden zwischen einer eigenständigen Idee, einer dramaturgisch überzeugenden Idee und einem
  tatsächlich interessanten Zuschauererlebnis.
- Umsetzung später auf Grundlage praktischer Nutzung und gezielter Qualitätsentwicklung; in PR #48 keine Prompt-Überarbeitung und
  keine zusätzlichen KI-Tests.

## Content Engine: Speicherarchitektur (nach Abschluss von PR #48 vorzubereiten)
Eigenständige Architekturentscheidung, nicht Teil von PR #48. Gemessen in der Endabnahme: 886,9 KB Konzeptläufe, davon 464,1 KB
Ausarbeitungen (13 Ausarbeitungen, 12 Versionen) im 6-MB-Datenbestand; Auftragsdatensätze mit Rohantworten getrennt, unbegrenzt
aufbewahrt, nicht im Backup (Schätzung rund 20 KB je Aufruf). Zu entscheiden: Auslagerung vollständiger Ausarbeitungen, Reviews und
Versionshistorien; dauerhafter kompakter Index; unveränderliche Movement-Snapshots; ausgewählte, gespeicherte und produktionsrelevante
Konzepte; getrennt gespeicherte Rohantworten; Aufbewahrungsregeln; Backup und Restore; TEST-/LIVE-Trennung; Migration und
Rückwärtskompatibilität; Ladezeiten und Synchronisation. Keine automatische Löschung relevanter Konzepte oder Versionen.

