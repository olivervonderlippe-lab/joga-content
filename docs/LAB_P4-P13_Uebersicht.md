# JOGA LAB – Pakete P4–P13: Überblick, Bündelung, Priorität (Stand 03.12.2026, nicht implementiert)

Grundlage: Import- und Migrationsplan (Abschnitt 3, 4.2, 7) und Referenzvideos. Mengen sind Schätzungen aus dem Plan, keine Zusage.

## Pakete einzeln
| Paket | Schwerpunkt | Bewegungen / Kombinationen | Quellen | Bedeutung für Flows | Prüfbedarf | Abhängigkeit Engine |
|---|---|---|---|---|---|---|
| P4 Warrior Flow | stehende Kette Down Dog → High Lunge → Warrior I/II → Reverse → Side Angle | ca. 6 / 1 (K2) | Journeys | hoch: klassischer Richtungs- und Ebenenwechsel | mittel | Seitenlogik MIRROR, Side-Angle-Handwahl, Varianten-Auswahl |
| P5 Zehn Stationen (Unleashed) | lange Stand-Boden-Stand-Kette mit Stufen | ca. 10 / 1 + Varianten (K1) | Journeys | hoch: komplette Dramaturgie | mittel | Stufen (Learn/Flow/Unleashed), Teilsequenzen (E10) |
| P6 Squat Flow + Twist-Kette | Squat Waves, Qi-Squat, Cossack, Power-Squat-Twist | ca. 6 / 1 (K3) | Journeys | hoch: Rotation, seitliche Verlagerung | hoch (neue Wellen, Rotationsrichtung) | Rotationsrichtung als Seitenbezug, ALT-Logik |
| P7 Lunge Flow + Low-Lunge-Reise | Becken-Welle, Half-Split Rock, Lunge-Rotation | ca. 6 / 1–2 (K7, E4) | Journeys | hoch: Welle + Reise über die Mitte | mittel | Wellen mit Atemphase, Wechsel über tiefe Vorbeuge (HUB) |
| P8 Animal Flow + Hand-Track | Loaded Beast, Crab Reach, Kick Through, Forearm Hover | ca. 6 / 1–2 (K6) | Journeys, Flow Builder | hoch: Rotation, Ebenenwechsel am Boden | mittel; Wave Unload offen (E6), Zählweisen af7/af9/af10 | Zustände Beast/Loaded Beast, Belastung Handgelenke |
| P9 Spinal/Wave | Body Wave, Roll Down/Up, Standing Wave, Vierfüßler-Kreise, Plank Wave (K8) | ca. 6 | Journeys, Pilates | sehr hoch: Kern des Flow-Charakters | hoch (Bewegungen schwer zu beschreiben) | Atemphasen, Welle als Prinzip, Verbindungselemente |
| P10 Pilates Flow | Roll Up, Teaser Prep, Rolling Like a Ball, Spine Twist, Hollow-Kette (K11), Mermaid Matte (K12) | ca. 15 / 3–4 | Powerhouse, Pilates Teacher, Chakra-Pilates | mittel: eher Kraft/Kontrolle | hoch (Umfang) | Haltezirkel für Daily Moves (E7), Zählweisen |
| P11 Seated/Floor | 90/90 Hip Wave, Moon Sway, Butterfly Wave, Sphinx Wave, Knee Sways | ca. 6 | JIN, Journeys | mittel-hoch: Bodenwellen | hoch | Wellen, Seitenbezug Rotationen |
| P12 Flowing Arts | 24 bestehende Tai Chi/Qigong + ca. 6 Energy | ca. 6 neu, 24 prüfen | Journeys, JIN, Videos (Energy) | mittel: Energy-Format, weniger Mini Flow | mittel (Eignung je Bewegung, E8/E9) | Familie Energy, Rhythmus statt Atemzüge |
| P13 Boden ↔ Stand | Aufstehen in 3 Stufen, Get-ups, Knee Hover → Stand (K10) | ca. 5–6 / 1 | Werkstatt, Strength, Journeys | hoch: Ebenenwechsel ohne Brüche | mittel | Verbindungselemente C, Stufen |

Dazu P14 (neu, ohne Quelle): Pivot-Seitenwechsel, dynamische Taube, Pilates Saw, Down Dog Knie zur Nase, dynamischer Hüftbeuger, 6 Bewegungen aus Videos. Einzeln, nach Bestätigung der Arbeitstitel.

## Festgelegte Reihenfolge (03.12.)
1. PR #27 abschließen, Freigaben sichern, mergen, nach Live übernehmen · 2. Bündel A · 3. Bündel B · 4. P1-d Choreografie-Engine · 5. erste echte Generierungstests · 6. Bündel C · 7. P1-e Statement-Engine · 8. P2 Vielfalt und Variation · 9. Bündel D nach Generierungsergebnissen, gewichtet auch für Daily Moves, Daily Stretch und hybride Formate.

Prüfform: Kombinationen als zusammenhängende Sequenzen; bei Einzelbewegungen nur neue, abgeleitete oder widersprüchliche Angaben; bestätigte Angaben nicht erneut.

## Vorschlag: vier Bündel statt zehn Prüfungen
1. **Bündel A – Verbindungen und Wellen (zuerst):** P9 + P13 + Pivot aus P14 + Horse Stance (für Pendel/HUB) + Verbindungselement Rückenlage → Vierfüßler (Gegenrichtung zum Rollen, Entscheidung 03.12.). Liefert die Verbindungselemente, ohne die die Engine nur Positionen aneinanderreiht. Ca. 15 Bewegungen, 3 Kombinationen.
2. **Bündel B – Stehende Flows mit Rotation und Richtungswechsel:** P4 + P6 + P7. Drei Kombinationen, ca. 18 Bewegungen; nutzt die Bausteine aus A und P2.
3. **Bündel C – Boden und Animal:** P8 + P11 (+ Zählweisen af7/af9/af10 klären). Ca. 12 Bewegungen, 2 Kombinationen; Wave Unload bleibt offen.
4. **Bündel D – Lange Ketten und Spezialformate (später):** P5 + P10 + P12. Größter Umfang, geringster Hebel für Mini Flow; Daily Moves und Energy profitieren.

Prüfaufwand je Bündel: Kombinationen als Ganzes prüfen (Ablauf, Übergänge, Zeit); Einzelbewegungen nur mit abgeleiteten Feldern; Eindeutiges gesammelt.

## Engine-Voraussetzungen (P1-d), die die Bündel brauchen
- Auswahl von Varianten nach Kontext (Side Angle Hand, Deep Lunge, Chaturanga).
- Seitenwechsel über HUB als Option, nicht Pflicht.
- Atemphasen für Wellen und Vinyasa.
- Nutzung freigegebener, als teilbar markierter Teilsequenzen (E10).
- Ausschluss offener Angaben (Zählweise offen, Wiederholung gesperrt, Variante offen) – bereits aktiv.
