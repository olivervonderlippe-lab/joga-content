// Content Engine PR 2, Creative Development: Übernahme, Ausarbeitung, Varianten, Prüfung, Review, Revision, Versionen,
// Wiederaufnahme, Serverbestätigung, Status, Familie, Alternative, Speicher. Ohne Netz und ohne Kosten.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = { console, TextEncoder }; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js', 'src/content_engine.js', 'src/content_dev.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.CE=CE;this.CD=CD;this.LABI=LABI;', ctx);
const CE = ctx.CE, CD = ctx.CD, LABI = ctx.LABI;
const J = (x) => JSON.parse(JSON.stringify(x));
const runs = J(require('./fixtures/pipeline_runs_2026-12-06.json').runs);
const STUB = require('./fixtures/ce_explore_stub.json'), DEV = require('./fixtures/ce_develop_stub.json'), REV = require('./fixtures/ce_review_stub.json');
let n = 0; const t = async (name, fn) => { try { await fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
const valid = (f) => runs.find(r => r.params.format === f && r.result && r.result.valid);
const mark = (x) => { const o = J(x); ['text', 'staging', 'lead', 'principle', 'why'].forEach(k => { if (typeof o[k] === 'string') o[k] += ' (überarbeitet)'; }); return o; };
// KI-Ersatz: Ausarbeitung, Review, selektive Änderungen (liefert zusätzlich einen eigenmächtig geänderten Titel, der ignoriert werden muss)
function ai(over = {}) {
  return (type, p) => {
    if (type === 'ceReview') return J(over.review || REV);
    const j = J(over.develop || DEV); const v = p.format === 'F' ? 60 : 30; j.concept.videoSec = v; j.dramaturgy.flow[1].to = v; j.minimal.shots[0].to = v; if (j.enhanced && j.enhanced.shots) j.enhanced.shots[1].to = v;
    if (['regen', 'apply', 'revision'].includes(p.mode)) { const o = { claims: [], followUps: [], changeNote: 'Überarbeitet', concept: { ...p.concept.concept, title: 'Eigenmächtig geänderter Titel' } };
      (p.targets || []).forEach(k => { o[k] = over.regen && over.regen[k] ? J(over.regen[k]) : mark(p.concept[k]); }); return o; }
    if (p.mode === 'alternative') { j.concept.title = 'Alternative'; j.concept.expression = 'PLAYFUL'; }
    if (p.mode === 'family') { j.concept.title = 'Familienmitglied'; j.sharedFootage = { shared: ['Einstellung 1'], extraShots: ['Detail'], extraEffort: '5 Min.', worth: 'ja' }; }
    return j;
  };
}
// Umgebung: synchroner Datensatz-Speicher (wie in der Oberfläche), zählende KI-Aufrufe, Serverbestätigung steuerbar
async function env(format = 'M', over = {}) {
  let S = { labEngineRuns: J(runs), labConcepts: [], labConceptIndex: [], labMoveSnaps: {}, content: [] };
  if (over.runPatch) over.runPatch(S.labEngineRuns.find(r => r.id === valid(format).id));
  let u = 0, clock = Date.parse('2026-12-12T16:00:00Z');
  const calls = { ki: 0, poll: 0, types: [], ensure: 0, params: {} };
  const answer = ai(over);
  const d = { calls, get S() { return S; }, set S(v) { S = v; },
    get: (id) => (S.labConcepts || []).find(c => c.id === id), state: () => S,
    patch: (id, fn) => { const cur = J((S.labConcepts || []).find(c => c.id === id)); const nx = fn(cur); S = CE.store(S, nx); return nx; },
    ensureSaved: async (pred) => { calls.ensure++; if (over.noSync) return 'zeit'; return pred(S) ? 'ok' : 'nicht im Zustand'; },
    ki: async (type, params, jobId) => { calls.ki++; calls.types.push(type + (type === 'ceDevelop' ? ':' + params.mode : '')); calls.params[type] = params; calls.lastJob = jobId;
      const e = over.kiErr && over.kiErr(type, params, calls); if (e) throw e;
      return { json: answer(type, params), usage: { input_tokens: 5000, output_tokens: 3000 }, ms: 1000 }; },
    poll: async (jobId, type) => { calls.poll++; const p = calls.params[type] || {}; return { json: answer(type, p), usage: { input_tokens: 5000, output_tokens: 3000 }, ms: 1000 }; },
    uid: () => 'u' + (++u), now: () => new Date(clock += 1000).toISOString(),
    usage: (type, x, phase, run) => x && x.usage ? [{ type, phase, run, in: x.usage.input_tokens || 0, out: x.usage.output_tokens || 0, cr: 0, cw: 0 }] : [],
    cost: (l) => (l || []).reduce((s, e) => s + (e.in * 3 + e.out * 15) / 1e6, 0) };
  // Creative-Core-Lauf Weg A für die Sequenz
  const j = J(STUB); j.ideas.forEach(i => { i.format = format; i.videoSec = format === 'F' ? 60 : 30; });
  const ceDeps = { ki: async () => ({ json: J(j), usage: { input_tokens: 1, output_tokens: 1 }, ms: 1 }), poll: async () => ({ json: J(j) }), save: (r) => { S = CE.store(S, r); }, uid: d.uid, now: d.now, usage: d.usage, cost: d.cost };
  const p = CE.resolve({ start: 'bewegung', runId: valid(format).id }, 'gezielt', S);
  const rec = await CE.run(p, S, ceDeps);
  return { d, recId: rec.id };
}
const devOf = (d, recId, devId) => CD.devOf(d.get(recId), devId);

(async () => {
await t('Version: CE2-a, content_dev.js in der Content-Version; Movement-Version unverändert P1-d+2a866393', () => {
  const V = require('../scripts/versions.js');
  assert.equal(V.CONTENT_PHASE, 'CE2-a'); assert.ok(V.CONTENT_FILES.includes('src/content_dev.js')); assert.ok(!V.MOVEMENT_FILES.includes('src/content_dev.js'));
  assert.equal(V.MOVEMENT_PHASE + '+' + V.movementHash((f) => fs.readFileSync(f, 'utf8')), 'P1-d+2a866393');
});
await t('Produktionsprofil: falsche Geräte entfernt, neue Ausstattung, Räume, Setups, Kamerabewegungen, Drohne nicht freigegeben', () => {
  const pf = CE.PROFILE_DEFAULT, names = pf.items.map(x => x.name).join(' | ');
  assert.ok(!/pocket|iphone duo|dji mic|weitere insta/i.test(names), names);
  ['iPhone', 'Insta360 Luna Pro', 'Insta360 GO Ultra', 'DJI Neo 2', 'iFootage Pico Pro', 'C-Rope CreatorPod', 'Pro-Mikrofon', 'ChillBeam', 'NEEWER 80 W', 'Softbox', '72-Wh', '100-W'].forEach(x => assert.ok(names.includes(x), x));
  const drone = pf.items.find(x => /Neo 2/.test(x.name)), slider = pf.items.find(x => /Pico Pro/.test(x.name));
  assert.equal(drone.uses.length, 0); assert.ok(drone.safety); assert.ok(drone.open.some(o => /autonom/.test(o))); assert.equal(slider.uses.length, 0); assert.ok(slider.open.some(o => /Kompatibilität/.test(o)));
  const txt = CE.profileText(pf); assert.match(txt, /3,60 m/); assert.match(txt, /Doppelflügeltür/); assert.match(txt, /JOGA REVEAL/); assert.match(txt, /Setup|Klassische Ganzkörperaufnahme/); assert.match(txt, /keine Anwendung praktisch bestätigt/);
  // bearbeitetes v1-Profil verliert nur die nachweislich falschen Geräte
  const m = CE.profileOf({ labProfile: { v: 1, items: [{ kind: 'Kamera', name: 'DJI Pocket 3', ok: true }, { kind: 'Requisite', name: 'Klappbarer Hocker', ok: true }] } });
  assert.ok(!m.items.some(x => /Pocket/.test(x.name))); assert.ok(m.items.some(x => x.name === 'Klappbarer Hocker')); assert.equal(m.migratedFrom, 1);
});
await t('Produktionsstufen: neue Korridore QUICK 5–10, CREATIVE 10–25, SIGNATURE 25–60 Min.', () => {
  assert.deepEqual(J(CE.EFFORT_MIN), { QUICK: [5, 10], CREATIVE: [10, 25], SIGNATURE: [25, 60] });
  assert.match(CE.EFFORT.map(x => x[1]).join(' '), /QUICK \(ca\. 5–10 Min\.\).*CREATIVE \(ca\. 10–25 Min\.\).*SIGNATURE \(ca\. 25–60 Min\.\)/);
});
await t('Snapshot: Anforderungen „nicht erfasst“ bei Läufen vor PR 1b, sonst Quelle und Status; Pausen', () => {
  const r = J(valid('M')); assert.equal(CE.snapOf(r).req.state, 'nicht erfasst');
  r.engineVersion = 'P1-d+2a866393'; assert.equal(CE.snapOf(r).req.state, 'keine');
  r.params.req = { excl: ['hand'], equip: [], space: null }; r.params.reqSource = { kind: 'manuell' }; r.result.requirements = [{ key: 'hand', label: 'ohne Handstütz', status: 'fachliche Bestätigung erforderlich' }];
  const q = CE.snapOf(r).req; assert.equal(q.state, 'erfasst'); assert.deepEqual(J(q.excl), ['hand']); assert.equal(q.status[0].status, 'fachliche Bestätigung erforderlich'); assert.equal(q.source.kind, 'manuell');
  assert.ok('rest' in CE.snapOf(r)); assert.equal(CE.reqOfSnap({}).state, 'nicht erfasst');
});
await t('Übernahme: nur Konzepte mit Bewegungssequenz; Idee bleibt unverändert, Referenz und Snapshot', async () => {
  const { d, recId } = await env('M'); const rec = d.get(recId);
  assert.ok(CD.canDevelop(rec, d.S).ok); assert.ok(!CD.canDevelop({ ...rec, moveRef: null }, d.S).ok);
  const before = J(rec.ideas); const r = await CD.develop(recId, {}, d); assert.ok(r.devId);
  assert.deepEqual(J(d.get(recId).ideas), before, 'Creative-Core-Ideen unverändert');
  const dev = devOf(d, recId, r.devId); assert.equal(dev.ideaKey, rec.pick.key); assert.equal(dev.moveRef.snap, rec.moveRef.snap); assert.equal(dev.idea.title, CE.ideaOf(rec).title);
});
await t('Standardablauf: genau zwei KI-Aufrufe (Ausarbeitung + Review), MINIMAL Standard, Varianten im selben Aufruf, Serverbestätigung vor jedem Start', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d); const dev = devOf(d, recId, r.devId);
  assert.deepEqual(d.calls.types, ['ceDevelop:develop', 'ceReview']); assert.equal(d.calls.ensure, 2);
  assert.equal(dev.versions.length, 1); assert.equal(dev.selected, 1); assert.equal(dev.variant, 'MINIMAL'); assert.equal(dev.settings.effort, 'QUICK'); assert.equal(dev.settings.autoRevision, false);
  const v = dev.versions[0]; assert.ok(CD.isVariant(v.areas.minimal) && CD.isVariant(v.areas.enhanced));
  assert.equal(v.tech.perVariant.MINIMAL.status, 'technisch bereit'); assert.equal(v.tech.perVariant.ENHANCED.status, 'Voraussetzungen offen');
  assert.ok(v.tech.perVariant.ENHANCED.prereq.some(p => /Mechanische Kompatibilität/.test(p.kind)));
  assert.ok(v.tech.perVariant.ENHANCED.hints.some(h => /Abweichung: CREATIVE statt QUICK/.test(h)));
  assert.equal(v.review.verdict, 'Verbesserungsbedarf'); assert.equal(v.review.forHash, CD.versionHash(v)); assert.equal(CD.creativeOf(dev, 1).status, 'Verbesserungsbedarf');
  assert.equal(dev.editorial.status, 'entwurf', 'keine automatische Freigabe'); assert.equal(CD.readiness(dev, 1, 'MINIMAL').status, 'technisch bereit, redaktionell nicht freigegeben');
  assert.ok(dev.ops.every(o => o.status === 'fertig' && o.cost > 0 && /^cd-/.test(o.jobId)) && dev.ops.length === 2); assert.ok(dev.chain.done);
});
await t('Parameter und Prompts: Review ohne Selbsteinschätzung; Sequenz, Anforderungen, Profil; keine Referenzbeispiele als Vorlage', async () => {
  const { d, recId } = await env('M'); await CD.develop(recId, {}, d);
  const pd = d.calls.params.ceDevelop, pr = d.calls.params.ceReview;
  assert.match(pd.sequence, /^1\. /); assert.ok(pd.profile.includes('Pico Pro')); assert.equal(pd.requirements.state, 'nicht erfasst'); assert.equal(pd.settings.effort, 'QUICK');
  assert.ok(!JSON.stringify(pr).includes(DEV.selfAssessment), 'Selbsteinschätzung nicht im Review'); assert.ok(pr.concept.minimal && pr.concept.enhanced && pr.tech.variants.ENHANCED);
  const ai = await import('../netlify/lib/content-ai.mjs');
  const all = ai.CE_DEV_RULES + ai.CE_REVIEW_RULES + ai.cePrompt('ceDevelop', pd) + ai.cePrompt('ceReview', pr);
  assert.ok(!/Klappstuhl|Kühlschrank|DIE ACHSE/i.test(all), 'keine Referenzbeispiele');
  assert.match(ai.CE_DEV_RULES, /minimal/); assert.match(ai.CE_DEV_RULES, /enhanced\.skip/); assert.match(ai.CE_DEV_RULES, /Drohne/); assert.match(ai.CE_REVIEW_RULES, /MINIMAL und ENHANCED/);
  assert.match(ai.cePrompt('ceReview', pr), /beider Produktionsvarianten in diesem einen Review/);
});
await t('Serverbestätigung fehlt: kein KI-Auftrag, keine Kosten, Auftrag als „nicht gestartet“ sichtbar', async () => {
  const { d, recId } = await env('M', { noSync: true }); const r = await CD.develop(recId, {}, d); const dev = devOf(d, recId, r.devId);
  assert.equal(d.calls.ki, 0); assert.equal(dev.ops[0].status, 'nicht gestartet'); assert.match(dev.ops[0].error.error, /keine Kosten/); assert.ok(!dev.ops[0].cost);
});
await t('Review schlägt fehl: Ausarbeitung bleibt erhalten, keine erneute Ausarbeitung', async () => {
  const { d, recId } = await env('M', { kiErr: (type) => type === 'ceReview' ? Object.assign(new Error('x'), { rec: { stage: 'api', error: 'Testfehler', usage: { input_tokens: 10, output_tokens: 0 } } }) : null });
  const r = await CD.develop(recId, {}, d); const dev = devOf(d, recId, r.devId);
  assert.deepEqual(d.calls.types, ['ceDevelop:develop', 'ceReview']); assert.equal(dev.versions.length, 1); assert.equal(dev.selected, 1);
  assert.equal(dev.ops[1].status, 'Fehler'); assert.ok(dev.chain.done); assert.match(dev.chain.note, /Ausarbeitung bleibt erhalten/); assert.equal(CD.creativeOf(dev, 1).status, 'nicht geprüft');
});
await t('Wiederaufnahme: unterbrochener Auftrag wird nur abgefragt, kein neuer Auftrag, Kette läuft weiter', async () => {
  let first = true; const { d, recId } = await env('M', { kiErr: (type) => { if (type === 'ceDevelop' && first) { first = false; return Object.assign(new Error('z'), { rec: { stage: 'zeit', error: 'Keine Antwort' } }); } return null; } });
  const r = await CD.develop(recId, {}, d); let dev = devOf(d, recId, r.devId);
  assert.equal(dev.ops[0].status, 'Fehler'); assert.equal(dev.ops[0].error.stage, 'zeit'); assert.ok(!dev.ops[0].cost, 'keine Kosten für einen evtl. noch laufenden Auftrag');
  const job = dev.ops[0].jobId; await CD.resume(recId, r.devId, d); dev = devOf(d, recId, r.devId);
  assert.equal(d.calls.poll, 1); assert.deepEqual(d.calls.types, ['ceDevelop:develop', 'ceReview']); assert.equal(dev.ops[0].jobId, job); assert.equal(dev.ops[0].status, 'fertig'); assert.equal(dev.versions.length, 1);
  await CD.resume(recId, r.devId, d); assert.equal(d.calls.poll, 1); assert.equal(d.calls.ki, 2, 'doppelte Wiederaufnahme startet nichts');
});
await t('Automatische Revision: höchstens eine je Ausarbeitung, danach erneutes Review; Revision nur gewählt, wenn nicht schwächer', async () => {
  const good = J(REV); good.verdict = 'überzeugend'; let rv = 0;
  const { d, recId } = await env('M', {}); const answerReview = () => (++rv === 1 ? J(REV) : good);
  const ki0 = d.ki; d.ki = async (type, p, id) => type === 'ceReview' ? (d.calls.ki++, d.calls.types.push(type), { json: answerReview(), usage: { input_tokens: 1, output_tokens: 1 }, ms: 1 }) : ki0(type, p, id);
  const r = await CD.develop(recId, { settings: { autoRevision: true } }, d); const dev = devOf(d, recId, r.devId);
  assert.deepEqual(d.calls.types, ['ceDevelop:develop', 'ceReview', 'ceDevelop:revision', 'ceReview']);
  assert.equal(dev.versions.length, 2); assert.deepEqual(J(dev.versions[1].changed), ['caption']); assert.equal(dev.selected, 2); assert.match(dev.chain.note, /Revision gewählt/);
  // Standard: ohne Automatik keine Revision
  const e2 = await env('M'); await CD.develop(e2.recId, {}, e2.d); assert.equal(e2.d.calls.types.length, 2);
});
await t('Ungültige Revision verdrängt nie die gültige Fassung', async () => {
  const { d, recId } = await env('M', { regen: { caption: { text: 'Mit Emoji 😀', hashtags: [], keywords: [] } } });
  const r = await CD.develop(recId, { settings: { autoRevision: true } }, d); const dev = devOf(d, recId, r.devId);
  assert.equal(dev.versions[1].tech.status, 'ungültig'); assert.equal(dev.selected, 1); assert.match(dev.chain.note, /ungültig/); assert.deepEqual(d.calls.types, ['ceDevelop:develop', 'ceReview', 'ceDevelop:revision']);
});
await t('Selektive Regenerierung: nur Zielbereiche ändern sich, eigenmächtige Änderungen werden ignoriert, Review veraltet', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d); const k0 = d.calls.ki;
  await CD.regenerate(recId, r.devId, ['caption'], 'kürzer', d); const dev = devOf(d, recId, r.devId);
  assert.equal(d.calls.ki, k0 + 1); assert.equal(dev.versions.length, 2); const v2 = dev.versions[1];
  assert.deepEqual(J(v2.changed), ['caption']); assert.deepEqual(J(v2.meta.ignored), ['concept']); assert.equal(v2.by, 'regeneration'); assert.equal(v2.base, 1);
  const f1 = CD.full(dev, 1).areas, f2 = CD.full(dev, 2).areas; assert.equal(f2.concept.title, f1.concept.title); assert.match(f2.caption.text, /überarbeitet/);
  assert.equal(CD.hash(f2.minimal), CD.hash(f1.minimal)); assert.equal(CD.hash(f2.enhanced), CD.hash(f1.enhanced));
  assert.equal(CD.creativeOf(dev, 2).status, 'veraltet nach relevanter Änderung'); assert.equal(dev.selected, 2); assert.equal(d.calls.params.ceDevelop.targets[0], 'caption');
  assert.deepEqual(J(d.calls.params.ceDevelop.protectedAreas), CD.AREAS.filter(k => k !== 'caption'));
});
await t('Varianten getrennt bearbeitbar: ENHANCED ändert MINIMAL nicht und umgekehrt', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d);
  await CD.regenerate(recId, r.devId, ['enhanced'], '', d); let dev = devOf(d, recId, r.devId); assert.deepEqual(J(dev.versions[1].changed), ['enhanced']); assert.deepEqual(J(dev.versions[1].variants), ['ENHANCED']);
  await CD.regenerate(recId, r.devId, ['minimal'], '', d); dev = devOf(d, recId, r.devId); assert.deepEqual(J(dev.versions[2].changed), ['minimal']);
  assert.equal(CD.hash(CD.full(dev, 3).areas.enhanced), CD.hash(CD.full(dev, 2).areas.enhanced));
});
await t('Manuelle Bearbeitung: ohne KI-Aufruf, neue Version, Review veraltet, Freigabe gilt nicht für die neue Version', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d); const k0 = d.calls.ki;
  let dev = devOf(d, recId, r.devId); dev = CD.setEditorial(dev, 'freigegeben', 'x'); assert.equal(dev.editorial.version, 1); assert.equal(dev.editorial.variant, 'MINIMAL');
  const cap = { ...CD.full(dev, 1).areas.caption, text: 'Von Oliver geschrieben.' };
  const m = CD.manualEdit(dev, 'caption', cap, { now: 'y' }, { snap: CD.snapOf(d.get(recId), d.S), pf: CE.profileOf(d.S) });
  assert.equal(d.calls.ki, k0); assert.equal(m.version, 2); assert.equal(m.dev.versions[1].by, 'manuell'); assert.equal(CD.creativeOf(m.dev, 2).status, 'veraltet nach relevanter Änderung');
  assert.equal(m.dev.editorial.status, 'ausgewählt'); assert.match(m.dev.editorial.history.slice(-1)[0].note, /Freigabe galt Version 1/);
  assert.ok(CD.manualEdit(m.dev, 'caption', cap, { now: 'z' }, {}).unchanged, 'gleicher Inhalt erzeugt keine Version');
});
await t('Regenerierung ohne inhaltliche Änderung erzeugt keine leere Version', async () => {
  const { d, recId } = await env('M', { regen: { caption: J(DEV.caption) } }); const r = await CD.develop(recId, {}, d);
  await CD.regenerate(recId, r.devId, ['caption'], '', d); const dev = devOf(d, recId, r.devId);
  assert.equal(dev.versions.length, 1); assert.equal(dev.selected, 1); const op = dev.ops.slice(-1)[0]; assert.equal(op.status, 'fertig'); assert.match(op.note, /Keine inhaltliche Änderung/); assert.ok(op.cost > 0);
});
await t('Abhängigkeiten: Folgeänderungen werden erkannt und ausgewiesen', () => {
  assert.deepEqual(J(CD.dependents(['caption'])), []); assert.deepEqual(J(CD.dependents(['language'])), ['sound', 'minimal', 'enhanced']);
  assert.ok(CD.dependents(['concept']).includes('minimal') && CD.dependents(['concept']).includes('enhanced')); assert.deepEqual(J(CD.dependents(['enhanced'])), []);
});
await t('Review-Empfehlungen gezielt umsetzen, keine Pflicht zur Übernahme aller Empfehlungen', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d);
  const out = await CD.applySuggestions(recId, r.devId, ['s1'], [], d); assert.ok(out.ok); const dev = devOf(d, recId, r.devId);
  assert.equal(dev.versions[1].by, 'review-umsetzung'); assert.deepEqual(J(dev.versions[1].changed), ['caption']); assert.deepEqual(J(d.calls.params.ceDevelop.suggestions), [REV.suggestions[0].text]);
});
await t('Redaktion und Produktionsbereitschaft: getrennte Status, Freigabe genau einer Version und Variante', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d); let dev = devOf(d, recId, r.devId);
  assert.equal(CD.readiness(dev, 1, 'ENHANCED').status, 'Voraussetzungen offen');
  dev = CD.setEditorial(dev, 'freigegeben', 'x'); assert.equal(CD.readiness(dev, 1, 'MINIMAL').status, 'produktionsbereit'); assert.equal(CD.readiness(dev, 1, 'ENHANCED').status, 'Voraussetzungen offen');
  dev = CD.setVariant(dev, 'ENHANCED', 'y'); dev = CD.setEditorial(dev, 'zurückgestellt', 'z'); assert.equal(dev.editorial.version, null); assert.equal(dev.variant, 'ENHANCED');
  assert.deepEqual(J(CD.EDITORIAL), ['entwurf', 'ausgewählt', 'zurückgestellt', 'freigegeben', 'verworfen']);
});
// Prüfung im Detail: auf Basis der Fixture-Ausarbeitung
const baseAreas = () => { const j = J(DEV); const o = {}; CD.AREAS.forEach(k => { o[k] = j[k]; }); return o; };
const snapM = () => CE.snapOf(J(valid('M')));
await t('Prüfung: ENHANCED-Voraussetzungen blockieren MINIMAL nicht; gemeinsame Probleme betreffen beide', () => {
  const a = baseAreas(); const c = CD.check(a, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' } });
  assert.equal(c.perVariant.MINIMAL.status, 'technisch bereit'); assert.equal(c.perVariant.ENHANCED.status, 'Voraussetzungen offen');
  a.caption.text += ' 😀'; const c2 = CD.check(a, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' } });
  assert.equal(c2.status, 'ungültig'); assert.equal(c2.perVariant.MINIMAL.status, 'ungültig'); assert.equal(c2.perVariant.ENHANCED.status, 'ungültig');
  const b = baseAreas(); b.language.lines.push({ kind: 'Gesprochen', text: 'Ich hatte früher jahrelang Rücken.', from: 3, to: 6 });
  const c3 = CD.check(b, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: {} }); assert.ok(c3.confirmations.some(x => x.kind === 'persönlich' && x.open)); assert.equal(c3.perVariant.MINIMAL.status, 'Voraussetzungen offen'); assert.ok(c3.nonComp.length);
  const k = c3.confirmations.find(x => x.kind === 'persönlich').key; const c4 = CD.check(b, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: {}, confirmed: { [k]: { at: 'x' } } }); assert.equal(c4.perVariant.MINIMAL.status, 'technisch bereit');
});
await t('Prüfung: Stufen, Abweichung, Zeiten, Texte, Hashtags, textfreie Konzepte gleichwertig', () => {
  const P = (a, st) => CD.check(a, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: st || { effort: 'QUICK' } });
  let a = baseAreas(); a.minimal.level = 'CREATIVE'; assert.ok(P(a).perVariant.MINIMAL.errors.some(e => /MINIMAL überschreitet/.test(e)));
  a = baseAreas(); a.enhanced.deviation = false; assert.ok(P(a).perVariant.ENHANCED.errors.some(e => /nicht als Abweichung/.test(e)));
  a = baseAreas(); assert.ok(!P(a, { effort: 'CREATIVE' }).perVariant.ENHANCED.errors.length, 'CREATIVE gewählt: keine Abweichung');
  a = baseAreas(); a.enhanced.level = 'QUICK'; a.enhanced.deviation = false; assert.ok(!P(a).perVariant.ENHANCED.errors.length, 'ENHANCED darf QUICK sein');
  a = baseAreas(); a.minimal.shots[0].to = 99; assert.ok(P(a).perVariant.MINIMAL.errors.some(e => /nicht im Video/.test(e)));
  a = baseAreas(); a.caption.hashtags = ['a', 'b', 'c', 'd', 'e', 'f']; assert.ok(P(a).errors.some(e => /Hashtags/.test(e)));
  a = baseAreas(); a.language.lines[0].text = 'Hier einen starken Hook einsetzen …'; assert.ok(P(a).errors.some(e => /nicht ausformuliert/.test(e)));
  a = baseAreas(); a.language = { mode: 'keine', lines: [], doseInfo: null, why: 'Bewegung spricht für sich' }; const c = P(a); assert.equal(c.errors.length, 0); assert.equal(c.perVariant.MINIMAL.status, 'technisch bereit');
  a = baseAreas(); a.enhanced = { skip: 'Zusatztechnik verbessert die Idee nicht' }; const s = P(a); assert.equal(s.perVariant.ENHANCED.status, 'entfällt'); assert.equal(s.status, 'technisch gültig');
  a = baseAreas(); a.enhanced = { skip: '' }; assert.ok(P(a).perVariant.ENHANCED.errors.length, 'Verzicht nur mit Begründung');
  a = baseAreas(); a.enhanced.addedValue = ''; assert.ok(P(a).perVariant.ENHANCED.errors.some(e => /Mehrwert/.test(e)));
  a = baseAreas(); assert.ok(CD.check(a, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' }, schemaNotes: ['ergebnis.caption.hashtags: höchstens 5 Einträge'] }).hints.some(h => /wich vom Schema ab/.test(h)), 'Schema-Notizen als Hinweis');
  a = baseAreas(); a.caption.hashtags = ['a', 'b', 'c', 'd', 'e', 'f']; assert.ok(P(a).errors.some(e => /Hashtags/.test(e)), 'mehr als 5 Hashtags bleibt ein Fehler');
  a = baseAreas(); delete a.minimal.minutes; { const pm = P(a).perVariant.MINIMAL; assert.ok(pm.todo.some(h => /Aufwandsschätzung fehlt/.test(h)) && pm.status === 'Voraussetzungen offen', 'Abnahme T4: fehlende Schätzung sichtbar, blockiert Produktionsbereitschaft'); }
});
await t('Prüfung (Korrekturauftrag 3): DO primär oder sekundär verlangt eine nutzbare Anleitung im Video – je Übung, Seiten, Trainingsdauer, je Variante', () => {
  const sn = snapM(); const P = (a, idea) => CD.check(a, { snap: sn, pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' }, claims: a.__claims || [], idea });
  const full = (a) => { a.language.doseInfo = { channel: 'Overlay', text: 'Routine insgesamt ' + CE.fmtSec(sn.trainSec), trainingSec: sn.trainSec, videoVsTraining: 'Overlay am Anfang: Video zeigt Ausschnitte, Routine dauert ' + CE.fmtSec(sn.trainSec) };
    a.language.doseItems = sn.items.map((x, i) => ({ step: i + 1, move: x.n, dose: x.d + ' je Seite', channel: 'Overlay', from: 1, to: 2 }));
    a.language.lines.push({ kind: 'Overlay', text: 'Routine insgesamt ' + CE.fmtSec(sn.trainSec), from: 1, to: 3 });
    a.minimal.doseVisible = true; a.minimal.doseHow = 'Overlay je Übung'; a.enhanced.doseVisible = true; a.enhanced.doseHow = 'Overlay je Übung'; return a; };
  let a = baseAreas(); a.concept.goal = 'DO'; let c = P(a); assert.ok(c.errors.some(e => /DO: Dosierung und tatsächliche/.test(e))); assert.ok(c.nonComp.length);
  a = full(baseAreas()); a.concept.goal = 'DO'; c = P(a); assert.deepEqual(c.errors.filter(e => /DO/.test(e)), [], 'vollständige Anleitung: keine DO-Fehler'); assert.ok(!c.perVariant.MINIMAL.errors.length && !c.perVariant.ENHANCED.errors.length);
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseInfo.channel = 'Caption'; assert.ok(P(a).errors.some(e => /nur in der Caption/.test(e)), 'Caption ersetzt nicht');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseItems.pop(); assert.ok(P(a).errors.some(e => /Dosierung im Video fehlt für Schritt/.test(e)), 'jede relevante Übung');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseItems[0].channel = 'Caption'; assert.ok(P(a).errors.some(e => /fehlt für Schritt 1/.test(e)), 'Caption-Dosierung zählt nicht');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseInfo.trainingSec = sn.trainSec * 3; assert.ok(P(a).errors.some(e => /genannte Trainingsdauer/.test(e)));
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseInfo.trainingSec = Math.round(sn.trainSec / 60) * 60; assert.ok(!P(a).errors.some(e => /Trainingsdauer/.test(e)), 'kommunikative Rundung zulässig');
  a = full(baseAreas()); a.concept.goal = 'DO'; delete a.language.doseInfo.trainingSec; assert.ok(!P(a).errors.some(e => /Trainingsdauer/.test(e)), 'Korrekturrunde: maßgeblich ist das Video, nicht das Nachweisfeld');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.lines.pop(); assert.ok(P(a).errors.some(e => /Trainingsdauer .* wird im Video nicht ausdrücklich vermittelt/.test(e)), 'Trainingsdauer nur im Nachweisfeld genügt nicht');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseInfo.videoVsTraining = ''; assert.ok(P(a).errors.some(e => /nicht eindeutig unterschieden/.test(e)));
  a = full(baseAreas()); a.concept.goal = 'DO'; a.minimal.doseVisible = false; c = P(a); assert.ok(c.perVariant.MINIMAL.errors.some(e => /nicht sichtbar/.test(e)) && !c.perVariant.ENHANCED.errors.length, 'je Variante separat');
  a = full(baseAreas()); a.concept.goal = 'DO'; a.enhanced.doseHow = ''; assert.ok(P(a).perVariant.ENHANCED.errors.some(e => /nicht beschrieben/.test(e)));
  a = full(baseAreas()); a.concept.goal = 'DO'; a.enhanced = { skip: 'kein Mehrwert' }; assert.ok(!P(a).perVariant.ENHANCED.errors.length, 'entfallenes ENHANCED braucht keine Anleitung');
  // Nebenziel DO verpflichtet ebenfalls (Abnahme T3: THINK + DO ohne Anleitung)
  const d = baseAreas(); d.concept.goal = 'THINK'; d.concept.goal2 = 'DO'; d.concept.doPromise = false; assert.ok(P(d).errors.some(e => /DO:/.test(e)), 'DO als Nebenziel: Anleitung Pflicht');
  // Ziel nicht eigenständig ändern; Konflikt sichtbar
  const g = baseAreas(); g.concept.goal = 'THINK'; g.concept.goal2 = null; assert.ok(P(g, { goal: 'THINK', goal2: 'DO' }).errors.some(e => /Ziel eigenständig geändert/.test(e)));
  const h = full(baseAreas()); h.concept.goal = 'THINK'; h.concept.goal2 = 'DO'; h.concept.goalConflict = 'Stumme Jump Cuts tragen die Dosierung kaum'; assert.ok(P(h, { goal: 'THINK', goal2: 'DO' }).hints.some(x => /Konflikt zwischen Ziel und Inszenierung/.test(x)));
  // Trainingsdauer im Text gegen die Sequenz; Haltezeit eines Schritts ist keine Gesamtdauer (Abnahme T2)
  a = full(baseAreas()); a.concept.goal = 'DO'; a.language.doseInfo.text = 'Die Routine dauert insgesamt 45 Minuten'; assert.ok(P(a).errors.some(e => /verfälschte Dosierung/.test(e)));
  const sn2 = { ...sn, items: sn.items.concat([{ n: 'Unterarmstütz (Forearm Plank)', d: '1 Min.' }]) }; const P2 = (x) => CD.check(x, { snap: sn2, pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' }, claims: [] });
  const e2 = baseAreas(); e2.caption.text = 'Fünf Minuten auf der Matte. Kein Enthusiasmus erforderlich.\n\nHandgelenke · Katze-Kuh 10x · Body Circles 5x je Seite · Beast zu Loaded Beast 10x (2 Runden) · Unterarmstütz 1 Min.\n\nFünf Minuten reichen. Wenn man sie macht.';
  assert.ok(!P2(e2).errors.some(e => /verfälschte Dosierung/.test(e)), 'Haltezeit nicht als Trainingsdauer'); assert.ok(CE.timeClaims(e2.caption.text).some(c => c.kind === 'training') && P2(e2).hints.some(h => /entspricht Schritt/.test(h)), 'als Hinweis sichtbar');
  const b = baseAreas(); b.__claims = [{ kind: 'Bewegungsname', value: 'Handstand an der Wand' }]; assert.ok(P(b).errors.some(e => /widerspricht den Bewegungsdaten/.test(e)));
});
await t('Prüfung: Movement Requirements nie aufgewertet; zusätzliche Inszenierung mit Handstütz nur fachlich bestätigbar', () => {
  const r = J(valid('M')); r.engineVersion = 'P1-d+2a866393'; r.params.req = { excl: ['hand'], equip: [], space: null }; r.result.requirements = [{ key: 'hand', label: 'ohne Handstütz', status: 'fachliche Bestätigung erforderlich' }];
  const sn = CE.snapOf(r); const a = baseAreas(); a.minimal.shots[0].action = 'Hände auf den Boden setzen und die Routine beginnen';
  const c = CD.check(a, { snap: sn, pf: CE.PROFILE_DEFAULT, settings: { effort: 'QUICK' } });
  assert.ok(c.perVariant.MINIMAL.prereq.some(p => /ohne Handstütz/.test(p.text))); assert.equal(c.req.status[0].status, 'fachliche Bestätigung erforderlich', 'Status übernommen, nicht aufgewertet');
  assert.ok(!/technisch bestätigt/.test(JSON.stringify(c)));
  r.result.requirements[0].status = 'nicht erfüllt'; assert.ok(CD.check(baseAreas(), { snap: CE.snapOf(r), pf: CE.PROFILE_DEFAULT, settings: {} }).errors.some(e => /nicht erfüllt/.test(e)));
});
await t('Prüfung Equipment und Sicherheit: Drohne nie automatisch freigegeben, Slider-Aufbau offen, fehlendes Gerät, zweite Person, Drehort', () => {
  const P = (a) => CD.check(a, { snap: snapM(), pf: CE.PROFILE_DEFAULT, settings: { effort: 'SIGNATURE' } });
  let a = baseAreas(); a.enhanced.shots[0] = { ...a.enhanced.shots[0], camera: 'DJI Neo 2', movement: 'autonomer Kreisflug', motorized: true, action: 'Routine ausführen' }; a.enhanced.equipment.push({ item: 'DJI Neo 2', use: 'autonomer Kreisflug' });
  let c = P(a); assert.equal(c.perVariant.ENHANCED.status, 'blockiert'); assert.ok(c.perVariant.ENHANCED.block.some(b => /sicherheitsrelevante/.test(b))); assert.ok(c.perVariant.ENHANCED.prereq.some(p => p.kind === 'Sicherheitsbedingungen bestätigen'));
  assert.equal(c.perVariant.MINIMAL.status, 'technisch bereit', 'MINIMAL unabhängig');
  a = baseAreas(); assert.ok(P(a).perVariant.ENHANCED.prereq.some(p => /Slider, Kamera, Stativ|Slider, Kamera/.test(p.text)));
  a = baseAreas(); a.minimal.equipment.push({ item: 'DJI Pocket 3', use: 'Gimbal' }); assert.ok(P(a).perVariant.MINIMAL.prereq.some(p => p.kind === 'Zusätzliches Equipment erforderlich' && /Pocket/.test(p.text)));
  a = baseAreas(); a.minimal.staging += ' Eine zweite Person hält die Kamera.'; assert.ok(P(a).perVariant.MINIMAL.prereq.some(p => p.kind === 'Zusätzliche Person erforderlich'));
  a = baseAreas(); a.minimal.location = 'Fitnessstudio in der Innenstadt'; assert.ok(P(a).perVariant.MINIMAL.prereq.some(p => /Drehort/.test(p.kind)));
  a = baseAreas(); a.minimal.equipment = [{ item: 'iPhone', use: 'vertikale motorisierte Fahrt' }]; assert.ok(P(a).perVariant.MINIMAL.prereq.some(p => p.kind === 'Konkrete Anwendung praktisch bestätigen'), 'statische Nutzung bestätigt keine Fahrt');
  a = baseAreas(); a.minimal.shots[0].motorized = true; assert.ok(P(a).perVariant.MINIMAL.errors.some(e => /Motorisierte Einstellung/.test(e)));
});
await t('Versionen: Teilspeicherung, exakte Rekonstruktion, Manipulation erkannt, Verdichtung ohne beschädigte Ketten', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d);
  for (let i = 0; i < 14; i++) await CD.regenerate(recId, r.devId, [i % 2 ? 'caption' : 'sound'], '', d);
  let dev = devOf(d, recId, r.devId);
  assert.ok(dev.versions.length <= CD.MAX_VERSIONS + 1, 'verdichtet: ' + dev.versions.length); assert.ok((dev.pruned || []).length, 'Verdichtung protokolliert');
  assert.ok(dev.versions.some(v => v.n === 1)); dev.versions.forEach(v => assert.ok(CD.full(dev, v.n).ok, 'Version ' + v.n + ' rekonstruierbar'));
  const v2 = dev.versions.find(v => v.n > 1); assert.ok(Object.keys(v2.areas).length < CD.AREAS.length, 'nur geänderte Bereiche gespeichert');
  // Geschützte Version (freigegeben) bleibt bei weiterer Verdichtung exakt erhalten
  d.patch(recId, rr => { const dv = CD.devOf(rr, r.devId); Object.assign(dv, CD.setEditorial(dv, 'freigegeben', 'x')); return rr; });
  dev = devOf(d, recId, r.devId); const fz = dev.selected, h = CD.full(dev, fz).areas;
  for (let i = 0; i < 6; i++) await CD.regenerate(recId, r.devId, ['caption'], '', d);
  dev = devOf(d, recId, r.devId); assert.ok(dev.versions.some(v => v.n === fz)); assert.equal(CD.hash(CD.full(dev, fz).areas), CD.hash(h));
  const bad = J(dev); const k = Object.keys(bad.versions[0].areas)[0]; bad.versions[0].areas[k] = { manipuliert: true }; assert.ok(!CD.full(bad, bad.versions[0].n).ok);
  // nach Backup/Restore (JSON) unverändert rekonstruierbar
  const rt = JSON.parse(JSON.stringify(dev)); rt.versions.forEach(v => assert.ok(CD.full(rt, v.n).ok));
});
await t('Kreative Alternative und Content-Familie: separat gespeichert, ersetzen nichts, eigene Status; Familie mit gemeinsamem Filmmaterial', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d);
  const a = await CD.develop(recId, { kind: 'alternative', parentDev: r.devId }, d); const f = await CD.develop(recId, { kind: 'familie', parentDev: r.devId, instruction: 'erklärend' }, d);
  const rec = d.get(recId); assert.equal(rec.devs.length, 3); const A = CD.devOf(rec, a.devId), F = CD.devOf(rec, f.devId), O = CD.devOf(rec, r.devId);
  assert.equal(A.kind, 'alternative'); assert.equal(CD.full(A, 1).areas.concept.title, 'Alternative'); assert.equal(O.selected, 1); assert.equal(CD.full(O, 1).areas.concept.title, DEV.concept.title);
  assert.equal(F.kind, 'familie'); assert.ok(F.family && F.family === O.family); assert.ok(F.versions[0].meta.sharedFootage.extraShots.length); assert.equal(F.editorial.status, 'entwurf');
  assert.equal(A.moveRef.snap, O.moveRef.snap, 'gleiche Bewegungsfassung'); assert.ok(d.calls.types.includes('ceDevelop:alternative') && d.calls.types.includes('ceDevelop:family'));
  assert.equal(d.calls.params.ceDevelop.source.title, DEV.concept.title);
});
await t('Speicher: Konzept mit Ausarbeitung bleibt vollständig, Index mit kompakter Zusammenfassung, Snapshot bleibt auflösbar', async () => {
  const { d, recId } = await env('M'); const r = await CD.develop(recId, {}, d);
  // 35 weitere nicht gespeicherte Konzeptläufe: der ausgearbeitete bleibt vollständig
  const base = d.get(recId); for (let i = 0; i < 35; i++) d.S = CE.store(d.S, { ...J(base), id: 'x' + i, created: '2026-12-13T0' + (i % 10) + ':00:00Z', devs: [], quality: { editorial: { status: 'offen' } } });
  assert.ok(d.get(recId), 'Konzept mit Ausarbeitung nicht verdrängt'); const ix = d.S.labConceptIndex.find(x => x.id === recId);
  assert.equal(ix.dev.n, 1); assert.equal(ix.dev.items[0].version, 1); assert.equal(ix.dev.items[0].variant, 'MINIMAL'); assert.equal(ix.dev.items[0].creative, 'Verbesserungsbedarf'); assert.ok(ix.dev.cost > 0);
  const st = J(d.S); st.labEngineRuns = []; assert.ok(CD.snapOf(d.get(recId), st), 'Snapshot ohne vollen Movement-Lauf');
  const sz = CD.sizes(CD.devOf(d.get(recId), r.devId)); assert.ok(sz.total > 0 && sz.versions[0].review > 0);
});
await t('Auftragsabsicherung: dieselbe Auftrags-ID führt serverseitig nur einmal aus, auch bei gleichzeitigen Starts', async () => {
  const { claimJob, runClaimed, isContentJob } = await import('../netlify/lib/jobs.mjs');
  const data = {}; const store = { setJSON: async (k, v, o = {}) => { if (o.onlyIfNew && k in data) return { modified: false }; data[k] = v; return { modified: true }; } };
  assert.equal(await claimJob(store, 'cd-1', 'ceDevelop'), true); assert.equal(await claimJob(store, 'cd-1', 'ceDevelop'), false);
  let runsN = 0; const run = async () => { runsN++; await new Promise(r => setTimeout(r, 20)); return { status: 'done', json: {} }; };
  const [a, b] = await Promise.all([runClaimed(store, { jobId: 'cd-2', type: 'ceReview' }, run), runClaimed(store, { jobId: 'cd-2', type: 'ceReview' }, run)]);
  assert.equal(runsN, 1); assert.ok(a.ran !== b.ran); assert.equal(data['job/cd-2'].status, 'done');
  assert.ok(isContentJob('ceDevelop') && isContentJob('ceExplore') && !isContentJob('labChoreo'));
});
// ===================== Korrekturauftrag nach der kreativen Zwischenabnahme: reale Fehlerfälle T1–T6 als kostenfreie Regression =====================
const snS = () => CE.snapOf(J(valid('S'))), PC = (a, o = {}) => CD.check(a, { snap: o.snap || snapM(), pf: CE.PROFILE_DEFAULT, settings: { effort: o.effort || 'QUICK' }, claims: a.__claims || [], idea: o.idea, confirmed: o.confirmed });
await t('T1 Solo-Konflikt: Oliver übt im Bild und soll die Kamera von Hand schwenken → blockiert; automatisch oder vor/nach der Aufnahme → kein Konflikt', () => {
  const a = baseAreas(); a.minimal.shots[0].movement = 'Statisch für 0–28 Sek.; manueller Pan auf Oliver bei 28–30 Sek.'; a.minimal.shots[0].operator = undefined;
  a.minimal.shots[0].action = 'Oliver führt die gesamte Sequenz durch; Kamera zeigt nur den Schatten. Bei Sek. 28 schwenkt Oliver (oder eine vorbereitete Lockerung am Kugelkopf) die Kamera auf sich selbst.';
  let c = PC(a); assert.ok(c.perVariant.MINIMAL.block.some(x => /Solo-Konflikt in Einstellung 1/.test(x))); assert.equal(c.perVariant.MINIMAL.status, 'blockiert');
  a.minimal.shots[0].operator = 'Oliver während der Aufnahme'; a.minimal.shots[0].movement = 'statisch'; assert.equal(PC(a).perVariant.MINIMAL.status, 'blockiert', 'auch ohne Schlagwort, wenn als Bedienung während der Aufnahme angegeben');
  a.minimal.shots[0].operator = 'Oliver vor oder nach der Aufnahme'; a.minimal.shots[0].movement = 'statisch'; a.minimal.shots[0].action = 'Routine ausführen'; assert.ok(!PC(a).perVariant.MINIMAL.block.length);
  const b = baseAreas(); b.enhanced.shots[0].operator = 'automatisch – motorisiert oder programmiert'; assert.ok(!PC(b).perVariant.ENHANCED.block.length, 'motorisierte, programmierte Fahrt ist kein Solo-Konflikt');
  const s = baseAreas(); s.minimal.shots[0].operator = 'Oliver während der Aufnahme'; s.minimal.shots[0].oliverInFrame = false; assert.ok(!PC(s).perVariant.MINIMAL.block.length, 'Oliver hinter der Kamera, nicht im Bild');
});
await t('Veraltetes Equipment (Abnahme T2, Creative Core mit DJI Pocket 3 / DJI Mic 2) ist ein Fehler, nie vorhandene Ausstattung', () => {
  const a = baseAreas(); a.minimal.equipment.push({ item: 'DJI Mic 2', use: 'Ton' }); a.minimal.shots[0].camera = 'DJI Pocket 3';
  const e = PC(a).perVariant.MINIMAL.errors; assert.ok(e.some(x => /Veraltetes Equipment: „DJI Mic 2“/.test(x)) && e.some(x => /„DJI Pocket 3“/.test(x)));
  assert.ok(!PC(baseAreas()).perVariant.MINIMAL.errors.some(x => /Veraltet/.test(x)));
});
await t('Aufwand realistisch: Korridor überschritten transparent (Hinweis, kein Fehler); vollständige Routine zählt; fehlende Schätzung offen bis ergänzt', () => {
  const a = baseAreas(); a.minimal.minutes = [10, 20]; let c = PC(a); assert.ok(c.perVariant.MINIMAL.hints.some(x => /überschreitet den Korridor QUICK/.test(x))); assert.ok(!c.perVariant.MINIMAL.errors.length);
  const s = baseAreas(); s.minimal.minutes = [5, 15]; s.minimal.recording = 'vollständige Routine'; c = PC(s, { snap: snS() }); assert.ok(c.perVariant.MINIMAL.hints.some(x => /unter der tatsächlichen Aufnahmedauer/.test(x)), 'T3: 8,5 Min. Routine in 5–15 Min.');
  const m = baseAreas(); delete m.minimal.minutes; c = PC(m); assert.ok(c.perVariant.MINIMAL.todo.length && c.perVariant.MINIMAL.status === 'Voraussetzungen offen' && c.status !== 'ungültig', 'T4/T5: Konzept bleibt, Produktionsfreigabe offen');
  const r = baseAreas(); delete r.minimal.recording; assert.ok(PC(r).perVariant.MINIMAL.hints.some(x => /Aufnahmeumfang nicht angegeben/.test(x)));
});
await t('T6 Sequenzaussagen: volle Länge als Trainingsdauer etikettiert → „falsch klassifiziert“ (Hinweis), nicht verfälschte Dosierung; falscher Wert bleibt Fehler', () => {
  const sn = snapM(); const a = baseAreas(); a.__claims = [{ kind: 'Trainingsdauer', value: 'Sequenz in voller Länge im Video: ' + sn.videoSec + ' Sek.' }];
  let c = PC(a); assert.ok(!c.errors.length, c.errors.join('; ')); assert.ok(c.hints.some(x => /falsch klassifiziert/.test(x)));
  a.__claims = [{ kind: 'Trainingsdauer', value: 'Sequenz in voller Länge im Video: 90 Sek.' }]; assert.ok(PC(a).errors.some(x => /widerspricht.*Volle Länge/.test(x)));
  a.__claims = [{ kind: 'Videodauer', value: '30 Sek.' }, { kind: 'Clipdauer', value: '4 Sek.' }, { kind: 'Volle Länge', value: sn.videoSec + ' Sek.' }]; c = PC(a); assert.ok(!c.errors.length && !c.hints.some(x => /klassifiziert/.test(x)));
  assert.deepEqual(J(CE.checkSeqClaims([{ kind: 'Trainingsdauer', value: 'fünf Minuten' }], sn).map(x => x.status)), ['nicht prüfbar'], 'umgangssprachlich gerundet: nicht automatisch Fehler');
});
await t('T3 Verweise: „Full Routine in der Bio“ verlangt Bestätigung; T2 Persönliches: nur mit Ich-Bezug, „Nochmal.“ nicht', () => {
  const a = baseAreas(); a.caption.text = 'Null Bock. Trotzdem.\n\nFull Routine in der Bio.'; let c = PC(a); assert.ok(c.confirmations.some(x => x.kind === 'verweis' && x.open)); assert.equal(c.perVariant.MINIMAL.status, 'Voraussetzungen offen');
  const b = baseAreas(); b.language.mode = 'Sprache'; b.language.lines = [{ kind: 'Gesprochen', text: 'Nochmal.', from: 5, to: 6, personal: true }, { kind: 'Gesprochen', text: 'Katze-Kuh. Klingt nach Kinderbuch.', from: 7, to: 9, personal: true }, { kind: 'Hook', text: 'Ich hab null Bock. Ich mach’s trotzdem.', from: 0, to: 3, personal: true }];
  c = PC(b); const pers = c.confirmations.filter(x => x.kind === 'persönlich').map(x => x.text); assert.equal(pers.length, 1, pers.join(' | ')); assert.match(pers[0], /null Bock/);
});
await t('Doppelte Bezeichnungen entfernt (T3: „Drehort oder Drehgenehmigung bestätigen: Drehort …“)', () => {
  const a = baseAreas(); a.enhanced.prerequisites = [{ text: 'Drehort oder Drehgenehmigung bestätigen: Wie minimal', kind: 'Drehort oder Drehgenehmigung bestätigen' }];
  const p = PC(a).perVariant.ENHANCED.prereq.find(x => x.kind === 'Drehort oder Drehgenehmigung bestätigen'); assert.equal(p.text, 'Wie minimal');
});
await t('Kostenfreie erneute Prüfung: alter Befund bleibt mit Stand erhalten, neuer mit Stand und Datum; Version und Review unverändert; Review als „auf korrigiertem Befund“ gekennzeichnet', async () => {
  const { d, recId } = await env('M'); await CD.develop(recId, {}, d); const dev0 = CD.devOf(d.get(recId), CD.devOf(d.get(recId), d.get(recId).devs[0].id).id);
  const dev = J(dev0), v = dev.versions[0]; delete v.review.techSeen; // Review aus der Zeit vor dem Korrekturstand
  const areasBefore = J(CD.full(dev, 1).areas), reviewBefore = J(v.review);
  v.tech = { status: 'ungültig', errors: ['Aussage über die Sequenz widerspricht den Bewegungsdaten: Bewegungsname „8 Sek.“ – Keine Bewegung „8 Sek.“ in der Sequenz'], hints: [], confirmations: [], nonComp: [], perVariant: {} };
  const ctx = { snap: CD.snapOf(d.get(recId), d.S), pf: CE.profileOf(d.S) };
  const out = CD.recheckAll(dev, ctx, '2026-12-13T10:00:00Z'), w = out.versions[0];
  assert.equal(w.techHistory.length, 1); assert.equal(w.techHistory[0].status, 'ungültig'); assert.match(w.techHistory[0].engine, /unbekannt/);
  assert.equal(w.tech.engine, CE.VERSION); assert.equal(w.tech.at, '2026-12-13T10:00:00Z'); assert.notEqual(w.tech.status, 'ungültig');
  assert.deepEqual(J(CD.full(out, 1).areas), areasBefore, 'Bereiche unverändert'); assert.deepEqual(J(w.review), reviewBefore, 'Review nicht umgeschrieben'); assert.equal(CD.versionHash(w), CD.versionHash(v));
  const b = CD.reviewBasis(w); assert.ok(b && b.corrected.some(x => /8 Sek\./.test(x)), 'Review beruht auf korrigiertem Befund');
  const again = CD.recheckAll(out, ctx, '2026-12-13T11:00:00Z'); assert.equal(again.versions[0].techHistory.length, 1, 'unveränderter Befund erzeugt keinen neuen Historieneintrag');
  assert.equal(d.calls.ki, 2, 'keine KI-Aufrufe durch die erneute Prüfung');
});
await t('T6 Selektive Revision: DO-Empfehlung zieht Dramaturgie, Sprache und beide Varianten vorab sichtbar nach; Ausschluss → nicht vollständig umsetzbar; ausgeschlossene Bereiche bleiben unverändert; Nachprüfung', async () => {
  const rv = J(REV); rv.suggestions = [{ id: 's3', text: 'DO-Versprechen schärfen: Der Schlusssatz ist rhetorisch, nicht aktivierend; Dosierung im Video ergänzen.', areas: ['language', 'caption'], variant: 'beide', severity: 'mittel', correctable: true },
    { id: 's4', text: 'Caption-Zweitsatz kürzen.', areas: ['caption'], variant: 'beide', severity: 'gering', correctable: true }];
  const { d, recId } = await env('M', { review: rv }); await CD.develop(recId, {}, d); const devId = d.get(recId).devs[0].id;
  let pl = CD.applyPlan(devOf(d, recId, devId), ['s3']); assert.deepEqual(pl.fromSuggestions.sort(), ['caption', 'language']);
  assert.deepEqual(pl.required.map(r => r.area).sort(), ['dramaturgy', 'enhanced', 'minimal'], 'DO betrifft Dramaturgie und beide Varianten'); assert.ok(!pl.incomplete.length);
  pl = CD.applyPlan(devOf(d, recId, devId), ['s3'], ['enhanced']); assert.ok(!pl.targets.includes('enhanced')); assert.equal(pl.incomplete[0].id, 's3');
  assert.deepEqual(CD.applyPlan(devOf(d, recId, devId), ['s4']).required, [], 'reine Caption-Empfehlung ohne Zusatzbereiche');
  const before = J(CD.full(devOf(d, recId, devId), 1).areas);
  const r = await CD.applySuggestions(recId, devId, ['s3'], [], d, { exclude: ['enhanced'] }); assert.ok(r.ok, r.error);
  const dv = devOf(d, recId, devId), op = dv.ops.filter(o => o.kind === 'apply').pop(), v2 = CD.verOf(dv, op.resultVersion), after = CD.full(dv, v2.n).areas;
  assert.deepEqual(op.targets.sort(), ['caption', 'dramaturgy', 'language', 'minimal']); assert.deepEqual(op.excluded, ['enhanced']); assert.ok(op.incomplete.length);
  assert.deepEqual(J(after.enhanced), before.enhanced, 'ausgeschlossener Bereich unverändert'); assert.deepEqual(J(after.concept), before.concept, 'nicht gewählter Bereich unverändert trotz eigenmächtiger KI-Änderung');
  assert.ok(d.calls.params.ceDevelop.excluded.includes('enhanced') && d.calls.params.ceDevelop.incomplete.length, 'Ausschluss und Unvollständigkeit gehen in den Auftrag');
  assert.ok(v2.meta.revisionCheck && Array.isArray(v2.meta.revisionCheck.fixed), 'Nachprüfung protokolliert'); assert.ok((v2.diff || []).length, 'tatsächliche Änderungen automatisch ermittelt');
  assert.ok(CD.verOf(dv, 1) && CD.full(dv, 1).ok, 'bisherige Version vollständig erhalten');
});
await t('Änderungsnotiz gegen tatsächliche Änderungen; Diff der Sprachzeilen (T6: „Eine Minute.“ → „Hält eine Minute.“)', () => {
  const a = baseAreas(), b = J(a); b.language.lines[0].text = 'Wie ruhig bleibt dein Becken wirklich?';
  const diff = CD.diffSummary(a, b, ['language']); assert.ok(diff.some(x => /Zeile 1: „Wie ruhig bleibt dein Becken\?“ → „Wie ruhig bleibt dein Becken wirklich\?“/.test(x)));
});
await t('Kreative Alternative: das Review erhält die Vorlage; Content-Familie: Ausgangskonzept und Richtung', async () => {
  const { d, recId } = await env('M'); await CD.develop(recId, {}, d); const src = d.get(recId).devs[0].id;
  await CD.develop(recId, { kind: 'alternative', parentDev: src, settings: {} }, d);
  const rp = d.calls.params.ceReview; assert.equal(rp.devKind, 'alternative'); assert.equal(rp.source.title, 'Der stille Test'); assert.ok(rp.source.shots.length);
  await CD.develop(recId, { kind: 'familie', parentDev: src, settings: {}, instruction: 'Fortsetzung, gleiches Prinzip' }, d);
  assert.equal(d.calls.params.ceReview.devKind, 'familie'); assert.equal(d.calls.params.ceReview.familyInstruction, 'Fortsetzung, gleiches Prinzip');
});
await t('Rohantwort ohne KI erneut verarbeiten: Kosten nur einmal, kein automatisches Review, Diagnose erhalten', async () => {
  let fail = true; const err = Object.assign(new Error('schema'), { rec: { status: 'error', stage: 'schema', error: 'Antwort passt nicht zum Schema: ergebnis.minimal.minutes: fehlt', usage: { input_tokens: 11604, output_tokens: 7048 } } });
  const { d, recId } = await env('M', { kiErr: (type) => fail && type === 'ceDevelop' ? err : null });
  const r = await CD.develop(recId, {}, d); assert.ok(r.error); const devId = d.get(recId).devs[0].id; let dv = devOf(d, recId, devId), op = dv.ops[0];
  assert.equal(op.status, 'Fehler'); const cost0 = CD.devCost(dv); assert.ok(cost0 > 0); assert.ok(CD.REPROCESSABLE.includes(op.error.stage));
  const json = ai()('ceDevelop', { format: 'M', mode: 'develop' });
  d.reprocess = async () => ({ status: 'done', json, reprocessed: { at: 'x' } }); const ki0 = d.calls.ki;
  const out = await CD.reprocessOp(recId, devId, op.id, d); assert.ok(out.ok, out.error);
  dv = devOf(d, recId, devId); op = dv.ops[0]; assert.equal(op.status, 'fertig'); assert.equal(dv.versions.length, 1); assert.equal(d.calls.ki, ki0, 'kein KI-Aufruf');
  assert.ok(Math.abs(CD.devCost(dv) - cost0) < 1e-9, 'Kosten nicht doppelt'); assert.ok(op.failed[0].recovered && op.failed[0].error.stage === 'schema', 'Diagnose bleibt');
  assert.ok(dv.chain.done && !dv.ops.some(o => o.kind === 'review'), 'Review startet nicht automatisch');
  d.reprocess = async () => ({ status: 'error', error: 'Keine vollständige Rohantwort gespeichert' }); const { d: d2, recId: r2 } = await env('M', { kiErr: (type) => type === 'ceDevelop' ? err : null });
  await CD.develop(r2, {}, d2); d2.reprocess = d.reprocess; const dv2 = d2.get(r2).devs[0]; const o2 = await CD.reprocessOp(r2, dv2.id, dv2.ops[0].id, d2);
  assert.ok(o2.error); assert.equal(devOf(d2, r2, dv2.id).ops[0].reprocess[0].ok, false);
});
await t('Serverseitige Neuverarbeitung (jobs.mjs): nur mit vollständiger Rohantwort; ursprünglicher Befund bleibt', async () => {
  const { reprocessJob } = await import('../netlify/lib/jobs.mjs'); const data = {};
  const st = { get: async (k) => data[k] ? J(data[k]) : null, setJSON: async (k, v) => { data[k] = J(v); } };
  const input = ai()('ceDevelop', { format: 'M', mode: 'develop' }); delete input.minimal.minutes;
  data['job/a1b2c3'] = { status: 'error', stage: 'schema', type: 'ceDevelop', error: 'Antwort passt nicht zum Schema: ergebnis.minimal.minutes: fehlt', usage: { input_tokens: 1 }, input };
  let r = await reprocessJob(st, 'a1b2c3', () => 'T'); assert.equal(r.status, 'done'); assert.equal(data['job/a1b2c3'].reprocessed.previous.stage, 'schema'); assert.deepEqual(data['job/a1b2c3'].usage, { input_tokens: 1 });
  data['job/x9y8z7'] = { status: 'error', stage: 'schema', type: 'ceDevelop', error: 'alt', raw: '{"concept":' };
  r = await reprocessJob(st, 'x9y8z7'); assert.equal(r.status, 'error'); assert.match(r.error, /Keine vollständige Rohantwort/); assert.equal(data['job/x9y8z7'].status, 'error', 'nichts überschrieben');
  const bad = J(input); bad.concept.goal = 'LEARN'; data['job/q1w2e3'] = { status: 'error', stage: 'schema', type: 'ceDevelop', error: 'alt', input: bad };
  r = await reprocessJob(st, 'q1w2e3'); assert.equal(r.status, 'error'); assert.equal(data['job/q1w2e3'].status, 'error');
  data['job/l1a2b3'] = { status: 'error', stage: 'schema', type: 'labChoreo', error: 'alt', input: {} }; r = await reprocessJob(st, 'l1a2b3'); assert.equal(r.status, 'error', 'Movement-Aufträge unverändert');
});

// ===================== Korrekturrunde nach der kreativen Endabnahme (13.12.): reale Fälle E1–E5 und Content-Familie als kostenfreie Regression =====================
const doAreas = (sn, vs) => { const a = baseAreas(); a.concept.goal = 'DO'; a.concept.goal2 = null; a.concept.videoSec = vs; a.dramaturgy.flow = [{ from: 0, to: vs, what: 'Routine' }];
  a.minimal.shots[0].to = vs; if (a.enhanced && a.enhanced.shots) a.enhanced = { skip: 'kein Mehrwert' }; a.minimal.doseVisible = true; a.minimal.doseHow = 'Overlay je Übung';
  a.language = { mode: 'Text', lines: [], doseInfo: { channel: 'Overlay', text: 'Overlay je Übung', trainingSec: sn.trainSec, videoVsTraining: 'Ausschnitte; Haltezeiten im Bild' }, doseItems: [], why: '' }; return a; };
const errs = (c) => c.errors.concat(...Object.values(c.perVariant).map(x => x.errors || []));
await t('Korrekturrunde 2 / E2 V1: „45 Sek. je Seite“ deckt die Gegenseite ab; Trainingsdauer nur in Caption/Nachweisfeld genügt nicht', () => {
  const sn = snS(), vs = 45; const a = doAreas(sn, vs);
  // Overlays wie in E2 V1: Name und Haltezeit mit „je Seite“, keine Gesamtdauer im Video; Gesamtdauer nur in der Caption
  a.language.lines = [{ kind: 'Hook', text: 'Ich hab null Bock. Ich mach\'s trotzdem.', from: 0, to: 5 }, { kind: 'Overlay', text: 'Lunge Rock · 8x je Seite', from: 7, to: 12 }, { kind: 'Overlay', text: 'Deep Lunge · 45 Sek. je Seite', from: 12, to: 18 },
    { kind: 'Overlay', text: 'Open Book · 10x je Seite', from: 18, to: 24 }, { kind: 'Overlay', text: 'Brust öffnen · 45 Sek.', from: 24, to: 30 }, { kind: 'Overlay', text: '90/90 · 45 Sek. je Seite', from: 30, to: 36 }, { kind: 'Overlay', text: 'Tiefe Hocke · 1 Min.', from: 36, to: 42 }];
  a.language.doseItems = [[1, '8x je Seite', 7, 12], [2, '45 Sek. je Seite', 12, 18], [5, '10x je Seite', 18, 24], [7, '45 Sek.', 24, 30], [8, '45 Sek. je Seite', 30, 36], [10, '1 Min.', 36, 42]].map(([st, dose, from, to]) => ({ step: st, move: sn.items[st - 1].n, dose, channel: 'Overlay', from, to }));
  a.caption.text = 'Kein Bock. Trotzdem gemacht.\n\nDaily Stretch · ' + CE.fmtSec(sn.trainSec) + '\nHaltezeiten wie im Video.';
  let c = PC(a, { snap: sn }); const e = errs(c);
  assert.ok(!e.some(x => /fehlt für Schritt/.test(x)), 'je Seite deckt beide Seiten ab: ' + e.join(' | '));
  assert.ok(e.some(x => /Trainingsdauer .* wird im Video nicht ausdrücklich vermittelt/.test(x)), 'nur Caption und doseInfo.trainingSec: Mangel bleibt');
  // Ohne „je Seite“ ist die Zuordnung nicht eindeutig: Gegenseite fehlt
  const b = J(a); b.language.doseItems[0].dose = '8x'; b.language.lines[1].text = 'Lunge Rock · 8x'; assert.ok(errs(PC(b, { snap: sn })).some(x => /fehlt für Schritt 3/.test(x)), 'ohne je Seite: Schritt 3 fehlt');
  // E5 V2: Trainingsdauer ausdrücklich als Overlay im Video → DO-Trainingsdauer erfüllt
  const v2 = J(a); v2.language.lines.push({ kind: 'Overlay', text: 'Ganze Routine: ' + CE.fmtSec(sn.trainSec), from: 42, to: 45 }); c = PC(v2, { snap: sn });
  assert.ok(!errs(c).some(x => /Trainingsdauer/.test(x)), errs(c).join(' | '));
  // Gesprochene Rundung mit Zahlwort zählt („Acht Minuten.“ für 7,7 Min.); eine einzelne Haltezeit („1 Min.“) zählt nicht als Gesamtdauer
  const sp = J(a); sp.language.lines.push({ kind: 'Gesprochen', text: 'Acht Minuten. Mehr nicht.', from: 42, to: 45 }); assert.ok(!errs(PC(sp, { snap: sn })).some(x => /Trainingsdauer/.test(x)));
  assert.equal(CD.durClaims('Fünf Minuten. Merkst du dir das?')[0].lo, 300); assert.equal(CD.durClaims('Achteinhalb Minuten')[0].lo, 510); assert.equal(CD.durClaims('Eine Minute halten')[0].lo, 60);
});
await t('Korrekturrunde 6 / E1: Endcard erst am Videoende ohne Dauer ist kein wirksamer Nachweis; gesprochene Gesamtdauer trägt', () => {
  const sn = snapM(), vs = 30; const a = doAreas(sn, vs);
  a.language.mode = 'Sprache und Text';
  a.language.lines = [{ kind: 'Hook', text: 'Ich zeig dir das jetzt.', from: 0, to: 3 }].concat(sn.items.map((x, i) => ({ kind: 'Gesprochen', text: x.n.split(' ')[0] + '. ' + x.d + '.', from: 3 + i * 5, to: 7 + i * 5 })))
    .concat([{ kind: 'Gesprochen', text: 'Vier Minuten. Merkst du dir das?', from: 25, to: 30 }, { kind: 'Endcard', text: 'Alle Übungen · ' + CE.fmtSec(sn.trainSec), from: 30, to: 30 }]);
  a.language.doseItems = sn.items.map((x, i) => ({ step: i + 1, move: x.n, dose: x.d, channel: 'Sprache', from: 3 + i * 5, to: 7 + i * 5 })).concat([{ step: null, move: 'Gesamt', dose: CE.fmtSec(sn.trainSec), channel: 'Endcard', from: 30, to: 30 }]);
  let c = PC(a, { snap: sn }); const e = errs(c);
  assert.ok(e.some(x => /Text 7 \(Endcard, 30–30 Sek\.\) hat im Video keine sichtbare/.test(x)), 'Endcard ohne Dauer: ' + e.join(' | '));
  assert.ok(!e.some(x => /Trainingsdauer/.test(x)), 'gesprochene Rundung „Vier Minuten“ trägt die Trainingsdauer');
  // Ohne den gesprochenen Satz trägt nur die wirkungslose Endcard → Trainingsdauer nicht vermittelt
  const b = J(a); b.language.lines.splice(5, 1); assert.ok(errs(PC(b, { snap: sn })).some(x => /Trainingsdauer .* nicht ausdrücklich/.test(x)));
  // Endcard mit sichtbarer Dauer vor dem Videoende: wirksam
  const g = J(b); g.language.lines[g.language.lines.length - 1].from = 26; g.language.lines[g.language.lines.length - 1].to = 30; assert.ok(!errs(PC(g, { snap: sn })).some(x => /Trainingsdauer|keine sichtbare/.test(x)));
});
await t('Korrekturrunde 6 / E3: Dramaturgie nennt Zeitpunkte außerhalb ihres Abschnitts; Ende gegen Videodauer; Einstellungen decken das Video nicht ab', () => {
  const a = baseAreas(); a.concept.videoSec = 107; a.dramaturgy.flow = [{ from: 0, to: 4, what: 'Leere Wand. Stille.' }, { from: 4, to: 35, what: 'Knie ab (ca. Sek. 18), Ferse (ca. Sek. 23), Seitenwechsel (ca. Sek. 50).' },
    { from: 35, to: 100, what: 'Freie Spiralen (ca. Sek. 92–100).' }, { from: 100, to: 107, what: 'Oliver tritt ins Bild.' }]; a.minimal.shots[0].to = 107; a.enhanced = { skip: 'kein Mehrwert' }; a.language.lines = [];
  a.language.mode = 'keine';
  let c = PC(a, { snap: CE.snapOf(J(valid('F'))) }); assert.ok(c.hints.some(h => /Abschnitt 2 \(4–35 Sek\.\) nennt Zeitpunkte außerhalb des Abschnitts: Sek\. 50/.test(h)), c.hints.join(' | '));
  assert.ok(!c.hints.some(h => /Abschnitt 3 .*außerhalb/.test(h)), 'Sek. 92–100 liegt im Abschnitt');
  const b = J(a); b.dramaturgy.flow.pop(); b.minimal.shots[0].to = 90; c = PC(b, { snap: CE.snapOf(J(valid('F'))) });
  assert.ok(c.hints.some(h => /Dramaturgie endet bei 100 Sek\., das Video dauert 107/.test(h))); assert.ok(c.perVariant.MINIMAL.hints.some(h => /decken das Video nur bis 90/.test(h)));
});
await t('Korrekturrunde 5 / E2, E4: Plausibilität des Gesamtaufwands; keine doppelte Korridor-Meldung; fehlende Schätzung bleibt offene Voraussetzung', () => {
  const sn = snS(); const a = baseAreas(); a.concept.videoSec = 45; a.minimal.shots = [{ n: 1, from: 0, to: 7, camera: 'iPhone', position: 'Sofa, Halbnahe', movement: 'statisch', action: 'Satz', operator: 'niemand – statisch', oliverInFrame: true },
    { n: 2, from: 7, to: 45, camera: 'iPhone', position: 'Esszimmer, Doppelflügeltür, Ganzkörper', movement: 'statisch', action: 'Positionen', operator: 'niemand – statisch', oliverInFrame: true }];
  a.minimal.equipment = [{ item: 'iPhone', use: 'statisch' }, { item: 'Pro-Mikrofon', use: 'Satz' }, { item: 'ChillBeam LED', use: 'Aufheller' }, { item: 'NEEWER 80 W COB + Parabol-Softbox 90 cm', use: 'Hauptlicht' }];
  a.minimal.recording = 'Ausschnitte'; a.minimal.minutes = [5, 10]; a.minimal.level = 'QUICK'; a.enhanced = { skip: 'kein Mehrwert' };
  a.language.lines = [1, 2, 3, 4, 5].map(i => ({ kind: 'Overlay', text: 'Übung ' + i, from: i * 6, to: i * 6 + 5 }));
  let c = PC(a, { snap: sn }); const low = c.perVariant.MINIMAL.hints.find(h => /wirkt unrealistisch niedrig/.test(h)); assert.ok(low, c.perVariant.MINIMAL.hints.join(' | '));
  assert.ok(/2 Positionen/.test(low) && /Licht \(2\)/.test(low) && /Clips/.test(low) && /Export/.test(low), low); assert.notEqual(c.perVariant.MINIMAL.status, 'ungültig', 'keine Sperre');
  const ok = J(a); ok.minimal.minutes = [25, 40]; assert.ok(!PC(ok, { snap: sn }).perVariant.MINIMAL.hints.some(h => /unrealistisch/.test(h)));
  // E4: CREATIVE gewählt, MINIMAL CREATIVE 25–40 Min. → genau eine Korridor-Meldung
  const e4 = J(ok); e4.minimal.level = 'CREATIVE'; e4.minimal.recording = 'vollständige Routine'; const h4 = PC(e4, { snap: CE.snapOf(J(valid('F'))), effort: 'CREATIVE' }).perVariant.MINIMAL.hints.filter(h => /Korridor/.test(h));
  assert.equal(h4.length, 1, h4.join(' | '));
  // QUICK gewählt, MINIMAL CREATIVE (Abweichung ist ohnehin Fehler) – Korridor der gewählten Stufe wird gesondert genannt
  const m = J(a); delete m.minimal.minutes; c = PC(m, { snap: sn }); assert.ok(c.perVariant.MINIMAL.todo.some(x => /Aufwandsschätzung fehlt/.test(x)) && c.perVariant.MINIMAL.status === 'Voraussetzungen offen');
});
await t('Korrekturrunde 7: #yoga nicht zulässig (Groß-/Kleinschreibung), Yoga-Begriffe erlaubt, höchstens fünf Hashtags, keine Emojis', () => {
  const P = (a) => PC(a).errors; let a = baseAreas(); a.caption.hashtags = ['joga', 'Yoga']; assert.ok(P(a).some(e => /#yoga ist in JOGA-Captions nicht zulässig/.test(e)));
  a = baseAreas(); a.caption.text += ' #YOGA'; assert.ok(P(a).some(e => /#yoga/.test(e)));
  a = baseAreas(); a.caption.hashtags = ['#yogamatte', 'joga']; a.caption.text = 'Nicht Yoga. Aber die Taube aus dem Yoga ist drin.'; assert.ok(!P(a).some(e => /#yoga/.test(e)), 'nur der eigenständige Hashtag');
  a = baseAreas(); a.caption.hashtags = ['joga', '#joga']; assert.deepEqual(CD.tagsOf(a.caption), ['#joga'], 'doppelte Hashtags zählen einmal');
});
await t('Korrekturrunde 3 / Content-Familie: umformulierter, weiter bestehender Mangel erscheint nie als korrigiert; neue, entfallene und geänderte Befunde getrennt', () => {
  const seen = { engine: 'vor Korrekturstand (unbekannt)', status: 'ungültig', errors: ['Text 8 (Anweisung) nicht ausformuliert'], hints: [],
    variants: { MINIMAL: { status: 'ungültig', errors: ['DO-Versprechen: Dosierung in dieser Variante nicht sichtbar'], block: [] }, ENHANCED: { status: 'ungültig', errors: ['DO-Versprechen: Dosierung in dieser Variante nicht sichtbar'], block: [] } } };
  const now = { engine: CE.VERSION, status: 'ungültig', errors: ['Text 8 (Anweisung) nicht ausformuliert', 'DO: Dosierung im Video fehlt für Schritt 1 (Handgelenke vorbereiten – 30 Sek.), Schritt 2 (Katze-Kuh – 10x)',
    'DO: tatsächliche Trainingsdauer (5,3 Min.) wird im Video nicht ausdrücklich vermittelt – Caption, interne Angaben und rechnerisch ableitbare Haltezeiten genügen nicht', 'DO: Video- und Trainingsdauer werden nicht eindeutig unterschieden'], hints: [],
    perVariant: { MINIMAL: { status: 'ungültig', errors: ['DO: Dosierung in dieser Variante nicht sichtbar'], block: [], hints: [], todo: [] }, ENHANCED: { status: 'ungültig', errors: ['DO: Dosierung in dieser Variante nicht sichtbar'], block: [], hints: [], todo: [] } } };
  const v = { review: { verdict: 'Verbesserungsbedarf', techSeen: null }, tech: now, techHistory: [seen] }; const b = CD.reviewBasis(v);
  assert.deepEqual(b.corrected, [], 'nichts als korrigiert dargestellt'); assert.equal(b.reworded.length, 2); assert.ok(b.reworded.every(f => /Dosierung in dieser Variante/.test(f.text)));
  assert.equal(b.unchanged.length, 1); assert.deepEqual(b.added.map(f => f.key.split('|')[1]).sort(), ['do.step#1', 'do.step#2', 'do.training_missing', 'do.video_vs_training']);
  // tatsächlich entfallen und geänderte Bewertung
  const later = J(now); later.errors = later.errors.filter(e => !/Text 8/.test(e)); later.perVariant.MINIMAL.errors = []; later.perVariant.MINIMAL.block = ['DO: Dosierung in dieser Variante nicht sichtbar'];
  const c = CD.compareFindings(now, later); assert.deepEqual(c.gone.map(f => f.text), ['Text 8 (Anweisung) nicht ausformuliert']); assert.equal(c.changed.length, 1); assert.equal(c.changed[0].before, 'Fehler'); assert.equal(c.changed[0].sev, 'Blockade');
  // alter Prüfertext „doseInfo.trainingSec“ und neuer Text sind derselbe Befund
  const o = { errors: ['DO: tatsächliche Trainingsdauer im Video nicht angegeben (doseInfo.trainingSec)'] }, n2 = { errors: [now.errors[2]] }; const r = CD.compareFindings(o, n2); assert.equal(r.reworded.length, 1); assert.equal(r.gone.length + r.added.length, 0);
});
await t('Korrekturrunde 2/8 / E5: Einzelmangel behoben, andere offen – getrennt dargestellt; Review der Vorgängerversion gilt nicht für die neue; Review darf bestehenden DO-Mangel nicht als erfüllt ausweisen', () => {
  const t1 = { engine: CE.VERSION, status: 'ungültig', errors: ['DO: Dosierung im Video fehlt für Schritt 2 (Deep Lunge – Knie angehoben – 45 Sek. links), Schritt 6 (Halber Frosch – 1 Min. links)', 'DO: tatsächliche Trainingsdauer (8,5 Min.) wird im Video nicht ausdrücklich vermittelt – Caption, interne Angaben und rechnerisch ableitbare Haltezeiten genügen nicht'], hints: [], perVariant: {} };
  const t2 = { engine: CE.VERSION, status: 'ungültig', errors: [t1.errors[1]], hints: [], perVariant: {} };
  const dev = { versions: [{ n: 1, base: null, by: 'ki', tech: t1, review: { verdict: 'Verbesserungsbedarf', doCheck: { fulfilled: 'teilweise' } }, changed: [], hashes: {} }, { n: 2, base: 1, by: 'review-umsetzung', tech: t2, review: null, changed: ['dramaturgy', 'language', 'minimal', 'enhanced'], hashes: {} }], selected: 2 };
  const rs = CD.revisionStatus(dev, 2); assert.deepEqual(rs.fixed.map(f => f.key.split('|')[1]), ['do.step#2', 'do.step#6']); assert.equal(rs.remaining.length, 1); assert.ok(/Trainingsdauer/.test(rs.remaining[0].text));
  assert.ok(rs.reviewPending && rs.reviewOf === 1 && rs.techDone && rs.sameEngine, 'Review der neuen Version steht aus, vorhandenes Review gehört zu V1');
  assert.equal(CD.creativeOf(dev, 2).of, 1);
  // Damals behobener Befund, den der aktuelle Prüfer (geänderte Regel „je Seite“) auch in V1 nicht mehr meldet → als Regeländerung gekennzeichnet
  const dv = J(dev); dv.versions[0].tech = t2; dv.versions[1].meta = { revisionCheck: { fixed: [t1.errors[0]], remaining: [t1.errors[1]], added: [] } };
  const rs2 = CD.revisionStatus(dv, 2); assert.equal(rs2.fixed.length, 0); assert.equal(rs2.ruleChanged.length, 1);
  // Review der neuen Version sagt „DO erfüllt“, Prüfung meldet weiterhin die Trainingsdauer → Konflikt sichtbar, Review unverändert
  const v2 = J(dev.versions[1]); v2.review = { verdict: 'überzeugend', doCheck: { fulfilled: 'erfüllt' } }; const k = CD.reviewConflicts(v2); assert.equal(k.length, 1); assert.ok(/nicht als vollständig erfüllt/.test(k[0].text)); assert.equal(v2.review.doCheck.fulfilled, 'erfüllt');
  const v3 = J(v2); v3.tech = { errors: [], perVariant: {} }; assert.equal(CD.reviewConflicts(v3).length, 0);
});
await t('Korrekturrunde 4 / E3, E5: Versionsnotiz – deterministische Widersprüche erkannt, Freitext ausdrücklich ungeprüft', () => {
  const a = baseAreas(); a.concept.videoSec = 30; const mk = (why, areas2, changed) => { const dev = { idea: { videoSec: 30 }, versions: [] }; const v1 = CD.makeVersion(dev, null, a, { now: 'x', by: 'alternative', why: 'Statt einer abstrakten Beobachtung erlebt der Zuschauer die Sequenz von innen: Das Bild beginnt mit Olivers Augen, die sich schließen.' }); dev.versions.push(v1);
    if (areas2) { const v2 = CD.makeVersion(dev, 1, areas2, { now: 'y', by: 'review-umsetzung', why }); dev.versions.push(v2); } return dev; };
  let dev = mk(); let nc = CD.noteCheck(dev, 1, snapM(), CE.PROFILE_DEFAULT); assert.equal(nc.status, 'keine deterministischen Widersprüche'); assert.ok(nc.unchecked, 'E3: Freitext bleibt ausdrücklich ungeprüft');
  // E5-artig: Notiz nennt genau die geänderten Bereiche → kein Widerspruch
  const b = J(a); b.dramaturgy.principle += ' mit Seitenwechsel'; b.language.lines.push({ kind: 'Overlay', text: 'Seite 2', from: 10, to: 12 });
  dev = mk('Dramaturgie und Sprache/Overlays wurden angepasst, um je Seite ein eigenes Zeitfenster zu geben.', b); nc = CD.noteCheck(dev, 2, snapM(), CE.PROFILE_DEFAULT); assert.deepEqual(nc.findings, [], nc.findings.join(' | '));
  // Widersprüche: Caption als geändert behauptet (unverändert), Leitidee als unverändert behauptet (geändert), Zeitangabe ohne Entsprechung, Gerät nicht eingeplant
  const c2 = J(a); c2.concept.lead = 'Ganz neue Leitidee'; dev = mk('Caption überarbeitet. Leitidee unverändert. Video jetzt 47 Sek. Mit Insta360 GO Ultra als Zusatzkamera.', c2); nc = CD.noteCheck(dev, 2, snapM(), CE.PROFILE_DEFAULT);
  assert.equal(nc.status, 'Widerspruch'); const f = nc.findings.join(' | ');
  assert.ok(/Caption und Veröffentlichung“ als geändert/.test(f) && /Kreativkonzept“ als unverändert/.test(f) && /„47 Sek\.“ kommt im Konzept nicht vor/.test(f) && /GO Ultra.*in keiner Variante/.test(f), f);
});
console.log(n, 'Tests bestanden');
})().catch(e => { console.error(e); process.exit(1); });
