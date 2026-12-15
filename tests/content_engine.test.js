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
await t('Version: eigene Kennung (seit PR 2 CE2-a), getrennt von der Movement-Version', () => {
  assert.match(CE.VERSION, /^CE2-a\+|^CE1-a\+dev$/); assert.notEqual(CE.VERSION, LABI.ENGINE_VERSION); assert.equal(CE.MODEL, 'claude-sonnet-4-6');
});
await t('Start auflösen: gezielt braucht Ausgangspunkt; Bewegung legt Format verbindlich fest; verbindlich vs. Präferenz', () => {
  const s = base();
  assert.ok(CE.resolve({}, 'gezielt', s).error); assert.ok(CE.resolve({ start: 'bewegung' }, 'gezielt', s).error); assert.ok(CE.resolve({ start: 'idee', text: ' ' }, 'gezielt', s).error);
  const p = CE.resolve({ start: 'bewegung', runId: flow.id, prefs: { goal: { v: 'WATCH', hard: true }, tone: { v: 'Ruhig', hard: false }, videoSec: { v: 45, hard: true } } }, 'gezielt', s);
  assert.equal(p.format, 'F'); assert.deepEqual(p.hard.map(x => x[0]), ['Format', 'Primäres Ziel', 'Videodauer']); assert.deepEqual(p.soft.map(x => x[0]), ['Tonalität']);
  assert.equal(p.videoHard, 45); assert.equal(p.impulse, null); assert.equal(p.seq, LABI.seqKey(flow.result.items));
  const q = CE.resolve({ start: 'idee', text: 'Klappstuhl', format: 'S' }, 'gezielt', s); assert.equal(q.format, 'S'); assert.equal(q.text, 'Klappstuhl');
});
await t('Surprise Me: vollständig ignoriert Formular; beide Richtungen möglich; „frei“ wählbar; seltener verwendete Sequenzen bevorzugt, ohne starre Rotation', () => {
  const s = base();
  const k = CE.resolve({ start: 'idee', text: 'X', prefs: { goal: { v: 'DO', hard: true } }, wish: 'W' }, 'komplett', s, seq([0.1, 0.1, 0.9, 0.3]));
  assert.equal(k.start, 'bewegung'); assert.equal(k.wish, ''); assert.ok(!k.hard.some(x => x[0] === 'Primäres Ziel')); assert.match(k.impulse, /^Ausgangsfeld: /);
  assert.match(k.surpriseChoice.direction, /^Weg A/); assert.ok(k.surpriseChoice.runId && k.surpriseChoice.candidates > 1);
  const f = CE.resolve({}, 'komplett', s, seq([0.9, 0.2, 0.5, 0.5])); assert.equal(f.start, 'frei'); assert.match(f.surpriseChoice.direction, /^Weg B/);
  const v = CE.resolve({ start: 'idee', text: 'Glas', prefs: { goal: { v: 'DO', hard: true } }, wish: 'W' }, 'vorgaben', s); assert.equal(v.start, 'idee'); assert.equal(v.wish, 'W'); assert.ok(v.hard.some(x => x[0] === 'Primäres Ziel'));
  const vf = CE.resolve({ start: 'frei', runId: flow.id, prefs: { goal: { v: 'THINK', hard: true } } }, 'vorgaben', s, seq([0.9, 0.5, 0.5, 0.5])); assert.equal(vf.start, 'frei', '„frei“ beim Überraschen: Richtung offen, gewählte Sequenz zählt nicht'); assert.ok(vf.hard.some(x => x[0] === 'Primäres Ziel'));
  const g = CE.resolve({ start: 'frei' }, 'gezielt', s); assert.equal(g.start, 'frei'); assert.equal(g.surpriseChoice, null);
  // Gewichtung: dreimal verwendete Sequenz deutlich seltener, aber nicht ausgeschlossen
  const valid = runs.filter(r => r.result && r.result.valid && r.status !== 'läuft');
  s.labConceptIndex = valid.filter(r => r.id !== moves.id).flatMap(r => [1, 2, 3].map(i => ({ id: r.id + i, seq: LABI.seqKey(r.result.items) })));
  let hits = 0, other = 0, n = 0; const rnd = (() => { let x = 7; return () => (x = (x * 9301 + 49297) % 233280) / 233280; })();
  for (let i = 0; i < 600; i++) { const r = CE.resolve({ start: 'bewegung' }, 'vorgaben', s, rnd); if (!r.runId) continue; n++; if (r.runId === moves.id) hits++; else other++; }
  assert.ok(hits / n > 0.4, 'unbenutzte Sequenz klar bevorzugt (' + hits + '/' + n + ')'); assert.ok(other > 0, 'keine starre Rotation');
});
await t('Kontext Weg A: Sequenz mit Namen und Dosis, Trainings- und Videodauer, Gedächtnis, gleiche Sequenz, Beiträge, Profil mit unbestätigtem Equipment', () => {
  const s = base(); const sq = LABI.seqKey(moves.result.items);
  s.labConceptIndex = [{ id: 'c0', created: '2026-12-08', title: 'Quittung', premise: 'Der Körper stellt eine Rechnung', mechanics: ['Analogie'], seq: sq, alts: [{ t: 'Alt', pr: 'Andere Prämisse', m: ['Test'] }] }];
  const p = CE.resolve({ start: 'bewegung', runId: moves.id }, 'gezielt', s); const c = CE.buildContext(p, s);
  assert.match(c.params.sequence, /^1\. .+ – .+/); assert.ok(c.params.sequence.split('\n').filter(l => /^\d+\./.test(l)).length === moves.result.items.length);
  assert.ok(c.params.trainLabel && c.params.fullVideoLabel); assert.equal(c.params.memory.length, 0, 'gleiche Sequenz steht nur im eigenen Abschnitt'); assert.equal(c.params.sameSeq.length, 2); assert.equal(c.params.pieces.length, 1);
  assert.match(c.params.profile, /Yogablöcke.*\[unbestätigt – nicht einplanen\]/); assert.match(c.params.profile, /Pico Pro/); assert.doesNotMatch(c.params.profile, /DJI Pocket|DJI Mic 2/);
  assert.deepEqual(J(c.summary).sameSeq, 2);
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
await t('Prüfung Weg A: Format, Erzählebenen, tragende Texte, Emoji, Mitmachen im Video, Zeitangaben semantisch', () => {
  const s = base(); const p = CE.resolve({ start: 'bewegung', runId: moves.id }, 'gezielt', s); const c = CE.buildContext(p, s); c.state = s;
  const j = fixA('M'); const ideas = j.ideas; const tr = c.snap.trainSec;
  ideas[0].layers = ideas[0].layers.slice(0, 8); // Stille fehlt
  ideas[1].keyTexts = [{ role: 'Einstieg', text: 'Kopf hoch 😀' }]; // Emoji
  ideas[2].keyTexts = [{ role: 'Schlusssatz', text: 'Text' }]; // Text bei bewusst textfreier Idee
  ideas[3].doseChannel = 'keiner'; ideas[3].keyTexts = [{ role: 'Einstieg', text: 'In 3 Minuten Routine fertig.' }]; // DO ohne Vermittlung im Video, falsche Trainingsdauer
  const chk = CE.checkIdeas(j, p, c);
  assert.ok(chk.perIdea.A.errors.some(e => /Stille/.test(e)));
  assert.ok(chk.perIdea.B.errors.some(e => /Emoji/.test(e)));
  assert.ok(chk.perIdea.C.errors.some(e => /Sprache und Text-Overlay bewusst nicht/.test(e)));
  assert.ok(chk.perIdea.D.errors.some(e => /nicht im Video/.test(e))); assert.ok(chk.perIdea.D.errors.some(e => /Trainingsdauer „3 Minuten“/.test(e)));
  const wrong = fixA('F'); const c2 = CE.checkIdeas(wrong, p, c); assert.ok(c2.perIdea.A.errors.some(e => /passt nicht zur Sequenz/.test(e)));
  // Fehlalarme der Abnahme: Spannen, Abschnittslängen, Video bei Daily Moves
  const ok = fixA('M'); const mins = Math.floor(tr / 60);
  ok.ideas[3].keyTexts = [{ role: 'Einstieg', text: 'Einmal mitmachen.' }, { role: 'End-Card', text: 'Die ganze Routine dauert ' + mins + '–' + (mins + 1) + ' Minuten.' }];
  ok.ideas[1].dramaturgy = 'Erst 15 Sek. Detail, dann 20 Sek. Totale.'; ok.ideas[1].videoSec = 40;
  const c3 = CE.checkIdeas(ok, p, c);
  assert.ok(!c3.perIdea.D.errors.length, 'Spanne mit passender Trainingsdauer ist kein Fehler: ' + c3.perIdea.D.errors.join('; '));
  assert.ok(!c3.perIdea.B.hints.some(h => /Abschnitt|Zeitangabe/.test(h)), 'Abschnittslängen innerhalb des Videos sind kein Hinweis');
  assert.ok(!JSON.stringify(c3).includes('länger als der Flow'), 'Hinweis nur für Mini Flow');
  // echter Widerspruch bleibt erkannt, auch in interner Beschreibung (als Hinweis)
  ok.ideas[0].premise = 'Die komplette Routine dauert 12 Minuten.'; assert.ok(CE.checkIdeas(ok, p, c).perIdea.A.hints.some(h => /Trainingsdauer „12 Minuten“/.test(h)));
  assert.deepEqual(J(CE.timeClaims('5–6 Minuten Routine')).map(x => [x.lo, x.hi, x.kind]), [[300, 360, 'training']]);
  // Fehlalarme aus dem Nachtest 10.12.2026: Satz entscheidet, nicht das Umfeld
  assert.deepEqual(J(CE.timeClaims('Das hier waren 40 Sekunden. Die Routine dauert 8,5 Minuten. Die Caption hat den Link.')).map(x => x.kind), ['video', 'training']);
  assert.deepEqual(J(CE.timeClaims('3–5 Min. / 2–3 Runden')).map(x => [x.lo, x.hi, x.kind]), [[180, 300, 'training']]);
  assert.deepEqual(J(CE.timeClaims('One Take; die Handgelenke werden auf 10 Sek. gekürzt, das Video endet in der Plank.')).map(x => x.kind), ['abschnitt']);
  // DO als Zweitziel braucht Dosierung im Video; Dosierung in einem tragenden Text zählt
  const d2 = fixA('M'); d2.ideas[0].goal = 'THINK'; d2.ideas[0].goal2 = 'DO'; d2.ideas[0].doseChannel = 'keiner'; d2.ideas[0].doseCommunication = ''; d2.ideas[0].doInstruction = true;
  assert.ok(CE.checkIdeas(d2, p, c).perIdea.A.errors.some(e => /Dosierung/.test(e)), 'Zweitziel DO ohne Dosierung ist ungültig');
  d2.ideas[0].doseChannel = 'End-Card'; d2.ideas[0].layers = d2.ideas[0].layers.map(l => l.layer === 'Text-Overlay' ? { ...l, use: 'verwendet' } : l);
  d2.ideas[0].keyTexts = [{ role: 'End-Card', text: 'Die ganze Routine: ' + mins + '–' + (mins + 1) + ' Min. täglich' }];
  assert.ok(!CE.checkIdeas(d2, p, c).perIdea.A.errors.some(e => /Dosierung/.test(e)), 'Dosierung als End-Card-Text reicht, auch wenn doseCommunication leer ist');
});
await t('Prüfung: tragende Texte ausformuliert, keine erfundenen persönlichen Angaben, Produktion aus Profil und Inszenierung', () => {
  const s = base(); const p = CE.resolve({ start: 'bewegung', runId: flow.id }, 'gezielt', s); const c = CE.buildContext(p, s); c.state = s;
  const j = fixA('F');
  j.ideas[0].layers = j.ideas[0].layers.map(l => l.layer === 'Gesprochene Sprache' ? { ...l, use: 'verwendet' } : l); j.ideas[0].dramaturgy = 'Am Ende sagt Oliver einen Satz.'; j.ideas[0].keyTexts = [];
  j.ideas[1].keyTexts = [{ role: 'Einstieg', text: 'Baujahr: 1968. Wartung: täglich.' }];
  j.ideas[2].keyTexts = []; j.ideas[2].layers = j.ideas[2].layers.map(l => l.layer === 'Text-Overlay' ? { ...l, use: 'verwendet' } : l); j.ideas[2].dramaturgy = 'Am Ende eine Einblendung mit [Pointe].';
  j.ideas[3].equipment = ['NEEWER 80W Bi-Color COB Videolicht', 'Neewer 90cm Parabol-Softbox']; j.ideas[3].visual = 'Kamera auf einem Drehteller, Draufsicht von oben.';
  const chk = CE.checkIdeas(j, p, c);
  assert.ok(chk.perIdea.A.errors.some(e => /kein tragender Text ausformuliert/.test(e)));
  assert.ok(chk.perIdea.B.errors.some(e => /Unbestätigte persönliche Angabe/.test(e)));
  assert.ok(chk.perIdea.C.errors.some(e => /nicht ausformuliert|kein tragender Text/.test(e)));
  const h = chk.perIdea.D.hints.join(' | ');
  assert.ok(!/80W|Softbox/.test(h), 'Schreibweisen vereinheitlicht: ' + h); assert.match(h, /Drehteller/); assert.match(h, /Draufsicht: Halterung/);
  j.ideas[3].production = { needs: ['zusätzliches Equipment'], note: 'Drehteller und Überkopfhalterung', alternative: 'Seitliche Totale' };
  assert.ok(!CE.checkIdeas(j, p, c).perIdea.D.hints.some(x => /Drehteller|Draufsicht/.test(x)), 'offen ausgewiesene Voraussetzung ist kein Hinweis mehr');
});
await t('Prüfung: verbindliche Vorgaben geprüft, Präferenzen nicht; Formatrahmen; Gedächtnis erkennt gleiche Muster auch bei anderer Wortwahl', () => {
  const s = base(); s.labConceptIndex = [{ id: 'old', title: 'Kompass', premise: 'Der Körper dreht sich wie eine Nadel.', principle: 'Körper als Kompass', f: ['Draufsicht'], keyTexts: ['Mein strengster Kritiker.'], mechanics: ['Analogie'], narrative: 'Visuelle Geschichte' }];
  const p = CE.resolve({ start: 'bewegung', runId: flow.id, prefs: { goal: { v: 'THINK', hard: true }, tone: { v: 'Provokant', hard: false } } }, 'gezielt', s);
  const c = CE.buildContext(p, s); c.state = s; const j = fixA('F'); j.ideas[2].videoSec = 150;
  j.ideas[0].visual = 'Kamera von oben, Vogelperspektive auf den Flur.'; j.ideas[0].mechanics = ['Analogie']; j.ideas[0].narrative = 'Visuelle Geschichte';
  const chk = CE.checkIdeas(j, p, c);
  assert.ok(chk.perIdea.A.errors.some(e => /Vorgabe Ziel THINK/.test(e))); assert.ok(!chk.perIdea.C.errors.some(e => /Vorgabe Ziel/.test(e)));
  assert.ok(!JSON.stringify(chk).includes('Provokant'), 'Präferenz ist keine Prüfregel');
  assert.ok(chk.perIdea.C.errors.some(e => /außerhalb des Formatrahmens/.test(e)));
  assert.ok(chk.perIdea.A.hints.some(e => /Ähnlich zu früherer Idee „Kompass“: .*Draufsicht/.test(e)), chk.perIdea.A.hints.join(' | '));
  assert.ok(chk.perIdea.B.hints.some(e => /Identischer Text/.test(e)));
});
await t('Gedächtnis: sechs Dimensionen, Status ehrlich (Alternative nicht verworfen), wiederkehrende Muster über Sequenzen', () => {
  const s = base();
  s.labConceptIndex = [1, 2, 3].map(i => ({ id: 'c' + i, created: '2026-12-0' + i, seq: 'x' + i, title: 'T' + i, premise: 'P' + i, principle: 'Gedanke ' + i, experience: 'Erlebnis ' + i, mechanics: ['Reduktion'], narrative: 'Beobachtung', visualShort: 'von oben', pattern: 'Schlusssatz', f: ['Draufsicht', 'Stille Bewegung plus ein Satz'], editorial: i === 3 ? 'verworfen' : 'offen',
    alts: [{ t: 'A' + i, pc: 'Alt ' + i, pr: 'Alt', m: ['Kontrast'], n: 'Test', v: 'nah', pt: 'Wendung', f: ['Draufsicht'] }] }));
  const m = CE.memoryOf(s, 'x1');
  assert.match(m.memory[0], /Gedanke 3 \| Erlebnis: Erlebnis 3 \| Reduktion, Beobachtung \| Inszenierung: von oben \| Muster: Schlusssatz \[von Oliver verworfen\]/);
  assert.ok(m.sameSeq.some(l => /\[frühere Alternative, nicht verworfen\]/.test(l))); assert.ok(!m.memory.some(l => /T1:/.test(l)), 'gleiche Sequenz steht separat');
  assert.deepEqual(m.patterns, ['Draufsicht (6× in den letzten Läufen)', 'Stille Bewegung plus ein Satz (3× in den letzten Läufen)']);
  const prompt = CE.buildContext({ start: 'frei', hard: [], soft: [] }, s).params; assert.equal(prompt.patterns.length, 2);
  // ältere Einträge ohne Merkmale: aus vollen Details ergänzt
  const old = { labConcepts: [{ id: 'o1', pick: { key: 'A' }, ideas: [{ key: 'A', title: 'Alt', premise: 'Kamera von oben auf den Körper', principle: 'P', visual: 'Draufsicht', dramaturgy: 'Am Ende ein einziger Satz.', filmic: [] }, { key: 'B', title: 'B', premise: 'Split Screen mit drei Ebenen', filmic: [] }] }],
    labConceptIndex: [{ id: 'o1', created: '2026-12-01', title: 'Alt', premise: 'Kamera von oben auf den Körper', alts: [{ t: 'B', pr: 'Split Screen mit drei Ebenen' }] }] };
  const om = CE.memoryOf(old, null); assert.match(om.memory[0], /Inszenierung: Draufsicht/); assert.deepEqual(J(om.ideas.map(i => i.f)), [['Draufsicht', 'Stille Bewegung plus ein Satz'], ['Split Screen']]);
});
await t('Bewegungsanforderung Weg B: zusammengesetzte Bedingungen zerlegt, nicht modellierte Teile nie technisch prüfbar, praktisch prüfbar getrennt', () => {
  const s = base(); const p = CE.resolve({ start: 'visuell', text: 'Wasserglas', format: 'M' }, 'gezielt', s); const c = CE.buildContext(p, s); c.state = s;
  // der Fall aus der Abnahme: eine Anforderung, vom KI-Typ als Ausschluss markiert
  const need = { character: 'kontrolliert', props: ['Wasserglas'], hard: [{ text: 'Beide Hände müssen durchgehend das Glas halten – kein Handstütz', type: 'ausschluss', excl: 'hand' }, { text: 'Nichts verschütten', type: 'praktisch', excl: null }, { text: 'Keine Sprünge', type: 'ausschluss', excl: 'spruenge' }, { text: 'Kein Handstütz', type: 'ausschluss', excl: 'hand' }], soft: [] };
  const n = CE.classifyNeed(need, 'M');
  assert.deepEqual(n.hard.map(h => [h.text, h.status, h.check]), [
    ['kein Handstütz', 'offen', 'technisch prüfbar'],
    ['Beide Hände müssen durchgehend das Glas halten – kein Handstütz', 'fachliche Bestätigung erforderlich', 'nur fachlich bestätigbar'],
    ['Nichts verschütten', 'praktische Prüfung erforderlich', 'erst praktisch überprüfbar'],
    ['Keine Sprünge', 'offen', 'technisch prüfbar'],
    ['Kein Handstütz', 'offen', 'technisch prüfbar']]);
  assert.ok(n.hard[0].derived && n.hard[1].split); assert.ok(!JSON.stringify(n).includes('technisch bestätigt'));
  // Requisite als Typ, aber Ausschluss-Typ mit Requisitenwort ohne Schlüssel
  const n2 = CE.classifyNeed({ character: 'x', props: [], hard: [{ text: 'Hände frei für das Tablett', type: 'position' }, { text: 'Kein Handstütz am Boden', type: 'ausschluss', excl: null }], soft: [] }, 'M');
  assert.deepEqual(n2.hard.map(h => h.status), ['fachliche Bestätigung erforderlich', 'fachliche Bestätigung erforderlich']);
  const j = fixB(); j.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; i.movementNeed = need; });
  const chk = CE.checkIdeas(j, p, c); assert.ok(chk.perIdea.A.hints.some(h => /zerlegt/.test(h))); assert.ok(chk.perIdea.A.need.pool > 8);
  const nc = CE.classifyNeed({ character: 'x', hard: [{ text: 'Kein Handstütz', type: 'ausschluss', excl: 'hand' }], soft: [] }, 'ZZ'); assert.equal(nc.pool, 0); assert.equal(nc.hard[0].status, 'nicht erfüllt');
  const none = J(STUB); none.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; }); assert.ok(CE.checkIdeas(none, p, c).perIdea.A.errors.includes('Bewegungsanforderung fehlt'));
  // Trainingszeit ohne Sequenz ist ein Zielwert
  const zb = fixB(); zb.ideas.forEach(i => { i.format = 'M'; i.videoSec = 30; }); zb.ideas[0].keyTexts = [{ role: 'End-Card', text: '8 Minuten Routine.' }]; zb.ideas[0].layers = zb.ideas[0].layers.map(l => l.layer === 'Text-Overlay' ? { ...l, use: 'verwendet' } : l);
  assert.ok(CE.checkIdeas(zb, p, c).perIdea.A.hints.some(h => /Zielwert/.test(h)));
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
await t('Speicher (S1): volle Details der neuesten 100 nicht gespeicherten, gespeicherte immer; Index ohne Obergrenze; Rest sichtbar gezählt', () => {
  let s = base(); const mk = (i, ed) => ({ id: 'c' + i, created: new Date(Date.UTC(2026, 0, 1) + i * 3600000).toISOString(), status: 'fertig', params: { start: 'frei' }, stages: [], quality: { editorial: { status: ed || 'offen' } }, ideas: [], pick: {} });
  for (let i = 0; i < 110; i++) s = CE.store(s, mk(i, i < 3 ? 'gespeichert' : null));
  assert.equal(s.labConceptIndex.length, 110); assert.equal(s.labConcepts.length, 103); assert.equal(s.labConcepts.filter(c => c.quality.editorial.status === 'gespeichert').length, 3, 'gespeicherte (auch älteste) bleiben');
  assert.ok(!s.labConcepts.some(c => c.id === 'c3') && s.labConcepts.some(c => c.id === 'c10'), 'gekürzt werden die ältesten nicht gespeicherten');
  assert.equal(CE.indexOnly(s), 7); const sto = CE.storage(s); assert.equal(sto.index, 110); assert.ok(sto.indexBytes > 0);
  for (let i = 110; i < 600; i++) s = CE.store(s, mk(i)); assert.equal(s.labConceptIndex.length, 600, 'keine automatische Begrenzung des Index (auch über 500)');
  const run = { ...mk(999), status: 'läuft', created: '2020-01-01' }; s = CE.store(s, run); assert.ok(s.labConcepts.some(c => c.id === 'c999'), 'laufende Läufe werden nie gekürzt'); assert.ok(!s.labConceptIndex.some(c => c.id === 'c999'), 'laufende nicht im Index');
});
// Regression mit den tatsächlichen Fällen der Nachtests vom 10.12.2026 (Sequenzen und Texte wie generiert)
const NT_FLOW = { key: 'nt:flow', runId: 'lp-l2liz0y', format: 'F', trainSec: 100, videoSec: 100, trans: [], engine: 'P1-d+876be5ec', items: [
  { id: 'w1', n: 'Wirbelsäule dreht, Kopf bleibt', d: '10 Sek.' }, { id: 'w2', n: 'Verschränkter Twist', d: '8 Sek.' },
  { id: 'll', side: 'R', n: 'Low Lunge Rotation – Knie am Boden', d: '1x rechts' }, { id: 'hl', side: 'R', n: 'High Lunge', d: '3 Sek. rechts' },
  { id: 'hr', side: 'R', n: 'High Lunge Rotation – Hände vor dem Brustbein', d: '8 Sek. rechts' }, { id: 'hl', side: 'R', n: 'High Lunge', d: '3 Sek. rechts' },
  { id: 'll', side: 'L', n: 'Low Lunge Rotation – Knie am Boden', d: '1x links' }, { id: 'hl', side: 'L', n: 'High Lunge', d: '3 Sek. links' },
  { id: 'hr', side: 'L', n: 'High Lunge Rotation – Hände vor dem Brustbein', d: '8 Sek. links' }, { id: 'hl', side: 'L', n: 'High Lunge', d: '3 Sek. links' },
  { id: 'fs', n: 'Freie Spiralen', d: '8 Sek.' }] };
const NT_MOVES = { key: 'nt:moves', runId: 'lp-4il3mgw', format: 'M', trainSec: 318, videoSec: 32, trans: [], engine: 'P1-d+876be5ec', items: [
  { id: 'hg', n: 'Handgelenke vorbereiten', d: '30 Sek.' }, { id: 'kk', n: 'Katze-Kuh', d: '10x' }, { id: 'bc', n: 'Body Circles im Vierfüßler', d: '5x je Seite' },
  { id: 'bl', n: 'Beast zu Loaded Beast (dynamisch)', d: '10x' }, { id: 'bl', n: 'Beast zu Loaded Beast (dynamisch)', d: '10x' }, { id: 'up', n: 'Unterarmstütz (Forearm Plank)', d: '1 Min.' }] };
const NT_STRETCH = { key: 'nt:stretch', runId: 'lp-7max8ju', format: 'S', trainSec: 510, videoSec: 32, trans: [], engine: 'P1-d+876be5ec', items: [
  { id: 'dl', side: 'R', n: 'Deep Lunge – Knie angehoben', d: '45 Sek. rechts' }, { id: 'dl', side: 'L', n: 'Deep Lunge – Knie angehoben', d: '45 Sek. links' },
  { id: 'sp', n: 'Sphinx', d: '1 Min.' }, { id: 'co', n: 'Cobra', d: '30 Sek.' }, { id: 'hf', side: 'R', n: 'Halber Frosch', d: '1 Min. rechts' }, { id: 'hf', side: 'L', n: 'Halber Frosch', d: '1 Min. links' },
  { id: 'sv', n: 'Sitzende Vorbeuge', d: '1 Min.' }, { id: 'sm', n: 'Schmetterling', d: '2 Min.' }] };
const ntIdea = (format, over) => Object.assign(J(STUB.ideas[0]), { format, videoSec: format === 'F' ? 100 : 40, sequenceClaims: [], movementNeed: null }, over);
const ntCheck = (snap, ideas, sel, prefs, patterns) => CE.checkIdeas({ ideas, selection: Object.assign({ key: ideas[0].key, why: 'x', ranking: ideas.map(i => i.key), distinctness: 'x', comparison: ideas.map(i => ({ key: i.key, strengths: 's', weaknesses: 'w', effort: 'e' })), patternNote: '' }, sel || {}) },
  { start: 'bewegung', format: snap.format, prefs: prefs || {} }, { snap, state: {}, mem: { ideas: [], hooks: [], patterns: patterns || [] } });
await t('Nachtests 10.12.: DO-Regel, Aussagen über die Sequenz, persönliche Aussagen, Messwerte, Zeitangaben, vergleichende Auswahl', () => {
  const sp = (l, u) => l.map(x => x.layer === 'Gesprochene Sprache' || (u && x.layer === 'Text-Overlay') ? { ...x, use: 'verwendet' } : x);
  // DO – Nachtest 5 C „Schlechter Moment“: THINK + DO als Bewegungsimpuls, keine künstliche Trainingsanleitung nötig
  const c5 = ntIdea('S', { key: 'C', goal: 'THINK', goal2: 'DO', doInstruction: false, doseChannel: 'keiner', doseCommunication: null, layers: sp(STUB.ideas[0].layers), opening: { kind: 'sprachlich', description: 'Sofa' },
    keyTexts: [{ role: 'Einstieg', text: 'Ich hab null Bock. Ich mach\'s trotzdem.' }] });
  let r = ntCheck(NT_STRETCH, [c5]).perIdea.C;
  assert.ok(!r.errors.length, 'kein Fehler: ' + r.errors.join('; ')); assert.ok(r.hints.some(h => /Zielklassifizierung prüfen/.test(h)));
  assert.equal(r.textStatus[0], null, 'humorvoller Gegenwartssatz ist keine unbestätigte Biografie');
  // dieselbe Idee mit Mitmach-Anleitung braucht Dosierung im Video
  r = ntCheck(NT_STRETCH, [{ ...c5, doInstruction: true }]).perIdea.C; assert.ok(r.errors.some(e => /Dosierung/.test(e)));
  // DO verbindlich (Nachtest 2): keine Umgehung durch Umklassifizierung, Hauptziel DO ohne Anleitung ungültig
  const hard = { goal: { v: 'DO', hard: true } };
  const c2 = ntIdea('M', { key: 'C', goal: 'WATCH', doInstruction: false });
  assert.ok(ntCheck(NT_MOVES, [c2], null, hard).perIdea.C.errors.some(e => /Vorgabe Ziel DO/.test(e)));
  const a2 = ntIdea('M', { key: 'A', goal: 'DO', doInstruction: false, doseChannel: 'End-Card', doseCommunication: '5 Min. täglich' });
  assert.ok(ntCheck(NT_MOVES, [a2], null, hard).perIdea.A.errors.some(e => /Verbindliches Ziel DO ohne Mitmach-Anleitung/.test(e)));
  // Nachtest 5 D: DO mit Anleitung, Video- und Trainingsdauer im selben Schlusssatz – kein Fehlalarm mehr
  const d5 = ntIdea('S', { key: 'D', goal: 'DO', doInstruction: true, videoSec: 42, doseChannel: 'Sprache', doseCommunication: 'Schlusssatz nennt 8,5 Minuten', layers: sp(STUB.ideas[0].layers),
    keyTexts: [{ role: 'Schlusssatz', text: 'Das hier waren 40 Sekunden. Die Routine dauert 8,5 Minuten. Die Caption hat den Link.' }] });
  r = ntCheck(NT_STRETCH, [d5]).perIdea.D; assert.ok(!r.errors.length, r.errors.join('; '));
  // Nachtest 1 C: behauptete ungleiche Haltezeiten bei symmetrischer Sequenz
  const c1 = ntIdea('F', { key: 'C', goal: 'WATCH', doInstruction: false, premise: 'Die Sequenz beginnt rechts, kehrt links zurück, und die Haltedauer rechts und links ist nicht identisch.', layers: sp(STUB.ideas[0].layers),
    keyTexts: [{ role: 'Schlusssatz', text: 'Rechts. Nochmal.' }] });
  r = ntCheck(NT_FLOW, [c1]).perIdea.C; assert.ok(r.hints.some(h => /Mögliche Falschaussage/.test(h)), 'Fließtext-Muster erkannt (nur Hinweis)');
  r = ntCheck(NT_FLOW, [{ ...c1, sequenceClaims: [{ kind: 'Seitenvergleich', move: 'High Lunge Rotation', value: 'ungleich' }] }]).perIdea.C;
  assert.ok(r.errors.some(e => /widerspricht den Bewegungsdaten: Seitenvergleich/.test(e)), 'strukturierte Aussage: Widerspruch macht ungültig'); assert.equal(r.status, 'ungültig');
  // strukturierter Abgleich je Art
  const S = (claims, snap) => CE.checkSeqClaims(claims, snap).map(x => x.status);
  assert.deepEqual(J(S([{ kind: 'Haltezeit', step: 5, value: '8 Sek.' }, { kind: 'Haltezeit', step: 5, value: '12 Sek.' }, { kind: 'Haltezeit', move: 'Freie Spiralen', value: '8 Sekunden' },
    { kind: 'Seite', step: 3, value: 'rechts' }, { kind: 'Seite', step: 3, value: 'links' }, { kind: 'Reihenfolge', move: 'Low Lunge Rotation', value: 'Freie Spiralen' },
    { kind: 'Reihenfolge', move: 'Freie Spiralen', value: 'Verschränkter Twist' }, { kind: 'Bewegungsname', value: 'Cobra' }, { kind: 'Bewegungsname', value: 'Verschränkter Twist' },
    { kind: 'Trainingsdauer', value: '100 Sek.' }, { kind: 'Trainingsdauer', value: '3 Minuten' }, { kind: 'Seitenvergleich', move: 'High Lunge Rotation', value: 'gleich' }], NT_FLOW)),
    ['stimmt', 'Widerspruch', 'stimmt', 'stimmt', 'Widerspruch', 'stimmt', 'Widerspruch', 'Widerspruch', 'stimmt', 'stimmt', 'Widerspruch', 'stimmt']);
  assert.deepEqual(J(S([{ kind: 'Wiederholungen', move: 'Katze-Kuh', value: '10x' }, { kind: 'Wiederholungen', move: 'Katze-Kuh', value: '12' }, { kind: 'Trainingsdauer', value: '5 Minuten' }, { kind: 'Haltezeit', move: 'Yoga-Zauber', value: '5 Sek.' }], NT_MOVES)),
    ['stimmt', 'Widerspruch', 'stimmt', 'nicht prüfbar']);
  assert.deepEqual(J(S([{ kind: 'Haltezeit', value: '30 Sek.' }], null)), ['Zielwert'], 'Weg B: nur Zielwerte');
  // Kreative Abnahme PR 2, T1: Name in move, Dosierung in value darf nicht als Bewegungsname gelten
  assert.deepEqual(J(S([{ kind: 'Bewegungsname', move: 'Verschränkter Twist', value: '8 Sek.' }, { kind: 'Bewegungsname', move: 'Low Lunge Rotation', value: '1x rechts' },
    { kind: 'Bewegungsname', value: '8 Sek.' }, { kind: 'Bewegungsname', move: 'Cobra', value: '8 Sek.' }, { kind: 'Bewegungsname', move: 'Twist', value: 'Verschränkter Twist' }], NT_FLOW)),
    ['stimmt', 'stimmt', 'nicht prüfbar', 'Widerspruch', 'stimmt']);
  // Messwerte: Nachtest 1 B (geschätzte Bogenlängen) unbestätigt; echte Messung im Dreh bleibt möglich
  const b1 = ntIdea('F', { key: 'B', goal: 'WATCH', doInstruction: false, layers: sp(STUB.ideas[0].layers, true), production: { needs: ['vorhandenes Equipment', 'praktische Prüfung'], note: 'Die Zahlenwerte müssen vor dem Dreh plausibel berechnet oder geschätzt werden.' },
    keyTexts: [{ role: 'Overlay', text: '38 cm' }, { role: 'Overlay', text: '147 cm' }] });
  r = ntCheck(NT_FLOW, [b1]).perIdea.B; assert.deepEqual(J(r.textStatus), ['Messwert, unbestätigt', 'Messwert, unbestätigt']); assert.ok(r.hints.some(h => /Messwerte ohne Grundlage/.test(h))); assert.ok(!r.errors.length);
  r = ntCheck(NT_FLOW, [{ ...b1, premise: 'Oliver misst mit einem Maßband, wie weit die Schulter wandert.', production: { needs: ['praktische Prüfung'], note: 'Maßband, Messung im Dreh' } }]).perIdea.B;
  assert.deepEqual(J(r.textStatus), ['Messung im Dreh erforderlich', 'Messung im Dreh erforderlich']);
  // Persönliche Aussagen: Nachtest 4 C „Ich auch, früher.“ und KI-Kennzeichnung
  const c4 = ntIdea('F', { key: 'C', goal: 'THINK', doInstruction: false, layers: sp(STUB.ideas[0].layers), keyTexts: [{ role: 'Dialog', text: 'So dreht eigentlich jeder. Ich auch, früher.' }, { role: 'Schlusssatz', text: 'Na, Moin.', personal: true }, { role: 'Einstieg', text: 'Eine Regel: Der Kopf dreht nicht mit.' }] });
  r = ntCheck(NT_FLOW, [c4]).perIdea.C; assert.deepEqual(J(r.textStatus), ['persönlich, unbestätigt', 'persönlich, unbestätigt', null]); assert.ok(r.hints.some(h => /2 tragende Texte persönlich, unbestätigt/.test(h))); assert.ok(!r.errors.length, 'persönliche Texte bleiben erlaubt');
  // Auswahl: vergleichende Beurteilung vollständig; häufiges Muster nur mit Begründung
  const two = [ntIdea('F', { key: 'A', doInstruction: false, keyTexts: [{ role: 'Schlusssatz', text: 'Alles drin.' }], layers: sp(STUB.ideas[0].layers) }), ntIdea('F', { key: 'D', doInstruction: false })];
  const freq = ['Stille Bewegung plus ein Satz (15× in den letzten Läufen)'];
  let g = ntCheck(NT_FLOW, two, { key: 'A' }, {}, freq).global.map(x => x.text);
  assert.ok(g.some(x => /zuletzt häufige Muster „Stille Bewegung plus ein Satz“ ohne Begründung/.test(x)));
  g = ntCheck(NT_FLOW, two, { key: 'A', patternNote: 'Der Satz ist hier die Auflösung des Experiments, D bleibt atmosphärisch.' }, {}, freq).global.map(x => x.text);
  assert.ok(!g.some(x => /häufige Muster/.test(x)), 'mit Begründung kein Hinweis, wiederkehrende Mechanik darf gewinnen');
  g = ntCheck(NT_FLOW, two, { key: 'D', comparison: [{ key: 'D', strengths: 's', weaknesses: 'w', effort: 'e' }] }, {}, freq).global.map(x => x.text);
  assert.ok(g.some(x => /Vergleichende Beurteilung fehlt für A/.test(x)));
});
await t('Versionen getrennt: Content-Engine-Dateien sind nicht Teil der Movement-Version; PR 2 verändert nur die Content-Version', () => {
  const V = require('../scripts/versions.js'); assert.ok(!V.MOVEMENT_FILES.some(f => /content/.test(f))); assert.deepEqual(V.CONTENT_FILES, ['src/content_engine.js', 'src/content_dev.js', 'netlify/lib/content-ai.mjs']);
  assert.ok(V.MOVEMENT_FILES.includes('netlify/lib/brain.mjs'), 'brain.mjs ist generierungsrelevant');
  assert.equal(V.MOVEMENT_PHASE + '+' + V.movementHash((f) => fs.readFileSync(f, 'utf8')), 'P1-d+2a866393', 'Movement-Engine-Version unverändert');
  assert.notEqual(V.contentHash((f) => fs.readFileSync(f, 'utf8')), 'c6aea804', 'Content-Engine-Version bewusst neu (CE2-a)');
});
console.log(n + ' Content-Engine-Tests bestanden');
})().catch(e => { console.error(e); process.exit(1); });
