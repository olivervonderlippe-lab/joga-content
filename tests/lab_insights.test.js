// Tests Feedback, Evaluation & INSIGHTS (LABI) und Produktionsübernahme ohne Duplikate
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const babel = require('@babel/core');
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.LABI=LABI;', ctx);
// Ideen-, Produktions- und Aktions-Helfer aus der echten JSX-Quelle (lab_gen + lab_pipeline); App-Funktionen als Stubs
ctx.__pc = 0;
const stubs = 'var newPiece=(o)=>Object.assign({id:"piece"+(++this.__pc),status:"Idee",variantOf:"",perf:[]},o||{});var uid=()=>"u"+(++this.__pc);var useState=()=>[null,()=>{}];var useEffect=()=>{};var React={createElement:()=>null,Fragment:null};';
const tx = (f) => babel.transformSync(fs.readFileSync(f, 'utf8'), { presets: [['@babel/preset-react', { runtime: 'classic' }]], babelrc: false, configFile: false }).code;
vm.runInContext(stubs + tx('src/lab_gen.jsx') + tx('src/lab_pipeline.jsx') + ';this.lpToProduction=lpToProduction;this.lpEnsureIdea=lpEnsureIdea;this.lpIdeaFromRun=lpIdeaFromRun;this.labEngineSnap=labEngineSnap;this.labToPiece=labToPiece;this.labMin=labMin;', ctx);
const I = ctx.LABI;
const J = (x) => JSON.parse(JSON.stringify(x));
const runs = J(require('./fixtures/pipeline_runs_2026-12-06.json').runs);
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
const NOW = Date.parse('2026-12-06T20:00:00Z');
const base = () => ({ labEngineRuns: J(runs), labRunIndex: [], labFeedback: {}, labIdeas: [{ id: 'alt1', created: '2026-11-01', params: { format: 'S' }, result: { title: 'Alte Idee', moves: [] }, practical: 'praktisch getestet' }], content: [{ id: 'c0', title: 'Bestand', status: 'Gepostet' }] });
const ev = (level, value, seq, extra) => ({ id: 'e' + Math.random(), at: '2026-12-06T10:00:00Z', level, value, seq, seqKind: 'original', ...(extra || {}) });

t('Historische Läufe: Index wird additiv nachgetragen, Version unbekannt, fehlende Felder robust', () => {
  const s = base(); const idx = I.syncIndex(s.labRunIndex, s.labEngineRuns);
  assert.strictEqual(idx.length, runs.length); assert.ok(idx.every(x => x.engineVersion === 'unbekannt'));
  assert.strictEqual(I.syncIndex(idx, s.labEngineRuns), null, 'kein erneutes Schreiben ohne Änderung');
  const legacy = I.summarize({ id: 'x', created: '2026-11-30T10:00:00Z', params: { format: 'F', surprise: true }, stages: [], status: 'abgebrochen', error: 'Leitidee: Zeitüberschreitung' });
  assert.strictEqual(legacy.aborted, true); assert.strictEqual(legacy.mode, 'komplett'); assert.strictEqual(legacy.seq, null); assert.strictEqual(legacy.costKnown, false);
  // Läufe, die aus labEngineRuns (max. 40) herausfallen, bleiben im Index
  const kept = I.syncIndex(idx, []); assert.strictEqual(kept, null); assert.strictEqual(I.allRuns({ labRunIndex: idx, labEngineRuns: [] }).length, runs.length);
  assert.ok(!I.upsert(idx, { id: 'y', status: 'läuft' }).some(x => x.id === 'y'), 'laufende Läufe nicht im Index');
});
t('Feedback für nicht gespeicherte Läufe zählt; unbewertet ist nicht negativ', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns);
  const r0 = s.labRunIndex[0], r1 = s.labRunIndex[1];
  s.labFeedback = I.addEvent(s.labFeedback, r0.id, ev('creative', 'ueberzeugend', r0.seq));
  s.labFeedback = I.addEvent(s.labFeedback, r1.id, ev('creative', 'unbrauchbar', r1.seq, { critique: ['gewoehnlich'] }));
  const m = I.metrics(I.rows(s, null, {}, NOW));
  assert.strictEqual(m.n, runs.length); assert.strictEqual(m.ratedCreative.n, 2); assert.strictEqual(m.unrated, runs.length - 2);
  assert.deepStrictEqual([m.creativeUsable.n, m.creativeUsable.base], [1, 2], 'Basis: nur bewertete Läufe');
  assert.strictEqual(m.saved.n, 0, 'keiner gespeichert, trotzdem bewertet');
});
t('Verworfene Läufe: Status abgeleitet, Bewertung bleibt, Aufheben möglich', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns); const r0 = s.labRunIndex[0];
  s.labFeedback = I.addEvent(s.labFeedback, r0.id, ev('creative', 'bausteine', r0.seq));
  s.labFeedback = I.addEvent(s.labFeedback, r0.id, { id: 'd', at: '2026-12-06T11:00:00Z', level: 'status', value: 'verworfen' });
  assert.strictEqual(I.statusOf(s, r0.id).status, 'Verworfen'); assert.strictEqual(I.creativeOf(I.events(s, r0.id), r0.seq).value, 'bausteine');
  assert.strictEqual(I.metrics(I.rows(s, null, { status: 'Verworfen' }, NOW)).n, 1);
  s.labFeedback = I.addEvent(s.labFeedback, r0.id, { id: 'a', at: '2026-12-06T12:00:00Z', level: 'status', value: 'aktiv' });
  assert.strictEqual(I.statusOf(s, r0.id).status, 'Generiert');
});
t('Bewerteter Lauf später als Idee und in Produktion: Bewertung bleibt eindeutig, keine Duplikate', () => {
  let s = base(); const r = s.labEngineRuns[0];
  s.labFeedback = I.addEvent(s.labFeedback, r.id, ev('creative', 'gut', I.seqKey(r.result.items)));
  s = ctx.lpEnsureIdea(s, r); s = ctx.lpEnsureIdea(s, r);
  assert.strictEqual(s.labIdeas.filter(i => i.runId === r.id).length, 1, 'Idee nur einmal'); assert.ok(s.labIdeas.some(i => i.id === 'alt1'), 'bestehende Ideen bleiben');
  s = ctx.lpToProduction(s, r); s = ctx.lpToProduction(s, r);
  const pieces = s.content.filter(c => c.labRunId === r.id); assert.strictEqual(pieces.length, 1, 'ein Piece');
  assert.strictEqual(s.labIdeas.filter(i => i.runId === r.id).length, 1); assert.strictEqual(s.labIdeas.find(i => i.runId === r.id).pieceId, pieces[0].id);
  assert.strictEqual(I.statusOf(s, r.id).status, 'Zur Produktion ausgewählt');
  assert.strictEqual(I.creativeOf(I.events(s, r.id), I.seqKey(r.result.items)).value, 'gut', 'Bewertung unverändert über runId');
  assert.ok(!s.labIdeas.find(i => i.runId === r.id).feedback, 'keine zweite Bewertungsablage in der Idee');
  // Direkte Produktionsübernahme ohne vorheriges Speichern legt Idee und Piece genau einmal an
  let s2 = base(); s2 = ctx.lpToProduction(s2, s2.labEngineRuns[1]); s2 = ctx.lpEnsureIdea(s2, s2.labEngineRuns[1]);
  assert.strictEqual(s2.labIdeas.filter(i => i.runId === s2.labEngineRuns[1].id).length, 1); assert.strictEqual(s2.content.filter(c => c.labRunId === s2.labEngineRuns[1].id).length, 1);
  // Mehr als 300 Ideen: nichts wird abgeschnitten
  const many = base(); many.labIdeas = Array.from({ length: 320 }, (_, i) => ({ id: 'i' + i, result: { moves: [] } }));
  assert.strictEqual(ctx.lpEnsureIdea(many, many.labEngineRuns[0]).labIdeas.length, 321);
});
t('Mehrere Content-Varianten aus einer Idee: Status je Lauf einmal, höchster Stand zählt', () => {
  let s = base(); const r = s.labEngineRuns[0]; s.labRunIndex = I.syncIndex([], s.labEngineRuns);
  s = ctx.lpToProduction(s, r); const p = s.content.find(c => c.labRunId === r.id); const idea = s.labIdeas.find(i => i.runId === r.id);
  // Trial-Variante wie im bisherigen Workflow: src = lab:<ideaId>, variantOf = Piece; zweite Variante nur über variantOf
  s.content.push({ id: 'trial', src: 'lab:' + idea.id, variantOf: p.id, status: 'Gepostet' }, { id: 'v2', variantOf: p.id, status: 'Gedreht' });
  const st = I.statusOf(s, r.id); assert.strictEqual(st.pieces.length, 3); assert.strictEqual(st.status, 'Veröffentlicht');
  const m = I.metrics(I.rows(s, null, {}, NOW)); assert.strictEqual(m.published.n, 1, 'ein Lauf, nicht drei Pieces'); assert.strictEqual(m.selected.n, 1);
  assert.strictEqual(ctx.lpToProduction(s, r).content.length, s.content.length, 'erneute Übernahme legt nichts an');
});
t('Sequenzversionen: angepasste oder alternative Fassung bestätigt nicht die generierte Sequenz', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns); const x = s.labRunIndex.find(r => r.altSeq);
  assert.ok(x, 'Fixture mit Revision'); assert.notStrictEqual(x.altSeq, x.seq);
  s.labFeedback = I.addEvent(s.labFeedback, x.id, ev('creative', 'ueberzeugend', x.altSeq, { seqKind: 'alternativ' }));
  s.labFeedback = I.addEvent(s.labFeedback, x.id, ev('creative', 'ueberzeugend', 'angepasst:' + x.seq, { seqKind: 'angepasst' }));
  assert.strictEqual(I.creativeOf(I.events(s, x.id), x.seq), null, 'generierte Sequenz bleibt unbewertet');
  s.labFeedback = I.addEvent(s.labFeedback, x.id, ev('practical', 'sehr_gut', 'angepasst:' + x.seq, { seqKind: 'angepasst', basedOn: x.seq, changedDoses: 'Squat 8 statt 12' }));
  const m = I.metrics(I.rows(s, null, {}, NOW));
  assert.strictEqual(m.ratedCreative.n, 0); assert.deepStrictEqual([m.practicalWorksAdapted.n, m.practicalWorksOriginal.base], [1, 0]);
  // Gleiche Sequenz ergibt gleiche Kennung, eine geänderte Dosis eine andere
  const items = runs[0].result.items; assert.strictEqual(I.seqKey(items), I.seqKey(J(items)));
  const ch = J(items); ch[0].dose = (ch[0].dose || 0) + 1; assert.notStrictEqual(I.seqKey(ch), I.seqKey(items));
  // Idee aus Lauf: gleiche Kennung wie der Lauf (unbearbeitet)
  assert.strictEqual(I.seqKey(ctx.lpIdeaFromRun(runs[0]).result.moves), I.seqKey(runs[0].result.items));
});
t('Historie: Bewertung ändern hängt an, letzte gilt, nichts wird überschrieben', () => {
  const s = base(); const r = runs[2], seq = I.seqKey(r.result.items);
  s.labFeedback = I.addEvent(s.labFeedback, r.id, ev('creative', 'gut', seq));
  s.labFeedback = I.addEvent(s.labFeedback, r.id, { ...ev('creative', 'unbrauchbar', seq), at: '2026-12-06T12:00:00Z' });
  assert.strictEqual(I.events(s, r.id).length, 2); assert.strictEqual(I.creativeOf(I.events(s, r.id), seq).value, 'unbrauchbar');
});
t('Quoten: technisch gültig vs. Zielzeit verfehlt getrennt, reife Basis für Produktion', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns);
  s.labEngineRuns = [];
  const before = I.metrics(I.rows(s, null, {}, NOW)).validTimeMissed.n; const i0 = s.labRunIndex.findIndex(x => !x.timeMissed);
  s.labRunIndex[i0] = { ...s.labRunIndex[i0], timeMissed: true, status: 'gültig, Zeitvorgabe verfehlt' };
  const m = I.metrics(I.rows(s, null, {}, NOW));
  assert.strictEqual(m.technical.n, m.technical.base); assert.strictEqual(m.validTimeMissed.n, before + 1); assert.strictEqual(m.inTime.n, m.technical.n - m.validTimeMissed.n);
  assert.strictEqual(m.producedMature.base, 0, 'Läufe vom 06.12. sind am 06.12. nicht reif für die Produktionsquote');
  assert.ok(m.runtime.median > 0 && m.cost.total > 0); assert.ok(m.small === false);
  assert.ok(I.metrics(I.rows(s, null, {}, NOW).slice(0, 3)).small, 'kleine Fallzahl markiert');
});
t('Zeitraum, Filter und Wochenansicht', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns);
  s.labRunIndex.push({ ...s.labRunIndex[0], id: 'old', created: '2026-10-01T10:00:00Z', format: 'M', engineVersion: 'P1-d' });
  assert.strictEqual(I.rows(s, I.range('7', NOW), {}, NOW).length, runs.length);
  assert.strictEqual(I.rows(s, I.range('all', NOW), {}, NOW).length, runs.length + 1);
  assert.strictEqual(I.rows(s, I.range('custom', NOW, '2026-10-01', '2026-10-31'), {}, NOW).length, 1);
  assert.strictEqual(I.rows(s, null, { engine: 'P1-d' }, NOW).length, 1); assert.strictEqual(I.rows(s, null, { rating: 'unbewertet' }, NOW).length, runs.length + 1);
  const f = runs[0].params.format; assert.ok(I.rows(s, null, { format: f }, NOW).every(r => r.run.format === f));
  const x = s.labRunIndex[0], y = s.labRunIndex[1], z = s.labRunIndex[2];
  [x, y, z].forEach(r => { s.labFeedback = I.addEvent(s.labFeedback, r.id, ev('creative', 'gut', r.seq, { critique: ['wiederholungen'] })); });
  s.labFeedback = I.addEvent(s.labFeedback, x.id, ev('creative', 'gut', x.seq, { critique: ['stil'] }));
  const w = I.weekly(s, NOW);
  assert.strictEqual(w.n, runs.length); const c = w.critique; const wd = c.find(k => k.key === 'wiederholungen'); assert.ok(wd.n === 2 && !wd.recurring, 'letzte Bewertung von x ersetzt Kritik von x');
  s.labFeedback = I.addEvent(s.labFeedback, s.labRunIndex[3].id, ev('creative', 'unbrauchbar', s.labRunIndex[3].seq, { critique: ['wiederholungen'] }));
  const w2 = I.weekly(s, NOW); assert.ok(w2.critique.find(k => k.key === 'wiederholungen' && k.recurring), 'ab 3 Fällen wiederkehrend');
  assert.ok(w2.critique.find(k => k.key === 'stil' && !k.recurring), 'Einzelfall trotzdem sichtbar');
  const txt = I.weeklyText(w2); ['1. Formate', '4. Technik', '6. Hinweise', 'Unbewertet'].forEach(k => assert.ok(txt.includes(k), k));
  assert.ok(I.timeline(I.rows(s, null, {}, NOW)).length >= 2);
});
t('Export: alle Läufe inkl. nicht gespeicherter, Historie, Ideen, Pieces mit Performance, Version, Zeitstempel', () => {
  let s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns); const r = s.labEngineRuns[0];
  s.labFeedback = I.addEvent(s.labFeedback, r.id, ev('practical', 'anpassungen', 'angepasst:x', { seqKind: 'angepasst', changedMoves: 'Cobra statt Up Dog', actualSec: 70 }));
  s = ctx.lpToProduction(s, r); s.content = s.content.map(c => c.labRunId === r.id ? { ...c, perf: [{ platform: 'Instagram', views: 1200 }] } : c);
  const e = I.exportData(s, null, NOW);
  assert.strictEqual(e.count, runs.length); const x = e.runs.find(y => y.summary.id === r.id);
  assert.ok(x.fullRun && x.idea && x.pieces[0].perf[0].views === 1200 && x.feedback[0].changedMoves); assert.strictEqual(x.summary.engineVersion, 'unbekannt');
  assert.ok(e.runs.every(y => y.summary.created && 'statusReached' in y)); assert.ok(e.runs.filter(y => !y.idea).length === runs.length - 1, 'nicht gespeicherte Läufe enthalten');
  assert.strictEqual(I.exportData(s, I.range('custom', NOW, '2026-01-01', '2026-01-31'), NOW).count, 0);
  assert.ok(JSON.stringify(e).length > 1000);
});
t('Formatspezifische Kriterien: Statement-Formate ohne bewegungsbezogene Punkte', () => {
  assert.ok(I.critiqueFor('F').length === 8 && !I.critiqueFor('MS').some(c => c[0] === 'uebergaenge'));
  assert.ok(!I.practicalFieldsFor('MS').includes('changedMoves') && I.practicalFieldsFor('S').includes('transitionIssues'));
});
t('Neue Läufe tragen die Engine-Version; Pipeline-Index begrenzt nichts Bestehendes', () => {
  const src = fs.readFileSync('src/lab_pipeline.jsx', 'utf8'); assert.ok(/engineVersion: LABI\.ENGINE_VERSION/.test(src));
  assert.ok(/labRunIndex: LABI\.upsert/.test(src)); assert.strictEqual(I.ENGINE_VERSION, 'P1-d+dev', 'ohne Build: Entwicklerkennung, nie geraten');
});
t('Laufindex ohne Obergrenze: nichts wird automatisch gekürzt', () => {
  let idx = []; const r = J(runs[0]); for (let i = 0; i < 5000; i++) idx = I.upsert(idx, { ...r, id: 'r' + i });
  assert.strictEqual(idx.length, 5000); const st = I.storage({ labRunIndex: idx, labFeedback: {} }); assert.ok(st.indexBytes > 3e6 && st.warn, 'Hinweis statt Löschung');
});
t('Engine-Version im Build: Phase + Prüfsumme, historische Läufe bleiben unbekannt', () => {
  const html = fs.readFileSync('index.html', 'utf8'); const m = html.match(/LAB_ENGINE_BUILD ?= ?(\{[^;}]*\})/); assert.ok(m, 'Build-Kennung eingebettet');
  const b = JSON.parse(m[1]); assert.strictEqual(b.phase, 'P1-d'); assert.match(b.hash, /^[0-9a-f]{8}$/);
  assert.strictEqual(I.summarize({ ...J(runs[0]), engineVersion: undefined }).engineVersion, 'unbekannt');
});
t('Idee aus Lauf: alle Bewegungsdaten erhalten, Engine-Ergebnis maßgeblich, Änderung eindeutig als angepasst', () => {
  const s = base();
  runs.forEach(r => { const idea = ctx.lpIdeaFromRun(r);
    r.result.items.forEach((x, i) => { const y = idea.result.moves[i]; ['id', 'variant', 'side', 'dose', 'clip', 'once', 'restAfter', 'rounds', 'breaths'].forEach(k => assert.deepStrictEqual(y[k], x[k], r.id + ' ' + k)); });
    const es = ctx.labEngineSnap(idea, s); assert.ok(es.same); assert.strictEqual(es.trainSec, r.result.quality.trainSec); assert.strictEqual(es.videoSec, r.result.videoSec);
    assert.strictEqual(es.trans.length, r.result.items.length - 1); assert.strictEqual(es.status, r.status); assert.strictEqual(es.valid, r.result.valid);
    // Produktionsübernahme: Manuskript mit Engine-Zeiten und Übergängen, nicht mit dem bisherigen Prüfmodell
    const piece = ctx.labToPiece(idea, s, { labRunId: r.id });
    assert.ok(piece.scriptText.includes('Movement Engine') && piece.scriptText.includes(ctx.labMin(r.result.quality.trainSec)), r.id);
    assert.ok(!/Prüfung: /.test(piece.scriptText)); if (r.result.trans.some(t => t.text)) assert.ok(piece.scriptText.includes('Übergang:'));
    // Manuelle Änderung: als angepasste Fassung erkennbar, auch im Piece
    const ch = J(idea); ch.result.moves[0].dose = (ch.result.moves[0].dose || 1) + 3; const es2 = ctx.labEngineSnap(ch, s); assert.strictEqual(es2.same, false);
    assert.ok(ctx.labToPiece(ch, s).scriptText.includes('ANGEPASSTE FASSUNG'));
    // Nur Overlay-Text geändert: weiterhin unverändert
    const lb = J(idea); lb.result.moves[0].label = 'Arsch hoch'; assert.ok(ctx.labEngineSnap(lb, s).same); });
});
t('Surprise Me: Startauftrag wird beim ersten Start verbraucht', () => {
  const v = fs.readFileSync('src/lab_view.jsx', 'utf8'), p = fs.readFileSync('src/lab_pipeline.jsx', 'utf8');
  assert.ok(/onAutoStarted=\{\(\) => setPendingStart\(null\)\}/.test(v)); assert.ok(/if \(autoStart\) \{ if \(onAutoStarted\) onAutoStarted\(\); go\(autoStart\); \}/.test(p));
  assert.ok(/<LabGenerate state=\{state\} update=\{update\} gotoContent=\{gotoContent\} start=\{null\}/.test(v), 'Rückfallgenerator startet nie automatisch');
});
t('Herkunft (Schritt E): Testläufe und Testbewertungen fließen mit „nur Live-Läufe“ nicht in INSIGHTS ein', () => {
  const s = base(); s.labRunIndex = I.syncIndex([], s.labEngineRuns); const [a, b] = s.labRunIndex; b.env = 'test';
  s.labFeedback = { [a.id]: [ev('creative', 'ueberzeugend', a.seq)], [b.id]: [ev('creative', 'unbrauchbar', b.seq)] };
  s.labFeedback[a.id].push(ev('creative', 'unbrauchbar', a.seq, { env: 'test', at: '2026-12-06T11:00:00Z' }));
  assert.ok(I.hasTest(s));
  const all = I.rows(s, null, {}), live = I.rows(s, null, { src: 'live' });
  assert.equal(all.length - live.length, 1, 'Testlauf ausgeblendet');
  assert.equal(live.find(r => r.run.id === a.id).creative.value, 'ueberzeugend', 'Testbewertung eines Live-Laufs zählt nicht');
  assert.equal(all.find(r => r.run.id === a.id).creative.value, 'unbrauchbar', 'mit Testläufen: letzte Bewertung gilt');
  assert.equal(I.weekly(s, NOW, { src: 'live' }).n <= I.weekly(s, NOW).n, true);
  // Markierung bleibt beim Abgleich mit den vollen Läufen erhalten
  const r0 = J(s.labEngineRuns.find(r => r.id === b.id)); r0.env = 'test'; assert.equal(I.summarize(r0).env, 'test');
  // Ohne App-Umgebung (Live oder Test unbekannt): keine Markierung
  assert.deepEqual(I.testMark(), {}); assert.equal(I.addEvent({}, 'r', { id: 'x' }).r[0].env, undefined);
});
t('Engine-Version: technisch gleichwertige Kennung wird angezeigt, gespeicherte Kennung bleibt', () => {
  assert.equal(I.engineLabel('P1-d+fe52401f'), 'P1-d+fe52401f (technisch gleich P1-d+876be5ec)');
  assert.equal(I.engineLabel('P1-d+876be5ec'), 'P1-d+876be5ec');
  const r = I.summarize({ id: 'x', created: '2026-12-09T10:00:00Z', engineVersion: 'P1-d+fe52401f', status: 'fertig', params: {}, stages: [] });
  assert.equal(r.engineVersion, 'P1-d+fe52401f', 'ursprüngliche Kennung unverändert');
});
console.log(n + ' Tests bestanden');
