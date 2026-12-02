// P1-a: abgeschnittene Antworten, Pflichtfelder. Ohne echte API (simulierte Antworten).
import assert from 'node:assert/strict';
import { runLab, SCHEMAS } from '../netlify/lib/lab-ai.mjs';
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
console.log(pass + ' Tests bestanden');
