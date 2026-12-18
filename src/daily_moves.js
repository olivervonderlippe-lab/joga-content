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
    'Diagonales Ziehen': ['Einen Arm von schräg oben diagonal zur gegenüberliegenden Hüfte ziehen. Im Wechsel rechts und links. Rumpf bleibt stabil.'],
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
    'Hüfte kreisen': ['Becken langsam kreisen lassen, 30 Sekunden je Richtung. Knie weich.'],
    'Hüfte strecken': ['Aus leicht gebeugter Haltung die Hüfte nach vorn schieben und aufrichten.'],
    'Hüftkreisen': ['Becken langsam in beide Richtungen kreisen lassen, 30 Sekunden je Richtung. Knie weich.'],
    'Klatschen': ['Im Takt klatschen: vor dem Körper, über dem Kopf, seitlich im Wechsel.'],
    'Kleine Armkreise': ['Arme seitlich auf Schulterhöhe, kleine Kreise: 30 Sekunden vorwärts, 30 Sekunden rückwärts.'],
    'Kleine Kniebeugen': ['Knie nur wenige Zentimeter beugen und wieder strecken, Rücken lang.'],
    'Knie beugen': ['Knie locker beugen, Gesäß nach hinten, die Arme dürfen mitschwingen.'],
    'Kniebeuge mit Armheben': ['Kniebeuge, dabei Arme nach vorn heben. Beim Aufrichten Arme senken.', 'Flacher beugen.'],
    'Kniebeugen': ['Gesäß nach hinten, Knie über die Füße beugen, aufrichten. Nur so tief, wie es angenehm ist.', 'Flacher beugen.'],
    'Knieheben': ['Abwechselnd ein Knie vor dem Körper heben und den Fuß wieder absetzen. Aufrecht bleiben.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
    'Kontrollierte Rotation': ['Hände vor der Brust, Oberkörper langsam nach rechts und links drehen. Becken bleibt vorn.'],
    'Kopf sanft drehen': ['Kopf langsam nach rechts und links drehen, nur so weit, wie es angenehm ist. Schultern bleiben unten.'],
    'Kopf seitlich neigen': ['Ohr langsam zur Schulter neigen, ohne die Schulter zu heben. Im Wechsel rechts und links. Keine Kreise.'],
    'Körper strecken': ['Arme nach oben, den ganzen Körper lang machen, dann lösen.'],
    'Langsam drehen': ['Oberkörper langsam nach rechts und links drehen, Blick folgt. In der Mitte einatmen, beim Drehen ausatmen.'],
    'Langsame Hüftbeugen': ['In 4 Sekunden nach vorn beugen, in 4 Sekunden aufrichten. Knie weich, Rücken lang.', 'Hände auf die Oberschenkel legen.'],
    'Langsame Kniebeugen': ['In 4 Sekunden beugen, in 4 Sekunden aufrichten.', 'Flacher beugen.'],
    'Langsames Armheben': ['Arme in 4 Sekunden nach oben, in 4 Sekunden zurück.'],
    'Langsames Fersenheben': ['In 4 Sekunden hoch, kurz oben, in 4 Sekunden runter.', 'Fersen nur halb heben.'],
    'Langsames Knieheben': ['Knie in 4 Sekunden heben, in 4 Sekunden absetzen. Im Wechsel rechts und links.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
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
    'Rückwärtstippen mit Kniebeuge': ['Fuß tippt nach hinten, das Standbein beugt leicht. Aufrichten, im Wechsel rechts und links.', 'Standbein nur wenig beugen.'],
    'Sanft drehen': ['Oberkörper sanft nach rechts und links drehen, Arme hängen.'],
    'Sanftes Ganzkörperdrehen': ['Becken und Füße drehen mit, der ganze Körper dreht sanft nach rechts und links.'],
    'Schläge nach oben': ['Abwechselnd schräg nach oben boxen, Knie weich, Faust locker.'],
    'Schulterkreisen': ['Beide Schultern kreisen: 30 Sekunden rückwärts, 30 Sekunden vorwärts.'],
    'Schultern': ['Schultern locker ausschütteln, die Arme hängen dabei.'],
    'Schultern heben': ['Schultern zu den Ohren ziehen, kurz halten, fallen lassen.'],
    'Schultern lockern': ['Schultern heben, fallen lassen, locker schütteln.'],
    'Schulterrotation': ['Rechte und linke Schulter im Wechsel nach vorn und hinten drehen, Arme hängen locker.'],
    'Seitlich schieben': ['Beide Hände seitlich wegschieben, dann zur anderen Seite. Füße bleiben stehen.'],
    'Seitlich strecken': ['Ein Arm über den Kopf, Oberkörper neigt sich zur Gegenseite. Im Wechsel rechts und links.'],
    'Seitliche Schläge': ['Seitlich boxen, abwechselnd, der Oberkörper dreht leicht mit.'],
    'Seitliches Beintippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Fußtippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Greifen': ['Mit einer Hand seitlich nach oben greifen, Seitenwechsel nach jeder Wiederholung.'],
    'Seitliches Knieheben': ['Knie seitlich nach außen heben, Fuß wieder absetzen. Im Wechsel rechts und links.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
    'Seitliches Schieben': ['Beim Seitschritt beide Hände seitlich wegschieben.'],
    'Seitliches Tippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Seitliches Verlagern': ['Im breiten Stand das Gewicht nach rechts, dann nach links verlagern. Knie weich.'],
    'Seitneigen': ['Einen Arm über den Kopf, Oberkörper neigt sich zur Seite. Im Wechsel rechts und links. Nicht nach vorn kippen.'],
    'Seitneigen mit Armheben': ['Beim Neigen den äußeren Arm nach oben führen, aufrichten, Arme senken. Im Wechsel rechts und links.'],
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
    [1, 'Guten Morgen', 'Arme heben · Seitneigen · Schulterkreisen · Kniebeugen · Fersenheben', 'Noch vor dem Kaffee.', 'Küche', 'Morgen wieder.', 'Aufstehen, hinstellen, loslegen. Pyjama ist okay, die Küche reicht als Studio.', ''],
    [2, 'Schultern locker', 'Schultern heben · Schulterkreisen · Arme pendeln · Arme öffnen · Arme ausschütteln', 'Schultern am Hals festgewachsen?', 'Büro oder Flur', 'Für den Nachmittag speichern.', 'Wer viel am Schreibtisch sitzt, trägt die Schultern irgendwann wie Ohrenschützer. Hier lässt du sie wieder runter.', ''],
    [3, 'Rücken bewegen', 'Rücken runden · Brust öffnen · Oberkörper drehen · Seitneigen · Vorbeugen', 'Rücken zickt? Fünf Bewegungen.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Langsam anfangen, nur so weit, wie es sich gut anfühlt. Beim Vorbeugen die Knie weich lassen.', 'Beim Vorbeugen Knie weich und langsam aufrollen.'],
    [4, 'Hüfte locker', 'Beckenkippen · Hüftkreisen · Seitliches Verlagern · Knieheben · Beckenschwingen', 'Hüfte eingerostet?', 'Wohnzimmer', 'Morgen nochmal.', 'Ohne Matte, ohne Umziehen, mitten im Wohnzimmer. Deine Hüfte macht sonst ja nur sitzen und gehen.', ''],
    [5, 'Arme in Bewegung', 'Armkreisen · Armschwingen · Arme kreuzen · Nach oben greifen · Ausschütteln', 'Arme können mehr als Maus und Tastatur.', 'Büro', 'Speichern für die Pause.', 'Maus, Tastatur, Handy: Deine Arme machen den ganzen Tag dasselbe. Heute mal etwas anderes. Geht überall, wo du stehen kannst.', ''],
    [6, 'Füße wach machen', 'Fersenheben · Zehenheben · Fußwippen · Fersen antippen · Auf der Stelle gehen', 'Wann hast du deine Füße zuletzt bewegt?', 'Flur, in Socken oder barfuß', 'Barfuß morgen nochmal.', 'In Socken oder barfuß, aber auf rutschfestem Boden. Deine Füße tragen dich den ganzen Tag. Heute dürfen sie mal was zeigen.', 'Rutschfester Boden. Bei Socken auf glattem Boden besser barfuß oder mit Schuhen.'],
    [7, 'Brustkorb öffnen', 'Arme öffnen · Ellenbogen zurückziehen · Arme heben · Brustkorb drehen · Seitlich strecken', 'Zu lange gesessen? Brust auf.', 'Büro oder Flur', 'Speichern für den Nachmittag.', 'Wer lange sitzt, macht die Brust zu. Hier machst du sie wieder auf. Gut für die Pause.', ''],
    [8, 'Einmal durchbewegen', 'Schulterkreisen · Hüftkreisen · Kniebeugen · Oberkörperdrehen · Fersenheben', 'Keine Zeit? Einmal durch den ganzen Körper.', 'Wohnzimmer', 'Morgen wieder.', 'Keine Zeit für ein Programm? Dann einmal alles kurz anstupsen: Schultern, Hüfte, Knie, Rumpf, Waden.', ''],
    [9, 'Alles ausschütteln', 'Hände · Arme · Schultern · Beine abwechselnd · Ganzer Körper locker wippen', 'Zu viel im Kopf? Erst mal ausschütteln.', 'Park oder Hof', 'Draußen auch.', 'Hände, Arme, Schultern, Beine: Schüttel alles aus. Sieht albern aus, fühlt sich gut an. Draußen geht es auch.', 'Beim Beineschütteln Fußspitze am Boden lassen, wenn es wackelt.'],
    [10, 'Schluss mit Sitzen', 'Aufrichten · Arme strecken · Hüfte strecken · Kniebeugen · Rückwärtiges Fußtippen', 'Seit einer Stunde gesessen? Aufstehen.', 'Büro', 'Zwischendurch wieder.', 'Du sitzt gerade? Dann steh auf, das ist die ganze Anleitung. Den Schreibtisch kannst du stehen lassen.', ''],
    [11, 'Einfach losgehen', 'Gehen am Platz · Knieheben · Fersen zum Po · Seitliches Tippen · Armschwingen', 'Keine Lust? Dann einfach auf der Stelle gehen.', 'Küche oder Flur', 'Speichern. Nachmachen.', 'Du brauchst keinen Weg und kein Wetter. Nur etwas Platz in der Küche oder im Flur.', 'Bei Fersen zum Po und Knieheben bei Wackeln Fußspitze unten lassen.'],
    [12, 'Rechts und links', 'Seitwärtsschritte · Seitliches Greifen · Seitliches Schieben · Seitliches Tippen · Seitneigen', 'Rechts kann jeder. Und links?', 'Wohnzimmer', 'Morgen wieder.', 'Zur Seite bewegen wir uns im Alltag fast nie. Hier geht alles seitlich, rechts und links gleich oft.', ''],
    [13, 'Über Kreuz', 'Hand zum Gegenknie · Diagonal greifen · Gegengleich marschieren · Diagonal schieben · Über Kreuz tippen', 'Linker Arm, rechtes Knie. Schaffst du das?', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Und dann bloß nicht durcheinanderkommen. Wenn doch: lachen und weitermachen.', 'Knie nur so hoch heben, wie es sicher ist.'],
    [14, 'Hoch und runter', 'Kniebeugen · Arme heben · Fersenheben · Kniebeuge mit Armheben · Aufrichten und strecken', 'Stuhl, Treppe, Auto: ständig hoch und runter. Üb es.', 'Wohnzimmer', 'Morgen wieder.', 'Aufstehen, hinsetzen, bücken, Treppe steigen. Hier übst du das Hoch und Runter fünfmal anders. Nur so tief, wie es angenehm ist.', ''],
    [15, 'Box dich locker', 'Gerade Schläge · Diagonale Schläge · Seitliche Schläge · Schläge nach oben · Lockeres Marschieren', 'Boxen. Ohne Boxsack.', 'Wohnzimmer', 'Wieder mal Luft boxen.', 'Kein Boxsack, kein Gegner, nur Luft. Fäuste locker, Knie weich, Ellbogen nicht durchstrecken.', 'Ellbogen nicht durchstrecken, Schläge kontrolliert abbremsen.'],
    [16, 'Kleine Schritte', 'Vorwärtstippen · Rückwärtstippen · Seitwärtstippen · Diagonaltippen · Gehen am Platz', 'Kleine Schritte, wenig Platz.', 'Flur oder Küche', 'Speichern. Nachmachen.', 'Ein Quadratmeter reicht. Passt in die Küche, in den Flur und ins Hotelzimmer.', 'Bei Unsicherheit Fußspitze nur leicht aufsetzen.'],
    [17, 'Ziehen und schieben', 'Nach vorne schieben · Zurückziehen · Nach oben schieben · Nach unten ziehen · Seitlich schieben', 'Kein Gerät? Schieb und zieh die Luft.', 'Büro oder Wohnzimmer', 'Speichern für die Pause.', 'Kein Gerät, kein Gewicht. Du schiebst und ziehst gegen die Luft, und Arme und Rücken arbeiten trotzdem mit.', ''],
    [18, 'Bewegung mit Rhythmus', 'Marschieren · Seitwärtsschritte · Klatschen · Knieheben · Armschwingen', 'Mit Takt geht es leichter.', 'Wohnzimmer', 'Morgen im Takt.', 'Mach Musik an oder klatsch den Takt selbst. Mit Rhythmus vergeht die Zeit schneller.', 'Gleichmäßiger Takt. Für YouTube nur lizenzfreie Musik.'],
    [19, 'Hampelmann ohne Hüpfen', 'Seitliches Tippen · Arme heben · Beides kombinieren · Rückwärtstippen mit Armheben · Gehen am Platz', 'Hampelmann ohne Hüpfen.', 'Flur oder Wohnzimmer', 'Leise und trotzdem warm.', 'Hampelmann, aber ohne Springen. Deine Nachbarn unter dir sagen danke.', 'Kein Springen: Der Fuß tippt, er hüpft nicht.'],
    [20, 'Fünf Minuten Energie', 'Marschieren · Boxen · Kniebeugen · Seitwärtsschritte · Diagonal greifen', 'Fünf Minuten Energie.', 'Wohnzimmer', 'Morgen wieder.', 'Der Nachmittag zieht sich? Dann steh auf und boxe, marschiere und beug die Knie. Fünf Minuten, dann geht es weiter.', ''],
    [21, 'Starke Beine', 'Kleine Kniebeugen · Breite Kniebeugen · Seitliches Verlagern · Rückwärtstippen mit Kniebeuge · Fersenheben', 'Starke Beine. Ohne Geräte.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Kleine und breite Kniebeugen, ganz ohne Geräte. Geh nur so tief, wie es sich gut anfühlt.', 'Bei Rückwärtstippen mit Kniebeuge Standbein nur wenig beugen.'],
    [22, 'Stabil stehen', 'Gewichtsverlagerung · Versetzter Stand · Knieheben · Seitliches Fußtippen · Rückwärtstippen', 'Wie stabil stehst du?', 'Wohnzimmer', 'Morgen nochmal.', 'Stehen klingt einfach, bis man es auf einem Bein probiert. Hier darf die Fußspitze immer am Boden bleiben.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [23, 'Kraft ohne Gewichte', 'Kniebeugen · Hüftbeugen · Handflächen zusammendrücken · Ellenbogen zurückziehen · Fersenheben', 'Kraft ohne Hantel.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Eine Hantel brauchst du nicht. Du drückst die Hände gegeneinander und arbeitest mit deinem eigenen Gewicht.', ''],
    [24, 'Starke Körpermitte', 'Knieheben · Hand zum Gegenknie · Seitliches Knieheben · Kontrollierte Rotation · Diagonales Ziehen', 'Körpermitte. Im Stehen.', 'Wohnzimmer', 'Morgen wieder.', 'Körpermitte ohne Plank und ohne Sit-ups. Im Stehen: Knie heben, drehen, ziehen.', 'Knie nur so hoch, wie du stabil bleibst.'],
    [25, 'Waden und Füße', 'Fersenheben · Zehenheben · Fußwippen · Versetztes Fersenheben · Gehen am Platz', 'Waden brauchen auch Bewegung.', 'Flur', 'Speichern für den Abend.', 'Waden bekommen im Alltag wenig Aufmerksamkeit. Fünf Bewegungen, langsam und kontrolliert. Gut für den Abend.', 'Bei Wackeln Fersen nur halb heben.'],
    [26, 'Po in Bewegung', 'Hüftbeugen · Bein nach hinten tippen · Seitliches Beintippen · Kniebeugen · Beckenstrecken', 'Po wach machen. Im Stehen.', 'Wohnzimmer', 'Morgen wieder.', 'Wer den Po den ganzen Tag auf dem Stuhl parkt, darf ihn mal wecken. Im Stehen, ohne Matte.', ''],
    [27, 'Balance in Bewegung', 'Vorwärtstippen · Seitwärtstippen · Rückwärtstippen · Knieheben · Gewichtsverlagerung', 'Balance. Fußspitze darf unten bleiben.', 'Wohnzimmer', 'Morgen nochmal.', 'Balance trainiert man, indem man wackelt. Die Fußspitze unten zu lassen ist erlaubt, sogar erwünscht.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [28, 'Starke Schultern', 'Arme seitlich heben · Arme nach vorne heben · Kleine Armkreise · Ellenbogen öffnen · Arme nach oben drücken', 'Starke Schultern ohne Hantel.', 'Büro oder Wohnzimmer', 'Speichern für die Pause.', 'Deine Arme sind schwer genug. Du brauchst keine Hanteln, um die Schultern zu fordern.', ''],
    [29, 'Langsam macht stark', 'Langsame Kniebeugen · Langsame Hüftbeugen · Langsames Fersenheben · Langsames Knieheben · Langsames Armheben', 'Vier Sekunden hoch. Vier runter.', 'Wohnzimmer', 'Morgen wieder.', 'Vier Sekunden hoch, vier Sekunden runter. Langsam ist schwerer als schnell. Probier es bei den Kniebeugen.', 'Langsam heißt kontrolliert: nicht in die Gelenke fallen lassen. Bei Wackeln flacher.'],
    [30, 'Ganzkörperkraft', 'Kniebeugen · Diagonales Ziehen · Hüftbeugen · Knieheben · Fersenheben mit Armstreckung', 'Wenig Zeit? Ganzer Körper, fünf Bewegungen.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Fünf Bewegungen, fünf Minuten, einmal der ganze Körper. Ohne Matte, ohne Geräte, ohne Ausrede.', ''],
    [31, 'Mach dich lang', 'Arme heben · Diagonal greifen · Seitneigen · Fersenheben · Arme weit öffnen', 'Einmal richtig lang machen.', 'Küche oder Wohnzimmer', 'Morgen wieder.', 'Strecken wie eine Katze, nur im Stehen. Von den Fingerspitzen bis zu den Fersen.', ''],
    [32, 'Dreh dich', 'Schulterrotation · Brustkorbdrehung · Armschwingen · Diagonales Greifen · Sanftes Ganzkörperdrehen', 'Dreh dich. Aber sanft.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Der Körper dreht sich wie eine Tür in der Angel, nicht wie ein Türknall. Sanft und ohne Ruck.', 'Beim Drehen die Füße nicht verdrehen: Knie folgen den Zehen.'],
    [33, 'Seitlich beweglich', 'Seitneigen · Seitliches Greifen · Seitliches Verlagern · Seitliches Tippen · Seitneigen mit Armheben', 'Wann hast du dich zuletzt zur Seite gebeugt?', 'Wohnzimmer', 'Rechts und links wieder.', 'Seitlich beugen wir uns im Alltag fast nie. Hier gehst du fünfmal zur Seite, rechts und links gleich oft.', ''],
    [34, 'Rückenpause', 'Brust öffnen · Rücken runden · Hüftbeugen · Oberkörperdrehen · Aufrichten', 'Rückenpause im Stehen.', 'Büro oder Flur', 'Speichern für den Nachmittag.', 'Rückenpause im Stehen, direkt vom Schreibtisch aus. Nach langem Sitzen langsam anfangen.', 'Beim Hüftbeugen Hände auf die Oberschenkel, Aufrichten langsam.'],
    [35, 'Hüftpause', 'Hüftkreisen · Beckenkippen · Seitliches Verlagern · Rückwärtstippen · Hüfte strecken', 'Hüftpause. Ohne Matte.', 'Büro oder Flur', 'Speichern für die Pause.', 'Kurz aufstehen genügt. Eine Hüftpause dauert nicht länger als ein Kaffee im Stehen.', ''],
    [36, 'Nacken und Schultern', 'Kopf sanft drehen · Kopf seitlich neigen · Schultern heben · Schulterkreisen · Arme ausschütteln', 'Nacken zu? Sanft aufmachen.', 'Büro', 'Speichern für den Nachmittag.', 'Alles sanft, nichts erzwingen. Bei Schwindel oder Schmerz hörst du auf.', 'Den Kopf nur sanft bewegen, keine Kreise. Bei Schwindel oder Schmerz aufhören.'],
    [37, 'Die kleine Welle', 'Knie beugen · Rücken runden · Hüfte strecken · Brust öffnen · Arme heben', 'Fünf Bewegungen, ein Fluss. Sieht schwerer aus, als es ist.', 'Wohnzimmer', 'Morgen wieder.', 'Knie, Rücken, Hüfte, Brust, Arme: Eine Bewegung geht in die nächste. Knie weich, Arme locker.', 'Zwischen den Bewegungen ohne Pause gleiten. Jede Bewegung läuft trotzdem eine volle Minute.'],
    [38, 'Tief durchatmen', 'Arme heben und senken · Brust öffnen · Seitneigen · Langsam drehen · Locker pendeln', 'Einmal tief durchatmen.', 'Wohnzimmer oder Balkon', 'Abends wieder.', 'Fünf ruhige Bewegungen. Der Atem läuft einfach mit, er muss nichts leisten.', 'Atem nicht erzwingen.'],
    [39, 'Feierabend', 'Schultern lockern · Arme schwingen · Hüfte kreisen · Rücken mobilisieren · Körper strecken', 'Feierabend. Jetzt bewegen.', 'Flur', 'Morgen wieder.', 'Jacke aus, Schuhe aus, fünf Minuten für dich. Danach ist Feierabend auch im Körper angekommen.', ''],
    [40, 'Einfach wohlfühlen', 'Locker wippen · Arme schwingen · Seitlich strecken · Sanft drehen · Ruhig atmen und bewegen', 'Nichts leisten. Nur bewegen.', 'Wohnzimmer', 'Abends wieder.', 'Kein Ziel, keine Leistung. Einfach ruhig bewegen, bevor der Abend anfängt.', 'Atem nicht erzwingen.'],
  ];

  // Bodenroutinen (Nr. 41–50): eigene Bewegungen mit Anleitung. [Name, Anleitung, leichter?]. Je Bewegung 60 Sekunden, Übergänge stehen in der Anleitung.
  // Zeile: [Nr, Name, Lage, Bewegungen, Hook, Ort, Endcard, Captiontext, zusätzlicher Hinweis]
  const FLOOR_NOTE = 'Ohne Matte: Bei hartem Boden Jacke oder Handtuch unter Knie oder Becken legen. Bodenübungen nur ohne Schmerzen in Knie und Handgelenken.';
  const FLOOR = [
    [41, 'Im Liegen wach werden', 'Rückenlage', [
      ['Knie zur Brust wiegen', 'Rückenlage. Beide Knie zur Brust ziehen und sanft hin und her wiegen.', 'Nur ein Knie im Wechsel zur Brust ziehen.'],
      ['Kniekreise', 'Knie zusammen, mit den Knien kleine Kreise: 30 Sekunden rechts herum, 30 Sekunden links herum.'],
      ['Knie zur Seite sinken lassen', 'Füße aufgestellt, Knie zusammen zur Seite sinken lassen, Blick zur Gegenseite. Im Wechsel rechts und links.', 'Knie nur wenig sinken lassen.'],
      ['Becken kippen', 'Becken abwechselnd kippen: Rücken flach, dann leichtes Hohlkreuz. Kleine Bewegung.'],
      ['Arme über den Kopf strecken', 'Arme über den Kopf legen, Finger und Zehen weit weg strecken, kurz halten, lösen, wiederholen.'],
    ], 'Noch nicht aufgestanden? Dann fang hier an.', 'Schlafzimmer oder Wohnzimmer', 'Morgen wieder.', 'Du musst noch nicht aufstehen. Wiegen, kreisen, kippen, strecken: alles im Liegen.', ''],
    [42, 'Rücken auf allen Vieren', 'Auf allen Vieren', [
      ['Rücken rund und hohl', 'Auf allen Vieren, Hände unter den Schultern, Knie unter der Hüfte. Den Rücken abwechselnd rund machen und durchhängen lassen, im Atemtakt.', 'Kleine Bewegung, nur so weit, wie es angenehm ist.'],
      ['Hüfte kreisen auf allen Vieren', 'Becken langsam kreisen lassen: 30 Sekunden rechts herum, 30 Sekunden links herum.'],
      ['Faden einfädeln', 'Eine Hand gleitet unter dem Körper durch, die Schulter sinkt zum Boden, dann zurück. Im Wechsel rechts und links.', 'Hand nur wenig durchschieben.'],
      ['Arm und Bein strecken', 'Gegenarm und Gegenbein lang nach außen strecken, wieder zurück. Im Wechsel rechts und links, Becken bleibt ruhig.', 'Nur den Arm oder nur das Bein strecken.'],
      ['Zu den Fersen sinken', 'Gesäß Richtung Fersen schieben, Arme lang nach vorn, Stirn ablegen. Die ganze Minute halten und ruhig atmen.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
    ], 'Rücken steif? Auf allen Vieren geht er auf.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Auf allen Vieren kann sich der Rücken in alle Richtungen bewegen. Langsam, im Atemtakt, ohne Eile.', ''],
    [43, 'Hüfte öffnen am Boden', 'Auf allen Vieren, Sitz, Hocke', [
      ['Knie kreisen auf allen Vieren', 'Auf allen Vieren. Ein Knie seitlich anheben und kreisen lassen, das Becken bleibt ruhig. 30 Sekunden pro Seite.', 'Nur kleine Kreise.'],
      ['Schneidersitz wechseln', 'Hinsetzen, im Schneidersitz aufrichten. Nach 30 Sekunden das andere Bein vorn.'],
      ['Fußsohlen zusammen', 'Im Sitzen die Fußsohlen zusammenlegen, Knie fallen lassen, Oberkörper lang nach vorn neigen. Die ganze Minute halten und ruhig atmen.', 'Aufrecht sitzen bleiben, Knie nur wenig sinken lassen.'],
      ['Knie links und rechts sinken lassen', 'Im Sitzen die Füße aufstellen, mit den Händen hinter dem Körper abstützen. Beide Knie im Wechsel nach rechts und links sinken lassen.', 'Knie nur wenig sinken lassen.'],
      ['Tiefe Hocke', 'Aus dem Sitzen auf die Füße kommen und tief in die Hocke gehen, Fersen am Boden wenn möglich, Ellbogen drücken die Knie auseinander. Halten, zwischendurch aufrichten.', 'Fersen anheben oder mit den Händen am Boden abstützen.'],
    ], 'Hüfte steif vom Sitzen? Am Boden hat sie Platz.', 'Wohnzimmer', 'Morgen wieder.', 'Wer viel sitzt, gibt der Hüfte selten Platz. Am Boden bekommt sie ihn. Ohne Matte reicht ein Handtuch.', ''],
    [44, 'Mitte stark am Boden', 'Rückenlage und Stütz', [
      ['Gegenarm und Gegenbein', 'Rückenlage, Arme und Beine nach oben. Gegenarm und Gegenbein abwechselnd Richtung Boden senken, der Rücken bleibt flach.', 'Nur die Fersen im Wechsel antippen.'],
      ['Beckenheben', 'Rückenlage, Füße aufgestellt. Becken heben, oben 2 Sekunden halten, absenken, wiederholen.'],
      ['Beine in der Luft halten', 'Rückenlage, Knie über der Hüfte, Unterschenkel waagrecht, Rücken flach. 20 Sekunden halten, kurz ausruhen, wiederholen.', 'Nur ein Bein anheben, im Wechsel.'],
      ['Unterarmstütz auf den Knien', 'Auf den Bauch drehen, auf Unterarmen und Knien stützen, von den Knien bis zum Kopf eine lange Linie. 20 Sekunden halten, kurz ausruhen, wiederholen.', 'Nur 10 Sekunden halten.'],
      ['Seitstütz auf dem Knie', 'Seitlich auf den Unterarm stützen, das untere Knie bleibt am Boden, Hüfte heben. 15 Sekunden halten, kurz ausruhen, Seite wechseln, wiederholen.', 'Hüfte nur wenig anheben.'],
    ], 'Mitte stark? Ohne einen einzigen Sit-up.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Halten, ausruhen, wiederholen. Pausen gehören dazu, sie sind keine Schwäche.', ''],
    [45, 'Schultern und Brust am Boden', 'Bauchlage, Sitz', [
      ['Auf die Unterarme stützen', 'Bauchlage, auf die Unterarme stützen, Ellbogen unter den Schultern, Brust öffnen. Die ganze Minute halten und ruhig atmen.', 'Nur wenig hoch kommen.'],
      ['Brust anheben', 'Hände unter die Schultern, nur leicht abstützen und die Brust anheben, wieder senken. Das Becken bleibt am Boden.', 'Auf den Unterarmen bleiben.'],
      ['Arm und Bein heben', 'Bauchlage, Gegenarm und Gegenbein leicht heben, im Wechsel rechts und links.', 'Nur die Arme im Wechsel heben.'],
      ['Auf den Fersen ausruhen', 'Auf alle Viere kommen, Gesäß zu den Fersen, Arme lang nach vorn, Stirn ablegen. Die ganze Minute halten und ruhig atmen.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
      ['Brust öffnen im Sitzen', 'Aufsetzen, die Hände hinter dem Rücken verschränken, Brust heben, Schultern bleiben unten. Halten, lösen, wiederholen.', 'Hände nur hinter dem Gesäß abstützen.'],
    ], 'Schultern nach vorn gezogen? Dreh es auf dem Bauch zurück.', 'Wohnzimmer', 'Morgen wieder.', 'Auf dem Bauch öffnest du die Brust, ohne dich zu verbiegen. Immer nur so weit, wie es sich gut anfühlt.', ''],
    [46, 'Sitzen entlasten', 'Sitz', [
      ['Seitneigung im Schneidersitz', 'Im Schneidersitz aufrichten, Arm über den Kopf, seitlich neigen. 30 Sekunden pro Seite.'],
      ['Drehung im Sitzen', 'Eine Hand ans hintere Knie, den Oberkörper aufrecht drehen. 30 Sekunden pro Seite.'],
      ['Nackendehnung', 'Ohr langsam zur Schulter, ohne die Schulter zu heben. 30 Sekunden pro Seite. Keine Kreise.'],
      ['Vorbeuge im Sitzen', 'Im Sitzen mit langem Rücken nach vorn neigen, Hände vor dem Körper ablegen. Halten, ruhig atmen.', 'Aufrechter sitzen, weniger weit vorbeugen.'],
      ['Arme über den Kopf strecken', 'Arme lang nach oben strecken, Finger spreizen, lösen, wiederholen.'],
    ], 'Stuhl satt? Dann setz dich auf den Boden.', 'Wohnzimmer', 'Speichern. Nachmachen.', 'Der Stuhl hat Pause. Du sitzt auf dem Boden, aufrecht, und bewegst dich: neigen, drehen, Nacken, vorbeugen, strecken.', 'Nacken nur sanft bewegen. Bei Schwindel oder Schmerz aufhören.'],
    [47, 'Beine lang machen', 'Rückenlage', [
      ['Knie zur Brust', 'Rückenlage. Beide Knie zur Brust ziehen, halten, ruhig atmen, zwischendurch lösen.'],
      ['Beine greifen und wiegen', 'Knie Richtung Achseln ziehen, Füße oder Unterschenkel greifen, sanft hin und her wiegen.', 'Statt der Füße die Oberschenkel greifen.'],
      ['Bein hoch', 'Ein Bein anheben, die Hände fassen den Oberschenkel hinten. 30 Sekunden pro Seite.', 'Das Knie bleibt gebeugt.'],
      ['Fußkreise', 'Ein Bein in die Luft, den Fuß kreisen lassen: 30 Sekunden pro Bein, davon 15 Sekunden je Richtung.'],
      ['Beine ausschütteln', 'Beine lang auf den Boden legen, dann abwechselnd locker ausschütteln.'],
    ], 'Schwere Beine am Abend? Beine hoch.', 'Wohnzimmer', 'Abends wieder.', 'Beine hoch, kurz ausschütteln, fertig. Geht auf dem Teppich genauso wie im Bett.', ''],
    [48, 'Aufstehen vom Boden', 'Boden bis Stand', [
      ['Auf die Seite rollen', 'Aus der Rückenlage auf die Seite rollen und zurück, im Wechsel rechts und links. Knie dürfen angewinkelt sein.'],
      ['Aufstützen', 'Von der Seite auf Unterarm und Hand aufstützen, der Oberkörper kommt hoch, langsam wieder ablegen. 30 Sekunden pro Seite.', 'Nur bis auf den Unterarm aufstützen.'],
      ['Halbkniestand', 'Auf alle Viere kommen, einen Fuß nach vorn stellen, das andere Knie bleibt am Boden, Gewicht auf den vorderen Fuß, zurück. 30 Sekunden pro Seite.', 'Beide Hände auf dem vorderen Oberschenkel.'],
      ['Aufstehen und ins Knie zurück', 'Aus dem Halbkniestand aufstehen und wieder ins Knie zurück. Hände dürfen helfen. 30 Sekunden pro Seite.', 'Hände nutzen und Schwung vermeiden.'],
      ['Ganzer Ablauf', 'Vom Boden aufstehen und wieder hinsetzen, langsam und ohne Eile, Hände dürfen helfen. Pausen sind erlaubt. Wiederholen.', 'Ein Sofa oder einen stabilen Stuhl zum Abstützen nutzen.'],
    ], 'Kommst du noch vom Boden hoch?', 'Wohnzimmer', 'Morgen nochmal.', 'Vom Boden hoch, ohne Schwung und ohne Eile. Hände dürfen helfen, ein Sofa in Reichweite auch.', 'Sofa oder stabilen Stuhl in Reichweite stellen. Nur üben, wenn du dich sicher fühlst.'],
    [49, 'Boden-Flow', 'Auf allen Vieren, Hocke', [
      ['Rücken wellen', 'Auf allen Vieren eine Welle durch den Rücken schicken, das Becken kreist leicht mit.'],
      ['Zu den Fersen sinken und zurück', 'Gesäß zu den Fersen sinken lassen, Arme nach vorn, dann zurück auf alle Viere. Im Atemtakt.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
      ['Nach vorn gleiten', 'Aus dem Vierfüßler nach vorn auf die Unterarme gleiten, Brust öffnen, zurück. Wiederholen.', 'Weniger weit gleiten.'],
      ['In die Hocke kommen', 'Aus dem Vierfüßler die Füße zu den Händen setzen, in die Hocke gehen, wieder zurück auf alle Viere. Wiederholen.', 'Hände am Boden lassen.'],
      ['Auf den Fersen ausruhen', 'Gesäß zu den Fersen, Stirn ablegen, Arme lang nach vorn. Die ganze Minute halten und ruhig atmen.'],
    ], 'Eine Bewegung geht in die nächste. Am Boden.', 'Wohnzimmer', 'Morgen wieder.', 'Fünf Bewegungen, die ineinander übergehen: wellen, sinken, gleiten, Hocke, ausruhen.', ''],
    [50, 'Runterkommen am Boden', 'Rückenlage', [
      ['Ausschütteln im Liegen', 'In Rückenlage Arme und Beine locker ausschütteln.'],
      ['Arme und Beine weit auslegen', 'Arme und Beine weit auslegen und lang werden lassen, dann wieder lösen. Wiederholen.'],
      ['Hände auf Bauch und Brust', 'Eine Hand auf den Bauch, eine auf die Brust. Spüren, wie sie sich heben.'],
      ['Ruhig atmen', '4 Sekunden einatmen, 6 Sekunden ausatmen. Nichts erzwingen.'],
      ['Ruhig liegen', 'Einfach liegen bleiben und nichts tun.'],
    ], 'Der Tag war lang. Runterkommen. Liegend.', 'Schlafzimmer oder Wohnzimmer', 'Abends wieder.', 'Zum Schluss des Tages: hinlegen, schütteln, atmen, liegen bleiben. Das ist die ganze Routine.', 'Atem nicht erzwingen.'],
  ];

  const pad = (n) => String(n).padStart(3, '0');
  const groupOf = (nr) => { const g = GROUPS.find(([a, b]) => nr >= a && nr <= b); return g ? g[2] : 'Weitere'; };
  const capFull = (nr, text) => text + '\n\n' + SERIES + ' Nr. ' + nr + ' · ' + SUB + '\n5 Bewegungen, je 60 Sekunden. Zweimal durch sind 10 Minuten.\n' + TAGS + '\nFolg mir für mehr JOGA.';
  const setupOf = (floor, ort) => floor
    ? 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Bodenhöhe oder leicht erhöht. Ort: ' + ort + '. Platz ca. 2 × 1 Meter.'
    : 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Brusthöhe. Ort: ' + ort + '. Platz 1 bis 2 Quadratmeter.';
  const mv = (title, how, easier, sec) => ({ title, how, easier: easier || '', sec });
  const standRoutine = (r) => {
    const sec = FULL_SEC;
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Stehend', name: r[1], hook: r[3], setup: setupOf(false, r[4]), end: r[5],
      caption: capFull(r[0], r[6]), note: r[7] || '', sec,
      moves: r[2].split(' · ').map((t) => { const h = HOW[t]; return { n: 0, ...mv(t, h ? h[0] : '', h ? h[1] : '', sec) }; }).map((m, i) => ({ ...m, n: i + 1 })),
    };
  };
  const floorRoutine = (r) => {
    const sec = FULL_SEC;
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Boden', name: r[1], hook: r[4], setup: setupOf(true, r[5]), end: r[6],
      caption: capFull(r[0], r[7]), note: r[8] ? FLOOR_NOTE + ' ' + r[8] : FLOOR_NOTE, sec,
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
    t.push('Ablauf Full Follow Along (' + mmss(fullSec(r)) + ' Min., je Bewegung ' + FULL_SEC + ' s; optional zweiter Durchgang: ' + mmss(fullSec(r) * 2) + ' Min.):');
    r.moves.forEach((m) => t.push(m.n + '. ' + m.title + ' (' + m.sec + ' s): ' + m.how + (m.easier ? ' Leichter: ' + m.easier : '')));
    t.push('Jede Bewegung läuft 60 Sekunden und wird in dieser Zeit wiederholt. Zeitangaben in der Anleitung sind Teile dieser 60 Sekunden. „Im Wechsel“ heißt: nach jeder Wiederholung die Seite wechseln. „Pro Seite“ heißt: erst die eine Seite, dann die andere.');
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
    const rt = { id: 'dm' + pad(nr), nr, group: r.group || 'Weitere', pos: r.pos || 'Stehend', name: r.name, hook: r.hook || '', setup: r.setup || '', end: r.end || '', caption: capFull(nr, r.captionText || ''), note: r.note || '', sec: FULL_SEC, moves: (r.moves || []).map((m, i) => ({ n: i + 1, title: m.title, how: m.how || '', easier: m.easier || '', sec: FULL_SEC })) };
    if (!validRoutine(rt)) throw new Error('Routine unvollständig');
    return { ...n, extra: [...n.extra, rt] };
  }
  const groupsOf = (dm) => { const seen = [], g = (x) => { if (!seen.includes(x)) seen.push(x); }; GROUPS.forEach((x) => g(x[2])); all(dm).forEach((r) => g(r.group)); return seen; };
  return { SERIES, SUB, SENDER, WORLD, STATUS, SAFETY, FORMAT, FULL_SEC, HOOK_SEC, END_SEC, REEL_MOVE_SEC, GROUPS, HOW, BASE, emptyState, normalizeState, all, statusOf, setStatus, counts, nextNr, addRoutine, groupsOf, scriptText, fullSec, reelSec, mmss };
})();
