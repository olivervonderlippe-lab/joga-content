# JOGA LAB – Bewegungsbibliothek: Lücken für Mini Flows

Stand: 02.12.2026, PR „P1-b/c“. Auswertung der Daten in `src/lab_core.js`, nur Bewegungen mit Priorität 1–2, also der Teil, den der Generator nutzt. **Dieses Dokument schlägt nichts zur Übernahme vor. Ergänzungen erst nach Olivers Freigabe.**

## Befund in Zahlen

| | Anzahl |
|---|---|
| Bewegungen mit Priorität 1–2 | 129 |
| davon für Mini Flow vorgesehen | 92 |
| … gehalten (hold) | **68** |
| … dynamisch (dyn) | 12 |
| … fließend (flow) | 12 |
| Mini-Flow-Bewegungen in Rückenlage | 22 |
| je 1 Eintrag: Down Dog, Warrior I, Warrior II, Triangle, Taube, Upward Dog, Fersensitz | |
| Bewegungen, die selbst die Position wechseln (Verbindungselemente) | 5 (Under Switch, Vierfüßler → Rücken rollen, Vorwärtsrolle, Rückwärtsrolle, Knie-Acht) |
| Pilates-Matten-Bewegungen | praktisch keine |

**Folge:** Drei Viertel des Mini-Flow-Materials sind Haltungen, und viele davon liegen am Boden. Das erklärt, warum der Test-Flow nur aus statischen Dehnungen bestand. Ein Mini Flow lebt aber von Bewegung **zwischen** den Positionen, und genau dieses Material fehlt.

## Was fehlt, nach Nutzen für Flows

**1. Verbindungselemente (höchster Nutzen).** Diese Bewegungen *sind* Übergänge, statt welche zu benötigen:
- Vinyasa-Kern: Plank → Chaturanga/Knie ab → Upward Dog/Kobra → Down Dog
- Step-through: Down Dog → Fuß nach vorn → Ausfallschritt, und zurück
- Rollen: Rückenlage ↔ Sitz (Rolling like a ball), Sitz → Hocke → Stand
- Animal Flow: Crab Reach, Side Kick Through (vorhanden, aber nur Flow, Level hoch), Ape Reach
- Kniestand ↔ Stand über den halben Kniestand

**2. Stehende Varianten mit Seitenlogik.** Damit werden gespiegelte Blöcke (MIRROR) möglich:
- Ausfallschritt mit Rotation, Ausfallschritt mit Armen hoch (Crescent)
- Reverse Warrior, Extended Side Angle
- Pyramid, Standing Split

**3. Dynamische Varianten vorhandener Haltungen.** Gleiche Position, aber Bewegung statt Halten:
- Warrior II ↔ Reverse Warrior im Atemrhythmus
- Down Dog mit Fersentreten, Down Dog ↔ Plank als Welle
- Cat-Cow im Stand, Hip Circles im Vierfüßler

**4. Pilates-Matte (bodennahe Flows).**
- Roll-up/Roll-down, Spine Twist, Saw, Leg Circles, Side-Lying Series
- Damit entstehen bodennahe Flows aus Bewegung statt aus Haltungen.

**5. Wellen und Spiralen (WAVE, SPIRAL).**
- Body Wave im Stand, Wirbelsäulenwelle im Vierfüßler, Thread the Needle als Bewegung

## Was der Generator trotzdem schon jetzt tun kann (P1-d, ohne neue Daten)
- Bei Mini Flows Haltungen nur kurz und als Ziel eines Übergangs einsetzen, dynamische und fließende Bewegungen bevorzugen.
- Die neuen Übergangskanten (Down Dog ↔ Beast, Beast → Ausfallschritt, Fersensitz ↔ Down Dog, Stand ↔ Down Dog, Low Lunge ↔ Taube, Triangle → Hocke) nutzen. Sie sind noch nicht freigegeben.

## Vorschlag für das weitere Vorgehen
1. Oliver wählt aus den fünf Gruppen aus, was zu JOGA passt.
2. Die gewählten Bewegungen kommen als **neue, offene** Datensätze in die Prüfliste.
3. Erst nach Olivers Freigabe nutzt der Generator sie bevorzugt.
