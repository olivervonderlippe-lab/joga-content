// DAILY MOVES (Content → Formate): Datenintegrität der 50 Routinen, Status im Zustand, Erweiterbarkeit, Einbindung in Build und App
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/daily_moves.js', 'utf8') + ';this.DM=DM;', ctx);
const DM = ctx.DM, J = (x) => JSON.parse(JSON.stringify(x));
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
const REF = JSON.parse(fs.readFileSync('tests/fixtures/daily_moves_stehend.json', 'utf8'));
t('50 Routinen: 40 stehend (Nr. 1–40), 10 Boden (Nr. 41–50), fortlaufend, eindeutige IDs', () => {
  assert.strictEqual(DM.BASE.length, 50);
  DM.BASE.forEach((r, i) => { assert.strictEqual(r.nr, i + 1); assert.strictEqual(r.id, 'dm' + String(i + 1).padStart(3, '0')); assert.strictEqual(r.pos, i < 40 ? 'Stehend' : 'Boden'); });
  assert.strictEqual(new Set(DM.BASE.map(r => r.id)).size, 50);
});
t('40 stehende Routinen: Name, Gruppe und alle fünf Bewegungen wortgleich zur Vorgabe', () => {
  REF.forEach(x => { const r = DM.BASE.find(b => b.nr === x.nr); assert.ok(r, 'Nr ' + x.nr); assert.strictEqual(r.name, x.name); assert.strictEqual(r.group, x.group); assert.deepStrictEqual(J(r.moves.map(m => m.title)), x.moves); });
});
t('jede Routine: 5 Bewegungen mit Anleitung, Hook, Bildangabe, Endcard, Caption und Zeit', () => {
  DM.BASE.forEach(r => {
    assert.strictEqual(r.moves.length, 5, r.name);
    r.moves.forEach((m, i) => { assert.strictEqual(m.n, i + 1); assert.ok(m.title && m.how && m.sec > 0, r.name + ' ' + m.title); });
    assert.ok(r.hook && r.setup && r.end && r.caption && r.group, r.name);
    assert.ok(r.caption.includes('DAILY MOVES ' + String(r.nr).padStart(3, '0')) && r.caption.includes('Einfach bewegen. Jeden Tag.') && r.caption.includes('#nichtyoga'), r.name);
    assert.strictEqual(DM.fullSec(r), 300, r.name);
    assert.ok(r.moves.every(m => m.sec === 60) && r.sec === 60, r.name);
  });
});
t('Zeit einheitlich: alle 50 Routinen 5 Minuten, je Bewegung 60 Sekunden, zweiter Durchgang 10 Minuten, keine Sonderfälle', () => {
  assert.ok(DM.BASE.every(r => DM.fullSec(r) === 300 && r.moves.length === 5));
  assert.strictEqual(DM.mmss(DM.fullSec(DM.BASE[0]) * 2), '10:00');
  assert.ok(DM.scriptText(DM.BASE[28]).includes('5:00 Min., je Bewegung 60 Sek.; optional zweiter Durchgang: 10:00 Min.'));
  assert.ok(!/\b90 s\b|90 Sek/.test(JSON.stringify(DM.BASE)));
  const s0 = DM.addRoutine(DM.emptyState(), { name: 'X', moves: [{ title: 'A', how: 'a', sec: 90 }], sec: 90 });
  assert.strictEqual(s0.extra[0].moves[0].sec, 60); assert.strictEqual(s0.extra[0].sec, 60);
});
t('Anleitungen: Seitenwechsel und Zeiten eindeutig, keine Atemzug-Zählung, kein Fachjargon in Bodenbewegungen', () => {
  const txt = JSON.stringify(DM.BASE.map(r => [r.hook, r.caption, r.moves.map(m => [m.title, m.how, m.easier])]));
  assert.ok(!/Atemzüge|Atemzug/.test(txt));
  assert.ok(!/Seitenwechsel\.|Seitenwechsel\b(?! nach jeder Wiederholung)/.test(txt));
  ['Katze-Kuh', 'Sphinx', 'Kobra', 'Happy Baby', 'Schmetterling', 'Käfer', '90/90', 'Tischposition', 'Vierfüßler Welle'].forEach(w => assert.ok(!DM.BASE.filter(r => r.pos === 'Boden').some(r => r.moves.some(m => m.title.includes(w))), w));
  assert.ok(!/heilt|Heilung|garantiert|Schmerzen? weg|therapie/i.test(txt));
});
t('Seriennummern dreistellig (001–050) in Caption, Skript und Ansicht-Helfer', () => {
  assert.strictEqual(DM.nr3(1), '001'); assert.strictEqual(DM.nr3(50), '050');
  DM.BASE.forEach(r => { assert.ok(DM.scriptText(r).startsWith('DAILY MOVES ' + DM.nr3(r.nr) + ' · ')); assert.ok(!/DAILY MOVES Nr\./.test(r.caption + DM.scriptText(r)), r.name); });
  const v = require('fs').readFileSync(__dirname + '/../src/daily_view.jsx', 'utf8');
  assert.ok(v.includes('DM.nr3(r.nr)') && !v.includes('Nr. {r.nr}'));
});
t('Einheitliches Reel-Schema: 00–03 Hook und Serienkennung, 5 × 8 s Bewegung mit Einblendung „Name · 60 SEK.“, 43–46 Endcard', () => {
  DM.BASE.forEach(r => {
    const p = DM.reelPlan(r);
    assert.deepStrictEqual(J(p.map(x => x.fenster)), ['00–03 Sek.', '03–11 Sek.', '11–19 Sek.', '19–27 Sek.', '27–35 Sek.', '35–43 Sek.', '43–46 Sek.'], r.name);
    assert.ok(p[0].text.includes(r.hook) && p[0].text.includes('DAILY MOVES ' + DM.nr3(r.nr)), r.name);
    r.moves.forEach((m, i) => { assert.strictEqual(m.ein, m.title + ' · 60 SEK.'); assert.ok(p[i + 1].text.includes('„' + m.title + ' · 60 SEK.“'), r.name + ' ' + m.title); });
    assert.ok(p[6].text === DM.ENDCARD.join(' / '), r.name);
  });
});
t('Einheitliche Endcard in allen 50 Routinen und im Skript', () => {
  assert.deepStrictEqual(J(DM.ENDCARD), ['DAILY MOVES.', '5 Moves. 5 Minuten.', 'Einfach bewegen. Jeden Tag.', 'JOGA. Bewegende Momente.']);
  DM.BASE.forEach(r => { assert.strictEqual(r.end, DM.ENDCARD.join('\n')); assert.ok(DM.scriptText(r).includes('Endcard (einheitlich):\n' + r.end), r.name); });
});
t('Redaktion: kein „Folg mir“, keine belehrenden Formulierungen, drei Serien-Hashtags, Drehort als unverbindlicher Vorschlag', () => {
  DM.BASE.forEach(r => {
    assert.ok(!/Folg mir/.test(r.caption + DM.scriptText(r)), r.name);
    assert.ok(r.caption.includes('#nichtyoga #joga #dailymoves') && (r.caption.match(/#/g) || []).length === 3, r.name);
    assert.ok(/Drehort \(unverbindlicher Vorschlag\): /.test(r.setup), r.name);
    assert.ok(!/Ort: /.test(r.setup), r.name);
  });
  const txt = DM.BASE.map(r => r.hook + ' ' + r.caption).join(' ');
  ['Ausrede', 'Schwäche', 'Üb es', 'musst', 'solltest', 'faul', 'Disziplin'].forEach(w => assert.ok(!txt.includes(w), w));
});
t('Seitenwechsel: jede einseitige Bewegung hat einen eindeutigen Wechsel, im Reel und im Full Follow Along', () => {
  const KEYS = /abwechselnd|Abwechselnd|im Wechsel|Seitenwechsel|wechselt jedes Mal|pro Seite|pro Bein|Seite wechseln|Fuß wechseln|andere Bein vorn|je Richtung|30 Sekunden (vorwärts|rückwärts|rechts herum)/;
  const KEIN_WECHSEL = ['Beckenkippen', 'Becken kippen', 'Armschwingen', 'Klatschen', 'Rücken mobilisieren', 'Rücken rund und lang', 'Beine greifen und wiegen', 'Beckenkippen im Atemtakt'];
  const seen = new Set();
  DM.BASE.forEach(r => r.moves.forEach(m => {
    if (seen.has(m.title)) return; seen.add(m.title);
    if (KEYS.test(m.how) && !KEIN_WECHSEL.includes(m.title)) assert.ok(m.wechsel, 'Wechsel fehlt: ' + r.nr + ' ' + m.title);
  }));
  const vs = DM.BASE[21].moves.find(m => m.title === 'Versetzter Stand');
  assert.strictEqual(vs.wechsel.wann, 'nach 30 SEK.');
  assert.ok(DM.scriptText(DM.BASE[21]).includes('Seitenwechsel nach 30 SEK. (bei 1:30)'));
  assert.ok(DM.reelPlan(DM.BASE[21])[2].text.includes('Seitenwechsel nach 4 SEK. einblenden'));
  assert.ok(DM.scriptText(DM.BASE[0]).includes('Seitenwechsel nach jeder Wiederholung'));
});
t('Positionswechsel: keine versteckten Übergangszeiten, Hinweis im Skript, Bodenroutinen mit höchstens drei Lagen', () => {
  DM.BASE.forEach(r => assert.ok(DM.scriptText(r).includes('Positionswechsel gehören zu den 60 Sekunden, es gibt keine zusätzlichen Übergangszeiten.'), r.name));
  assert.ok(!/Übergangszeit(?! )/.test(JSON.stringify(DM.BASE.map(r => r.moves.map(m => m.how)))));
});
t('Fachliche Korrekturen: Nr. 45 Gesäßroutine, Nr. 49 Pilates, Dosierung in 29, 37, 43, 44, 48, 49, 50, exakt 40 + 10', () => {
  assert.strictEqual(DM.BASE.filter(r => r.pos === 'Stehend').length, 40); assert.strictEqual(DM.BASE.filter(r => r.pos === 'Boden').length, 10);
  const r45 = DM.BASE[44], r49 = DM.BASE[48];
  assert.ok(/Gesäß/.test(r45.name) && /Beckenheben/.test(JSON.stringify(r45.moves)) && /Muschel/.test(JSON.stringify(r45.moves)) && r45.pos === 'Boden');
  assert.ok(/Pilates/.test(r49.name) && r49.pos === 'Boden' && /Pilates/.test(r49.caption));
  [29, 37, 43, 44, 48, 49, 50].forEach(nr => DM.BASE[nr - 1].moves.forEach(m => assert.ok(/\d|Minute|Sekunde|Wiederholung|zweimal/.test(m.how), nr + ' ' + m.title + ': Dosierung fehlt')));
  assert.ok(DM.BASE[28].moves.every(m => /3 Sekunden/.test(m.how) && /etwa 10 Wiederholungen|Etwa 10 Wiederholungen/.test(m.how)));
  assert.ok(DM.BASE[36].moves.every(m => /7 Wiederholungen/.test(m.how)));
  // Nr. 37 überschreibt nur die eigene Routine, andere Routinen mit gleichen Bewegungen bleiben unverändert
  assert.notStrictEqual(DM.BASE[36].moves[1].how, DM.BASE[2].moves[0].how);
  assert.strictEqual(DM.BASE[2].moves[0].how, DM.HOW['Rücken runden'][0]);
});
t('Drehskripte sind individuell: Hooks und Captions eindeutig, keine Platzhalter oder Bildquellen', () => {
  assert.strictEqual(new Set(DM.BASE.map(r => r.hook)).size, 50);
  assert.strictEqual(new Set(DM.BASE.map(r => r.caption)).size, 50);
  const all = JSON.stringify(DM.BASE);
  ['TODO', 'undefined', 'Postural Yoga', 'WW Australia', 'Bellicu', '[HIER FEHLT'].forEach(x => assert.ok(!all.includes(x), x));
});
t('Balance- und Beugebewegungen haben eine leichtere Variante', () => {
  ['Knieheben', 'Fersenheben', 'Hand zum Gegenknie', 'Rückwärtstippen mit Kniebeuge', 'Versetzter Stand', 'Hüftbeugen', 'Kniebeugen'].forEach(k => assert.ok(DM.HOW[k] && DM.HOW[k][1], k));
  assert.ok(/Schwindel|Schmerz/.test(DM.SAFETY) && /Fußspitze/.test(DM.SAFETY));
});
t('Status: Standard Offen, setzen, zurück auf Offen, nur gültige Werte, JSON-fest', () => {
  let s = DM.normalizeState(undefined);
  assert.deepStrictEqual(J(s), { v: 1, status: {}, extra: [] });
  assert.strictEqual(DM.statusOf(s, 'dm001').s, 'Offen');
  s = DM.setStatus(s, 'dm001', 'Gedreht', '2026-12-18'); s = DM.setStatus(s, 'dm002', 'Veröffentlicht', '2026-12-19');
  assert.deepStrictEqual(J(DM.statusOf(s, 'dm001')), { s: 'Gedreht', at: '2026-12-18' });
  assert.deepStrictEqual(J(DM.counts(s)), { Offen: 48, Gedreht: 1, 'Veröffentlicht': 1 });
  const back = DM.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(J(back), J(s));
  s = DM.setStatus(s, 'dm001', 'Offen'); assert.ok(!('dm001' in s.status));
  assert.deepStrictEqual(J(DM.setStatus(s, 'dm003', 'Quatsch')), J(s));
});
t('beschädigter oder fremder Zustand wird zu einem gültigen Zustand, Gespeichertes bleibt', () => {
  [null, 5, 'x', [], { status: 3, extra: 'x' }].forEach(x => assert.deepStrictEqual(J(DM.normalizeState(x)), { v: 1, status: {}, extra: [] }));
  const k = DM.normalizeState({ status: { dm005: { s: 'Gedreht', at: '2026-12-01' }, dm006: { s: 'Unsinn' } }, other: 1 });
  assert.deepStrictEqual(J(Object.keys(k.status)), ['dm005']);
});
t('Erweiterbar ohne Architekturänderung: nächste Seriennummer, Status, Mehrfach-Ergänzung', () => {
  let s = DM.emptyState();
  assert.strictEqual(DM.nextNr(s), 51);
  s = DM.addRoutine(s, { name: 'Test A', hook: 'h', moves: [1, 2, 3, 4, 5].map(i => ({ title: 'M' + i, how: 'x' })) });
  s = DM.addRoutine(s, { name: 'Test B', group: 'Neu', moves: [{ title: 'M', how: 'x' }] });
  assert.deepStrictEqual(J(DM.all(s).slice(-2).map(r => r.nr)), [51, 52]);
  assert.strictEqual(DM.all(s).length, 52);
  s = DM.setStatus(s, 'dm051', 'Gedreht', '2026-12-20');
  const back = DM.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(DM.all(back).length, 52); assert.strictEqual(DM.statusOf(back, 'dm051').s, 'Gedreht');
  assert.ok(DM.groupsOf(back).includes('Neu'));
  assert.throws(() => DM.addRoutine(s, { name: '', moves: [] }));
  assert.deepStrictEqual(J(DM.normalizeState({ extra: [{ nr: 3, name: 'x', moves: [{ title: 'a' }] }] }).extra), []); // Nr. 1–50 sind belegt
});
t('Drehskript-Text enthält Hook, alle fünf Bewegungen, Endcard und Caption', () => {
  const r = DM.BASE[6], x = DM.scriptText(r);
  assert.ok(x.includes(r.hook) && x.includes(r.end) && x.includes(r.caption) && x.includes('Redaktionell geprüft · Praxistest ausstehend'));
  r.moves.forEach(m => assert.ok(x.includes(m.title)));
});
t('App: Status läuft über den bestehenden Zustand (migrateState, Speicherbereich), Build bindet DAILY MOVES ein', () => {
  const a = fs.readFileSync('src/app.jsx', 'utf8'), b = fs.readFileSync('build.js', 'utf8');
  assert.ok(a.includes('out.dailyMoves = DM.normalizeState(out.dailyMoves)'));
  assert.ok(a.includes("dailyMoves: 'DAILY MOVES: Produktionsstatus'"));
  assert.ok(a.includes('<DailyMoves state={state} update={update} />') && a.includes('function FormatDailyMoves') && a.includes('<FormatDailyMoves state={state} update={update} />'));
  assert.strictEqual((a.match(/<DailyMoves /g) || []).length, 1, 'DailyMoves nur einmal eingebunden (keine Kopie)');
  assert.ok(!a.includes("setSub('daily')") && !a.includes("sub === 'daily'"), 'kein eigener Bibliotheks-Punkt mehr');
  assert.ok(!/Mini-Routinen/.test(a));
  ['src/daily_moves.js', 'src/daily_view.jsx'].forEach(f => assert.ok(b.indexOf("'" + f + "'") > -1 && b.indexOf("'" + f + "'") < b.indexOf("'src/app.jsx'"), f));
  const V = require('../scripts/versions.js');
  [...V.MOVEMENT_FILES, ...V.CONTENT_FILES].forEach(f => assert.ok(!/daily_/.test(f), f));
});
t('Textkorrekturen Abnahme: Hooks, Bewegungstexte, Vermerk, Nr. 048', () => {
  const B = (n) => DM.BASE[n - 1], mv = (n, i) => B(n).moves[i].how;
  const HOOKS = { 10: 'Genug gesessen. Jetzt bist du dran.', 12: 'Immer nur geradeaus?', 13: 'Rechts. Links. Nicht durcheinanderkommen.', 15: 'Heute gibt\'s was auf die Luft.', 19: 'Hampelmann. Nachbarschaftstauglich.', 20: 'Nachmittagstief? Steh mal auf.', 22: 'Stehen kannst du. Aber wie gut?', 25: 'Heute sind die Waden dran.', 26: 'Dein Po hat genug gesessen.', 28: 'Deine Arme sind schwer genug.', 30: 'Einmal alles. In fünf Minuten.', 35: 'Deine Hüfte braucht auch mal Pause.', 36: 'Schultern runter. Kopf frei.', 37: 'Einmal die ganze Wirbelsäule durchbewegen.', 48: 'Wie kommst du vom Boden hoch?', 50: 'Feierabend. Auch für deinen Körper.', 29: 'Drei Sekunden hoch. Drei runter.' };
  Object.keys(HOOKS).forEach(n => { assert.strictEqual(B(+n).hook, HOOKS[n], 'Hook ' + n); assert.ok(!B(+n).caption.startsWith(HOOKS[n]), 'Caption wiederholt Hook ' + n); });
  DM.BASE.forEach(r => r.moves.forEach(m => { if (/Arm|Arme/.test(m.title) && /über den Kopf|nach oben/.test(m.how)) assert.ok(!/Schultern bleiben unten|Schultern unten lassen/.test(m.how), r.nr + ' ' + m.title); }));
  assert.ok(/Vorderfuß/.test(mv(6, 3)) && /Ferse bleibt am Boden/.test(mv(6, 3)) && /Fersen bleiben am Boden/.test(mv(6, 1)));
  [10, 35, 37].forEach(n => assert.ok(B(n).moves.some(m => m.title === 'Hüfte strecken' && /bis zum aufrechten Stand strecken/.test(m.how)), 'Hüfte ' + n));
  assert.ok(/gegengleich/.test(mv(13, 2)) && /ohne das gegenüberliegende Knie zu berühren/.test(mv(13, 2)));
  assert.ok(/schräg nach vorn/.test(mv(16, 3)) && !/nach hinten/.test(mv(16, 3)));
  assert.ok(/beide Arme über den Kopf/i.test(mv(33, 4)));
  assert.ok(/kontrolliert/.test(mv(42, 0)) && /nicht durchhängen/.test(mv(42, 0)) && !/hohl/.test(B(42).moves[0].title));
  assert.ok(/gegenüberliegende Knie/.test(mv(46, 1)) && /ausgestreckt/.test(mv(46, 1)) && !/hintere/.test(mv(46, 1)));
  assert.ok(/anspruchsvollere/.test(B(48).note) && /vom Liegen bis zum Stehen/.test(B(48).setup));
  assert.ok(/Knie/.test(B(50).moves[2].title) && /Rückenlage/.test(mv(50, 2)) && B(50).moves[2].wechsel);
  DM.BASE.forEach(r => assert.ok(DM.scriptText(r).includes('Redaktionell geprüft · Praxistest ausstehend') && !/Entwurf, noch nicht geprüft/.test(DM.scriptText(r))));
  assert.strictEqual(DM.BASE.filter(r => r.pos === 'Stehend').length, 40); assert.strictEqual(DM.BASE.filter(r => r.pos === 'Boden').length, 10);
});
console.log(n + ' DAILY-MOVES-Tests bestanden');
