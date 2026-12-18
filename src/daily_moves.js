// DAILY MOVES (Serie der JOGA Content-App): feste Bibliothek mit Seriennummer, Bewegungsanleitung und kompaktem Drehskript je Routine.
// Basisbestand: 40 stehende Routinen (Nr. 1–40, Namen und Bewegungen aus der Vorgabe) und 10 Bodenroutinen (Nr. 41–50).
// Anleitungen, Hooks, Drehskripte und Captions sind Entwürfe zur Prüfung. Statt Daten im Code zu ändern, bleibt der Zustand klein:
// im App-Zustand liegt nur dailyMoves = { v, status: { [id]: { s, at } }, extra: [Routinen ab Nr. 51] }.
// Weitere Routinen: als Eintrag in dailyMoves.extra (gleiches Schema, DM.addRoutine) oder fest in BASE_ROWS/FLOOR ergänzen. Keine Architekturänderung nötig.
const DM = (function () {
  const SERIES = 'DAILY MOVES', SUB = 'Einfach bewegen. Jeden Tag.', SENDER = 'JOGA', WORLD = 'MOVES';
  const STATUS = ['Offen', 'Gedreht', 'Veröffentlicht'];
  const SAFETY = 'Alle Bewegungen bleiben im schmerzfreien, kontrollierbaren Bereich. Bei Schwindel oder Schmerz aufhören. Bei Balance darf die Fußspitze am Boden bleiben.';
  const FORMAT = 'Follow Along. Move first, Musik oder still, Hook als On-Screen-Text, kein gesprochenes Intro.';
  const FULL_SEC = 60, HOOK_SEC = 3, END_SEC = 3, REEL_MOVE_SEC = 8;
  const TAGS = '#nichtyoga #joga #dailymoves';

  // Anleitung je Bewegung (Schlüssel = Bewegungsname aus der Vorgabe). [Text] oder [Text, leichtere Variante].
  const HOW = {
    'Arme': ['Arme locker aus den Schultern ausschütteln.'],
    'Arme ausschütteln': ['Arme aus den Schultern heraus locker ausschütteln, Handgelenke bleiben weich.'],
    'Arme heben': ['Arme über die Seiten nach oben führen, wieder senken. Schultern bleiben unten.'],
    'Arme heben und senken': ['Beim Heben einatmen, beim Senken ausatmen. Langsam, Schultern unten lassen.'],
    'Arme kreuzen': ['Arme vor dem Körper weit öffnen und überkreuzen. Der obere Arm wechselt jedes Mal.'],
    'Arme nach oben drücken': ['Handflächen auf Schulterhöhe nach oben drücken, wieder senken. Schultern bleiben unten.'],
    'Arme nach vorne heben': ['Arme gestreckt bis Schulterhöhe heben und senken. Rücken bleibt lang.'],
    'Arme pendeln': ['Arme locker vor und zurück pendeln lassen, der Schwung kommt aus dem Körper.'],
    'Arme schwingen': ['Arme locker vor dem Körper hin und her schwingen, Knie weich.'],
    'Arme seitlich heben': ['Arme gestreckt seitlich bis Schulterhöhe heben, senken. Nicht höher, Nacken bleibt locker.'],
    'Arme strecken': ['Beide Arme lang nach oben strecken, Finger spreizen, wieder lösen.'],
    'Arme weit öffnen': ['Arme seitlich weit öffnen, Brustbein nach vorn. Nur so weit, dass die Schultern unten bleiben.'],
    'Arme öffnen': ['Arme vor dem Körper zusammenführen, dann seitlich öffnen. Brust bleibt offen.'],
    'Armkreisen': ['Arme seitlich in kleinen Kreisen führen, 30 Sekunden vorwärts, 30 Sekunden rückwärts.'],
    'Armschwingen': ['Arme im Wechsel locker nach vorn und hinten schwingen, wie beim Gehen.'],
    'Auf der Stelle gehen': ['Auf der Stelle gehen, Arme schwingen locker mit. Schritte leise, Zehen heben kaum ab.'],
    'Aufrichten': ['Scheitel nach oben, Brustbein leicht anheben, Schultern sinken lassen. Dann wieder lösen.'],
    'Aufrichten und strecken': ['Aufrichten, Arme nach oben strecken, kurz lang machen, wieder lösen.'],
    'Ausschütteln': ['Arme, Hände und Schultern kurz und locker ausschütteln.'],
    'Beckenkippen': ['Becken abwechselnd nach vorn und nach hinten kippen: Hohlkreuz, dann Rücken flach. Kleine Bewegung.'],
    'Beckenschwingen': ['Becken locker seitlich hin und her schwingen, Knie weich.'],
    'Beckenstrecken': ['Aus leichter Hüftbeuge das Becken nach vorn schieben, Gesäß anspannen, aufrichten.'],
    'Beides kombinieren': ['Seitliches Tippen und Armheben verbinden: Der Fuß tippt, die Arme gehen mit nach oben.'],
    'Bein nach hinten tippen': ['Ein Fuß tippt hinter dem Körper den Boden und kommt zurück. Abwechselnd, Standbein weich.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Beine abwechselnd': ['Ein Bein nach dem anderen kurz locker ausschütteln, Fuß leicht vom Boden.', 'Fußspitze bleibt am Boden, nur das Knie lockern.'],
    'Boxen': ['Abwechselnd locker nach vorn boxen, Knie weich, Rücken lang. Ellbogen nicht durchstrecken.'],
    'Breite Kniebeugen': ['Füße weit, Zehen leicht nach außen, Knie über die Füße beugen. Nur so tief, wie es angenehm ist.', 'Flacher beugen, Oberkörper aufrecht.'],
    'Brust öffnen': ['Schultern nach hinten und unten, Brustbein anheben, Arme leicht nach außen öffnen.'],
    'Brustkorb drehen': ['Hände vor die Brust, Brustkorb nach rechts und links drehen. Becken und Füße bleiben ruhig.'],
    'Brustkorbdrehung': ['Brustkorb nach rechts und links drehen, Arme hängen locker, Becken bleibt vorn.'],
    'Diagonal greifen': ['Mit einer Hand diagonal nach oben zur Gegenseite greifen, Blick folgt. Seitenwechsel nach jeder Wiederholung.'],
    'Diagonal schieben': ['Beide Hände von einer Hüfte diagonal nach oben schieben, dann von der anderen Hüfte. Im Wechsel.'],
    'Diagonale Schläge': ['Mit der rechten Faust diagonal nach links vorn boxen, dann umgekehrt. Die Hüfte dreht mit.'],
    'Diagonales Greifen': ['Eine Hand von der Hüfte diagonal nach oben greifen, Blick folgt. Seitenwechsel nach jeder Wiederholung.'],
    'Diagonales Ziehen': ['Einen Arm von schräg oben diagonal zur gegenüberliegenden Hüfte ziehen. Seitenwechsel. Rumpf bleibt stabil.'],
    'Diagonaltippen': ['Ein Fuß tippt schräg nach vorn, dann schräg nach hinten, im Wechsel mit dem anderen Fuß.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Ellenbogen zurückziehen': ['Hände vor der Brust, Ellenbogen nach hinten ziehen, Schulterblätter zusammen. Schultern bleiben unten.'],
    'Ellenbogen öffnen': ['Fingerspitzen an die Schultern, Ellenbogen nach außen öffnen und wieder zusammenführen.'],
    'Fersen antippen': ['Abwechselnd eine Ferse nach vorn auf den Boden tippen, Zehen heben. Gewicht bleibt im Standbein.'],
    'Fersen zum Po': ['Abwechselnd eine Ferse Richtung Po heben, Knie zeigen nach unten. Oberkörper bleibt aufrecht.', 'Ferse nur halb heben, Fußspitze bleibt am Boden.'],
    'Fersenheben': ['Beide Fersen langsam heben, kurz oben bleiben, langsam senken.', 'Fersen nur halb heben.'],
    'Fersenheben mit Armstreckung': ['Fersen heben und gleichzeitig beide Arme nach oben strecken, dann zusammen senken.', 'Arme seitlich lassen, Fersen nur halb heben.'],
    'Fußwippen': ['Zehen heben, Ferse bleibt am Boden. Dann Fersen heben, Zehen bleiben am Boden. Im Wechsel wippen.'],
    'Ganzer Körper locker wippen': ['In den Knien locker federn, der ganze Körper wippt mit. Keine Sprünge.'],
    'Gegengleich marschieren': ['Marschieren, linker Arm zum rechten Knie, dann umgekehrt. Aufrecht bleiben.', 'Knie nur knöchelhoch heben.'],
    'Gehen am Platz': ['Im Takt auf der Stelle gehen, Arme schwingen gegengleich mit.'],
    'Gerade Schläge': ['Abwechselnd rechts und links geradeaus boxen, Knie weich, Faust locker. Ellbogen nicht durchstrecken.'],
    'Gewichtsverlagerung': ['Langsam das Gewicht von einem Fuß auf den anderen verlagern. Der andere Fuß bleibt am Boden.'],
    'Hand zum Gegenknie': ['Knie heben, die Gegenhand berührt es. Seitenwechsel nach jeder Wiederholung.', 'Knie nur wenige Zentimeter heben.'],
    'Handflächen zusammendrücken': ['Handflächen vor der Brust gegeneinander drücken, 3 Sekunden halten, lösen. Atem fließt weiter.'],
    'Hände': ['Hände aus den Handgelenken locker ausschütteln.'],
    'Hüftbeugen': ['Hüfte nach hinten schieben, Oberkörper kippt mit langem Rücken nach vorn, dann aufrichten. Knie bleiben weich.', 'Hände auf die Oberschenkel legen, weniger tief beugen.'],
    'Hüfte kreisen': ['Becken langsam in beide Richtungen kreisen lassen, Knie weich.'],
    'Hüfte strecken': ['Aus leicht gebeugter Haltung die Hüfte nach vorn schieben und aufrichten.'],
    'Hüftkreisen': ['Becken langsam in beide Richtungen kreisen lassen, 30 Sekunden je Richtung. Knie weich.'],
    'Klatschen': ['Im Takt klatschen: vor dem Körper, über dem Kopf, seitlich im Wechsel.'],
    'Kleine Armkreise': ['Arme seitlich auf Schulterhöhe, kleine Kreise, erst vorwärts, dann rückwärts.'],
    'Kleine Kniebeugen': ['Knie nur wenige Zentimeter beugen und wieder strecken, Rücken lang.'],
    'Knie beugen': ['Knie locker beugen, Gesäß nach hinten, die Arme dürfen mitschwingen.'],
    'Kniebeuge mit Armheben': ['Kniebeuge, dabei Arme nach vorn heben. Beim Aufrichten Arme senken.', 'Flacher beugen.'],
    'Kniebeugen': ['Gesäß nach hinten, Knie über die Füße beugen, aufrichten. Nur so tief, wie es angenehm ist.', 'Flacher beugen.'],
    'Knieheben': ['Abwechselnd ein Knie vor dem Körper heben und den Fuß wieder absetzen. Aufrecht bleiben.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
    'Kontrollierte Rotation': ['Hände vor der Brust, Oberkörper langsam nach rechts und links drehen. Becken bleibt vorn.'],
    'Kopf sanft drehen': ['Kopf langsam nach rechts und links drehen, nur so weit, wie es angenehm ist. Schultern bleiben unten.'],
    'Kopf seitlich neigen': ['Ohr langsam zur Schulter neigen, ohne die Schulter zu heben. Seitenwechsel. Keine Kreise.'],
    'Körper strecken': ['Arme nach oben, den ganzen Körper lang machen, dann lösen.'],
    'Langsam drehen': ['Oberkörper langsam nach rechts und links drehen, Blick folgt. In der Mitte einatmen, beim Drehen ausatmen.'],
    'Langsame Hüftbeugen': ['In 4 Sekunden nach vorn beugen, in 4 Sekunden aufrichten. Knie weich, Rücken lang.', 'Hände auf die Oberschenkel legen.'],
    'Langsame Kniebeugen': ['In 4 Sekunden beugen, in 4 Sekunden aufrichten.', 'Flacher beugen.'],
    'Langsames Armheben': ['Arme in 4 Sekunden nach oben, in 4 Sekunden zurück.'],
    'Langsames Fersenheben': ['In 3 Sekunden hoch, kurz oben, in 3 Sekunden runter.', 'Fersen nur halb heben.'],
    'Langsames Knieheben': ['Knie in 3 Sekunden heben, in 3 Sekunden absetzen. Seitenwechsel.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
    'Locker pendeln': ['Gewicht locker von Fuß zu Fuß pendeln, die Arme schwingen mit.'],
    'Locker wippen': ['Aus den Knien locker federn, Arme hängen lassen.'],
    'Lockeres Marschieren': ['Locker marschieren, Arme hängen, Schultern weich.', 'Knie nur knöchelhoch heben.'],
    'Marschieren': ['Auf der Stelle marschieren, Knie heben, Arme schwingen gegengleich mit.', 'Knie nur knöchelhoch heben.'],
    'Nach oben greifen': ['Abwechselnd mit einem Arm nach oben greifen, Rippen bleiben lang, die andere Hand an der Hüfte.'],
    'Nach oben schieben': ['Handflächen nach oben schieben, als würdest du ein Dach anheben, dann senken.'],
    'Nach unten ziehen': ['Hände über dem Kopf greifen, nach unten zu den Schultern ziehen, Schulterblätter sinken.'],
    'Nach vorne schieben': ['Handflächen vor der Brust nach vorn schieben, Arme lang, wieder zurückziehen.'],
    'Oberkörper drehen': ['Hände an die Hüften, Oberkörper nach rechts und links drehen, Füße bleiben stehen.'],
    'Oberkörperdrehen': ['Arme hängen locker und schwingen beim Drehen mit, Füße bleiben stehen.'],
    'Ruhig atmen und bewegen': ['Beliebig langsam bewegen, zum Beispiel Arme heben oder Gewicht verlagern. Der Atem fließt weiter.'],
    'Rücken mobilisieren': ['Hände auf die Oberschenkel, Rücken abwechselnd rund und lang machen.'],
    'Rücken runden': ['Kinn zur Brust, den Rücken Wirbel für Wirbel runden, Arme hängen vor dem Körper. Dann aufrichten.'],
    'Rückwärtiges Fußtippen': ['Ein Fuß tippt hinter dem Körper den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Rückwärtstippen': ['Ein Fuß tippt hinter dem Körper den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Rückwärtstippen mit Armheben': ['Fuß tippt nach hinten, dabei die Arme nach oben. Zurück, Arme sinken. Abwechselnd.', 'Arme seitlich lassen, Fußspitze nur leicht aufsetzen.'],
    'Rückwärtstippen mit Kniebeuge': ['Fuß tippt nach hinten, das Standbein beugt leicht. Aufrichten, Seitenwechsel.', 'Standbein nur wenig beugen.'],
    'Sanft drehen': ['Oberkörper sanft nach rechts und links drehen, Arme hängen.'],
    'Sanftes Ganzkörperdrehen': ['Becken und Füße drehen mit, der ganze Körper dreht sanft nach rechts und links.'],
    'Schläge nach oben': ['Abwechselnd schräg nach oben boxen, Knie weich, Faust locker.'],
    'Schulterkreisen': ['Beide Schultern kreisen, erst rückwärts, dann vorwärts.'],
    'Schultern': ['Schultern locker ausschütteln, die Arme hängen dabei.'],
    'Schultern heben': ['Schultern zu den Ohren ziehen, kurz halten, fallen lassen.'],
    'Schultern lockern': ['Schultern heben, fallen lassen, locker schütteln.'],
    'Schulterrotation': ['Rechte und linke Schulter im Wechsel nach vorn und hinten drehen, Arme hängen locker.'],
    'Seitlich schieben': ['Beide Hände seitlich wegschieben, dann zur anderen Seite. Füße bleiben stehen.'],
    'Seitlich strecken': ['Ein Arm über den Kopf, Oberkörper neigt sich zur Gegenseite. Seitenwechsel.'],
    'Seitliche Schläge': ['Seitlich boxen, abwechselnd, der Oberkörper dreht leicht mit.'],
    'Seitliches Beintippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Fußtippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Greifen': ['Mit einer Hand seitlich nach oben greifen, Seitenwechsel nach jeder Wiederholung.'],
    'Seitliches Knieheben': ['Knie seitlich nach außen heben, Fuß wieder absetzen. Seitenwechsel.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
    'Seitliches Schieben': ['Beim Seitschritt beide Hände seitlich wegschieben.'],
    'Seitliches Tippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Verlagern': ['Im breiten Stand das Gewicht nach rechts, dann nach links verlagern. Knie weich.'],
    'Seitneigen': ['Einen Arm über den Kopf, Oberkörper neigt sich zur Seite. Seitenwechsel. Nicht nach vorn kippen.'],
    'Seitneigen mit Armheben': ['Beim Neigen den äußeren Arm nach oben führen, aufrichten, Arme senken. Seitenwechsel.'],
    'Seitwärtsschritte': ['Schritt nach rechts, Fuß heranziehen, dann nach links. Kleine Schritte, 1 bis 2 Quadratmeter reichen.'],
    'Seitwärtstippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Versetzter Stand': ['Einen Fuß ein Stück vor den anderen stellen, Gewicht vor und zurück verlagern. Nach 30 Sekunden den Fuß wechseln.', 'Beide Füße bleiben am Boden, Gewicht nur wenig verlagern.'],
    'Versetztes Fersenheben': ['Im versetzten Stand beide Fersen heben und senken. Nach 30 Sekunden den Fuß wechseln.', 'Fersen nur halb heben.'],
    'Vorbeugen': ['Knie weich, Oberkörper locker nach vorn hängen lassen. Langsam wieder aufrollen.', 'Hände auf die Oberschenkel legen.'],
    'Vorwärtstippen': ['Ein Fuß tippt vor dem Körper den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Zehenheben': ['Zehen heben, Fersen bleiben am Boden, wieder senken.'],
    'Zurückziehen': ['Hände zu den Rippen zurückziehen, Ellenbogen nach hinten.'],
    'Über Kreuz tippen': ['Ein Fuß tippt schräg über den Körper zur Gegenseite. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
  };

  // Stehende Routinen: [Nr, Name, Bewegungen (wie vorgegeben), Hook (On-Screen), Ort, Endcard, Caption, Hinweis, Sekunden je Bewegung]
  const GROUPS = [[1, 10, 'Locker werden'], [11, 20, 'In Schwung kommen'], [21, 30, 'Kraft und Gleichgewicht'], [31, 40, 'Strecken und entspannen'], [41, 50, 'Am Boden']];
  const STAND = [
    [1, 'Guten Morgen', 'Arme heben · Seitneigen · Schulterkreisen · Kniebeugen · Fersenheben', 'Noch vor dem Kaffee.', 'Küche', 'Morgen wieder.', 'Fünf Bewegungen, bevor der Tag losgeht. Pyjama ist okay.', ''],
    [2, 'Schultern locker', 'Schultern heben · Schulterkreisen · Arme pendeln · Arme öffnen · Arme ausschütteln', 'Schultern am Hals festgewachsen?', 'Büro oder Flur', 'Für den Nachmittag speichern.', 'Fünf Bewegungen für die Schultern. Geht im Stehen, geht am Schreibtisch.', ''],
    [3, 'Rücken bewegen', 'Rücken runden · Brust öffnen · Oberkörper drehen · Seitneigen · Vorbeugen', 'Rücken zickt? Fünf Bewegungen.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen für den Rücken. Langsam und nur so weit, wie es angenehm ist.', 'Beim Vorbeugen Knie weich und langsam aufrollen.'],
    [4, 'Hüfte locker', 'Beckenkippen · Hüftkreisen · Seitliches Verlagern · Knieheben · Beckenschwingen', 'Hüfte eingerostet?', 'Wohnzimmer', 'Morgen nochmal.', 'Fünf Bewegungen für die Hüfte. Ohne Matte, ohne Umziehen.', ''],
    [5, 'Arme in Bewegung', 'Armkreisen · Armschwingen · Arme kreuzen · Nach oben greifen · Ausschütteln', 'Arme können mehr als Maus und Tastatur.', 'Büro', 'Speichern für die Pause.', 'Fünf Bewegungen für die Arme. Geht überall, wo du stehen kannst.', ''],
    [6, 'Füße wach machen', 'Fersenheben · Zehenheben · Fußwippen · Fersen antippen · Auf der Stelle gehen', 'Wann hast du deine Füße zuletzt bewegt?', 'Flur, in Socken oder barfuß', 'Barfuß morgen nochmal.', 'Fünf Bewegungen für die Füße. In Socken oder barfuß, auf rutschfestem Boden.', 'Rutschfester Boden. Bei Socken auf glattem Boden besser barfuß oder mit Schuhen.'],
    [7, 'Brustkorb öffnen', 'Arme öffnen · Ellenbogen zurückziehen · Arme heben · Brustkorb drehen · Seitlich strecken', 'Zu lange gesessen? Brust auf.', 'Büro oder Flur', 'Speichern für den Nachmittag.', 'Fünf Bewegungen, die die Brust öffnen. Für alle, die zu lange gesessen haben.', ''],
    [8, 'Einmal durchbewegen', 'Schulterkreisen · Hüftkreisen · Kniebeugen · Oberkörperdrehen · Fersenheben', 'Einmal alles bewegen.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, einmal durch den ganzen Körper. Keine Vorkenntnisse.', ''],
    [9, 'Alles ausschütteln', 'Hände · Arme · Schultern · Beine abwechselnd · Ganzer Körper locker wippen', 'Ausschütteln. Einfach alles.', 'Park oder Hof', 'Draußen auch.', 'Fünf Bewegungen, nur ausschütteln. Von den Händen bis zum Wippen.', 'Beim Beineschütteln Fußspitze am Boden lassen, wenn es wackelt.'],
    [10, 'Schluss mit Sitzen', 'Aufrichten · Arme strecken · Hüfte strecken · Kniebeugen · Rückwärtiges Fußtippen', 'Aufstehen. Jetzt.', 'Büro', 'Zwischendurch wieder.', 'Fünf Bewegungen gegen das Sitzen. Schreibtisch stehen lassen und los.', ''],
    [11, 'Einfach losgehen', 'Gehen am Platz · Knieheben · Fersen zum Po · Seitliches Tippen · Armschwingen', 'Gehen am Platz. Mehr nicht.', 'Küche oder Flur', 'Speichern. Nachmachen.', 'Fünf Bewegungen, die mit Gehen am Platz anfangen. Wenig Platz reicht.', 'Bei Fersen zum Po und Knieheben bei Wackeln Fußspitze unten lassen.'],
    [12, 'Rechts und links', 'Seitwärtsschritte · Seitliches Greifen · Seitliches Schieben · Seitliches Tippen · Seitneigen', 'Erst rechts. Dann links.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen zur Seite. Rechts und links gleich oft.', ''],
    [13, 'Über Kreuz', 'Hand zum Gegenknie · Diagonal greifen · Gegengleich marschieren · Diagonal schieben · Über Kreuz tippen', 'Linker Arm, rechtes Knie.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen über Kreuz. Rechts und links wechseln sich ab.', 'Knie nur so hoch heben, wie es sicher ist.'],
    [14, 'Hoch und runter', 'Kniebeugen · Arme heben · Fersenheben · Kniebeuge mit Armheben · Aufrichten und strecken', 'Hoch und runter, fünf Varianten.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, die hoch und runter gehen. Nur so tief, wie es angenehm ist.', ''],
    [15, 'Box dich locker', 'Gerade Schläge · Diagonale Schläge · Seitliche Schläge · Schläge nach oben · Lockeres Marschieren', 'Boxen. Ohne Boxsack.', 'Wohnzimmer', 'Wieder mal Luft boxen.', 'Fünf Bewegungen, die ins Leere boxen. Knie weich, Faust locker.', 'Ellbogen nicht durchstrecken, Schläge kontrolliert abbremsen.'],
    [16, 'Kleine Schritte', 'Vorwärtstippen · Rückwärtstippen · Seitwärtstippen · Diagonaltippen · Gehen am Platz', 'Kleine Schritte, wenig Platz.', 'Flur oder Küche', 'Speichern. Nachmachen.', 'Fünf Bewegungen mit kleinen Schritten. Ein Quadratmeter reicht.', 'Bei Unsicherheit Fußspitze nur leicht aufsetzen.'],
    [17, 'Ziehen und schieben', 'Nach vorne schieben · Zurückziehen · Nach oben schieben · Nach unten ziehen · Seitlich schieben', 'Schieben. Ziehen. Ohne Gerät.', 'Büro oder Wohnzimmer', 'Speichern für die Pause.', 'Fünf Bewegungen für Arme und Rücken, nur mit Luft als Widerstand.', ''],
    [18, 'Bewegung mit Rhythmus', 'Marschieren · Seitwärtsschritte · Klatschen · Knieheben · Armschwingen', 'Mit Takt geht es leichter.', 'Wohnzimmer', 'Morgen im Takt.', 'Fünf Bewegungen im Takt. Mit Musik oder mit Klatschen.', 'Gleichmäßiger Takt. Für YouTube nur lizenzfreie Musik.'],
    [19, 'Hampelmann ohne Hüpfen', 'Seitliches Tippen · Arme heben · Beides kombinieren · Rückwärtstippen mit Armheben · Gehen am Platz', 'Hampelmann ohne Hüpfen.', 'Flur oder Wohnzimmer', 'Leise und trotzdem warm.', 'Fünf Bewegungen wie ein Hampelmann, aber ohne Springen. Leise genug für die Nachbarn.', 'Kein Springen: Der Fuß tippt, er hüpft nicht.'],
    [20, 'Fünf Minuten Energie', 'Marschieren · Boxen · Kniebeugen · Seitwärtsschritte · Diagonal greifen', 'Fünf Minuten Energie.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, fünf Minuten. Wenn der Nachmittag zäh wird.', ''],
    [21, 'Starke Beine', 'Kleine Kniebeugen · Breite Kniebeugen · Seitliches Verlagern · Rückwärtstippen mit Kniebeuge · Fersenheben', 'Starke Beine. Ohne Geräte.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen für die Beine. Nur so tief, wie es angenehm ist.', 'Bei Rückwärtstippen mit Kniebeuge Standbein nur wenig beugen.'],
    [22, 'Stabil stehen', 'Gewichtsverlagerung · Versetzter Stand · Knieheben · Seitliches Fußtippen · Rückwärtstippen', 'Wie stabil stehst du?', 'Wohnzimmer', 'Morgen nochmal.', 'Fünf Bewegungen für einen sicheren Stand. Die Fußspitze darf immer am Boden bleiben.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [23, 'Kraft ohne Gewichte', 'Kniebeugen · Hüftbeugen · Handflächen zusammendrücken · Ellenbogen zurückziehen · Fersenheben', 'Kraft ohne Hantel.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen ohne Gewichte. Die Spannung kommt aus dem Körper.', ''],
    [24, 'Starke Körpermitte', 'Knieheben · Hand zum Gegenknie · Seitliches Knieheben · Kontrollierte Rotation · Diagonales Ziehen', 'Körpermitte. Im Stehen.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen für die Körpermitte. Im Stehen, ohne Plank.', 'Knie nur so hoch, wie du stabil bleibst.'],
    [25, 'Waden und Füße', 'Fersenheben · Zehenheben · Fußwippen · Versetztes Fersenheben · Gehen am Platz', 'Waden brauchen auch Bewegung.', 'Flur', 'Speichern für den Abend.', 'Fünf Bewegungen für Waden und Füße. Langsam und kontrolliert.', 'Bei Wackeln Fersen nur halb heben.'],
    [26, 'Po in Bewegung', 'Hüftbeugen · Bein nach hinten tippen · Seitliches Beintippen · Kniebeugen · Beckenstrecken', 'Po wach machen. Im Stehen.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen für Po und Hüfte. Ohne Matte.', ''],
    [27, 'Balance in Bewegung', 'Vorwärtstippen · Seitwärtstippen · Rückwärtstippen · Knieheben · Gewichtsverlagerung', 'Balance. Fußspitze darf unten bleiben.', 'Wohnzimmer', 'Morgen nochmal.', 'Fünf Bewegungen für die Balance. Fußspitze darf immer unten bleiben.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [28, 'Starke Schultern', 'Arme seitlich heben · Arme nach vorne heben · Kleine Armkreise · Ellenbogen öffnen · Arme nach oben drücken', 'Schultern stark. Ohne Hantel.', 'Büro oder Wohnzimmer', 'Speichern für die Pause.', 'Fünf Bewegungen für die Schultern. Ohne Gewichte, nur mit den Armen selbst.', ''],
    [29, 'Langsam macht stark', 'Langsame Kniebeugen · Langsame Hüftbeugen · Langsames Fersenheben · Langsames Knieheben · Langsames Armheben', 'Vier Sekunden hoch. Vier runter.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, jede in Zeitlupe. Vier Sekunden hoch, vier Sekunden runter.', 'Langsam heißt kontrolliert: nicht in die Gelenke fallen lassen. Bei Wackeln flacher.', 90],
    [30, 'Ganzkörperkraft', 'Kniebeugen · Diagonales Ziehen · Hüftbeugen · Knieheben · Fersenheben mit Armstreckung', 'Ganzer Körper. Fünf Bewegungen.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen für den ganzen Körper. Ohne Geräte, ohne Matte.', ''],
    [31, 'Mach dich lang', 'Arme heben · Diagonal greifen · Seitneigen · Fersenheben · Arme weit öffnen', 'Einmal richtig lang machen.', 'Küche oder Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, die dich lang machen. Von den Fingerspitzen bis zu den Füßen.', ''],
    [32, 'Dreh dich', 'Schulterrotation · Brustkorbdrehung · Armschwingen · Diagonales Greifen · Sanftes Ganzkörperdrehen', 'Dreh dich. Aber sanft.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen, die sich drehen. Sanft, ohne Ruck.', 'Beim Drehen die Füße nicht verdrehen: Knie folgen den Zehen.'],
    [33, 'Seitlich beweglich', 'Seitneigen · Seitliches Greifen · Seitliches Verlagern · Seitliches Tippen · Seitneigen mit Armheben', 'Wann hast du dich zuletzt zur Seite gebeugt?', 'Wohnzimmer', 'Rechts und links wieder.', 'Fünf Bewegungen zur Seite. Rechts und links gleich oft.', ''],
    [34, 'Rückenpause', 'Brust öffnen · Rücken runden · Hüftbeugen · Oberkörperdrehen · Aufrichten', 'Rückenpause im Stehen.', 'Büro oder Flur', 'Speichern für den Nachmittag.', 'Fünf Bewegungen für den Rücken. Nach dem Sitzen langsam anfangen.', 'Beim Hüftbeugen Hände auf die Oberschenkel, Aufrichten langsam.'],
    [35, 'Hüftpause', 'Hüftkreisen · Beckenkippen · Seitliches Verlagern · Rückwärtstippen · Hüfte strecken', 'Hüftpause. Ohne Matte.', 'Büro oder Flur', 'Speichern für die Pause.', 'Fünf Bewegungen für die Hüfte. Kurz aufstehen genügt.', ''],
    [36, 'Nacken und Schultern', 'Kopf sanft drehen · Kopf seitlich neigen · Schultern heben · Schulterkreisen · Arme ausschütteln', 'Nacken zu? Sanft aufmachen.', 'Büro', 'Speichern für den Nachmittag.', 'Fünf Bewegungen für Nacken und Schultern. Alles sanft, nichts erzwingen.', 'Den Kopf nur sanft bewegen, keine Kreise. Bei Schwindel oder Schmerz aufhören.'],
    [37, 'Die kleine Welle', 'Knie beugen · Rücken runden · Hüfte strecken · Brust öffnen · Arme heben', 'Eine Welle durch den Körper.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, die zusammen eine kleine Welle ergeben. Knie weich, Arme locker.', 'Die fünf Bewegungen gehen ineinander über: ohne Pause hintereinander drehen.'],
    [38, 'Tief durchatmen', 'Arme heben und senken · Brust öffnen · Seitneigen · Langsam drehen · Locker pendeln', 'Einmal tief durchatmen.', 'Wohnzimmer oder Balkon', 'Abends wieder.', 'Fünf ruhige Bewegungen. Der Atem muss nichts leisten.', 'Atem nicht erzwingen.', 90],
    [39, 'Feierabend', 'Schultern lockern · Arme schwingen · Hüfte kreisen · Rücken mobilisieren · Körper strecken', 'Feierabend. Jetzt bewegen.', 'Flur', 'Morgen wieder.', 'Fünf Bewegungen zum Feierabend. Jacke aus, Schuhe aus, los.', ''],
    [40, 'Einfach wohlfühlen', 'Locker wippen · Arme schwingen · Seitlich strecken · Sanft drehen · Ruhig atmen und bewegen', 'Einfach wohlfühlen.', 'Wohnzimmer', 'Abends wieder.', 'Fünf ruhige Bewegungen. Ohne Ziel, ohne Leistung.', 'Atem nicht erzwingen.', 90],
  ];

  // Bodenroutinen (Nr. 41–50): eigene Bewegungen mit Anleitung. [Name, Anleitung, leichter?]
  const FLOOR_NOTE = 'Ohne Matte: Bei hartem Boden Jacke oder Handtuch unter Knie oder Becken legen. Bodenübungen nur ohne Schmerzen in Knie und Handgelenken.';
  const FLOOR = [
    [41, 'Im Liegen wach werden', 'Rückenlage', [
      ['Knie zur Brust wiegen', 'Beide Knie zur Brust ziehen und sanft hin und her wiegen.'],
      ['Kniekreise', 'Knie zusammen, mit den Knien kleine Kreise, erst rechts herum, dann links herum.'],
      ['Knie zur Seite sinken lassen', 'Füße aufgestellt, Knie zusammen zur Seite sinken lassen, Blick zur Gegenseite. Seitenwechsel nach jeder Wiederholung.', 'Knie nur wenig sinken lassen.'],
      ['Becken kippen', 'Becken abwechselnd kippen: Rücken flach, dann leichtes Hohlkreuz. Kleine Bewegung.'],
      ['Arme über den Kopf strecken', 'Arme über den Kopf legen, Finger und Zehen weit weg strecken, dann lösen.'],
    ], 'Noch im Bett oder auf dem Boden.', 'Schlafzimmer oder Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen im Liegen. Du musst noch nicht aufstehen.'],
    [42, 'Rücken auf allen Vieren', 'Vierfüßler', [
      ['Katze-Kuh', 'Im Vierfüßler den Rücken abwechselnd runden und senken, im Atemtakt.'],
      ['Faden einfädeln', 'Eine Hand gleitet unter dem Körper durch, die Schulter sinkt zum Boden. Seitenwechsel.', 'Hand nur wenig durchschieben.'],
      ['Gesäß zu den Fersen', 'Gesäß Richtung Fersen schieben, Arme lang nach vorn, 5 Atemzüge.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
      ['Arm und Bein strecken', 'Gegenarm und Gegenbein lang strecken, Becken bleibt ruhig. Seitenwechsel.', 'Nur den Arm oder nur das Bein strecken.'],
      ['Hüfte kreisen im Vierfüßler', 'Becken im Vierfüßler langsam kreisen, in beide Richtungen.'],
    ], 'Rücken lösen auf allen Vieren.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen für den Rücken im Vierfüßler. Langsam und im Atemtakt.'],
    [43, 'Hüfte öffnen am Boden', 'Sitz und Hocke', [
      ['Schneidersitz wechseln', 'Im Schneidersitz aufrichten. Nach 30 Sekunden das andere Bein vorn.'],
      ['Schmetterling', 'Fußsohlen zusammen, Knie fallen lassen, Oberkörper lang nach vorn neigen.', 'Aufrecht sitzen bleiben, Knie nur wenig sinken lassen.'],
      ['90/90 wechseln', 'Beide Knie im Wechsel nach rechts und links sinken lassen, Oberkörper bleibt aufrecht.', 'Mit den Händen hinter dem Körper abstützen.'],
      ['Tiefe Hocke', 'Tief in die Hocke, Fersen am Boden wenn möglich, Ellbogen drücken die Knie auseinander. Halten.', 'Fersen anheben oder mit den Händen am Boden abstützen.'],
      ['Knie kreisen im Vierfüßler', 'Ein Knie seitlich anheben und kreisen lassen, Becken bleibt ruhig. Seitenwechsel.'],
    ], 'Hüfte öffnen. Am Boden.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen für die Hüfte am Boden. Von Sitz bis Hocke.'],
    [44, 'Mitte stark am Boden', 'Rückenlage und Stütz', [
      ['Käfer', 'Rückenlage, Arme und Beine in der Luft, Gegenarm und Gegenbein abwechselnd senken. Rücken bleibt flach.', 'Nur die Fersen antippen statt die Beine zu strecken.'],
      ['Beckenheben', 'Füße aufgestellt, Becken heben, oben 2 Sekunden halten, absenken, wiederholen.'],
      ['Tischposition halten', 'Beine in der Luft, Knie über der Hüfte, Rücken flach. 20 Sekunden halten, kurz ausruhen, wiederholen.', 'Nur ein Bein anheben, abwechselnd.'],
      ['Unterarmstütz', 'Auf Unterarmen und Knien stützen, Körper ein Stück lang. 20 Sekunden halten, kurz ausruhen, wiederholen.', 'Knie bleiben am Boden.'],
      ['Seitstütz mit Knie am Boden', 'Auf dem Unterarm seitlich stützen, Knie bleiben am Boden, Hüfte heben. 15 Sekunden je Seite, im Wechsel wiederholen.', 'Hüfte nur wenig anheben.'],
    ], 'Mitte stark. Ohne Sit-ups.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen für die Körpermitte am Boden. Ohne Sit-ups.'],
    [45, 'Schultern und Brust am Boden', 'Bauchlage und Sitz', [
      ['Sphinx', 'Bauchlage, auf die Unterarme stützen, Brust öffnen, 5 Atemzüge.'],
      ['Leichte Kobra', 'Hände unter die Schultern, nur leicht abstützen und die Brust heben. Becken bleibt am Boden.', 'Auf den Unterarmen bleiben.'],
      ['Schwimmer', 'Bauchlage, Gegenarm und Gegenbein leicht heben, abwechselnd.'],
      ['Kind', 'Gesäß zu den Fersen, Arme lang nach vorn, Stirn Richtung Boden, 5 Atemzüge.'],
      ['Brust öffnen im Sitzen', 'Im Sitzen die Hände hinter dem Rücken verschränken, Brust heben, 5 Atemzüge.', 'Hände nur hinter dem Gesäß abstützen.'],
    ], 'Schultern und Brust. Auf dem Bauch.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen für Schultern und Brust, die meisten in Bauchlage.'],
    [46, 'Sitzen entlasten', 'Sitz', [
      ['Seitneigung im Schneidersitz', 'Im Schneidersitz aufrichten, Arm über den Kopf, seitlich neigen. 5 Atemzüge je Seite.'],
      ['Drehung im Sitzen', 'Hand ans hintere Knie, den Oberkörper aufrecht drehen. 5 Atemzüge je Seite.'],
      ['Nackendehnung', 'Ohr langsam zur Schulter, ohne die Schulter zu heben. Je Seite 20 Sekunden, im Wechsel wiederholen. Keine Kreise.'],
      ['Vorbeuge im Sitzen', 'Im Sitzen mit langem Rücken nach vorn neigen, Hände vor dem Körper ablegen.', 'Aufrechter sitzen, weniger weit vorbeugen.'],
      ['Arme über den Kopf strecken', 'Arme lang nach oben strecken, die Finger spreizen, lösen.'],
    ], 'Sitzen, aber bequem.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen im Sitzen auf dem Boden. Weg vom Stuhl, hin zum Boden.'],
    [47, 'Beine lang machen', 'Rückenlage', [
      ['Bein hoch', 'Rückenlage, ein Bein anheben, die Hände fassen den Oberschenkel. 30 Sekunden je Seite.'],
      ['Happy Baby', 'Füße greifen, Knie Richtung Achseln ziehen, sanft hin und her wiegen.', 'Statt der Füße die Oberschenkel greifen.'],
      ['Knie zur Brust', 'Beide Knie zur Brust ziehen, 5 Atemzüge.'],
      ['Fußkreise', 'Ein Bein in der Luft, den Fuß kreisen lassen, in beide Richtungen. Seitenwechsel.'],
      ['Beine ausstrecken und ausschütteln', 'Beine lang auf den Boden legen und kurz locker ausschütteln.'],
    ], 'Beine hoch.', 'Wohnzimmer', 'Abends wieder.', 'Fünf Bewegungen für die Beine in Rückenlage.'],
    [48, 'Aufstehen vom Boden', 'Boden bis Stand', [
      ['Auf die Seite rollen', 'Aus der Rückenlage auf die Seite rollen, Knie angewinkelt.'],
      ['Aufstützen', 'Mit dem Unterarm und der Hand aufstützen, Oberkörper kommt hoch.'],
      ['Halbkniestand', 'Ein Knie bleibt am Boden, der andere Fuß steht vor dir. Gewicht auf den vorderen Fuß.', 'Beide Hände auf dem vorderen Oberschenkel.'],
      ['Aufstehen', 'Aus dem Halbkniestand aufstehen. Hände dürfen helfen.', 'Hände nutzen und Schwung vermeiden.'],
      ['Wieder hinsetzen', 'Langsam und kontrolliert wieder zum Boden gehen, Hände dürfen helfen.'],
    ], 'Kommst du noch vom Boden hoch?', 'Wohnzimmer', 'Morgen nochmal.', 'Fünf Bewegungen vom Boden in den Stand und zurück. Hände dürfen helfen.'],
    [49, 'Boden-Flow', 'Vierfüßler, Boden, Hocke', [
      ['Vierfüßler Welle', 'Im Vierfüßler eine Welle durch den Rücken schicken, Becken kreist leicht mit.'],
      ['Zum Kind sinken', 'Gesäß zu den Fersen sinken lassen, Arme nach vorn.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
      ['Sphinx', 'Nach vorn gleiten, auf die Unterarme, Brust öffnen.'],
      ['Zurück in den Vierfüßler', 'Aus der Bauchlage zurück in den Vierfüßler drücken.'],
      ['In die Hocke kommen', 'Füße zu den Händen setzen, Hocke einnehmen und aufrichten.', 'Hände am Boden lassen.'],
    ], 'Ein Flow. Am Boden.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, die ineinander übergehen: Vierfüßler, Kind, Sphinx, Hocke.'],
    [50, 'Runterkommen am Boden', 'Rückenlage', [
      ['Ausschütteln im Liegen', 'In Rückenlage Arme und Beine locker ausschütteln.'],
      ['Arme und Beine weit auslegen', 'Arme und Beine weit auslegen und lang werden lassen.'],
      ['Hände auf Bauch und Brust', 'Eine Hand auf den Bauch, eine auf die Brust. Spüren, wie sie sich heben.'],
      ['Ruhig atmen', '4 Sekunden einatmen, 6 Sekunden ausatmen. Nichts erzwingen.'],
      ['Ruhig liegen', 'Einfach liegen bleiben und nichts tun.'],
    ], 'Runterkommen. Liegend.', 'Schlafzimmer oder Wohnzimmer', 'Abends wieder.', 'Fünf ruhige Bewegungen im Liegen. Atem nicht erzwingen.', 90],
  ];

  const pad = (n) => String(n).padStart(3, '0');
  const groupOf = (nr) => { const g = GROUPS.find(([a, b]) => nr >= a && nr <= b); return g ? g[2] : 'Weitere'; };
  const capFull = (nr, text) => text + '\n\n' + SERIES + ' Nr. ' + nr + ' · ' + SUB + '\n' + TAGS + '\nFolg mir für mehr JOGA.';
  const setupOf = (floor, ort) => floor
    ? 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Bodenhöhe oder leicht erhöht. Ort: ' + ort + '. Platz ca. 2 × 1 Meter.'
    : 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Brusthöhe. Ort: ' + ort + '. Platz 1 bis 2 Quadratmeter.';
  const mv = (title, how, easier, sec) => ({ title, how, easier: easier || '', sec });
  const standRoutine = (r) => {
    const sec = r[8] || FULL_SEC;
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Stehend', name: r[1], hook: r[3], setup: setupOf(false, r[4]), end: r[5],
      caption: capFull(r[0], r[6]), note: r[7] || '', sec,
      moves: r[2].split(' · ').map((t) => { const h = HOW[t]; return { n: 0, ...mv(t, h ? h[0] : '', h ? h[1] : '', sec) }; }).map((m, i) => ({ ...m, n: i + 1 })),
    };
  };
  const floorRoutine = (r) => {
    const sec = r[8] || FULL_SEC;
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Boden', name: r[1], hook: r[4], setup: setupOf(true, r[5]), end: r[6],
      caption: capFull(r[0], r[7]), note: FLOOR_NOTE, sec,
      moves: r[3].map((m, i) => ({ n: i + 1, ...mv(m[0], m[1], m[2], sec) })),
    };
  };
  const BASE = STAND.map(standRoutine).concat(FLOOR.map(floorRoutine));

  const fullSec = (r) => r.moves.reduce((a, m) => a + (m.sec || FULL_SEC), 0);
  const reelSec = (r) => HOOK_SEC + r.moves.length * REEL_MOVE_SEC + END_SEC;
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  // Kompaktes Drehskript als Text (zum Kopieren)
  function scriptText(r) {
    const t = [];
    t.push(SERIES + ' Nr. ' + r.nr + ' · ' + r.name + ' (' + r.group + ')');
    t.push('Absender ' + SENDER + ' · Welt ' + WORLD + ' · Entwurf, noch nicht geprüft');
    t.push('Format: ' + FORMAT);
    t.push('Bild: ' + r.setup);
    t.push('Hook (0–' + HOOK_SEC + ' s, On-Screen-Text): ' + r.hook);
    t.push('Ablauf Full Follow Along (' + mmss(fullSec(r)) + ' Min.):');
    r.moves.forEach((m) => t.push(m.n + '. ' + m.title + ' (' + m.sec + ' s): ' + m.how + (m.easier ? ' Leichter: ' + m.easier : '')));
    t.push('Zeitangaben in der Anleitung sind Teile der Bewegungsdauer und werden bei Bedarf wiederholt.');
    t.push('Reel-Schnitt (ca. ' + reelSec(r) + ' s): Hook ' + HOOK_SEC + ' s, je Bewegung ' + REEL_MOVE_SEC + ' s, Endcard ' + END_SEC + ' s.');
    t.push('Endcard: ' + r.end);
    if (r.note) t.push('Hinweis: ' + r.note);
    t.push('Sicherheit: ' + SAFETY);
    t.push('Caption:\n' + r.caption);
    return t.join('\n');
  }

  // ---- Zustand (Teil des App-Zustands, Schlüssel dailyMoves) ----
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const validRoutine = (r) => isObj(r) && typeof r.name === 'string' && r.name.trim() && Number.isInteger(r.nr) && r.nr > 50 && Array.isArray(r.moves) && r.moves.length > 0 && r.moves.every((m) => isObj(m) && typeof m.title === 'string' && m.title);
  const emptyState = () => ({ v: 1, status: {}, extra: [] });
  function normalizeState(x) {
    const o = isObj(x) ? x : {};
    const status = {};
    if (isObj(o.status)) Object.keys(o.status).forEach((id) => { const e = o.status[id]; if (isObj(e) && (e.s === 'Gedreht' || e.s === 'Veröffentlicht')) status[id] = { s: e.s, at: typeof e.at === 'string' ? e.at : '' }; });
    const seen = new Set(), extra = [];
    (Array.isArray(o.extra) ? o.extra : []).forEach((r) => { if (validRoutine(r) && !seen.has(r.nr)) { seen.add(r.nr); extra.push(r); } });
    return { v: 1, status, extra };
  }
  const all = (dm) => BASE.concat(normalizeState(dm).extra).sort((a, b) => a.nr - b.nr);
  const statusOf = (dm, id) => { const e = isObj(dm) && isObj(dm.status) ? dm.status[id] : null; return e && STATUS.includes(e.s) ? { s: e.s, at: e.at || '' } : { s: 'Offen', at: '' }; };
  function setStatus(dm, id, s, at) {
    const n = normalizeState(dm); const status = { ...n.status };
    if (s === 'Offen') delete status[id]; else if (s === 'Gedreht' || s === 'Veröffentlicht') status[id] = { s, at: at || '' };
    return { ...n, status };
  }
  const counts = (dm) => { const c = { Offen: 0, Gedreht: 0, Veröffentlicht: 0 }; all(dm).forEach((r) => { c[statusOf(dm, r.id).s]++; }); return c; };
  const nextNr = (dm) => all(dm).reduce((a, r) => Math.max(a, r.nr), 0) + 1;
  // Weitere Routine ergänzen: vergibt die nächste Seriennummer. Gruppe, Hook, Endcard, Caption-Text sind frei.
  function addRoutine(dm, r) {
    const n = normalizeState(dm), nr = nextNr(n);
    const rt = { id: 'dm' + pad(nr), nr, group: r.group || 'Weitere', pos: r.pos || 'Stehend', name: r.name, hook: r.hook || '', setup: r.setup || '', end: r.end || '', caption: capFull(nr, r.captionText || ''), note: r.note || '', sec: r.sec || FULL_SEC, moves: (r.moves || []).map((m, i) => ({ n: i + 1, title: m.title, how: m.how || '', easier: m.easier || '', sec: m.sec || r.sec || FULL_SEC })) };
    if (!validRoutine(rt)) throw new Error('Routine unvollständig');
    return { ...n, extra: [...n.extra, rt] };
  }
  const groupsOf = (dm) => { const seen = [], g = (x) => { if (!seen.includes(x)) seen.push(x); }; GROUPS.forEach((x) => g(x[2])); all(dm).forEach((r) => g(r.group)); return seen; };
  return { SERIES, SUB, SENDER, WORLD, STATUS, SAFETY, FORMAT, FULL_SEC, HOOK_SEC, END_SEC, REEL_MOVE_SEC, GROUPS, HOW, BASE, emptyState, normalizeState, all, statusOf, setStatus, counts, nextNr, addRoutine, groupsOf, scriptText, fullSec, reelSec, mmss };
})();
