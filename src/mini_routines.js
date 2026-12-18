// Mini-Routinen (Arbeitstitel „JOGA. MOVE ANYWHERE.“): zehn Bewegungsroutinen im Stehen, ohne Geräte, Matte, Wand und Vorbereitung.
// Reine Referenzdaten (nur lesen). Kein Teil des Content-Zustands, keine Änderung an Speicher, Engines oder Server.
// Routinen- und Serienname sind Arbeitsnamen, keine freigegebenen Submarken. Stand: Grundgerüste, noch nicht choreografiert.
const MINI = (function () {
  const PRINCIPLES = [
    'Ausschließlich im Stehen.',
    'Keine Geräte, keine Matte, keine Wand.',
    'Maximal ein bis zwei Quadratmeter Platz.',
    'Keine Sprünge, keine komplizierten Schrittfolgen.',
    'Fließende Übergänge statt isolierter Übungen.',
    'Fünf Minuten als Standard, zehn Minuten als Option.',
    'Keine Vorkenntnisse erforderlich.',
  ];
  const SAFETY = 'Alle Bewegungen bleiben im schmerzfreien, kontrollierbaren Bereich. Bei Balanceübungen kann die Fußspitze jederzeit am Boden bleiben.';
  const FORMATS = [
    { name: 'Follow Along Reel', dur: '30–60 Sek.', use: 'Entdecken und direkt mitmachen' },
    { name: 'Full Follow Along', dur: '5 Min.', use: 'Vollständige Bewegungsroutine' },
    { name: 'Karussell', dur: '7 Slides', use: 'Abspeichern und selbstständig ausführen' },
  ];
  const R = (nr, name, focus, goal, intro, dur, minMin, maxMin, moves) => ({
    id: 'mr' + (nr < 10 ? '0' : '') + nr, nr, name, focus, goal, intro, dur, minMin, maxMin,
    moves: moves.map(([title, text], i) => ({ n: i + 1, title, text })),
  });
  const ROUTINES = [
    R(1, 'THE WAKE UP', 'Ganzkörper · Mobilisation · Aktivierung', 'Wach werden', 'Die kleine Bewegungsroutine zum Wachwerden. Nicht nur morgens.', 'Je Bewegung 60 Sekunden. Insgesamt 5 Minuten.', 5, 5, [
      ['Groß machen', 'Arme über die Seiten nach oben führen und wieder senken.'],
      ['Lang machen', 'Abwechselnd mit einem Arm nach oben und zur Gegenseite greifen.'],
      ['Aufdrehen', 'Oberkörper nach rechts und links drehen, Arme locker mitschwingen lassen.'],
      ['Klein machen', 'Knie beugen, Arme nach vorne führen und wieder aufrichten.'],
      ['Hoch hinaus', 'Auf die Zehenspitzen kommen und gleichzeitig die Arme nach oben strecken.'],
    ]),
    R(2, 'THE SPIRAL', 'Rotation · Wirbelsäule · Koordination', 'Aufdrehen', '', 'Je Bewegung 60 Sekunden. Insgesamt 5 Minuten.', 5, 5, [
      ['Schulterkreise', 'Beide Schultern kreisen, anschließend abwechselnd rechts und links.'],
      ['Beckenkreise', 'Das Becken langsam in beide Richtungen kreisen lassen.'],
      ['Horizontale Spirale', 'Arme seitlich öffnen und den Oberkörper abwechselnd drehen.'],
      ['Diagonale Spirale', 'Beide Hände von einer Hüftseite diagonal nach oben zur Gegenseite führen.'],
      ['Über Kreuz', 'Rechtes Knie und linken Ellenbogen annähern. Seitenwechsel.'],
    ]),
    R(3, 'THE WAVE', 'Fließende Bewegung · Rücken · Körpergefühl', 'Geschmeidiger werden', 'Hier entsteht eine durchgehende Bewegungswelle durch den gesamten Körper.', 'Alle fünf Bewegungen zu einer kontinuierlichen Schleife verbinden. 5 Minuten.', 5, 5, [
      ['Öffnen', 'Brustbein anheben, Arme nach außen öffnen.'],
      ['Runden', 'Knie leicht beugen, Rücken sanft runden, Arme nach vorne führen.'],
      ['Abtauchen', 'Hüfte nach hinten schieben, Oberkörper nach vorne neigen.'],
      ['Auftauchen', 'Hüfte strecken, Oberkörper wieder aufrichten.'],
      ['Welle vollenden', 'Arme über die Seiten nach oben und zurück nach unten führen.'],
    ]),
    R(4, 'THE BALANCE', 'Gleichgewicht · Stabilität · Fußgelenke', 'Gleichgewicht trainieren', 'Eine Routine für Fähigkeiten, die wir im Alltag viel zu selten bewusst trainieren.', 'Je Bewegung 60 Sekunden, beide Seiten berücksichtigen. Insgesamt 5 Minuten.', 5, 5, [
      ['Pendeln', 'Gewicht von einem Fuß auf den anderen verlagern.'],
      ['Abheben', 'Abwechselnd einen Fuß wenige Zentimeter anheben.'],
      ['Knie heben', 'Ein Knie nach vorne anheben und wieder absetzen.'],
      ['Antippen', 'Mit einem Fuß vorne, seitlich und hinten den Boden berühren.'],
      ['Schweben', 'Auf einem Bein stehen und das andere leicht nach hinten führen.'],
    ]),
    R(5, 'THE CROSS', 'Koordination · Diagonale Bewegung · Ganzkörper', 'Koordination verbessern', 'Überkreuzbewegungen, die sich zunehmend zu einer kleinen Choreografie verbinden.', 'Je Bewegung 60 Sekunden. Insgesamt 5 Minuten.', 5, 5, [
      ['Cross Walk', 'Auf der Stelle gehen, Arme gegengleich bewegen.'],
      ['Cross Touch', 'Mit der Hand das gegenüberliegende Knie berühren.'],
      ['Cross Heel', 'Ferse nach hinten anheben, gegenüberliegende Hand zur Ferse führen.'],
      ['Cross Reach', 'Abwechselnd diagonal nach oben greifen.'],
      ['Cross Step', 'Seitlich antippen und gleichzeitig den gegenüberliegenden Arm diagonal führen.'],
    ]),
    R(6, 'THE DESK RESET', 'Schultern · Brustkorb · Hüfte', 'Sitzen unterbrechen', 'Für alle, die zu lange gesessen haben.', 'Je Bewegung 60 Sekunden. Insgesamt 5 Minuten.', 5, 5, [
      ['Schulterlift', 'Schultern anheben und bewusst wieder sinken lassen.'],
      ['Open & Close', 'Arme vor dem Körper zusammenführen und weit öffnen.'],
      ['Side Reach', 'Abwechselnd nach rechts und links oben greifen.'],
      ['Hip Hinge', 'Hüfte nach hinten schieben, Oberkörper neigen und wieder aufrichten.'],
      ['Back Step', 'Abwechselnd einen Fuß nach hinten setzen und beide Arme anheben.'],
    ]),
    R(7, 'THE GROOVE', 'Rhythmus · Ausdauer · Bewegungsfreude', 'In Schwung kommen', 'Etwas mehr Dynamik, aber ohne Springen. Funktioniert besonders gut mit Musik.', 'Je Bewegung 60 Sekunden. Ein oder zwei Durchgänge. 5–10 Minuten.', 5, 10, [
      ['March', 'Rhythmisch auf der Stelle gehen.'],
      ['Step Touch', 'Seitwärtsschritt, anderen Fuß heranziehen.'],
      ['Push', 'Beim Seitwärtsschritt beide Hände nach vorne schieben.'],
      ['Pull', 'Abwechselnd Knie anheben und Ellenbogen nach unten ziehen.'],
      ['Reach', 'Seitwärtsschritte mit abwechselndem Griff nach oben verbinden.'],
    ]),
    R(8, 'THE GROUND', 'Beinkraft · Stabilität · Hüftmobilität', 'Kraft aufbauen', 'Kraftvolle, kontrollierte Bewegungen ohne zusätzliche Gewichte.', 'Je Bewegung 60 Sekunden. Ein oder zwei Durchgänge. 5–10 Minuten.', 5, 10, [
      ['Squat', 'Kniebeuge in individuell angenehmer Tiefe.'],
      ['Squat & Reach', 'Kniebeuge, beim Aufrichten Arme nach oben strecken.'],
      ['Side Shift', 'Im breiten Stand das Gewicht seitlich verlagern.'],
      ['Back Tap', 'Abwechselnd einen Fuß nach hinten setzen, Standbein leicht beugen.'],
      ['Heel Lift', 'Fersen kontrolliert anheben und senken.'],
    ]),
    R(9, 'THE CIRCLE', 'Gelenkmobilität · Bewegungsradius · Lockerung', 'Gelenke mobilisieren', 'Alles dreht sich. Eine Routine, die bewusst mit runden statt geradlinigen Bewegungen arbeitet.', 'Je Bewegung 60 Sekunden. Insgesamt 5 Minuten.', 5, 5, [
      ['Kleine Kreise', 'Handgelenke und Unterarme kreisen lassen.'],
      ['Große Kreise', 'Abwechselnd mit den Armen große Kreise zeichnen.'],
      ['Körperkreise', 'Oberkörper in einem kleinen, kontrollierten Radius kreisen lassen.'],
      ['Hüftkreise', 'Becken in beide Richtungen kreisen.'],
      ['Kniekreise', 'Ein Knie anheben, kleine Kreise aus der Hüfte beschreiben. Seitenwechsel.'],
    ]),
    R(10, 'THE SLOW DOWN', 'Entschleunigung · Atem · Körperwahrnehmung', 'Runterkommen', 'Eine ruhige Bewegungsroutine als Gegenpol zum hektischen Alltag.', 'Je Bewegung 60–120 Sekunden. Insgesamt 5–10 Minuten. Den Atem nicht erzwingen.', 5, 10, [
      ['Rise & Fall', 'Einatmend Arme heben, ausatmend senken.'],
      ['Open & Close', 'Einatmend Brustkorb öffnen, ausatmend Arme zusammenführen.'],
      ['Side Flow', 'Langsame, abwechselnde Seitneigungen.'],
      ['Soft Twist', 'Sanfte Oberkörperrotation mit locker schwingenden Armen.'],
      ['Sway', 'Gewicht langsam von rechts nach links verlagern, Arme frei mitbewegen.'],
    ]),
  ];
  const minLabel = (r) => r.minMin === r.maxMin ? r.minMin + ' Min.' : r.minMin + '–' + r.maxMin + ' Min.';
  return { SERIES: 'JOGA. MOVE ANYWHERE.', CLAIM: 'Überall. Jederzeit. Einfach bewegen.', PRINCIPLES, SAFETY, FORMATS, ROUTINES, minLabel };
})();
