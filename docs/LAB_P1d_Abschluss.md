# JOGA LAB – P1-d Choreografie-Engine: Abschluss (06.12.2026)

## PRs
- **#30:** Engine-Kern (Stufen A/B/C, Bausteine, Anschluss, Bewertung)
- **#31:** Leitidee und Sequenzstufe (neue Pipeline neben dem bisherigen Generator)
- **#32:** Bausteinmenü-Ausgleich, Teilsequenzen, bewegungsbasierte Leitidee mit Katalog, Review und eine gezielte Revision, einheitliches Zeitmodell, Zielzeit-Logik, Abdeckung, Regressionstests mit den echten Läufen vom 04. und 06.12.

## Produktiver Stand
- Die neue Pipeline liegt im LAB unter „Bewegungen prüfen → ENGINE → Neue Pipeline testen“.
- Der bisherige Generator bleibt als Rückfalloption unverändert.
- Jeder Lauf protokolliert:
  - Stufen mit Dauer, Token und Kosten
  - Leitidee, Katalog, Menü
  - Entwurf und Review, ggf. Revision mit Review
  - Auswahl und Einstufung
  - Zeitabweichung, Reparaturen, Dosisänderungen und Feldkorrekturen
- Export: JSON über „Läufe exportieren“.
- Daten (Ideen, Freigaben, Bibliothek, Läufe) bleiben erhalten. Preview und Produktion bleiben getrennt.

## Bekannte Einschränkungen
- Körperbereiche sind provisorisch abgeleitet (siehe LAB_Backlog.md).
- Mini Flows werden bei verfehlter Zielzeit nicht automatisch gekürzt. Die Abweichung wird gekennzeichnet.
- Kosten und Laufzeit sind nach den Korrekturen vom 06.12. noch nicht mit echten Läufen bestätigt.
