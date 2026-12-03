# JOGA LAB – Bewegungsbibliothek: Lücken und Ergänzungsvorschläge

Stand: 02.12.2026. Grundlage sind die Daten in `src/lab_core.js` (235 Bewegungen).

**Status: Vorschläge. Davon ist nichts übernommen.** Jede Ergänzung kommt erst nach Olivers Auswahl als offener Datensatz in die Prüfliste, und erst nach Freigabe nutzt der Generator sie bevorzugt.

---

## 1. Befund

| | Anzahl |
|---|---|
| Bewegungen mit Priorität 1–2 (vom Generator genutzt) | 129 |
| davon für Mini Flow vorgesehen | 92 |
| … gehalten | **68** |
| … dynamisch | 12 |
| … fließend | 12 |
| Mini-Flow-Bewegungen in Rückenlage | 22 |
| je nur 1 Eintrag | Down Dog, Warrior I, Warrior II, Triangle, Taube, Upward Dog, Fersensitz |
| Bewegungen, die selbst die Position wechseln | 5 |
| Pilates-Matte | keine |
| Stehende Rotation am Boden-Flow-Übergang (z. B. Ausfallschritt mit Rotation) | keine |

**Was das bedeutet:**
- Drei Viertel des Mini-Flow-Materials sind Haltungen. Der Generator kann deshalb fast nur Haltungen aneinanderreihen. Die Übergänge entstehen dann als Notlösung aus dem Positionsgraphen statt als Teil der Bewegung.
- Genau das zeigten deine Tests: Test B auf PR #26 bestand nur aus Haltungen, und Test A brauchte 28 von 64 Sekunden für Übergänge.
- Gut abgedeckt sind Stand, Stuhl, Rückenlage, Tai Chi, Qigong und Animal Flow (Basis). Es fehlt das Material **zwischen** den Positionen.

**Leitgedanke für die Ergänzung:** Zuerst Bewegungen ergänzen, die *selbst* Übergang sind, also Position, Ebene, Richtung oder Seite verändern. Weitere Haltungen bringen wenig.

---

## 2. Vorschläge

Legende:
- **Weg:** Position am Anfang → Position am Ende
- **Seite:** bi = beidseitig, js = je Seite, alt = abwechselnd
- **Prinzip:** passendes choreografisches Prinzip
- **★** = Stufe 1, größter Mehrwert

Die Dosisvorschläge gelten für Mini Flow (F) und Daily Moves (M) und sind fachlich zu prüfen.

### A. Fließende Verbindungselemente
Bewegungen, die von einer Position in eine andere führen und dabei selbst gut aussehen.

| # | Bewegung | Weg | Art · Seite · Level | Dosis F / M | Prinzip | Warum |
|---|---|---|---|---|---|---|
| A1 ★ | Step-through: Fuß aus dem Down Dog nach vorn zwischen die Hände | Down Dog → Ausfallschritt | flow · js · 1–2 | 1–3 / 5 je Seite | RISE & FALL, BUILD | Wichtigster fehlender Übergang Boden → Stand. Heute ein Kantentext, künftig eine eigene, zeigbare Bewegung |
| A2 ★ | Step-back: vorderer Fuß zurück | Ausfallschritt → Down Dog/Plank | flow · js · 1 | 1–3 / – | REWIND | Gegenstück zu A1, macht Loops möglich |
| A3 ★ | Halbe Vinyasa (Knie-Variante): Plank → Knie ab → Baby-Kobra → Down Dog | Plank → Down Dog | flow · bi · 1 (Chaturanga: 2) | 1–3 / 5 | WAVE | Klassischer Wellenbogen, verbindet Stütz, Bauchlage und Down Dog in einer Bewegung |
| A4 ★ | Inchworm: aus dem Stand vorbeugen, Hände nach vorn laufen bis Plank, zurück | Stand → Plank → Stand | flow · bi · 1 | 1–2 / 5 | RISE & FALL, REWIND | Stand ↔ Boden ohne Hocke, funktionell und gut zu filmen |
| A5 ★ | Rollen bis in den Sitz (Rolling like a ball, vereinfacht) | Rückenlage → Sitz | flow · bi · 1 | 3–5 / 8 | ROCK & ROLL | Rückenlage ist heute eine Sackgasse; damit wird sie zum Startpunkt |
| A6 | Aufstehen aus dem Sitz ohne Hände (über Kreuzsitz oder Kniestand) | Sitz → Stand | flow · alt · 2 | 1–2 / 4 | RISE | Funktionell (Alltag 45+), choreografisch ein klarer Höhepunkt |
| A7 | Kniestand → Stand über den halben Kniestand | Kniestand → Stand | flow · js · 1 | 1 / 5 je Seite | RISE | Sauberer Ebenenwechsel ohne Hände |
| A8 ★ | Hocke → Wirbel für Wirbel aufrollen | Hocke → Stand | flow · bi · 1 | 1–2 / 5 | WAVE, RISE | Ersetzt den abgeleiteten Kantentext durch eine echte Bewegung |
| A9 | Crab Reach (Animal Flow): Hüfte hoch, Arm diagonal über den Kopf | Crab → Crab | dyn · alt · 2 | 2–4 / 6 | SPIRAL, EXPAND | Rotation mit Öffnung, sehr bildstark; ergänzt den vorhandenen Crab-Hold |
| A10 | Knie durchfädeln (vereinfachter Side Kick Through) | Beast → Beast/Sitz | dyn · alt · 2 | 2–4 / 6 | SPIRAL | Side Kick Through gibt es nur auf Level 3; das ist die Brücke dorthin |
| A11 ★ | 90/90-Wechsel (Scheibenwischer der Beine) | 90/90 → 90/90 andere Seite | dyn · alt · 1 | 4–6 / 10 | MIRROR, ROCK | Seitenwechsel als Bewegung statt als Pause; Kern für Hüft-Flows |
| A12 | Cossack Shift: aus der breiten Hocke von Seite zu Seite | breite Hocke ↔ seitlicher Ausfallschritt | dyn · alt · 2 | 2–4 / 8 | ROCK, MIRROR | Richtungswechsel und Gewichtsverlagerung im Stand |

### B. Bewegungswellen

| # | Bewegung | Weg | Art · Seite · Level | Dosis F / M | Prinzip | Warum |
|---|---|---|---|---|---|---|
| B1 ★ | Down Dog → Plank → Down Dog als Welle (Hüfte führt) | Down Dog ↔ Plank | flow · bi · 1–2 | 2–4 / 8 | WAVE | Einfachste sichtbare Welle; nutzt zwei vorhandene Haltungen als Endpunkte |
| B2 | Body Wave im Stand | Stand | flow · bi · 1 | 3–5 / 8 | WAVE | Rein fließend, passt zu Intro und Outro |
| B3 ★ | Roll-down im Stand (Pilates): Wirbel für Wirbel abrollen und aufrollen | Stand ↔ Vorbeuge | flow · bi · 1 | 1–3 / 5 | WAVE, REWIND | Pilates-Grundbewegung; macht Stand ↔ Vorbeuge zu einer Bewegung |
| B4 | Roll-up (Pilates, mit gebeugten Knien) | Rückenlage → Sitz | dyn · bi · 2 | 2–3 / 6 | WAVE, RISE | Bodennahe Pilates-Flows, Ebenenwechsel |
| B5 | Vierfüßler-Kreise (Katze-Kuh als Kreis über die Hüfte) | Vierfüßler | flow · bi · 1 | 3–5 / 8 je Richtung | CIRCLE, WAVE | Erweitert Katze-Kuh um die Richtung; sinnvoller Flow-Start |
| B6 | Schlange: aus dem Kind über Bauchlage in die Kobra gleiten | Fersensitz → Bauchlage | flow · bi · 1 | 2–3 / 5 | WAVE | Sanfte Welle für Stretch-Flows, Level 1 |

### C. Rotationen und Richtungswechsel

| # | Bewegung | Weg | Art · Seite · Level | Dosis F / M | Prinzip | Warum |
|---|---|---|---|---|---|---|
| C1 ★ | Ausfallschritt mit Rotation (Hand innen am Boden, Arm zur Decke) | Ausfallschritt | dyn · js · 1 | 2–3 / 5 je Seite | SPIRAL, EXPAND | Fehlt komplett; Rotation genau zwischen Boden- und Standteil |
| C2 ★ | Thread the Needle dynamisch: Arm durchfädeln und zur Decke öffnen | Vierfüßler | dyn · js · 1 | 3–5 / 8 je Seite | SPIRAL, EXPAND & CONTRACT | Thread the Needle gibt es nur als Yin-Haltung |
| C3 ★ | Warrior II ↔ Reverse Warrior im Atemrhythmus | Warrior II | dyn · js · 1 | 2–4 / 6 je Seite | EXPAND, WAVE | Macht die einzige Warrior-II-Haltung zur Bewegung |
| C4 | Extended Side Angle (gehalten und als Bewegung aus Warrior II) | Warrior II | hold/dyn · js · 1 | 5–8 Sek. / – | SPIRAL | Zweiter Endpunkt im Krieger-Block (neben Triangle) |
| C5 ★ | Pivot: aus Warrior II über die Füße 180° drehen in Warrior II andere Seite | Warrior II rechts → Warrior II links | flow · alt · 1 | 1–2 / 4 | MIRROR, SPIRAL | **Seitenwechsel als choreografisches Element** statt Umweg über eine neutrale Position |
| C6 | Pilates Spine Twist (Sitz, Beine lang) | Sitz | dyn · alt · 1 | 3–5 / 8 je Seite | SPIRAL | Rotation am Boden ohne Liegen |
| C7 | Pilates Saw (Sitz, Rotation + Vorbeuge zum Fuß) | Grätschsitz | dyn · alt · 1–2 | 3–4 / 6 je Seite | SPIRAL, WAVE | Kombiniert Rotation und Beinrückseite |
| C8 | 90/90 mit Hüfte heben und Rotation | 90/90 → Kniestand | dyn · js · 2 | 2–3 / 5 je Seite | SPIRAL, RISE | Hüfte, Rotation, Ebenenwechsel |
| C9 | Plank → Seitstütz-Rotation (T-Rotation) | Plank ↔ Seitstütz | dyn · alt · 2 | 2–4 / 6 | SPIRAL, EXPAND | Verbindet zwei vorhandene Haltungen als Bewegung |
| C10 | Schulter-CARs im Stand (kontrollierte Kreise) | Stand | dyn · js · 1 | 2–3 / 5 je Seite | CIRCLE | Mobility-Standard, fehlt im Stand-Material |

### D. Dynamische Bewegungsmodule
Kleine Bewegungen mit Wiederholung und klarer Funktion, die sich zu Daily Moves und Mini Flows verbinden lassen.

| # | Bewegung | Weg | Art · Seite · Level | Dosis F / M | Prinzip | Warum |
|---|---|---|---|---|---|---|
| D1 ★ | Dynamische Taube: Hüfte vor und zurück, Oberkörper auf und ab | Taube | dyn · js · 2 | 3–5 / 8 je Seite | ROCK, WAVE | Macht die einzige Taube flowfähig |
| D2 ★ | Low Lunge ↔ halber Spagat (Knie beugen/strecken) | Low Lunge | dyn · js · 1 | 3–5 / 8 je Seite | ROCK & ROLL | Hüftbeuger und Beinrückseite im Wechsel; ersetzt zwei Haltungen |
| D3 | Hüftkreise im Vierfüßler (Fire Hydrant als Kreis) | Vierfüßler | dyn · js · 1 | 3–5 / 6 je Seite und Richtung | CIRCLE | Hüftmobilität, Daily Moves |
| D4 | Bird Dog dynamisch (Ellbogen zum Knie, strecken) | Vierfüßler | dyn · alt · 1 | 4–6 / 10 | EXPAND & CONTRACT | Koordination und Rumpf, gut nach Katze-Kuh |
| D5 | Hip Hinge / Good Morning im Stand | Stand | dyn · bi · 1 | – / 10–12 | – | Funktionell, wichtig für „nach langem Sitzen“ |
| D6 | Seitlage-Serie (Pilates): Bein heben, kreisen, vor/zurück | Seitlage | dyn · js · 1 | – / 8 je Seite | CIRCLE | Hüfte seitlich; Seitlage ist heute nur Open Book |
| D7 | Pilates Swan, vereinfacht (Bauchlage, Oberkörper heben und senken) | Bauchlage | dyn · bi · 1 | 3–5 / 8 | WAVE | Rückenstrecker dynamisch statt Sphinx gehalten |
| D8 | Pilates Leg Circles (Rückenlage, Bein kreisen) | Rückenlage | dyn · js · 1 | – / 5 je Richtung | CIRCLE | Hüftgelenk, Rumpfkontrolle |
| D9 | Down Dog mit Bein heben → Knie zur Nase | Down Dog → Plank | dyn · js · 2 | 2–3 / 5 je Seite | EXPAND & CONTRACT, WAVE | Klassisches Flow-Modul, führt natürlich in A1 |
| D10 | Kniestand: Hüfte vor (Hüftbeuger) mit Arm über Kopf | Kniestand | dyn · js · 1 | 3–5 / 8 je Seite | EXPAND | Hüftbeuger dynamisch, „nach Sitzen“ |

### E. Zusammenhängende Kombinationen (Module)
Diese Kombinationen bestehen aus vorhandenen und neuen Bewegungen. Sie sind keine Einzelbewegungen, sondern **geprüfte Bausteine**, die der Generator als Ganzes einsetzen kann.

| # | Kombination | Weg | Prinzip | Bestandteile |
|---|---|---|---|---|
| E1 ★ | Krieger-Block | Down Dog → … → Down Dog | MIRROR, BUILD | A1 → Warrior II → C3 Reverse → C4/Triangle → C5 Pivot → linke Seite → A2 |
| E2 ★ | Bodenwelle | Fersensitz → … → Fersensitz | WAVE, REWIND | Kind → Vierfüßler → Down Dog → B1 → A3 → B6 zurück |
| E3 ★ | Aufstehen | Rückenlage → Stand | RISE | A5 → Sitz → A6 (oder Kniestand A7) → A8 |
| E4 | Hüftspirale | 90/90 → Ausfallschritt | SPIRAL, RISE | A11 → C8 → Kniestand → A7 |
| E5 | Animal Loop | Beast → Beast | CIRCLE | Beast → Loaded Beast → A10 → A9 Crab Reach → zurück |
| E6 | Pilates-Mattensequenz | Rückenlage → Stand | WAVE, SPIRAL | B4 → C6 → C7 → Sitz → A6 |
| E7 | Weltbeste Dehnung (World's Greatest Stretch) | Down Dog → Down Dog | SPIRAL, BUILD | A1 → Ellbogen zum Boden → C1 → D2 → A2 |

**Datenmodell für Module (Entscheidung nötig):** Module gibt es bisher nicht. Mein Vorschlag: Ein Modul ist eine feste Schrittfolge aus Bewegungs-IDs mit Seiten und eigener Freigabe. Der Generator darf es nur als Ganzes und nur bei passendem Level einsetzen. Alternative: keine Module, nur Einzelbewegungen. Dann muss die KI solche Folgen jedes Mal selbst bauen.

---

## 3. Empfehlung: Stufe 1 (16 Ergänzungen)

A1, A2, A3, A4, A5, A8, A11 · B1, B3 · C1, C2, C3, C5 · D1, D2 · plus Modul E1 (falls Module gewünscht).

**Warum genau diese:**
- Sie verbinden die vorhandenen Haltungen, statt neue hinzuzufügen.
- Sie decken alle Ebenen ab (Rückenlage, Vierfüßler, Down Dog, Ausfallschritt, Stand).
- Sie ermöglichen die Prinzipien WAVE, MIRROR, SPIRAL, RISE & FALL und REWIND.
- Alles ist auf Level 1–2 und ohne Equipment machbar.

**Was dadurch möglich wird** (Beispiele, keine freigegebenen Choreografien):
- **Körperkontrolle, 60 Sek.:** Down Dog → B1 Welle → A1 Step-through rechts → C3 Warrior-Welle → C5 Pivot → C3 links → A2 → Down Dog. Endet, wo er beginnt (Loop möglich).
- **Hüftbeweglichkeit, 90 Sek.:** A11 90/90-Wechsel → Kniestand → D2 Low Lunge ↔ halber Spagat rechts → D1 dynamische Taube rechts → Seitenwechsel über Down Dog → links.

---

## 4. Felder, die die Ergänzung braucht (Vorschlag)

1. **Eindeutige Seitendefinition** (aus Test #26). Heute heißt „rechts“ nur „die rechte Ausführung“. Vorschlag: Jede einseitige Bewegung legt fest, worauf sich „rechts“ bezieht:
   - **führendes Bein vorn** (Ausfallschritt, Warrior, Lizard, Taube),
   - **belastete Seite** (Seitstütz, Einbeinstand),
   - **gedehnte/arbeitende Seite** (Seitbeuge, Nackendehnung, Thread the Needle: der Arm, der durchfädelt).

   Diese Bezugsangabe steht in Manuskript und Overlay, z. B. „rechtes Bein vorn“. Für bestehende Bewegungen wäre das eine Datenänderung und damit erneut zu prüfen.
2. **Übergangszeit je Kante** statt pauschal 4 Sekunden (aus Test #26). Vorschlag: Die Qualität bestimmt den Startwert (organisch 2–3 Sek., funktionell 4, umständlich 6), in der Übergangsprüfliste korrigierbar.
3. **Übergangsbeschreibung mit Fuß- und Gewichtsangaben** (aus Test #26, z. B. Beast → High Plank: „Knie strecken, Gewicht nach vorn über die Hände, Füße bleiben hüftbreit“). Die Kantentexte werden in diesem Sinn überarbeitet und kommen offen in die Prüfliste.
4. **Verbindungselemente** bekommen Ein- und Ausgangsposition wie heute, aber die Art `flow` mit Zählung „Durchgänge“, damit die Zeitberechnung stimmt.

---

## 5. Offene Korrekturen aus Test #26 (Zuordnung)

| Punkt | Phase |
|---|---|
| Identische Belastungswarnungen mehrfach → zusammenfassen | Nachbesserung P1-b/c |
| Seitenwechsel steckt in „Übergänge“, Zusammenfassung zeigt „Seitenwechsel 0“ → eigene Zeile ohne Doppelzählung | Nachbesserung P1-b/c |
| Seitendefinition eindeutig (führend/belastet/gedehnt) | mit der Bibliothekserweiterung (Abschnitt 4.1) |
| Übergangstexte mit Fuß- und Gewichtsangaben | mit der Bibliothekserweiterung (4.3) |
| Bewegungsspezifische Übergangszeiten | mit der Bibliothekserweiterung (4.2) |
| Statischer Flow als „plausibel“ bewertet | P1-d (Formatvalidierung mit Korrektur) |

---

## 6. Vorgehen
1. Oliver wählt aus: Stufe 1 ganz, teilweise oder ergänzt. Dazu die Entscheidung zu Modulen (Abschnitt 2E).
2. Ich lege die gewählten Bewegungen als **offene** Datensätze an, mit allen Feldern (Positionen, Dosis je Format, Belastung, Level, Seite mit Bezug) und mit den nötigen Übergangskanten. Eigener PR, nichts freigegeben.
3. Oliver prüft in der App (BEWEGUNGEN PRÜFEN und ÜBERGÄNGE).
4. Danach P1-d: Der Generator bevorzugt bei Mini Flows freigegebene dynamische Bewegungen und Verbindungselemente.
