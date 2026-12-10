// Schritt E: Neubefüllung der Testumgebung aus Live – Auswahl, Erhalt, keine Duplikate, Herkunft, Vorschau, Sicherung, Rückkehr
import assert from 'node:assert/strict';
import { makeHandler } from '../netlify/functions/data.mjs';
import { makeBackupHandler } from '../netlify/functions/backup.mjs';
import { seedMerge, SEED_DEFAULTS } from '../netlify/lib/seed.mjs';
import { verifyBackup } from '../netlify/lib/backup.mjs';

process.env.APP_PIN = '1234'; process.env.ADMIN_PIN = 'admin-geheim';
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const PREVIEW = 'https://deploy-preview-41--joga-content.netlify.app/api/';
let ipN = 0; const ctx = () => ({ deploy: { context: 'deploy-preview', published: false }, ip: '10.4.0.' + (++ipN % 250) });
function mem() {
  const data = {}, meta = {}; let n = 0;
  const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => { const has = k in data[name]; if (o.onlyIfNew && has) return { modified: false }; if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
    return { get: async (k) => (k in data[name] ? data[name][k] : null), getWithMetadata: async (k) => (k in data[name] ? { data: data[name][k], ...meta[name][k] } : null),
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null), set: async (k, v, o) => put(k, v, o), setJSON: async (k, v, o) => put(k, JSON.stringify(v), o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k })), directories: [] }), delete: async (k) => { delete data[name][k]; delete meta[name][k]; } }; };
  return { getStore, data, meta };
}
const LIVE = { v: 1, reels: [], content: [{ id: 'p1', title: 'Live-Piece' }], labIdeas: [{ id: 'i1', runId: 'r1' }],
  labRunIndex: [{ id: 'r1', created: '2026-12-01' }], labEngineRuns: [{ id: 'r1', created: '2026-12-01' }],
  labFeedback: { r1: [{ id: 'f1', at: '2026-12-01T10:00:00Z', level: 'creative', value: 'gut' }] }, labReview: { m1: { status: 'frei' } } };
const TEST = { v: 1, reels: [], content: [{ id: 'p1', title: 'Live-Piece (im Test geändert)' }, { id: 'pT', title: 'Test-Piece' }], labIdeas: [{ id: 'i1', runId: 'r1' }, { id: 'iT', runId: 'rT' }],
  labRunIndex: [{ id: 'r1', created: '2026-12-01' }, { id: 'rT', created: '2026-12-05' }], labEngineRuns: [{ id: 'r1', created: '2026-12-01' }, { id: 'rT', created: '2026-12-05' }],
  labFeedback: { r1: [{ id: 'f1', at: '2026-12-01T10:00:00Z', level: 'creative', value: 'gut' }, { id: 'fT1', at: '2026-12-06T10:00:00Z', level: 'practical', value: 'sehr_gut' }], rT: [{ id: 'fT2', at: '2026-12-05T10:00:00Z', level: 'creative', value: 'ueberzeugend' }] },
  labReview: { m1: { status: 'gesperrt' }, m2: { status: 'frei' } }, labSettings: { breath: { a: 1 } }, labSeed: [{ at: '2026-12-01' }] };
const J = (x) => JSON.parse(JSON.stringify(x));
const H = { 'x-joga-pin': '1234' };
const setup = () => { const s = mem(); s.getStore('joga-content'); s.getStore('joga-content-test');
  s.data['joga-content']['state.json'] = JSON.stringify(LIVE); s.meta['joga-content']['state.json'] = { etag: '"L"', metadata: { rev: 5, savedAt: '2026-12-08T09:00:00Z' } };
  s.data['joga-content-test']['state.json'] = JSON.stringify(TEST); s.meta['joga-content-test']['state.json'] = { etag: '"T"', metadata: { rev: 3 } }; return s; };
const D = (s) => makeHandler(s.getStore, { now: () => new Date('2026-12-09T12:00:00Z') });
const call = (s, action, body, extra = {}) => D(s)(new Request(PREVIEW + 'data?action=' + action, { method: 'POST', body: body ? JSON.stringify(body) : undefined, headers: { ...H, ...extra } }), ctx());
const seed = (s, body, base = '"T"') => call(s, 'seed-from-live', body, { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': base });
const testDoc = (s) => JSON.parse(s.data['joga-content-test']['state.json']);

await t('Standard: Freigaben, Laufindex, Bewertungen, volle Läufe, Content-Konzepte bleiben; Testideen und Test-Pieces nicht', async () => {
  assert.deepEqual(SEED_DEFAULTS, { review: true, runs: true, feedback: true, engineRuns: true, concepts: true, ideas: false, pieces: false });
  const { data, report, conflicts } = seedMerge(J(LIVE), J(TEST));
  assert.deepEqual(data.labRunIndex.map(x => x.id), ['rT', 'r1']); assert.equal(data.labRunIndex[0].env, 'test'); assert.equal(data.labRunIndex[1].env, undefined);
  assert.deepEqual(data.labEngineRuns.map(x => x.id + ':' + (x.env || 'live')), ['rT:test', 'r1:live']);
  assert.deepEqual(data.labFeedback.r1.map(e => e.id + ':' + (e.env || 'live')), ['f1:live', 'fT1:test'], 'Bewertung eines Live-Laufs aus dem Test bleibt, markiert, ohne Duplikat');
  assert.deepEqual(data.labFeedback.rT.map(e => e.id), ['fT2']);
  assert.deepEqual(data.labReview, { m1: { status: 'gesperrt' }, m2: { status: 'frei' } }, 'Freigaben: Teststand gilt'); assert.deepEqual(conflicts, ['labReview:m1'], 'Abweichung gemeldet, nicht still');
  assert.deepEqual(data.labSettings, { breath: { a: 1 } });
  assert.deepEqual(data.content, LIVE.content, 'Test-Pieces nicht übernommen, Live-Piece unverändert'); assert.deepEqual(data.labIdeas, LIVE.labIdeas);
  assert.equal(report.pieces.dropped, 1); assert.equal(report.ideas.dropped, 1); assert.equal(report.runs.kept, 1); assert.equal(report.runs.duplicates, 1); assert.equal(report.feedback.kept, 2); assert.equal(report.feedback.duplicates, 1);
});
await t('Content Engine: Test-Konzepte, Index und Snapshots bleiben markiert, ohne Duplikate; Live hat Vorrang; abwählbar', async () => {
  const L = { ...J(LIVE), labConcepts: [{ id: 'c1', created: '2026-12-09T10:00:00Z' }], labConceptIndex: [{ id: 'c1', created: '2026-12-09T10:00:00Z' }], labMoveSnaps: { 'r1:s1': { key: 'r1:s1', runId: 'r1' } } };
  const T = { ...J(TEST), labConcepts: [{ id: 'c1', created: '2026-12-09T10:00:00Z', title: 'im Test' }, { id: 'cT', created: '2026-12-09T11:00:00Z' }],
    labConceptIndex: [{ id: 'c1', created: '2026-12-09T10:00:00Z' }, { id: 'cT', created: '2026-12-09T11:00:00Z' }], labMoveSnaps: { 'r1:s1': { key: 'r1:s1', runId: 'r1', x: 1 }, 'rT:s2': { key: 'rT:s2', runId: 'rT' } } };
  const { data, report } = seedMerge(J(L), J(T));
  assert.deepEqual(data.labConcepts.map(c => c.id + ':' + (c.env || 'live')), ['cT:test', 'c1:live']); assert.equal(data.labConcepts[1].title, undefined, 'gleiche ID: Live gilt');
  assert.deepEqual(data.labConceptIndex.map(c => c.id + ':' + (c.env || 'live')), ['cT:test', 'c1:live']);
  assert.deepEqual(Object.keys(data.labMoveSnaps).sort(), ['r1:s1', 'rT:s2']); assert.equal(data.labMoveSnaps['r1:s1'].x, undefined); assert.equal(data.labMoveSnaps['rT:s2'].env, 'test');
  assert.equal(report.concepts.kept, 1); assert.equal(report.concepts.duplicates, 1); assert.equal(report.concepts.snapsKept, 1);
  const again = seedMerge(data, data); assert.equal(again.data.labConcepts.length, 2, 'zweite Neubefüllung ohne Duplikate'); assert.equal(again.data.labConceptIndex.length, 2);
  const off = seedMerge(J(L), J(T), { concepts: false }); assert.deepEqual(off.data.labConceptIndex, L.labConceptIndex); assert.equal(off.report.concepts.dropped, 1);
  const none = seedMerge(J(LIVE), J(TEST)); assert.equal(none.data.labConcepts, undefined, 'ohne Konzepte entsteht kein neuer Bereich');
});
await t('Testideen und Test-Pieces nur auf ausdrücklichen Wunsch, markiert, ohne Duplikate', async () => {
  const { data, report } = seedMerge(J(LIVE), J(TEST), { ideas: true, pieces: true });
  assert.deepEqual(data.content.map(c => c.id + ':' + (c.env || 'live')), ['p1:live', 'pT:test']); assert.equal(data.content[0].title, 'Live-Piece', 'gleiche ID: Live gilt');
  assert.deepEqual(data.labIdeas.map(c => c.id + ':' + (c.env || 'live')), ['i1:live', 'iT:test']);
  assert.equal(report.pieces.kept, 1); assert.equal(report.pieces.duplicates, 1);
  const again = seedMerge(data, data, { ideas: true, pieces: true }); assert.equal(again.data.content.length, 2, 'zweite Neubefüllung erzeugt keine Duplikate'); assert.equal(again.data.labFeedback.r1.length, 2);
});
await t('Abgewählte Bereiche: aus Live ersetzt, Verlust in der Vorschau gezählt', async () => {
  const { data, report } = seedMerge(J(LIVE), J(TEST), { review: false, runs: false, feedback: false, engineRuns: false });
  assert.deepEqual(data.labReview, LIVE.labReview); assert.deepEqual(data.labRunIndex, LIVE.labRunIndex); assert.deepEqual(data.labFeedback, LIVE.labFeedback); assert.equal(data.labSettings, undefined);
  assert.equal(report.review.dropped, 3); assert.equal(report.runs.dropped, 1); assert.equal(report.feedback.dropped, 2); assert.equal(report.engineRuns.dropped, 1);
});
await t('Volle Laufdetails: die neuesten 40 aus beiden Beständen', async () => {
  const live = { labEngineRuns: Array.from({ length: 30 }, (_, i) => ({ id: 'L' + i, created: '2026-11-' + String(i % 28 + 1).padStart(2, '0') })) };
  const test = { labEngineRuns: Array.from({ length: 20 }, (_, i) => ({ id: 'T' + i, created: '2026-12-' + String(i % 9 + 1).padStart(2, '0') })) };
  const { data, report } = seedMerge(live, test); assert.equal(data.labEngineRuns.length, 40); assert.equal(data.labEngineRuns.filter(x => x.env === 'test').length, 20); assert.equal(report.engineRuns.trimmed, 10);
});
await t('Vorschau: nur lesen, gleiche Zahlen wie die Neubefüllung, nur in der Testumgebung', async () => {
  const s = setup(); const snap = () => JSON.stringify([s.data['joga-content'], s.data['joga-content-test'], s.data['joga-backups-test'] || {}]); const before = snap();
  const r = await call(s, 'seed-preview', { ideas: true }); const p = await r.json(); assert.equal(r.status, 200);
  assert.equal(snap(), before, 'nichts geschrieben'); assert.equal(p.report.ideas.kept, 1); assert.equal(p.report.pieces.dropped, 1); assert.equal(p.base, '"T"');
  const lr = await D(s)(new Request('https://joga-content.netlify.app/api/data?action=seed-preview', { method: 'POST', headers: H }), { deploy: { context: 'production', published: true }, ip: '10.4.1.1' });
  assert.equal(lr.status, 403);
});
await t('Neubefüllung: Pflicht-Sicherung vorher, Herkunft im Teststand, Live nur gelesen, Rückkehr über die Sicherung', async () => {
  const s = setup(); const liveBefore = s.data['joga-content']['state.json'];
  const r = await seed(s, { ideas: true }); const b = await r.json(); assert.equal(r.status, 200, JSON.stringify(b));
  assert.ok(b.preSeed); const v = verifyBackup(s.data['joga-backups-test'][b.preSeed], { schema: false }); assert.ok(v.ok); assert.deepEqual(JSON.parse(v.raw), TEST, 'Sicherung = bisheriger Teststand');
  const d = testDoc(s); assert.equal(d.labSeed.length, 2, 'Herkunftsverlauf'); assert.equal(d.labSeed[0].live.rev, 5); assert.equal(d.labSeed[0].preSeed, b.preSeed); assert.equal(d.labSeed[0].options.ideas, true);
  assert.equal(d.labIdeas.find(i => i.id === 'iT').env, 'test'); assert.equal(s.data['joga-content']['state.json'], liveBefore, 'Live unverändert');
  // Rückkehr: Sicherung „Vor Live-Kopie“ wiederherstellen → exakt der vorherige Teststand
  const B = makeBackupHandler(s.getStore, { now: () => new Date('2026-12-09T12:05:00Z') });
  const rr = await B(new Request(PREVIEW + 'backup?action=restore&key=' + encodeURIComponent(b.preSeed), { method: 'POST', headers: { ...H, 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': s.meta['joga-content-test']['state.json'].etag } }), ctx());
  assert.equal(rr.status, 200); assert.deepEqual(testDoc(s), TEST);
});
await t('Neubefüllung bricht ab: veralteter Basisstand, fehlende Admin-PIN', async () => {
  const s = setup();
  assert.equal((await seed(s, {}, '"alt"')).status, 409); assert.deepEqual(testDoc(s), TEST);
  assert.equal((await call(s, 'seed-from-live', {}, { 'x-joga-base-etag': '"T"' })).status, 403); assert.deepEqual(testDoc(s), TEST);
  assert.equal(Object.keys(s.data['joga-backups-test'] || {}).length, 0, 'keine Sicherung ohne Berechtigung');
});
console.log(pass + ' Tests bestanden');
