// Regressionstests mit den echten KI-Läufen aus PR #32 (Export 04.12., 18:17)
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LAB=LAB;this.LABE=LABE;', ctx);
const L = ctx.LAB, E = ctx.LABE;
const RUNS = Object.fromEntries(JSON.parse(fs.readFileSync('tests/fixtures/pipeline_runs_2026-12-04_pr32.json', 'utf8')).runs.map(r => [r.id, r]));
const MF = RUNS['lp-vougpvs'], DM = RUNS['lp-e9duhga'], DS = RUNS['lp-59p5y8i'], SUR = RUNS['lp-1cohh72'];
const optOf = (p, rest) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: p.format === 'F' ? p.videoSec : p.exerciseSec, restSec: rest || 0 });
// Menü aus dem Export rekonstruieren (Codes → Bausteine der Engine)
function fixtureMenu(r) {
  const B = E.blocks({ format: r.params.format, level: 3 }); const seqByKey = {}; B.seqs.forEach(b => { seqByKey[b.key] = b; });
  const entries = r.menu.entries.map(e => { if (e.kind === 'seq') return seqByKey[e.key] ? { ...seqByKey[e.key], code: e.code } : null;
    const [id, variant] = e.key.split('#'); const it = variant ? { id, variant } : { id }; const m = L.effItem(it, {});
    return { kind: 'move', key: e.key, code: e.code, name: e.name, items: [it], entry: { pos: m.pos }, exit: { pos: L.endPos(m) }, mirrorable: false }; }).filter(Boolean);
  return { entries, format: r.params.format };
}
const plain = (items) => items.map(x => { const o = { id: x.id }; ['variant', 'side', 'dose', 'once', 'breaths', 'phase'].forEach(k => { if (x[k] != null) o[k] = x[k]; }); return o; });
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FEHLER:', name); throw e; } };

t('2.1 Ursache bestätigt: restSec 295 der KI wurde je Pause gerechnet (6 × 295 = 1770 Sek.)', () => {
  const rv = DM.revision; assert.strictEqual(rv.choreo.restSec, 295);
  assert.strictEqual(rv.exerciseSec, 220); assert.strictEqual(rv.quality.trainSec, 1990);
  assert.strictEqual(rv.quality.trainSec - rv.exerciseSec, 295 * (rv.items.length - 1));
});
t('2.1 Korrigiert: restSec ohne markierte Pause wird nicht eingerechnet; alle Zeitwerte aus einer Berechnung', () => {
  const its = plain(DM.revision.items); const rd = E.restDecision(295, its, 'M');
  assert.strictEqual(rd.restSec, 0); assert.strictEqual(rd.fixes[0].kind, 'mehrdeutig');
  const o = optOf(DM.params, rd.restSec), ev = E.evaluate(its, o, {});
  assert.strictEqual(ev.quality.trainSec, ev.v.exerciseSec); assert.strictEqual(ev.v.timeline.reduce((a, z) => a + z.total, 0), ev.v.exerciseSec);
  const tx = E.reviewText(its, ev, o, {}); assert.ok(tx.metrics.includes('Trainingsdauer ' + Math.round(ev.quality.trainSec) + ' Sek.'), 'Review sieht dieselbe Zahl');
  const marked = its.map((x, i) => i === 1 ? { ...x, restAfter: true } : x); const rd2 = E.restDecision(295, marked, 'M');
  assert.strictEqual(rd2.restSec, 20); assert.strictEqual(E.evaluate(marked, { ...o, restSec: 20 }, {}).quality.restSec, 20, 'eine markierte Pause, begrenzt auf 20 Sek.');
});
t('2.2 Upward Salute: rounds 15 bei Einzelbewegung wird transparent als dose 15 übernommen', () => {
  const mn = fixtureMenu(SUR), steps = SUR.revision.choreo.steps;
  assert.strictEqual(JSON.stringify(steps.map(s => [s.code, s.dose == null ? null : s.dose, s.rounds == null ? null : s.rounds])), JSON.stringify([['M22', 60, null], ['M15', null, 15], ['M6', null, 6]]));
  assert.strictEqual(SUR.revision.items[1].dose, 12, 'Fixture: früher stillschweigend Standard 12');
  const nz = E.normalizeSteps(steps, mn, {});
  assert.strictEqual(nz.steps[1].dose, 15); assert.strictEqual(nz.steps[1].rounds, null); assert.strictEqual(nz.steps[2].dose, 6);
  assert.ok(nz.fixes.filter(f => f.kind === 'korrigiert').length === 2 && nz.fixes.every(f => /rounds gilt nur für Teilsequenzen/.test(f.text)));
  const ex = E.expand(nz.steps, mn, {}); const f = E.fitDoses(ex.items, optOf(SUR.params), {});
  f.items.forEach((it, i) => { if (it.dose !== ex.items[i].dose) assert.ok(f.changes.some(c => c.step === i + 1), 'Änderung dokumentiert: ' + it.id); });
});
t('2.3 Wunsch: Mini-Flow-Wunsch bei Daily Moves und Daily Stretch wird als Widerspruch erkannt', () => {
  assert.strictEqual(DM.params.wish, MF.params.wish); assert.strictEqual(DS.params.wish, MF.params.wish);
  [DM, DS].forEach(r => assert.ok(E.briefConflicts(r.params).some(c => /anderes Format \(Mini Flow\)/.test(c)), r.params.format));
  assert.strictEqual(E.briefConflicts(MF.params).length, 0);
});
t('2.4 Diagonales Reichen ohne side: Dosis eindeutig je Seite; Videoplanung mit brauchbaren Clips', () => {
  const it = DM.result.items.find(x => x.id === 'b-diagreach') || SUR.revision.items.find(x => x.id === 'b-diagreach');
  assert.strictEqual(it.side, undefined); assert.ok(/je Seite \(im Wechsel/.test(E.doseWords(it, L.effItem(it, {}), 'M')));
  [DM, DS].forEach(r => { const its = plain(r.result.items); const vp = E.planVideo(its, { ...optOf(r.params), videoTarget: r.params.videoSec });
    assert.ok(vp.items.every(x => x.clip === 0 || (x.clip >= 3 && x.clip <= 8))); const v = E.evaluate(vp.items, optOf(r.params), {}).v;
    assert.ok(v.videoSec > r.result.videoSec || Math.abs(v.videoSec - r.params.videoSec) <= 8, r.params.format + ': Video ' + r.result.videoSec + ' → ' + v.videoSec + ' (Wunsch ' + r.params.videoSec + ')'); });
});
t('3.1 Surprise Me: Revision außerhalb des Zeitkorridors ersetzt das passende Original nicht', () => {
  assert.strictEqual(SUR.selection.pick, 'revision', 'Fixture: früher Revision wegen 2,9 statt 2,8');
  const o = optOf(SUR.params), evO = E.evaluate(plain(SUR.draft.items), o, {}), evR = E.evaluate(plain(SUR.revision.items), o, {});
  assert.strictEqual(E.violations(evO).length, 0); assert.ok(E.violations(evR).some(v => /Zeitkorridor/.test(v)), Math.round(evR.quality.trainSec) + ' Sek.');
  const pick = E.pickBetter({ valid: evO.valid, hard: 0, violations: E.violations(evO), score: E.reviewScore(SUR.review), high: 0, flags: 0, dev: Math.abs(evO.quality.dev) },
    { valid: evR.valid, hard: 0, violations: E.violations(evR), score: E.reviewScore(SUR.review2), high: 0, flags: 0, dev: Math.abs(evR.quality.dev) });
  assert.strictEqual(pick.pick, 'original'); assert.ok(/Vorgaben/.test(pick.why));
});
t('3.1 Alle vier Läufe: nur geringfügig bessere Revisionen gewinnen nicht mehr', () => {
  [MF, DM, DS, SUR].forEach(r => { const so = E.reviewScore(r.review), sr = E.reviewScore(r.review2);
    if (r.review2 && sr < so + 0.5) { const p = E.pickBetter({ valid: true, violations: [], score: so, high: 0, flags: 0, dev: 0 }, { valid: true, violations: [], score: sr, high: 0, flags: 0, dev: 0 }); assert.strictEqual(p.pick, 'original', r.id); } });
});
t('3.2 Daily Stretch: Kritik mit erfundenem Format-Maximum und Dynamikanteil wird verworfen, rechts/links zählt als eine Übung', () => {
  const rv = E.screenWeaknesses(JSON.parse(JSON.stringify(DS.review)), 'S');
  const dropped = rv.weaknesses.filter(w => w.dropped); assert.strictEqual(dropped.length, 2, dropped.map(w => w.issue).join(' | '));
  assert.ok(dropped.some(w => /Format-Maximum/.test(w.issue)) && dropped.some(w => /Dynamischer Anteil/.test(w.issue)));
  assert.ok(rv.weaknesses.some(w => !w.dropped && /Übergang/.test(w.issue)), 'berechtigte Kritik bleibt');
  const its = plain(DS.result.items); assert.ok(E.exerciseGroups(its) < its.length);
  const tx = E.reviewText(its, E.evaluate(its, optOf(DS.params), {}), optOf(DS.params), {}); assert.ok(!/dynamischer Anteil/.test(tx.metrics) && /rechts\/links/.test(tx.metrics));
});
t('3.3 Revisionsbedarf: die Läufe hätten nur bei korrigierbarer schwerer Schwäche eine Revision ausgelöst', () => {
  [MF, DM, DS, SUR].forEach(r => { const rv = E.screenWeaknesses(JSON.parse(JSON.stringify(r.review)), r.params.format);
    const need = E.revisionNeed({ ...rv, assessment: rv.assessment || 'korrigierbar' }); const hi = rv.weaknesses.filter(w => !w.dropped && w.severity === 'hoch').length;
    assert.strictEqual(need.revise, hi > 0, r.id + ': ' + need.why); });
});
t('Alle vier finalen Sequenzen bleiben unter der neuen Engine technisch gültig', () => {
  [MF, DM, DS, SUR].forEach(r => { const ev = E.evaluate(plain(r.result.items), optOf(r.params), {}); assert.ok(ev.valid, r.id + ': ' + ev.hard.map(h => h.text).join('; ')); });
});
console.log(n, 'Tests bestanden');
