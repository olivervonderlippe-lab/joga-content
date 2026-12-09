// Content Engine 1.0, Creative Core: Start, Kontext, Snapshot, Ablauf mit Wiederaufnahme, Prüfung, Auswahl, Speicher und Index
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = { console, TextEncoder }; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js', 'src/content_engine.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.CE=CE;this.LABI=LABI;', ctx);
const CE = ctx.CE, LABI = ctx.LABI;
const J = (x) => JSON.parse(JSON.stringify(x));
const runs = J(require('./fixtures/pipeline_runs_2026-12-06.json').runs);
const STUB = require('./fixtures/ce_explore_stub.json');
const flow = runs.find(r => r.params.format === 'F' && r.result && r.result.valid);
const moves = runs.find(r => r.params.format === 'M' && r.result && r.result.valid);
let n = 0; const t = async (name, fn) => { try { await fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
const base = () => ({ labEngineRuns: J(runs), labConcepts: [], labConceptIndex: [], labMoveSnaps: {}, content: [{ id: 'p1', title: 'Richtig geil am Morgen', hook: 'Richtig geil am Morgen. Und auch abends.' }] });
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
// Abhängigkeiten ohne Netz: KI-Aufrufe und Abfragen werden gezählt
function deps(state, over = {}) {
  const calls = { ki: 0, poll: 0, saves: 0 }; let u = 0, clock = Date.parse('2026-12-09T20:00:00Z');
  const d = { calls, state,
    ki: async (type, params, jobId) => { calls.ki++; calls.lastParams = params; calls.lastJob = jobId; if (over.kiErr) throw over.kiErr; return { json: J(over.json || STUB), usage: { input_tokens: 5000, output_tokens: 4000 }, ms: 70000 }; },
    poll: async (jobId) => { calls.poll++; calls.lastPoll = jobId; if (over.pollErr) throw over.pollErr; return { json: J(over.json || STUB), usage: { input_tokens: 5000, output_tokens: 4000 }, ms: 70000 }; },
    save: (r) => { calls.saves++; d.state = CE.store(d.state, r); }, uid: () => 'u' + (++u), now: () => new Date(clock += 1000).toISOString(),
    usage: (type, x, phase, run) => x && x.usage ? [{ type, phase, run, in: x.usage.input_tokens || 0, out: x.usage.output_tokens || 0, cr: 0, cw: 0 }] : [],
    cost: (l) => (l || []).reduce((s, e) => s + (e.in * 3 + e.out * 15) / 1e6, 0) };
  return d;
}
const fixA = (format) => { const j = J(STUB); j.ideas.forEach(i => { i.format = format; i.videoSec = format === 'F' ? 60 : 30; }); return j; };
const fixB = () => { const j = J(STUB); j.ideas.forEach(i => { i.movementNeed = { character: 'kontrolliert', start: 'Stand', end: 'Stand', regions: [], space: null, props: ['Glas'], hard: [{ text: 'kein Handstütz', type: 'ausschluss', excl: 'hand' }, { text: 'Beide Hände halten ein Glas', type: 'requisite', excl: null }], soft: ['Höhenwechsel'] }; }); return j; };

(async () => {
await t('Version: eigene Kennung CE1-a, getrennt von der Movement-Version', () => {
  assert.match(CE.VERSION, /^CE1-a\+/); assert.notEqual(CE.VERSION, LABI.ENGINE_VERSION); assert.equal(CE.MODEL, 'claude-sonnet-4-6');
});
await t('Start auflösen: gezielt braucht Ausgangspunkt; Bewegung legt Format verbindlich fest; verbindlich vs. Präferenz', () => {
  const s = base();
  assert.ok(CE.resolve({}, 'gezielt', s).error); assert.ok(CE.resolve({ start: 'bewegung' }, 'gezielt', s).error); assert.ok(CE.resolve({ start: 'idee', text: ' ' }, 'gezielt', s).error);
  const p = CE.resolve({ start: 'bewegung', runId: flow.id, prefs: { goal: { v: 'WATCH', hard: true }, tone: { v: 'Ruhig', hard: false }, videoSec: { v: 45, hard: true } } }, 'gezielt', s);
  assert.equal(p.format, 'F'); assert.deepEqual(p.hard.map(x => x[0]), ['Format', 'Primäres Ziel', 'Videodauer']); assert.deepEqual(p.soft.map(x => x[0]), ['Tonalität']);
  assert.equal(p.videoHard, 45); assert.equal(p.impulse, null); assert.equal(p.seq, LABI.seqKey(flow.result.items));
  const q = CE.resolve({ start: 'idee', text: 'Klappstuhl', format: 'S' }, 'gezielt', s); assert.equal(q.format, 'S'); assert.equal(q.text, 'Klappstuhl');
});
await t('Surprise Me: vollständig ignoriert Formular; Vorgaben bleiben im Modus „vorgaben“; Zufallsimpuls; unbenutzte Sequenzen bevorzugt', () => {
  const s = base();
  const k = CE.resolve({ start: 'idee', text: 'X', prefs: { goal: { v: 'DO', hard: true } }, wish: 'W' }, 'komplett', s, seq([0.1, 0.1, 0.9, 0.3]));
  assert.equal(k.start, 'bewegung'); assert.equal(k.wish, ''); assert.ok(!k.hard.some(x => x[0] === 'Primäres Ziel')); assert.ok(k.impulse);
  const f = CE.resolve({}, 'komplett', s, seq([0.9, 0.2, 0.5, 0.5])); assert.equal(f.start, 'frei');
  const v = CE.resolve({ start: 'idee', text: 'Glas', prefs: { goal: { v: 'DO', hard: true } }, wish: 'W' }, 'vorgaben', s); assert.equal(v.start, 'idee'); assert.equal(v.wish, 'W'); assert.ok(v.hard.some(x => x[0] === 'Primäres Ziel'));
  s.labConceptIndex = runs.filter(r => r.result && r.result.valid && r.id !== moves.id).map(r => ({ id: 'x' + r.id, seq: LABI.seqKey(r.result.items) }));
  for (let i = 0; i < 5; i++) assert.equal(CE.resolve({}, 'komplett', s, seq([0.1, i / 5, 0.5, 0.5])).runId, moves.id, 'einzige noch unbenutzte Sequenz');
});
await t('Kontext Weg A: Sequenz mit Namen und Dosis, Trainings- und Videodauer, Gedächtnis, gleiche Sequenz, Beiträge, Profil mit unbestätigtem Equipment', () => {
  const s = base(); const sq = LABI.seqKey(moves.result.items);
  s.labConceptIndex = [{ id: 'c0', created: '2026-12-08', title: 'Quittung', premise: 'Der Körper stellt eine Rechnung', mechanics: ['Analogie'], seq: sq, alts: [{ t: 'Alt', pr: 'Andere Prämisse', m: ['Test'] }] }];
  const p = CE.resolve({ start: 'bewegung', runId: moves.id }, 'gezielt', s); const c = CE.buildContext(p, s);
  assert.match(c.params.sequence, /^1\. .+ – .+/); assert.ok(c.params.sequence.split('\n').filter(l => /^\d+\./.test(l)).length === moves.result.items.length);
  assert.ok(c.params.trainLabel && c.params.fullVideoLabel); assert.equal(c.params.memory.length, 1); assert.equal(c.params.sameSeq.length, 2); assert.equal(c.params.pieces.length, 1);
  assert.match(c.params.profile, /weitere Insta-Kamera.*\[unbestätigt – nicht einplanen\]/); assert.match(c.params.profile, /DJI Mic 2/);
  assert.deepEqual(J(c.summary).memory, 1);
});
await t('Lauf Weg A: ein KI-Auftrag, Auftrags-ID vor dem Start gespeichert, Prüfung, Auswahl, Index, Snapshot, Größe und Kosten', async () => {
  const s = base(); const d = deps(s, { json: fixA('F') }); const p = CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', s);
  const r = await CE.run(p, s, d);
  assert.equal(r.status, 'fertig'); assert.equal(d.calls.ki, 1); assert.equal(d.calls.poll, 0); assert.match(d.calls.lastJob, /^ce-/);
  assert.deepEqual(r.stages.map(x => x.name + ':' + x.status), ['Kontext:fertig', 'Exploration und Auswahl:fertig', 'Prüfung:fertig']);
  assert.equal(r.pick.key, 'A'); assert.equal(r.pick.by, 'ki'); assert.ok(r.totalCost > 0); assert.equal(r.versions.ce, CE.VERSION); assert.equal(r.versions.movementOfSequence, flow.engineVersion || 'unbekannt');
  const st = d.state; assert.equal(st.labConcepts.length, 1); assert.ok(st.labConcepts[0].bytes > 1000); assert.equal(st.labConceptIndex.length, 1); assert.equal(st.labConceptIndex[0].alts.length, 3);
  assert.equal(Object.keys(st.labMoveSnaps).length, 1); const sn = Object.values(st.labMoveSnaps)[0]; assert.equal(sn.runId, flow.id); assert.ok(sn.items.every(x => x.n && x.d != null));
  assert.equal(r.quality.creative.independent, false); assert.equal(r.quality.editorial.status, 'offen');
  const firstSave = d.calls.saves; assert.ok(firstSave >= 3);
});
await t('Bewegungsreferenz läuft nicht ins Leere: Snapshot trägt, wenn der volle Movement-Lauf aus labEngineRuns fällt', async () => {
  const s = base(); const d = deps(s, { json: fixA('F') }); await CE.run(CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', s), s, d);
  const later = { ...d.state, labEngineRuns: [] }; const sn = CE.snapFor(later, flow.id);
  assert.ok(sn && sn.seq === LABI.seqKey(flow.result.items)); assert.equal(sn.trainSec, (flow.result.quality || {}).trainSec != null ? flow.result.quality.trainSec : flow.result.exerciseSec);
  const p2 = CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', later); assert.ok(!p2.error, 'neue Interpretation auch ohne vollen Lauf'); assert.equal(p2.format, 'F');
  const d2 = deps(later, { json: fixA('F') }); await CE.run(p2, later, d2); assert.equal(Object.keys(d2.state.labMoveSnaps).length, 1, 'keine Vervielfachung je Sequenz');
});
await t('Wiederaufnahme: laufender Auftrag wird nur abgefragt, kein neuer Aufruf, keine doppelten Kosten oder Konzepte', async () => {
  const s = base(); let hold; const d = deps(s, { json: fixA('F') });
  // Lauf bricht nach dem Start des Auftrags ab (Tab geschlossen): ki() kehrt nie zurück
  d.ki = (type, params, jobId) => { d.calls.ki++; return new Promise(res => { hold = res; }); };
  CE.run(CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', s), s, d); await new Promise(r => setTimeout(r, 5));
  const stuck = d.state.labConcepts[0]; assert.equal(stuck.status, 'läuft'); const st = stuck.stages.find(x => x.name === 'Exploration und Auswahl'); assert.equal(st.status, 'läuft'); assert.ok(st.jobId);
  const d2 = deps(d.state, { json: fixA('F') }); const r = await CE.resume(stuck, d.state, d2);
  assert.equal(d2.calls.ki, 0); assert.equal(d2.calls.poll, 1); assert.equal(d2.calls.lastPoll, st.jobId); assert.equal(r.status, 'fertig'); assert.equal(r.resumed, 1);
  const again = await CE.resume(r, d2.state, d2); assert.equal(d2.calls.poll, 1, 'abgeschlossene Stufen werden nicht wiederholt'); assert.equal(again.totalCost, r.totalCost);
  assert.equal(d2.state.labConcepts.length, 1); assert.equal(d2.state.labConceptIndex.length, 1);
  const u = again.stages.find(x => x.name === 'Exploration und Auswahl').usage; assert.equal(u.length, 1, 'Kosten genau einmal');
});
await t('Fehler: API-Fehler bucht gemeldete Kosten und bricht ab; Zeitüberschreitung fragt erneut ab statt neu zu starten', async () => {
  const s = base(); const err = Object.assign(new Error('x'), { rec: { stage: 'api', error: 'overloaded', usage: { input_tokens: 10, output_tokens: 0 } } });
  const d = deps(s, { kiErr: err }); const r = await CE.run(CE.resolve({ start: 'idee', text: 'Glas' }, 'gezielt', s), s, d);
  assert.equal(r.status, 'abgebrochen'); const st = r.stages.find(x => x.name === 'Exploration und Auswahl'); assert.equal(st.failed.length, 1); assert.ok(st.cost > 0);
  assert.equal(d.state.labConceptIndex[0].status, 'abgebrochen', 'auch abgebrochene Läufe im Index');
  const d2 = deps(d.state, { json: fixB() }); const r2 = await CE.resume(r, d.state, d2); assert.equal(d2.calls.ki, 1, 'Erneut versuchen = neuer Auftrag'); assert.equal(r2.status, 'fertig');
  assert.ok(r2.totalCost > st.cost, 'fehlgeschlagener und neuer Auftrag beide erfasst');
  const z = Object.assign(new Error('z'), { rec: { stage: 'zeit', error: 'Keine Antwort' } });
  const d3 = deps(base(), { kiErr: z }); const r3 = await CE.run(CE.resolve({ start: 'idee', text: 'Glas' }, 'gezielt', base()), base(), d3);
  assert.equal(r3.status, 'abgebrochen'); assert.equal((r3.stages[1].failed || []).length, 0, 'noch laufender Auftrag wird nicht als Fehlschlag gebucht');
  const d4 = deps(d3.state, { json: fixB() }); const r4 = await CE.resume(r3, d3.state, d4); assert.equal(d4.calls.ki, 0); assert.equal(d4.calls.poll, 1); assert.equal(r4.status, 'fertig');
});
await t('Prüfung Weg A: Format, Erzählebenen, Text-Hook ohne Sprache, Emoji, Mitmachen ohne Dosis, Zeitangaben gegen die Sequenz', () => {
  const s = base(); const p = CE.resolve({ start: 'bewegung', runId: moves.id }, 'gezielt', s); const c = CE.buildContext(p, s); c.state = s;
  const j = fixA('M'); const ideas = j.ideas;
  ideas[0].layers = ideas[0].layers.slice(0, 8); // Stille fehlt
  ideas[1].textHook = 'Kopf hoch 😀'; // Emoji
  ideas[2].textHook = 'Text'; // Text bei bewusst textfreier Idee
  ideas[3].doseCommunication = null; ideas[3].textHook = 'In 3 Minuten fertig.'; // DO ohne Dosis, falsche Zeit
  const chk = CE.checkIdeas(j, p, c);
  assert.ok(chk.perIdea.A.errors.some(e => /Stille/.test(e)));
  assert.ok(chk.perIdea.B.errors.some(e => /Emoji/.test(e)));
  assert.ok(chk.perIdea.C.errors.some(e => /Sprache und Text-Overlay bewusst nicht/.test(e)));
  assert.ok(chk.perIdea.D.errors.some(e => /Mitmach-Idee/.test(e))); assert.ok(chk.perIdea.D.errors.some(e => /Zeitangabe „3 Minuten“/.test(e)));
  const wrong = fixA('F'); const c2 = CE.checkIdeas(wrong, p, c); assert.ok(c2.perIdea.A.errors.some(e => /passt nicht zur Sequenz/.test(e)));
});
await t('Prüfung: verbindliche Vorgaben werden geprüft, Präferenzen nicht; Videodauer im Formatrahmen; Gedächtnis-Hinweise', () => {
  const s = base(); s.labConceptIndex = [{ id: 'old', title: 'Flur', premise: 'Die Sequenz wird im schmalen Flur gefilmt, die Wände rahmen jede Bewegung.', textHook: 'Mein strengster Kritiker.' }];
  const p = CE.resolve({ start: 'bewegung', runId: flow.id, prefs: { goal: { v: 'THINK', hard: true }, tone: { v: 'Provokant', hard: false } } }, 'gezielt', s);
  const c = CE.buildContext(p, s); c.state = s; const j = fixA('F'); j.ideas[2].videoSec = 150;
  const chk = CE.checkIdeas(j, p, c);
  assert.ok(chk.perIdea.A.errors.some(e => /Vorgabe Ziel THINK/.test(e))); assert.ok(!chk.perIdea.C.errors.some(e => /Vorgabe Ziel/.test(e)), 'C ist THINK');
  assert.ok(!JSON.stringify(chk).includes('Provokant'), 'Präferenz ist keine Prüfregel');
  assert.ok(chk.perIdea.C.errors.some(e => /außerhalb des Formatrahmens/.test(e)));
  assert.ok(chk.perIdea.A.hints.some(e => /Ähnlich zu früherem Konzept „Flur“/.test(e))); assert.ok(chk.perIdea.B.hints.some(e => /Identischer Hook/.test(e)));
});
await t('Bewegungsanforderung Weg B: Ausschluss technisch prüfbar mit Katalogumfang, Requisite nur fachlich, nie bestätigt ohne Lauf; nicht erfüllbar wird ungültig', () => {
  const s = base(); const p = CE.resolve({ start: 'visuell', text: 'Wasserglas', format: 'M' }, 'gezielt', s); const c = CE.buildContext(p, s); c.state = s;
  const j = fixB(); j.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; });
  const chk = CE.checkIdeas(j, p, c); const need = chk.perIdea.A.need;
  assert.deepEqual(need.hard.map(h => h.status), ['offen', 'fachliche Bestätigung erforderlich']); assert.equal(need.hard[0].check, 'technisch prüfbar'); assert.equal(need.hard[1].check, 'nur fachlich bestätigbar');
  assert.ok(need.pool > 8); assert.match(need.poolNote, /PR 1b/); assert.ok(!JSON.stringify(chk).includes('technisch bestätigt'));
  const all = fixB(); all.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; i.movementNeed.hard = ['hand', 'knie', 'spruenge', 'umkehr', 'rueckbeuge', 'balance'].map(k => ({ text: k, type: 'ausschluss', excl: k })); });
  const c2 = CE.checkIdeas(all, p, c); assert.ok(c2.perIdea.A.need.pool != null);
  if (c2.perIdea.A.need.pool < 8) { assert.equal(c2.perIdea.A.status, 'ungültig'); assert.ok(c2.perIdea.A.need.hard.some(h => h.status === 'nicht erfüllt')); }
  const none = J(STUB); none.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; }); assert.ok(CE.checkIdeas(none, p, c).perIdea.A.errors.includes('Bewegungsanforderung fehlt'));
  // künstlich: Katalog zu klein → nicht erfüllt, Idee ungültig
  const nc = CE.classifyNeed({ character: 'x', hard: [{ text: 'x', type: 'ausschluss', excl: 'hand' }], soft: [] }, 'ZZ'); assert.equal(nc.pool, 0); assert.equal(nc.hard[0].status, 'nicht erfüllt');
});
await t('Auswahl: technisch ungültige KI-Wahl wird nicht angezeigt, nächste gültige im Ranking, transparent vermerkt', () => {
  const j = fixA('F'); const chk = { perIdea: { A: { status: 'ungültig' }, B: { status: 'gültig' }, C: { status: 'gültig mit Hinweisen' }, D: { status: 'gültig' } } };
  const ch = CE.choose(j, chk); assert.equal(ch.key, 'C'); assert.equal(ch.by, 'regel'); assert.match(ch.note, /KI-Auswahl A ist technisch ungültig/);
  assert.equal(CE.choose(j, { perIdea: { A: { status: 'gültig' } } }).by, 'ki');
});
await t('Redaktion: Nutzerwahl, Speichern, Verwerfen getrennt von Technik und KI; Index aktualisiert', async () => {
  const s = base(); const d = deps(s, { json: fixA('F') }); const r = await CE.run(CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', s), s, d);
  const r2 = CE.setPick(r, 'C', '2026-12-09T21:00:00Z'); assert.equal(r2.pick.by, 'nutzer'); assert.equal(r2.quality.editorial.status, 'ausgewählt'); assert.equal(r2.quality.creative.why, r.quality.creative.why);
  const r3 = CE.setEditorial(r2, 'gespeichert', 'x'); const r4 = CE.setPick(r3, 'B', 'y'); assert.equal(r4.quality.editorial.status, 'gespeichert', 'Speichern bleibt bei Wechsel der Idee');
  const st = CE.store(d.state, r4); assert.equal(st.labConceptIndex[0].pick, 'B'); assert.equal(st.labConceptIndex[0].editorial, 'gespeichert'); assert.equal(st.labConceptIndex.length, 1);
  assert.equal(CE.setPick(r, 'Z', 'x'), r, 'unbekannte Idee ändert nichts');
});
await t('Speicher: volle Details der neuesten 30 nicht gespeicherten, gespeicherte immer; Index ohne Obergrenze; Rest sichtbar gezählt', () => {
  let s = base(); const mk = (i, ed) => ({ id: 'c' + i, created: '2026-12-' + String(1 + (i % 28)).padStart(2, '0') + 'T' + String(i % 24).padStart(2, '0') + ':00:00Z', status: 'fertig', params: { start: 'frei' }, stages: [], quality: { editorial: { status: ed || 'offen' } }, ideas: [], pick: {} });
  for (let i = 0; i < 40; i++) s = CE.store(s, mk(i, i < 3 ? 'gespeichert' : null));
  assert.equal(s.labConceptIndex.length, 40); assert.equal(s.labConcepts.length, 33); assert.equal(s.labConcepts.filter(c => c.quality.editorial.status === 'gespeichert').length, 3);
  assert.equal(CE.indexOnly(s), 7); const sto = CE.storage(s); assert.equal(sto.index, 40); assert.ok(sto.indexBytes > 0);
  for (let i = 40; i < 600; i++) s = CE.store(s, mk(i)); assert.equal(s.labConceptIndex.length, 600, 'keine automatische Begrenzung des Index (auch über 500)');
  const run = { ...mk(999), status: 'läuft', created: '2020-01-01' }; s = CE.store(s, run); assert.ok(s.labConcepts.some(c => c.id === 'c999'), 'laufende Läufe werden nie gekürzt'); assert.ok(!s.labConceptIndex.some(c => c.id === 'c999'), 'laufende nicht im Index');
});
await t('Movement Engine unberührt: Content-Engine-Dateien sind nicht Teil der Movement-Version', () => {
  const V = require('../scripts/versions.js'); assert.ok(!V.MOVEMENT_FILES.some(f => /content/.test(f))); assert.deepEqual(V.CONTENT_FILES, ['src/content_engine.js', 'netlify/lib/content-ai.mjs']);
  assert.equal(V.movementHash((f) => fs.readFileSync(f, 'utf8')), '876be5ec');
});
console.log(n + ' Content-Engine-Tests bestanden');
})().catch(e => { console.error(e); process.exit(1); });
