// P0: Live- und Testdaten getrennt. Läuft ohne Netlify mit einem Speicher im Arbeitsspeicher.
import assert from 'node:assert/strict';
import { dataEnv, storeName } from '../netlify/lib/env.mjs';
import { makeHandler, mergeKeepReview } from '../netlify/functions/data.mjs';

let pass = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ' + name); } catch (e) { console.error('FEHLER  ' + name + '\n' + e.stack); process.exitCode = 1; } };

const LIVE = 'https://joga-content.netlify.app/api/data';
const PREVIEW = 'https://deploy-preview-24--joga-content.netlify.app/api/data';
const ctx = (context, published) => ({ deploy: { context, published } });
const req = (url, method = 'GET', body) => new Request(url, { method, body, headers: { 'x-joga-pin': '1234' } });

function memStores(seed = {}) {
  const data = {}; const writes = [];
  Object.entries(seed).forEach(([n, v]) => { data[n] = { ...v }; });
  const getStore = (name) => {
    data[name] = data[name] || {};
    return {
      get: async (k) => (k in data[name] ? data[name][k] : null),
      set: async (k, v) => { writes.push(name); data[name][k] = v; },
      setJSON: async (k, v) => { writes.push(name); data[name][k] = JSON.stringify(v); },
    };
  };
  return { getStore, data, writes };
}
process.env.APP_PIN = '1234';

await t('Hauptadresse + production = live', () => assert.equal(dataEnv(req(LIVE), ctx('production', true)), 'live'));
await t('Deploy-Preview = test', () => assert.equal(dataEnv(req(PREVIEW), ctx('deploy-preview', false)), 'test'));
await t('Preview-Hostname gewinnt, auch wenn Kontext fehlt', () => assert.equal(dataEnv(req(PREVIEW), {}), 'test'));
await t('Deploy-Permalink eines Produktiv-Deploys = test (nie Live über Nebenadressen)', () => assert.equal(dataEnv(req('https://674a1b--joga-content.netlify.app/api/data'), ctx('production', true)), 'test'));
await t('Branch-Deploy = test', () => assert.equal(dataEnv(req('https://p0-testdaten--joga-content.netlify.app/x'), ctx('branch-deploy', false)), 'test'));
await t('Lokal (netlify dev) = test', () => assert.equal(dataEnv(req('http://localhost:8888/api/data'), ctx('dev', false)), 'test'));
await t('Hauptadresse ohne Deploy-Angabe = live (sonst stünde die Live-App leer da)', () => assert.equal(dataEnv(req(LIVE), undefined), 'live'));
await t('Veröffentlichter Preview auf der Hauptadresse = live', () => assert.equal(dataEnv(req(LIVE), ctx('deploy-preview', true)), 'live'));
await t('Speichernamen', () => { assert.equal(storeName('joga-content', 'live'), 'joga-content'); assert.equal(storeName('joga-lab', 'test'), 'joga-lab-test'); });

await t('Preview liest nie die Live-Daten', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' } });
  const r = await makeHandler(s.getStore)(req(PREVIEW), ctx('deploy-preview', false));
  assert.equal(r.headers.get('x-joga-data'), 'test'); assert.equal(await r.text(), 'null');
});
await t('Preview speichert nur in den Testspeicher, Live bleibt unverändert', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' } });
  await makeHandler(s.getStore)(req(PREVIEW, 'PUT', '{"test":1}'), ctx('deploy-preview', false));
  assert.equal(s.data['joga-content']['state.json'], '{"live":1}');
  assert.equal(s.data['joga-content-test']['state.json'], '{"test":1}');
  assert.ok(!s.writes.includes('joga-content'));
});
await t('Live speichert wie bisher in joga-content', async () => {
  const s = memStores();
  const r = await makeHandler(s.getStore)(req(LIVE, 'PUT', '{"a":1}'), ctx('production', true));
  assert.equal(r.status, 200); assert.equal(s.data['joga-content']['state.json'], '{"a":1}'); assert.ok(!s.data['joga-content-test'] || !s.data['joga-content-test']['state.json']);
});
await t('Kopie Live → Test: Live nur gelesen, Testinhalte ersetzt', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"alt":1}' } });
  const r = await makeHandler(s.getStore)(req(PREVIEW + '?action=seed-from-live', 'POST'), ctx('deploy-preview', false));
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(s.data['joga-content-test']['state.json']), { live: 1 });
  assert.equal(s.data['joga-content']['state.json'], '{"live":1}');
  assert.ok(!s.writes.includes('joga-content'));
});
await t('Kopie in der Live-Umgebung wird abgelehnt', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' } });
  const r = await makeHandler(s.getStore)(req(LIVE + '?action=seed-from-live', 'POST'), ctx('production', true));
  assert.equal(r.status, 403); assert.equal(s.writes.length, 0);
});
await t('Ohne PIN kein Zugriff, auch nicht auf Testdaten', async () => {
  const s = memStores();
  const r = await makeHandler(s.getStore)(new Request(PREVIEW + '?action=seed-from-live', { method: 'POST' }), ctx('deploy-preview', false));
  assert.equal(r.status, 401); assert.equal(s.writes.length, 0);
});
await t('Es gibt keinen Weg von Test nach Live', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"test":1}' } });
  for (const a of ['seed-to-live', 'publish', 'copy']) await makeHandler(s.getStore)(req(LIVE + '?action=' + a, 'POST'), ctx('production', true));
  assert.ok(!s.writes.includes('joga-content'));
});

await t('Kopie Live → Test behält Testfreigaben und Korrekturen, meldet Abweichungen, Testideen werden ersetzt', async () => {
  const live = { labIdeas: [{ id: 'L' }], labReview: { ya1: { status: 'frei', v: 2 }, ya4: { status: 'frei', v: 1 } }, labSettings: { breath: { normal: 6 } } };
  const test = { labIdeas: [{ id: 'T' }], labReview: { ya1: { status: 'korrektur', note: 'Fersen' }, st8: { status: 'frei', v: 3 } }, labEdgeReview: { 'DD>BE': { status: 'frei', sec: 2 } }, labLibReview: { 'combo:k-sun-a': { status: 'frei', v: 2 } }, labSettings: { breath: { normal: 5 } }, labImportLog: [{ at: 'x' }] };
  const s = memStores({ 'joga-content': { 'state.json': JSON.stringify(live) }, 'joga-content-test': { 'state.json': JSON.stringify(test) } });
  const r = await makeHandler(s.getStore)(req(PREVIEW + '?action=seed-from-live', 'POST'), ctx('deploy-preview', false));
  const out = JSON.parse(s.data['joga-content-test']['state.json']); const body = await r.json();
  assert.deepEqual(out.labIdeas, [{ id: 'L' }], 'Ideen kommen aus Live');
  assert.equal(out.labReview.ya1.status, 'korrektur'); assert.equal(out.labReview.st8.status, 'frei'); assert.equal(out.labReview.ya4.status, 'frei');
  assert.equal(out.labEdgeReview['DD>BE'].sec, 2); assert.equal(out.labLibReview['combo:k-sun-a'].v, 2); assert.equal(out.labSettings.breath.normal, 5); assert.deepEqual(out.labImportLog, [{ at: 'x' }]);
  assert.deepEqual(body.conflicts.sort(), ['labReview:ya1', 'labSettings:breath']);
  assert.equal(s.data['joga-content']['state.json'], JSON.stringify(live), 'Live unverändert'); assert.ok(!s.writes.includes('joga-content'));
});
await t('Zusammenführung ohne Testdaten: reine Live-Kopie', () => { const { data, kept } = mergeKeepReview({ a: 1 }, null); assert.deepEqual(data, { a: 1 }); assert.equal(kept, 0); });

console.log(pass + ' Tests bestanden');
