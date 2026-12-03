# JOGA LAB – Bestandsaufnahme Bewegungsbibliothek und choreografische Grundlage

Stand: 02.12.2026. Ich habe nur analysiert und dokumentiert. Übernommen, geändert oder implementiert habe ich nichts.

**Grundlage:**
- `joga-content`: LAB-Daten `src/lab_core.js`, Stundenwerkstatt `src/werkstatt_core.js`
- `joga-app`: Flow Builder (JOGA 2.0), JOGA Journeys, JIN Journey, Powerhouse Pilates/Reformer, Pilates Teacher, JOGA Skills, JOGA BUILD, JOGA Strength, 5 Tibeter
- von dir hochgeladen: `joga-flow.html`, `kraftplan.html`

**Methode:**
- Die Bewegungsnamen und alle mit „→“ notierten Abfolgen habe ich maschinell herausgezogen, die wichtigsten Stellen dann gelesen.
- Zählungen sind exakt.
- Die Einordnung „dynamisch“ oder „Verbindung“ ist meine Lesart und fachlich zu prüfen.

Zugehörig: `docs/LAB_Bibliothek_Luecken.md` (Lücken und 45 Ergänzungsvorschläge). Abschnitt 2.3 unten zeigt, welche dieser Vorschläge es in deinen anderen Apps **schon gibt**.

---

## 1. Bestehende LAB-Bibliothek

**Insgesamt:** 235 Bewegungen, davon 129 mit Priorität 1–2. Nur diese 129 nutzt der Generator.

### 1.1 Für Mini Flow verfügbar (Priorität 1–2, Format F): 92

**Wie ich eingeordnet habe:**
- *statisch* = gehalten
- *dynamisch* = Bewegung, Position bleibt gleich
- *Verbindungselement* = Bewegung, die selbst die Position wechselt

Die Klammern nennen Seite und Level, bei Verbindungen auch den Weg.

### Statische Einzelpositionen (68)

- **Rückenlage** (19): Happy Baby (beidseitig, L1); Knie zur Brust (beidseitig, L1); Liegender Twist, Knie angewinkelt (je Seite, L1); Liegende Rotation, Beine gestreckt (je Seite, L1); Schulterbrücke, gehalten (beidseitig, L1); Beine an die Wand (beidseitig, L1); Beinrückseite liegend (je Seite, L1); Figure Four (Piriformis) (je Seite, L1); Hollow Body Hold (beidseitig, L2); Ein Knie zur Brust (je Seite, L1); Schmetterling liegend (beidseitig, L1); Hüftbeuger-Dehnung liegend (je Seite, L1); Gekreuzte Knie-Rotation (je Seite, L1); Brust öffnen im Liegen (beidseitig, L1); Nackendehnung im Liegen (je Seite, L1); Banane (Seitbeuge liegend) (je Seite, L1); Seitliches Schmelzen, liegend (beidseitig, L1); Ruhen auf dem Herzen (beidseitig, L1); Gestützte Brücke (beidseitig, L1)
- **Sitz** (8): Sitzende Vorbeuge (beidseitig, L1); Sitzender Twist (je Seite, L1); Schneidersitz ohne Lehne (beidseitig, L1); Halber Schmetterling (je Seite, L1); Schmetterling (beidseitig, L1); Libelle (Grätschsitz) (beidseitig, L1); Raupe (Vorbeuge im Langsitz) (beidseitig, L1); Seitbeuge im Sitzen (je Seite, L1)
- **Stand** (5): Mountain Pose (beidseitig, L1); Brustdehnung am Türrahmen (je Seite, L1); Wadendehnung an der Wand (je Seite, L1); Nackendehnung (Levator) (je Seite, L1); Schulter Cross-Body (je Seite, L1)
- **Bauchlage** (4): Krokodil (je Seite, L1); Sphinx (beidseitig, L1); Halber Frosch (je Seite, L1); Baby-Kobra (beidseitig, L1)
- **Vierfüßler** (4): Frosch (beidseitig, L1); Thread the Needle (je Seite, L1); Melting Heart (beidseitig, L1); Puppy (beidseitig, L1)
- **Low Lunge (Knie am Boden)** (3): Hüftbeuger-Dehnung im Kniestand (je Seite, L1); Couch Stretch (je Seite, L2); Eidechse (Lizard Lunge) (je Seite, L2)
- **Kniestand** (2): Kniende Rückbeuge, Hände am unteren Rücken (beidseitig, L1); Kamel (beidseitig, L2)
- **Unterarmstütz** (2): Delfin (beidseitig, L2); Unterarmstütz (Forearm Plank) (beidseitig, L1)
- **Einbeinstand** (2): Krieger III (je Seite, L2); Halbmond (je Seite, L2)
- **Tiefe Hocke** (2): Tiefe Hocke halten (beidseitig, L1); Ape-Position (statisch) (beidseitig, L1)
- **90/90-Sitz** (2): 90/90-Sitz (je Seite, L1); Hirsch (Deer) (je Seite, L1)
- **Beast (Knie schweben)** (2): Beast (beidseitig, L2); Loaded Beast, gehalten (beidseitig, L2)
- **Upward Dog** (1): Upward Dog (beidseitig, L2)
- **Down Dog** (1): Down Dog (beidseitig, L1)
- **Fersensitz / Kind** (1): Child's Pose (beidseitig, L1)
- **Warrior-I-Stand (Becken frontal)** (1): Warrior I (je Seite, L1)
- **Warrior-II-Stand (seitlich geöffnet)** (1): Warrior II (je Seite, L1)
- **Triangle-Haltung** (1): Triangle (je Seite, L1)
- **Taube** (1): Taube (je Seite, L2)
- **Breiter Stand** (1): Breite Vorbeuge (beidseitig, L1)
- **Seitstütz auf dem Unterarm** (1): Seitstütz auf dem Unterarm (je Seite, L2)
- **Crab** (1): Crab (Animal Flow) (beidseitig, L2)
- **Liegestütz** (1): Liegestützposition halten (High Plank) (beidseitig, L1)
- **Seitstütz auf der Hand** (1): Seitstütz auf der Hand (je Seite, L2)
- **Umgekehrter Tisch** (1): Umgekehrter Tisch (Reverse Tabletop) (beidseitig, L1)

### Dynamische Bewegungen (19)

- **Beast (Knie schweben)** (5): Beast zu Loaded Beast (dynamisch) (beidseitig, L2); Scorpion Reach (je Seite, L3); Side Kick Through (abwechselnd, L3); Front Step (abwechselnd, L2); Bärengang (abwechselnd, L2)
- **Stand** (5): Füsse & Knie kreisen (beidseitig, L1); Knie + Hüfte + Arme (beidseitig, L1); Finger, Arme & Schultern (beidseitig, L1); Wirbelsäule dreht, Kopf bleibt (beidseitig, L1); Arme hoch: Zug + Rotation + Knicken (beidseitig, L1)
- **Rückenlage** (3): Schulterbrücke, dynamisch (beidseitig, L1); Liegende Rotation, Knie angewinkelt und angehoben (abwechselnd, L1); Becken heben, Wirbel für Wirbel (beidseitig, L1)
- **Vierfüßler** (3): Handgelenke vorbereiten (beidseitig, L1); Seitliche Welle (beidseitig, L1); Katze-Kuh (beidseitig, L1)
- **Liegestütz** (1): Liegestütze (beidseitig, L2)
- **Tiefe Hocke** (1): Traveling Ape (abwechselnd, L2)
- **Crab** (1): Krabbengang (abwechselnd, L2)

### Choreografische Verbindungselemente (5)

- **Beast (Knie schweben)** (1): Under Switch (Beast zu Crab) (Beast (Knie schweben) → Crab, abwechselnd, L3)
- **Vierfüßler** (1): Aus dem Vierfüßler auf den Rücken rollen (Vierfüßler → Rückenlage, beidseitig, L1)
- **Tiefe Hocke** (1): Vorwärtsrolle (Tiefe Hocke → Sitz, beidseitig, L2)
- **Sitz** (1): Rückwärtsrolle, vereinfacht (Sitz → Rückenlage, beidseitig, L2)
- **Einbeinstand** (1): Knie-Acht & Seitenstretch (Einbeinstand → Stand, je Seite, L1)


### Bereits vorhandene Bewegungskombinationen (0 für Mini Flow nutzbar)

- **Beast-Crab-Flow:** Die einzige echte Kombination im LAB. Sie hat Priorität 3 und wird deshalb nicht genutzt.
- **JOGA-Morgenreihe:** Fünf Bewegungen (Füße & Knie kreisen, Knie + Hüfte + Arme, Finger/Arme/Schultern, Wirbelsäule dreht, Arme hoch). Es sind fließende Einzelbewegungen, keine verknüpfte Kombination.
- **Tai Chi und Qigong:** 24 fließende Stand-Bewegungen (Wolkenhände, Single Whip, Brush Knee, Ba Duan Jin …) sind vorhanden, aber **nur für Daily Moves**, nicht für Mini Flow zugelassen. Das ist eine Datenentscheidung aus V1, die man prüfen sollte. Diese Bewegungen sind von Natur aus fließend, stehend und choreografisch.
- **Eine Ebene „Kombination“ hat das LAB-Datenmodell nicht.**

### 1.2 Kurzbefund
- 68 von 92 Mini-Flow-Bewegungen sind gehalten, 19 davon in Rückenlage (insgesamt 22 Mini-Flow-Bewegungen in Rückenlage).
- Es gibt nur 5 echte Verbindungselemente, alle davon Rollen oder Animal Flow.
- Jede der Stand-Haltungen (Warrior I/II, Triangle, Down Dog, Taube) gibt es nur einmal, und keine davon ist dynamisch.
- Das bestätigt deine Tests: Der Generator kann fast nur Haltungen aneinanderreihen.

---

## 2. Vorhandene Ressourcen

### 2.1 Übersicht

| Quelle | Inhalt | Für Flows relevant |
|---|---|---|
| **JOGA Journeys** (1,8 MB) | rund 45 Stundenreisen in 6 Gruppen: Energy (Energy, Grounded Power, Wave, Balance, Spiral), Morning/Evening, QIJIN/Yin, Power Athletic (Unleashed, Airborne, Under Pressure, 18 Athletik-Stunden), JOGA Starter 20/30/45/60, Pilates (5) | **Sehr hoch.** 256 notierte Abfolgen, eigene Bewegungssprache, Lehrgrammatik |
| **Stundenwerkstatt** (`werkstatt_core.js`) | JOGA Starter Flow mit Blöcken: Flow Kern, Flow Plus, Flow Plus 2, Flow Challenge, Interludes | Hoch: fertige, getimte Ketten mit Ansagen |
| **Flow Builder / JOGA 2.0** | Content-Formate (MM, WOW, OLI, ST) und die **22 Flows** als Namen: Basis B1–B8, Energie E1–E5, Regulation R1–R4, Signature S1–S5 | Hoch als Konzept; nur Stichworte, die ausgearbeiteten Sequenzen liegen bei dir |
| **JIN Journey (Yin)** | Yin-Journeys, Energy Flow, Soft Sun/Moon Flow, Sequencing-Logik | Mittel: Wellen, Twists, ruhige Flows |
| **Powerhouse Pilates/Reformer** | Men's Pilates (Matte, Reformer, Rolle) | Mittel bis hoch für Pilates Flow (60 Abfolgen) |
| **Pilates Teacher** | 2 Ausbildungsstunden (Foam Roller, Mat Foundation Flow), 27 Übungen mit Cues | Mittel: Pilates-Matte mit Positionen und Wiederholungen |
| **JOGA Strength** | Move Flows A/B, Get-up-Progressionen (Rock and Roll, Schneidersitz) | Mittel: Get-ups = Verbindungselemente Boden ↔ Stand |
| **JOGA BUILD / Skills / kraftplan** | Kraft, Skills (Pull, Press, Twist), Cossack, Hip Circles | Gering bis mittel (Kraftfokus) |
| **5 Tibeter** | 5 Riten mit Schritten | Mittel: 5 rhythmische Bewegungen, teils mit Positionswechsel |
| **joga-flow.html** | ältere Flow-Builder-Version, Herkunft der LAB-Daten (`fb:`) | Bereits im LAB; 10 Einträge nicht namensgleich (z. B. Oberkörper-Welle aus Vierfüßler, Thoracic Rotation liegend) |

### 2.2 Was in deinen Apps schon existiert und im LAB fehlt

**a) Deine eigene Bewegungssprache (Journeys, Power Athletic, Unleashed).** Die Begriffe kommen häufig vor (Anzahl der Treffer):
- **Strong Line** (28), **Low Line**, **Full Open Line**, **Inverted V** (31)
- **Open Lunge** (11), **Reverse Reach** (11), **Airplane** (32), **Grasshopper** (12), **Knee Drive**, **Flow Link** (8)
- **Power Squat**, **Twist-Kette**, **Qi-Squat** (65), **Golferswing**

Die zentrale Kette steht mehrfach in Varianten („Zehn Stationen“):
> Power Squat → Fold → Strong Line → (Push-up) → Inverted V → Deep Lunge → Open Lunge → Reverse Reach → Airplane → Knee Drive in den Stand → *andere Seite*

Das ist bereits eine vollständige, gespiegelte Stand-Boden-Stand-Choreografie mit Lernstufen „Learn → Flow → Unleashed“. **Im LAB kommt keiner dieser Begriffe vor.**

**b) Wellen (WAVE).** Das LAB hat dafür nur Katze-Kuh und die Seitliche Welle.
- Body Wave (76 Treffer), Squat Waves, Plank Wave (16), Sphinx Wave, Butterfly Wave, 90/90 Hip Wave, Traveling Lunge Wave, Wave Unload, QiGong Atem-Welle
- Die Wellenfolge „Knie → Becken → Wirbelsäule → Brust → Kopf“, auch umgekehrt
- „Cat-Cow → Wave-Übergang → Roll Down → Standing Wave“, „Zwei langsame Wellen → Übergang in den Stand“

**c) Verbindungselemente.**
- Walking Dog, Walkout, Roll Down / Standing Roll Down, Roll Up
- Knee Hover → Übergang in den Stand
- Rock and Roll Get-up, Schneidersitz Get-up, Aufstehen vom Boden in drei Stufen
- Kick Through, Crab Reach, Cossack Shifts
- Low Lunge → Half Split → Spagat dynamisch, Deep Lunge → Hamstring Fold
- Unterarm → Vashistasana → High Lunge

**d) Krieger-Ketten mit Seitenlogik (MIRROR).**
- Down Dog → High Lunge → Warrior I → Warrior II → Reverse Warrior → Side Angle → zurück in Warrior II → Hände zum Boden → Down Dog → *linke Seite*. Mehrfach ausformuliert, mit dem Hinweis „gespiegelt“.
- Stundenwerkstatt Flow Plus: Krieger II → Seitwinkel → Reverse Warrior, 1 Minute pro Seite, mit Ansagen.
- Flow Plus 2: Dreieck und Ausfallschritt mit Drehung.
- Chair → Low Lunge → Warrior II → Side Angle, rechts und links.

**e) Sonnengrüße und Vinyasa.**
- Halber Sonnengruß, Sonnengruß A (Werkstatt, getimt), Sonnengruß B mit Rising Lunge, Unterarm-Sonnengruß, Jivamukti-Sonnengruß
- Ground- und Flight-Weg (Knie ab → Bauchlage → Kobra bzw. Chaturanga → Upward Dog → Down Dog)

**f) Rotation (SPIRAL).**
- Twist-Kette (Power Squat → Twist rechts → Mitte → Twist links → Fold)
- High/Low Lunge Rotation (offen, geschlossen), Twisted Chair, Twisted Triangle
- Thread & Reach, Golferswing, Trunk Twists
- Journey „Spiral“ als eigene Reise

**g) Pilates.**
- Roll Up, Teaser (Prep), Rolling Like a Ball → Open Leg Rocker, Swan Prep → Breaststroke Arms → Dart
- Spine Twist, Mermaid → Spine Stretch → Child, Single/Double Leg Stretch, Criss Cross
- Side-Lying Series → Side Plank, Leg Pull Front, Body Saw, Elephant → Long Stretch → Down Stretch → Up Stretch
- Eigene Ketten wie „Hollow → Side Plank → Dart → Side Plank → Plank → Hollow“

**h) Lehr- und Dramaturgie-Grammatik.** Das ist choreografisch besonders wertvoll:
- **Arrive → Move → Reduce → Pause → Release** (Journeys, Explore-Blöcke): Bewegung groß → mittel → klein → still.
- **Learn → Flow → Feel / Unleashed:** dieselbe Kette in drei Durchgängen mit wachsender Freiheit.
- **Ground → Build → Skill/Technik → Lab** (Athletik).
- **AWAKEN → FLOW → EXPLORE → MELT → REST** (JIN-Standardform).
- Die Regel „Eine durchgehende Reise statt Einzelstationen“ mit Teacher-Script-Logik **Ausgangsposition → Eintritt → Orientierung → Position → Austritt**. Das entspricht genau der Übergangslogik, die der LAB-Generator braucht.

### 2.3 Abgleich: meine 45 Ergänzungsvorschläge gegen den Bestand

Viele der Vorschläge aus `LAB_Bibliothek_Luecken.md` gibt es in deinen Apps schon. **Hier keine Dubletten anlegen, sondern aus deinen Quellen übernehmen (Name, Cues, Dosis):**

| Vorschlag | Bereits vorhanden als | Quelle |
|---|---|---|
| A1/A2 Step-through/Step-back | Down Dog → rechter Fuß vor → High Lunge; „vorderen Fuß zurück“ | Journeys (Warrior-Flow) |
| A3 Halbe Vinyasa | Ground-Weg / Flight-Weg | Journeys |
| A4 Inchworm | Walkout, Plank-Walkout | Journeys, Powerhouse, Pilates Teacher |
| A5 Rollen in den Sitz | Rolling Like a Ball, Rock and Roll Get-up | Powerhouse, Strength |
| A6/A7 Aufstehen ohne Hände | Aufstehen vom Boden (3 Stufen), Schneidersitz Get-up | Werkstatt, Strength |
| A8 Aufrollen | Roll Down / Standing Roll Down / Roll Up | Journeys, Pilates |
| A9 Crab Reach, A10 Kick Through | Crab Reach, Kick Through (Hand-Track) | Journeys |
| A11 90/90-Wechsel | 90/90 Hip Wave, 90/90 Moon Sway | JIN, Journeys |
| A12 Cossack Shift | Cossack Shifts | Journeys, kraftplan |
| B1 Down Dog ↔ Plank Welle | Plank Wave | Journeys |
| B2 Body Wave | Body Wave(s) | Journeys, JIN |
| B3/B4 Roll-down, Roll-up | Roll Down, Roll Up | Journeys, Powerhouse |
| B5 Vierfüßler-Kreise | Body Circles (zurück → rechts → vorne → links) | Journeys |
| C1 Ausfallschritt mit Rotation | High/Low Lunge Rotation, Ausfallschritt mit Drehung | Journeys, Werkstatt |
| C2 Thread the Needle dynamisch | Thread & Reach | JIN |
| C3/C4 Warrior-Welle, Side Angle | Warrior-Flow, Warrior-Welle, Flow Plus | Journeys, Werkstatt |
| C6 Spine Twist, C7 Saw | Spine Twist (Saw nicht gefunden) | Pilates Teacher, Journeys |
| C9 Plank ↔ Seitstütz | Unterarmplank → Side Plank, Vashistasana | Journeys |
| D2 Low Lunge ↔ halber Spagat | Low Lunge → Half Split → Spagat dynamisch, Half-Split Rock | Journeys |
| D4 Bird Dog | Bird Dog → Knee Hover | Journeys, Powerhouse |
| D5 Hip Hinge | Hip Hinge Drill | Strength |
| D6 Seitlage-Serie | Side-Lying Series | Powerhouse |
| D7 Swan | Swan Prep → Breaststroke Arms | Journeys/Powerhouse |
| D8 Leg Circles | Single Leg Circle, Free-Leg Circles | Pilates Teacher, Powerhouse |
| E7 World's Greatest Stretch | World's Greatest Stretch | Strength (Move Flow B) |

**Wirklich neu**, in keiner Quelle gefunden:
- **C5 Pivot-Seitenwechsel**
- **D1 dynamische Taube**
- **C7 Saw**
- **D9 Knie zur Nase aus dem Down Dog**
- **D10 Kniestand-Hüftbeuger dynamisch**

### 2.4 Lücke zwischen deinen Quellen und dem LAB
- Das Wissen ist da, steckt aber als **Fließtext in Stundenskripten**. Es fehlt eine strukturierte Bewegungsdatenbank mit Positionen, Seiten, Dosis und Freigabe.
- Das LAB stammt aus dem Flow Builder (V1) und der Referenz 001. **Journeys, Werkstatt und die Pilates-Apps wurden für die LAB-Daten nie ausgewertet.**
- Deine eigenen Begriffe (Strong Line, Inverted V, Flow Link …) sind teils Umbenennungen bekannter Positionen. Strong Line ist vermutlich Plank, Inverted V vermutlich Down Dog. **Bitte bestätigen**, sonst entstehen Dubletten unter zwei Namen.

---

## 3. Zukünftige Struktur in vier Ebenen

### 3.1 Wie weit trägt das heutige Datenmodell?

| Ebene | Unterstützt heute | Was fehlt |
|---|---|---|
| **A – Einzelpositionen** | Ja. Bewegung mit `art: hold`, Position, Ein- und Ausstieg, Dosis je Format, Belastung, Level, Seite, Prüfstatus | Seitenbezug (führendes Bein / belastete / gedehnte Seite); Haltung als *Station* in einer Kette (kurz durchlaufen statt gehalten) |
| **B – Dynamische Bewegungen** | Teilweise. `art: dyn/flow`, Wiederholungen, Sek./Wdh. | Unterscheidung **Bewegung in einer Position** (Katze-Kuh) vs. **Variation einer Haltung** (Warrior-Welle gehört zu Warrior II); Bezug „Variante von“; Atemrhythmus als Dosis („3 Atemzüge“) |
| **C – Verbindungselemente** | Kaum. Nur indirekt: Bewegung, deren Ausstieg eine andere Position ist (5 Stück), plus 140 Übergangskanten als **Text ohne eigene Daten** | Eigener Typ: Von–Nach, Seite, Dauer, Qualität, Ausführungsvarianten, Freigabe. **Kante und Bewegung sollten zusammenwachsen:** Ein gutes Verbindungselement *ist* eine Kante mit Bewegungsqualität (Step-through, Walkout, Plank Wave) |
| **D – Kombinationen** | Nein | Neuer Typ: feste Schrittfolge aus A/B/C mit Seitenlogik (gespiegelt/alternierend), Durchgängen, Lernstufen (Learn → Flow → Unleashed), Start- und Endposition, eigener Freigabe. Der Generator setzt sie als Ganzes ein oder baut daraus |

**Notwendige Ergänzungen, mit wachsendem Aufwand:**
1. **Feld `ebene`** (A/B/C/D) und **Feld `familie`** (siehe 3.2). Beide sind rein beschreibend.
2. **Seitenbezug** bei einseitigen Bewegungen.
3. **`varianteVon`**: Eine dynamische Bewegung verweist auf ihre Haltung (Warrior-Welle → Warrior II).
4. **Verbindungselement als Datensatz**: Von, Nach, Seite, Dauer, Qualität, Text, Freigabe. Die heutigen 140 Kanten werden zu Ebene C, sofern freigegeben.
5. **Kombination als Datensatz**: Schritte (ID, Seite, Dosis), Spiegelregel, Durchgänge, Stufen.
6. **Generator**: Für Mini Flow zuerst eine Kombination oder Choreografie-Idee wählen, dann mit A/B/C füllen. Das ist P1-d.

Die Punkte 1–3 sind kleine, additive Änderungen. Die Punkte 4–5 sind ein echter Umbau mit Migration der Kantenprüfung. Punkt 6 hängt von 4–5 ab.

### 3.2 Bewegungsfamilien

| Familie | Kern (A) | Bewegung (B) | Verbindung (C) | Kombination (D) | Bestand |
|---|---|---|---|---|---|
| Standing Flow | Mountain, Chair, Warrior I/II, Triangle, Side Angle | Warrior-Welle, Reverse Reach, Body Wave, Tai Chi | Pivot, Step-through/back | Warrior-Flow, Flow Plus | Journeys, Werkstatt, LAB (Tai Chi nur M) |
| Squat Flow | Tiefe Hocke, Power Squat, Ape | Squat Waves, Qi-Squat, Cossack Shift | Hocke ↔ Stand (Roll Up), Traveling Ape | Twist-Kette, Ground → Build → Cossack | Journeys, LAB |
| Lunge Flow | High/Low Lunge, Lizard, Half Split | Lunge Rotation, Half-Split Rock, Becken-Welle | Low ↔ High Lunge, Lunge → Down Dog | Traveling Lunge Wave, Low-Lunge-Reise | Journeys |
| Beast Flow | Beast, Loaded Beast, Crab, Ape | Beast ↔ Loaded, Bärengang | Kick Through, Under Switch, Crab Reach, Wave Unload | Hand-Track, Beast-Crab-Flow | LAB, Journeys |
| Vinyasa Flow | Plank, Down Dog, Upward Dog, Kobra | Plank Wave | Ground-/Flight-Weg, Walkout | Sonnengruß A/B, halber Sonnengruß | Werkstatt, Journeys |
| Seated Flow | Sitz, 90/90, Schmetterling | 90/90 Hip Wave, Butterfly Wave, Spine Twist | 90/90-Wechsel, Sitz → Stand ohne Hände | Mermaid → Spine Stretch → Child | JIN, Pilates, LAB |
| Floor Flow | Rückenlage, Bauchlage, Seitlage | Knee Sways, Sphinx Wave | Rollen (Vierfüßler ↔ Rücken, vorwärts, rückwärts), Rock and Roll | „Aufstehen“-Kette, Supine-Kette | LAB, Strength, Journeys |
| Spinal Flow | Katze, Kuh, Vorbeuge | Katze-Kuh, Body Circles, Wellen | Roll Down/Up, Wave-Übergang | Cat-Cow → Wave → Roll Down → Standing Wave | Journeys, LAB |
| Pilates Flow | Hollow, Teaser, Side Plank | Roll Up, Single/Double Leg Stretch, Swan | Rolling Like a Ball, Roll Down | Hollow → Side Plank → Dart …, Side-Lying Series | Powerhouse, Pilates Teacher |
| Mobility Flow | 90/90, Deep Squat | CARs, Hip Circles, Thread & Reach | Cossack, 90/90-Wechsel | World's Greatest Stretch | Strength, kraftplan, JIN |

**Beobachtungen:**
- Die Familien überschneiden sich (z. B. 90/90 in Seated und Mobility, Wellen in Spinal und Standing). **Empfehlung:** Familie als *Hauptzuordnung*, choreografisches Prinzip (WAVE, SPIRAL …) als *zusätzliche Eigenschaft*. Sonst entstehen Doppelzuordnungen.
- **Fehlend in der Liste:** Animal Flow ist größtenteils in Beast Flow enthalten. **Tai Chi/Qigong** passt in keine Familie sauber, obwohl es reichlich vorhanden ist (24 Bewegungen, 65× Qi-Squat). Vorschlag: eigene Familie „Flowing Arts“ oder unter Standing Flow.
- Deine eigene Unleashed-Kette (Power Squat → Fold → Strong Line → Inverted V → Lunge → Airplane → Stand) läuft durch fünf Familien. **Kombinationen sollten familienübergreifend sein dürfen.**

---

## 4. Referenzbasierte Entwicklung (deine Videos)

### 4.1 Vorhandenes Material in dieser Sitzung
- **10 veröffentlichte JOGA-Videos mit Titel**, 8 davon mit Datum (20.08.–17.10.2026), unter anderem: „Eine Minute. Mehr will ich gar nicht von dir. Runter. Bewegen. Wieder hoch.“, „Die geilste Bewegungsroutine der Welt“ (Teil 1), „Aufstehen können wir alle …“, „Bücken ist keine Altersfrage …“, „Dein Alter steht im Ausweis …“, „Mit 56 trainiere ich Kraft …“, „Was du mit 70 noch können möchtest …“, „Du trainierst nicht für heute …“.
- **17 TikTok-Downloads ohne Titel** und 5 weitere Clips (3× „InDown“, eine .mov-Datei, `Download.mp4` = das Hit-Video „Morgens die Steifheit der Nacht loswerden“).
- Dazu Referenzvideo 001, das bereits im LAB steckt (Schulterbrücke, Rotation, Happy Baby …).
- **Noch nicht ausgewertet:** die Bewegungen. Bisher wurde nur gesprochener Text transkribiert (Stimmprofil).

### 4.2 Vorgeschlagene Methode
1. **Auswahl:** 10–15 Videos, die du als typisch für deine Bewegungssprache benennst. Nicht nach Views, wie bei dir üblich: Was zählt, ist der Inhalt.
2. **Bildanalyse:** Standbilder alle 0,5–1 Sek., zu Kontaktbögen zusammengesetzt. Ich sehe mir die Bilder an, nicht die Captions.
3. **Protokoll je Video:**
   - Abfolge der Positionen und Bewegungen mit Zeitmarken, zugeordnet zu LAB-IDs oder als „nicht vorhanden“ markiert
   - Übergänge: wie, wie lange, über welche Stützpunkte
   - Seitenlogik: gespiegelt, alternierend, einseitig
   - Tempo und Rhythmus: Wiederholungen, Haltedauer, Atem
   - Ebenenwechsel und Richtung
   - Kamera: Position, Schnitte
   - choreografisches Prinzip
4. **Muster über alle Videos:** wiederkehrende Bewegungen, Lieblingsübergänge, typische Länge, typischer Aufbau (z. B. „runter – bewegen – hoch“), Ausgangs- und Endpositionen.
5. **Ergebnis:** eine Referenzliste „Olivers Bewegungssprache“. Darin werden Kandidaten für A–D als **Entwurf** markiert, mit Quelle (Video und Sekunde). Du bestätigst, korrigierst oder verwirfst.

**Grenzen:** Bei schnellen Bewegungen kann die Einzelbildanalyse Details verfehlen (z. B. Fußstellung, Atem). Feine Ausführungsdetails musst du bestätigen. Bewertet wird nur, was im Bild sichtbar ist, nicht der Erfolg des Videos.

---

## 5. Offene Fragen an Oliver (und ChatGPT)

1. **Begriffe:** Sind Strong Line = Plank, Low Line = Chaturanga/Knie ab, Full Open Line = Seitstütz, Inverted V = Down Dog? Sollen deine Begriffe im LAB die Hauptnamen werden?
2. **Tai Chi/Qigong:** Sollen die 24 fließenden Stand-Bewegungen auch für Mini Flow zugelassen werden? Das ist eine Datenänderung und ginge nur mit deiner Freigabe.
3. **Kombinationen (Ebene D):** Sollen deine bestehenden Ketten (Warrior-Flow, Zehn Stationen, Twist-Kette, Sonnengrüße, Hand-Track, Low-Lunge-Reise, Pilates-Ketten) als erste geprüfte Kombinationen dienen, statt neue zu erfinden?
4. **Familien:** Ist „Familie + Prinzip“ (statt Mehrfachzuordnung) die richtige Logik? Wohin gehören Tai Chi/Qigong und Animal Flow?
5. **Verbindungselemente:** Einverstanden, dass Kanten und Verbindungsbewegungen zu einem Typ zusammenwachsen?
6. **Videos:** Welche 10–15 Videos sind deine stärksten Referenzen für die Bewegungssprache?
7. **22 Flow-Vorlagen** (B1–B8, E1–E5, R1–R4, S1–S5): Im Flow Builder stehen nur Namen und einzelne Stichworte (z. B. „Horse Stance → langsamer Block → Slow Rotation“). Gibt es die ausgearbeiteten Sequenzen als Datei?

## 6. Was ich **nicht** getan habe
- Keine Bewegung übernommen, keine Daten oder Strukturen geändert, P1-d nicht begonnen.
- Live-Version und Produktionsdaten unberührt.
- Die Apps in `joga-app` nur gelesen.
