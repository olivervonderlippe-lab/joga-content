// JOGA LAB: KI-Aufrufe mit erzwungener strukturierter Ausgabe (Tool-Schema), Schema-Prüfung und getrennten Fehlerarten.
// Wird von der Hintergrundfunktion lab-background genutzt (Netlify bricht normale Functions nach 10 Sekunden ab).
import { JOGA_BRAIN } from './brain.mjs';

export const MODEL = 'claude-sonnet-4-6';

export const LAB_RULES = `JOGA LAB – Regeln für Content-Ideen.
Formate: Daily Stretch (Mobilisation, Aktivierung, gehaltene Dehnungen, wenige Positionswechsel), Daily Moves (kurze Routine mit dynamischen Wiederholungen zum Nachmachen), Mini Flow (fließende Sequenz, kurze Haltezeiten, sinnvolle Übergänge), Mini Statement (kurze persönliche Aussage, gesprochen).
Referenz 001 „Richtig geil am Morgen. Und auch abends.“ (33 Sek. Video, ca. 10 Min. Übung): dynamische Wiederholungen und gehaltene Dehnungen kombiniert, wenige Positionswechsel (alles am Boden, gruppiert nach Lage), konkrete Dosierung im Bild („Arsch hoch 30x“, „1 Minute“), Videolänge und Übungsdauer getrennt, einfache Kamera, direkte Sprache, Bewegung als Körperpflege. Prinzipien übernehmen, Video nicht kopieren.
Bewegungen: NUR IDs aus der mitgelieferten Liste verwenden. Keine IDs erfinden. Dosierung innerhalb des angegebenen Bereichs für das Format, mit natürlichen Werten, die man ansagen kann (Wiederholungen 5, 6, 8, 10, 12, 15, 20, 30; Sekunden 15, 20, 30, 45, 60; bei kurzen Flows auch 1–3 Wdh. oder 3, 5, 8 Sek.), keine krummen Werte wie 7, 11 oder 17. Nach Ausgangslage gruppieren (z. B. erst Rückenlage, dann Vierfüßler, dann Stand), keine unnötigen Wechsel. Je-Seite-Bewegungen bleiben je Seite. Bei Mini Flow muss jede Bewegung aus dem Ausstieg der vorherigen erreichbar sein.
Sprache: Interne Übungsnamen bleiben etabliert (Down Dog, Cat Cow, Schulterbrücke). Texteinblendungen sind öffentliche JOGA-Sprache: kurz, verständlich, mit Dosis („Rücken drehen. 10x je Seite.“). Nicht jede Übung braucht einen frechen Namen.
Statements: Die Statement-Bibliothek ist Stil- und Haltungsreferenz. Entwickle NEUE Gedanken über Bewegung, Körperpflege, Älterwerden, Alltag. Nicht umformulieren, was schon existiert. Keine erfundenen Erlebnisse als Tatsache: persönliche Aussagen sind Vorschläge zur Freigabe. Keine Heilsversprechen, keine medizinischen Behauptungen.
Caption: keine Emojis, höchstens fünf Hashtags, die Hook nicht wiederholen, keine künstliche Aufforderung, Signature-Sätze nicht erzwingen. Referenz-Caption: „Morgens die Steifheit der Nacht loswerden. Abends die Anspannung des Tages. Ein bisschen Bewegung tut zu beiden Tageszeiten verdammt gut. Probier’s aus und mach es zu deiner täglichen Körperpflege.“
Formate klar trennen: Daily Stretch = Dehnung und Mobilisation, dynamisch und gehalten gemischt. Daily Moves = funktionelle, überwiegend dynamische Wiederholungen. Mini Flow = zusammenhängende Bewegung mit nachvollziehbarer Choreografie, keine Liste statischer Haltungen. Mini Statement = eigenständiger Gedanke ohne Bewegung.
Keine künstlichen Balanceübungen, Peak Poses oder Akrobatik erzwingen.
Felder: Covertext = der kurze Text auf dem Thumbnail (höchstens 6 Wörter), keine Bildbeschreibung. Covermotiv = was auf dem Bild zu sehen ist. Voiceover = genau der Text, der gesprochen wird, keine Regieanweisung. Drehhinweise = Regie (Kamera, Licht, Perspektive). Schnittidee = Schnittdramaturgie. Schnittidee und Musikcharakter immer ausfüllen: Braucht das Video keinen Schnitt oder keine Musik, sag das als bewusste Empfehlung (z. B. „One Take. Kein zusätzlicher Schnitt.“ oder „Keine Musik. Stimme und Sprechpause wirken lassen.“). Andere nicht benötigte Felder leer lassen.
Keine erfundenen persönlichen Erfahrungen, Beschwerden oder Gewohnheiten von Oliver. Keine pauschalen Gesundheitsversprechen.
Gib das Ergebnis ausschließlich über das Werkzeug zurück.`;


export function labPrompt(type, p) {
  const lib = (p.statements || []).map(t => '- ' + t).join('\n');
  const hist = (p.history || []).map(t => '- ' + t).join('\n');
  if (type === 'labIdee') return `Aufgabe: Eine Content-Idee für Oliver.
Format: ${p.formatName}${p.withStatement ? ' + Mini Statement' : ''}
Thema: ${p.theme || 'frei'} · Alltagssituation: ${p.situation || 'frei'} · Körperbereich: ${p.focus || 'frei'}
Videolänge: ca. ${p.videoSec} Sek. (Summe der clip-Werte soll etwa ${p.videoSec} ergeben) · tatsächliche Übungsdauer: ${p.exerciseLabel} · Level: ${p.level} · ${p.realtime ? 'Echtzeit-Flow: Video = Übung' : 'Video zeigt Ausschnitte, Dosis im Bild'}
${p.feedback ? 'Der vorige Vorschlag hatte diese Probleme, bitte beheben: ' + p.feedback : ''}
Bewegungsliste (id | Name | Haltung | Einstieg | Ausstieg | Art | Seite | Dosis für dieses Format | Familie | Belastung H/K/S/R | ✓ = freigegeben):
${p.moves}
Statement-Bibliothek (Stilreferenz, nicht umformulieren):
${lib || '- keine'}
Zuletzt generiert (für Abwechslung, nicht wiederholen):
${hist || '- nichts'}
${p.format === 'F' ? '5 bis 9 Bewegungen.' : '4 bis 8 Bewegungen.'}`;
  if (type === 'labSequenz') return `Aufgabe: Nur die BEWEGUNGSSEQUENZ für eine Content-Idee planen, noch keine Texte.
Format: ${p.formatName}
Thema: ${p.theme || 'frei'} · Alltagssituation: ${p.situation || 'frei'} · Körperbereich: ${p.focus || 'frei'} · Level: ${p.level}
Zielübungsdauer: ${p.targetSec} Sek.${p.realtime ? ' (Echtzeit: das Video zeigt die Übung vollständig, Video = Übung)' : ' (das Video zeigt Ausschnitte, ca. ' + p.videoSec + ' Sek.)'}
Die App rechnet so (und passt danach nur in natürlichen Stufen an): Wiederholungen × Sek. pro Wdh. (× 2 bei je Seite), Haltezeit (× 2 bei je Seite), plus 3 Sek. je Seitenwechsel, plus 4 Sek. je Positionsschritt im Übergang (2 Sek., wenn die Position gleich bleibt). Übergänge kosten bei kurzen Flows viel Zeit: lieber weniger Bewegungen und wenige Positionswechsel als zu lang.
${p.format === 'F' ? 'Mini Flow: 4 bis 8 verschiedene Bewegungen, jede aus dem Ausstieg der vorherigen erreichbar, mit nachvollziehbarer Choreografie. Seitenlogik: Einseitige Bewegungen (Seite js/alt) können als Seitenblock geplant werden: erst mehrere Bewegungen mit side „rechts“ hintereinander (z. B. Ausfallschritt → Warrior II → Triangle), dann derselbe Block mit side „links“, gleiche Reihenfolge und Dosis. Jede rechte Bewegung braucht ihr linkes Gegenstück. side „beide“ (oder weglassen) = beide Seiten direkt nacheinander in einem Schritt. Beidseitige Bewegungen (bi) haben keine Seite.' : 'Gruppiere nach Lage (erst alles in Rückenlage, dann Vierfüßler, dann Stand usw.). 3 bis 7 Bewegungen. Je-Seite-Bewegungen normalerweise mit side „beide“.'}
${p.feedback ? 'Probleme im vorigen Vorschlag, bitte beheben: ' + p.feedback : ''}
Bewegungsliste (id | Name | Haltung | Einstieg | Ausstieg | Art | Seite | Dosisbereich | Sek. pro Wdh. | Familie | Belastung H/K/S/R | ✓ = freigegeben):
${p.moves}
Zuletzt generiert (für Abwechslung):
${hist || '- nichts'}`;
  if (type === 'labContent') return `Aufgabe: Die TEXTE zu einer fertigen Bewegungssequenz. Die Sequenz, die Dosierungen und die Zeiten stehen fest und dürfen nicht verändert werden.
Format: ${p.formatName}${p.withStatement ? ' + Mini Statement' : ''} · Thema: ${p.theme || 'frei'} · Situation: ${p.situation || 'frei'}
Manuskript (endgültig):
${p.manuscript}
Endet in: ${p.endsIn}
Tatsächliche Übungsdauer: ${p.exerciseLabel} · Videolänge: ca. ${p.videoSec} Sek.${p.realtime ? ' (Echtzeit)' : ''}
Regeln für die Texte:
- Beschreibe nur, was im Manuskript steht. Keine Bewegungen, Positionen oder Abschlüsse behaupten, die dort nicht vorkommen.
- Zeitangaben in Hook, Covertext, Caption oder Statement nur, wenn sie exakt ${p.exerciseLabel} (Übung) oder ${p.videoSec} Sek. (Video) entsprechen. Sonst ohne Zeitangabe.
- overlays: genau ${p.count} Einträge, einer pro Bewegung in derselben Reihenfolge, kurze Kernbotschaft OHNE Zahlen (die App ergänzt die Dosis), darf leer sein.
${p.withStatement ? `- Statement und Bewegung bilden EIN Konzept. statementPlan legt fest, wie das Statement eingesetzt wird (mode: direkt, voiceover oder overlay; at: Anfang, Ende oder über der Bewegung; function: welche Rolle es im Video hat). Höchstens ${p.wordBudget} Wörter (${p.statementSec} Sek. Sprechzeit). voiceover nur füllen, wenn mode = voiceover, und dann mit genau dem gesprochenen Text.` : '- Kein Statement: statement, statementPlan und voiceover null.'}
${p.feedback ? 'Probleme im vorigen Vorschlag, bitte beheben: ' + p.feedback : ''}
Statement-Bibliothek (Stil- und Haltungsreferenz, NICHT umformulieren, neue Gedanken):
${lib || '- keine'}`;
  if (type === 'labStatement') return `Aufgabe: Ein eigenständiges Mini Statement (ohne Bewegungssequenz).
Thema: ${p.theme || 'frei'} · Tonalität: ${p.tone || 'frei'} · Typ: ${p.stype || 'frei'} · Länge gesprochen: ${p.speakSec || 15} Sek., höchstens ${p.wordBudget || 27} Wörter, Raum für Pausen.
${p.feedback ? 'Probleme im vorigen Vorschlag, bitte beheben: ' + p.feedback : ''}
Unterschiedliche Ansätze sind möglich: persönlich, provokant, trocken-humorvoll, nachdenklich, alltagsbezogen.
Statement-Bibliothek (Stilreferenz, NICHT umformulieren, neue Gedanken):
${lib || '- keine'}
Zuletzt generiert: 
${hist || '- nichts'}`;
  // P1-d: zuerst die kreative Leitidee, dann die Sequenz aus einem kontextbezogenen Bausteinmenü
  if (type === 'labLeitidee') return `Aufgabe: Entwickle ${p.format === 'F' ? 'die LEITIDEE für einen Mini Flow aus konkretem Bewegungsmaterial' : 'ein einfaches, funktional überzeugendes ORDNUNGSPRINZIP für ' + p.formatName + ' (keine Choreografie nötig)'}.
Briefing: Thema ${p.theme || 'frei'} · Situation ${p.situation || 'frei'} · Körperbereich ${p.focus || 'frei'} · Level ${p.level} · Trainingsdauer ${p.targetLabel}${p.videoLabel ? ' · Video ' + p.videoLabel : ''} · Seiten: ${p.sideMode || 'symmetrisch, wenn nicht anders gebrieft'}${p.wish ? ' · Wunsch: ' + p.wish : ''}
${p.formatLogic}
${p.restrictions ? 'Verbindliche Bewegungseinschränkungen (gesetzt von Oliver, die App prüft sie exakt): ' + p.restrictions + '. Katalog und Menü enthalten nur zulässige Bausteine; plane auch Übergänge und Seitenwechsel ohne die ausgeschlossenen Elemente. Verfügbare Geräte dürfen genutzt werden, müssen aber nicht.\n' : ''}Bewegungskatalog (Inspiration, keine abschließende Auswahl; Code | Bewegung | Qualität | Ebene | Ein → Aus | Seiten | Motiv | Familie):
${p.catalog}
Weitere Familien im Bestand: ${p.families}
Zuletzt entwickelte Leitideen (nicht wiederholen, bewusst anders denken):
${(p.recent || []).map(t => '- ' + t).join('\n') || '- keine'}
${(p.conflicts || []).length ? 'Die App erkennt Widersprüche zwischen Wunsch und Vorgaben: ' + p.conflicts.join('; ') + '. Die gewählten Vorgaben (Format, Situation, Dauer) haben Vorrang. Benenne in conflicts, wie du damit umgehst.\n' : ''}${p.free && p.free.length ? 'Frei zu entwickeln (nicht vorgegeben): ' + p.free.join(', ') + '.\n' : ''}Sprache: locker und spielerisch heißt nicht unkontrolliert. Keine Aufforderung zu unkontrollierten oder absichtlich wackeligen Bewegungen, keine erfundenen Ausführungen, keine unbelegten physiologischen Wirkungen (z. B. Dekompression, Faszien lösen, Entgiften) und keine Heilversprechen.
Regeln: ${p.format === 'F' ? 'Beschreibe, was der KÖRPER tatsächlich macht, nicht eine Metapher. Beispiele (keine Schablonen): eine Bewegung wechselt ihre Ebene; sie wird gespiegelt oder in eine andere Richtung weitergeführt; ein Motiv kehrt verändert zurück; eine bekannte Verbindung bekommt einen neuen Anschluss; zwei Bewegungsqualitäten werden kombiniert. Wähle 2–4 tragende Bausteine (anchors) aus dem Katalog; das Motiv darf mit weiteren geeigneten Bewegungen entwickelt werden. Teilsequenzen nur, wenn sie das Motiv tragen. Ein Name ist optional und kann leer bleiben.' : 'Ein schlichtes Ordnungsprinzip genügt (z. B. vom Boden in den Stand, eine Körperregion nach der anderen, Mobilisation vor Kraft, ruhiger werdend). Wähle 2–4 tragende Übungen (anchors) aus dem Katalog, die den Nutzen tragen. Keine künstliche Choreografie, keine Metaphern.'} motifMovement: in einem Satz, was der Körper tut und was sich verändert. Familien und Ebenen nur aus Katalog und Bestand.`;
  if (type === 'labChoreo') return `Aufgabe: Setze die Leitidee als ${p.formatName} um. Wähle NUR Bausteine aus dem Menü (Code M… = Einzelbewegung, T… = Teilsequenz aus einem Referenzablauf).
Leitidee: ${JSON.stringify(p.leit)}
Briefing: Level ${p.level} · Trainingsdauer ${p.targetLabel}${p.realtime ? ' (Echtzeit: Video = Übung)' : ''} · Seiten: ${p.sideMode || 'symmetrisch'}
${p.formatLogic}
${p.restrictions ? 'Verbindliche Bewegungseinschränkungen (gesetzt von Oliver, die App prüft sie exakt): ' + p.restrictions + '. Katalog und Menü enthalten nur zulässige Bausteine; plane auch Übergänge und Seitenwechsel ohne die ausgeschlossenen Elemente. Verfügbare Geräte dürfen genutzt werden, müssen aber nicht.\n' : ''}Harte Regeln (verbindlich): nur Codes aus dem Menü; jeder Schritt muss aus dem Ausstieg des vorherigen erreichbar sein (Ausstieg → Einstieg, die App prüft exakt); keine Wiederholungen ohne Rückweg; je-Seite-Bewegungen mit side R oder L; symmetrisch heißt: jede Seite gleich oft${p.format === 'F' ? '; keine umständlichen Übergänge' : ''}.
Richtwerte (Orientierung, kein Ausschluss; Abweichungen in justify begründen): ${p.guide}
Zeitbudget (Vorgabe, nicht durch Begründung ersetzbar): Ziel ${p.targetLabel}${p.format === 'F' ? ' (±8 %)' : ' (±15 %)'}. Die Menüzeiten (ca. Sek.) plus etwa 3–6 Sek. je Positionswechsel sollen zusammen im Korridor liegen; Teilsequenzen zählen voll, mit rounds mehrfach. Zeitmodell der App: Wiederholungen × Sek. pro Wdh., Haltezeit, plus Seitenwechsel und Positionsschritte im Übergang. Die App passt Dosierungen danach in natürlichen Stufen an, entfernt aber keine Bewegungen.
Teilsequenzen: ganz übernehmen (code T…), side R/L spiegelt einseitige Teilsequenzen. Eine Referenz nicht fast unverändert übernehmen: Eigenständigkeit durch neue Kombination, anderen Ein- oder Ausstieg, Richtungswechsel, Spiegelung, Umkehrung, Rhythmus, Dosis oder Mischung von Familien.
function je Schritt: Bewegung (tatsächliche Bewegung), Durchgang (kurze Position innerhalb einer Verbindung), Halten (bewusst gehalten), Verbindung (Schritt nur zum Anschließen)${p.format === 'M' ? ', Pause' : ''}.
${p.format === 'F' ? 'Tragende Bausteine (★) und das Bewegungsmotiv sollen in der Sequenz erkennbar sein und sich entwickeln (z. B. Ebene, Richtung, Spiegelung, Wiederkehr in veränderter Form); nicht jeder ★ ist Pflicht, weitere Bausteine sind erwünscht.' : 'Setze das Ordnungsprinzip mit den tragenden Übungen (★) um; Nutzen und Reihenfolge zählen, keine Choreografie.'}
${p.format === 'M' ? 'Erholung: restAfter=true nur nach Übungen, nach denen eine kurze Pause sinnvoll ist (nicht automatisch nach jeder); restSec = Sekunden je solcher Pause (0–20).' : ''}
Teilsequenzen (T…) sind fertige choreografische Bausteine mit Ablauf, Zuständen, Seitenlogik und Zeit. Nutze sie, wenn sie die Sequenz besser machen, nicht als Pflicht. rounds wiederholt den ganzen Block.
Sprache: locker und spielerisch heißt nicht unkontrolliert. Keine Aufforderung zu unkontrollierten oder absichtlich wackeligen Bewegungen, keine erfundenen Ausführungen, keine unbelegten physiologischen Wirkungen (z. B. Dekompression, Faszien lösen, Entgiften) und keine Heilversprechen.
${p.feedback ? 'Der vorige Entwurf verletzte harte Regeln. Bitte beheben, die Leitidee beibehalten: ' + p.feedback : ''}
${p.revision ? 'GEZIELTE ÜBERARBEITUNG. Ursprüngliche Sequenz (Codes in Reihenfolge): ' + p.revision.original + '\nStärken, die erhalten bleiben sollen: ' + p.revision.strengths + '\nKonkrete Schwächen und Lösungsrichtung: ' + p.revision.weaknesses + '\n' + (p.revision.newMotif ? 'Die Leitidee ist grundsätzlich ungeeignet: ' + p.revision.ideaNote + ' Entwickle ein NEUES Bewegungsmotiv aus dem Menü (andere tragende Bausteine), nicht die alte Metapher mit anderen Bewegungen; gib es in newMotif an.' : p.revision.ideaViable ? 'Die Leitidee bleibt.' : 'Die Leitidee ist so nicht voll tragfähig: ' + p.revision.ideaNote + ' Passe sie in leitChange begründet an.') + ' Übernimm alle nicht betroffenen Schritte unverändert (gleicher Code, gleiche Seite, gleiche Dosis, gleiche Reihenfolge) und ändere nur die genannten Schritte; nenne jede Änderung in changes.' + (p.revision.time ? ' Zeit: ' + p.revision.time : '') : ''}
Menü (Code | Name | Stufe | Einstieg → Ausstieg | Art | Seite | Dosisbereich | Familie | Motive; Teilsequenzen mit Ablauf):
${p.menu}`;
  // Review der tatsächlichen, technisch geprüften Sequenz (nicht des Entwurfs)
  if (type === 'labReview') return `Aufgabe: Bewerte die TATSÄCHLICHE Sequenz eines ${p.formatName}, so wie die App sie nach Prüfung und Anpassung ausführen würde. Nicht den Text der KI, sondern die Bewegung.
Leitidee: ${JSON.stringify(p.leit)}
Briefing: ${p.brief}
${p.restrictions ? 'Verbindliche Bewegungseinschränkungen (gesetzt von Oliver, die App prüft sie exakt): ' + p.restrictions + '. Bewerte, ob die Sequenz sie auch in Übergängen einhält.\n' : ''}Tatsächliche Sequenz (Schritt, Bewegung, Seite, Dosis, Art, Zustand danach; ↳ = Übergang, den die App einsetzt):
${p.sequence}
Messwerte: ${p.metrics}
Technische Hinweise: ${p.notes || 'keine'}
Kriterien für dieses Format (je 1–5): ${p.criteria}
Übergreifend: keine erfundenen Ausführungen; keine Aufforderung zu unkontrollierten Bewegungen; keine unbelegten physiologischen Wirkungen oder Heilversprechen; Beschreibung muss zur tatsächlichen Ausführung passen; keine Schönschreibung einer schwachen Sequenz.
${p.language ? 'Sprachliche Funde der App: ' + p.language : ''}
Regeln: ehrlich, konkret und KURZ. Jede Kritik genau einmal (nicht zusätzlich in Kriterien-Notizen oder Beschreibung wiederholen). ${p.format === 'F' ? 'Lange Verbindungsketten und viele Ebenenwechsel kritisch prüfen, wenn sie nicht selbst Teil der Idee sind; ein bewusst choreografierter Boden-Stand-Wechsel ist erlaubt. ' : 'Prüfe, ob die Auswahl das Briefing (Körperbereich) sinnvoll abdeckt. '}Die Zielzeit ist eine Vorgabe: deutliche Abweichung ist eine Schwäche. Bewerte NUR nach den genannten Kriterien und Messwerten. Erfinde keine eigenen Grenzwerte oder Formatregeln (z. B. keine Höchstzahl an Haltungen oder Mindestanteil an Dynamik, wenn sie hier nicht stehen). Rechts und links derselben Übung sind eine Übung. ${p.format === 'S' ? 'Daily Stretch darf überwiegend oder vollständig aus gehaltenen Positionen bestehen; Dynamik ist kein Kriterium. ' : ''}${p.format === 'M' ? 'Daily Moves sind eigenständige Übungen; Fluss oder Choreografie sind kein Kriterium. ' : ''}Schwächen mit Schrittnummern, Schweregrad und einer umsetzbaren Lösungsrichtung, die nur Menübausteine braucht; geringfügige Geschmacksfragen höchstens als „gering“. assessment: tragfähig, korrigierbar oder ungeeignet. Prüfe, ob die Leitidee selbst tragfähig ist. description beschreibt sachlich, was tatsächlich passiert (Positionen, Bewegungen, Dosis, Ablauf), ohne Wirkversprechen. ${p.format === 'F' ? 'Mini Flow ist Choreografie.' : 'Kein Maßstab für Choreografie: ' + p.formatName + ' wird nach Nutzen und Ablauf bewertet.'}`;
  if (type === 'labText') return `Aufgabe: Nur das Feld „${p.field}“ neu formulieren${p.style ? ' (' + p.style + ')' : ''}. Bewegungen bleiben unverändert.
Aktueller Content: ${JSON.stringify(p.current)}
Statement-Bibliothek (Stilreferenz): 
${lib || '- keine'}`;
  return '';
}



const S = { type: 'string' };
const SA = { type: 'array', items: { type: 'string' } };
const NS = { type: ['string', 'null'] };
export const SCHEMAS = {
  labIdee: {
    type: 'object',
    properties: {
      title: S, idea: S, theme: S,
      moves: { type: 'array', minItems: 3, maxItems: 10, items: { type: 'object', properties: { id: S, dose: { type: ['number', 'null'] }, clip: { type: 'number' }, overlay: S }, required: ['id', 'clip', 'overlay'] } },
      hook: S, hooks: SA, cover: S, statement: NS, statementType: S, voiceover: NS, caption: S, hashtags: { type: 'array', items: S, maxItems: 5 }, shooting: S, cut: S, music: S,
    },
    required: ['title', 'idea', 'moves', 'hook', 'hooks', 'cover', 'caption', 'hashtags', 'shooting'],
  },
  labSequenz: {
    type: 'object',
    properties: { concept: S, moves: { type: 'array', minItems: 3, maxItems: 14, items: { type: 'object', properties: { id: S, dose: { type: 'number' }, side: { type: 'string', enum: ['beide', 'rechts', 'links'] } }, required: ['id', 'dose'] } } },
    required: ['concept', 'moves'],
  },
  labContent: {
    type: 'object',
    properties: {
      title: S, idea: S, hook: S, hooks: SA, cover: { type: 'string', description: 'Kurzer Text auf dem Thumbnail, höchstens 6 Wörter, keine Bildbeschreibung' }, coverMotif: S,
      overlays: SA, statement: NS, statementType: NS,
      statementPlan: { type: ['object', 'null'], properties: { mode: { type: 'string', enum: ['direkt', 'voiceover', 'overlay'] }, at: { type: 'string', enum: ['Anfang', 'Ende', 'über der Bewegung'] }, function: S }, required: ['mode', 'at', 'function'] },
      voiceover: NS, caption: S, hashtags: { type: 'array', items: S, maxItems: 5 }, shooting: S, cut: S, music: S,
    },
    required: ['title', 'idea', 'hook', 'hooks', 'cover', 'coverMotif', 'overlays', 'statement', 'statementPlan', 'voiceover', 'caption', 'hashtags', 'shooting', 'cut', 'music'],
  },
  labStatement: {
    type: 'object',
    properties: { title: S, statement: S, statementType: S, tone: S, alternatives: SA, hook: S, cover: { type: 'string', description: 'Kurzer Text auf dem Thumbnail, höchstens 6 Wörter' }, coverMotif: S, overlays: SA, caption: S, hashtags: { type: 'array', items: S, maxItems: 5 }, shooting: S, cut: S, music: S, speakSec: { type: 'number' }, personal: { type: 'boolean' } },
    required: ['title', 'statement', 'hook', 'cover', 'caption', 'shooting', 'cut', 'music'],
  },
  labLeitidee: {
    type: 'object',
    properties: {
      title: { type: ['string', 'null'], description: 'Optionaler Name, darf leer bleiben' }, idea: { type: 'string', description: '1–2 Sätze: was der Körper tut' }, principle: { type: 'string', description: 'Mini Flow: choreografisches Prinzip; Daily Moves/Stretch: Ordnungsprinzip' }, motif: S,
      motifMovement: { type: 'string', description: 'Ein Satz: Ausgangsbewegung und was sich verändert (Ebene, Richtung, Seite, Tempo, Amplitude, Anschluss)' },
      anchors: { type: 'array', minItems: 1, maxItems: 4, items: { type: 'object', properties: { code: S, role: S }, required: ['code', 'role'] } },
      character: S, structure: { type: 'string', description: 'Wie sich die Idee in der Zeit entfaltet' }, families: SA, planes: { type: 'array', items: { type: 'string', enum: ['Stand', 'Hocke', 'Knie', 'Stütz', 'Boden'] } },
      dynamics: S, sides: { type: 'string', enum: ['symmetrisch', 'einseitig', 'Seitenwechsel im Fluss', 'nicht relevant'] }, dose: S, conflicts: { type: ['string', 'null'], description: 'Widersprüche zwischen Wunsch und Vorgaben und wie sie gelöst werden, sonst null' }, distinct: { type: 'string', description: 'Was die Idee unverwechselbar macht' }, avoid: { type: 'string', description: 'Naheliegender Standardablauf, der vermieden wird' },
    },
    required: ['idea', 'principle', 'motifMovement', 'anchors', 'families', 'planes', 'sides'],
  },
  labChoreo: {
    type: 'object',
    properties: {
      steps: { type: 'array', minItems: 2, maxItems: 16, items: { type: 'object', properties: { code: S,
        rounds: { type: ['number', 'null'], description: 'NUR für Teilsequenzen (T…): wie oft der ganze Block läuft, 1–3. Bei Einzelbewegungen immer null.' },
        side: { type: ['string', 'null'], enum: ['R', 'L', null], description: 'NUR für je-Seite-Bewegungen (Seite: je Seite) und spiegelbare Teilsequenzen. Bei beidseitigen und abwechselnden Bewegungen null.' },
        dose: { type: ['number', 'null'], description: 'NUR für Einzelbewegungen (M…): Wiederholungen oder Sekunden gemäß Dosisbereich; bei je-Seite-Bewegungen für diese Seite, bei abwechselnden je Seite. Bei Teilsequenzen null.' },
        breaths: { type: ['number', 'null'] }, restAfter: { type: ['boolean', 'null'], description: 'Nur Daily Moves: kurze Erholung nach dieser Übung' },
        function: { type: 'string', enum: ['Bewegung', 'Durchgang', 'Halten', 'Verbindung', 'Pause'] }, why: S }, required: ['code', 'function', 'why'] } },
      realization: { type: 'string', description: 'Wie die Sequenz die Leitidee umsetzt' }, oneSided: { type: 'boolean' },
      restSec: { type: ['number', 'null'], description: 'Nur Daily Moves: Sekunden je kurzer Erholung zwischen zwei Übungen (0–20). Keine Gesamtzeit. null = keine Erholung.' },
      justify: { type: 'object', properties: { dynShare: S, holds: S, zeit: S, motiv: S, eigenstaendigkeit: S } },
      changes: { type: 'array', items: { type: 'object', properties: { what: S, why: S }, required: ['what', 'why'] } }, leitChange: { type: ['string', 'null'] },
      newMotif: { type: ['object', 'null'], description: 'Nur bei neuem Bewegungsmotiv', properties: { motifMovement: S, anchors: { type: 'array', items: S } } },
    },
    required: ['steps', 'realization', 'oneSided'],
  },
  // Kompaktes Review: jede Kritik genau einmal, kurze Felder, Längen passend zum Ausgabelimit
  labReview: {
    type: 'object',
    properties: {
      criteria: { type: 'array', maxItems: 8, items: { type: 'object', properties: { name: S, score: { type: 'number' }, note: { type: 'string', description: 'höchstens 12 Wörter' } }, required: ['name', 'score'] } },
      strengths: { type: 'array', maxItems: 3, items: { type: 'string', description: 'konkret, höchstens 15 Wörter' } },
      weaknesses: { type: 'array', maxItems: 4, items: { type: 'object', properties: { issue: { type: 'string', description: 'höchstens 20 Wörter' }, steps: { type: 'array', items: { type: 'number' } },
        fix: { type: 'string', description: 'gezielter Korrekturauftrag, höchstens 20 Wörter' }, severity: { type: 'string', enum: ['hoch', 'mittel', 'gering'] }, correctable: { type: 'boolean' } }, required: ['issue', 'fix', 'severity', 'correctable'] } },
      assessment: { type: 'string', enum: ['tragfähig', 'korrigierbar', 'ungeeignet'] }, ideaNote: { type: 'string', description: 'Eignung der Leitidee, höchstens 20 Wörter' },
      motifChangeable: { type: 'boolean' }, description: { type: 'string', description: 'Sachliche Beschreibung der tatsächlichen Sequenz, höchstens 60 Wörter' }, name: { type: ['string', 'null'] },
    },
    required: ['criteria', 'strengths', 'weaknesses', 'assessment', 'description'],
  },
  labText: { type: 'object', properties: { value: { type: ['string', 'array'], items: S }, alternatives: SA }, required: ['value'] },
};
const MAXTOK = { labLeitidee: 2000, labChoreo: 3500, labReview: 2500, labIdee: 3500, labSequenz: 2000, labContent: 3500, labStatement: 2500, labText: 800 };
const MAXTOK_RETRY = 8000; // zweiter Versuch, wenn eine Antwort am Limit abgeschnitten wurde

// Kleine Schema-Prüfung (Pflichtfelder, Typen, Arrays), ohne Zusatzbibliothek
const typeOk = (v, t) => (Array.isArray(t) ? t : [t]).some(x => x === 'null' ? v === null : x === 'array' ? Array.isArray(v) : x === 'number' ? typeof v === 'number' && isFinite(v) : typeof v === x && !Array.isArray(v));
export function checkSchema(v, sc, path = '') {
  const errs = [];
  if (!typeOk(v, sc.type)) return [path + ': erwartet ' + sc.type];
  if (v !== null && (sc.type === 'object' || (Array.isArray(sc.type) && sc.type.includes('object')))) {
    (sc.required || []).forEach(k => { if (v[k] === undefined) errs.push(path + '.' + k + ': fehlt'); });
    Object.entries(sc.properties || {}).forEach(([k, s]) => { if (v[k] !== undefined) errs.push(...checkSchema(v[k], s, path + '.' + k)); });
  }
  if (sc.enum && !sc.enum.includes(v)) errs.push(path + ': nicht erlaubt (' + v + ')');
  if (Array.isArray(v) && sc.items) {
    if (sc.minItems && v.length < sc.minItems) errs.push(path + ': mindestens ' + sc.minItems + ' Einträge');
    if (sc.maxItems && v.length > sc.maxItems) errs.push(path + ': höchstens ' + sc.maxItems + ' Einträge');
    v.forEach((x, i) => errs.push(...checkSchema(x, sc.items, path + '[' + i + ']')));
  }
  return errs;
}

// Ein Aufruf. Ergebnis immer als Datensatz mit status 'done' oder 'error' und stage (netz, api, abgeschnitten, format, schema).
// Wird eine Antwort am Token-Limit abgeschnitten, folgt genau ein zweiter Versuch mit höherem Limit.
// usageParts weist beide Versuche getrennt aus (für die Kostenübersicht), usage ist die Summe.
const addUsage = (a, b) => { if (!a) return b; if (!b) return a; const o = { ...a }; Object.keys(b).forEach(k => { if (typeof b[k] === 'number') o[k] = (o[k] || 0) + b[k]; }); return o; };
export async function runLab(type, params, { key, fetchImpl = fetch } = {}) {
  const t0 = Date.now();
  const first = await runOnce(type, params, { key, fetchImpl, maxTokens: MAXTOK[type] });
  if (!(first.status === 'error' && first.stage === 'abgeschnitten')) return { ...first, ms: Date.now() - t0, usageParts: first.usage ? [{ note: '', usage: first.usage }] : [] };
  const second = await runOnce(type, params, { key, fetchImpl, maxTokens: Math.max(MAXTOK_RETRY, (MAXTOK[type] || 0) * 2) });
  const parts = [first.usage && { note: 'abgeschnitten', usage: first.usage }, second.usage && { note: 'Wiederholung nach Abschneiden', usage: second.usage }].filter(Boolean);
  return { ...second, ms: Date.now() - t0, usage: addUsage(first.usage, second.usage), usageParts: parts, truncRetry: true, firstError: first.error };
}
async function runOnce(type, params, { key, fetchImpl, maxTokens }) {
  const t0 = Date.now();
  const rec = (o) => ({ type, model: MODEL, ms: Date.now() - t0, finishedAt: new Date().toISOString(), maxTokens, ...o });
  if (!SCHEMAS[type]) return rec({ status: 'error', stage: 'anfrage', error: 'Unbekannter Typ ' + type });
  if (!key) return rec({ status: 'error', stage: 'konfiguration', error: 'ANTHROPIC_API_KEY fehlt in den Netlify-Umgebungsvariablen' });
  const body = {
    model: MODEL, max_tokens: maxTokens,
    system: [{ type: 'text', text: JOGA_BRAIN + '\n\n' + LAB_RULES, cache_control: { type: 'ephemeral' } }],
    tools: [{ name: 'ergebnis', description: 'Gibt das fertige Ergebnis strukturiert zurück.', input_schema: SCHEMAS[type] }],
    tool_choice: { type: 'tool', name: 'ergebnis' },
    messages: [{ role: 'user', content: labPrompt(type, params || {}) }],
  };
  let r, data, rawText = '';
  try {
    r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(body) });
  } catch (e) { return rec({ status: 'error', stage: 'netz', error: 'Anthropic nicht erreichbar: ' + (e.message || e) }); }
  try { rawText = await r.text(); data = JSON.parse(rawText); } catch (e) { return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: 'API-Antwort nicht lesbar (HTTP ' + r.status + ')', raw: rawText.slice(0, 2000) }); }
  const usage = data.usage || null;
  if (!r.ok) return rec({ status: 'error', stage: 'api', httpStatus: r.status, error: (data.error && data.error.message) || ('API-Fehler HTTP ' + r.status), usage, raw: rawText.slice(0, 2000) });
  const tool = (data.content || []).find(b => b.type === 'tool_use');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  if (data.stop_reason === 'max_tokens') return rec({ status: 'error', stage: 'abgeschnitten', error: 'Antwort wurde bei ' + maxTokens + ' Token abgeschnitten', usage, stopReason: data.stop_reason, raw: JSON.stringify(tool ? tool.input : text).slice(0, 2000) });
  if (!tool || typeof tool.input !== 'object') return rec({ status: 'error', stage: 'format', error: 'Keine strukturierte Antwort erhalten', usage, stopReason: data.stop_reason, raw: (text || rawText).slice(0, 2000) });
  const errs = checkSchema(tool.input, SCHEMAS[type], 'ergebnis');
  if (errs.length) return rec({ status: 'error', stage: 'schema', error: 'Antwort passt nicht zum Schema: ' + errs.slice(0, 6).join('; '), usage, stopReason: data.stop_reason, raw: JSON.stringify(tool.input).slice(0, 2000) });
  return rec({ status: 'done', json: tool.input, usage, stopReason: data.stop_reason });
}
