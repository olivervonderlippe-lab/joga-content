# JOGA LAB – Korrekturen aus der fachlichen Prüfung vom 02.12.2026 (PR #27)

Alle Änderungen sind nicht fachlich freigegeben. Geänderte Datensätze haben eine höhere Version und liegen erneut zur Prüfung vor (E2). Unveränderte Bewegungen, Übergänge und Freigaben bleiben wie sie sind. In der App: BEWEGUNGEN PRÜFEN → Filter „GEÄNDERT 02.12.“ und „KONSISTENZ“.

## 1. Geänderte Bewegungsdatensätze
| Bewegung | Änderung | Version |
|---|---|---|
| Chaturanga | Knie-Variante: Schultern, Hüfte, Knie in einer Linie (nicht Knie-Brust-Kinn), Position Knie-Stütz. Voll: endet im tiefen Stütz, nicht in Bauchlage; direkter Weg in Upward Dog. Keine Wiederholungsdosis mehr (Einweg-Bewegung ohne Rückbewegung), Mini Flow 2–4 Sek. | 2 |
| Knie-Brust-Kinn (neu) | eigene Bewegung, endet mit Brust und Kinn am Boden | 1 |
| 90/90-Sitz (st8) | nur statisch, Wiederholungsdosis entfernt, verknüpft mit Hip Switches | 3 |
| Hip Switches (neu) | dynamisch, 6–12 je Seite (aus der bisherigen Notiz), Rückbewegung definiert | 1 |
| Liegende Rotation, Beine gestreckt (r001-6) | Varianten A (ein Bein, Seite = bewegtes Bein) und B (beide Beine, Seite = Bewegungsrichtung), eigene Werte; Zuordnung zu Referenz 001 offen | 3 |
| Side Angle | beide Varianten mit eigenem Zustand und eigener Belastung; Handposition innen/außen erfasst | 2 |
| Upward Salute | Ausführung, Endposition (Arme über dem Kopf) und Rückbewegung präzisiert | 2 |
| Chair / Power Squat tief | „tief“ abgegrenzt: Oberschenkel annähernd parallel, Gewicht über den ganzen Fuß | 2 |
| Baby-Kobra | Mini Flow 3–5 Sek. | 3 |
| Upward Dog | Alternative zur Handgelenksentlastung: Baby-Kobra oder Sphinx statt pauschal Cobra | 3 |
| Vierfüßler auf den Rücken rollen | Mini Flow 4–8 Sek.; Richtung Vierfüßler → Rücken; Rollseite offen | 2 |
| Couch Stretch | vom Low Lunge abgegrenzt (hinterer Unterschenkel an der Wand) | 3 |

Kombinationen mit neuer Version (2): Flow Link Ground und Flight, Sonnengruß A, A härter, B, B Ground, B Flight.

## 2. Technische Körperzustände
Die Positionsfamilien bleiben. Neu ist ein Zustand je Bewegung (`state`, bei Bewegungen mit anderem Ende zusätzlich `endState`). Wege und Übergänge laufen weiter über die Position; Einstieg (`inp`) und Ausstieg (`out`) sind davon getrennt.

| Familie | Zustände |
|---|---|
| Beast | Beast (gleichmäßig auf Händen und Füßen) · Loaded Beast (Gewicht nach hinten auf die Füße) |
| Stehende Vorbeuge | Forward Fold · Half Lift |
| Stand | aufrechter Stand · Arme über dem Kopf · Chair/Power Squat |
| Warrior-II-Stand | Warrior II · Reverse Warrior · Side Angle Unterarm · Side Angle Hand |
| Bauchlage | Bauchlage · Baby-Kobra · Cobra · Sphinx · Knie-Brust-Kinn |
| Rückenlage | Rückenlage · Schulterbrücke angehoben |
| Low Lunge | Low Lunge · Couch Stretch |
| Liegestütz | Liegestütz · tiefer Stütz (Chaturanga-Ende) |
| Knie-Stütz (neu) | Knie-Stütz · tiefer Knie-Stütz |
| Crab / Reverse Tabletop | waren schon eigene Positionen, keine Änderung |

## 3. Belastung
Siehe docs/LAB_Belastungsregeln.md. Keine Änderung an Werten oder Regeln.

## 4. Automatisierte Konsistenzprüfung
Stand: automatisch erzeugt aus libCheck() am 02.12.2026. Fehler: 3, Hinweise: 33.

### Statisch mit Wiederholungen (0)
Keine.

### Wiederholungen ohne Rückbewegung (5)
- hinweis · Nordic Curl (kr8): Endet in einer anderen Position (Bauchlage), Wiederholungen bis 5 ohne definierte Rückbewegung
- hinweis · Under Switch (Beast zu Crab) (af9): Endet in einer anderen Position (Crab), Wiederholungen bis 3 ohne definierte Rückbewegung
- hinweis · Vorwärtsrolle (jf1): Endet in einer anderen Position (Sitz), Wiederholungen bis 3 ohne definierte Rückbewegung
- hinweis · Rückwärtsrolle, vereinfacht (jf10): Endet in einer anderen Position (Rückenlage), Wiederholungen bis 3 ohne definierte Rückbewegung
- hinweis · Knie-Gleichgewicht (jf11): Endet in einer anderen Position (Vierfüßler), Wiederholungen bis 5 ohne definierte Rückbewegung

### Zählweise unklar (3)
- fehler · Side Kick Through (af7): Abwechselnde Bewegung mit Wiederholungen: Zählweise „offen“ (insgesamt, je Seite oder Zyklen)
- fehler · Under Switch (Beast zu Crab) (af9): Abwechselnde Bewegung mit Wiederholungen: Zählweise „offen“ (insgesamt, je Seite oder Zyklen)
- fehler · Front Step (af10): Abwechselnde Bewegung mit Wiederholungen: Zählweise „offen“ (insgesamt, je Seite oder Zyklen)

### Seitenangabe nicht eindeutig (23)
- hinweis · Sitzender Twist (ya14): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Seitliche Krähe (ya19): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Beinrückseite liegend (st2): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Brustwirbel-Rotation in Seitlage (Open Book) (st3): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Brustdehnung am Türrahmen (st5): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · 90/90-Sitz (st8): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Figure Four (Piriformis) (st9): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Wadendehnung an der Wand (st10): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Nackendehnung (Levator) (st11): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · PNF Beinrückseite (st13): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Schulter Cross-Body (st15): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Scorpion Reach (af6): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Ein Knie zur Brust (al1): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Krokodil (al7): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Hüftbeuger-Dehnung liegend (al9): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Gekreuzte Knie-Rotation (bt4): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Nackendehnung im Liegen (bt10): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Halber Schmetterling (yin-hb): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Hirsch (Deer) (yin-deer): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Halber Frosch (yin-hrf): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Thread the Needle (yin-thread): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Banane (Seitbeuge liegend) (yin-banana): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?
- hinweis · Seitbeuge im Sitzen (yin-ssb): Seitenangabe nicht eindeutig („arbeitende Seite“): vorderes Bein, bewegtes Bein, Stützseite, Bewegungsrichtung oder gedehnte Seite?

### Körperzustand (0)
Keine.

### Varianten (0)
Keine.

### Kombinationen (5)
- hinweis · Sonnengruß B mit Rising Lunge (combo:k-sun-b): Schritt 4 (Chaturanga): Variante nicht festgelegt
- hinweis · Horse-Lunge-Airplane-Pendel (combo:k-pendel): Schritt 2 (Deep Lunge): Variante nicht festgelegt
- hinweis · Horse-Lunge-Airplane-Pendel (combo:k-pendel): Schritt 4 (Deep Lunge): Variante nicht festgelegt
- hinweis · Horse-Lunge-Airplane-Pendel (combo:k-pendel): Schritt 6 (Deep Lunge): Variante nicht festgelegt
- hinweis · Horse-Lunge-Airplane-Pendel (combo:k-pendel): Schritt 8 (Deep Lunge): Variante nicht festgelegt

### Wave Unload (0)
Keine.
