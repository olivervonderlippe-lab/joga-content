// Tests Choreografie-Engine, Kern (P1-d, PR 1)
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LAB=LAB;this.LABE=LABE;', ctx);
const L = ctx.LAB, E = ctx.LABE;
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FEHLER:', name); throw e; } };

t('Stufe A: fachlich bestätigt (schriftlich oder in der App)', () => {
  assert.strictEqual(E.tierOf({ id: 'a-horse' }, {}).tier, 'A');
  assert.strictEqual(E.tierOf({ id: 'ya1' }, { ya1: { status: 'frei', v: L.BY_ID.ya1.v } }).tier, 'A');
  assert.strictEqual(E.tierOf({ id: 'b-llrock', variant: 'hoch' }, {}).tier, 'A');
});
t('Stufe B: quellenbasiert ohne Einzelfreigabe – fehlende Freigabe schließt nicht aus', () => {
  const b = E.tierOf({ id: 'ya1' }, {}); assert.strictEqual(b.tier, 'B'); assert.match(b.reasons[0], /quellenbasiert/);
  assert.strictEqual(E.tierOf({ id: 'b-llrock', variant: 'hoch-auf' }, {}).tier, 'B', 'abgeleitete Variante einer quellenbasierten Bewegung ohne Sperre');
});
t('Stufe C: offen, gesperrt, praktische Prüfung, Korrektur, Pflichtvariante ohne Wahl, offene Annahmen', () => {
  const C = (it, rv) => E.tierOf(it, rv || {}).tier;
  assert.strictEqual(C({ id: 'af9' }), 'C'); assert.strictEqual(C({ id: 'a-pivot' }), 'C'); assert.strictEqual(C({ id: 'a-pivot' }, { 'a-pivot': { practicalOk: true } }), 'A', 'nach praktischer Prüfung');
  assert.strictEqual(C({ id: 'ya1' }, { ya1: { status: 'korrektur', note: 'x' } }), 'C'); assert.strictEqual(C({ id: 'v3-deeplunge' }), 'C'); assert.strictEqual(C({ id: 'v3-deeplunge', variant: 'hoch' }), 'B');
  const open = L.MOVES.find(m => L.isOpen(m) && !m.openQ && m.count !== 'offen'); assert.strictEqual(C({ id: open.id }), 'C');
  assert.strictEqual(C({ id: 'v3-kbk' }), 'C', 'ohne App-Quelle und ohne Bestätigung');
});
t('Kombinationen: A freigegeben, B quellenbasiert, C unvollständig/Kandidat', () => {
  assert.strictEqual(E.comboTier('k-a-welle-ground', {}, {}).tier, 'A'); assert.strictEqual(E.comboTier('k-sun-a', {}, {}).tier, 'B');
  assert.strictEqual(E.comboTier('k-pendel', {}, {}).tier, 'C'); assert.strictEqual(E.comboTier('k-sun-b', {}, {}).tier, 'C');
});
t('Bausteine je Format: keine Stufe C, Format/Dosis passend, Teilsequenzen technisch gültig mit Ein- und Ausstieg', () => {
  ['F', 'M', 'S'].forEach(f => { const b = E.blocks({ format: f, level: 3 });
    assert.ok(b.moves.length > 20, f); b.moves.forEach(x => { assert.notStrictEqual(x.tier, 'C'); assert.ok(L.effItem(x.items[0], {}).fmt.includes(f), x.key); assert.ok(x.entry.state && x.exit.state); });
    b.seqs.forEach(x => { assert.ok(x.items.length >= 2); assert.ok(x.entry.pos && x.exit.pos); assert.ok(!L.validate(x.items, { format: f, realtime: true, level: 3, oneSide: x.mirrorable }, {}).issues.some(i => i.status === 'nicht zulässig'), x.key); }); });
  const F = E.blocks({ format: 'F', level: 3 }); assert.ok(F.seqs.some(s => s.combo === 'k-a-welle-ground' && s.whole)); assert.ok(F.seqs.some(s => s.combo === 'k-b-warrior' && !s.whole));
  assert.ok(!F.seqs.some(s => s.combo === 'k-pendel'), 'unvollständige Kombination liefert keine Teilsequenz');
  assert.ok(!F.moves.some(m => m.key === 'af9' || m.key === 'a-pivot'));
});
t('Anschluss: exakte Zustände, kein Weg = nicht anschlussfähig, umständliche Übergänge im Mini Flow blockiert', () => {
  const c = E.compat([{ id: 'v3-chaturanga', variant: 'voll' }], [{ id: 'r001-8' }], { format: 'F' }, {}); assert.ok(c.ok); assert.strictEqual(c.steps.length, 1);
  const k = E.compat([{ id: 'v3-chaturanga', variant: 'knie' }], [{ id: 'v3-cobra' }], { format: 'F' }, {}); assert.strictEqual(JSON.stringify(k.route), '["KP","BA"]');
  const nx = E.next([{ id: 'v3-fold' }], { format: 'F', level: 3 }, {}); assert.ok(nx.length > 5); assert.ok(nx.every(x => x.c.ok && x.b.tier !== 'C'));
});
t('Seitenstrategien: Spiegeln, neutrale Mitte als Option, Pivot nur nach praktischer Prüfung', () => {
  assert.strictEqual(E.mirror([{ id: 'ya4', side: 'R' }, { id: 'ya1' }]).map(x => x.side || '-').join(), 'L,-');
  const o = E.switchOptions([{ id: 'ya4', side: 'R' }], [{ id: 'ya4', side: 'L' }], { format: 'F' }, {}); const types = o.map(x => x.type);
  assert.ok(types.includes('mitte')); assert.ok(!types.includes('pivot'));
  assert.ok(E.switchOptions([{ id: 'ya4', side: 'R' }], [{ id: 'ya4', side: 'L' }], { format: 'F' }, { 'a-pivot': { practicalOk: true } }).some(x => x.type === 'pivot'));
});
t('Harte Regeln blockieren: gesperrt, Pflichtvariante, Seitenfehler, Format', () => {
  assert.ok(!E.evaluate([{ id: 'ya1' }, { id: 'af9' }], { format: 'F' }, {}).valid);
  assert.ok(E.evaluate([{ id: 'v3-fold' }, { id: 'v3-deeplunge', side: 'R' }], { format: 'F' }, {}).hard.some(h => h.rule === 'variante' || h.rule === 'gesperrt-offen'));
  assert.ok(E.evaluate([{ id: 'ya4', side: 'R' }, { id: 'ya1' }], { format: 'F' }, {}).hard.some(h => h.rule === 'seite'));
  assert.ok(E.evaluate([{ id: 'ya4', side: 'R' }, { id: 'ya1' }], { format: 'F' }, {}, { oneSided: true }).valid, 'bewusst einseitig per Briefing');
  assert.ok(E.evaluate([{ id: 'a-bodywave', variant: 'knie' }], { format: 'S' }, {}).hard.some(h => h.rule === 'format'));
});
t('Richtwerte blockieren nie und sind begründbar', () => {
  const st = E.evaluate([{ id: 'ya15', dose: 15 }, { id: 'v3-chair', dose: 15 }, { id: 'v3-fold', dose: 15 }], { format: 'F', targetSec: 60 }, {}, { justify: { holds: 'bewusst langsamer Flow' } });
  assert.ok(st.valid); assert.ok(st.flags.some(f => f.metric === 'holds' && f.justified)); assert.ok(st.flags.some(f => f.metric === 'dynShare'));
  const w = E.evaluate(L.comboItems(L.BY_COMBO['k-a-welle-ground']).items, { format: 'F', targetSec: 50 }, {}, { referenceVariation: true, justify: { holds: 'bestätigte Referenz' } });
  assert.ok(w.valid); assert.ok(w.flags.every(f => f.metric !== 'holds' || f.justified));
});
t('Eigenständigkeit: nahezu unveränderte Referenz wird erkannt, Referenzvariation ausdrücklich möglich', () => {
  const items = L.comboItems(L.BY_COMBO['k-b-twistkette']).items;
  const e = E.evaluate(items, { format: 'F' }, {}); assert.ok(e.flags.some(f => f.metric === 'eigenstaendigkeit')); assert.ok(e.valid, 'Richtwert, kein Ausschluss');
  assert.ok(!E.evaluate(items, { format: 'F' }, {}, { referenceVariation: true }).flags.some(f => f.metric === 'eigenstaendigkeit'));
  const own = E.evaluate([{ id: 'a-horse' }, { id: 'b-cossackshift' }, { id: 'a-horse' }, { id: 'v3-fold' }, { id: 'a-walkout', variant: 'plank' }, { id: 'a-plankwave', variant: 'float' }], { format: 'F', targetSec: 60 }, {});
  assert.ok(own.valid); assert.ok(own.quality.originality.share <= 0.5); assert.ok(own.quality.motifs.length >= 2);
});
t('Formatlogik: Daily Moves mit optionalen Pausen in der Trainingsdauer; Trainings- und Videodauer getrennt', () => {
  const a = E.evaluate([{ id: 'b-qisquat', variant: 'oeffnung' }, { id: 'a-rolldown' }], { format: 'M', restSec: 10 }, {});
  const b = E.evaluate([{ id: 'b-qisquat', variant: 'oeffnung' }, { id: 'a-rolldown' }], { format: 'M' }, {});
  assert.strictEqual(a.quality.trainSec - b.quality.trainSec, 10); assert.ok('videoSec' in a.quality);
  assert.strictEqual(E.RULES.F.corridor, 0.08); assert.strictEqual(E.RULES.S.corridor, 0.15);
});
t('Durchgang nach Funktion: einzelne kurze Position zwischen Bewegungen ja, Kette kurzer Haltungen nein', () => {
  const dyn = { id: 'b-squatwaves', variant: 'wave' };
  const one = E.evaluate([dyn, { id: 'v3-fold', dose: 3 }, dyn], { format: 'F' }, {});
  assert.strictEqual(one.quality.kinds.join(), 'dyn,passage,dyn');
  const chain = E.evaluate([dyn, { id: 'v3-fold', dose: 3 }, { id: 'v3-halflift', dose: 3 }, dyn], { format: 'F' }, {});
  assert.strictEqual(chain.quality.kinds.join(), 'dyn,hold,hold,dyn');
  const statics = E.evaluate(L.comboItems(L.BY_COMBO['k-a-welle-ground']).items, { format: 'F' }, {}, { referenceVariation: true });
  assert.strictEqual(statics.quality.passages, 0, 'Kette kurzer Haltungen zählt nicht als dynamischer Fluss');
  assert.ok(statics.valid, 'Richtwert, kein Ausschluss');
  const held = E.evaluate([dyn, { id: 'v3-fold', breaths: 3 }, dyn], { format: 'F' }, {});
  assert.strictEqual(held.quality.kinds[1], 'hold', 'bewusst gehalten');
});
t('Unklare Seitenangabe: B nur bei technisch eindeutigem Ablauf, C bei technischer Wirkung', () => {
  const b = E.tierOf({ id: 'st8' }, {}); assert.strictEqual(b.tier, 'B'); assert.ok(b.flags.some(f => /technisch eindeutig/.test(f)));
  assert.ok(E.sideImpact({ ...L.BY_ID['st8'], endState: 'W2-R', state: 'S9' }).length > 0);
  assert.ok(E.sideImpact({ ...L.BY_ID['st8'], out: ['ST'] }).includes('Anschluss in andere Position'));
});
t('Neutrale Mitte: vollständige Zustandsprüfung der Gesamtfolge', () => {
  const o = E.switchOptions([{ id: 'ya4', side: 'R' }], [{ id: 'ya4', side: 'L' }], { format: 'F' }, {});
  o.filter(x => x.type === 'mitte').forEach(x => { const v = L.validate([{ id: 'ya4', side: 'R' }, x.insert[0], { id: 'ya4', side: 'L' }], { format: 'F', realtime: true, level: 3, oneSide: true }, {});
    assert.ok(!v.issues.some(i => i.status === 'nicht zulässig') && v.trans.every(t => t.route), x.text); });
  assert.ok(!o.some(x => x.text === 'über Forward Fold') || L.eff('v3-fold', {}).fmt.includes('F'));
});
t('Bestehender Generator unverändert: Engine wird in lab_gen nicht verwendet', () => {
  assert.ok(!/LABE\./.test(fs.readFileSync('src/lab_gen.jsx', 'utf8')));
});
console.log(n, 'Tests bestanden');
