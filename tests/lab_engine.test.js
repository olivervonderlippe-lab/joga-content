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
  assert.strictEqual(E.tierOf({ id: 'b-llrock', variant: 'hoch-auf' }, {}).tier, 'C', 'abgeleitete, nicht freigegebene Variante erbt nicht die Quelle der Bewegung');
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
  const a = E.evaluate([{ id: 'b-qisquat', variant: 'oeffnung', restAfter: true }, { id: 'a-rolldown' }], { format: 'M', restSec: 10 }, {});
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
// ---------- PR 2: Menü, Expansion, Reparatur ----------
const LEIT = { families: ['Squat Flow', 'Floor Flow'], planes: ['Hocke', 'Boden'], principle: 'Pendel', motif: 'ROCK & ROLL', structure: 'hin und her' };
t('Menü: kontextbezogen, reproduzierbar per Seed, keine Stufe C, Vielfalt und keine fast gleichen Teilsequenzen', () => {
  const o = { format: 'F', level: 3 };
  const a = E.menu(LEIT, o, {}, {}, 's1'), a2 = E.menu(LEIT, o, {}, {}, 's1'), b = E.menu(LEIT, o, {}, {}, 's2');
  assert.strictEqual(a.entries.map(e => e.key).join(), a2.entries.map(e => e.key).join(), 'gleicher Seed → gleiches Menü');
  assert.notStrictEqual(a.entries.map(e => e.key).join(), b.entries.map(e => e.key).join(), 'neuer Seed → andere Auswahl');
  assert.ok(a.entries.every(e => e.tier !== 'C'));
  assert.ok(a.log.families >= 6, 'mehrere Familien'); assert.ok(a.log.wild >= 1, 'Öffnung außerhalb der Wunschfamilien');
  const seqs = a.entries.filter(e => e.kind === 'seq'); assert.ok(seqs.length <= 12 && seqs.length >= 4);
  const perCombo = {}; seqs.forEach(x => perCombo[x.combo] = (perCombo[x.combo] || 0) + 1); assert.ok(Object.values(perCombo).every(n => n <= 2));
  for (let i = 0; i < seqs.length; i++) for (let j = i + 1; j < seqs.length; j++) assert.notStrictEqual(seqs[i].items.map(x => x.id + x.variant).join(), seqs[j].items.map(x => x.id + x.variant).join());
  const wanted = a.entries.filter(e => e.kind === 'move' && !e.wild).filter(e => { const m = L.effItem(e.items[0], {}); return [m.family].concat(m.families || []).some(f => LEIT.families.includes(f)); });
  assert.ok(wanted.length >= 8, 'Wunschfamilien bevorzugt');
  assert.ok(E.menuText(a, o, {}).split('\n').length === a.entries.length);
  const S = E.menu({ families: ['Mobility Flow'], planes: ['Boden'] }, { format: 'S', level: 2 }, {}, {}, 'x');
  assert.ok(S.entries.filter(e => e.kind === 'move').every(e => L.effItem(e.items[0], {}).fmt.includes('S')));
});
t('Expansion: unbekannte Codes dokumentiert entfernt, Teilsequenz bei Gegenseite gespiegelt', () => {
  const mn = E.menu(LEIT, { format: 'F', level: 3 }, {}, {}, 's1');
  const sided = mn.entries.find(e => e.kind === 'seq' && e.mirrorable);
  const own = sided.items.find(x => x.side).side, other = own === 'R' ? 'L' : 'R';
  const ex = E.expand([{ code: 'X1' }, { code: sided.code, side: other }], mn, {});
  assert.strictEqual(ex.log[0].type, 'entfernt');
  assert.ok(ex.items.filter(x => x.side).every(x => x.side === other));
  assert.strictEqual(ex.items.length, sided.items.length);
});
t('Reparatur: nur ideeerhaltend (Verbindung einfügen, Seitenblock spiegeln), dokumentiert, begrenzt', () => {
  const r = E.repair([{ id: 'ya4', side: 'R' }], { format: 'F' }, {}, null, {});
  assert.ok(r.log.some(l => l.type === 'spiegelung')); assert.strictEqual(r.items.filter(x => x.side === 'L').length, 1); assert.ok(r.evaluation.valid);
  const one = E.repair([{ id: 'ya4', side: 'R' }], { format: 'F' }, {}, null, { oneSided: true }); assert.strictEqual(one.log.length, 0, 'einseitig gebrieft: keine Spiegelung');
  const ok = E.repair([{ id: 'ya1' }, { id: 'v3-fold' }], { format: 'F' }, {}, null, {}); assert.strictEqual(ok.log.length, 0, 'gültige Folge bleibt unverändert');
});
t('Dosisanpassung entfernt keine Bewegungen', () => {
  const its = [{ id: 'b-squatwaves', variant: 'wave', dose: 4 }, { id: 'a-horse', dose: 15 }, { id: 'v3-fold', dose: 8 }, { id: 'ya1', dose: 8 }];
  const f = E.fitDoses(its, { format: 'F', realtime: true, targetSec: 15 }, {});
  assert.strictEqual(f.items.length, its.length); assert.ok(f.notes.some(n => /überschritten/.test(n)));
});
// ---------- PR 3: Menü-Ausgleich, Teilsequenz-Infos, Review, Auswahl ----------
t('Menü: Stufe A und neue Bewegungen nicht übergewichtet, eine Variante je Bewegung (weitere nur mit Begründung)', () => {
  const fams = ['Standing Flow', 'Spinal Flow', 'Vinyasa Flow', 'Floor Flow', 'Squat Flow', 'Mobility Flow', 'Lunge Flow'], pls = E.PLANES;
  const B = E.blocks({ format: 'F', level: 3 }); const poolA = B.moves.filter(b => b.tier === 'A').length / B.moves.length;
  const poolNew = B.moves.filter(b => L.BY_ID[b.items[0].id].lib === 3).length / B.moves.length;
  let a = 0, nw = 0, n = 0;
  for (let i = 0; i < 30; i++) { const mn = E.menu({ families: [fams[i % 7], fams[(i * 3 + 1) % 7]], planes: [pls[i % 5]], principle: 'x' }, { format: 'F', level: 3 }, {}, {}, 's' + i);
    const mv = mn.entries.filter(e => e.kind === 'move'); mv.forEach(e => { n++; if (e.tier === 'A') a++; if (L.BY_ID[e.items[0].id].lib === 3) nw++; });
    const ids = {}; mv.forEach(e => { (ids[e.items[0].id] = ids[e.items[0].id] || []).push(e); });
    Object.values(ids).filter(x => x.length > 1).forEach(x => assert.ok(x.slice(1).every(e => e.extra), 'zweite Variante ohne Begründung: ' + x[1].key)); }
  assert.ok(a / n - poolA < 0.1, 'Stufe A im Menü ' + Math.round(a / n * 100) + ' % vs Pool ' + Math.round(poolA * 100) + ' %');
  assert.ok(nw / n - poolNew < 0.1, 'neue Bewegungen im Menü ' + Math.round(nw / n * 100) + ' % vs Pool ' + Math.round(poolNew * 100) + ' %');
  const v = E.menu({ families: ['Vinyasa Flow', 'Standing Flow'], planes: ['Stand', 'Stütz'], principle: 'Welle mit Variation', structure: 'wiederholt und variiert' }, { format: 'F', level: 3 }, {}, {}, 's1');
  assert.ok(v.log.extraVariants.length >= 1 && v.log.extraVariants.every(x => /:/.test(x)), 'Variation in der Leitidee erlaubt begründete Zusatzvarianten');
  const u = E.menu(LEIT, { format: 'F', level: 3, usage: { 'a-walkout': 10, 'a-plankwave': 10 } }, {}, {}, 's1');
  assert.ok(u.entries.filter(e => ['a-walkout', 'a-plankwave'].includes(e.items[0].id)).length <= E.menu(LEIT, { format: 'F', level: 3 }, {}, {}, 's1').entries.filter(e => ['a-walkout', 'a-plankwave'].includes(e.items[0].id)).length);
});
t('Teilsequenz-Text: Bewegungen, Zustände, Zwischenzustände, Seiten, Motiv, Besonderheit, Dosierung, Zeit inkl. Übergänge', () => {
  const mn = E.menu(LEIT, { format: 'F', level: 3 }, {}, {}, 's1'); const sq = mn.entries.find(e => e.kind === 'seq' && e.items.length >= 3);
  const tx = E.seqText(sq, 'F', {});
  ['Ablauf: 1.', 'Einstieg', 'Ausstieg', 'Zwischenzustände', 'Seiten:', 'Motiv', 'Besonderheit', 'Dosierung:', 'inkl.', 'Übergänge'].forEach(k => assert.ok(tx.includes(k), k + ' fehlt: ' + tx));
  const ex = E.expand([{ code: sq.code, rounds: 2 }], mn, {}); assert.strictEqual(ex.items.length, sq.items.length * (E.repeatable(sq, { format: 'F' }, {}).ok ? 2 : 1), 'rounds nur bei zulässiger Wiederholung');
});
t('Review-Text beschreibt die tatsächliche Sequenz: Dosis mit Einheit, einmalige Ausführung, Übergänge, Messwerte, formatspezifische Kriterien', () => {
  const items = [{ id: 'a-rockgetup', variant: 'haende', dose: 5, once: true }, { id: 'b-shortrot', side: 'R', dose: 5 }, { id: 'b-shortrot', side: 'L', dose: 5 }];
  const ev = E.evaluate(items, { format: 'M', targetSec: 120 }, {}); const tx = E.reviewText(items, ev, { format: 'M', targetSec: 120 }, {});
  assert.ok(/1× \(eine Ausführung/.test(tx.sequence)); assert.ok(/5 Wdh\. rechts/.test(tx.sequence)); assert.ok(/↳ Seitenwechsel/.test(tx.sequence));
  assert.ok(/Trainingsdauer/.test(tx.metrics)); assert.ok(/Alltagsnutzen/.test(tx.criteria) && !/Motiv/.test(tx.criteria), 'Daily Moves nicht nach Choreografie bewertet');
  assert.ok(/Motiv/.test(E.CRITERIA.F.join()) && /Haltezeiten/.test(E.CRITERIA.S.join()));
});
t('Sprachprüfung findet unkontrolliert, wackelig und unbelegte Wirkungen', () => {
  const f = E.languageCheck([['A', 'Die Bewegung beginnt klein und unkontrolliert, absichtlich wackelig'], ['B', 'dekomprimiert die LWS'], ['C', 'locker und spielerisch']]);
  assert.strictEqual(f.length, 2); assert.ok(/unkontrolliert/.test(f[0]) && /wackel/.test(f[0]) && /dekompri/.test(f[1]));
});
t('Auswahl: Gültigkeit, dann Vorgaben, dann Qualität mit deutlichem Abstand', () => {
  assert.strictEqual(E.pickBetter({ valid: true, score: 3 }, { valid: false, score: 5 }).pick, 'original');
  assert.strictEqual(E.pickBetter({ valid: true, score: 3 }, { valid: true, score: 3.5 }).pick, 'revision');
  assert.strictEqual(E.pickBetter({ valid: true, score: 3 }, { valid: true, score: 3.2 }).pick, 'original', 'geringfügig besser reicht nicht');
  assert.strictEqual(E.pickBetter({ valid: true, score: 3, high: 1 }, { valid: true, score: 3.2, high: 0 }).pick, 'revision', 'behebt schwere Schwäche');
  assert.strictEqual(E.pickBetter({ valid: true, score: 2.8, violations: [] }, { valid: true, score: 3.9, violations: ['Zeitkorridor'] }).pick, 'original', 'neue Vorgabenverletzung');
  assert.strictEqual(E.pickBetter({ valid: true, score: 3.5, violations: ['Zeitkorridor'] }, { valid: true, score: 3.0, violations: [] }).pick, 'revision');
  assert.strictEqual(E.pickBetter({ valid: false, hard: 2 }, { valid: true, score: 2 }).pick, 'revision');
  assert.strictEqual(E.pickBetter({ valid: true, score: 4 }, { valid: true }).pick, 'original', 'Revision ohne Review gewinnt nicht');
  assert.strictEqual(E.reviewScore({ criteria: [{ score: 2 }, { score: 3 }, { score: 4 }] }), 3);
  assert.strictEqual(E.readiness(true, [], { criteria: [{ score: 2 }, { score: 3 }], weaknesses: [] }).level, 'schwach');
  assert.strictEqual(E.readiness(true, ['Zeitkorridor'], { criteria: [{ score: 5 }] }).level, 'vorgaben');
});
t('Revision nur bei Bedarf; formatfremde Kritik wird verworfen', () => {
  assert.strictEqual(E.revisionNeed({ assessment: 'tragfähig', weaknesses: [{ severity: 'hoch' }] }).revise, false);
  assert.strictEqual(E.revisionNeed({ assessment: 'korrigierbar', weaknesses: [{ severity: 'mittel' }] }).revise, false);
  assert.strictEqual(E.revisionNeed({ assessment: 'korrigierbar', weaknesses: [{ severity: 'hoch', correctable: true }] }).revise, true);
  assert.strictEqual(E.revisionNeed({ assessment: 'ungeeignet', weaknesses: [] }).revise, true);
  const rv = E.screenWeaknesses({ weaknesses: [{ issue: 'Zu viele gehaltene Einheiten, dynamischer Anteil nur 14 %', fix: 'mehr Dynamik', severity: 'hoch', correctable: true }, { issue: 'Reihenfolge springt zwischen Boden und Stand', fix: 'gruppieren', severity: 'mittel' }] }, 'S');
  assert.ok(rv.weaknesses[0].dropped && !rv.weaknesses[1].dropped);
  assert.strictEqual(E.revisionNeed({ ...rv, assessment: 'korrigierbar' }).revise, false);
});
t('Leere oder einschrittige Sequenz ist ungültig', () => {
  assert.ok(!E.evaluate([], { format: 'F' }, {}).valid); assert.ok(!E.evaluate([{ id: 'ya1' }], { format: 'F' }, {}).valid);
});
t('Wiederholung ganzer Teilsequenzen nur bei passendem Rückweg und fachlich sinnvoll', () => {
  const mn = E.menu({ families: ['Vinyasa Flow', 'Standing Flow'], planes: ['Stand', 'Stütz'], principle: 'Welle', motif: 'WAVE' }, { format: 'F', level: 3 }, {}, {}, 's1');
  const seqs = mn.entries.filter(e => e.kind === 'seq'); const ok = seqs.filter(e => E.repeatable(e, { format: 'F' }, {}).ok), no = seqs.filter(e => !E.repeatable(e, { format: 'F' }, {}).ok);
  assert.ok(ok.length && no.length);
  ok.forEach(e => { const c = E.compat([e.items[e.items.length - 1]], [e.items[0]], { format: 'F' }, {}); assert.ok(c.ok && c.steps.length <= 1 && !c.awkward, e.key); });
  const ex = E.expand([{ code: no[0].code, rounds: 3 }], mn, {}); assert.strictEqual(ex.items.length, no[0].items.length); assert.strictEqual(ex.log[0].type, 'wiederholung');
  const ex2 = E.expand([{ code: ok[0].code, rounds: 2 }], mn, {}); assert.strictEqual(ex2.items.length, ok[0].items.length * 2);
  assert.ok(/nicht wiederholbar|wiederholbar/.test(E.seqText(no[0], 'F', {})));
  const rg = { kind: 'seq', items: [{ id: 'a-rockgetup', variant: 'haende' }, { id: 'a-rolldown' }], entry: { pos: 'SI' }, exit: { pos: 'ST' } };
  assert.ok(!E.repeatable(rg, { format: 'F' }, {}).ok, 'gesperrte Wiederholung im Block');
  const unbal = { kind: 'seq', items: [{ id: 'ya4', side: 'R' }, { id: 'ya4', side: 'L' }, { id: 'ya4', side: 'R' }], entry: { pos: 'LU' }, exit: { pos: 'LU' } };
  assert.ok(!E.repeatable(unbal, { format: 'F' }, {}).ok);
});
t('Nutzungsabwertung verdrängt keine für die Leitidee besonders geeignete Bewegung', () => {
  const leit = { families: ['Vinyasa Flow'], planes: ['Stütz'], principle: 'Welle', motif: 'WAVE' };
  const base = E.menu(leit, { format: 'F', level: 3 }, {}, {}, 's1'), fit = base.entries.filter(e => e.kind === 'move' && !e.wild).slice(0, 5).map(e => e.items[0].id);
  const usage = {}; fit.forEach(id => { usage[id] = 10; });
  const u = E.menu(leit, { format: 'F', level: 3, usage }, {}, {}, 's1');
  fit.forEach(id => { const m = L.BY_ID[id]; const suits = [m.family].concat(m.families || []).includes('Vinyasa Flow') && (E.plane(m.pos) === 'Stütz' || (m.principles || []).includes('WAVE'));
    if (suits) assert.ok(u.entries.some(e => e.items[0].id === id), id + ' trotz Eignung verdrängt'); });
  assert.ok(u.log.usageKept.length > 0);
});
t('Sprachprüfung mit Kontext: Chaos metaphorisch erlaubt, unkontrollierte Ausführung nicht, Verneinung erlaubt', () => {
  const f = E.languageCheck([['a', 'Nach dem Arbeitstag herrscht Chaos im Kopf.'], ['b', 'Locker, aber nicht unkontrolliert ausführen.'], ['c', 'Die Knie pendeln unkontrolliert.'], ['d', 'Vom Wackeln zum Greifen, von Chaos zu Kontrolle in jeder Übung.'], ['e', 'Ohne Heilversprechen.'], ['f', 'Die Brücke dekomprimiert die LWS.']]);
  assert.strictEqual(f.map(x => x[0]).join(), 'c,d,f');
});
t('Zeitmodell: eine Berechnung für Übungszeit, Erholung und Trainingsdauer; Erholung je Pause begrenzt', () => {
  const its = [{ id: 'b-qisquat', variant: 'klein', dose: 8, restAfter: true }, { id: 'b-shortrot', side: 'R', dose: 5 }, { id: 'b-shortrot', side: 'L', dose: 5, restAfter: true }, { id: 'a-rolldown', dose: 2 }];
  const ev = E.evaluate(its, { format: 'M', restSec: 118, targetSec: 180 }, {});
  assert.strictEqual(E.evaluate(its.map(x => ({ ...x, restAfter: false })), { format: 'M', restSec: 20 }, {}).quality.restSec, 0, 'keine Pflichtpause nach jeder Übung');
  assert.strictEqual(E.exerciseGroups(its), 3, 'rechts/links derselben Übung = eine Übung');
  assert.strictEqual(ev.quality.restPer, 20); assert.strictEqual(ev.quality.pauses, 2);
  assert.strictEqual(ev.quality.trainSec, ev.v.exerciseSec + 40); assert.strictEqual(ev.quality.exerciseSec, ev.v.exerciseSec);
  assert.strictEqual(ev.v.timeline.reduce((a, z) => a + z.total, 0), ev.v.exerciseSec);
  const fit = E.fitDoses(its, { format: 'M', restSec: 10, targetSec: 180 }, {}); const ev2 = E.evaluate(fit.items, { format: 'M', restSec: 10, targetSec: 180 }, {});
  assert.ok(Math.abs(ev2.quality.trainSec - 180) <= 180 * 0.2, 'Dosisanpassung berücksichtigt die Erholung: ' + ev2.quality.trainSec);
  assert.strictEqual(E.evaluate(its, { format: 'S', restSec: 30 }, {}).quality.restSec, 0, 'Erholung nur Daily Moves');
});
t('KI-Felder: dose für Einzelbewegungen, rounds für Teilsequenzen; Fehler transparent korrigiert, Mehrdeutiges verworfen', () => {
  const mn = E.menu(LEIT, { format: 'M', level: 3 }, {}, {}, 's1');
  const mv = mn.entries.find(e => e.kind === 'move' && (L.doseFor(L.effItem(e.items[0], {}), 'M') || {}).t === 'w');
  const hold = mn.entries.find(e => e.kind === 'move' && (L.doseFor(L.effItem(e.items[0], {}), 'M') || {}).t === 's');
  const sq = mn.entries.find(e => e.kind === 'seq');
  const n = E.normalizeSteps([{ code: mv.code, rounds: 15, dose: null }, { code: mv.code, rounds: 2, dose: 6 }, hold && { code: hold.code, rounds: 3 }, sq && { code: sq.code, dose: 8, rounds: 9 }, { code: mv.code, dose: 'viele' }].filter(Boolean), mn, {});
  assert.strictEqual(n.steps[0].dose, 15); assert.strictEqual(n.steps[0].rounds, null); assert.ok(/als Wiederholungen/.test(n.fixes[0].text));
  assert.strictEqual(n.steps[1].dose, 6); assert.strictEqual(n.steps[1].rounds, null);
  if (hold) { assert.strictEqual(n.steps[2].dose, null); assert.ok(n.fixes.some(f => f.kind === 'mehrdeutig' && /nicht eindeutig/.test(f.text))); }
  if (sq) { const st = n.steps[hold ? 3 : 2]; assert.strictEqual(st.dose, null); assert.strictEqual(st.rounds, 3); }
  assert.ok(n.fixes.some(f => f.kind === 'mehrdeutig' && /keine Zahl/.test(f.text))); assert.strictEqual(n.steps[n.steps.length - 1].dose, null);
});
t('Abwechselnde Bewegung ohne side: Dosis eindeutig je Seite', () => {
  const m = L.effItem({ id: 'b-diagreach' }, {}); assert.strictEqual(m.side, 'alt');
  assert.ok(/6 Wdh\. je Seite \(im Wechsel/.test(E.doseWords({ id: 'b-diagreach', dose: 6 }, m, 'M')));
  const mn = E.menu({ families: [m.family], planes: [E.plane(m.pos)] }, { format: 'M', level: 3 }, {}, {}, 's1');
  const n = E.normalizeSteps([{ code: (mn.entries.find(e => e.items[0].id === 'b-diagreach') || {}).code || 'X', side: 'R', dose: 6 }], mn, {});
  if (mn.entries.some(e => e.items[0].id === 'b-diagreach')) assert.strictEqual(n.steps[0].side, null);
});
t('Videoplanung Daily Moves/Stretch: Clip-Längen aus Wunschdauer, Trainingsdauer unverändert', () => {
  const its = [{ id: 'b-qisquat', variant: 'klein', dose: 8 }, { id: 'b-shortrot', side: 'R', dose: 5 }, { id: 'b-shortrot', side: 'L', dose: 5 }, { id: 'a-rolldown', dose: 2 }];
  const o = { format: 'M', targetSec: 180 }; const before = E.evaluate(its, o, {});
  const vp = E.planVideo(its, { ...o, videoTarget: 45 }); const after = E.evaluate(vp.items, o, {});
  assert.strictEqual(after.v.exerciseSec, before.v.exerciseSec); assert.ok(after.v.videoSec > before.v.videoSec);
  assert.ok(vp.items.every(x => x.clip === 0 || (x.clip >= 3 && x.clip <= 8)), 'keine unbrauchbar kurzen oder künstlich langen Clips');
  assert.ok(/Trainingsdauer bleibt unverändert/.test(vp.note) && /Echtzeitabschnitte/.test(vp.note), 'Zielzeit nicht erzwungen, Hinweis für die Schnittplanung');
  const vp2 = E.planVideo(its, { ...o, videoTarget: 20 }); assert.ok(Math.abs(E.evaluate(vp2.items, o, {}).v.videoSec - 20) <= 5);
});
t('Abdeckung (Daily Moves/Stretch): fehlende Bereiche und aufrechte Oberkörpermobilisierung werden gemeldet', () => {
  const its = [{ id: 'b-qisquat', variant: 'klein', dose: 8 }, { id: 'b-shortrot', side: 'R', dose: 5 }, { id: 'b-shortrot', side: 'L', dose: 5 }];
  const c = E.coverage(its, 'Ganzkörper', {}); assert.ok(c.need.length === 4);
  const ev = E.evaluate(its, { format: 'M', focus: 'Ganzkörper', targetSec: 120 }, {});
  assert.strictEqual(ev.flags.some(f => f.metric === 'abdeckung'), c.missing.length > 0);
  assert.ok(!E.evaluate(its, { format: 'F', focus: 'Ganzkörper' }, {}).flags.some(f => f.metric === 'abdeckung'), 'Mini Flow ohne Abdeckungsregel');
  assert.ok(E.regionsOf(L.BY_ID['v3-upsalute']).includes('Schultern'));
});
t('Zielzeit Daily Moves: erst Dosen, dann gezielte Ergänzung (fehlende Bereiche zuerst), keine überhöhten Dosen; Mini Flow unverändert', () => {
  const mn = E.menu({ families: ['Mobility Flow'], planes: ['Stand'] }, { format: 'M', level: 2 }, {}, {}, 's1');
  const its = [{ id: 'b-qisquat', variant: 'klein', dose: 8 }, { id: 'a-rolldown', dose: 2 }];
  const o = { format: 'M', targetSec: 300, level: 2 };
  const tf = E.timeFit(E.fitDoses(its, o, {}).items, o, {}, mn, { focus: 'Ganzkörper' });
  assert.ok(tf.log.some(l => l.type === 'ergaenzt') && tf.log.filter(l => l.type === 'ergaenzt').length <= 3);
  assert.ok(tf.items.length > its.length); assert.ok(tf.items.filter(x => x.added).length >= 1); assert.ok(tf.evaluation.valid);
  tf.items.forEach(it => { const d = L.doseFor(L.effItem(it, {}), 'M'); if (d && it.dose != null && !it.once) assert.ok(it.dose <= d.max, it.id + ' Dosis ' + it.dose + ' > ' + d.max); });
  assert.ok(E.timing(tf.items, o).trainSec > E.timing(E.fitDoses(its, o, {}).items, o).trainSec);
  const f = E.timeFit([{ id: 'ya1' }, { id: 'v3-fold' }], { format: 'F', targetSec: 120 }, {}, mn, {}); assert.strictEqual(f.log.length, 0); assert.strictEqual(f.items.length, 2);
});
t('Mini Flow: lange Verbindungsketten außerhalb von Teilsequenzen werden gemeldet, Ebenenwechsel nicht pauschal', () => {
  const its = [{ id: 'v3-hollow' }, { id: 'af2' }].filter(x => L.BY_ID[x.id]);
  if (its.length === 2) { const ev = E.evaluate(its, { format: 'F' }, {}); const t = ev.v.trans[0]; if ((t.steps || []).length >= 3) assert.ok(ev.flags.some(f => f.metric === 'uebergang')); }
  const seqIts = [{ id: 'ya1', seq: 'T1' }, { id: 'v3-fold', seq: 'T1' }]; assert.ok(!E.evaluate(seqIts, { format: 'F' }, {}).flags.some(f => f.metric === 'uebergang'));
  assert.ok(!E.evaluate([{ id: 'a-walkout', variant: 'plank' }, { id: 'a-walkback', variant: 'plank' }], { format: 'F' }, {}).flags.some(f => f.metric === 'uebergang'), 'Boden-Stand-Wechsel durch Bausteine selbst ist kein Kettenproblem');
});
t('Menü nennt je Einzelbaustein Zeitbedarf und Körperbereich', () => {
  const mn = E.menu({ families: ['Mobility Flow'], planes: ['Stand'] }, { format: 'M', level: 2 }, {}, {}, 's1');
  const lines = E.menuText(mn, { format: 'M' }, {}).split('\n').filter(l => /^(★ )?M\d/.test(l));
  assert.ok(lines.every(l => /ca\. \d+ Sek\./.test(l) && /Bereich /.test(l)), lines.find(l => !/ca\. \d+ Sek\./.test(l)));
});
t('Bestehender Generator unverändert: Engine wird in lab_gen nicht verwendet', () => {
  assert.ok(!/LABE\.|lpPipeline/.test(fs.readFileSync('src/lab_gen.jsx', 'utf8')));
});
console.log(n, 'Tests bestanden');
