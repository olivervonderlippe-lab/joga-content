# JOGA LAB – Produktivintegration, Feedback & INSIGHTS

## Datenmodell

| Ablage | Inhalt | Regel |
|---|---|---|
| `labEngineRuns` | volle Laufdetails | wie bisher, letzte 40 Läufe |
| `labRunIndex` (neu) | kompakte Zusammenfassung jedes abgeschlossenen Laufs: Version, Format, Modus, Status, Gültigkeit, Zielzeit, Reparaturen, Dosisanpassungen, Review/Revision, Laufzeit, Kosten, Sequenzkennung | bis 3.000 Läufe; historische Läufe werden beim Öffnen des LAB additiv nachgetragen |
| `labFeedback` (neu) | `{ runId: [Ereignis, …] }` – einzige Ablage für Bewertungen | nur anhängen; der letzte Eintrag je Ebene gilt, alle früheren sind die Historie |
| `labIdeas` | bestehende Ideen; Engine-Ideen tragen zusätzlich `runId`, `engineVersion`, `seq` | feste ID `idea-<runId>`, keine Doppelanlage, keine Bewertung in der Idee |
| `content` | bestehende Pieces; neue Engine-Pieces tragen zusätzlich `labRunId` | Status kommt aus dem Content-Plan |

Ereignis: `{ id, at, level: creative | practical | status, value, seq, seqKind: original | alternativ | angepasst, critique, note, actualSec, changedMoves, changedDoses, transitionIssues, items, basedOn }`.

## Sequenzversionen

- `seq` ist eine Kennung aus Bewegung, Variante, Seite, Dosis und Runden.
- **Kreative Brauchbarkeit** zählt nur Bewertungen der generierten finalen Sequenz (`original`).
- Bewertungen der anderen generierten Fassung (`alternativ`) oder einer angepassten Fassung bestätigen die generierte Sequenz nicht.
- Praktische Bewertungen unterscheiden „unverändert ausprobiert“ und „angepasste Fassung“. Bei einer in der Idee bearbeiteten Fassung wird die Bewegungsfolge mitgespeichert.

## Produktionsstatus (abgeleitet, keine doppelte Pflege)

Verknüpfung über `idea.runId`, `piece.src = 'lab:<ideaId>'` (bestand schon, deckt Trial-Varianten ab), `piece.labRunId` und `variantOf`.

`pieceId` allein reicht nicht: Es zeigt nur auf das erste Piece. Je Lauf zählt der höchste Stand aller verknüpften Pieces:

| Piece-Status | Abgeleiteter Status |
|---|---|
| Gepostet | Veröffentlicht |
| Gedreht / Geschnitten | Produziert |
| jedes andere Piece | Zur Produktion ausgewählt |
| ohne Piece, mit Idee | Als Idee gespeichert |
| ohne Piece und Idee | Generiert |

„Verworfen“ ist ein Statusereignis in `labFeedback` und lässt sich aufheben.

## Quoten

- Alle Quoten zeigen Zähler und Bezugsgröße.
- Auswahl-, Produktions- und Veröffentlichungsquote gehen je Lauf, nicht je Piece. Zusätzlich gibt es eine reife Basis: Läufe älter als 3 bzw. 14 Tage.
- Unbewertete Läufe sind nicht negativ.
- „Gültig, Zielzeit verfehlt“ wird getrennt ausgewiesen.
- Es gibt keine Gesamtnote.
- Unter 5 Läufen wird die kleine Fallzahl markiert.

## Kosten

- Das bisherige Kostenprotokoll `labUsage` (500 Einträge) enthielt die Kosten der neuen Pipeline nie.
- Die Pipeline-Kosten stehen je Lauf im Lauf und jetzt dauerhaft im Laufindex. INSIGHTS rechnet nur damit.
- KOSTEN zeigt sie zusätzlich in einer eigenen Zeile.
