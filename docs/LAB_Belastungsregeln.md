# JOGA LAB – Belastungsbewertung: aktuelle Grenzwerte und Regeln

Stand 02.12.2026, PR #27. **Fachlich nicht freigegeben.** Die Werte sind interne Orientierungshilfen, keine medizinisch validierte Skala.

## Grundwerte
- Belastung je Bewegung von 0 bis 5 in vier Bereichen: Handgelenke (h), Knie (k), Schultern (s), Wirbelsäule (r). Rumpf ist nicht erfasst.
- Die Werte sind überwiegend von Claude abgeleitet (gelb) und bleiben als relative Grundwerte erhalten. Keine Neubewertung in diesem Schritt.
- Varianten haben eigene Werte (z. B. Chaturanga Knie am Boden h2/k1/s2/r0, voll h3/k0/s3/r1). Bewertet wird immer die im Ablauf gewählte Variante.

## Dauer
- Gezählt wird die Bewegungszeit inklusive Seitenwechsel. Übergänge zählen nicht.
- Wiederholungen werden über Sekunden je Wiederholung in Zeit umgerechnet, Atemzüge über den Atemzyklus (Standard 5 Sek.).

## Regeln (je Körperbereich, Code: `validate` in src/lab_core.js)
| Regel | Bedingung | Ergebnis |
|---|---|---|
| Strecke | aufeinanderfolgende Bewegungen mit Belastung ≥ 3 im selben Bereich, mindestens 2 Bewegungen | wird **einmal** bewertet |
| Belastungsdosis | Summe (Belastung × Sekunden) / 60, z. B. 45 Sek. bei 4/5 = 3 | – |
| Prüfbedürftig | Dosis ≥ 3 **oder** Dauer ≥ 60 Sek. | gelb |
| Nicht zulässig | alle Bewegungen der Strecke ≥ 4 **und** Dauer ≥ 60 Sek. | rot |
| Level „einfach“ | jede einzelne Bewegung mit Belastung ≥ 4 | gelb, mit Alternative, falls hinterlegt |
| Entlastung | eine Strecke endet mit der ersten Bewegung unter 3, unabhängig von deren Dauer | – |
| Zusammenfassen | identische Hinweise werden einmal angezeigt, mit Anzahl „(n×)“ | – |

## Bekannte Lücken
1. Eine einzelne lange Belastung (z. B. 90 Sek. Plank) wird ab Level „mittel“ nicht erkannt.
2. Entlastung zählt schon ab einer Bewegung, auch bei wenigen Sekunden.
3. Alle Bereiche haben dieselben Grenzwerte; für Handgelenke wären strengere Werte wahrscheinlich sinnvoll.
4. Kumulierte Belastung über einen ganzen Abschnitt mit Unterbrechungen wird nicht addiert.
5. Rumpf fehlt als Bereich.

Vorschlag (nicht umgesetzt, wartet auf Entscheidung): Grenzwerte je Bereich, Regel für einzelne lange Belastung, Entlastung erst ab ca. 15 Sek. mit Belastung ≤ 1, Rumpf als fünfter Bereich.
