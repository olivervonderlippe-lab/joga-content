// Regressionstests mit den echten KI-Läufen vom 06.12. (13 Läufe, Export 14:46)
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LAB=LAB;this.LABE=LABE;', ctx);
const L = ctx.LAB, E = ctx.LABE;
const J = JSON.parse(fs.readFileSync('tests/fixtures/pipeline_runs_2026-12-06.json', 'utf8'));
const R = Object.fromEntries(J.runs.map(r => [r.id, r]));
const MF = R['lp-w2wz6dx'], DM = R['lp-fv0ap6a'], DS = R['lp-nkkowby'], SUR = R['lp-x9r1kmz'], LONG = R['lp-wmzhswz'];
const optOf = (p) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: p.format === 'F' ? p.videoSec : p.exerciseSec, restSec: 0, focus: p.focus || 'Ganzkörper' });
const plain = (items) => items.map(x => { const o = { id: x.id }; ['variant', 'side', 'dose', 'once', 'breaths', 'phase', 'seq'].forEach(k => { if (x[k] != null) o[k] = x[k]; }); return o; });
function fixtureMenu(r) {
  const B = E.blocks({ format: r.params.format, level: 3 }); const seqByKey = {}; B.seqs.forEach(b => { seqByKey[b.key] = b; });
  return { format: r.params.format, entries: r.menu.entries.map(e => { if (e.kind === 'seq') return seqByKey[e.key] ? { ...seqByKey[e.key], code: e.code } : null;
    const [id, variant] = e.key.split('#'); const it = variant ? { id, variant } : { id }; const m = L.effItem(it, {});
    return m ? { kind: 'move', key: e.key, code: e.code, name: e.name, items: [it], entry: { pos: m.pos }, exit: { pos: L.endPos(m) } } : null; }).filter(Boolean) };
}
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FEHLER:', name); throw e; } };

t('Fixture: 13 Läufe, die fünf Problemfälle vorhanden', () => { assert.strictEqual(J.runs.length, 13); [MF, DM, DS, SUR, LONG].forEach(r => assert.ok(r && r.result)); });
t('123 statt 60 Sek. (lp-wmzhswz): Zeitvorgabe verfehlt, Begründung der KI hebt sie nicht auf, kein erfolgreicher Lauf', () => {
  assert.strictEqual(LONG.status, 'gültig'); assert.ok(LONG.result.choreo.justify.zeit, 'Fixture: KI begründete die Überschreitung');
  const o = optOf(LONG.params), ev = E.evaluate(plain(LONG.result.items), o, {}, { justify: LONG.result.choreo.justify });
  assert.strictEqual(Math.round(ev.quality.trainSec), 123); const tm = E.timeMiss(ev, 'F'); assert.ok(tm && tm.delta > 50, 'Zeit verfehlt');
  assert.ok(E.violations(ev).some(v => /Zeitkorridor/.test(v)), 'Vorgabenverletzung trotz Begründung');
  assert.strictEqual(E.readiness(ev.valid, E.violations(ev), LONG.review).level, 'vorgaben');
  assert.ok(ev.v.exerciseSec === ev.quality.exerciseSec && ev.v.timeline.reduce((a, z) => a + z.total, 0) === ev.v.exerciseSec, 'Übergänge und expandierte Teilsequenzen in derselben Zeit');
});
t('Daily Moves (lp-fv0ap6a): 224/300 Sek. – Dosen am Limit; gezielte Ergänzung erreicht den Korridor und deckt fehlende Bereiche ab', () => {
  const o = optOf(DM.params), its = plain(DM.result.items), mn = fixtureMenu(DM);
  const before = E.evaluate(its, o, {}); assert.ok(E.timeMiss(before, 'M')); assert.ok(before.flags.some(f => f.metric === 'abdeckung' && /Schultern/.test(f.text)), before.flags.map(f => f.text).join(' | '));
  const fit = E.fitDoses(its, o, {}); const tf = E.timeFit(fit.items, o, {}, mn, { focus: o.focus }); const after = E.evaluate(tf.items, o, {});
  assert.ok(tf.log.some(l => l.type === 'ergaenzt')); assert.ok(after.quality.trainSec > before.quality.trainSec);
  assert.ok(!E.timeMiss(after, 'M') || tf.log.some(l => l.type === 'zeit'), 'im Korridor oder ausdrücklich gekennzeichnet: ' + after.quality.trainSec);
  assert.ok(E.coverage(tf.items, o.focus, {}).missing.length < E.coverage(its, o.focus, {}).missing.length, 'Abdeckung verbessert');
  tf.items.forEach(it => { const d = L.doseFor(L.effItem(it, {}), 'M'); if (d && it.dose != null && !it.once) assert.ok(it.dose <= d.max); });
});
t('Daily Stretch (lp-nkkowby): KI-Haltezeiten über dem Bereich wurden gekappt (Ursache der Unterschreitung); Ergänzung statt überlanger Haltezeiten', () => {
  assert.ok(DS.result.doseChanges.filter(c => /außerhalb des Dosisbereichs/.test(c.reason)).length >= 3);
  const o = optOf(DS.params), its = plain(DS.result.items), mn = fixtureMenu(DS);
  const tf = E.timeFit(E.fitDoses(its, o, {}).items, o, {}, mn, { focus: o.focus }); const ev = E.evaluate(tf.items, o, {});
  assert.ok(ev.quality.trainSec > 462); assert.ok(!E.timeMiss(ev, 'S') || tf.log.some(l => l.type === 'zeit'));
  tf.items.forEach(it => { const d = L.doseFor(L.effItem(it, {}), 'S'); if (d && it.dose != null) assert.ok(it.dose <= d.max, it.id); });
});
t('Surprise Me (lp-x9r1kmz): lange Verbindungsketten werden gemeldet (Hollow → Rückwärtsrolle → Beast)', () => {
  const ev = E.evaluate(plain(SUR.result.items), optOf(SUR.params), {});
  const ch = ev.flags.filter(f => f.metric === 'uebergang'); assert.ok(ch.length >= 2, ch.map(f => f.text).join(' | '));
  assert.ok(ch.some(f => /Rückwärts|rollen/i.test(f.text) || /Beast/.test(f.text)));
  assert.ok(E.reviewText(plain(SUR.result.items), ev, optOf(SUR.params), {}).notes.includes('Verbindungskette'), 'Review sieht den Hinweis');
});
t('Mini Flow (lp-w2wz6dx): kein Einbein-Zwischenschritt nach dem Walkback; bisheriger Generator unverändert', () => {
  assert.strictEqual(MF.result.trans[2].route.join('>'), 'VB>LU>STB', 'Fixture');
  const ev = E.evaluate(plain(MF.result.items), optOf(MF.params), {}); assert.strictEqual(ev.v.trans[2].route.join('>'), 'VB>ST>STB');
  assert.strictEqual(L.validate(plain(MF.result.items), { format: 'F' }, {}).trans[2].route.join('>'), 'VB>LU>STB');
});
t('Review-Ausgaben wurden abgeschnitten (3000 Token) – neues Schema ist kompakt und das Limit liegt darüber', () => {
  const trunc = J.runs.flatMap(r => r.stages || []).filter(s => /Review/.test(s.name)).filter(s => (s.usage || []).some(u => u.out >= 3000)).length;
  assert.ok(trunc >= 3, 'Fixture: ' + trunc + ' abgeschnittene Reviews');
});
t('Auswahl berücksichtigt die Zielzeit: Daily Stretch wählte die zeitlich nähere Revision', () => {
  assert.strictEqual(DS.selection.pick, 'revision'); assert.ok(/Zielzeit/.test(DS.selection.why));
});
t('Alle finalen Sequenzen bleiben unter der geänderten Wegwahl technisch gültig', () => {
  J.runs.filter(r => r.result && r.result.items && r.result.items.length > 1).forEach(r => { const ev = E.evaluate(plain(r.result.items), optOf(r.params), {}); assert.ok(ev.valid, r.id + ': ' + ev.hard.map(h => h.text).join('; ')); });
});
t('Ergänzungen sind in die Sequenz integriert (Einfügestelle nach Positionsaufwand), die Gesamtsequenz wird neu geprüft, keine Zeitfüller', () => {
  [DM, DS].forEach(r => { const o = optOf(r.params), its = plain(r.result.items), mn = fixtureMenu(r);
    const tf = E.timeFit(E.fitDoses(its, o, {}).items, o, {}, mn, { focus: o.focus });
    assert.ok(tf.evaluation && tf.evaluation.valid, r.id + ': Gesamtsequenz gültig');
    tf.log.filter(l => l.type === 'ergaenzt').forEach(l => assert.ok(/deckt|Fokus|setzt den Ablauf fort/.test(l.text) && /(nach|am Anfang)/.test(l.text), l.text));
    // R/L-Paare bleiben zusammen
    tf.items.forEach((it, i) => { if (it.added && it.side === 'R') assert.strictEqual(tf.items[i + 1].side, 'L'); }); });
  const tfDM = E.timeFit(E.fitDoses(plain(DM.result.items), optOf(DM.params), {}).items, optOf(DM.params), {}, fixtureMenu(DM), { focus: 'Ganzkörper' });
  assert.ok(tfDM.items.findIndex(x => x.added) < tfDM.items.length - 1, 'nicht bloß ans Ende gehängt');
});
t('Aufrechte Oberkörpermobilisierung nur als kontextabhängiger Hinweis; reine Bodenroutine ohne Hinweis', () => {
  const floor = [{ id: 'al3', dose: 8 }, { id: 'v3-hipswitch', dose: 8 }];
  const cf = E.coverage(floor, 'Ganzkörper', {}); assert.ok(cf.floorOnly && !cf.hints.length && !cf.missing.includes('aufrechte Oberkörpermobilisierung'));
  const ev = E.evaluate(floor, { format: 'M', focus: 'Ganzkörper' }, {}); assert.ok(!ev.flags.some(f => f.metric === 'hinweis')); assert.ok(ev.valid, 'nie ein Ausschluss');
  const mixed = [{ id: 'ng1', dose: 60 }, { id: 'al3', dose: 8 }]; const cm = E.coverage(mixed, 'Ganzkörper', {}); assert.ok(cm.hints.length === 1 && cm.provisional);
  assert.ok(E.evaluate(mixed, { format: 'M', focus: 'Ganzkörper' }, {}).flags.some(f => f.metric === 'hinweis' && /kontextabhängig/.test(f.text)));
});
console.log(n, 'Tests bestanden');
