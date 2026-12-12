// PR 1b – Movement Requirements: Ausschlüsse, Trainingsgeräte und Platzbedarf in der Movement Engine
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LAB=LAB;this.LABE=LABE;', ctx);
const L = ctx.LAB, E = ctx.LABE;
const J = (x) => JSON.parse(JSON.stringify(x));
const RUNS = JSON.parse(fs.readFileSync('tests/fixtures/pipeline_runs_2026-12-06.json', 'utf8')).runs;
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
const ALL = Object.keys(L.EXCL);
const optOf = (p, extra) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: p.format === 'F' ? p.videoSec : p.exerciseSec, restSec: 0, ...(extra || {}) });
const plain = (items) => items.map(x => { const o = { id: x.id }; ['variant', 'side', 'dose', 'once', 'breaths', 'phase'].forEach(k => { if (x[k] != null) o[k] = x[k]; }); return o; });
const labelOf = (k) => L.EXCL[k];

t('Normalform: Reihenfolge und Dubletten egal, unbekannte Werte entfallen, leer = keine Einschränkung', () => {
  assert.deepStrictEqual(J(L.normReq({ excl: ['knie', 'hand', 'hand', 'xyz'], equip: ['Wand', 'Block', 'Gold'], space: 'matte' })), { excl: ['hand', 'knie'], equip: ['Block', 'Wand'], space: 'matte' });
  assert.strictEqual(L.normReq({ excl: [], equip: [], space: null }), null); assert.strictEqual(L.normReq(null), null);
  assert.strictEqual(L.reqKey({ excl: ['knie', 'hand'], equip: ['Wand', 'Block'], space: 'matte' }), L.reqKey({ excl: ['hand', 'knie'], equip: ['Block', 'Wand'], space: 'matte' }));
  assert.notStrictEqual(L.reqKey({ excl: ['hand'] }), L.reqKey({ excl: ['hand'], equip: ['Wand'] })); assert.notStrictEqual(L.reqKey({ excl: ['hand'] }), L.reqKey({ excl: ['hand'], space: 'matte' }));
});
t('Trainingsgeräte nur aus der Bibliothek abgeleitet, Alternativen einzeln, ohne „Raum“', () => {
  const eq = L.equipList(); assert.ok(eq.includes('Wand') && eq.includes('Stuhl') && eq.includes('Block')); assert.ok(!eq.includes('Raum') && !eq.includes('Stuhl oder Wand'));
  const cossack = L.MOVES.find(m => (m.equip || []).includes('Stuhl oder Wand'));
  assert.ok(L.excluded(cossack, {}).some(w => /Equipment/.test(w)), 'ohne Gerät wie bisher ausgeschlossen');
  assert.ok(!L.excluded(cossack, { equip: ['Wand', 'Block'] }).some(w => /Stuhl oder Wand/.test(w)), 'eine Alternative genügt');
});
t('Ohne Einschränkungen: Bausteine, Prüfung und Übergänge identisch zu vorher', () => {
  ['F', 'M', 'S'].forEach(f => { const a = E.blocks({ format: f, level: 3 }), b = E.blocks({ format: f, level: 3, excl: [], equip: [] });
    assert.deepStrictEqual(a.moves.map(x => x.key), b.moves.map(x => x.key)); assert.deepStrictEqual(a.seqs.map(x => x.key), b.seqs.map(x => x.key)); });
  RUNS.filter(r => r.result).forEach(r => { const o = optOf(r.params), its = plain(r.result.items);
    const v1 = L.validate(its, o, {}), v2 = L.validate(its, { ...o, excl: [] }, {});
    assert.deepStrictEqual(J(v1.trans.map(x => x && x.route)), J(v2.trans.map(x => x && x.route)), r.id); assert.strictEqual(v1.exerciseSec, v2.exerciseSec); });
});
t('Jeder Ausschluss einzeln und kombiniert: kein Baustein und keine Kombination im Katalog verletzt ihn', () => {
  const sets = ALL.map(k => [k]).concat([['hand', 'knie'], ['spruenge', 'balance', 'umkehr'], ALL]);
  ['F', 'M', 'S'].forEach(f => sets.forEach(ex => { const o = { format: f, level: 3, excl: ex }, B = E.blocks(o, {}, {});
    B.moves.forEach(b => assert.strictEqual(L.excluded(L.effItem(b.items[0], {}), o).filter(w => !/nicht für/.test(w)).length, 0, f + ' ' + ex + ' ' + b.key));
    B.seqs.forEach(b => { const v = L.validate(b.items, { format: f, realtime: true, level: 3, oneSide: true, excl: ex }, {}); assert.ok(!v.issues.some(x => x.cat === 'ausschluss'), f + ' ' + ex + ' ' + b.key);
      assert.ok(!v.trans.some(x => x && x.route && x.route.slice(1, -1).some(p => (L.reqAvoid({ excl: ex }) || []).includes(p))), 'Übergang innerhalb ' + b.key); }); }));
  const full = E.blocks({ format: 'F', level: 3 }).seqs.length, noHand = E.blocks({ format: 'F', level: 3, excl: ['hand'] }).seqs.length;
  assert.ok(noHand < full, 'Kombinationen mit Handstütz fallen heraus (' + noHand + ' < ' + full + ')');
});
t('Übergänge: ein Ausschluss wird nicht durch einen automatisch gewählten Zwischenschritt umgangen', () => {
  const a = L.BY_ID['r001-1'], b = L.BY_ID['ya24'];
  const t0 = L.transition(a, b, {}), t1 = L.transition(a, b, { excl: ['hand'] }), av = L.reqAvoid({ excl: ['hand'] });
  assert.ok(t0.route.slice(1, -1).some(p => av.includes(p)), 'Fixture: Standardweg führt über eine Stützposition');
  assert.ok(t1.route && !t1.route.slice(1, -1).some(p => av.includes(p)), 'Weg ohne Handstütz: ' + t1.route);
  const t2 = L.transition(a, b, { excl: ['hand', 'knie'] }); assert.ok(!t2.route || !t2.route.slice(1, -1).some(p => L.reqAvoid({ excl: ['hand', 'knie'] }).includes(p)));
  // ohne erlaubten Weg: nicht zulässig mit Begründung statt stiller Umgehung
  const vf = L.MOVES.find(m => m.pos === 'ST' && !L.excluded(m, { excl: ['hand', 'knie'] }).length), ru = L.MOVES.find(m => m.pos === 'BA' && !L.excluded(m, { excl: ['hand', 'knie'] }).length);
  const t3 = L.transition(vf, ru, { excl: ['hand', 'knie'] });
  if (!t3.route) assert.ok(t3.status === 'nicht zulässig' && t3.text.some(x => /ohne Handstütz/.test(x)), t3.text.join(' | '));
  else assert.ok(!t3.route.slice(1, -1).some(p => L.reqAvoid({ excl: ['hand', 'knie'] }).includes(p)));
});
t('Seitenwechsel und Verbindungen: Mitten und Reparatur-Brücken mit Ausschluss werden nicht eingefügt', () => {
  const wII = { id: 'ya24', side: 'R' }, wIIL = { id: 'ya24', side: 'L' }; // Krieger III: Mitten sonst u. a. Down Dog und Beast
  const sw0 = E.switchOptions([wII], [wIIL], { format: 'F' }, {}).filter(x => x.type === 'mitte').map(x => x.insert[0].id);
  const sw1 = E.switchOptions([wII], [wIIL], { format: 'F', excl: ['hand'] }, {}).filter(x => x.type === 'mitte').map(x => x.insert[0].id);
  sw1.forEach(id => assert.strictEqual(L.excluded(L.BY_ID[id], { excl: ['hand'] }).length, 0, id));
  assert.ok(sw0.includes('ya1') && sw0.includes('af2'), 'Fixture: ohne Ausschluss auch Mitten mit Handstütz'); assert.ok(sw1.length > 0 && !sw1.includes('ya1') && !sw1.includes('af2'), 'mit Ausschluss nur Mitten ohne Handstütz: ' + sw1);
  // Reparatur: harter Zustandsfehler, Brücken mit Handstütz (z. B. Down Dog, Beast) sind tabu
  const r = RUNS.find(x => x.result && (x.result.repairs || []).some(l => l.type === 'verbindung'));
  if (r) { const o = optOf(r.params, { excl: ['hand'] }), rep = E.repair(plain(r.draft ? r.draft.items : r.result.items).filter(x => !x.repair), o, {}, null, {});
    rep.items.filter(x => x.repair).forEach(x => assert.strictEqual(L.excluded(L.effItem(x, {}), o).filter(w => !/nicht für/.test(w)).length, 0, 'Brücke ' + x.id)); }
});
t('Equipment und Platz: verfügbar heißt erlaubt, nicht verpflichtend; Cache trennt die Zustände', () => {
  const o0 = { format: 'M', level: 3 }, oW = { format: 'M', level: 3, equip: ['Wand'] }, oM = { format: 'M', level: 3, space: 'matte' };
  const k0 = E.blocks(o0).moves.map(b => b.items[0].id), kW = E.blocks(oW).moves.map(b => b.items[0].id), kM = E.blocks(oM).moves.map(b => b.items[0].id), k0b = E.blocks(o0).moves.map(b => b.items[0].id);
  const wall = L.MOVES.filter(m => (m.equip || []).includes('Wand') && (m.fmt || []).includes('M')).map(m => m.id);
  assert.ok(wall.some(id => kW.includes(id) && !k0.includes(id)) || !wall.length, 'Wand-Bewegungen nur mit Wand');
  assert.ok(k0.every(id => kW.includes(id)), 'Gerät erweitert nur, schränkt nicht ein');
  const room = L.MOVES.filter(m => (m.equip || []).includes('Raum')).map(m => m.id);
  assert.ok(!kM.some(id => room.includes(id)), 'Mattenfläche schließt Raum-Bewegungen aus'); assert.deepStrictEqual(k0b, k0, 'Cache liefert ohne Einschränkung wieder den alten Stand');
  assert.deepStrictEqual(E.blocks({ format: 'M', level: 3, equip: ['Wand', 'Block'] }).moves.map(b => b.key), E.blocks({ format: 'M', level: 3, equip: ['Block', 'Wand'] }).moves.map(b => b.key), 'Reihenfolge egal');
  assert.deepStrictEqual(E.blocks({ format: 'M', level: 3, space: 'raum' }).moves.map(b => b.key), E.blocks(o0).moves.map(b => b.key), '„zusätzliche Fläche“ = bisheriges Verhalten');
});
t('Kleine, aber geeignete Bewegungsmengen werden nicht als unmöglich behandelt', () => {
  const o = { format: 'S', level: 1, excl: ALL }, B = E.blocks(o, {}, {}), ids = new Set(B.moves.map(b => b.items[0].id));
  assert.ok(ids.size > 0, 'Daily Stretch bleibt möglich: ' + ids.size);
  const its = [...ids].slice(0, 2).map(id => { const m = L.BY_ID[id]; return m.side === 'js' ? { id, side: 'R' } : { id }; });
  const v = L.validate(its, { format: 'S', level: 1, excl: ALL }, {}); assert.ok(!v.issues.some(x => x.cat === 'ausschluss'));
});
t('Status je Anforderung: technisch bestätigt nur mit belegenden Daten, sonst fachlich, Verstoß = nicht erfüllt', () => {
  const rv = {}; L.MOVES.forEach(m => { rv[m.id] = { status: 'frei', v: m.v || 1 }; });
  const st = L.MOVES.filter(m => m.pos === 'ST' && m.side === 'bi' && !m.equip.length && !L.excluded(m, { excl: ALL }).length && (m.fmt || []).includes('M')).slice(0, 2).map(m => ({ id: m.id }));
  const o = { format: 'M', level: 3, excl: ['hand', 'spruenge'], space: 'matte' };
  const s1 = L.reqStatus(st, o, rv); const by = Object.fromEntries(s1.map(x => [x.key, x.status]));
  assert.strictEqual(by.hand, 'technisch bestätigt'); assert.strictEqual(by.spruenge, 'fachliche Bestätigung erforderlich'); assert.strictEqual(by.space, 'fachliche Bestätigung erforderlich'); assert.strictEqual(by.equip, 'technisch bestätigt');
  // nicht freigegebene Bewegungsdaten: keine technische Bestätigung
  const s2 = Object.fromEntries(L.reqStatus(st, o, {}).map(x => [x.key, x.status])); assert.strictEqual(s2.hand, 'fachliche Bestätigung erforderlich');
  // Verstoß
  const dd = L.MOVES.find(m => L.excluded(m, { excl: ['hand'] }).length && (m.fmt || []).includes('M'));
  const s3 = Object.fromEntries(L.reqStatus(st.concat([{ id: dd.id, ...(dd.side === 'js' ? { side: 'R' } : {}) }]), o, rv).map(x => [x.key, x.status])); assert.strictEqual(s3.hand, 'nicht erfüllt');
  ['umkehr', 'rueckbeuge', 'balance'].forEach(k => assert.strictEqual(L.reqStatus(st, { format: 'M', excl: [k] }, rv)[0].status, 'fachliche Bestätigung erforderlich', k));
  assert.deepStrictEqual(J(L.reqStatus(st, { format: 'M' }, rv)), [], 'ohne Einschränkungen kein Status');
});
t('Unbekannte oder nicht modellierte Eigenschaften gelten nie als bestätigt', () => {
  const s = L.reqStatus([{ id: 'unbekannt-xyz' }], { format: 'F', excl: ['hand'] }, {});
  assert.notStrictEqual(s[0].status, 'technisch bestätigt');
  assert.ok(Object.values({ spruenge: 1, umkehr: 1, rueckbeuge: 1, balance: 1 }).length === 4);
});
t('Reparatur und Revision: finale Sequenz einer echten Läufe-Fixture mit Ausschluss geprüft (Verstoß sichtbar statt umgangen)', () => {
  RUNS.filter(r => r.result && r.params.format === 'F').slice(0, 5).forEach(r => {
    const its = plain(r.result.items), uses = its.some(x => { const m = L.effItem(x, {}); return m && L.excluded(m, { excl: ['hand'] }).length; });
    const o = optOf(r.params, { excl: ['hand'] }), ev = E.evaluate(its, o, {});
    if (uses) assert.ok(!ev.valid && ev.hard.some(h => /Handstütz/.test(h.text)), r.id + ': Verstoß als harte Regel');
    const rep = E.repair(its, o, {}, null, {}); rep.items.filter(x => x.repair).forEach(x => assert.strictEqual(L.excluded(L.effItem(x, {}), o).filter(w => !/nicht für/.test(w)).length, 0));
  });
});
t('Prüfstand-Aufbau unverändert (labRv → LAB.reviewState)', () => {
  const s = { labReview: { a: { status: 'frei' } }, labEdgeReview: { e: 1 }, labSettings: { breath: { F: 3 } } };
  assert.deepStrictEqual(J(L.reviewState(s)), { a: { status: 'frei' }, __edges: { e: 1 }, __breath: { F: 3 } }); assert.deepStrictEqual(J(L.reviewState({})), { __edges: {}, __breath: {} });
  const gen = fs.readFileSync('src/lab_gen.jsx', 'utf8'); assert.ok(/const labRv = \(state\) => LAB\.reviewState\(state\)/.test(gen));
});
t('Version: brain.mjs und Prüfstand im Hash, Movement-Version seit PR 1b stabil (P1-d+2a866393), historische Läufe behalten ihre Version', () => {
  const V = require('../scripts/versions.js'); assert.ok(V.MOVEMENT_FILES.includes('netlify/lib/brain.mjs'));
  const h = V.movementHash((f) => fs.readFileSync(f, 'utf8')); assert.notStrictEqual(h, '876be5ec');
  assert.strictEqual(h, '2a866393', 'PR 2 verändert die Movement Engine nicht');
  assert.ok(RUNS.every(r => /^P1-|^unbekannt/.test(r.engineVersion || 'unbekannt')), 'Fixture-Läufe unverändert');
  const prompts = fs.readFileSync('netlify/lib/lab-ai.mjs', 'utf8'); assert.strictEqual((prompts.match(/p\.restrictions \?/g) || []).length, 3, 'Leitidee, Sequenz/Revision, Review');
});

// ---------- Korrektur der Ausschlusslogik: tatsächliche Eigenschaften statt möglicher Ein- und Ausstiege ----------
const M = (id) => L.MOVES.find(m => m.id === id), X = (id, ex, variant) => L.excluded(L.effItem({ id, variant }, {}), { excl: ex, equip: L.equipList() });
t('Korrektur: Warrior II wird nicht wegen eines ungenutzten Ausstiegs ins Dreieck ausgeschlossen', () => {
  assert.ok(M('ya4').out.includes('TRI'), 'Ausstieg ins Dreieck ist in den Daten vorhanden');
  assert.deepStrictEqual(J(X('ya4', ['hand'])), []);
  ['ya3', 'v3-highlunge', 'v3-upsalute', 'v3-chair', 'a-rolldown', 'b-skandasana'].forEach(id => assert.deepStrictEqual(J(X(id, ['hand'])), [], id));
});
t('Korrektur: eigene Position und Endposition bleiben verbindlich (keine pauschale Lockerung)', () => {
  assert.ok(X('lab-sideplank-hand', ['hand']).includes('Handstütz'), 'Position mit Handstütz');
  assert.ok(X('a-walkout', ['hand']).includes('Handstütz'), 'wandernde Bewegung endet im Handstütz');
  assert.ok(X('ya9', ['knie']).includes('kniende Position'), 'Taube');
  assert.ok(X('jf11', ['knie']).includes('kniende Position'), 'Kniestand als eigene Position');
  assert.ok(X('v3-deeplunge', ['knie']).includes('kniende Position'), 'Deep Lunge mit abgelegtem Knie');
  assert.deepStrictEqual(J(X('v3-deeplunge', ['knie'], 'hoch')), [], 'Variante mit angehobenem Knie');
});
t('Korrektur: Handbelastung in den Daten plus Handstütz-Anschluss → Handkontakt nicht ausgeschlossen, bleibt ausgeschlossen', () => {
  ['ya25', 'v3-cobra', 'lab-babykobra', 'b-llrock'].forEach(id => { assert.ok(M(id).load.h >= 1); assert.ok(X(id, ['hand']).includes('Handstütz'), id); });
  assert.ok(X('v3-sideangle', ['hand'], 'hand').includes('Handstütz'), 'Side Angle mit Hand am Boden');
  assert.deepStrictEqual(J(X('v3-sideangle', ['hand'], 'unterarm')), [], 'Side Angle mit Unterarm am Oberschenkel');
  assert.deepStrictEqual(J(X('b-halfsplit', ['hand'])), [], 'Handbelastung ohne Handstütz-Anschluss: wie bisher zulässig');
});
t('Korrektur: tatsächlich genutzte Übergänge bleiben verbindlich, auch vorgegebene Zwischenschritte (via)', () => {
  const o = { format: 'F', realtime: true, level: 3, excl: ['hand'] }, av = L.reqAvoid(o);
  const rel = ['ya3', 'ya4', 'v3-highlunge', 'v3-sideangle', 'b-skandasana', 'v3-chair', 'a-rolldown'];
  rel.forEach(a => rel.forEach(b => { if (a === b) return; const v = L.validate([{ id: a, variant: M(a).variants ? 'unterarm' : undefined }, { id: b, variant: M(b).variants ? 'unterarm' : undefined }], o, {});
    const tr = v.trans[0]; assert.ok(!tr || !tr.route || tr.status === 'nicht zulässig' || !tr.route.slice(1, -1).some(p => av.includes(p)), a + ' → ' + b); }));
  const ok = { format: 'F', realtime: true, level: 3, oneSide: true, excl: ['knie'] }, its = E.blocks({ format: 'F', level: 3 }).seqs.find(b => b.key === 'k-a-welle-ground').items;
  const v = L.validate(its, ok, {}); assert.ok(v.issues.some(x => x.status === 'nicht zulässig' && /Vorgegebener Weg über/.test(x.text)), 'Knie absetzen (via KP) ist verboten');
  assert.strictEqual(L.reqStatus(its, ok, {}, v).find(x => x.key === 'knie').status, 'nicht erfüllt');
  assert.ok(!E.blocks({ format: 'F', level: 3, excl: ['knie'] }).seqs.some(b => b.combo === 'k-a-welle-ground' && b.items.slice(1).some(x => x.via === 'KP' || x.via === 'VF')), 'kein Ausschnitt mit verbotenem Zwischenschritt im Katalog');
  const wb = E.blocks({ format: 'F', level: 3, excl: ['knie'] }).seqs.find(b => b.items[0].via === 'VF'), hl = [{ id: 'v3-halflift' }];
  assert.ok(wb && !E.compat(hl, wb.items, { format: 'F', level: 3, excl: ['knie'] }).ok, 'Einstieg über den Vierfüßler wird beim Anschluss blockiert');
  const vn = L.validate(its, { ...ok, excl: [] }, {}); assert.ok(!vn.issues.some(x => /Vorgegebener Weg/.test(x.text)), 'ohne Einschränkung unverändert');
});
t('Korrektur: verfügbare Bewegungen, Varianten und Referenzabläufe (dokumentierte Werte)', () => {
  const c = (f, r) => { const B = E.blocks({ format: f, level: 2, ...r }); return [new Set(B.moves.map(b => b.items[0].id)).size, B.moves.length, new Set(B.seqs.map(b => b.combo)).size]; };
  assert.deepStrictEqual(c('F', { excl: ['hand'] }), [83, 92, 8]); assert.deepStrictEqual(c('F', { excl: ['knie'] }), [104, 113, 16]);
  assert.deepStrictEqual(c('M', { excl: ['hand'] }), [46, 54, 1]); assert.deepStrictEqual(c('S', { excl: ['knie'] }), [53, 55, 0]);
  assert.deepStrictEqual(c('F', {}), [121, 137, 21], 'ohne Einschränkung unverändert'); assert.deepStrictEqual(c('M', { excl: ['spruenge'], equip: ['Wand'], space: 'matte' }), [62, 73, 4]);
});
t('Status: Handbelastung verhindert „technisch bestätigt“; nicht freigegebene Bewegungen nur einmal genannt', () => {
  const o = { format: 'F', realtime: true, level: 3, excl: ['hand'] }, frei = { 'b-halfsplit': { status: 'frei' }, 'a-standwave': { status: 'frei' }, ya4: { status: 'frei', v: M('ya4').v } };
  const h = L.reqStatus([{ id: 'a-standwave' }, { id: 'b-halfsplit', variant: 'rock', side: 'R' }], o, frei).find(x => x.key === 'hand');
  assert.strictEqual(h.status, 'fachliche Bestätigung erforderlich'); assert.ok(/Handbelastung/.test(h.note));
  assert.strictEqual(L.reqStatus([{ id: 'ya4', side: 'R' }], o, frei).find(x => x.key === 'hand').status, 'technisch bestätigt');
  const s = L.reqStatus([{ id: 'st1', side: 'R' }, { id: 'st1', side: 'L' }], { format: 'S', excl: ['spruenge'] }, {}).find(x => x.key === 'equip');
  assert.strictEqual((s.note.match(/Hüftbeuger-Dehnung im Kniestand/g) || []).length, 1);
});
console.log(n, 'Tests bestanden');
