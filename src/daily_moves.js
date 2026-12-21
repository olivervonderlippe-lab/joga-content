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
    'Arme heben': ['Arme über die Seiten nach oben führen, wieder senken. Schultern und Schulterblätter bewegen sich natürlich mit.'],
    'Arme heben und senken': ['Beim Heben einatmen, beim Senken ausatmen. Langsam, Schultern und Schulterblätter dürfen natürlich mitgehen.'],
    'Arme kreuzen': ['Arme vor dem Körper weit öffnen und überkreuzen. Der obere Arm wechselt jedes Mal.'],
    'Arme nach oben drücken': ['Handflächen auf Schulterhöhe nach oben drücken, wieder senken. Schultern und Schulterblätter bewegen sich natürlich mit.'],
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
    'Diagonaltippen': ['Ein Fuß tippt schräg nach vorn und kommt zurück. Abwechselnd rechts und links.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Ellenbogen zurückziehen': ['Hände vor der Brust, Ellenbogen nach hinten ziehen, Schulterblätter zusammen. Schultern bleiben unten.'],
    'Ellenbogen öffnen': ['Fingerspitzen an die Schultern, Ellenbogen nach außen öffnen und wieder zusammenführen.'],
    'Fersen antippen': ['Abwechselnd einen Fuß nach vorn stellen und den Vorderfuß anheben, die Ferse bleibt am Boden. Gewicht bleibt im Standbein.'],
    'Fersen zum Po': ['Abwechselnd eine Ferse Richtung Po heben, Knie zeigen nach unten. Oberkörper bleibt aufrecht.', 'Ferse nur halb heben, Fußspitze bleibt am Boden.'],
    'Fersenheben': ['Beide Fersen langsam heben, kurz oben bleiben, langsam senken.', 'Fersen nur halb heben.'],
    'Fersenheben mit Armstreckung': ['Fersen heben und gleichzeitig beide Arme nach oben strecken, dann zusammen senken.', 'Arme seitlich lassen, Fersen nur halb heben.'],
    'Fußwippen': ['Zehen heben, Ferse bleibt am Boden. Dann Fersen heben, Zehen bleiben am Boden. Im Wechsel wippen.'],
    'Ganzer Körper locker wippen': ['In den Knien locker federn, der ganze Körper wippt mit. Keine Sprünge.'],
    'Gegengleich marschieren': ['Natürlich gegengleich marschieren: linker Arm mit rechtem Bein, dann umgekehrt, ohne das gegenüberliegende Knie zu berühren. Aufrecht bleiben.', 'Knie nur knöchelhoch heben.'],
    'Gehen am Platz': ['Im Takt auf der Stelle gehen, Arme schwingen gegengleich mit.'],
    'Gerade Schläge': ['Abwechselnd rechts und links geradeaus boxen, Knie weich, Faust locker. Ellbogen nicht durchstrecken.'],
    'Gewichtsverlagerung': ['Langsam das Gewicht von einem Fuß auf den anderen verlagern. Der andere Fuß bleibt am Boden.'],
    'Hand zum Gegenknie': ['Knie heben, die Gegenhand berührt es. Seitenwechsel nach jeder Wiederholung.', 'Knie nur wenige Zentimeter heben.'],
    'Handflächen zusammendrücken': ['Handflächen vor der Brust gegeneinander drücken, 3 Sekunden halten, lösen. Atem fließt weiter.'],
    'Hände': ['Hände aus den Handgelenken locker ausschütteln.'],
    'Hüftbeugen': ['Hüfte nach hinten schieben, Oberkörper kippt mit langem Rücken nach vorn, dann aufrichten. Knie bleiben weich.', 'Hände auf die Oberschenkel legen, weniger tief beugen.'],
    'Hüfte kreisen': ['Becken langsam kreisen lassen, 30 Sekunden je Richtung. Knie weich.'],
    'Hüfte strecken': ['Aus leicht gebeugter Haltung die Hüfte nach vorn schieben und bis zum aufrechten Stand strecken.'],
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
    'Langsame Hüftbeugen': ['In 3 Sekunden nach vorn beugen, in 3 Sekunden aufrichten. Etwa 10 Wiederholungen. Knie weich, Rücken lang.', 'Hände auf die Oberschenkel legen.'],
    'Langsame Kniebeugen': ['In 3 Sekunden beugen, in 3 Sekunden aufrichten. Etwa 10 Wiederholungen.', 'Flacher beugen.'],
    'Langsames Armheben': ['Arme in 3 Sekunden nach oben, in 3 Sekunden zurück. Etwa 10 Wiederholungen.'],
    'Langsames Fersenheben': ['In 3 Sekunden hoch, in 3 Sekunden runter, ohne Pause oben. Etwa 10 Wiederholungen.', 'Fersen nur halb heben.'],
    'Langsames Knieheben': ['Knie in 3 Sekunden heben, in 3 Sekunden absetzen. Im Wechsel rechts und links, insgesamt etwa 10 Wiederholungen.', 'Knie nur knöchelhoch heben, Fußspitze darf unten bleiben.'],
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
    'Seitneigen mit Armheben': ['Beide Arme über den Kopf heben, zur Seite neigen, aufrichten, Arme senken. Im Wechsel rechts und links.'],
    'Seitwärtsschritte': ['Schritt nach rechts, Fuß heranziehen, dann nach links. Kleine Schritte, 1 bis 2 Quadratmeter reichen.'],
    'Seitwärtstippen': ['Ein Fuß tippt seitlich den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Versetzter Stand': ['Einen Fuß ein Stück vor den anderen stellen, Gewicht vor und zurück verlagern. Nach 30 Sekunden den Fuß wechseln.', 'Beide Füße bleiben am Boden, Gewicht nur wenig verlagern.'],
    'Versetztes Fersenheben': ['Im versetzten Stand beide Fersen heben und senken. Nach 30 Sekunden den Fuß wechseln.', 'Fersen nur halb heben.'],
    'Vorbeugen': ['Knie weich, Oberkörper locker nach vorn hängen lassen. Langsam wieder aufrollen.', 'Hände auf die Oberschenkel legen.'],
    'Vorwärtstippen': ['Ein Fuß tippt vor dem Körper den Boden und kommt zurück. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
    'Zehenheben': ['Vorderfüße anheben, Fersen bleiben am Boden, wieder senken.'],
    'Zurückziehen': ['Hände zu den Rippen zurückziehen, Ellenbogen nach hinten.'],
    'Über Kreuz tippen': ['Ein Fuß tippt schräg über den Körper zur Gegenseite. Abwechselnd.', 'Fußspitze nur leicht aufsetzen, Gewicht bleibt auf beiden Füßen.'],
  };

  // Routinenspezifische Anleitungen (überschreiben HOW nur in dieser Routine): Nr. 37 mit eindeutiger Dosierung.
  const OVR = {
    37: {
      'Knie beugen': ['Knie locker beugen, Gesäß leicht nach hinten, wieder aufrichten. Langsam, etwa 8 Sekunden pro Wiederholung, 7 Wiederholungen. Die Arme dürfen mitschwingen.', 'Nur wenig beugen.'],
      'Rücken runden': ['Kinn zur Brust, den Oberkörper locker nach vorn hängen und runden, Arme hängen. Langsam aufrichten. Etwa 8 Sekunden pro Wiederholung, 7 Wiederholungen.', 'Hände auf die Oberschenkel legen.'],
      'Hüfte strecken': ['Aus leicht gebeugter Haltung die Hüfte nach vorn schieben und bis zum aufrechten Stand strecken. Etwa 8 Sekunden pro Wiederholung, 7 Wiederholungen.', 'Nur wenig nach vorn schieben.'],
      'Brust öffnen': ['Schultern nach hinten und unten, Brustbein anheben, Arme leicht nach außen öffnen, wieder lösen. Etwa 8 Sekunden pro Wiederholung, 7 Wiederholungen.'],
      'Arme heben': ['Arme über die Seiten nach oben führen und wieder senken. Etwa 8 Sekunden pro Wiederholung, 7 Wiederholungen. Schultern und Schulterblätter bewegen sich natürlich mit.'],
    },
  };

  // Stehende Routinen: [Nr, Name, Bewegungen (wie vorgegeben), Hook (On-Screen), Drehort (unverbindlicher Vorschlag), Caption, Hinweis]
  const GROUPS = [[1, 10, 'Locker werden'], [11, 20, 'In Schwung kommen'], [21, 30, 'Kraft und Gleichgewicht'], [31, 40, 'Strecken und entspannen'], [41, 50, 'Am Boden']];
  const STAND = [
    [1, 'Guten Morgen', 'Arme heben · Seitneigen · Schulterkreisen · Kniebeugen · Fersenheben', 'Noch vor dem Kaffee.', 'Küche', 'Aufstehen, hinstellen, loslegen. Pyjama ist okay, die Küche reicht als Studio.', ''],
    [2, 'Schultern locker', 'Schultern heben · Schulterkreisen · Arme pendeln · Arme öffnen · Arme ausschütteln', 'Schultern am Hals festgewachsen?', 'Büro oder Flur', 'Wer viel am Schreibtisch sitzt, trägt die Schultern irgendwann wie Ohrenschützer. Hier lässt du sie wieder runter.', ''],
    [3, 'Rücken bewegen', 'Rücken runden · Brust öffnen · Oberkörper drehen · Seitneigen · Vorbeugen', 'Rücken zickt? Fünf Bewegungen.', 'Wohnzimmer', 'Langsam anfangen, nur so weit, wie es sich gut anfühlt. Beim Vorbeugen die Knie weich lassen.', 'Beim Vorbeugen Knie weich und langsam aufrollen.'],
    [4, 'Hüfte locker', 'Beckenkippen · Hüftkreisen · Seitliches Verlagern · Knieheben · Beckenschwingen', 'Hüfte eingerostet?', 'Wohnzimmer', 'Ohne Matte, ohne Umziehen, mitten im Wohnzimmer. Deine Hüfte macht sonst ja nur sitzen und gehen.', ''],
    [5, 'Arme in Bewegung', 'Armkreisen · Armschwingen · Arme kreuzen · Nach oben greifen · Ausschütteln', 'Arme können mehr als Maus und Tastatur.', 'Büro', 'Maus, Tastatur, Handy: Deine Arme machen den ganzen Tag dasselbe. Heute mal etwas anderes. Geht überall, wo du stehen kannst.', ''],
    [6, 'Füße wach machen', 'Fersenheben · Zehenheben · Fußwippen · Fersen antippen · Auf der Stelle gehen', 'Wann hast du deine Füße zuletzt bewegt?', 'Flur, in Socken oder barfuß', 'In Socken oder barfuß, aber auf rutschfestem Boden. Deine Füße tragen dich den ganzen Tag. Heute dürfen sie mal was zeigen.', 'Rutschfester Boden. Bei Socken auf glattem Boden besser barfuß oder mit Schuhen.'],
    [7, 'Brustkorb öffnen', 'Arme öffnen · Ellenbogen zurückziehen · Arme heben · Brustkorb drehen · Seitlich strecken', 'Zu lange gesessen? Brust auf.', 'Büro oder Flur', 'Wer lange sitzt, macht die Brust zu. Hier machst du sie wieder auf. Gut für die Pause.', ''],
    [8, 'Einmal durchbewegen', 'Schulterkreisen · Hüftkreisen · Kniebeugen · Oberkörperdrehen · Fersenheben', 'Keine Zeit? Einmal durch den ganzen Körper.', 'Wohnzimmer', 'Keine Zeit für ein Programm? Dann einmal alles kurz anstupsen: Schultern, Hüfte, Knie, Rumpf, Waden.', ''],
    [9, 'Alles ausschütteln', 'Hände · Arme · Schultern · Beine abwechselnd · Ganzer Körper locker wippen', 'Zu viel im Kopf? Erst mal ausschütteln.', 'Park oder Hof', 'Hände, Arme, Schultern, Beine: Schüttel alles aus. Sieht albern aus, fühlt sich gut an. Draußen geht es auch.', 'Beim Beineschütteln Fußspitze am Boden lassen, wenn es wackelt.'],
    [10, 'Schluss mit Sitzen', 'Aufrichten · Arme strecken · Hüfte strecken · Kniebeugen · Rückwärtiges Fußtippen', 'Genug gesessen. Jetzt bist du dran.', 'Büro', 'Du sitzt gerade? Dann steh auf, das ist die ganze Anleitung. Den Schreibtisch kannst du stehen lassen.', ''],
    [11, 'Einfach losgehen', 'Gehen am Platz · Knieheben · Fersen zum Po · Seitliches Tippen · Armschwingen', 'Keine Lust? Dann einfach auf der Stelle gehen.', 'Küche oder Flur', 'Du brauchst keinen Weg und kein Wetter. Nur etwas Platz in der Küche oder im Flur.', 'Bei Fersen zum Po und Knieheben bei Wackeln Fußspitze unten lassen.'],
    [12, 'Rechts und links', 'Seitwärtsschritte · Seitliches Greifen · Seitliches Schieben · Seitliches Tippen · Seitneigen', 'Immer nur geradeaus?', 'Wohnzimmer', 'Zur Seite bewegen wir uns im Alltag fast nie. Hier geht alles seitlich, rechts und links gleich oft.', ''],
    [13, 'Über Kreuz', 'Hand zum Gegenknie · Diagonal greifen · Gegengleich marschieren · Diagonal schieben · Über Kreuz tippen', 'Rechts. Links. Nicht durcheinanderkommen.', 'Wohnzimmer', 'Arm und Bein über Kreuz. Wenn du durcheinanderkommst: lachen und weitermachen.', 'Knie nur so hoch heben, wie es sicher ist.'],
    [14, 'Hoch und runter', 'Kniebeugen · Arme heben · Fersenheben · Kniebeuge mit Armheben · Aufrichten und strecken', 'Stuhl, Treppe, Auto: ständig hoch und runter.', 'Wohnzimmer', 'Aufstehen, hinsetzen, bücken, Treppe steigen. Hier übst du das Hoch und Runter fünfmal anders. Nur so tief, wie es angenehm ist.', ''],
    [15, 'Box dich locker', 'Gerade Schläge · Diagonale Schläge · Seitliche Schläge · Schläge nach oben · Lockeres Marschieren', 'Heute gibt\'s was auf die Luft.', 'Wohnzimmer', 'Kein Boxsack, kein Gegner, nur Luft. Fäuste locker, Knie weich, Ellbogen nicht durchstrecken.', 'Ellbogen nicht durchstrecken, Schläge kontrolliert abbremsen.'],
    [16, 'Kleine Schritte', 'Vorwärtstippen · Rückwärtstippen · Seitwärtstippen · Diagonaltippen · Gehen am Platz', 'Kleine Schritte, wenig Platz.', 'Flur oder Küche', 'Ein Quadratmeter reicht. Passt in die Küche, in den Flur und ins Hotelzimmer.', 'Bei Unsicherheit Fußspitze nur leicht aufsetzen.'],
    [17, 'Ziehen und schieben', 'Nach vorne schieben · Zurückziehen · Nach oben schieben · Nach unten ziehen · Seitlich schieben', 'Kein Gerät? Schieb und zieh die Luft.', 'Büro oder Wohnzimmer', 'Kein Gerät, kein Gewicht. Du schiebst und ziehst gegen die Luft, und Arme und Rücken arbeiten trotzdem mit.', ''],
    [18, 'Bewegung mit Rhythmus', 'Marschieren · Seitwärtsschritte · Klatschen · Knieheben · Armschwingen', 'Mit Takt geht es leichter.', 'Wohnzimmer', 'Mach Musik an oder klatsch den Takt selbst. Mit Rhythmus vergeht die Zeit schneller.', 'Gleichmäßiger Takt. Für YouTube nur lizenzfreie Musik.'],
    [19, 'Hampelmann ohne Hüpfen', 'Seitliches Tippen · Arme heben · Beides kombinieren · Rückwärtstippen mit Armheben · Gehen am Platz', 'Hampelmann. Nachbarschaftstauglich.', 'Flur oder Wohnzimmer', 'Ohne Springen und ohne Lärm. Deine Nachbarn unter dir sagen danke.', 'Kein Springen: Der Fuß tippt, er hüpft nicht.'],
    [20, 'Fünf Minuten Energie', 'Marschieren · Boxen · Kniebeugen · Seitwärtsschritte · Diagonal greifen', 'Nachmittagstief? Steh mal auf.', 'Wohnzimmer', 'Boxen, marschieren, Knie beugen. Fünf Minuten, dann geht es weiter.', ''],
    [21, 'Starke Beine', 'Kleine Kniebeugen · Breite Kniebeugen · Seitliches Verlagern · Rückwärtstippen mit Kniebeuge · Fersenheben', 'Starke Beine. Ohne Geräte.', 'Wohnzimmer', 'Kleine und breite Kniebeugen, ganz ohne Geräte. Geh nur so tief, wie es sich gut anfühlt.', 'Bei Rückwärtstippen mit Kniebeuge Standbein nur wenig beugen.'],
    [22, 'Stabil stehen', 'Gewichtsverlagerung · Versetzter Stand · Knieheben · Seitliches Fußtippen · Rückwärtstippen', 'Stehen kannst du. Aber wie gut?', 'Wohnzimmer', 'Stehen klingt einfach, bis man es auf einem Bein probiert. Hier darf die Fußspitze immer am Boden bleiben.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [23, 'Kraft ohne Gewichte', 'Kniebeugen · Hüftbeugen · Handflächen zusammendrücken · Ellenbogen zurückziehen · Fersenheben', 'Kraft ohne Hantel.', 'Wohnzimmer', 'Eine Hantel brauchst du nicht. Du drückst die Hände gegeneinander und arbeitest mit deinem eigenen Gewicht.', ''],
    [24, 'Starke Körpermitte', 'Knieheben · Hand zum Gegenknie · Seitliches Knieheben · Kontrollierte Rotation · Diagonales Ziehen', 'Körpermitte. Im Stehen.', 'Wohnzimmer', 'Körpermitte ohne Plank und ohne Sit-ups. Im Stehen: Knie heben, drehen, ziehen.', 'Knie nur so hoch, wie du stabil bleibst.'],
    [25, 'Waden und Füße', 'Fersenheben · Zehenheben · Fußwippen · Versetztes Fersenheben · Gehen am Platz', 'Heute sind die Waden dran.', 'Flur', 'Waden bekommen im Alltag wenig Aufmerksamkeit. Fünf Bewegungen, langsam und kontrolliert. Gut für den Abend.', 'Bei Wackeln Fersen nur halb heben.'],
    [26, 'Po in Bewegung', 'Hüftbeugen · Bein nach hinten tippen · Seitliches Beintippen · Kniebeugen · Beckenstrecken', 'Dein Po hat genug gesessen.', 'Wohnzimmer', 'Wer den Po den ganzen Tag auf dem Stuhl parkt, darf ihn mal wecken. Im Stehen, ohne Matte.', ''],
    [27, 'Balance in Bewegung', 'Vorwärtstippen · Seitwärtstippen · Rückwärtstippen · Knieheben · Gewichtsverlagerung', 'Balance. Fußspitze darf unten bleiben.', 'Wohnzimmer', 'Balance trainiert man, indem man wackelt. Die Fußspitze unten zu lassen ist erlaubt, sogar erwünscht.', 'Balanceübung: Fußspitze darf jederzeit unten bleiben. Freien Platz um dich lassen.'],
    [28, 'Starke Schultern', 'Arme seitlich heben · Arme nach vorne heben · Kleine Armkreise · Ellenbogen öffnen · Arme nach oben drücken', 'Deine Arme sind schwer genug.', 'Büro oder Wohnzimmer', 'Du brauchst keine Hanteln, um die Schultern zu fordern.', ''],
    [29, 'Langsam macht stark', 'Langsame Kniebeugen · Langsame Hüftbeugen · Langsames Fersenheben · Langsames Knieheben · Langsames Armheben', 'Drei Sekunden hoch. Drei runter.', 'Wohnzimmer', 'Drei Sekunden hoch, drei Sekunden runter. Langsam ist schwerer als schnell. Probier es bei den Kniebeugen.', 'Langsam heißt kontrolliert: nicht in die Gelenke fallen lassen. Bei Wackeln flacher.'],
    [30, 'Ganzkörperkraft', 'Kniebeugen · Diagonales Ziehen · Hüftbeugen · Knieheben · Fersenheben mit Armstreckung', 'Einmal alles. In fünf Minuten.', 'Wohnzimmer', 'Fünf Bewegungen für den ganzen Körper. Ohne Matte, ohne Geräte.', ''],
    [31, 'Mach dich lang', 'Arme heben · Diagonal greifen · Seitneigen · Fersenheben · Arme weit öffnen', 'Einmal richtig lang machen.', 'Küche oder Wohnzimmer', 'Strecken wie eine Katze, nur im Stehen. Von den Fingerspitzen bis zu den Fersen.', ''],
    [32, 'Dreh dich', 'Schulterrotation · Brustkorbdrehung · Armschwingen · Diagonales Greifen · Sanftes Ganzkörperdrehen', 'Dreh dich. Aber sanft.', 'Wohnzimmer', 'Der Körper dreht sich wie eine Tür in der Angel, nicht wie ein Türknall. Sanft und ohne Ruck.', 'Beim Drehen die Füße nicht verdrehen: Knie folgen den Zehen.'],
    [33, 'Seitlich beweglich', 'Seitneigen · Seitliches Greifen · Seitliches Verlagern · Seitliches Tippen · Seitneigen mit Armheben', 'Wann hast du dich zuletzt zur Seite gebeugt?', 'Wohnzimmer', 'Seitlich beugen wir uns im Alltag fast nie. Hier gehst du fünfmal zur Seite, rechts und links gleich oft.', ''],
    [34, 'Rückenpause', 'Brust öffnen · Rücken runden · Hüftbeugen · Oberkörperdrehen · Aufrichten', 'Rückenpause im Stehen.', 'Büro oder Flur', 'Rückenpause im Stehen, direkt vom Schreibtisch aus. Nach langem Sitzen langsam anfangen.', 'Beim Hüftbeugen Hände auf die Oberschenkel, Aufrichten langsam.'],
    [35, 'Hüftpause', 'Hüftkreisen · Beckenkippen · Seitliches Verlagern · Rückwärtstippen · Hüfte strecken', 'Deine Hüfte braucht auch mal Pause.', 'Büro oder Flur', 'Kurz aufstehen genügt. Eine Hüftpause dauert nicht länger als ein Kaffee im Stehen.', ''],
    [36, 'Nacken und Schultern', 'Kopf sanft drehen · Kopf seitlich neigen · Schultern heben · Schulterkreisen · Arme ausschütteln', 'Schultern runter. Kopf frei.', 'Büro', 'Alles sanft, nichts erzwingen. Bei Schwindel oder Schmerz hörst du auf.', 'Den Kopf nur sanft bewegen, keine Kreise. Bei Schwindel oder Schmerz aufhören.'],
    [37, 'Die kleine Welle', 'Knie beugen · Rücken runden · Hüfte strecken · Brust öffnen · Arme heben', 'Einmal die ganze Wirbelsäule durchbewegen.', 'Wohnzimmer', 'Knie, Rücken, Hüfte, Brust, Arme: Eine Bewegung geht in die nächste. Knie weich, Arme locker.', 'Die Bewegungen gehen ineinander über. Der Wechsel gehört zu den 60 Sekunden, es gibt keine zusätzliche Übergangszeit.'],
    [38, 'Tief durchatmen', 'Arme heben und senken · Brust öffnen · Seitneigen · Langsam drehen · Locker pendeln', 'Einmal tief durchatmen.', 'Wohnzimmer oder Balkon', 'Fünf ruhige Bewegungen. Der Atem läuft einfach mit, er muss nichts leisten.', 'Atem nicht erzwingen.'],
    [39, 'Feierabend', 'Schultern lockern · Arme schwingen · Hüfte kreisen · Rücken mobilisieren · Körper strecken', 'Feierabend. Jetzt bewegen.', 'Flur', 'Jacke aus, Schuhe aus, fünf Minuten für dich. Danach ist Feierabend auch im Körper angekommen.', ''],
    [40, 'Einfach wohlfühlen', 'Locker wippen · Arme schwingen · Seitlich strecken · Sanft drehen · Ruhig atmen und bewegen', 'Nichts leisten. Nur bewegen.', 'Wohnzimmer', 'Kein Ziel, keine Leistung. Einfach ruhig bewegen, bevor der Abend anfängt.', 'Atem nicht erzwingen.'],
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
    ], 'Noch nicht aufgestanden? Dann fang hier an.', 'Schlafzimmer oder Wohnzimmer', 'Noch nicht aufstehen. Wiegen, kreisen, kippen, strecken: alles im Liegen.', ''],
    [42, 'Rücken auf allen Vieren', 'Auf allen Vieren', [
      ['Rücken rund und lang', 'Auf allen Vieren, Hände unter den Schultern, Knie unter der Hüfte. Den Rücken abwechselnd rund machen und kontrolliert wieder strecken, nicht durchhängen lassen, im Atemtakt.', 'Kleine Bewegung, nur so weit, wie es angenehm ist.'],
      ['Hüfte kreisen auf allen Vieren', 'Becken langsam kreisen lassen: 30 Sekunden rechts herum, 30 Sekunden links herum.'],
      ['Faden einfädeln', 'Eine Hand gleitet unter dem Körper durch, die Schulter sinkt zum Boden, dann zurück. Im Wechsel rechts und links.', 'Hand nur wenig durchschieben.'],
      ['Arm und Bein strecken', 'Gegenarm und Gegenbein lang nach außen strecken, wieder zurück. Im Wechsel rechts und links, Becken bleibt ruhig.', 'Nur den Arm oder nur das Bein strecken.'],
      ['Zu den Fersen sinken', 'Gesäß Richtung Fersen schieben, Arme lang nach vorn, Stirn ablegen. Die ganze Minute halten und ruhig atmen.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
    ], 'Rücken steif? Auf allen Vieren geht er auf.', 'Wohnzimmer', 'Auf allen Vieren kann sich der Rücken in alle Richtungen bewegen. Langsam, im Atemtakt, ohne Eile.', ''],
    [43, 'Hüfte öffnen am Boden', 'Auf allen Vieren, Sitz', [
      ['Knie kreisen auf allen Vieren', 'Auf allen Vieren. Ein Knie seitlich anheben und in kleinen Kreisen bewegen, das Becken bleibt ruhig. 30 Sekunden pro Seite.', 'Nur kleine Kreise.'],
      ['Schneidersitz wechseln', 'Hinsetzen, im Schneidersitz aufrichten. 30 Sekunden ein Bein vorn, dann das andere Bein vorn.', 'Ein zusammengerolltes Handtuch unter das Gesäß legen.'],
      ['Fußsohlen zusammen', 'Im Sitzen die Fußsohlen zusammenlegen, die Knie nach außen sinken lassen, Oberkörper aufrecht. Die ganze Minute halten und ruhig atmen.', 'Knie nur wenig sinken lassen, Handtuch unter das Gesäß legen.'],
      ['Knie links und rechts sinken lassen', 'Im Sitzen die Füße aufstellen, mit den Händen hinter dem Körper abstützen. Beide Knie im Wechsel nach rechts und links sinken lassen, etwa 5 Mal je Seite.', 'Knie nur wenig sinken lassen.'],
      ['Beine breit sitzen', 'Beine breit auseinander setzen, Knie leicht gebeugt, Hände vor dem Körper abstützen und mit langem Rücken nach vorn neigen. Die ganze Minute halten und ruhig atmen.', 'Aufrechter sitzen, weniger weit vorbeugen.'],
    ], 'Hüfte steif vom Sitzen? Am Boden hat sie Platz.', 'Wohnzimmer', 'Wer viel sitzt, gibt der Hüfte selten Platz. Am Boden bekommt sie ihn. Ohne Matte reicht ein Handtuch.', ''],
    [44, 'Mitte stark am Boden', 'Rückenlage und Stütz', [
      ['Gegenarm und Gegenbein', 'Rückenlage, Arme und Beine nach oben. Gegenarm und Gegenbein im Wechsel langsam Richtung Boden senken und zurück, der Rücken bleibt flach. Etwa 3 Sekunden pro Wechsel.', 'Nur die Fersen im Wechsel antippen.'],
      ['Beine in der Luft halten', 'Rückenlage, Knie über der Hüfte, Unterschenkel waagrecht, Rücken flach. 20 Sekunden halten, 10 Sekunden ausruhen, das Ganze zweimal.', 'Nur ein Bein anheben, im Wechsel.'],
      ['Kopf und Schultern anheben', 'Rückenlage, Füße aufgestellt, Hände an die Schläfen. Ausatmen: Kopf und Schultern leicht anheben. Einatmen: ablegen. Etwa 6 Wiederholungen, 10 Sekunden ausruhen, noch einmal.', 'Nur den Kopf leicht anheben.'],
      ['Unterarmstütz auf den Knien', 'Auf den Bauch drehen, auf Unterarmen und Knien stützen, von den Knien bis zum Kopf eine lange Linie. 20 Sekunden halten, 10 Sekunden ausruhen, das Ganze zweimal.', 'Nur 10 Sekunden halten.'],
      ['Seitstütz auf dem Knie', 'Seitlich auf den Unterarm stützen, das untere Knie bleibt am Boden, Hüfte heben. 15 Sekunden halten, 15 Sekunden ausruhen, danach die Seite wechseln und genauso wiederholen.', 'Hüfte nur wenig anheben.'],
    ], 'Wann hast du deine Mitte zuletzt gespürt?', 'Wohnzimmer', 'Halten, ausruhen, wiederholen: Die Pausen sind eingeplant. Alles auf dem Boden, ohne Gerät.', ''],
    [45, 'Gesäß stark am Boden', 'Rückenlage, Seitenlage, auf allen Vieren', [
      ['Beckenheben', 'Rückenlage, Füße hüftbreit aufgestellt. Becken heben, oben 2 Sekunden halten, langsam absenken. 5 Wiederholungen, 10 Sekunden ausruhen, noch einmal.', 'Das Becken nur wenig heben.'],
      ['Knie öffnen und schließen', 'Rückenlage, Füße aufgestellt, Knie zusammen. Die Knie nach außen öffnen und wieder schließen, ruhiges Tempo, etwa 20 Wiederholungen.', 'Knie nur wenig öffnen.'],
      ['Muschel in Seitenlage', 'Auf die Seite legen, Knie angewinkelt, die Füße bleiben zusammen. Das obere Knie öffnen und wieder schließen. 30 Sekunden pro Seite, etwa 10 Wiederholungen.', 'Das Knie nur wenig öffnen.'],
      ['Bein nach hinten strecken', 'Auf allen Vieren ein Bein nach hinten strecken und wieder abstellen, der Rücken bleibt ruhig. 30 Sekunden pro Seite, etwa 10 Wiederholungen.', 'Nur die Fußspitze nach hinten tippen.'],
      ['Auf den Fersen ausruhen', 'Gesäß zu den Fersen, Stirn ablegen, Arme lang nach vorn. Die ganze Minute halten und ruhig atmen.', 'Gesäß nur so weit zurück, wie es angenehm ist.'],
    ], 'Den ganzen Tag gesessen? Dein Po meldet sich.', 'Wohnzimmer', 'Fünf einfache Bewegungen für den Po: heben, öffnen, schließen, strecken. Auf dem Boden, ohne Gerät.', ''],
    [46, 'Sitzen entlasten', 'Sitz', [
      ['Seitneigung im Schneidersitz', 'Im Schneidersitz aufrichten, Arm über den Kopf, seitlich neigen. 30 Sekunden pro Seite.'],
      ['Drehung im Sitzen', 'Eine Hand ans gegenüberliegende Knie, den Oberkörper aufrecht drehen. Die Beine dürfen auch ausgestreckt bleiben. 30 Sekunden pro Seite.'],
      ['Nackendehnung', 'Ohr langsam zur Schulter, ohne die Schulter zu heben. 30 Sekunden pro Seite. Keine Kreise.'],
      ['Vorbeuge im Sitzen', 'Im Sitzen mit langem Rücken nach vorn neigen, Hände vor dem Körper ablegen. Halten, ruhig atmen.', 'Aufrechter sitzen, weniger weit vorbeugen.'],
      ['Arme über den Kopf strecken', 'Arme lang nach oben strecken, Finger spreizen, lösen, wiederholen.'],
    ], 'Stuhl satt? Dann setz dich auf den Boden.', 'Wohnzimmer', 'Der Stuhl hat Pause. Du sitzt auf dem Boden, aufrecht, und bewegst dich: neigen, drehen, Nacken, vorbeugen, strecken.', 'Nacken nur sanft bewegen. Bei Schwindel oder Schmerz aufhören.'],
    [47, 'Beine lang machen', 'Rückenlage', [
      ['Knie zur Brust', 'Rückenlage. Beide Knie zur Brust ziehen, halten, ruhig atmen, zwischendurch lösen.'],
      ['Beine greifen und wiegen', 'Knie Richtung Achseln ziehen, Füße oder Unterschenkel greifen, sanft hin und her wiegen.', 'Statt der Füße die Oberschenkel greifen.'],
      ['Bein hoch', 'Ein Bein anheben, die Hände fassen den Oberschenkel hinten. 30 Sekunden pro Seite.', 'Das Knie bleibt gebeugt.'],
      ['Fußkreise', 'Ein Bein in die Luft, den Fuß kreisen lassen: 30 Sekunden pro Bein, davon 15 Sekunden je Richtung.'],
      ['Beine ausschütteln', 'Beine lang auf den Boden legen, dann abwechselnd locker ausschütteln.'],
    ], 'Schwere Beine am Abend? Beine hoch.', 'Wohnzimmer', 'Beine hoch, kurz ausschütteln, fertig. Geht auf dem Teppich genauso wie im Bett.', ''],
    [48, 'Aufstehen vom Boden', 'Boden bis Stand', [
      ['Auf die Seite rollen', 'Aus der Rückenlage auf die rechte Seite rollen und zurück, dann auf die linke Seite und zurück. Etwa 4 Sekunden pro Seite, 7 Wiederholungen. Die Knie dürfen angewinkelt sein.', 'Knie angewinkelt lassen.'],
      ['Aufstützen', 'Auf der Seite liegend auf Unterarm und Hand aufstützen und wieder ablegen. 30 Sekunden pro Seite, etwa 5 Wiederholungen.', 'Nur bis auf den Unterarm aufstützen.'],
      ['Halbkniestand', 'Auf alle Viere kommen, einen Fuß nach vorn stellen (ein Knie bleibt am Boden), kurz bleiben, den Fuß zurückstellen. 30 Sekunden pro Seite, etwa 4 Wiederholungen.', 'Beide Hände auf dem vorderen Oberschenkel.'],
      ['Aufstehen und ins Knie zurück', 'Aus dem Halbkniestand aufstehen und wieder ins Knie zurück. Hände dürfen helfen. 30 Sekunden pro Seite, etwa 3 Wiederholungen.', 'Hände nutzen und Schwung vermeiden.'],
      ['Ganzer Ablauf', 'Vom Boden bis zum Stand und wieder zurück, zweimal komplett: Rückenlage, Seite, auf alle Viere, Halbkniestand, Stand. Hände dürfen helfen, Pausen sind erlaubt.', 'Ein Sofa oder einen stabilen Stuhl zum Abstützen nutzen.'],
    ], 'Wie kommst du vom Boden hoch?', 'Wohnzimmer', 'Vom Boden hoch, ohne Schwung und ohne Eile. Hände dürfen helfen, ein Sofa in Reichweite auch.', 'Etwas anspruchsvollere Routine. Sofa oder stabilen Stuhl in Reichweite stellen. Nur üben, wenn du dich sicher fühlst.'],
    [49, 'Pilates am Boden', 'Rückenlage', [
      ['Rippen weiten', 'Rückenlage, Füße aufgestellt, Hände seitlich auf die Rippen. Einatmen: Rippen weiten. Ausatmen: Rippen sinken lassen. 4 Sekunden ein, 6 Sekunden aus, 6 Wiederholungen.', 'Ohne Zählen im eigenen Tempo atmen.'],
      ['Knie im Wechsel anheben', 'Rückenlage, Füße aufgestellt. Ein Knie über die Hüfte heben und absetzen, dann das andere. Etwa 20 Wiederholungen im Wechsel.', 'Knie nur wenig anheben.'],
      ['Beinkreise', 'Ein Bein zur Decke strecken, mit dem Bein kleine Kreise ziehen. 30 Sekunden pro Bein, davon 15 Sekunden je Richtung. Der Rücken bleibt am Boden.', 'Das Knie bleibt gebeugt.'],
      ['Beckenkippen im Atemtakt', 'Rückenlage, Füße aufgestellt. Ausatmen: Becken kippen, Rücken flach. Einatmen: lösen. 8 Wiederholungen.', 'Kleine Bewegung.'],
      ['Knie zur Brust ziehen', 'Beide Knie zur Brust ziehen, mit den Armen die Schienbeine umfassen und sanft wiegen. Die ganze Minute ruhig atmen.', 'Die Hände an die Oberschenkel legen.'],
    ], 'Pilates ganz einfach. Nur du und der Boden.', 'Wohnzimmer', 'Fünf einfache Pilates-Bewegungen, alle in Rückenlage. Ausatmen, wenn es anstrengend wird.', ''],
    [50, 'Runterkommen am Boden', 'Rückenlage', [
      ['Ausschütteln im Liegen', 'In Rückenlage Arme und Beine die ganze Minute locker ausschütteln.'],
      ['Arme und Beine weit auslegen', 'Einatmen: Arme und Beine weit auslegen. Ausatmen: lösen. Etwa 6 Wiederholungen.'],
      ['Kniependeln in Rückenlage', 'In Rückenlage die Füße aufstellen, die Knie sanft nach rechts sinken lassen, zur Mitte, nach links. Im Wechsel rechts und links, etwa 10 Wiederholungen, die Schultern bleiben am Boden.', 'Knie nur wenig sinken lassen.'],
      ['Ruhig atmen', '4 Sekunden einatmen, 6 Sekunden ausatmen, 6 Wiederholungen. Nichts erzwingen.'],
      ['Ruhig liegen', 'Die ganze Minute still liegen und nichts tun.'],
    ], 'Feierabend. Auch für deinen Körper.', 'Schlafzimmer oder Wohnzimmer', 'Zum Schluss des Tages: hinlegen, schütteln, Knie pendeln, atmen, liegen bleiben. Das ist die ganze Routine.', 'Atem nicht erzwingen.'],
  ];

  const pad = (n) => String(n).padStart(3, '0');
  const nr3 = pad; // Seriennummer immer dreistellig: 001–050
  const groupOf = (nr) => { const g = GROUPS.find(([a, b]) => nr >= a && nr <= b); return g ? g[2] : 'Weitere'; };
  const capFull = (nr, text) => text + '\n\n' + SERIES + ' ' + nr3(nr) + ' · ' + SUB + '\n5 Bewegungen, je 60 Sekunden. Zweimal durch sind 10 Minuten.\n' + TAGS;
  const ENDCARD = ['DAILY MOVES.', '5 Moves. 5 Minuten.', 'Einfach bewegen. Jeden Tag.', 'JOGA. Bewegende Momente.'];
  const SETUP_OVR = { 48: 'Hochkant 9:16, Kamera fest, leicht erhöht und weit genug entfernt, sodass der gesamte Bewegungsradius vom Liegen bis zum Stehen im Bild bleibt. Platz ca. 2 × 1 Meter. Drehort (unverbindlicher Vorschlag): ' };
  const setupOf = (floor, ort, nr) => SETUP_OVR[nr] ? SETUP_OVR[nr] + ort + '.' : floor
    ? 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Bodenhöhe oder leicht erhöht. Platz ca. 2 × 1 Meter. Drehort (unverbindlicher Vorschlag): ' + ort + '.'
    : 'Hochkant 9:16, ganzer Körper im Bild, Kamera fest auf Brusthöhe. Platz 1 bis 2 Quadratmeter. Drehort (unverbindlicher Vorschlag): ' + ort + '.';

  // Wechsel innerhalb einer Bewegung (Seite oder Richtung), eindeutig für Reel und Full Follow Along.
  // alt = nach jeder Wiederholung, half = nach 30 Sekunden (Hälfte der 60 Sekunden).
  const ALT = ['Kniependeln in Rückenlage', 'Knieheben', 'Arme kreuzen', 'Nach oben greifen', 'Fersen antippen', 'Rückwärtiges Fußtippen', 'Fersen zum Po', 'Seitliches Tippen', 'Seitliches Greifen', 'Hand zum Gegenknie', 'Diagonal greifen', 'Über Kreuz tippen', 'Gerade Schläge', 'Diagonale Schläge', 'Seitliche Schläge', 'Schläge nach oben', 'Vorwärtstippen', 'Rückwärtstippen', 'Seitwärtstippen', 'Diagonaltippen', 'Rückwärtstippen mit Armheben', 'Boxen', 'Rückwärtstippen mit Kniebeuge', 'Seitliches Fußtippen', 'Bein nach hinten tippen', 'Seitliches Beintippen', 'Diagonales Greifen', 'Diagonales Ziehen', 'Diagonal schieben', 'Seitneigen', 'Seitneigen mit Armheben', 'Seitlich strecken', 'Kopf seitlich neigen', 'Langsames Knieheben', 'Seitliches Knieheben', 'Schulterrotation', 'Beine abwechselnd', 'Gegengleich marschieren', 'Knie zur Seite sinken lassen', 'Faden einfädeln', 'Arm und Bein strecken', 'Knie links und rechts sinken lassen', 'Auf die Seite rollen', 'Gegenarm und Gegenbein', 'Arm und Bein heben', 'Knie im Wechsel anheben', 'Beine ausschütteln'];
  const HALF_SIDE = ['Versetzter Stand', 'Versetztes Fersenheben', 'Knie kreisen auf allen Vieren', 'Schneidersitz wechseln', 'Seitstütz auf dem Knie', 'Seitneigung im Schneidersitz', 'Drehung im Sitzen', 'Nackendehnung', 'Bein hoch', 'Fußkreise', 'Aufstützen', 'Halbkniestand', 'Aufstehen und ins Knie zurück', 'Muschel in Seitenlage', 'Bein nach hinten strecken', 'Beinkreise'];
  const HALF_DIR = ['Schulterkreisen', 'Armkreisen', 'Hüftkreisen', 'Hüfte kreisen', 'Kleine Armkreise', 'Kniekreise', 'Hüfte kreisen auf allen Vieren'];
  const wechselOf = (t) => ALT.includes(t) ? { art: 'Seitenwechsel', wann: 'nach jeder Wiederholung', half: false }
    : HALF_SIDE.includes(t) ? { art: 'Seitenwechsel', wann: 'nach 30 SEK.', half: true }
    : HALF_DIR.includes(t) ? { art: 'Richtungswechsel', wann: 'nach 30 SEK.', half: true } : null;
  const einOf = (t) => t + ' · 60 SEK.';
  const mv = (title, how, easier, sec) => ({ title, how, easier: easier || '', sec, ein: einOf(title), wechsel: wechselOf(title) });
  const standRoutine = (r) => {
    const sec = FULL_SEC, ov = OVR[r[0]] || {};
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Stehend', name: r[1], hook: r[3], setup: setupOf(false, r[4], r[0]), end: ENDCARD.join('\n'),
      caption: capFull(r[0], r[5]), note: r[6] || '', sec,
      moves: r[2].split(' · ').map((t, i) => { const h = ov[t] || HOW[t]; return { n: i + 1, ...mv(t, h ? h[0] : '', h ? h[1] : '', sec) }; }),
    };
  };
  const floorRoutine = (r) => {
    const sec = FULL_SEC;
    return {
      id: 'dm' + pad(r[0]), nr: r[0], group: groupOf(r[0]), pos: 'Boden', name: r[1], hook: r[4], setup: setupOf(true, r[5], r[0]), end: ENDCARD.join('\n'),
      caption: capFull(r[0], r[6]), note: r[7] ? FLOOR_NOTE + ' ' + r[7] : FLOOR_NOTE, sec,
      moves: r[3].map((m, i) => ({ n: i + 1, ...mv(m[0], m[1], m[2], sec) })),
    };
  };
  const BASE = STAND.map(standRoutine).concat(FLOOR.map(floorRoutine));

  const fullSec = (r) => r.moves.reduce((a, m) => a + (m.sec || FULL_SEC), 0);
  const reelSec = (r) => HOOK_SEC + r.moves.length * REEL_MOVE_SEC + END_SEC;
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const two = (n) => String(n).padStart(2, '0');
  const wechselText = (m, reel) => !m.wechsel ? '' : m.wechsel.art + ' ' + (m.wechsel.half
    ? (reel ? 'nach ' + REEL_MOVE_SEC / 2 + ' SEK. einblenden' : 'nach 30 SEK. (bei ' + mmss(((m.n - 1) * (m.sec || FULL_SEC)) + 30) + ')')
    : 'nach jeder Wiederholung');
  // Einheitliches Reel-Schema, für alle Routinen gleich: Hook und Serienkennung, 5 × 8 s Bewegung, Endcard.
  function reelPlan(r) {
    const rows = [{ von: 0, bis: HOOK_SEC, titel: 'Hook und Serienkennung', text: 'Einblendung: „' + r.hook + '“ und „' + SERIES + ' ' + nr3(r.nr) + '“' }];
    r.moves.forEach((m, i) => {
      const von = HOOK_SEC + i * REEL_MOVE_SEC;
      rows.push({ von, bis: von + REEL_MOVE_SEC, titel: 'Bewegung ' + m.n, text: 'Einblendung: „' + (m.ein || einOf(m.title)) + '“' + (m.wechsel ? ' · ' + wechselText(m, true) : '') });
    });
    const v = HOOK_SEC + r.moves.length * REEL_MOVE_SEC;
    rows.push({ von: v, bis: v + END_SEC, titel: 'Endcard', text: ENDCARD.join(' / ') });
    return rows.map((x) => ({ ...x, fenster: two(x.von) + '–' + two(x.bis) + ' Sek.' }));
  }
  // Kompaktes Drehskript als Text (zum Kopieren)
  function scriptText(r) {
    const t = [];
    t.push(SERIES + ' ' + nr3(r.nr) + ' · ' + r.name + ' (' + r.group + ')');
    t.push('Absender ' + SENDER + ' · Welt ' + WORLD + ' · Redaktionell geprüft · Praxistest ausstehend');
    t.push('Format: ' + FORMAT);
    t.push('Bild: ' + r.setup);
    t.push('Reel-Schema (' + reelSec(r) + ' Sek., für alle Routinen gleich):');
    reelPlan(r).forEach((x) => t.push(x.fenster + ' · ' + x.titel + ' · ' + x.text));
    t.push('Full Follow Along (' + mmss(fullSec(r)) + ' Min., je Bewegung ' + FULL_SEC + ' Sek.; optional zweiter Durchgang: ' + mmss(fullSec(r) * 2) + ' Min.):');
    r.moves.forEach((m) => {
      const von = (m.n - 1) * (m.sec || FULL_SEC);
      t.push(m.n + '. ' + m.title + ' (' + mmss(von) + '–' + mmss(von + (m.sec || FULL_SEC)) + ') · Einblendung: „' + (m.ein || einOf(m.title)) + '“' + (m.wechsel ? ' · ' + wechselText(m) : '') + '\n   ' + m.how + (m.easier ? ' Leichter: ' + m.easier : ''));
    });
    t.push('Jede Bewegung läuft 60 Sekunden und wird in dieser Zeit wiederholt. Zeitangaben in der Anleitung sind Teile dieser 60 Sekunden. „Nach jeder Wiederholung“ heißt: bei jeder Wiederholung die Seite wechseln. Positionswechsel gehören zu den 60 Sekunden, es gibt keine zusätzlichen Übergangszeiten.');
    t.push('Endcard (einheitlich):\n' + ENDCARD.join('\n'));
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
    const rt = { id: 'dm' + pad(nr), nr, group: r.group || 'Weitere', pos: r.pos || 'Stehend', name: r.name, hook: r.hook || '', setup: r.setup || '', end: ENDCARD.join('\n'), caption: capFull(nr, r.captionText || ''), note: r.note || '', sec: FULL_SEC, moves: (r.moves || []).map((m, i) => ({ n: i + 1, ...mv(m.title, m.how || '', m.easier || '', FULL_SEC) })) };
    if (!validRoutine(rt)) throw new Error('Routine unvollständig');
    return { ...n, extra: [...n.extra, rt] };
  }
  const groupsOf = (dm) => { const seen = [], g = (x) => { if (!seen.includes(x)) seen.push(x); }; GROUPS.forEach((x) => g(x[2])); all(dm).forEach((r) => g(r.group)); return seen; };
  return { SERIES, SUB, SENDER, WORLD, STATUS, SAFETY, FORMAT, FULL_SEC, HOOK_SEC, END_SEC, REEL_MOVE_SEC, ENDCARD, GROUPS, HOW, OVR, BASE, nr3, wechselOf, wechselText, reelPlan, emptyState, normalizeState, all, statusOf, setStatus, counts, nextNr, addRoutine, groupsOf, scriptText, fullSec, reelSec, mmss };
})();
