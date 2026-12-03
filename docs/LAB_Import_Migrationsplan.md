# JOGA LAB – Import- und Migrationsplan Bewegungsbibliothek

Stand: 02.12.2026. **Dies ist ein Plan, keine Umsetzung.**
- Keine Daten übernommen, kein Datenmodell geändert, P1-d nicht begonnen.
- Die bestehenden Apps habe ich nur gelesen.
- Live-Version und Produktionsdaten sind unberührt.

**Grundlage:**
- `LAB_Bestandsaufnahme.md`
- die Quellen in `joga-app` und `joga-content`
- 32 Videodateien aus diesem Chat, ausgewertet über Standbilder (Abschnitt 8)

---

## 0. Kurzfassung

1. **Die Terminologie ist bereits definiert.** In JOGA Journeys gibt es ein festes Glossar `JOGA_TO_YOGA` mit 26 Einträgen, z. B. Strong Line = Plank, Inverted V = Down Dog, Airplane = Warrior III. Es muss nicht neu erfunden werden. Abweichende Verwendungen habe ich geprüft (Abschnitt 1).
2. **Dem LAB fehlen Grundbausteine.** Es fehlen Chair/Power Squat, stehende Vorbeuge (Fold), Half Lift, Chaturanga/Low Line und Kobra (es gibt nur Baby-Kobra). **Ein Sonnengruß lässt sich mit den heutigen LAB-Daten nicht bauen.** Diese Bausteine haben Vorrang vor allen kreativen Ergänzungen.
3. **Von den 12 gewünschten Kombinationen sind 7 echte Kombinationen.** 2 sind dynamische Bewegungen (Plank Wave, Body Wave), 1 ist ein Verbindungselement mit Stufen (Aufstehen vom Boden), 1 ist ein Haltezirkel (Hollow-Kette), und 1 ist eine Reformer-Kette, die auf der Matte nicht funktioniert (Mermaid-Kette, Original). Details in Abschnitt 3.
4. **Deine veröffentlichten Videos sind überwiegend Übungsreihen mit Schnitten.** Typisch ist „jede Übung 1 Minute“, im Stil von Daily Moves und Daily Stretch. Durchgehende Choreografien zeigen sie kaum. Als Referenz für Mini Flows taugen deshalb vor allem die Journeys-Ketten und der „Longevity Flow“. Die Videos sind dagegen sehr gute Referenzen für deinen **Stand- und Squat-Wortschatz** und für Daily Moves (Abschnitt 8).
5. **Prüfaufwand:** etwa **14 Prüfpakete statt mehrerer hundert Einzelprüfungen** (Abschnitt 7).

---

## 1. Terminologie

### 1.1 Vorschlag für das ID-Schema
Jeder Datensatz bekommt:
- `id`: Bestehende IDs bleiben (z. B. `ya1`). Neue IDs werden nach Familie gebildet, z. B. `sf-chair`.
- `name`: Standardbezeichnung für das Manuskript, verständliches Yoga- und Pilates-Deutsch bzw. -Englisch.
- `jogaName`: deine Bezeichnung, wo sie Mehrwert hat (z. B. Strong Line).
- `aliases[]`: alle weiteren Namen aus den Quellen. Darüber werden Dubletten verhindert.
- `variants[]`: Ausführungsvarianten mit eigener Kurzbeschreibung und ggf. eigenem Level (z. B. Low Line *Knie ab* / *Chaturanga*). Eine Variante ist **kein** eigener Datensatz, wenn Position, Ein- und Ausstieg gleich bleiben.

### 1.2 Glossar `JOGA_TO_YOGA` (Journeys) gegen die tatsächliche Verwendung geprüft

| JOGA-Begriff | Glossar | Verwendung in den Ausführungstexten | Befund | LAB heute |
|---|---|---|---|---|
| Strong Line | Plank | „Plank-Position … die Strong Line bleibt lang“ | ✅ deckungsgleich | High Plank (`lab-highplank`) → Alias |
| Low Line | Chaturanga | „Chaturanga oder Knie ab“; Ground-Weg mit Knien | ⚠️ zwei Ausführungen → **eine Position, zwei Varianten** | fehlt |
| Low Open Line | Cobra (Becken und Beine bleiben am Boden) | entspricht | ✅ | nur Baby-Kobra (anders: Hände leicht, Brust flach) → **neu: Kobra** |
| Full Open Line | Upward Dog | „Oberschenkel heben ab“ | ✅ | Upward Dog (`r001-8`) → Alias |
| Inverted V | Down Dog | „hoch in die Inverted V“, Walking Dog daraus | ✅ | Down Dog (`ya1`) → Alias |
| Power Squat | Chair (Utkatasana) | auch „tiefer Squat-Halt, Gewicht in den Fersen“, Twist-Kette aus Power Squat | ⚠️ **Chair, teils tiefer ausgeführt**. Kein Deep Squat. Tiefe als Variante | fehlt |
| Fold | Forward Fold | entspricht | ✅ | fehlt (nur breite und sitzende Vorbeuge) |
| Rising Lunge | Warrior I | im Warrior-Flow: „High Lunge → hintere Ferse ab, Warrior I“ | ⚠️ **High Lunge und Warrior I sind zwei Positionen**. Rising Lunge = Warrior I bestätigt, High Lunge fehlt im Glossar | Warrior I (`ya3`) → Alias; **High Lunge fehlt** |
| Deep Lunge | Low Lunge | „Deep Lunge mit Rotation“, „Deep Lunge → Hamstring Fold“ | ❓ Ob das hintere Knie am Boden ist, geht aus den Texten nicht eindeutig hervor → **Entscheidung E1** | Hüftbeuger-Dehnung im Kniestand (`st1`)? |
| Open Lunge | Warrior II | entspricht | ✅ | Warrior II (`ya4`) → Alias |
| Reverse Reach | Reverse Warrior | entspricht | ✅ | fehlt |
| Long Side Line | Side Angle | entspricht | ✅ | fehlt |
| Long Triangle | Trikonasana | entspricht | ✅ | Triangle (`ya5`) → Alias |
| Side Squat | Skandasana | entspricht | ✅ | fehlt |
| Airplane | Warrior III | gehalten 30–40 Sek. **und** „Airplane Balance ×4/Seite“ (dynamisch) | ⚠️ **eine Position mit dynamischer Variante** | Krieger III (`ya24`) → Alias |
| Open Balance | Half Moon | entspricht | ✅ | Halbmond (`ya25`) → Alias |
| Flow Link | Vinyasa | Abfolge Strong Line → Low Line → Open Line → Inverted V | ➡️ **kein Einzelelement, sondern ein Verbindungselement aus vier Positionen** (Ebene C) | fehlt |
| Half Arc / Full Arc | Half Bridge / Wheel | entspricht | ✅ | Schulterbrücke gehalten (`ya7`) → Alias; Rad (`jf18`) → Alias |
| Wide Lizard | Lizard | entspricht | ✅ | Eidechse (`st7`) → Alias |
| Staff Sit | Dandasana | entspricht | ✅ | fehlt |
| Humble Lunge | Humble Warrior | entspricht | ✅ | fehlt |
| Straight Lunge Fold | Pyramid | entspricht | ✅ | fehlt |
| Forearm Stand | Pincha | entspricht | ✅ | Unterarmstand (`ya17`) → Alias |
| Fersensitz | Vajrasana | entspricht; Regel: nie „Heldensitz“ sagen | ✅ | Position FS vorhanden |
| Knee Drive | Knee Drive | Stand: Knie hoch in den Stand; Unterarmstütz: Knie zum Oberarm | ⚠️ **zwei verschiedene Bewegungen gleichen Namens** → zwei IDs | fehlt |

**Weitere eigene Begriffe ohne Glossar** (Bedeutung aus den Texten abgeleitet, **von dir zu bestätigen**):
- Beast Hover = Knie 2–3 cm schweben, entspricht Beast `af2`
- Walking Dog = Fersen im Down Dog abwechselnd senken
- Squat Waves = federnde Kniebeugen
- Qi-Squat = Kniebeuge mit Armen nach vorn, beim Aufrichten öffnen
- Cossack Shifts
- Wave Unload: **keine Ausführungsbeschreibung gefunden** → offen
- Lymph Hopps = lockeres Hüpfen
- Golferswing, Dead Arms, Trunk Twist

---

## 2. Quellen erschließen: Vorgehen

**1. Extrahieren.** Alle Abfolgen werden maschinell zerlegt (Pfeilnotation und Blocktexte mit Zeit, Titel und Beschreibung).

| Quelle | Abfolgen |
|---|---|
| Journeys | 256 |
| Powerhouse | 60 |
| JIN | 70 |
| Werkstatt | 4 Flow-Blöcke |
| Pilates Teacher | 2 Stunden |
| Strength | Move Flows, Get-ups |

**2. Normalisieren.** Jeder Schritt wird über Glossar und Aliasse einer ID zugeordnet oder als „unbekannt“ markiert.

**3. Bündeln.** Gleiche Schrittfolgen werden zu *einer* kanonischen Folge zusammengefasst. Beispiel: „Zehn Stationen“ steht in Learn, Flow und Unleashed mehrfach, ist aber eine Kombination mit Lernstufen. Abweichende Folgen werden als **Variante** der Kanonischen geführt, nicht als neue Kombination.

**4. Einordnen.** Jede kanonische Folge bekommt eine Ebene:
- **D:** Kombination
- **C:** Verbindungselement
- **B:** dynamische Bewegung
- **Stunde/Block:** Stundenstruktur, nicht für LAB. Beispiele: „Pelvic Clock → Imprint → Knee Sways“ als Aufwärmblock, „Hollow → Side Plank → Dart“ als Haltezirkel.

**5. Herkunft.** Jeder Datensatz bekommt Quelle, Stunde, Block und Zeitmarke, z. B. `journeys:unleashed/POWER FLOW 12:00`.

**Erwartung (Schätzung, nicht gezählt):** Aus rund 390 Abfolgen werden voraussichtlich **25–40 kanonische Kombinationen und Verbindungselemente**. Der Rest sind Stundenblöcke, Wiederholungen oder Lernstufen derselben Folge.

---

## 3. Die 12 gewünschten Kombinationen

Für alle gilt:
- **Herkunft:** Journeys, außer wo vermerkt.
- **Dauer:** Die Zeiten stammen aus Stundenplänen und sind nicht gleich Dauer im Video. Die Dauer für Kurzformate wird aus der Dosis berechnet.
- **Formate:** F = Mini Flow, M = Daily Moves, S = Daily Stretch (aus Inhalt und Belastung abgeleitet, zu prüfen).

| # | Name | Ebene | Start → Ende | Schritte (Original) | Seitenlogik | Level · Belastung | Prinzipien | Formate | Offen |
|---|---|---|---|---|---|---|---|---|---|
| K1 | **Zehn Stationen** (Unleashed) | **D** | Stand → Stand | Power Squat → Fold → Strong Line → Push-up → Inverted V → Deep Lunge → Open Lunge → Reverse Reach → Airplane → Knee Drive in den Stand → Fuß absetzen → Power Squat → Fold → Strong Line → Inverted V → andere Seite | rechts komplett, dann links (MIRROR); Rückweg über Power Squat | 2–3 · Handgelenke, Schultern, Balance | RISE & FALL, MIRROR, BUILD | F (Teilsequenzen), M | Lernstufen Learn → Flow → Unleashed; Push-up optional; Varianten: Strength-Flow-Version mit Low Line, Full Open Line, Rising Lunge, Long Triangle, Side Squat |
| K2 | **Warrior Flow** | **D** | Down Dog → Kindshaltung | Down Dog → rechter Fuß vor → High Lunge → hintere Ferse ab, Warrior I → öffnen in Warrior II → Reverse Warrior → Side Angle → zurück Warrior II → Hände zum Boden → Fuß zurück, Down Dog → links gespiegelt → Kindshaltung | MIRROR, je Seite eine Runde | 1–2 · Beine, Hüfte | MIRROR, EXPAND, CLASSIC | F, M | Varianten: Werkstatt Flow Plus (W2 → Seitwinkel → Reverse, 1 Min/Seite), Chair-Variante, Dolphin-Übergang, Plank-Wave-Rückweg |
| K3 | **Twist-Kette** | **D (kurz)** | Power Squat → Fold | Power Squat → Twist rechts → Mitte → Twist links → Fold | ALT (rechts, links) | 1–2 · Beine, Wirbelsäule | SPIRAL | F, M | Variante Twisted Chair (je Seite 2 Min., gehalten) |
| K4 | **Sonnengruß A** | **D** | Stand → Stand | Arme hoch → Vorbeuge → halb hoch → Schritt/Sprung zurück → Plank → Chaturanga oder Knie ab → Kobra → Hund (5 Atemzüge) → Schritt nach vorn → halb hoch → Vorbeuge → aufrichten | beidseitig; Schritt-Bein wechselt | 1–2 · Handgelenke, Schultern | WAVE, RISE & FALL, CLASSIC, REWIND | F, M | Quelle Werkstatt (getimt: 3 Runden à ca. 70 Sek.); Journeys-Variante mit Half Lift; Jivamukti-Variante |
| K5 | **Sonnengruß B** (JOGA) | **D** | Power Squat → Flow Link | Power Squat → Fold → Strong Line → Low Line → Full Open Line → Inverted V → Rising Lunge rechts → Flow Link → Rising Lunge links → Flow Link | Rising Lunge rechts, dann links | 2 · Handgelenke, Schultern, Beine | WAVE, MIRROR | F, M | Ende auf Flow Link (Down Dog) statt Stand; für Loop geeignet |
| K6 | **Hand-Track** (Animal) | **D** | Loaded Beast → Loaded Beast | Loaded Beast → Wave Unload → Beast → Kick Through rechts → Beast → Kick Through links → Crab Reach → zurück Loaded Beast | ALT | 3 · Handgelenke, Schultern | CIRCLE, SPIRAL | F | **Wave Unload undefiniert**; Level 3 → nur advanced; Partner-Kombination „Forearm-Track“ (Forearm Hover → Sphinx Wave → Forearm Side Plank R/L → Child) für Handgelenk-Schonung |
| K7 | **Low-Lunge-Reise** (Original: „Traveling Lunge Wave“) | **D** | Stand → Stand | Fold → rechtes Bein weit zurück in Low Lunge → Becken-Welle vor/zurück 2–3× → zur Mitte durch tiefen Fold → linkes Bein zurück, Low Lunge → Becken-Welle 2–3× → Mitte, Fold, Roll Up | rechts, Mitte, links | 1 · Hüfte, Knie | WAVE, ROCK & ROLL, MIRROR | F, S | Grammatik Arrive → Move → Reduce: Wellen werden kleiner. Zweite Kandidatin: Low-Lunge-Exploration (Rock → Half-Split Rock → Activate → Rotate → Side Reach). **Welche meinst du?** → E4 |
| K8 | **Plank Wave** | **B/C** | Down Dog → Down Dog | Down Dog → Brustkorb nach vorn in die Plank (Ground: Knie am Boden / Float: Plank) → Becken zurück → Down Dog | beidseitig | 1–2 · Handgelenke | WAVE | F, M | **keine Kombination**, sondern eine dynamische Bewegung zwischen zwei Positionen |
| K9 | **Body Wave** | **B** | Stand → Stand | Knie → Becken → (untere) Wirbelsäule → Brust → Kopf, dann umkehren | beidseitig | 1 · gering | WAVE | F, M | **keine Kombination**; Varianten: Squat Waves, Sphinx Wave, Butterfly Wave, 90/90 Hip Wave (eigene Positionen) |
| K10 | **Aufstehen vom Boden** | **C mit Stufen** | Sitz/Boden → Stand | 3 Stufen: beide Hände/Stuhl → eine Hand → ohne Hände (Werkstatt); Strength: Rock and Roll Get-up, Schneidersitz Get-up mit Wochenprogression | je nach Variante; beide Kreuzungen | 1–3 · Knie, Hüfte | RISE | F, M | **Verbindungselement**, kein Flow. Varianten = Level. Deine Videos zeigen es auch (Abschnitt 8) |
| K11 | **Pilates Hollow-Kette** („The Line-Up“) | **Haltezirkel** | Rückenlage → Rückenlage | Hollow Hold → Side Plank rechts → Back Hold (Dart) → Side Plank links → Plank Hold → Hollow Hold, je 40 Sek., 15–20 Sek. Wechsel | rechts, links | 2–3 · Rumpf, Schultern | BUILD | M (Kraft); **nicht F** | Zirkel statischer Haltungen; die Wechsel sind Pausen, keine Übergänge. Für Mini Flow nur mit choreografischen Übergängen; wäre eine neue Variante → neu prüfen |
| K12 | **Mermaid-Kette** | **D (Reformer)** | – | Original (Powerhouse Reformer): Mermaid am Rahmen → Spine Stretch auf dem Carriage → Child's Pose | – | 1 | – | **nicht übertragbar** (Gerät) | **Matten-Alternative aus Chakra-Pilates:** Thread the Needle 3×/Seite → Arm Arcs 4× → Spine Twist 3×/Seite → Mermaid kurz. Welche gilt? → E5 |

**Weitere eigenständige Kombinationen** aus dem Bestand, für eine spätere Stufe vorgemerkt:
- Walking Dog → Deep Lunge mit Rotation
- Standing Side Reach → Roll Down → Walkout → Inverted V
- Power Squat → Airplane → Horse → Forearm Plank
- Chair → Low Lunge → Warrior II → Side Angle
- Warrior III → Standing Split → Dolphin
- Grasshopper-Aufbau (Balance)
- Energy-Routine: Wach-Klopfen → Bounce → Waves → Twists → Golferswing → Qi-Squat
- Swan Prep → Breaststroke Arms → Dart
- Roll Up → Teaser Prep → C-Curve
- Bird Dog → Knee Hover → Übergang in den Stand

**Teilsequenzen und Varianten:**
- Der Generator darf zusammenhängende Teilstücke einer freigegebenen Kombination nutzen, zum Beispiel aus K1 nur „Deep Lunge → Open Lunge → Reverse Reach → Airplane“, wenn das Teilstück **als Ausschnitt markiert** ist und Start und Ende erreichbar sind.
- Jede **veränderte** Folge (andere Reihenfolge, andere Schritte, andere Seitenlogik) ist eine **abgeleitete Variante mit eigenem Prüfstatus**. Die Freigabe des Originals gilt nicht für sie.

---

## 4. Bewegungen: Bestand, Ergänzung, neu

### 4.1 Bereits vollständig vorhanden: nur Alias oder JOGA-Name ergänzen (Datensatz bleibt, Prüfstand bleibt)
- Down Dog (`ya1`) = Inverted V
- Warrior I (`ya3`) = Rising Lunge
- Warrior II (`ya4`) = Open Lunge
- Triangle (`ya5`) = Long Triangle
- Krieger III (`ya24`) = Airplane
- Halbmond (`ya25`) = Open Balance
- Upward Dog (`r001-8`) = Full Open Line
- High Plank (`lab-highplank`) = Strong Line
- Schulterbrücke gehalten (`ya7`) = Half Arc
- Rad (`jf18`) = Full Arc
- Eidechse (`st7`) = Wide Lizard
- Unterarmstand (`ya17`) = Forearm Stand
- Beast (`af2`) = Beast Hover
- Katze-Kuh (`al3`), Thread the Needle (`yin-thread`), Taube (`ya9`), Krähe (`ya18`) …

Ein Alias ändert nur Namen, nicht die Ausführung. Ich schlage deshalb vor, dass **eine Alias-Ergänzung den Prüfstand nicht zurücksetzt**. → Entscheidung E2

### 4.2 Aus bestehenden Quellen ergänzbar (neue Datensätze mit Herkunft, Status „übernommen“)

| Familie | Kandidaten | Quelle |
|---|---|---|
| **Vinyasa-Grundbausteine (Vorrang)** | Chair/Power Squat, Forward Fold, Half Lift, Chaturanga/Low Line (Varianten Knie ab), Kobra (Low Open Line), Arme heben (Urdhva Hastasana) | Journeys, Werkstatt |
| Standing Flow | High Lunge, Reverse Warrior, Side Angle (Long Side Line), Side Squat, Humble Warrior, Pyramid, Twisted Chair, Horse Hold (Goddess) | Journeys, Werkstatt |
| Squat Flow | Squat Waves, Qi-Squat (mit Varianten: Armöffnung, Armkreis), Cossack Shifts, Power Squat Twist | Journeys |
| Lunge Flow | Low Lunge mit Becken-Welle, Half-Split Rock, Low/High Lunge Rotation (offen, geschlossen), High-Lunge-Pulses, Deep Lunge → Hamstring Fold | Journeys |
| Animal Flow | Crab Reach, Kick Through, Forearm Hover, Wave Unload (nach Klärung) | Journeys |
| Vinyasa (Verbindung) | Flow Link, Walkout, Walking Dog, Plank Wave | Journeys |
| Spinal Flow | Body Wave, Roll Down (stehend), Roll Up, Standing Wave, Body Circles im Vierfüßler | Journeys, Pilates |
| Seated / Floor | 90/90 Hip Wave, 90/90 Moon Sway, Butterfly Wave, Sphinx Wave, Knee Sways | JIN, Journeys |
| Pilates Flow | Roll Up, Half Roll Back, Teaser Prep, Rolling Like a Ball, Spine Twist, Spine Stretch Forward, Swan Prep, Breaststroke Arms, Dart, Single/Double Leg Stretch, Criss Cross, Side-Lying Series, Leg Pull Front, Single Leg Circle | Powerhouse, Pilates Teacher |
| Mobility | World's Greatest Stretch, Hip Hinge Drill, Schulter-Armkreise | Strength |
| Flowing Arts | Golferswing, Arm Swings, Trunk Twist, Dead Arms, Lymph Hopps, Body Shake (Schütteln) | Journeys/JIN; bestehende 24 Tai-Chi/Qigong-Datensätze bleiben |
| Verbindung Boden ↔ Stand | Aufstehen vom Boden (3 Stufen), Rock and Roll Get-up, Schneidersitz Get-up, Knee Hover → Stand | Werkstatt, Strength, Journeys |

Geschätzter Umfang: **60–80 neue Datensätze**, die meisten mit Ausführungstext und Dosis aus der Quelle.

### 4.3 Tatsächlich neu (keine Quelle gefunden)

**Vorgeschlagen und von dir als Kandidaten bestätigt:**
- Pivot-Seitenwechsel
- dynamische Taube
- Pilates Saw
- Down Dog mit Knie zur Nase
- dynamischer Hüftbeuger im Kniestand

**Aus deinen Videos** (sichtbar, aber in keiner Quelle beschrieben):
- **Windmühle** im breiten Stand
- **schwungvolle Vorbeuge** (Arme hoch → Schwung in die Vorbeuge)
- **Horse-Seitbeuge** mit Ellbogen zum Knie
- **Step-back Swings**
- **Squat Jumps**
- **Seitbeuge im Grätschsitz, dynamisch**

Die Namen sind Arbeitstitel nach dem Bild. Bestätigen musst du sie.

**Alle übrigen Vorschläge aus `LAB_Bibliothek_Luecken.md`** sind durch 4.2 abgedeckt oder bleiben offen, bis sie eindeutig zugeordnet sind.

---

## 5. Erforderliche Datenmodelländerungen

Alle Änderungen sind **additiv**. Bestehende IDs, `labReview`, `labEdgeReview` und gespeicherte Ideen bleiben gültig.

**A/B Bewegung** (Erweiterung des bestehenden Datensatzes):
- `level` (A oder B), `family` (Haupt), `families[]` (weitere), `principles[]`
- `jogaName`, `aliases[]`, `variants[{key, name, desc, lvl}]`
- `variantOf` (B verweist auf A, z. B. Warrior-Welle → Warrior II)
- `sideRef` bei einseitigen Bewegungen: `vorderes Bein`, `Standbein`, `belastete Seite` oder `gedehnte/arbeitende Seite`. Das Manuskript schreibt dann z. B. „rechtes Bein vorn“ statt „rechts“.
- `dose` zusätzlich in Atemzügen möglich (für Flows)
- `source[]` mit Herkunft und Zeitmarke

**C Verbindungselement** (neuer Typ, ersetzt schrittweise die heutigen Kanten):
- `id`, `from`, `to`, `kind`:
  - `funktionell`: technisch nötig, unauffällig
  - `organisch`: fließend, Teil der Bewegung
  - `choreografisch`: eigenständige, zeigbare Bewegung wie Step-through, Walkout oder Pivot
- `sideRef`, `support` (Stützpunkte vorher und nachher), `direction`, `weightShift`
- `sec` (bewegungsspezifische Dauer), `load`, `text`, `source`, Prüfstatus
- **Migration:** Jede der 140 heutigen Kantenrichtungen wird ein C-Datensatz `kind: funktionell` mit Text, Qualität und Prüfstatus aus `labEdgeReview`. Die Schlüssel (`DD>BE`) bleiben als ID. Erst geprüfte, ausdrücklich hochgestufte Kanten werden `organisch` oder `choreografisch`.
- **Zeitregel:** Ist ein choreografisches Verbindungselement als Schritt im Ablauf, zählt nur seine eigene Dauer. **Davor und danach wird keine zusätzliche Übergangszeit gerechnet.**

**D Kombination** (neuer Typ):
- `id`, `name`, `jogaName`, `start`, `end`
- `steps[{ref (A/B/C-ID), side, dose, note}]`
- `sideLogic` (mirror, alternate, bilateral, asymmetric), `rounds`, `stages` (z. B. Learn/Flow/Unleashed mit Unterschieden)
- `principles[]`, `formats[]`, `lvl`, `load`, Dauer aus den Schritten berechnet
- `parent` (bei Varianten), `excerptable` (Teilsequenzen erlaubt ja/nein), `source`, Prüfstatus

**Offene Korrekturen aus PR #26, im selben PR:**
1. Identische Belastungswarnungen fassen wir zu einer zusammen: „Handgelenke: 3 Bewegungen“.
2. Seitenwechsel bekommt eine eigene Zeile in der Zeitaufschlüsselung. Seitenwechsel in Übergängen zählt dort und nicht doppelt.
3. Seitendefinition über `sideRef` (siehe oben).
4. Bewegungsspezifische Übergangszeiten über `sec` je Verbindungselement statt pauschal 4 Sek.

**Auswirkungen auf Gespeichertes:**
- Alte Ideen enthalten nur Bewegungs-IDs mit `side` und rechnen unverändert, weil fehlende `sec` den bisherigen Wert 4/2 Sek. ergibt.
- `labEdgeReview` wird nicht umgeschrieben, sondern vom C-Typ gelesen.
- Keine automatische Speicherung migrierter Daten in Produktion. Migration testen wir zuerst in der Testumgebung mit einer Kopie der Live-Daten.

---

## 6. Fachliche Entscheidungen (von dir)

| # | Frage | Mein Vorschlag |
|---|---|---|
| E1 | Deep Lunge: hinteres Knie am Boden (= Low Lunge) oder schwebend (= Crescent/High Lunge tief)? | Aus den Texten nicht entscheidbar |
| E2 | Setzt eine Alias- oder Namensergänzung den Prüfstand zurück? | Nein, nur Ausführungsänderungen |
| E3 | Manuskript-Namen: Englisch (Down Dog, Warrior II) oder Deutsch (Herabschauender Hund, Krieger II)? Die LAB-Daten mischen heute beides | Englisch für Yoga- und Pilates-Standards, Deutsch für Alltagsbewegungen; JOGA-Name in Klammern, wo er Mehrwert hat |
| E4 | Low-Lunge-Reise = Traveling Lunge Wave oder Low-Lunge-Exploration (Rock → Half-Split …)? | beide aufnehmen, die Exploration als Variante |
| E5 | Mermaid-Kette: Matten-Version aus Chakra-Pilates statt Reformer? | ja |
| E6 | Wave Unload: Wie wird es ausgeführt? | offen |
| E7 | Hollow-Kette als Kraftzirkel nur für Daily Moves (nicht Mini Flow)? | ja |
| E8 | Tai Chi/Qigong für Mini Flow: einzeln oder nur als Blöcke? | einzeln, Eignung je Bewegung im Prüfpaket „Flowing Arts“ |
| E9 | Familie für Stand-Energie-Vokabular (Golferswing, Dead Arms, Hopps …): Flowing Arts oder eigene Familie „Energy“? | eigene Untergruppe „Energy“ unter Flowing Arts oder Standing Flow |
| E10 | Dürfen Teilsequenzen freigegebener Kombinationen ohne eigene Prüfung genutzt werden, wenn sie unverändert ausgeschnitten sind? | ja, wenn als ausschneidbar markiert; jede Veränderung = neue Prüfung |

---

## 7. Effiziente Prüfung: Pakete statt Einzeldatensätze

**Prinzip:** Du prüfst **Pakete**. Ein Paket ist eine Familie oder eine Kombination mit allen zugehörigen Bewegungen und Verbindungen.

**Innerhalb eines Pakets:**
- **Eindeutig** (direkt aus Quelle übernommen, Ausführungstext vorhanden, keine Abweichung): Freigabe gesammelt mit einem Klick.
- **Abgeleitet** (Felder wie Positionen oder Belastung von mir ergänzt): Ansicht nur der abgeleiteten Felder neben dem Quelltext, Sammelfreigabe oder gezielte Korrektur.
- **Unklar** (z. B. Deep Lunge, Wave Unload): Einzelentscheidung.

**Pakete (Schätzung):**

| Paket | Umfang | davon eindeutig |
|---|---|---|
| P1 Terminologie/Aliasse | ca. 25 Alias-Zuordnungen | fast alle |
| P2 Vinyasa-Grundbausteine | ca. 8 Bewegungen + Flow Link | hoch |
| P3 Sonnengruß A + B | 2 Kombinationen + Varianten | hoch |
| P4 Warrior Flow | 1 Kombination, ca. 6 Bewegungen, ca. 8 Verbindungen | mittel |
| P5 Zehn Stationen / Unleashed | 1 Kombination + Varianten, ca. 10 Bewegungen | mittel |
| P6 Squat Flow + Twist-Kette | ca. 6 Bewegungen, 1 Kombination | hoch |
| P7 Lunge Flow + Low-Lunge-Reise | ca. 6 Bewegungen, 1–2 Kombinationen | mittel |
| P8 Animal Flow + Hand-Track | ca. 6 Bewegungen, 1–2 Kombinationen | mittel (Wave Unload offen) |
| P9 Spinal/Wave | ca. 6 Bewegungen | hoch |
| P10 Pilates Flow | ca. 15 Bewegungen, 3–4 Ketten | hoch |
| P11 Seated/Floor | ca. 6 Bewegungen | hoch |
| P12 Flowing Arts | 24 bestehende + ca. 6 Energy-Bewegungen, Eignung für Mini Flow | mittel |
| P13 Boden ↔ Stand | Aufstehen mit Stufen, Get-ups | mittel |
| P14 Neue Bewegungen | 5 + bis zu 6 aus Videos | einzeln |

Dazu kommen die 140 heutigen Übergänge. Diese laufen weiter über die bestehende Übergangsprüfliste mit Sammelfreigabe.

**In der App:** Die bestehende Prüfliste bekommt nur einen **Paketfilter** und die Anzeige des Quelltextes. Neue Ansichten oder Funktionen kommen nicht dazu.

---

## 8. Referenzvideos: visuelle Auswertung

**Methode:** Für jedes Video habe ich Standbilder mit Zeitstempel erzeugt (Fokusvideos: 30 Bilder, übrige: 12) und die Bilder angesehen. Titel, Captions und Ton habe ich nicht ausgewertet. Overlay-Texte im Bild nenne ich nur, wo sie Dosierungen zeigen. Bei schnellen Bewegungen kann die Bildfolge Details verfehlen. Fußstellung, Tempo und Atem musst du bestätigen.

### 8.1 Fokusvideos

**V1 „Morgens die Steifheit …“** (`Download.mp4`, 34 Sek.)
- **Ablauf:** Rückenlage: Schulterbrücke dynamisch (Overlay 30×) → liegende Rotation, Knie angehoben (30× hin und her) → Happy Baby → liegender Twist mit angewinkelten Knien → liegende Rotation, Beine lang → Schnitt → Kniestand-Rückbeuge, Hände am Becken → Upward Dog. Overlays: je 1 Min.
- **Muster:** Boden-Routine Rückenlage → Kniestand → Bauchlage, Schnitte zwischen den Übungen, keine gezeigten Übergänge.
- **Kamera:** fest, bodennah, Füße zur Kamera.
- **Einordnung:** **identisch mit Referenz 001 im LAB.** Bestätigt den Daily-Stretch-Charakter.

**V2 „Die geilste Bewegungsroutine der Welt“** (46 Sek.)
- **Ablauf:** Stand: lockeres Federn/Schütteln → Arme hoch strecken → Rumpfschwung mit Beugen (Golferswing-artig) → Arme abwechselnd hoch/kreisen → Rumpfdrehung mit hängenden Armen → Schritt mit Drehung und Armschwung → Arme weit öffnen → breiter Stand mit Gewichtsverlagerung/Hocke → Sprung mit Armen hoch. Overlay: jede Übung 1 Min.
- **Einordnung:** **Energy-Stand-Routine**, nur Stand. Durchgehend dynamisch, mit Schnitten.
- **Abgleich mit der Quelle:** Entspricht weitgehend dem Journeys-Block „Wach-Klopfen → Bounce → Waves → Twists → Golferswing → Qi-Squat“. Ein weiterer Clip (`InDown` 30 Sek.) zeigt dasselbe Vokabular mit Overlay-Nummern: 1 Armswings, 2 Golferswings, 3 Marches, 4 Step-back Swings, 5 Hopps, 6 Dead Arms.

**V3 „Die geilste Bewegungsroutine fürs Hirn … Part 1“** (49 Sek.)
- **Ablauf:** Stand auf der Matte: Einbeinstand → Knie heben → Fuß/Bein kreisen → Knie heben mit gegengleicher Armbewegung → Arme über Kopf mit Knieheben, jeweils abwechselnd.
- **Einordnung:** **Koordination/Balance (Neuro)**, nur Stand, eine Kameraposition.

**V4 „Eine Minute … Runter. Bewegen. Wieder hoch.“** (6 Sek., wohl ein Ausschnitt)
- **Ablauf:** wiederholt Kniebeuge bis die Hände den Boden berühren → aufrichten. Rhythmisch, Stand ↔ Hocke.
- **Einordnung:** dynamische Bewegung Squat-to-Floor, Familie Squat.

**V5 „Aufstehen können wir alle …“** (22 Sek.)
- **Ablauf:** aus der Hocke ohne Hände über die Seite in den Sitz → Kreuzsitz → Grätschsitz → Seitbeuge zum Fuß, abwechselnd links/rechts, dynamisch.
- **Einordnung:** Verbindungselement Boden (Get-down) + sitzende dynamische Seitbeuge. Passt zu K10 „Aufstehen“.

**V6 „Bücken ist keine Altersfrage …“** (24 Sek.)
- **Ablauf:** Stand: Arme hoch → schwungvolle Vorbeuge (wiederholt) → breiter Stand, **Windmühle** (Hand zum gegenüberliegenden Fuß, anderer Arm zur Decke, abwechselnd) → Vorbeuge ↔ Aufrichten mit leichter Rückbeuge → **Horse Stance mit Seitbeuge/Ellbogen zum Knie**, abwechselnd → Arme hoch.
- **Einordnung:** Hinge- und Squat-Familie, dynamisch, alles im Stand. Ein Clip (`0e96c307`, 15 Sek.) zeigt fast dasselbe Vokabular plus Einbeinstand mit Bein nach hinten.

**V7 „Mit 56 trainiere ich Kraft …“** (24 Sek.)
- **Ablauf:** Beast: **Side Kick Through** (Overlay 3×10 je Seite) → Plank/Liegestütz → Plank mit Hand zur Gegenschulter bzw. Shoulder Taps.
- **Einordnung:** Animal Flow und Kraft, drei Übungen mit Schnitten.

### 8.2 Übrige Clips (Kurzbeschreibung des sichtbaren Inhalts)

| Datei | Länge | Sichtbarer Inhalt |
|---|---|---|
| `0e96c307` (2026-10-17) | 15 Sek. | Stand: Arme hoch, Horse-Seitbeuge, Windmühle, Vorbeuge-Schwung, Einbeinstand mit Bein nach hinten, Aufrichten mit Rückbeuge, Horse-Twist |
| `2cba0865` (2026-09-08) | 21 Sek. | Tiefe Hocke mit Gewichtsverlagerung (Cossack, tief) → Vierfüßler/Beast → Kniestand mit Armen vorn → Hocke (aus dem Kniestand hoch) |
| `69ee1057` InDown | 36 Sek. | Sprung Arme hoch → Ausfallschritt-Wechsel/Reverse Lunge → Kniestand → Einbeinstand Knie hoch, Arme hoch → Rückenlage Beinheben |
| `6c996fec` | 53 Sek. | Hopps → Squat Jumps → Plank → Squat mit Schritt zurück → Squat mit seitlichem Beinheben → Rückenlage (Ende) |
| `88e6a89f` (2026-09-02) | 30 Sek. | Vorbeuge → Marsch/Knie hoch → Ausfallschritt → Arme hoch → Einbeinstand mit Armen → Boden (Sitz/Rolle) |
| `c11f412a` InDown | 13 Sek. | Breite Hocke/Cossack (10× je Seite) → breite Vorbeuge mit Rotation, Arm zur Decke → Horse Stance halten (1 Min.) → Cossack mit Händen vorn |
| `fc1c187c` InDown | 30 Sek. | Energy-Stand: 1 Armswings, 2 Golferswings, 3 Marches, 4 Step-back Swings, 5 Hopps, 6 Dead Arms (Nummern als Overlay) |
| `Du_trainierst…` | 3:38 | **Longevity Flow** draußen auf der Matte, eine Kamera: Stand, ruhige Armbewegungen (Qigong-artig), weiter Stand mit Armen hoch, Airplane/Warrior III, Seitlage am Boden, zurück in den Stand. **Einziger durchgehender Flow im Material.** Lohnt eine Detailauswertung |
| `50e73100` (.mov) | 27 Sek. | Schreibtisch: Sitz mit Händen hinter dem Kopf und Rotation, Vorbeuge mit Händen am Tisch, Stand mit Arm hoch und Seitneigung |
| `d3014eb8` | 46 Sek. | Küche: Gespräch, Seitneigung mit Arm über Kopf (20×), Vorbeuge mit Händen an der Arbeitsplatte, tiefe Hocke (1 Min.) |
| `66e31fce` | 28 Sek. | kurze Ausschnitte: Langhantel, Kopfstand-Varianten draußen, Battle Rope; danach Gespräch im Auto |
| `v26044…d9dr77` | 1:44 | Gespräch im Sessel; eingeblendet Outdoor-JOGA (Stand, Arme hoch, Hocke) |
| `2a55f2d0` | 1:31 | Gespräch im Stand, keine Übung |
| `098b073f`, `2a02872e`, `392a5968`, `3c3d6dc2`, `6469c955`, `658a0b01`, `8969863f`, `cf2fdbf9`, `f41842e0` | je 8 Sek. – 1:37 | reine Sprech-Clips (Kamera nah, drinnen oder im Auto), keine Bewegung |
| `8d911325`, `ada9dc6f`, `bb0b8a4b` | 27–35 Sek. | Gehen/Vlog draußen bzw. Dänemark-Alltag, keine Übung |

### 8.3 Abgeleitete Muster deiner Bewegungssprache (aus den Bildern)
1. **Format:** fast immer *Übungsreihe mit Schnitten*, Overlay „jede Übung 1 Min.“ oder Wiederholungen, eine feste Kameraposition, Ganzkörper, frontal, Wohnzimmer. Das entspricht Daily Moves und Daily Stretch, **nicht** Mini Flow.
2. **Stand dominiert:** Energy-Vokabular (Armswings, Golferswing, Marches, Step-back Swings, Hopps, Dead Arms, Schütteln), Hinge (schwungvolle Vorbeuge, Vorbeuge ↔ Aufrichten), Squat/Horse (Horse-Seitbeuge, Windmühle, Cossack, Squat-to-Floor), Balance (Knie heben, Einbeinstand mit Armen).
3. **Boden** vor allem in der Morgenroutine (Referenz 001) und beim Thema „Runter und wieder hoch“.
4. **Animal Flow und Kraft:** Side Kick Through, Plank-Varianten.
5. **Choreografie im engeren Sinn** (durchgehende Verbindung ohne Schnitt) nur im **Longevity Flow**.

**Folgerung für die Bibliothek:**
- Die Videos liefern den Stand- und Squat-Wortschatz für Daily Moves. Davon fehlt im LAB fast alles.
- Für Mini Flows sind Journeys/Unleashed und der Longevity Flow die Referenz.
- Für Mini Flows in deiner Sprache fehlen eigene Referenzvideos. Das ist eine **inhaltliche** Lücke, keine technische.

---

## 9. Vorgeschlagene Reihenfolge nach Freigabe

1. **PR „Bibliothek V3“:**
   - Datenmodell additiv (A/B-Felder, C- und D-Typen, Migration der Kanten)
   - Korrekturen aus #26
   - Pakete P1–P3 (Terminologie, Vinyasa-Grundbausteine, Sonnengrüße)
   - Prüffilter nach Paket

   Alles als offene oder übernommene Datensätze mit Herkunft.
2. **PR „Bibliothek V3, Pakete P4–P13“** in einem oder zwei Schritten, je nach deinem Prüftempo.
3. **P14 (neue Bewegungen)** nach deiner Bestätigung der Arbeitstitel.
4. **Danach P1-d/e:** Mini-Flow-Generator in der von dir festgelegten Reihenfolge (Idee → Prinzip und Dramaturgie → Kombinationen und Elemente → organische Verbindungen → Prüfung → Kritik und Überarbeitung → Content), auf Basis der JOGA-Grammatik.

Mit jedem PR bleibt die Testumgebung getrennt, es gibt keinen Merge ohne deine Freigabe, und die Live-Version bleibt unverändert.
