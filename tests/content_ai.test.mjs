// Content Engine: Prompt, Schema und KI-Aufruf (ohne echte API; fetch wird ersetzt)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildBackup, verifyBackup, DATA_VERSION } from '../netlify/lib/backup.mjs';
import { cePrompt, CE_SCHEMAS, ceCheckSchema, runContent, CE_BRAND, CE_RULES, CE_MODEL, CE_DEV_RULES, CE_REVIEW_RULES, ceAccept, CE_NO_AUTO_RETRY } from '../netlify/lib/content-ai.mjs';

let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const stub = JSON.parse(fs.readFileSync(new URL('./fixtures/ce_explore_stub.json', import.meta.url), 'utf8'));
const reply = (input, extra = {}) => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input }], usage: { input_tokens: 4000, output_tokens: 3000, cache_read_input_tokens: 0, cache_creation_input_tokens: 2500 }, stop_reason: 'tool_use', ...extra }) });

await t('Eigenes Markenmodul, kein Import der Movement-Prompts; Modell vorläufig Sonnet 4.6', async () => {
  const src = fs.readFileSync(new URL('../netlify/lib/content-ai.mjs', import.meta.url), 'utf8');
  assert.ok(!/from '\.\/brain\.mjs'|from '\.\/lab-ai\.mjs'/.test(src), 'unabhängig von brain.mjs und lab-ai.mjs');
  assert.equal(CE_MODEL, 'claude-sonnet-4-6');
  assert.match(CE_BRAND, /Bewegende Momente/); assert.match(CE_BRAND, /Keine Emojis in Captions/); assert.match(CE_RULES, /keine Vorlagen|KEINE Vorlagen/);
});
await t('Prompt Weg A: Sequenz, Trainings- und Videodauer, Vorgaben getrennt, Gedächtnis inkl. derselben Sequenz', async () => {
  const p = cePrompt('ceExplore', { start: 'bewegung', format: 'M', level: 'mittel', sequence: '1. Squat – 10 Wdh.', trainLabel: '5 Min.', fullVideoLabel: '5 Min.', hard: [['Primäres Ziel', 'DO – ausprobieren']], soft: [['Tonalität', 'Ruhig']], profile: 'Kamera: iPhone Duo', memory: ['Alte Idee'], sameSeq: ['Schon gemacht'], pieces: ['Titel'] });
  assert.match(p, /1\. Squat – 10 Wdh\./); assert.match(p, /Trainingsdauer der Routine: 5 Min\./); assert.match(p, /Verbindliche Vorgaben[\s\S]*Primäres Ziel: DO/); assert.match(p, /Präferenzen[\s\S]*Tonalität: Ruhig/);
  assert.match(p, /GENAU DIESER Sequenz[\s\S]*Schon gemacht/); assert.match(p, /movementNeed = null/);
});
await t('Prompt Weg B (Idee, visuell, frei): Bewegungsanforderung verlangt, keine Gültigkeitsbehauptung', async () => {
  ['idee', 'visuell', 'frei'].forEach(start => { const p = cePrompt('ceExplore', { start, text: 'Wasserglas', format: null, profile: '', memory: [], pieces: [] });
    assert.match(p, /movementNeed/); assert.match(p, /Behaupte nie, dass eine Bewegung die Anforderung erfüllt/); });
});
await t('Schema: Stub-Antwort ist gültig; fehlende Erzählebene und falsches Ziel werden erkannt', async () => {
  assert.deepEqual(ceCheckSchema(stub, CE_SCHEMAS.ceExplore, 'e'), []);
  const bad = JSON.parse(JSON.stringify(stub)); bad.ideas[0].layers.pop(); bad.ideas[1].goal = 'LIKE';
  const errs = ceCheckSchema(bad, CE_SCHEMAS.ceExplore, 'e'); assert.ok(errs.some(e => /layers: mindestens 9/.test(e))); assert.ok(errs.some(e => /goal: nicht erlaubt/.test(e)));
});
await t('Aufruf: Systemprompt zwischengespeichert, Werkzeugzwang, Ergebnis und Kosten', async () => {
  let body; const r = await runContent('ceExplore', { start: 'frei', profile: '', memory: [], pieces: [] }, { key: 'k', fetchImpl: async (u, o) => { body = JSON.parse(o.body); return reply(stub); } });
  assert.equal(r.status, 'done'); assert.equal(r.json.ideas.length, 4); assert.equal(r.usage.output_tokens, 3000); assert.equal(r.usageParts.length, 1);
  assert.equal(body.system[0].cache_control.type, 'ephemeral'); assert.equal(body.tool_choice.name, 'ergebnis'); assert.equal(body.model, 'claude-sonnet-4-6');
});
await t('Abgeschnitten → genau ein zweiter Versuch, beide Anfragen getrennt ausgewiesen; Schemafehler und fehlender Schlüssel', async () => {
  let n = 0; const r = await runContent('ceExplore', {}, { key: 'k', fetchImpl: async (u, o) => { n++; return n === 1 ? reply({}, { stop_reason: 'max_tokens' }) : reply(stub); } });
  assert.equal(n, 2); assert.equal(r.status, 'done'); assert.equal(r.truncRetry, true); assert.equal(r.usageParts.length, 2); assert.equal(r.usage.output_tokens, 6000);
  const s = await runContent('ceExplore', {}, { key: 'k', fetchImpl: async () => reply({ ideas: [] }) }); assert.equal(s.stage, 'schema');
  const k = await runContent('ceExplore', {}, { key: '' }); assert.equal(k.stage, 'konfiguration');
  const u = await runContent('ceUnbekannt', {}, { key: 'k' }); assert.equal(u.stage, 'anfrage');
});
await t('Abnahme-Korrekturen im Prompt: Idee vor Inszenierung, Handschrift, tragende Texte, keine erfundenen Angaben, Solo-Produktion, Muster, Status früherer Alternativen, Tokenbudget', async () => {
  const p = cePrompt('ceExplore', { start: 'frei', profile: '', memory: ['X [frühere Alternative, nicht verworfen]'], patterns: ['Draufsicht (6× in den letzten Läufen)'], pieces: [] });
  const all = CE_RULES + CE_BRAND + p;
  ['Idee vor Inszenierung', 'JOGA-Handschrift ohne Vorgabe', 'keyTexts', 'Jahreszahlen', 'Solo-Produktion', 'Zuletzt häufig verwendete Muster', 'nicht verworfen', 'visuelle Aufgaben', 'einzeln prüfbare Bedingung', 'Caption allein reicht nicht'].forEach(w => assert.ok(all.includes(w), w));
  assert.ok(!/Klappstuhl macht auf|Schattendreher|Der Faden|Hände voll|Gebrauchsanweisung|Kompass|Alles unter Kontrolle/.test(all), 'keine Favoriten aus der Abnahme als Muster im Prompt');
  // Abschlusskorrektur 10.12.: vergleichende Auswahl, DO-Unterscheidung, Sequenzaussagen, persönliche Texte; Favoriten der Nachtests nicht im Prompt
  const pa = cePrompt('ceExplore', { start: 'bewegung', format: 'F', sequence: '1. X', profile: '', memory: [], pieces: [] }), allA = CE_RULES + pa;
  ['vergleichend (comparison', 'Produktionsaufwand getrennt', 'dürfen gewinnen, wenn ihre konkrete Anwendung', 'patternNote', 'doInstruction', 'Bewegungsimpuls', 'nie durch Umklassifizierung umgangen', 'sequenceClaims', 'Erfinde keine Messwerte', 'personal = true'].forEach(x => assert.ok(allA.includes(x), 'fehlt: ' + x));
  assert.ok(!/Nichts außer der Rotation|Die Anleitung, die keiner braucht|Bevor der Kaffee kommt|Alles dreht\. Außer einem|Schlechter Moment|null Bock/.test(allA + all), 'keine Favoriten der Nachtests im Prompt');
  assert.ok(CE_SCHEMAS.ceExplore.properties.selection.required.includes('comparison') && CE_SCHEMAS.ceExplore.properties.ideas.items.required.includes('doInstruction'));
  const tok = []; let n = 0; await runContent('ceExplore', {}, { key: 'k', fetchImpl: async (u, o) => { tok.push(JSON.parse(o.body).max_tokens); n++; return n === 1 ? reply({}, { stop_reason: 'max_tokens' }) : reply(stub); } });
  assert.deepEqual(tok, [14000, 20000]);
});
await t('Backup und Restore enthalten Konzepte, Konzeptindex und Bewegungs-Snapshots unverändert', async () => {
  const doc = { v: 1, content: [], reels: [], labConcepts: [{ id: 'ce-1', ideas: stub.ideas }], labConceptIndex: [{ id: 'ce-1', premise: 'x' }], labMoveSnaps: { 'r:s': { key: 'r:s', items: [{ id: 'a', n: 'A', d: '5 Sek.' }] } } };
  const raw = JSON.stringify(doc); const b = buildBackup({ raw, entry: { etag: 'e', metadata: { rev: 3 } }, env: 'test', kind: 'manual', now: new Date('2026-12-09T20:00:00Z'), app: {} });
  const v = verifyBackup(b.body, { dataVersion: DATA_VERSION }); assert.equal(v.ok, true, v.errors.join('; ')); assert.equal(v.raw, raw);
  assert.deepEqual(v.doc.labConcepts, doc.labConcepts); assert.deepEqual(v.doc.labConceptIndex, doc.labConceptIndex); assert.deepEqual(v.doc.labMoveSnaps, doc.labMoveSnaps);
});
await t('Abnahme T2b: ENHANCED darf ohne Einstellungen entfallen, optionale Gestaltungsfelder dürfen null sein', () => {
  const dev = JSON.parse(fs.readFileSync(new URL('./fixtures/ce_develop_stub.json', import.meta.url), 'utf8'));
  assert.deepEqual(ceCheckSchema(dev, CE_SCHEMAS.ceDevelop, 'd'), []);
  const x = JSON.parse(JSON.stringify(dev)); x.enhanced = { ...x.enhanced, shots: [], skip: 'Kein Mehrwert gegenüber MINIMAL' }; x.visual = { ...x.visual, color: null, typography: null };
  assert.deepEqual(ceCheckSchema(x, CE_SCHEMAS.ceDevelop, 'd'), []);
  const z = JSON.parse(JSON.stringify(dev)); z.enhanced = { ...z.enhanced, staging: null, light: null, location: null, minutes: [] }; z.visual.color = null;
  assert.ok(ceCheckSchema(z, CE_SCHEMAS.ceDevelop, 'd').every(e => !/visual/.test(e)), 'optionales null ist erlaubt');
  const m = JSON.parse(JSON.stringify(dev)); delete m.minimal.minutes; assert.deepEqual(ceCheckSchema(m, CE_SCHEMAS.ceDevelop, 'd'), [], 'Abnahme T4: fehlende Aufwandsschätzung verwirft das Ergebnis nicht');
  const y = JSON.parse(JSON.stringify(dev)); y.minimal.shots = []; assert.ok(ceCheckSchema(y, CE_SCHEMAS.ceDevelop, 'd').some(e => /minimal.shots: mindestens 1/.test(e)), 'MINIMAL braucht weiter Einstellungen');
});
await t('Abnahme T3: begründet entfallenes ENHANCED mit null-Feldern wird angenommen und auf die Begründung reduziert', async () => {
  const dev = JSON.parse(fs.readFileSync(new URL('./fixtures/ce_develop_stub.json', import.meta.url), 'utf8'));
  dev.enhanced = { skip: 'Kein Mehrwert gegenüber MINIMAL', staging: null, light: null, location: null, shots: [], minutes: [] };
  const rep = (j) => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input: j }], usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'tool_use' }) });
  const r = await runContent('ceDevelop', {}, { key: 'k', fetchImpl: async () => rep(dev) });
  assert.equal(r.status, 'done', r.error); assert.deepEqual(r.json.enhanced, { skip: 'Kein Mehrwert gegenüber MINIMAL' });
});
await t('Abnahme PR 2: Schema-Regressionsmatrix – nur tragende Abweichungen verwerfen, Nebenabweichungen werden ausgewiesen', async () => {
  const D = () => JSON.parse(fs.readFileSync(new URL('./fixtures/ce_develop_stub.json', import.meta.url), 'utf8'));
  const R = () => JSON.parse(fs.readFileSync(new URL('./fixtures/ce_review_stub.json', import.meta.url), 'utf8'));
  const rep = (j) => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input: j }], usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'tool_use' }) });
  const run = async (type, j) => runContent(type, {}, { key: 'k', fetchImpl: async () => rep(j) });
  let r = await run('ceDevelop', D()); assert.equal(r.status, 'done'); assert.equal(r.json.schemaNotes, undefined, 'vollständige Varianten: keine Notizen');
  const cases = [
    ['ENHANCED begründet entfallen, Restfelder null', (d) => { d.enhanced = { skip: 'kein Mehrwert', staging: null, level: null, shots: null }; }, 'done'],
    ['ENHANCED begründet entfallen, nur Begründung', (d) => { d.enhanced = { skip: 'kein Mehrwert' }; }, 'done'],
    ['ENHANCED null', (d) => { d.enhanced = null; }, 'done'],
    ['Aufwandsschätzung fehlt (Hinweis in der Prüfung)', (d) => { delete d.minimal.minutes; }, 'done'],
    ['sechs Hashtags', (d) => { d.caption.hashtags = ['a', 'b', 'c', 'd', 'e', 'f']; }, 'done', /hashtags/],
    ['unbekannte Voraussetzungsart', (d) => { d.minimal.prerequisites = [{ text: 'x', kind: 'Sonstiges' }]; }, 'done', /prerequisites/],
    ['Einstellung ohne Position', (d) => { delete d.minimal.shots[0].position; }, 'done', /position/],
    ['optionale Gestaltungsfelder null', (d) => { d.visual.color = null; d.visual.typography = null; d.dramaturgy.note = null; }, 'done'],
    ['Ziel ungültig', (d) => { d.concept.goal = 'LEARN'; }, 'error'],
    ['Leitidee fehlt', (d) => { delete d.concept.lead; }, 'error'],
    ['MINIMAL ohne Einstellungen', (d) => { d.minimal.shots = []; }, 'error'],
    ['Typfehler Objekt statt Text', (d) => { d.visual.light = { a: 1 }; }, 'error'],
    ['Stufe ungültig', (d) => { d.minimal.level = 'MEGA'; }, 'error'],
  ];
  for (const [name, mut, want, note] of cases) { const d = D(); mut(d); r = await run('ceDevelop', d); assert.equal(r.status, want, name + ': ' + (r.error || ''));
    if (note) assert.ok((r.json.schemaNotes || []).some(x => note.test(x)), name + ': Notiz'); if (want === 'error') assert.ok(r.input, name + ': Rohantwort vollständig im Auftrag'); }
  r = await run('ceReview', R()); assert.equal(r.status, 'done');
  let v = R(); v.strengths = ['a', 'b', 'c', 'd', 'e']; r = await run('ceReview', v); assert.equal(r.status, 'done'); assert.ok(r.json.schemaNotes.some(x => /strengths/.test(x)));
  v = R(); v.verdict = 'super'; r = await run('ceReview', v); assert.equal(r.status, 'error');
  v = R(); delete v.suggestions; r = await run('ceReview', v); assert.equal(r.status, 'error');
  const e = JSON.parse(JSON.stringify(stub)); e.ideas[0].goal = 'LEARN'; r = await runContent('ceExplore', {}, { key: 'k', fetchImpl: async () => rep(e) }); assert.equal(r.status, 'error', 'Exploration (PR 1) bleibt streng');
});
await t('Korrekturauftrag 15: Creative Development ohne automatische zweite kostenpflichtige Anfrage bei Abschneiden; Rohantwort bleibt; Exploration unverändert', async () => {
  const D = JSON.parse(fs.readFileSync(new URL('./fixtures/ce_develop_stub.json', import.meta.url), 'utf8'));
  for (const type of ['ceDevelop', 'ceReview']) { let n = 0;
    const r = await runContent(type, {}, { key: 'k', fetchImpl: async () => { n++; return { ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input: { concept: D.concept } }], usage: { input_tokens: 10, output_tokens: 16000 }, stop_reason: 'max_tokens' }) }; } });
    assert.equal(n, 1, type + ': genau eine Anfrage'); assert.equal(r.stage, 'abgeschnitten'); assert.ok(r.retryOffered); assert.ok(r.input && r.input.concept, 'Rohantwort erhalten'); assert.ok(!r.truncRetry); }
  assert.deepEqual(CE_NO_AUTO_RETRY, ['ceDevelop', 'ceReview']);
  let n = 0; await runContent('ceExplore', {}, { key: 'k', fetchImpl: async () => { n++; return { ok: true, status: 200, text: async () => JSON.stringify({ content: [], usage: {}, stop_reason: 'max_tokens' }) }; } });
  assert.equal(n, 2, 'Exploration (PR 1): Verhalten unverändert');
});
await t('Korrekturauftrag: Annahme ohne KI (ceAccept) – gleiche Regeln wie beim Aufruf', () => {
  const D = JSON.parse(fs.readFileSync(new URL('./fixtures/ce_develop_stub.json', import.meta.url), 'utf8'));
  assert.equal(ceAccept('ceDevelop', D).status, 'done'); const b = JSON.parse(JSON.stringify(D)); delete b.concept.lead; const r = ceAccept('ceDevelop', b); assert.equal(r.status, 'error'); assert.ok(r.input, 'Rohantwort im Fehlerdatensatz');
  const e = JSON.parse(JSON.stringify(D)); e.enhanced = { skip: 'kein Mehrwert', staging: null }; assert.deepEqual(ceAccept('ceDevelop', e).json.enhanced, { skip: 'kein Mehrwert' });
});
await t('Korrekturauftrag 1–11: Arbeitsregeln und Schemas enthalten die verbindlichen Präzisierungen', () => {
  ['Think like a Creative Director. Produce like a Creator.', 'QUICK beschreibt den Produktionsaufwand, nicht die kreative Ambition', 'kein Standard', 'doseItems', 'videoVsTraining', 'Die Caption darf ergänzen, aber nie ersetzen', 'doseHow',
    'Tageslicht, ein iPhone und ein statisches Stativ', 'Eine zusätzliche Kamera allein ist kein Mehrwert', 'keine Synonyme für QUICK und SIGNATURE', 'tatsächliche Aufnahmedauer', 'operator', 'Oliver ist eine One-Man-Show',
    'DJI Pocket 3', 'Erfinde keine persönlichen Tatsachen', 'goalConflict', 'Keine erfundenen Links', 'volle Länge'].forEach(x => assert.ok(CE_DEV_RULES.includes(x), x));
  ['techFindings', 'Technische Sperren hebst du nie auf', 'handwerklich sauber, kreativ interessant, eigenständig, außergewöhnlich', 'Eine gut formulierte Ausarbeitung ist nicht automatisch eine gute Idee', 'alternativeCheck', 'erfundene Links',
    'kein schwerer Fehler', 'Movement Requirements sind keine Zeitangaben', 'ohne vorherige Folgen verständlich'].forEach(x => assert.ok(CE_REVIEW_RULES.includes(x), x));
  const dv = CE_SCHEMAS.ceDevelop.properties; assert.ok(dv.language.properties.doseItems && dv.language.properties.doseInfo.properties.trainingSec && dv.minimal.properties.doseHow && dv.minimal.properties.recording && dv.minimal.properties.shots.items.properties.operator);
  assert.ok(dv.claims.items.properties.kind.enum.includes('Volle Länge') && dv.claims.items.properties.kind.enum.includes('Videodauer'));
  const rv = CE_SCHEMAS.ceReview.properties; assert.ok(rv.level && rv.techFindings && rv.solo && rv.doCheck && rv.alternativeCheck); assert.equal(rv.criteria.items.properties.name.enum.length, 10);
  const alt = cePrompt('ceDevelop', { mode: 'alternative', previous: { title: 'X' }, idea: {} }); assert.match(alt, /Inszenierungsvariante ≠ Produktionsvariante/); assert.match(alt, /substanziell/);
  const fam = cePrompt('ceDevelop', { mode: 'family', source: { title: 'X' }, idea: {} }); assert.match(fam, /ohne Kenntnis vorheriger Folgen/); assert.match(fam, /totalEffort/);
  const doP = cePrompt('ceDevelop', { mode: 'develop', idea: { goal: 'THINK', goal2: 'DO' } }); assert.match(doP, /DO-Regeln gelten verbindlich/);
  const rp = cePrompt('ceReview', { devKind: 'alternative', source: { title: 'Vorlage' }, idea: {}, concept: {}, tech: {} }); assert.match(rp, /Vorlage, zu der dieses Konzept eine kreative Alternative/); assert.match(rp, /kein vorgegebenes Urteil/);
  const ap = cePrompt('ceDevelop', { mode: 'apply', targets: ['language'], protectedAreas: ['enhanced'], excluded: ['enhanced'], incomplete: ['s3 (ohne ENHANCED)'], suggestions: ['x'], concept: {}, idea: {} });
  assert.match(ap, /ausdrücklich ausgeschlossen: ENHANCED/); assert.match(ap, /nicht vollständig umsetzbar: s3/);
});
console.log(pass + ' Content-KI-Tests bestanden');
