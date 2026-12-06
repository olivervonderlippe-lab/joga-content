// P1-a: abgeschnittene Antworten, Pflichtfelder. Ohne echte API (simulierte Antworten).
import assert from 'node:assert/strict';
import { runLab, SCHEMAS, labPrompt, checkSchema } from '../netlify/lib/lab-ai.mjs';
let pass = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ' + name); } catch (e) { console.error('FEHLER  ' + name + '\n' + e.stack); process.exitCode = 1; } };
const U = { input_tokens: 100, output_tokens: 50 };
const ok = (input) => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input }], stop_reason: 'tool_use', usage: U }) });
const cut = () => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'tool_use', name: 'ergebnis', input: {} }], stop_reason: 'max_tokens', usage: U }) });
const SEQ = { concept: 'x', moves: [{ id: 'a', dose: 5 }, { id: 'b', dose: 5 }, { id: 'c', dose: 5 }] };
const seqFetch = (answers) => { const seen = []; const f = async (u, o) => { seen.push(JSON.parse(o.body).max_tokens); return answers[seen.length - 1](); }; f.seen = seen; return f; };

await t('Abgeschnitten → genau ein zweiter Versuch mit höherem Limit, Kosten beider Versuche getrennt', async () => {
  const f = seqFetch([cut, () => ok(SEQ)]);
  const r = await runLab('labSequenz', {}, { key: 'k', fetchImpl: f });
  assert.equal(r.status, 'done'); assert.equal(f.seen.length, 2); assert.ok(f.seen[1] > f.seen[0]);
  assert.equal(r.usageParts.length, 2); assert.equal(r.usage.input_tokens, 200); assert.ok(r.truncRetry);
});
await t('Zweimal abgeschnitten → Fehler „abgeschnitten“, kein dritter Versuch', async () => {
  const f = seqFetch([cut, cut, () => ok(SEQ)]);
  const r = await runLab('labSequenz', {}, { key: 'k', fetchImpl: f });
  assert.equal(r.status, 'error'); assert.equal(r.stage, 'abgeschnitten'); assert.equal(f.seen.length, 2);
});
await t('Nicht abgeschnitten → ein Aufruf', async () => {
  const f = seqFetch([() => ok(SEQ)]); const r = await runLab('labSequenz', {}, { key: 'k', fetchImpl: f });
  assert.equal(r.status, 'done'); assert.equal(f.seen.length, 1); assert.equal(r.usageParts.length, 1);
});
await t('Musikcharakter und Schnittidee sind Pflicht (Texte und Mini Statement)', async () => {
  ['labContent', 'labStatement'].forEach(k => { assert.ok(SCHEMAS[k].required.includes('music'), k); assert.ok(SCHEMAS[k].required.includes('cut'), k); });
});
await t('P1-d: Leitidee vor der Bewegungsauswahl, Sequenz nur aus Menü-Codes', async () => {
  const pl = labPrompt('labLeitidee', { format: 'F', formatName: 'Mini Flow', formatLogic: 'F', catalog: 'K1 | KATALOG', families: 'X' });
  assert.ok(/aus konkretem Bewegungsmaterial/.test(pl) && /KATALOG/.test(pl) && /was der KÖRPER tatsächlich macht/.test(pl) && /anchors/.test(pl));
  const pm = labPrompt('labLeitidee', { format: 'M', formatName: 'Daily Moves', formatLogic: 'M', catalog: 'K1', families: 'X' });
  assert.ok(/ORDNUNGSPRINZIP/.test(pm) && /keine Choreografie/.test(pm) && !/KÖRPER tatsächlich/.test(pm));
  assert.ok(SCHEMAS.labLeitidee.required.includes('anchors') && SCHEMAS.labLeitidee.required.includes('motifMovement') && !SCHEMAS.labLeitidee.required.includes('title'));
  const pc = labPrompt('labChoreo', { formatName: 'Mini Flow', format: 'F', leit: { title: 'X' }, menu: 'M1 | A', guide: 'G', formatLogic: 'F' });
  assert.ok(/NUR Bausteine aus dem Menü/.test(pc) && /Richtwerte/.test(pc) && /M1 \| A/.test(pc));
  assert.ok(SCHEMAS.labChoreo.required.includes('steps'));
  assert.deepEqual(checkSchema({ steps: [{ code: 'M1', side: null, function: 'Bewegung', why: 'x' }, { code: 'T2', side: 'R', function: 'Durchgang', why: 'y' }], realization: 'r', oneSided: false }, SCHEMAS.labChoreo, 'e'), []);
});
await t('PR 3: Review bewertet die tatsächliche Sequenz formatspezifisch; Revision gezielt', async () => {
  const pr = labPrompt('labReview', { format: 'M', formatName: 'Daily Moves', leit: {}, brief: 'B', sequence: '1. X', metrics: 'M', criteria: 'Alltagsnutzen', notes: '' });
  assert.ok(/TATSÄCHLICHE Sequenz/.test(pr) && /Alltagsnutzen/.test(pr) && /Kein Maßstab für Choreografie/.test(pr) && /Schönschreibung/.test(pr));
  const rv = labPrompt('labChoreo', { formatName: 'Mini Flow', format: 'F', leit: {}, menu: 'M1', guide: 'G', formatLogic: 'F', revision: { original: 'M1, M2', strengths: 'S', weaknesses: 'W', ideaViable: false, ideaNote: 'N' } });
  assert.ok(/GEZIELTE ÜBERARBEITUNG/.test(rv) && /leitChange/.test(rv) && /unkontrolliert/.test(rv));
  assert.deepEqual(checkSchema({ criteria: [{ name: 'a', score: 4, note: 'n' }], overall: 4, strengths: [], weaknesses: [{ issue: 'i', fix: 'f', severity: 'hoch', steps: [1], correctable: true }], assessment: 'korrigierbar', ideaViable: true, verdict: 'überarbeiten', description: 'd' }, SCHEMAS.labReview, 'e'), []);
});
await t('Review kompakt: begrenzte Listen und Feldlängen, Ausgabelimit passend; Revision gezielt mit Zeitauftrag', async () => {
  const sc = SCHEMAS.labReview; assert.ok(sc.properties.weaknesses.maxItems <= 4 && sc.properties.strengths.maxItems <= 3 && sc.properties.criteria.maxItems <= 8);
  assert.ok(!sc.properties.verdict && !sc.properties.language && !sc.properties.overall, 'keine doppelten Felder');
  const pr = labPrompt('labReview', { format: 'F', formatName: 'Mini Flow', leit: {}, brief: 'B', sequence: 's', metrics: 'm', criteria: 'c' });
  assert.ok(/Jede Kritik genau einmal/.test(pr) && /Verbindungsketten/.test(pr) && /Zielzeit ist eine Vorgabe/.test(pr));
  const rv = labPrompt('labChoreo', { formatName: 'Daily Moves', format: 'M', leit: {}, menu: 'M1', guide: 'G', formatLogic: 'M', targetLabel: '5 Min.', revision: { original: 'M1, M2', strengths: 'S', weaknesses: 'W', ideaViable: true, time: 'um ca. 70 Sek. verlängern' } });
  assert.ok(/unverändert/.test(rv) && /um ca\. 70 Sek\. verlängern/.test(rv) && /Zeitbudget/.test(rv));
});
console.log(pass + ' Tests bestanden');
