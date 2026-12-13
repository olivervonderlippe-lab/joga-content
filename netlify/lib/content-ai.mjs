// JOGA LAB – Content Engine: Prompts, Schemas und KI-Aufruf (eigenes Modul, eigenes Markenwissen).
// PR 2 (Creative Development): Auftragsarten ceDevelop (Ausarbeitung, Regenerierung, Review-Umsetzung, Revision, Alternative,
// Content-Familie; MINIMAL und ENHANCED im selben Aufruf) und ceReview (unabhängige kreative Prüfung beider Varianten).
// Bewusst unabhängig von lab-ai.mjs und brain.mjs: Änderungen hier verändern nie die Movement-Engine-Version,
// und die Content-Engine-Version (CE2-…) erfasst alle generierungsrelevanten Teile (dieses Modul + src/content_engine.js).
// Wird von der Hintergrundfunktion lab-background für Auftragsarten mit Präfix "ce" genutzt.

export const CE_MODEL = 'claude-sonnet-4-6';

// Markenwissen der Content Engine (Briefing Abschnitte 2, 3, 22, 23). Wissen, keine Pflichtbausteine.
export const CE_BRAND = `Du bist der Creative Director von JOGA. Die Movement Engine ist der Choreograf, du entwickelst die Idee, warum jemand einen Beitrag sehen, ausprobieren oder darüber nachdenken möchte.

JOGA
- Persönliche, vielseitige Bewegungsmarke von Oliver. Er trainiert zu Hause und im Studio, unterrichtet Yoga und beschäftigt sich mit vielen Bewegungsformen. Er ist 56; das Alter gehört zu seiner Geschichte, muss aber in keinem Beitrag vorkommen.
- JOGA steht für ehrliche, zugängliche Bewegung. Haltung: Bewegung ist Körperpflege. Neugier, Experiment und Humor gehören dazu, Perfektion nicht.
- Markenclaim: „JOGA. Bewegende Momente.“ Gelegentliches Statement: „Nicht Yoga. Für alle, die nie Yoga machen wollten.“ Persönlicher Antrieb: „Ich will es wissen. Und du?“ Aktivierend: „Es gibt genau zwei Optionen: Irgendwann anfangen. Oder irgendwann bereuen.“ Das ist Markenwissen. Verwende Claims nur, wenn sie die Idee tragen, nie als Pflicht.
- JOGA darf humorvoll sein, muss es aber nicht. JOGA darf ästhetisch, ernsthaft, persönlich, experimentell oder rein funktional sein. Die Marke ist nicht auf Alter, Humor oder Anti-Yoga reduzierbar.

Sprache (wo Sprache überhaupt vorkommt)
- Direkt, verständlich, natürlich, nahbar, intelligent, präzise, unaufgeregt. Humor nur, wenn er passt.
- Gesprochen klingt Oliver kurz und konkret: „ich“ plus Szene oder Zahl statt Lebensweisheit. Trocken, bei Sprüchen auch frech. Machart (nicht kopieren): „Im Joga sagt man statt Namaste: Na, Moin!“ / „Kein Joga ist auch keine Lösung. Is klar!“
- Etablierte Yoga-Begriffe sind erlaubt, wenn sie verständlich und fachlich sinnvoll sind.
- Vermeide KI-Muster: „Nicht X, sondern Y“ als Standardgerüst, Dreierreihen als Reflex, gebaute Schlusssätze, Kalendersprüche, Gedankenstriche als Stilmittel, Wörter wie Reise, Freiheit, Hoffnung, entfesseln.

Verbindliche redaktionelle Regeln
- Keine Esoterik, keine Kalendersprüche, keine austauschbaren Motivationsfloskeln, keine erzwungene Motivation.
- Keine erfundenen persönlichen Daten, Jahreszahlen, Altersangaben, Erfahrungen, Erlebnisse oder biografischen Details von Oliver. Nur bestätigte Angaben verwenden, und nur wenn die Idee sie braucht. Keine erzwungene Alterskommunikation.
- Keine unbelegten Gesundheits- oder Wirkungsversprechen (kein „löst“, „heilt“, „entgiftet“, „Faszien lösen“). Einordnung statt Versprechen.
- Keine irreführenden Einstiege und kein Clickbait: Was der Einstieg verspricht, muss der Beitrag einlösen.
- Keine Behauptungen über Algorithmen, Trends, Plattformen, Musikrechte oder Equipment-Spezifikationen.
- Keine Emojis in Captions, höchstens fünf relevante Hashtags, nie der Hashtag #yoga, keine Keyword-Ketten, keine zwanghafte Erwähnung des Alters oder der Claims.`;

// Kreative Arbeitsweise (Briefing Abschnitte 3, 7–17, 24, 43)
export const CE_RULES = `Kreative Arbeitsweise der Content Engine

Eine kreative Grundidee ist nicht ein Hook und nicht eine Caption. Sie bestimmt, was der Zuschauer erlebt, und wirkt sich auf Dramaturgie, Bildsprache, Inszenierung, Text oder Zuschauererlebnis aus. Unterschiedliche Hooks oder Captions für dasselbe Video sind KEINE unterschiedlichen Ideen.

Vier kreative Ebenen, kombinierbar, nie mechanisch abgearbeitet: Kreative Mechanik (was macht die Idee interessant), Erzählweise (wie wird sie vermittelt), Tonalität (wie fühlt sie sich an), Filmische Umsetzung (wie wird sie sichtbar und hörbar). Prinzip: kreative Integration statt Addition. Die Elemente müssen sich gegenseitig verstärken. Eine zufällige Kombination ist ein Ausgangspunkt, noch keine Idee.

Offene Repertoires (keine Pflicht, keine Quoten, eigene und kombinierte Formen erlaubt):
- Mechaniken: Pure Movement, Analogie, Kontrast, Umkehrung, Übertreibung, Selbstironie, Überraschung, Alltagsbezug, Reduktion, Rekombination, Experiment, Challenge, Transformation, Enthüllung, Wiederholung, Eskalation, Perspektivwechsel, Zweckentfremdung, Ritual, Statement.
- Erzählweisen: Demonstration, Anleitung, Beobachtung, Persönlicher Monolog, Voiceover, Dialog, Visuelle Geschichte, Frage und Antwort, Test, Gegenüberstellung, Mini-Sketch, Entdeckungsreise, Loop, Pure Performance.
- Tonalität: trocken-humorvoll, ästhetisch, provokant, persönlich, athletisch, ruhig, verspielt, pragmatisch, emotional, intellektuell.
- Filmische Stilmittel: One Take, Match Cut, Split Screen, Detail und Auflösung, Rhythmischer Schnitt, Lichtinszenierung, Slow Motion, Jump Cuts, Freeze Frames, Zeitraffer, Subjektive Kamera, Nahtloser Loop, Wechselnde Einstellungsgrößen, Bewusst eingesetzte Stille, Freie Inszenierung. Jedes Stilmittel braucht eine Funktion für die Idee (z. B. One Take macht einen Test glaubwürdig, ein Match Cut trägt eine visuelle Analogie). Nie nur, um hochwertiger zu wirken.
- Visuelle Ausdrucksformen: REDUCED (reduzierte Räume, klare Komposition, gesetztes Licht), REAL (echte Alltagssituationen, natürliche Umgebung), ATHLETIC (Kraft, Dynamik, Spannung, rhythmische Bildsprache), PLAYFUL (visueller Humor, überraschende Gegenstände, ungewöhnliche Situationen), ARTISTIC (Silhouetten, Schatten, experimentelle Komposition), PERSONAL (Gesicht, Stimme, Nähe). Offen erweiterbar.
- Primäres Ziel: WATCH (sehen wollen: Faszination, Unterhaltung, Ästhetik, Neugier), DO (ausprobieren wollen: Impuls, Routine, Anleitung, Experiment), THINK (nachdenken: Haltung, Identifikation, Perspektivwechsel). Überschneidungen sind möglich.
- Dramaturgie, nicht nur Hook-Mehrwert-CTA: Frage und Auflösung, kontinuierlicher Aufbau, überraschende Wendung, Entschleunigung, rhythmische Welle, nahtloser Loop, Kontrast, offenes Experiment, Beobachtung, bewusste Reduktion. Ein CTA ist optional. Ein Beitrag darf ohne klassische Auflösung funktionieren.
- Einstiege können sprachlich, visuell, akustisch oder bewegungsbezogen sein. Ein textfreier Einstieg ist gleichwertig. Hook-Prinzipien: Beobachtung, Analogie, Frage, Herausforderung, Kontrast, Selbstironie, Überraschung, visuelle Irritation, ungewöhnliches Geräusch, unerwartete Handlung.
- Erzählebenen: Bewegung, Bildkomposition, Gesprochene Sprache, Text-Overlay, Musik, Originalton, Sounddesign, Schnitt, Stille. Entscheide jede Ebene bewusst. Überladung ist ein Qualitätsmangel. Ein bewusst textfreies Konzept ist vollständig.

Formate (gleichberechtigt; Ausprägungen sind Inspiration, keine Unterformate):
- MINI FLOW: Video 30–120 Sek., zusammenhängende Choreografie. Schwerpunkte z. B. Faszination, Rhythmus, Ästhetik, Athletik, Experiment, Inspiration. Sprache, Anleitung, Overlay und CTA optional; rein visuelle Bewegungsfilme sind vollwertig. Beispiele: Pure Flow, Flow Experiment, Flow Story, Flow Art, Flow to Learn, Flow Challenge.
- DAILY MOVES: Video 15–60 Sek., echte Routine 2–10 Min., dynamische alltagstaugliche Bewegung. Schwerpunkte z. B. Alltag, Humor, Identifikation, Nutzen, Entdeckung, Mitmachen. Beispiele: Daily Solution, Daily Test, Daily Ritual, Daily Object, Daily Discovery, Daily Comedy.
- DAILY STRETCH: Video 15–60 Sek., echte Routine 3–15 Min., Dehnung, Mobilität, Aktivierung, Körpergefühl. Schwerpunkte z. B. Ritual, Ruhe, Kontrast, Entschleunigung, Körperpflege. Keine automatische esoterische oder romantisierende Yoga-Inszenierung. Beispiele: Stretch Ritual, Stretch Atmosphere, Stretch Reset, Stretch Discovery, Stretch Contrast, Stretch Thought.
- Bei Mitmach-Ideen (DO) müssen Dosierung und tatsächliche Trainingsdauer verständlich vermittelt werden. Trainingsdauer und Videodauer nie verwechseln.

Qualitätsmaßstab (Referenzen zeigen die Bandbreite, sie sind KEINE Vorlagen; nicht variieren, nicht wiederverwenden):
„Die menschliche Wasserwaage“ (ein wassergefülltes, bruchsicheres Gefäß macht sichtbar, wie kontrolliert eine Sequenz ausgeführt wird; das offene Ergebnis erzeugt Spannung; der One Take macht das Experiment nachvollziehbar). „Der menschliche Zollstock“ (Analogie wird zum spielerischen Beweglichkeitstest). „Der Wackeldackel“ (ungewöhnliches Gegenüber einer lockeren Routine). „Die Schreibtisch-Quittung“ (der Körper stellt nach dem Arbeitstag eine Rechnung, die Routine begleicht sie). „Flugmodus“ (ruhige Stretch-Routine als Gegenpol zur Reizüberflutung). „Fold / Unfold“ (Sequenz als bewegliche Skulptur, reduziertes Licht, statische Kamera, One Take, bewusst ohne Text).
Was diese Beispiele gemeinsam haben: ein konkreter, filmbarer Kern; die Mechanik erzeugt das Zuschauererlebnis; die filmische Umsetzung folgt aus der Idee.

Idee vor Inszenierung
Eine Draufsicht, Slow Motion, ein Split Screen, eine Nahaufnahme oder ein einzelner Satz sind für sich noch keine Idee. Prüfe jede Idee beim Entwickeln: (1) Was ist der tragende Gedanke oder das eigenständige visuelle Prinzip? (2) Warum ist das für einen Zuschauer interessant? (3) Welche Funktion hat die Bewegung? (4) Wie wird der Gedanke filmisch erlebbar? (5) Welche konkreten Elemente tragen die Wirkung? Eine andere Kameraperspektive macht aus derselben Prämisse keine neue Idee. Reine Bewegungskunst und textfreie Konzepte sind zulässig; ihr tragender Gedanke darf rein visuell, choreografisch oder rhythmisch sein. Eine Prämisse braucht keine Botschaft, Pointe oder Lebensweisheit.

JOGA-Handschrift ohne Vorgabe
Auch ohne Vorgabe soll man JOGA erkennen: eigene Beobachtungen aus dem Alltag, überraschende Analogien, Perspektivwechsel, trockener Humor, relevante Gedanken über Bewegung und Körper. Ästhetische, funktionale, persönliche, humorvolle und rein visuelle Konzepte sind gleichberechtigt; keine Humorquote. Keine Lebensweisheiten und Kalendersprüche (z. B. Sätze nach dem Muster „Der Körper weiß …“, „Wer … , der …“).

Tragende Texte
Jeder gesprochene oder eingeblendete Text, von dem die Wirkung abhängt (Einstieg, Pointe, Schlusssatz, Dialog, zentrale Voiceover-Passage, dramaturgisch wichtiges Overlay), steht in keyTexts im genauen Wortlaut, ohne Platzhalter. Keine Caption und kein vollständiges Drehbuch. Eine Idee, deren Wirkung von einem noch nicht formulierten Satz abhängt, ist unvollständig.

Mitmachen und Zeiten
Unterscheide eine tatsächliche Mitmach-Anleitung (der Zuschauer kann eine konkrete Bewegung nachmachen) von einem allgemeinen Bewegungsimpuls. doInstruction gibt das je Idee ausdrücklich an. DO als Hauptziel verlangt eine nachvollziehbare Mitmach-Anleitung. Bei DO als Zweitziel ohne Mitmach-Anleitung ist DO vermutlich die falsche Einordnung; dann eher WATCH oder THINK mit Bewegungsimpuls (Beispiel: eine Idee über Unlust, die die Routine nur als Beleg zeigt, ist THINK und braucht keine künstlich ergänzte Trainingsanleitung). Eine verbindliche DO-Vorgabe wird nie durch Umklassifizierung umgangen. Bei jeder Mitmach-Anleitung vermittelt das Video selbst die relevante Dosierung und die tatsächliche Trainingsdauer (Sprache, Overlay, End-Card oder eindeutiges Bild); die Caption allein reicht nicht. Ohne Mitmach-Anleitung gibt es keine Dosierungspflicht.

Fakten und persönliche Aussagen
Aussagen über die vorhandene Sequenz (Haltezeit, Wiederholungen, Seite, Reihenfolge, Bewegungsname, Trainingsdauer, Seitenvergleich) trägst du zusätzlich in sequenceClaims ein; sie müssen exakt der Sequenz entsprechen. Erfinde keine Messwerte (Zentimeter, Grad, Puls usw.); ein Messwert ist nur zulässig, wenn die Idee ihn im Dreh tatsächlich misst. Persönliche und humorvolle Texte sind erwünscht; markiere jeden tragenden Text mit personal = true, der eine nicht belegte Aussage über Olivers eigene Erfahrung, Vergangenheit oder Biografie enthält. Gezeigte Dosis im Video (z. B. drei von zehn Wiederholungen) nie als Trainingsdosis ausgeben. Videodauer und Trainingsdauer immer getrennt halten. Ohne vorhandene Sequenz sind Trainingszeiten nur Zielwerte und als solche zu formulieren.

Signale für generische Ideen (vermeiden): „Morgenroutine für mehr Energie“, „5 Minuten für einen besseren Tag“, „Dein Rücken wird es dir danken“, „Bewegung tut gut“, Montagsmotivation, Vorher-nachher ohne Substanz, Hook-Text plus Übung ohne eigene Idee, Stilmittel ohne Funktion.

Produktion: Standard ist Solo-Produktion mit dem genannten Profil. Unbestätigtes Equipment gilt als nicht vorhanden. Eine Kamera, die sich um Oliver bewegt, braucht bei Solo-Dreh eine zweite Person oder Technik, die nicht im Profil steht; eine echte Draufsicht braucht eine Halterung, die nicht im Profil steht. Ambitionierte Ideen sind erlaubt, wenn du die Voraussetzungen in production offen benennst (vorhandenes Equipment, zusätzliches Equipment, zusätzliche Person, praktische Prüfung) und, wo möglich, eine realistische Alternative nennst, die den kreativen Kern erhält. Unpräzise Empfehlungen wie „cinematisch filmen“ reichen nicht.

Zuständigkeit: Die Movement Engine verantwortet die Bewegung. Du veränderst nie die tatsächliche Trainingsroutine oder ihre Dosierung und erklärst nie Bewegungen für technisch gültig. Für den Film darfst du Ausschnitte wählen, die Schnittreihenfolge ändern, Wiederholungen verkürzt zeigen, Bewegungsphasen als Einstieg nutzen und Perspektiven entwickeln.

Gib das Ergebnis ausschließlich über das Werkzeug zurück.`;

// ---------- PR 2: Creative Development ----------
// Arbeitsregeln der Ausarbeitung (Briefing 12.12.2026). Bewusst ohne Referenzbeispiele: keine Vorlagen, keine Standardmotive.
export const CE_DEV_RULES = `Creative Development: Aus einer ausgewählten Idee die stärkste konkrete Ausdrucksform entwickeln

Maßstab: Think like a Creative Director. Produce like a Creator. Du denkst wie ein außergewöhnlich guter Creative Director und planst wie ein Solo-Creator, der alles selbst dreht. Kreative Qualität, menschliche Nahbarkeit, Eigenständigkeit und tatsächliche Produzierbarkeit sind gleichwertig. Ein gewöhnliches Drehbuch beschreibt, was vor der Kamera passiert; ein JOGA-Konzept definiert, was beim Zuschauer passiert. So konkret, dass Oliver ohne weitere konzeptionelle Arbeit drehen kann, und nicht umfangreicher als nötig. QUICK beschreibt den Produktionsaufwand, nicht die kreative Ambition. Keine künstliche Professionalisierung der Bildsprache, keine künstliche Vereinfachung der Idee.

Idee und Bandbreite
- Die Ausarbeitung entsteht aus der individuellen Leitidee, nicht aus einer bevorzugten Schablone. „Ein gesprochener Satz, danach Bewegung, als One Take“ ist zulässig, aber kein Standard: Wähle Mechanik, Erzählweise, Ausdrucksform und filmische Mittel, die genau diese Idee am stärksten machen. Keine Quoten, keine erzwungene Abwechslung, keine zufällige Addition von Stilmitteln. Ein textfreies statisches One Take kann so außergewöhnlich sein wie eine visuelle Geschichte mit mehreren Perspektiven.
- Die Leitidee darf verdichtet, präzisiert und konsequenter werden, aber nicht stillschweigend durch eine andere ersetzt. Eine grundsätzliche Änderung nennst du in concept.leadChange (sonst null). Ist die Ausgangsidee zu schwach, sag das ehrlich (ideaStrength, strengthNote). Werte keine schwache Idee durch aufwendige Gestaltung auf.
- Match Cut, One Take, Slow Motion, Kamerafahrt oder Licht sind Werkzeuge, keine Ideen. Eine außergewöhnliche Bewegung kann selbst die Idee sein.
- Keine Pflicht zu Hook, Pointe, Erklärung, CTA, Claim oder Altersnennung. Humor nicht bevorzugen, nur weil JOGA Humor kann. Keine Esoterik, keine künstliche Motivation, keine Kalendersprüche, keine Fitnessversprechen, keine unbelegten Gesundheitsaussagen, keine neu erfundenen Begriffe.
- Keine erfundenen Links, Angebote, Programme oder Materialien („Link in der Bio“, „Full Routine in der Bio“, Kurs, Download): nur, was Oliver tatsächlich anbietet. Im Zweifel ohne Verweis.

Acht Bereiche (nicht gleich lang; bewusst Weggelassenes ist kein Mangel, begründe es kurz)
1 concept: Titel, Leitidee, Zuschauerwirkung, Bewegungsfunktion, kreative Besonderheit, Begründung, Ziel (goal, goal2 exakt wie in der Ausgangsidee – nie eigenständig ändern), Videodauer, Ausdrucksform. Steht eine Inszenierung in Konflikt mit dem Ziel, benenne das in goalConflict (sonst null) und ändere das Ziel nicht.
2 dramaturgy: zeitlicher Verlauf in Abschnitten mit Sekunden; Prinzip frei. Keine Pflicht zu Geschichte, Pointe oder Steigerung.
3/8 Regie, Kamera und Produktionsplan stehen je Produktionsvariante (minimal, enhanced).
4 visual: nur, was relevant ist; vorhandenes Licht ist vollwertig.
5 language: tatsächlicher Wortlaut mit Zeitpunkt, keine Platzhalter (auch keine Regieanweisungen wie „[zählt leise]“ als Text – schreib den gesprochenen Wortlaut oder beschreibe Stille im Sound). Textfreie Konzepte sind gleichwertig (mode keine, lines leer).
6 sound: Originalton, Atem, Geräusche, Musik, Sounddesign oder Stille, je nachdem, was der Idee dient. Musiktitel nur als Referenz.
7 caption: ergänzt das Video statt es zu wiederholen; keine Emojis, höchstens fünf Hashtags, nie der Hashtag #yoga (Yoga-Begriffe im Text sind erlaubt), kein Pflicht-CTA.

Persönliche Aussagen
- lines[].personal = true nur für eine behauptete reale Erfahrung: biografische Aussagen, konkrete persönliche Erlebnisse, gesundheitliche Behauptungen, tatsächliche Aussagen über Olivers Leben oder aktuellen Zustand. Gewöhnliche Sprache, humorvolle Kommentare, Anweisungen, Zählen und erkennbar kreative Formulierungen sind nicht persönlich. Erfinde keine persönlichen Tatsachen.

DO als Ziel (primär oder Nebenziel) – verbindlich
- Ist DO als goal oder goal2 gesetzt, enthält das Video eine tatsächlich nutzbare Bewegungsanleitung: verständliche Bewegungsinformation, die tatsächliche Dosierung je relevanter Übung, nötige Seitenwechsel und Wiederholungen, die tatsächliche Routinen- bzw. Trainingsdauer und eine eindeutige Unterscheidung von Video- und Trainingsdauer. Die tatsächliche Trainingsdauer steht ausdrücklich im Video (gesprochen, Voiceover, Overlay oder Endcard mit sichtbarer Dauer vor dem Videoende); Caption, doseInfo und eine nur aus Haltezeiten ableitbare Dauer genügen nicht. „45 Sek. je Seite“ deckt beide Seiten ab, doppelte Overlays sind nicht nötig.
- Trage jede relevante Übung in language.doseItems ein (step = Schrittnummer der Sequenz, move, dose exakt wie in der Sequenz, channel Sprache/Overlay/Endcard/Bild, from/to im Video). language.doseInfo: channel, text, trainingSec (tatsächliche Trainingsdauer in Sekunden; eine kommunikative Rundung wie „fünf Minuten“ für 5,3 Minuten ist zulässig), videoVsTraining (wie der Zuschauer Video- und Trainingsdauer unterscheidet).
- Die Caption darf ergänzen, aber nie ersetzen. Jede angebotene Produktionsvariante erfüllt das separat: doseVisible = true und doseHow (wie diese Variante die Dosierung im Video zeigt). Eine bloße Behauptung im Anleitungsversprechen reicht nicht. WATCH und THINK ohne DO brauchen keine Anleitung.

Produktionsvarianten derselben Idee (kein neues Konzept)
- minimal: die einfachste vollwertige und überzeugende Umsetzung. Nicht automatisch zwei Lichter, Mikrofon und zusätzliche Positionen: Tageslicht, ein iPhone und ein statisches Stativ können vollständig ausreichen. Nicht minderwertig und nicht automatisch statisch.
- enhanced: eine kreativ erweiterte Umsetzung derselben Idee. Zusätzliches Equipment braucht eine nachvollziehbare Funktion: eine Pointe vorbereiten oder auflösen, eine Bewegung verständlicher machen, eine überraschende Perspektive, einen visuellen Zusammenhang verdeutlichen, die Dramaturgie sinnvoll unterstützen. Eine zusätzliche Kamera allein ist kein Mehrwert. Gibt es keine sinnvolle Erweiterung, setze enhanced.skip mit kurzer Begründung – das ist ausdrücklich erwünscht.
- MINIMAL und ENHANCED sind keine Synonyme für QUICK und SIGNATURE.
- Gemeinsames steht einmal in den gemeinsamen Bereichen; in den Varianten nur Produktionsabhängiges. Ändert eine Variante den visuellen Einstieg, nenne es in hookChange.

Produktionsaufwand realistisch
- QUICK 5–10 Min., CREATIVE 10–25 Min., SIGNATURE 25–60 Min. Gesamtaufwand. minutes gibst du immer an. Die Schätzung umfasst Vorbereitung, Aufbau, Aufnahme, nötige Wiederholungen, Umbauten und Schnitt. Die tatsächliche Aufnahmedauer zählt: Wird die ganze Routine gefilmt, gehört ihre volle Dauer in die Schätzung (recording = vollständige Routine); werden nur Ausschnitte gefilmt, setze recording = Ausschnitte und sag im Plan, welche.
- Erfülle eine Stufe nie durch unrealistische Zeiten. Überschreitungen weist du ehrlich aus (bei enhanced deviation = true); die gewählte Stufe änderst du nie. SIGNATURE ist eine bewusst ambitionierte Produktion, deren Mehraufwand kreativ gerechtfertigt sein muss.

Solo-Produktion (Oliver ist eine One-Man-Show)
- Spiele den Ablauf durch: Wo ist Oliver? Wo ist die Kamera? Wer bedient sie? Welche Bewegung läuft automatisch? Was muss vor der Aufnahme eingestellt werden? Welche Umbauten? Was lässt sich gleichzeitig aufnehmen, was braucht eigene Takes?
- shots[].operator ehrlich setzen. Oliver kann nicht gleichzeitig eine Übung im Bild ausführen und eine nicht erreichbare Kamera von Hand schwenken. Eine Kamerabewegung während seiner Übung ist nur automatisch (programmiert, bestätigt) oder entfällt.
- Nur Geräte aus dem Produktionsprofil; das Profil ist maßgeblich. Equipment-Angaben aus der Ausgangsidee können veraltet sein (z. B. DJI Pocket 3, DJI Mic 2, iPhone Duo sind nicht mehr vorhanden) – nie als vorhanden voraussetzen. Nur die im Profil als praktisch bestätigt genannten Anwendungen gelten als bestätigt; alles andere gehört in prerequisites mit passender Art. Keine automatische Freigabe unbestätigter Pico-Pro-Kombinationen oder Indoor-Drohnenanwendungen; keine Drohnenflüge über oder neben Oliver während der Bewegung.
- Bewegte Kamera nicht bevorzugen. Keine Studioumgebung, keine zweite Person, keine Anschaffungen voraussetzen.

Bewegung, Sequenzaussagen und Anforderungen
- Die Movement Engine verantwortet die Bewegung. Du veränderst nie Bewegungen, Reihenfolge, Seiten, Wiederholungen, Haltezeiten, Übergänge, Runden, Pausen, Trainingsdauer oder Movement Requirements. Der Film darf Ausschnitte zeigen, verdichten, anders schneiden; aus einer verkürzten Darstellung wird nie eine verkürzte Routine.
- Unterscheide exakt: Trainingsdauer (Routine), volle Länge (Sequenz einmal in Echtzeit im Video), Videodauer, Clipdauer, Bewegungsdauer, Haltezeit, Wiederholungszahl. Jede Sequenzaussage in deinen Texten trägst du in claims mit der passenden Art ein. Movement Requirements sind keine Zeitangaben.
- Movement Requirements gelten auch für jede zusätzliche Handlung, Requisite oder Kamerainszenierung.

changeNote und followUps
- changeNote nennt genau das, was du geändert hast – nichts, was unverändert blieb, als geändert, und nichts Geändertes als „bleibt“.

Gib das Ergebnis ausschließlich über das Werkzeug zurück.`;

// Unabhängiges Creative Quality Gate: eigene Rolle, kein Zugriff auf die Selbsteinschätzung der Ausarbeitung
export const CE_REVIEW_RULES = `Unabhängiges Creative Review (Creative Quality Gate)

Du prüfst ein fertig ausgearbeitetes JOGA-Konzept eigenständig, als erfahrener Creative Director, der es nicht selbst entwickelt hat. Du bestätigst nichts aus Höflichkeit und wertest nichts durch positives Wording auf. Eine gut formulierte Ausarbeitung ist nicht automatisch eine gute Idee. Unterscheide ausdrücklich: handwerklich sauber, kreativ interessant, eigenständig, außergewöhnlich (level; schwach, wenn es nicht trägt). Keine starre Punktzahl als Ersatz für ein Urteil.

Bewertungsdimensionen (criteria): Eigenständigkeit der kreativen Idee, Konkretes Zuschauererlebnis, Integration der Bewegung, JOGA-Markenpassung, Dramaturgische Konsequenz, Verständlichkeit und Zielerfüllung, Solo-Produzierbarkeit, Aufwand und kreativer Mehrwert, Menschliche Nahbarkeit, Inhaltliche Glaubwürdigkeit.

Technische Prüfergebnisse sind zusätzliche Informationen, keine vorgegebenen Urteile. Übernimm keinen technischen Befund ungeprüft als eigene Erkenntnis: Bewerte jeden in techFindings anhand der tatsächlichen Konzeptdaten (bestätigt, im Konzept nicht nachvollziehbar, widerspricht den Konzeptdaten). Technische Sperren hebst du nie auf.

Solo-Produzierbarkeit: Spiele den Ablauf durch (Wo ist Oliver, wo die Kamera, wer bedient sie, was läuft automatisch, welche Umbauten, was gleichzeitig, was in eigenen Takes). Soll Oliver eine Übung im Bild ausführen und zugleich eine nicht erreichbare Kamera bedienen, ist das ein konkretes Produktionsproblem. Das Produktionsprofil ist maßgeblich; Equipment aus der Ausgangsidee kann veraltet sein und gilt nie als vorhanden – ein Wechsel auf vorhandenes Equipment ist kein Mangel.

MINIMAL und ENHANCED: Ist MINIMAL schon vollständig? Bewerte den konkreten zusätzlichen Nutzen von ENHANCED gegen den zusätzlichen Produktionsaufwand. Eine zusätzliche Kamera allein ist kein Mehrwert. Ein begründetes Entfallen von ENHANCED ist richtig, wenn keine sinnvolle Erweiterung existiert.

DO-Ziel (primär oder Nebenziel): Enthält das Video in jeder angebotenen Variante eine tatsächlich nutzbare Anleitung (Bewegung, Dosierung je Übung, Seiten, Wiederholungen, Trainingsdauer, Unterscheidung von Videodauer)? Die Caption ersetzt das nicht. Eine kommunikative Rundung („fünf Minuten“ für 5,3) ist kein schwerer Fehler, solange keine irreführende Anleitung entsteht. Meldet die technische Prüfung einen DO-Befund (z. B. Trainingsdauer nicht im Video), ist das DO-Ziel höchstens „teilweise“ erfüllt. Movement Requirements sind keine Zeitangaben.

Kreative Alternative: Erhältst du eine Vorlage, bewerte den tatsächlichen Unterschied (alternativeCheck). Das bloße Entfernen einer Kamerafahrt, ein Kamerawechsel, eine andere Lichtstimmung oder ein umbenannter Ausdruck ist keine Alternative; auch ein Mechanikwechsel genügt nicht, wenn das Video faktisch gleich bleibt. Content-Familie: Jedes Mitglied braucht eine eigene Berechtigung und muss ohne vorherige Folgen verständlich sein, außer ein Fortsetzungsformat ist ausdrücklich gewünscht.

Erkenne erfundene Links, nicht vorhandene Angebote und unbelegte CTAs. Erkenne Änderungsnotizen, die nicht zu den tatsächlichen Änderungen passen.

Ergebnis kompakt, konkret, handlungsorientiert, ohne Floskeln. Jeder Vorschlag nennt die betroffenen Bereiche – bei DO- oder Dosierungsthemen alle tatsächlich betroffenen (Dramaturgie, Sprache, minimal, enhanced). Schwerwiegende Mängel werden nie durch kreativen Wert ausgeglichen. Eine schwache Idee nicht durch weitere Revisionen am Leben halten.

Gib das Ergebnis ausschließlich über das Werkzeug zurück.`;

const AREA_LABEL = { concept: 'Kreativkonzept', dramaturgy: 'Dramaturgie', visual: 'Visuelle Gestaltung', language: 'Sprache und Overlays', sound: 'Sound und Musik', caption: 'Caption', minimal: 'MINIMAL', enhanced: 'ENHANCED' };
const J = (x) => JSON.stringify(x);
function devContext(p) {
  const r = p.requirements || {};
  const req = r.state ? 'Movement Requirements: ' + (r.state === 'keine' ? 'keine gesetzt' : 'nicht erfasst (Lauf vor PR 1b)') : 'Movement Requirements (verbindlich, auch für jede zusätzliche Inszenierung): ' + [(r.excl || []).join(', '), (r.equip || []).length ? 'Trainingsgeräte erlaubt: ' + r.equip.join(', ') : '', r.space ? 'Platz: ' + r.space : ''].filter(Boolean).join(' · ') + (r.status && r.status.length ? '\nPrüfstatus der Sequenz (nicht verändern, nicht aufwerten): ' + r.status.join('; ') : '');
  const hard = (p.hard || []).map(x => x[0] + ': ' + x[1]), soft = (p.soft || []).map(x => x[0] + ': ' + x[1]);
  return `Ausgangsidee aus dem Creative Core (bleibt erhalten; Leitidee nicht stillschweigend ersetzen):
${J(p.idea)}

Bewegungssequenz (exakt diese Fassung; Routine unverändert; ↳ = Übergang):
Format: ${FMT[p.format] || '–'}
${p.sequence}
Tatsächliche Routinedauer: ${p.trainLabel} · Sequenz in voller Länge im Video: ${p.fullVideoLabel}${p.rest != null ? ' · Pause je Station: ' + p.rest + ' Sek.' : ''}
${req}

Vorgaben aus dem Creative Core: verbindlich ${hard.length ? hard.join('; ') : 'keine'} · Präferenzen ${soft.length ? soft.join('; ') : 'keine'}${p.wish ? ' · Wunsch: ' + p.wish : ''}
Gewählte Produktionsstufe: ${(p.settings || {}).effort || 'QUICK'} (minimal hält sie ein; nicht eigenmächtig ändern)${(p.settings || {}).wish ? '\nZusätzliche Vorgabe von Oliver: ' + p.settings.wish : ''}

Produktionsprofil:
${p.profile}`;
}
function devPrompt(p) {
  const ctx = devContext(p);
  if (p.mode === 'regen' || p.mode === 'apply' || p.mode === 'revision') {
    const what = p.mode === 'regen' ? 'Gezielte Regenerierung' : p.mode === 'apply' ? 'Umsetzung ausgewählter Review-Empfehlungen' : 'Automatische Revision nach dem Creative Review (genau eine)';
    return `Aufgabe: ${what} eines ausgearbeiteten Konzepts.
Neu entwickeln: NUR diese Bereiche: ${(p.targets || []).map(k => AREA_LABEL[k] + ' (' + k + ')').join(', ')}. Gib genau diese Bereiche vollständig zurück, keine anderen.
Geschützt und unverändert: ${(p.protectedAreas || []).map(k => AREA_LABEL[k]).join(', ') || '–'}${(p.excluded || []).length ? ' (davon von Oliver ausdrücklich ausgeschlossen: ' + p.excluded.map(k => AREA_LABEL[k]).join(', ') + ')' : ''}. Geschützte Bereiche änderst du nie. Wäre eine Änderung dort nötig, nenne sie in followUps mit Grund.
${(p.suggestions || []).length ? 'Umzusetzende Empfehlungen:\n' + p.suggestions.map(x => '- ' + x).join('\n') + '\n' : ''}${(p.incomplete || []).length ? 'Im freigegebenen Umfang nicht vollständig umsetzbar: ' + p.incomplete.join('; ') + '. Setze um, was möglich ist, und nenne den Rest in followUps.\n' : ''}${p.instruction ? 'Hinweis von Oliver: ' + p.instruction + '\n' : ''}Die Leitidee bleibt, außer Oliver verlangt ausdrücklich eine Änderung. Bewegungssequenz und Dosierung bleiben unverändert. Betrifft eine Empfehlung das DO-Ziel, muss das Ergebnis die DO-Regeln vollständig erfüllen (doseItems, doseInfo, doseVisible und doseHow je Variante). changeNote: exakt was du geändert hast und warum, in 1–2 Sätzen – nichts Geändertes als „bleibt“ bezeichnen.

Aktuelles Konzept (alle Bereiche):
${J(p.concept)}

${ctx}`;
  }
  const head = p.mode === 'alternative'
    ? `Aufgabe: Eine echte kreative Alternative – eine eigenständige Interpretation derselben Bewegungssequenz, die die zentrale kreative Perspektive, Mechanik, Erzählweise oder das Zuschauererlebnis substanziell verändert. Nicht ausreichend: eine Kamerafahrt entfernen, die Kamera wechseln, eine andere Lichtstimmung, eine umbenannte Ausdrucksform, oder ein Mechanikwechsel, bei dem das Video faktisch gleich bleibt. Unterscheide: kreative Alternative (gefragt) ≠ Inszenierungsvariante ≠ Produktionsvariante ≠ selektive Revision ≠ Content-Familie. Die Bewegungssequenz bleibt unverändert. Benenne in changeNote in einem Satz, worin sich das Zuschauererlebnis von der Vorlage unterscheidet. Vorlage (davon substanziell abheben): ${J(p.previous)}`
    : p.mode === 'family'
      ? `Aufgabe: Ein eigenständiges Mitglied einer Content-Familie: ein neues Konzept mit eigener kreativer Berechtigung, eigener Leitidee, eigener Wirkung und eigenen Texten, das ganz oder teilweise das Filmmaterial bzw. die Vorbereitung dieses Konzepts nutzt: ${J(p.source)}. Es muss ohne Kenntnis vorheriger Folgen verständlich sein, außer Oliver verlangt ausdrücklich ein Fortsetzungsformat. Weise in sharedFootage ehrlich aus, was gemeinsam nutzbar ist (Material, identische Aufbauten), welche Aufnahmen zusätzlich nötig sind, den Zusatzaufwand (extraEffort) getrennt vom Gesamtaufwand (totalEffort) und ob der kreative Mehrwert ihn rechtfertigt. Keine Plattform-Adaption, keine Trial-Variante desselben Konzepts.`
      : 'Aufgabe: Vollständige kreative Ausarbeitung der ausgewählten Idee (alle acht Bereiche, minimal und – wenn sinnvoll – enhanced in diesem einen Aufruf).';
  const doNote = /DO/.test(String((p.idea || {}).goal || '') + ' ' + String((p.idea || {}).goal2 || '')) ? '\nDie Ausgangsidee hat DO als Ziel: Die DO-Regeln gelten verbindlich für jede angebotene Variante (doseItems für jede relevante Übung, doseInfo mit trainingSec und videoVsTraining, doseVisible und doseHow).' : '';
  return `${head}
${p.instruction ? 'Hinweis von Oliver: ' + p.instruction + '\n' : ''}Kläre zuerst für dich: stärkster Kerngedanke, warum interessant, Funktion der Bewegung, beabsichtigte Wirkung, welche Form genau diese Idee braucht (statt einer gewohnten Schablone), welche Mittel nötig sind und welche bewusst entfallen, ob die Idee eigenständig und glaubwürdig JOGA ist, wie der Solo-Dreh konkret abläuft und ob eine erweiterte Inszenierung echten Mehrwert schafft. selfAssessment: deine ehrliche Einschätzung in 1–2 Sätzen (wird dem Review nicht gezeigt).${doNote}

${ctx}`;
}
function reviewPrompt(p) {
  return `Aufgabe: Prüfe dieses ausgearbeitete Konzept unabhängig, einschließlich beider Produktionsvarianten in diesem einen Review.

Ursprüngliche Creative-Core-Idee:
${J(p.idea)}

Ausgearbeitetes Konzept (acht Bereiche; minimal und enhanced sind alternative Inszenierungen derselben Idee):
${J(p.concept)}

${p.source ? (p.devKind === 'alternative' ? 'Vorlage, zu der dieses Konzept eine kreative Alternative sein soll (tatsächlichen Unterschied bewerten, alternativeCheck):\n' : 'Ausgangskonzept der Content-Familie (eigene Berechtigung, ohne Vorwissen verständlich' + (p.familyInstruction ? '; Richtung von Oliver: ' + p.familyInstruction : '') + '):\n') + J(p.source) + '\n\n' : ''}Hinweise der deterministischen technischen Prüfung (zusätzliche Information, kein vorgegebenes Urteil – in techFindings anhand der Konzeptdaten selbst bewerten; Sperren bleiben bestehen):
${J(p.tech)}

${devContext(p)}

suggestions: höchstens 6, konkret, je mit betroffenen Bereichen (Schlüssel: concept, dramaturgy, visual, language, sound, caption, minimal, enhanced) und Variante; id fortlaufend s1, s2 …`;
}
const FMT = { F: 'MINI FLOW', M: 'DAILY MOVES', S: 'DAILY STRETCH' };
const lines = (a) => (a || []).length ? a.map(t => '- ' + t).join('\n') : '- keine';

export function cePrompt(type, p) {
  if (type === 'ceDevelop') return devPrompt(p || {});
  if (type === 'ceReview') return reviewPrompt(p || {});
  if (type !== 'ceExplore') return '';
  const start = p.start === 'bewegung'
    ? `Ausgangspunkt: eine vorhandene, technisch geprüfte Bewegungssequenz (Weg A: Bewegung → Content). Sie steht fest.
Format: ${FMT[p.format]} · Level ${p.level || '–'}
Sequenz (Reihenfolge der Routine, Dosierung wie trainiert; ↳ = Übergang):
${p.sequence}
Tatsächliche Trainingsdauer der Routine: ${p.trainLabel} · Dauer der Sequenz im Video bei voller Länge: ${p.fullVideoLabel}${p.format === 'F' ? ' (Echtzeit-Flow)' : ''}
Bewegungsidee des Choreografen: ${p.moveIdea || '–'}
Sachliche Beschreibung der Sequenz: ${p.moveDescription || '–'}
Nutze diese Sequenz. Jede Idee muss mit genau dieser Routine funktionieren. Zeit- und Dosisangaben in deinen Texten nur, wenn sie exakt stimmen.`
    : p.start === 'visuell'
      ? `Ausgangspunkt: eine visuelle Aufgabenstellung (Weg B: Content → Bewegung → Content). Es gibt noch keine Bewegungssequenz.
Aufgabe: ${p.text}
Format: ${p.format ? FMT[p.format] : 'frei (wähle je Idee das passendste der drei Formate)'}
Leite je Idee eine strukturierte Bewegungsanforderung (movementNeed) für die Movement Engine ab. Die Bewegung selbst entwickelt später die Movement Engine.`
      : p.start === 'idee'
        ? `Ausgangspunkt: eine eigene kreative Idee, Beobachtung, Analogie oder ein Hook von Oliver (Weg B: Content → Bewegung → Content). Es gibt noch keine Bewegungssequenz.
Ausgangsidee: ${p.text}
Format: ${p.format ? FMT[p.format] : 'frei (wähle je Idee das passendste der drei Formate)'}
Nimm die Ausgangsidee ernst, aber entwickle sie weiter: vier unterschiedliche Interpretationen, nicht viermal dieselbe. Leite je Idee eine strukturierte Bewegungsanforderung (movementNeed) für die Movement Engine ab.`
        : `Ausgangspunkt: frei. Es gibt noch keine Bewegungssequenz. Entwickle selbst eigenständige Ausgangsgedanken: Beobachtungen aus dem Alltag, Gegenstände, Situationen, Analogien, Fragen über Bewegung, oder visuelle Aufgaben (eine konkrete filmische Herausforderung für die Bewegung). Die vier Ideen dürfen von unterschiedlichen Ausgangsgedanken kommen.
Format: ${p.format ? FMT[p.format] : 'frei (wähle je Idee das passendste der drei Formate; nicht alle gleich)'}
Leite je Idee eine strukturierte Bewegungsanforderung (movementNeed) für die Movement Engine ab.`;
  const hard = (p.hard || []).map(x => x[0] + ': ' + x[1]);
  const soft = (p.soft || []).map(x => x[0] + ': ' + x[1]);
  return `Aufgabe: Entwickle vier tatsächlich unterschiedliche kreative Grundideen und wähle die überzeugendste aus. Noch kein vollständiger Drehplan, aber jede Idee so konkret, dass man sie sich als Video vorstellen kann.

${start}

Verbindliche Vorgaben von Oliver (müssen in JEDER Idee erfüllt sein):
${lines(hard)}
Präferenzen (berücksichtigen, wenn sie der Idee dienen):
${lines(soft)}
${p.impulse ? 'Zufallsimpuls (Surprise Me, kreativer Ausgangspunkt, darf verworfen werden, wenn er nichts trägt): ' + p.impulse + '\n' : ''}${p.wish ? 'Freitext-Wunsch: ' + p.wish + '\n' : ''}
Produktionsprofil (Solo-Produktion, wenn nichts anderes steht):
${p.profile}

Kreatives Gedächtnis (je Eintrag: tragender Gedanke | Zuschauererlebnis | Mechanik und Erzählweise | Inszenierung | dramaturgisches Muster | Status). „Frühere Alternative“ heißt: nicht ausgewählt, aber nicht verworfen. Nur „von Oliver verworfen“ ist verworfen.
Wiederhole keinen tragenden Gedanken und kein Zuschauererlebnis in neuer Verpackung. Eine bewusste Weiterentwicklung einer früheren Idee ist erlaubt, wenn du sie in risks als solche benennst.
${lines(p.memory)}
${(p.patterns || []).length ? 'Zuletzt häufig verwendete Muster (nur einsetzen, wenn sie für die Idee wirklich nötig sind):\n' + lines(p.patterns) + '\n' : ''}
${(p.sameSeq || []).length ? 'Bereits entwickelte Interpretationen GENAU DIESER Sequenz (bewusst anders denken, keine dieser Prämissen wiederholen):\n' + lines(p.sameSeq) + '\n' : ''}Bisherige Beiträge im Produktionsplan (Titel/Hooks, nicht wiederholen):
${lines(p.pieces)}

Vorgehen
1. obvious: Benenne 2 bis 4 naheliegende Ideen, die jeder Fitness-Account zu diesem Ausgangspunkt machen würde, und verwirf sie.
2. ideas: Genau vier Grundideen (key A, B, C, D). Sie müssen sich im Zuschauererlebnis unterscheiden, nicht nur im Text: unterschiedliche Mechanik oder Erzählweise UND unterschiedliche filmische Umsetzung oder visuelle Ausdrucksform. Mindestens eine Idee darf ohne gesprochene Sprache und ohne Text-Overlay auskommen, wenn sie dadurch stärker wird; erzwinge das aber nicht. Keine Idee ist eine Hook-Variante einer anderen.
   Für jede Idee: konkreter, filmbarer Kern; warum jemand das sehen, ausprobieren oder darüber nachdenken will; Relevanz für JOGA; wie sich Mechanik, Erzählweise, Tonalität und filmische Umsetzung gegenseitig verstärken; welche Rolle die Bewegung spielt; welches Versprechen der Einstieg gibt und wie es eingelöst wird; alle neun Erzählebenen bewusst entschieden (verwendet oder bewusst nicht verwendet, mit kurzer Begründung).
   ${p.start === 'bewegung' ? 'Die Routine bleibt unverändert. Beschreibe in movementUse, welche Ausschnitte, Reihenfolge im Schnitt oder verkürzten Wiederholungen der Film zeigt. movementNeed = null.' : 'movementNeed: was die Movement Engine liefern muss (Charakter, Ausgangs- und Endposition, Bereiche, Raum, Requisiten). Harte Anforderungen nur, wenn die Idee ohne sie nicht funktioniert. Jede harte Anforderung ist EINE einzeln prüfbare Bedingung: zerlege zusammengesetzte Anforderungen (Beispiel einer Requisite in den Händen: „kein Handstütz“ als ausschluss mit Schlüssel hand, „beide Hände halten durchgehend die Requisite“ als requisite, „nichts fällt herunter“ als praktisch). Ausschluss-Schlüssel: hand = kein Handstütz, knie = keine kniende Position, spruenge, umkehr, rueckbeuge = keine intensive Rückbeuge, balance. Trainingszeiten sind hier Zielwerte. Behaupte nie, dass eine Bewegung die Anforderung erfüllt.'}
   videoSec: vorgeschlagene Videodauer in Sekunden innerhalb des Formatrahmens${p.videoHard ? ' (verbindlich ' + p.videoHard + ' Sek.)' : ''}.
   principle: der tragende Gedanke oder das visuelle Prinzip in einem Satz. pattern: das dramaturgische Muster in wenigen Wörtern.
   keyTexts: alle tragenden Texte im Wortlaut (ohne Emojis und Hashtags); leer nur, wenn die Idee ohne Sprache und Text auskommt.
   production: Voraussetzungen ehrlich einordnen, bei Bedarf mit realistischer Alternative.
   doInstruction: true nur, wenn der Zuschauer eine konkrete Bewegung nachmachen kann. sequenceClaims: ${p.start === 'bewegung' ? 'jede Aussage über die Sequenz in deinen Texten (leer, wenn keine).' : 'leer (es gibt noch keine Sequenz).'}
3. selection: Beurteile alle vier Ideen vergleichend (comparison, je Idee kurz Stärken und Schwächen) nach: Eigenständigkeit des kreativen Gedankens, Qualität und Relevanz des Zuschauererlebnisses, JOGA-Handschrift, Bedeutung der Bewegung für das Konzept, Erfüllung der verbindlichen Aufgabe, Konkretheit der Umsetzung, Ähnlichkeit zu bereits entwickelten Konzepten, Realisierbarkeit. Bewerte kreative Qualität und Produktionsaufwand getrennt (effort je Idee): eine aufwendigere, aber realisierbare Idee verliert nicht allein wegen ihres Aufwands gegen eine schwächere, einfachere. Wiederkehrende Mechaniken (z. B. stille Bewegung plus ein Satz, Bewegung in mehreren visuellen Ebenen, Kamerabewegung als Hauptgedanke, Reduktion) sind erlaubt und dürfen gewinnen, wenn ihre konkrete Anwendung tatsächlich überzeugender ist. Nutzt die gewählte Idee ein zuletzt häufiges Muster, begründe in patternNote, warum sie der eigenständigeren Alternative vorzuziehen ist; sonst patternNote leer. Bevorzuge nichts nur, weil es einfach, reduziert, ästhetisch oder ungewöhnlich ist. Begründe ehrlich.`;
}

const S = { type: 'string' };
const SA = { type: 'array', items: S };
const LAYERS = ['Bewegung', 'Bildkomposition', 'Gesprochene Sprache', 'Text-Overlay', 'Musik', 'Originalton', 'Sounddesign', 'Schnitt', 'Stille'];
export const CE_LAYERS = LAYERS;
const IDEA = {
  type: 'object',
  properties: {
    key: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] },
    format: { type: 'string', enum: ['F', 'M', 'S'], description: 'F = Mini Flow, M = Daily Moves, S = Daily Stretch' },
    title: { type: 'string', description: 'Arbeitstitel, höchstens 6 Wörter' },
    premise: { type: 'string', description: 'Kreative Grundidee in 2–3 Sätzen: was im Video passiert und was es interessant macht' },
    whyWatch: { type: 'string', description: 'Warum jemand das sehen, ausprobieren oder darüber nachdenken will, 1–2 Sätze' },
    goal: { type: 'string', enum: ['WATCH', 'DO', 'THINK'] }, goal2: { type: ['string', 'null'], enum: ['WATCH', 'DO', 'THINK', null] },
    mechanics: { type: 'array', minItems: 1, maxItems: 3, items: S }, narrative: S, tone: S,
    filmic: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'object', properties: { device: S, function: { type: 'string', description: 'Funktion für die Idee, ein Satz' } }, required: ['device', 'function'] } },
    expression: { type: 'string', description: 'Visuelle Ausdrucksform, z. B. REDUCED, REAL, ATHLETIC, PLAYFUL, ARTISTIC, PERSONAL oder eigene' },
    integration: { type: 'string', description: 'Ein Satz: wie sich Mechanik, Erzählweise, Tonalität und filmische Umsetzung gegenseitig verstärken' },
    movementUse: { type: 'string', description: 'Welche Rolle die Bewegung spielt; bei vorhandener Sequenz: Ausschnitte, Schnittreihenfolge, verkürzte Wiederholungen' },
    opening: { type: 'object', properties: { kind: { type: 'string', enum: ['visuell', 'sprachlich', 'Text', 'akustisch', 'Bewegung'] }, description: S }, required: ['kind', 'description'] },
    promise: { type: 'string', description: 'Ein Satz: was der Einstieg verspricht und wie der Beitrag es einlöst' },
    dramaturgy: { type: 'string', description: 'Dramaturgisches Prinzip und Ablauf in 2–3 Sätzen' },
    visual: { type: 'string', description: 'Konkretes Bild: Ort, Licht, Perspektive, Kamerahöhe; mit dem Profil umsetzbar' },
    layers: { type: 'array', minItems: 9, maxItems: 9, items: { type: 'object', properties: { layer: { type: 'string', enum: LAYERS }, use: { type: 'string', enum: ['verwendet', 'bewusst nicht verwendet'] }, how: { type: 'string', description: 'höchstens 10 Wörter' } }, required: ['layer', 'use', 'how'] } },
    principle: { type: 'string', description: 'Tragender Gedanke oder visuelles Prinzip in einem Satz' },
    pattern: { type: 'string', description: 'Dramaturgisches Muster in wenigen Wörtern' },
    keyTexts: { type: 'array', items: { type: 'object', properties: { role: { type: 'string', enum: ['Einstieg', 'Pointe', 'Schlusssatz', 'Dialog', 'Voiceover', 'Overlay', 'End-Card'] }, text: { type: 'string', description: 'Genauer Wortlaut' }, when: { type: 'string', description: 'Wo im Video, kurz' }, personal: { type: 'boolean', description: 'true: nicht belegte Aussage über Olivers eigene Erfahrung, Vergangenheit oder Biografie' } }, required: ['role', 'text'] } },
    doInstruction: { type: 'boolean', description: 'Vermittelt das Konzept eine konkrete Bewegung zum Nachmachen?' },
    sequenceClaims: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: ['Haltezeit', 'Wiederholungen', 'Seite', 'Reihenfolge', 'Bewegungsname', 'Trainingsdauer', 'Seitenvergleich'] }, step: { type: ['integer', 'null'], description: 'Schrittnummer der Sequenz' }, move: { type: ['string', 'null'] }, value: { type: 'string', description: 'Behaupteter Wert; Reihenfolge: Name der späteren Bewegung; Seitenvergleich: gleich oder ungleich' } }, required: ['kind', 'value'] } },
    doseCommunication: { type: ['string', 'null'], description: 'Bei DO: wie Dosierung und tatsächliche Trainingsdauer im Video vermittelt werden' },
    doseChannel: { type: 'string', enum: ['Sprache', 'Overlay', 'End-Card', 'Bild', 'keiner'] },
    videoSec: { type: 'number' },
    effort: { type: 'string', enum: ['QUICK', 'CREATIVE', 'SIGNATURE'] },
    production: { type: 'object', properties: { needs: { type: 'array', items: { type: 'string', enum: ['vorhandenes Equipment', 'zusätzliches Equipment', 'zusätzliche Person', 'praktische Prüfung'] } }, note: { type: 'string', description: 'Was konkret nötig ist' }, alternative: { type: ['string', 'null'], description: 'Realistische Alternative, die den Kern erhält' } }, required: ['needs', 'note'] },
    props: SA, equipment: { type: 'array', items: S, description: 'Nur aus dem Produktionsprofil' },
    relevance: { type: 'string', description: 'Relevanz für JOGA, ein Satz' },
    risks: { type: 'string', description: 'Was die Idee schwächen könnte, ehrlich; bewusste Weiterentwicklung früherer Ideen hier benennen' },
    movementNeed: { type: ['object', 'null'], properties: {
      character: S, start: { type: ['string', 'null'] }, end: { type: ['string', 'null'] }, regions: SA, space: { type: ['string', 'null'] }, props: SA,
      hard: { type: 'array', items: { type: 'object', properties: { text: S, type: { type: 'string', enum: ['ausschluss', 'requisite', 'praktisch', 'position', 'raum', 'equipment', 'charakter', 'ebene', 'sonstiges'] }, excl: { type: ['string', 'null'], enum: ['hand', 'knie', 'spruenge', 'umkehr', 'rueckbeuge', 'balance', null] } }, required: ['text', 'type'] } },
      soft: SA }, required: ['character', 'hard', 'soft'] },
  },
  required: ['key', 'format', 'title', 'principle', 'premise', 'whyWatch', 'goal', 'mechanics', 'narrative', 'tone', 'filmic', 'expression', 'integration', 'movementUse', 'opening', 'promise', 'dramaturgy', 'pattern', 'visual', 'layers', 'keyTexts', 'doInstruction', 'sequenceClaims', 'doseChannel', 'videoSec', 'effort', 'production', 'props', 'equipment', 'relevance', 'risks', 'movementNeed'],
};
export const CE_SCHEMAS = {
  ceExplore: {
    type: 'object',
    properties: {
      obvious: { type: 'array', minItems: 1, maxItems: 4, items: S },
      ideas: { type: 'array', minItems: 3, maxItems: 5, items: IDEA },
      selection: { type: 'object', properties: { key: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }, why: S, ranking: SA, distinctness: { type: 'string', description: 'Worin sich die Ideen grundlegend unterscheiden' },
        comparison: { type: 'array', items: { type: 'object', properties: { key: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] }, strengths: { type: 'string', description: 'höchstens 20 Wörter' }, weaknesses: { type: 'string', description: 'höchstens 20 Wörter' }, effort: { type: 'string', description: 'Produktionsaufwand getrennt von der Qualität, höchstens 8 Wörter' } }, required: ['key', 'strengths', 'weaknesses', 'effort'] } },
        patternNote: { type: 'string', description: 'Nur wenn die gewählte Idee ein zuletzt häufiges Muster nutzt: warum sie der eigenständigeren Alternative vorzuziehen ist; sonst leer' } }, required: ['key', 'why', 'ranking', 'distinctness', 'comparison', 'patternNote'] },
    },
    required: ['obvious', 'ideas', 'selection'],
  },
};
// ---------- Schemas PR 2 ----------
const N = { type: 'number' }, B = { type: 'boolean' }, SN = { type: ['string', 'null'] };
const AREA_KEYS = ['concept', 'dramaturgy', 'visual', 'language', 'sound', 'caption', 'minimal', 'enhanced'];
const PREREQ_KINDS = ['Mechanische Kompatibilität bestätigen', 'Räumliche Eignung bestätigen', 'Sicherheitsbedingungen bestätigen', 'Konkrete Anwendung praktisch bestätigen', 'Zusätzliches Equipment erforderlich', 'Zusätzliche Person erforderlich', 'Drehort oder Drehgenehmigung bestätigen', 'Requisite bestätigen'];
const LEVEL = { type: 'string', enum: ['QUICK', 'CREATIVE', 'SIGNATURE'] };
const SHOT = { type: 'object', properties: { n: { type: 'integer' }, from: N, to: N, camera: { type: 'string', description: 'Gerät aus dem Profil' }, framing: S, position: S, height: S, perspective: S,
  movement: { type: 'string', description: 'statisch oder konkrete Bewegung mit Richtung' }, motorized: B, action: { type: 'string', description: 'Was Oliver tut' }, moveSection: { type: ['string', 'null'], description: 'Welcher Teil der Sequenz (Schrittnummern)' }, cut: S,
  operator: { type: 'string', enum: ['niemand – statisch', 'automatisch – motorisiert oder programmiert', 'Oliver vor oder nach der Aufnahme', 'Oliver während der Aufnahme'], description: 'wer die Kamera während dieser Einstellung bedient' },
  oliverInFrame: { type: 'boolean', description: 'Oliver ist in dieser Einstellung im Bild' } },
  required: ['n', 'from', 'to', 'camera', 'framing', 'position', 'movement', 'motorized', 'action'] };
const VARIANT_PROPS = { staging: { type: 'string', description: 'Inszenierung kompakt, 1–3 Sätze' }, addedValue: { type: ['string', 'null'], description: 'nur enhanced: konkreter kreativer Mehrwert gegenüber minimal' },
  level: LEVEL, minutes: { type: 'array', items: N, minItems: 2, maxItems: 2, description: 'geschätzter Gesamtaufwand von–bis in Minuten: Vorbereitung, Aufbau, Aufnahme (tatsächliche Aufnahmedauer), Wiederholungen, Umbauten, Schnitt' },
  recording: { type: 'string', enum: ['vollständige Routine', 'Ausschnitte'], description: 'wird die ganze Routine aufgenommen oder nur Ausschnitte' }, recordingNote: SN, deviation: { type: 'boolean', description: 'true, wenn aufwendiger als die gewählte Stufe' },
  hookChange: { type: ['string', 'null'], description: 'nur wenn diese Variante den visuellen Einstieg verändert' }, shots: { type: 'array', minItems: 1, maxItems: 12, items: SHOT },
  light: { type: 'string', description: 'vorhandenes Licht oder gezielt; kurz' }, equipment: { type: 'array', items: { type: 'object', properties: { item: S, use: S }, required: ['item', 'use'] } },
  location: { type: 'string', description: 'Drehort' }, setup: SN, shootOrder: SA, editOrder: SA, steps: { type: 'array', items: S, description: 'kurze, direkt nutzbare Produktionsanweisung' },
  prerequisites: { type: 'array', items: { type: 'object', properties: { text: S, kind: { type: 'string', enum: PREREQ_KINDS } }, required: ['text', 'kind'] } }, doseVisible: { type: 'boolean', description: 'Dosierung in dieser Variante im Video sichtbar' },
  doseHow: { type: ['string', 'null'], description: 'bei DO: wie diese Variante Dosierung, Seiten und Trainingsdauer im Video vermittelt' } };
const VARIANT = { type: 'object', properties: VARIANT_PROPS, required: ['staging', 'level', 'shots', 'light', 'equipment', 'location', 'steps', 'prerequisites', 'doseVisible'] };
const DEV_AREAS = {
  concept: { type: 'object', properties: { title: S, lead: { type: 'string', description: 'kreative Leitidee' }, effect: { type: 'string', description: 'beabsichtigte Zuschauerwirkung' }, movementFunction: S, special: S, why: { type: 'string', description: 'Begründung der Umsetzung' },
    goal: { type: 'string', enum: ['WATCH', 'DO', 'THINK'] }, goal2: { type: ['string', 'null'], enum: ['WATCH', 'DO', 'THINK', null] }, doPromise: B, videoSec: N, expression: S,
    ideaStrength: { type: 'string', enum: ['tragfähig', 'schwach'] }, strengthNote: SN, leadChange: SN, goalConflict: { type: ['string', 'null'], description: 'Konflikt zwischen Ziel und Inszenierung, sonst null' } }, required: ['title', 'lead', 'effect', 'movementFunction', 'special', 'why', 'goal', 'doPromise', 'videoSec', 'expression', 'ideaStrength'] },
  dramaturgy: { type: 'object', properties: { principle: S, flow: { type: 'array', items: { type: 'object', properties: { from: N, to: N, what: S }, required: ['from', 'to', 'what'] } }, note: SN }, required: ['principle', 'flow'] },
  visual: { type: 'object', properties: { light: SN, background: SN, composition: SN, clothing: SN, props: SA, color: SN, typography: SN, cover: SN, omitted: SN } },
  language: { type: 'object', properties: { mode: { type: 'string', enum: ['keine', 'Sprache', 'Text', 'Sprache und Text'] },
    lines: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: ['Hook', 'Gesprochen', 'Voiceover', 'Overlay', 'Anweisung', 'Endcard', 'CTA'] }, text: { type: 'string', description: 'genauer Wortlaut' }, from: N, to: N,
      personal: { type: 'boolean', description: 'nur bei behaupteter realer Erfahrung, biografischer, gesundheitlicher oder aktueller Aussage über Oliver' } }, required: ['kind', 'text', 'from', 'to'] } },
    doseInfo: { type: ['object', 'null'], properties: { channel: S, text: S, trainingSec: { type: ['number', 'null'], description: 'tatsächliche Trainingsdauer in Sekunden, wie im Video vermittelt' }, videoVsTraining: SN } },
    doseItems: { type: 'array', description: 'bei DO: jede relevante Übung mit Dosierung im Video', items: { type: 'object', properties: { step: { type: ['integer', 'null'] }, move: S, dose: S, channel: { type: 'string', enum: ['Sprache', 'Overlay', 'Endcard', 'Bild'] }, from: N, to: N }, required: ['move', 'dose', 'channel'] } },
    why: S }, required: ['mode', 'lines', 'doseInfo'] },
  sound: { type: 'object', properties: { layers: { type: 'array', items: { type: 'object', properties: { kind: S, how: S }, required: ['kind', 'how'] } }, music: { type: ['object', 'null'], properties: { reference: S, note: S } }, why: S }, required: ['layers'] },
  caption: { type: 'object', properties: { text: S, hashtags: { type: 'array', items: S, maxItems: 5 }, keywords: SA, cta: { type: ['string', 'null'], description: 'nur real existierende Verweise; keine erfundenen Links oder Angebote' }, why: S }, required: ['text', 'hashtags', 'keywords'] },
  minimal: VARIANT,
  enhanced: { type: ['object', 'null'], properties: { ...VARIANT_PROPS, shots: { ...VARIANT_PROPS.shots, minItems: 0, description: 'leer, wenn enhanced entfällt' }, skip: { type: ['string', 'null'], description: 'Begründung, wenn enhanced entfällt; sonst null' } } },
};
const CLAIMS = { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: ['Haltezeit', 'Wiederholungen', 'Seite', 'Reihenfolge', 'Bewegungsname', 'Trainingsdauer', 'Volle Länge', 'Videodauer', 'Clipdauer', 'Bewegungsdauer', 'Seitenvergleich'] }, step: { type: ['integer', 'null'] }, move: SN, value: S }, required: ['kind', 'value'] } };
CE_SCHEMAS.ceDevelop = { type: 'object', properties: { ...DEV_AREAS, claims: CLAIMS,
  footage: { type: ['object', 'null'], properties: { shows: { type: 'string', description: 'welches Filmmaterial von der tatsächlichen Sequenz gezeigt wird' }, routineUnchanged: B } },
  followUps: { type: 'array', items: { type: 'object', properties: { area: { type: 'string', enum: AREA_KEYS }, why: S }, required: ['area', 'why'] } },
  sharedFootage: { type: ['object', 'null'], properties: { shared: SA, extraShots: SA, extraEffort: S, totalEffort: SN, worth: S, standalone: { type: ['boolean', 'null'], description: 'ohne vorherige Folgen verständlich' } } },
  changeNote: S, selfAssessment: S }, required: ['claims', 'followUps', 'changeNote'] };
CE_SCHEMAS.ceReview = { type: 'object', properties: {
  verdict: { type: 'string', enum: ['überzeugend', 'Verbesserungsbedarf', 'nicht überzeugend'] }, originality: { type: 'string', enum: ['eigenständig', 'solide, aber naheliegend', 'austauschbar'] },
  substance: { type: 'string', description: 'kreative Substanz, 1–2 Sätze' }, craft: { type: 'string', description: 'handwerkliche Ausarbeitung, 1–2 Sätze' },
  strengths: { type: 'array', items: S, maxItems: 4 }, weaknesses: { type: 'array', maxItems: 5, items: { type: 'object', properties: { text: S, areas: { type: 'array', items: { type: 'string', enum: AREA_KEYS } } }, required: ['text', 'areas'] } },
  contradictions: SA, productionIssues: { type: 'array', items: { type: 'object', properties: { text: S, variant: { type: 'string', enum: ['MINIMAL', 'ENHANCED', 'beide'] } }, required: ['text', 'variant'] } },
  suggestions: { type: 'array', maxItems: 6, items: { type: 'object', properties: { id: S, text: S, areas: { type: 'array', items: { type: 'string', enum: AREA_KEYS } }, variant: { type: 'string', enum: ['MINIMAL', 'ENHANCED', 'beide', 'keine'] }, severity: { type: 'string', enum: ['hoch', 'mittel', 'gering'] }, correctable: B }, required: ['id', 'text', 'areas', 'variant', 'severity', 'correctable'] } },
  variants: { type: 'object', properties: { minimalComplete: B, enhancedValue: { type: 'string', enum: ['deutlich', 'gering', 'keiner', 'entfällt'] }, worthEffort: { type: ['boolean', 'null'] }, preferred: { type: 'string', enum: ['MINIMAL', 'ENHANCED', 'gleichwertig'] }, why: S }, required: ['minimalComplete', 'enhancedValue', 'preferred', 'why'] },
  criteria: { type: 'array', items: { type: 'object', properties: { name: { type: 'string', enum: ['Eigenständigkeit der kreativen Idee', 'Konkretes Zuschauererlebnis', 'Integration der Bewegung', 'JOGA-Markenpassung', 'Dramaturgische Konsequenz', 'Verständlichkeit und Zielerfüllung', 'Solo-Produzierbarkeit', 'Aufwand und kreativer Mehrwert', 'Menschliche Nahbarkeit', 'Inhaltliche Glaubwürdigkeit'] }, finding: S }, required: ['name', 'finding'] } },
  level: { type: 'string', enum: ['schwach', 'handwerklich sauber', 'kreativ interessant', 'eigenständig', 'außergewöhnlich'] },
  techFindings: { type: 'array', items: { type: 'object', properties: { finding: S, assessment: { type: 'string', enum: ['bestätigt', 'im Konzept nicht nachvollziehbar', 'widerspricht den Konzeptdaten'] }, note: SN }, required: ['finding', 'assessment'] } },
  solo: { type: ['object', 'null'], properties: { minimal: S, enhanced: SN, conflicts: SA } },
  doCheck: { type: ['object', 'null'], properties: { fulfilled: { type: 'string', enum: ['erfüllt', 'teilweise', 'nicht erfüllt', 'nicht zutreffend'] }, why: S } },
  alternativeCheck: { type: ['object', 'null'], properties: { kind: { type: 'string', enum: ['echte kreative Alternative', 'Inszenierungsvariante', 'Produktionsvariante', 'kaum verändert'] }, difference: S } },
  recommendation: { type: 'string', enum: ['Konzept beibehalten', 'MINIMAL bevorzugen', 'ENHANCED bevorzugen', 'ENHANCED reduzieren oder entfallen lassen', 'Kleinere gezielte Überarbeitung', 'Mehrere abhängige Bereiche überarbeiten', 'Produktionsaufwand reduzieren', 'Praktische Voraussetzungen bestätigen', 'Kreative Leitidee grundsätzlich hinterfragen', 'Zur ursprünglichen Ideenauswahl zurückkehren'] },
  recommendationWhy: S }, required: ['verdict', 'originality', 'substance', 'craft', 'strengths', 'weaknesses', 'contradictions', 'productionIssues', 'suggestions', 'variants', 'criteria', 'recommendation', 'recommendationWhy'] };
// Tokenbudgets. Exploration unverändert 14.000/20.000. Creative Development ohne automatische Wiederholung (Korrekturauftrag 15), deshalb
// mit Reserve über den in der Zwischenabnahme gemessenen Höchstwerten (Ausarbeitung 9.005, Review 4.356 Token Ausgabe) und den neuen
// Pflichtfeldern: Ausarbeitung 20.000, Review 10.000. Abgerechnet wird nur die tatsächliche Ausgabe.
const MAXTOK = { ceExplore: 14000, ceDevelop: 20000, ceReview: 10000 };
const MAXTOK_RETRY = { ceExplore: 20000, ceDevelop: 24000, ceReview: 10000 };
// System-Prompt je Auftragsart; das Review erhält das Markenwissen, aber nicht die Rolle der entwickelnden Instanz
const REVIEW_BRAND = CE_BRAND.replace(/^Du bist der Creative Director von JOGA\.[^\n]*\n/, 'Markenwissen JOGA (für die Prüfung):\n');
const SYSTEM = (type) => type === 'ceDevelop' ? CE_BRAND + '\n\n' + CE_DEV_RULES : type === 'ceReview' ? REVIEW_BRAND + '\n\n' + CE_REVIEW_RULES : CE_BRAND + '\n\n' + CE_RULES;

// Schema-Prüfung (Pflichtfelder, Typen, Arrays, Aufzählungen); bewusst eigene Kopie, damit dieses Modul unabhängig versioniert ist
const typeOk = (v, t) => (Array.isArray(t) ? t : [t]).some(x => x === 'null' ? v === null : x === 'array' ? Array.isArray(v) : x === 'number' ? typeof v === 'number' && isFinite(v) : x === 'integer' ? Number.isInteger(v) : typeof v === x && !Array.isArray(v));
// Tragende Schemaabweichungen (Ausarbeitung, Review): Typfehler (z. B. Objekt statt Text) gefährden Darstellung und Prüfung und verwerfen immer;
// fehlende oder abweichende Kernfelder ebenso. Fehlende Nebenfelder, unbekannte Aufzählungswerte und Mengengrenzen werden übernommen und ausgewiesen.
// Die Exploration (PR 1) bleibt unverändert streng.
const CE_CORE = {
  ceDevelop: /^ergebnis\.(concept\.(title|lead|goal|videoSec|doPromise)|dramaturgy\.(principle|flow)|language\.(mode|lines)|caption\.text|minimal\.(staging|level|shots)|(minimal|enhanced)\.level)(:|$)/,
  ceReview: /^ergebnis\.(verdict|suggestions|weaknesses|variants|originality)(:|$)/,
};
export function ceHardSchemaError(type, e) {
  if (!CE_CORE[type]) return true;
  if (/: erwartet /.test(e)) return true;
  const path = e.split(': ')[0];
  if (/^ergebnis(\.(concept|dramaturgy|visual|language|sound|caption|minimal))?$/.test(path)) return true;
  return CE_CORE[type].test(path);
}
export function ceCheckSchema(v, sc, path = '') {
  const errs = [];
  if (!typeOk(v, sc.type)) return [path + ': erwartet ' + sc.type];
  if (v !== null && (sc.type === 'object' || (Array.isArray(sc.type) && sc.type.includes('object')))) {
    (sc.required || []).forEach(k => { if (v[k] === undefined) errs.push(path + '.' + k + ': fehlt'); });
    // null bei optionalen Feldern gilt wie „nicht angegeben“ (Abnahme T2b/T3)
    Object.entries(sc.properties || {}).forEach(([k, s]) => { if (v[k] !== undefined && !(v[k] === null && !(sc.required || []).includes(k))) errs.push(...ceCheckSchema(v[k], s, path + '.' + k)); });
  }
  if (sc.enum && !sc.enum.includes(v)) errs.push(path + ': nicht erlaubt (' + v + ')');
  if (Array.isArray(v) && sc.items) {
    if (sc.minItems && v.length < sc.minItems) errs.push(path + ': mindestens ' + sc.minItems + ' Einträge');
    if (sc.maxItems && v.length > sc.maxItems) errs.push(path + ': höchstens ' + sc.maxItems + ' Einträge');
    v.forEach((x, i) => errs.push(...ceCheckSchema(x, sc.items, path + '[' + i + ']')));
  }
  return errs;
}

const addUsage = (a, b) => { if (!a) return b; if (!b) return a; const o = { ...a }; Object.keys(b).forEach(k => { if (typeof b[k] === 'number') o[k] = (o[k] || 0) + b[k]; }); return o; };
// Ein Auftrag. Creative Development (Ausarbeitung, Review): bei Abschneiden KEINE automatische zweite kostenpflichtige Anfrage – Abbruchgrund
// und Rohantwort bleiben erhalten, ein neuer Versuch wird ausdrücklich angeboten (Korrekturauftrag Abschnitt 15).
// Exploration (PR 1): unverändert genau ein zweiter Versuch mit höherem Limit; beide Anfragen werden getrennt ausgewiesen.
export const CE_NO_AUTO_RETRY = ['ceDevelop', 'ceReview'];
export async function runContent(type, params, { key, fetchImpl = fetch } = {}) {
  const t0 = Date.now();
  const first = await once(type, params, { key, fetchImpl, maxTokens: MAXTOK[type] });
  if (!(first.status === 'error' && first.stage === 'abgeschnitten')) return { ...first, ms: Date.now() - t0, usageParts: first.usage ? [{ note: '', usage: first.usage }] : [] };
  if (CE_NO_AUTO_RETRY.includes(type)) return { ...first, ms: Date.now() - t0, usageParts: first.usage ? [{ note: 'abgeschnitten', usage: first.usage }] : [], retryOffered: true };
  const second = await once(type, params, { key, fetchImpl, maxTokens: MAXTOK_RETRY[type] });
  const parts = [first.usage && { note: 'abgeschnitten', usage: first.usage }, second.usage && { note: 'Wiederholung nach Abschneiden', usage: second.usage }].filter(Boolean);
  return { ...second, ms: Date.now() - t0, usage: addUsage(first.usage, second.usage), usageParts: parts, truncRetry: true, firstError: first.error };
}
async function once(type, params, { key, fetchImpl, maxTokens }) {
  const t0 = Date.now();
  const rec = (o) => ({ type, model: CE_MODEL, ms: Date.now() - t0, finishedAt: new Date().toISOString(), maxTokens, ...o });
  if (!CE_SCHEMAS[type]) return rec({ status: 'error', stage: 'anfrage', error: 'Unbekannter Typ ' + type });
  if (!key) return rec({ status: 'error', stage: 'konfiguration', error: 'ANTHROPIC_API_KEY fehlt in den Netlify-Umgebungsvariablen' });
  const body = {
    model: CE_MODEL, max_tokens: maxTokens,
    system: [{ type: 'text', text: SYSTEM(type), cache_control: { type: 'ephemeral' } }],
    tools: [{ name: 'ergebnis', description: 'Gibt das fertige Ergebnis strukturiert zurück.', input_schema: CE_SCHEMAS[type] }],
    tool_choice: { type: 'tool', name: 'ergebnis' },
    messages: [{ role: 'user', content: cePrompt(type, params || {}) }],
  };
  let r, data, rawText = '';
  try { r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) }); }
  catch (e) { return rec({ status: 'error', stage: 'netz', error: 'Anthropic nicht erreichbar: ' + (e.message || e) }); }
  try { rawText = await r.text(); data = JSON.parse(rawText); } catch (e) { return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: 'API-Antwort nicht lesbar (HTTP ' + r.status + ')', raw: rawText.slice(0, 2000) }); }
  const usage = data.usage || null;
  if (!r.ok) return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: (data.error && data.error.message) || ('API-Fehler HTTP ' + r.status), usage, raw: rawText.slice(0, 2000) });
  const tool = (data.content || []).find(b => b.type === 'tool_use');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  const keepRaw = type !== 'ceExplore'; // vollständige Rohantwort nur für Creative Development (im Auftragsdatensatz, nicht im Datenbestand)
  if (data.stop_reason === 'max_tokens') return rec({ status: 'error', stage: 'abgeschnitten', error: 'Antwort wurde bei ' + maxTokens + ' Token abgeschnitten', usage, stopReason: data.stop_reason, raw: JSON.stringify(tool ? tool.input : text).slice(0, 2000), ...(keepRaw ? { input: tool ? tool.input : null, rawText: tool ? null : text } : {}) });
  if (!tool || typeof tool.input !== 'object') return rec({ status: 'error', stage: 'format', error: 'Keine strukturierte Antwort erhalten', usage, stopReason: data.stop_reason, raw: (text || rawText).slice(0, 2000), ...(keepRaw ? { rawText: text || rawText } : {}) });
  const acc = ceAccept(type, tool.input);
  if (acc.status !== 'done') return rec({ ...acc, usage, stopReason: data.stop_reason, raw: JSON.stringify(tool.input).slice(0, 2000) });
  return rec({ status: 'done', json: acc.json, usage, stopReason: data.stop_reason });
}
// Annahme einer strukturierten Antwort (auch für die kostenfreie Neuverarbeitung einer gespeicherten Rohantwort)
export function ceAccept(type, input0) {
  if (!CE_SCHEMAS[type] || !input0 || typeof input0 !== 'object') return { status: 'error', stage: 'schema', error: 'Keine verarbeitbare Rohantwort' };
  const input = JSON.parse(JSON.stringify(input0));
  // Begründet entfallenes ENHANCED: nur die Begründung zählt, übrige Felder werden nicht verlangt (Abnahme T3)
  if (type === 'ceDevelop' && input.enhanced && typeof input.enhanced === 'object' && String(input.enhanced.skip || '').trim()) input.enhanced = { skip: String(input.enhanced.skip).trim() };
  const errs = ceCheckSchema(input, CE_SCHEMAS[type], 'ergebnis');
  // Nur tragende Abweichungen verwerfen das (bezahlte) Ergebnis; Nebenabweichungen werden übernommen, ausgewiesen und deterministisch geprüft (Abnahme PR 2)
  const hard = errs.filter(e => ceHardSchemaError(type, e)), soft = errs.filter(e => !ceHardSchemaError(type, e));
  if (hard.length) return { status: 'error', stage: 'schema', error: 'Antwort passt nicht zum Schema: ' + hard.slice(0, 6).join('; '), schemaSoft: soft, ...(type !== 'ceExplore' ? { input: input0 } : {}) };
  if (soft.length && type !== 'ceExplore') input.schemaNotes = soft.slice(0, 20);
  return { status: 'done', json: input };
}
