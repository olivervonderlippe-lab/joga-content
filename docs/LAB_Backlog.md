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
