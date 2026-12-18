// DAILY MOVES (Bibliothek): Datenintegrität der 50 Routinen, Status im Zustand, Erweiterbarkeit, Einbindung in Build und App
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
    assert.ok(r.caption.includes('DAILY MOVES Nr. ' + r.nr) && r.caption.includes('Einfach bewegen. Jeden Tag.') && r.caption.includes('#nichtyoga'), r.name);
    assert.strictEqual(DM.fullSec(r), 300, r.name);
    assert.ok(r.moves.every(m => m.sec === 60) && r.sec === 60, r.name);
  });
});
t('Zeit einheitlich: alle 50 Routinen 5 Minuten, je Bewegung 60 Sekunden, zweiter Durchgang 10 Minuten, keine Sonderfälle', () => {
  assert.ok(DM.BASE.every(r => DM.fullSec(r) === 300 && r.moves.length === 5));
  assert.strictEqual(DM.mmss(DM.fullSec(DM.BASE[0]) * 2), '10:00');
  assert.ok(DM.scriptText(DM.BASE[28]).includes('5:00 Min., je Bewegung 60 s; optional zweiter Durchgang: 10:00 Min.'));
  assert.ok(!/\b90 s\b|90 Sek/.test(JSON.stringify(DM.BASE)));
  const s0 = DM.addRoutine(DM.emptyState(), { name: 'X', moves: [{ title: 'A', how: 'a', sec: 90 }], sec: 90 });
  assert.strictEqual(s0.extra[0].moves[0].sec, 60); assert.strictEqual(s0.extra[0].sec, 60);
});
t('Anleitungen: Seitenwechsel und Zeiten eindeutig, keine Atemzug-Zählung, kein Fachjargon in Bodenbewegungen', () => {
  const txt = JSON.stringify(DM.BASE);
  assert.ok(!/Atemzüge|Atemzug/.test(txt));
  assert.ok(!/Seitenwechsel\.|Seitenwechsel\b(?! nach jeder Wiederholung)/.test(txt));
  ['Katze-Kuh', 'Sphinx', 'Kobra', 'Happy Baby', 'Schmetterling', 'Käfer', '90/90', 'Tischposition', 'Vierfüßler Welle'].forEach(w => assert.ok(!DM.BASE.filter(r => r.pos === 'Boden').some(r => r.moves.some(m => m.title.includes(w))), w));
  assert.ok(!/heilt|Heilung|garantiert|Schmerzen? weg|therapie/i.test(txt));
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
  assert.ok(x.includes(r.hook) && x.includes(r.end) && x.includes(r.caption) && x.includes('Entwurf'));
  r.moves.forEach(m => assert.ok(x.includes(m.title)));
});
t('App: Status läuft über den bestehenden Zustand (migrateState, Speicherbereich), Build bindet DAILY MOVES ein', () => {
  const a = fs.readFileSync('src/app.jsx', 'utf8'), b = fs.readFileSync('build.js', 'utf8');
  assert.ok(a.includes('out.dailyMoves = DM.normalizeState(out.dailyMoves)'));
  assert.ok(a.includes("dailyMoves: 'DAILY MOVES: Produktionsstatus'"));
  assert.ok(a.includes("setSub('daily')") && a.includes('<DailyMoves state={state} update={update} />'));
  assert.ok(!/Mini-Routinen/.test(a));
  ['src/daily_moves.js', 'src/daily_view.jsx'].forEach(f => assert.ok(b.indexOf("'" + f + "'") > -1 && b.indexOf("'" + f + "'") < b.indexOf("'src/app.jsx'"), f));
  const V = require('../scripts/versions.js');
  [...V.MOVEMENT_FILES, ...V.CONTENT_FILES].forEach(f => assert.ok(!/daily_/.test(f), f));
});
console.log(n + ' DAILY-MOVES-Tests bestanden');
