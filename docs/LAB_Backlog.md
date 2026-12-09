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
