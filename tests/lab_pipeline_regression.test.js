// Regressionstests auf Basis der vier echten KI-Läufe vom 04.12. (Export aus Preview #31)
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LAB=LAB;this.LABE=LABE;', ctx);
const L = ctx.LAB, E = ctx.LABE;
const RUNS = JSON.parse(fs.readFileSync('tests/fixtures/pipeline_runs_2026-12-04.json', 'utf8')).runs;
const byFmt = (f, mode) => RUNS.find(r => r.params.format === f && (mode == null || !!r.params.surprise === mode));
const MF = byFmt('F'), DM = byFmt('M', false), DS = byFmt('S'), SUR = byFmt('M', true);
const optOf = (p) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: p.format === 'F' ? p.videoSec : p.exerciseSec, restSec: 0 });
// KI-Entwurf: expandierte Schritte mit der Dosis, die die KI angegeben hat
const kiItems = (r) => r.result.items.map((x, i) => { const st = r.result.choreo.steps[i]; const it = { id: x.id }; if (x.variant) it.variant = x.variant; if (x.side) it.side = x.side; if (st && st.dose != null) it.dose = st.dose; if (st) it.fn = st.function; return it; });
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FEHLER:', name); throw e; } };

t('Fixture: vier Läufe, je Schritt genau ein Bewegungsschritt (keine Teilsequenzen, keine Reparaturen)', () => {
  assert.strictEqual(RUNS.length, 4); RUNS.forEach(r => assert.strictEqual(r.result.items.length, r.result.choreo.steps.length));
});
t('2.1 Gesperrte Float-Variante und ihre Kombination sind Stufe C und nicht mehr im Menü', () => {
  assert.ok(MF.menu.entries.some(e => e.key === 'b-llrock#hoch-auf'), 'Fixture enthielt die Variante');
  assert.strictEqual(E.tierOf({ id: 'b-llrock', variant: 'hoch-auf' }, {}).tier, 'C');
  assert.strictEqual(E.comboTier('k-b-traveling-float-auf', {}, {}).tier, 'C');
  RUNS.forEach(r => { const mn = E.menu(r.leit, optOf(r.params), {}, {}, r.id);
    assert.ok(mn.entries.every(e => e.tier !== 'C'));
    assert.ok(!mn.entries.some(e => e.key === 'b-llrock#hoch-auf' || e.combo === 'k-b-traveling-float-auf'));
    mn.entries.filter(e => e.kind === 'seq').forEach(e => e.items.forEach(it => assert.notStrictEqual(E.tierOf(it, {}).tier, 'C', e.key + ': Teilsequenz macht gesperrten Schritt verfügbar'))); });
  assert.ok(E.blocks({ format: 'F', level: 3 }).seqs.every(s => s.items.every(it => !(it.id === 'b-llrock' && it.variant === 'hoch-auf'))));
});
t('2.2 Jede Dosisänderung ist mit Ausgangs-, Endwert, Einheit und Grund dokumentiert', () => {
  RUNS.forEach(r => { const ki = kiItems(r); const f = E.fitDoses(ki, optOf(r.params), {});
    f.items.forEach((it, i) => { if (it.dose !== ki[i].dose) { const c = f.changes.filter(c => c.step === i + 1);
      assert.ok(c.length, r.params.format + ' Schritt ' + (i + 1) + ' ' + it.id + ': Änderung ' + ki[i].dose + '→' + it.dose + ' nicht dokumentiert');
      const last = c[c.length - 1]; assert.strictEqual(last.to, it.dose); assert.strictEqual(c[0].from, ki[i].dose); assert.ok(last.unit && last.reason); } }); });
  const th = E.fitDoses(kiItems(DS), optOf(DS.params), {}).changes.filter(c => /Thread/.test(c.name));
  assert.ok(th.length && th[0].from === 60 && th.every(c => c.unit === 'Sek.'), 'Thread the Needle 60 → … dokumentiert');
  const qi = E.fitDoses(kiItems(SUR), optOf(SUR.params), {}).changes.find(c => c.step === 1);
  assert.ok(qi && qi.from === 10 && qi.unit === 'Wdh.' && /Zieldauer/.test(qi.reason), 'kleiner Qi-Squat 10 → … dokumentiert');
});
t('2.2 Rock and Roll Get-up: genau eine Ausführung, Zeitangabe ist keine Wiederholung', () => {
  const f = E.fitDoses(kiItems(MF), optOf(MF.params), {});
  assert.strictEqual(f.items[0].id, 'a-rockgetup'); assert.ok(f.items[0].once, 'als einmalige Ausführung markiert');
  assert.strictEqual(L.doseFor(L.effItem(f.items[0], {}), 'F').t, 's', 'Mini Flow: Zeit der einen Ausführung');
  const m = E.fitDoses([{ id: 'a-rockgetup', variant: 'haende', dose: 3 }], { format: 'M', targetSec: 60 }, {});
  assert.strictEqual(m.items[0].dose, 1); assert.ok(m.changes.some(c => /Wiederholungen gesperrt/.test(c.reason)));
  assert.ok(E.evaluate([{ id: 'a-rockgetup', variant: 'haende', dose: 3 }], { format: 'M' }, {}).hard.some(h => h.rule === 'rueckweg'), 'mehrere Wdh. bleiben harte Regel');
});
t('2.3 Daily Moves: Seitenwechsel im kurzen Ausfallschritt über den Stand, nicht über den Down Dog', () => {
  const ev = E.evaluate(kiItems(DM), optOf(DM.params), {});
  const k = kiItems(DM).findIndex(x => x.id === 'b-shortrot' && x.side === 'L');
  assert.strictEqual(DM.result.trans[k - 1].route.join(), 'LU,DD,LU', 'Fixture: alter Weg über Down Dog');
  assert.strictEqual(ev.v.trans[k - 1].route.join(), 'LU,ST,LU');
  // Bisheriger Generator unverändert: ohne Option weiterhin der bisherige Weg
  assert.strictEqual(L.validate([{ id: 'b-shortrot', side: 'R' }, { id: 'b-shortrot', side: 'L' }], { format: 'M' }, {}).trans[0].route.join(), 'LU,DD,LU');
  // Mini Flow bleibt beim choreografischen Weg
  assert.strictEqual(E.evaluate([{ id: 'b-shortrot', side: 'R' }, { id: 'b-shortrot', side: 'L' }], { format: 'F' }, {}).v.trans[0].route.join(), 'LU,DD,LU');
});
t('2.3 Funktion laut KI passt nicht zur tatsächlichen Abfolge: wird gemeldet', () => {
  const ev = E.evaluate(kiItems(DM), optOf(DM.params), {});
  const fl = ev.flags.filter(f => f.metric === 'funktion');
  assert.ok(fl.some(f => /Roll Down/.test(f.text) && /Positionswechsel/.test(f.text)), 'Roll Down als Verbindung trotz eingefügtem Übergang');
  assert.ok(fl.some(f => /Roll Down/.test(f.text) && /2×/.test(f.text)), 'Verbindung zweimal wiederholt');
  assert.ok(ev.valid, 'Hinweis, kein Ausschluss');
});
t('2.4 Widerspruch zwischen Wunsch und Vorgaben wird erkannt', () => {
  const c = E.briefConflicts(DS.params);
  assert.ok(c.some(x => /Morgen/.test(x)) && c.some(x => /Dynamik/.test(x)), c.join(' | '));
  [MF, DM, SUR].forEach(r => assert.strictEqual(E.briefConflicts(r.params).length, 0, r.params.format));
  assert.ok(E.briefConflicts({ format: 'F', videoSec: 60, wish: 'ein Flow von 3 Minuten' }).some(x => /3 Min/.test(x)));
});
t('2.6 Formatbereiche der Dauer', () => {
  assert.strictEqual(E.clampDur('F', 10), 30); assert.strictEqual(E.clampDur('F', 150), 120);
  assert.strictEqual(E.clampDur('M', 60), 120); assert.strictEqual(E.clampDur('M', 900), 600);
  assert.strictEqual(E.clampDur('S', 120), 180); assert.strictEqual(E.clampDur('S', 1200), 900);
});
t('Bisherige gültige Ergebnisse bleiben technisch gültig (keine neuen harten Verstöße)', () => {
  RUNS.forEach(r => { const f = E.fitDoses(kiItems(r), optOf(r.params), {}); const ev = E.evaluate(f.items, optOf(r.params), {}, { oneSided: false });
    assert.ok(ev.valid, r.params.format + ': ' + ev.hard.map(h => h.text).join('; ')); });
});
t('Freigaben 04.12. (Abschluss PR #31): fünf Abläufe frei, Sperren bleiben, keine indirekte Freigabe von Einzelbewegungen', () => {
  ['k-flowlink', 'k-flowlink-flight', 'k-sun-b-ground', 'k-sun-b-flight', 'k-sun-a-atem'].forEach(id => { const t = E.comboTier(id, {}, {}); assert.strictEqual(t.tier, 'A', id);
    t.v.items.forEach(it => assert.notStrictEqual(E.tierOf(it, {}).tier, 'A', id + ': Einzelbewegung ' + it.id + ' darf nicht über den Ablauf frei werden')); });
  ['k-pendel-dyn', 'k-pendel-ground', 'k-b-traveling-float-auf'].forEach(id => assert.strictEqual(E.comboTier(id, {}, {}).tier, 'C', id));
  // 04.12. (PR #32): Sonnengruß B Ground leicht mit Baby-Kobra in allen drei Durchgängen
  const leicht = L.comboItems(L.BY_COMBO['k-sun-b-ground-leicht']).items;
  assert.strictEqual(leicht.filter(x => x.id === 'lab-babykobra').length, 3); assert.ok(!leicht.some(x => x.id === 'v3-cobra'));
  ['k-flowlink-baby', 'k-sun-b-ground-leicht'].forEach(id => { assert.strictEqual(E.comboTier(id, {}, {}).tier, 'A', id); assert.ok(E.evaluate(L.comboItems(L.BY_COMBO[id]).items, { format: 'F' }, {}, { referenceVariation: true }).valid, id); });
  assert.strictEqual(E.tierOf({ id: 'v3-chair', variant: 'tief' }, {}).tier, 'C'); assert.strictEqual(E.tierOf({ id: 'a-pivot' }, {}).tier, 'C');
  L.LIB.approvals.filter(a => a.key.startsWith('combo:')).forEach(a => assert.ok(!L.dataApproval(a.key).stale, a.key + ' Fingerabdruck aktuell'));
});
t('PR 3: Review erhält für alle vier Läufe die vollständige tatsächliche Sequenz; Sprachfunde der Läufe werden erkannt', () => {
  RUNS.forEach(r => { const o = optOf(r.params); const f = E.fitDoses(kiItems(r), o, {}); const ev = E.evaluate(f.items, o, {}); const tx = E.reviewText(f.items, ev, o, {});
    assert.strictEqual(tx.sequence.split('\n').filter(l => /^\d+\. /.test(l)).length, f.items.length, r.params.format);
    assert.ok(tx.criteria === E.CRITERIA[r.params.format].join('; ')); });
  assert.ok(E.languageCheck([['Leitidee', DM.leit.idea + ' ' + DM.leit.principle]]).some(x => /unkontrolliert/.test(x)), 'Daily-Moves-Leitidee „unkontrolliert“');
  assert.ok(E.languageCheck(DM.result.choreo.steps.map(s => ['Schritt', s.why])).some(x => /wackel|unkontrolliert/.test(x)));
});
t('PR 3: Menüs der vier Leitideen ohne Übergewicht von Stufe A und höchstens eine Variante je Bewegung ohne Begründung', () => {
  RUNS.forEach(r => { const mn = E.menu(r.leit, optOf(r.params), {}, {}, r.id); const mv = mn.entries.filter(e => e.kind === 'move');
    const ids = {}; mv.forEach(e => { (ids[e.items[0].id] = ids[e.items[0].id] || []).push(e); });
    Object.values(ids).forEach(x => assert.ok(x.length === 1 || x.slice(1).every(e => e.extra), r.params.format + ': ' + x.map(e => e.key).join()));
    const old = r.menu.entries.filter(e => e.kind === 'move'); const shareOld = old.filter(e => e.tier === 'A').length / old.length, shareNew = mv.filter(e => e.tier === 'A').length / mv.length;
    assert.ok(shareNew <= shareOld + 0.05, r.params.format + ': A-Anteil ' + Math.round(shareOld * 100) + ' → ' + Math.round(shareNew * 100) + ' %'); });
});
console.log(n, 'Tests bestanden');
