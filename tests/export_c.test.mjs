// Tests Export-Modul (Architektur C, Phase 1): Freigabe-Schalter, TEST/LIVE-Trennung, PIN, Upload-Ablauf, Warteschlange mit
// höchstens einer Maschine, Worker-Signaturen (Zeitstempel, Einmalwert, Versuch), Idempotenz, Wiederholungsregeln, Abbruch.
import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { makeExportHandler, jobToken, signBody, keys } from '../netlify/functions/export.mjs';
import { unq } from '../netlify/lib/export-r2.mjs';
import { EXPORT_ENVS } from '../netlify/lib/export-config.mjs';

let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const PREVIEW = 'https://deploy-preview-99--joga-content.netlify.app/api/export', LIVE = 'https://joga-content.netlify.app/api/export';
process.env.APP_PIN = '1234';
const SECRET = 'cb-' + randomBytes(16).toString('hex');
const IMG = 'registry.fly.io/joga-media-worker-test@sha256:' + 'a'.repeat(64);
const ENV = { EXPORT_ENABLED: '1', APP_PIN: '1234', R2_ACCOUNT_ID: 'acc', R2_ACCESS_KEY_ID: 'AKID-geheim', R2_SECRET_ACCESS_KEY: 'SAK-geheim', R2_BUCKET: 'joga-media-test', R2_JURISDICTION: 'eu', FLY_APP: 'joga-media-worker-test', FLY_API_TOKEN: 'FlyV1 fm2_geheim', EXPORT_CALLBACK_SECRET: SECRET };
const sha = (s) => createHash('sha256').update(s).digest('hex');

function authStore() { const m = new Map(); return () => ({ get: async (k) => m.get(k) ?? null, getWithMetadata: async (k) => m.has(k) ? { data: m.get(k), etag: 'e' } : null, set: async (k, v) => { m.set(k, v); return { modified: true }; } }); }
function fakeR2() {
  const objs = new Map(); let n = 0; const mp = new Map();
  const r = {
    objs, mp, puts: 0,
    async headBucket() { return { ok: true, status: 200 }; },
    async getJson(k) { const o = objs.get(k); return o ? { data: JSON.parse(o.body), etag: o.etag } : null; },
    async putJson(k, obj, o = {}) {
      await new Promise(res => setImmediate(res));
      const cur = objs.get(k);
      if (o.ifNoneMatch === '*' && cur) return { ok: false, status: 412 };
      if (o.ifMatch && (!cur || cur.etag !== o.ifMatch)) return { ok: false, status: 412 };
      const etag = 'e' + (++n); objs.set(k, { body: JSON.stringify(obj), etag, at: Date.now() }); r.puts++; return { ok: true, etag };
    },
    async del(k) { objs.delete(k); return true; },
    async list(prefix) { return [...objs.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })); },
    async createMultipart(k) { const id = 'up' + (++n); mp.set(id, { key: k, parts: [] }); return id; },
    async listParts(k, id) { const u = mp.get(id); return u ? u.parts : null; },
    async completeMultipart(k, id) { mp.delete(id); objs.set(k, { body: '{}', etag: 'src' }); return true; },
    async abortMultipart(k, id) { mp.delete(id); return true; },
    async presign(method, key, ttl, q = {}) { return `https://acc.eu.r2.cloudflarestorage.com/joga-media-test/${key}?X-Amz-Expires=${ttl}&X-Amz-Signature=sig&m=${method}${q.partNumber ? '&partNumber=' + q.partNumber : ''}`; },
  };
  return r;
}
function fakeFly() {
  const machines = []; let n = 0;
  const f = { machines, failStart: 0, starts: [],
    appName: 'joga-media-worker-test',
    async app() { return { name: 'joga-media-worker-test' }; },
    async list() { await new Promise(res => setImmediate(res)); return machines.map(m => ({ ...m })); },
    active(l) { return l.filter(m => !['destroyed', 'destroying'].includes(m.state)); },
    async start(spec) { if (f.failStart > 0) { f.failStart--; throw Object.assign(new Error('Fly Start: HTTP 503'), { code: 'fly-503' }); } const m = { id: 'm' + (++n), state: 'started', spec }; machines.push(m); f.starts.push(spec); return { id: m.id, state: 'started' }; },
    async probe(spec) { if (f.failProbe) throw new Error('Fly Startprobe: HTTP 400 Region'); const m = { id: 'p' + (++n), state: 'created', spec }; machines.push(m); return { id: m.id, state: 'created' }; },
    async stop(id) { const m = machines.find(x => x.id === id); if (m) m.state = 'destroyed'; return true; },
  };
  return f;
}
function setup(o = {}) {
  let clock = o.clock || Date.parse('2026-12-21T10:00:00Z');
  const r2 = fakeR2(), fly = fakeFly();
  const fetchCalls = [];
  const h = makeExportHandler({ r2, fly, env: { ...ENV, ...(o.env || {}) }, getStore: authStore(), now: () => new Date(clock), config: { workerImage: IMG, cleanupUrl: '', partSize: 16 * 1024 * 1024, allowWithoutClientKey: true, ...(o.config || {}) }, fetchImpl: async (url, init) => { fetchCalls.push({ url, init }); if (o.fetchImpl) { const x = await o.fetchImpl(url, init); if (x) return x; } return new Response('{"ok":true}', { status: 200 }); } });
  const ctx = (prod) => ({ deploy: { context: prod ? 'production' : 'deploy-preview', published: !!prod }, ip: '10.0.0.' + Math.floor(Math.random() * 200) });
  const call = async (method, path, body, { pin = '1234', base = PREVIEW, prod = false, headers = {} } = {}) => {
    const res = await h(new Request(base + path, { method, headers: { 'content-type': 'application/json', ...(pin ? { 'x-joga-pin': pin } : {}), ...headers }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) }), ctx(prod));
    return { status: res.status, body: await res.json() };
  };
  const worker = async (path, id, attempt, obj, { ts = Math.floor(clock / 1000), nonce = randomBytes(12).toString('hex'), tamper = false } = {}) => {
    const job = (await r2.getJson(keys.job(id))).data;
    const tok = jobToken(SECRET, id, attempt, job.salt), raw = JSON.stringify(obj);
    const sig = signBody(tok, [String(ts), id, String(attempt), nonce, sha(tamper ? raw + 'x' : raw)]);
    return call('POST', path, raw, { pin: '', headers: { 'x-job-id': id, 'x-job-attempt': String(attempt), 'x-job-ts': String(ts), 'x-job-nonce': nonce, 'x-job-sig': sig } });
  };
  const upload = async (b = {}) => {
    const c = await call('POST', '/jobs', { name: 'luna' + randomBytes(4).toString('hex') + '.mp4', size: 40 * 1024 * 1024, contentType: 'video/mp4', segments: [{ start: 0, end: 2 }, { start: 2, end: 4 }, { start: 4, end: 6 }], ...b });
    assert.equal(c.status, 201, JSON.stringify(c.body));
    const id = c.body.id, j = (await r2.getJson(keys.job(id))).data;
    const pu = await call('POST', `/jobs/${id}/parts`, { parts: [1, 2, 3] });
    assert.equal(pu.status, 200); assert.equal(pu.body.urls.length, 3);
    const sizes = [16, 16, 8].map(x => x * 1024 * 1024);
    r2.mp.get(j.upload.uploadId).parts = sizes.map((s, i) => ({ n: i + 1, etag: 'p' + i, size: s }));
    return id;
  };
  return { r2, fly, call, worker, upload, fetchCalls, tick: (ms) => { clock += ms; }, get clock() { return clock; } };
}

await t('Schalter aus → 404, auch mit PIN', async () => { const s = setup({ env: { EXPORT_ENABLED: '' } }); const r = await s.call('GET', '/jobs'); assert.equal(r.status, 404); assert.equal(r.body.code, 'disabled'); });
await t('TEST-Deploy: Anfrage über die Hauptadresse (LIVE) → 403 env-mismatch', async () => { const s = setup(); const r = await s.call('GET', '/jobs', undefined, { base: LIVE, prod: true }); assert.equal(r.status, 403); assert.equal(r.body.code, 'env-mismatch'); });
await t('LIVE-Deploy: Preview-Anfrage → 403, LIVE-Anfrage → LIVE-Status', async () => {
  const live = { R2_BUCKET: 'joga-media-live', FLY_APP: 'joga-media-worker-live' };
  const s = setup({ env: live });
  const a = await s.call('GET', '/status'); assert.equal(a.status, 403); assert.equal(a.body.code, 'env-mismatch');
  const b = await s.call('GET', '/status', undefined, { base: LIVE, prod: true }); assert.equal(b.status, 200, JSON.stringify(b.body)); assert.equal(b.body.env, 'live'); assert.equal(b.body.limits.dailyLimit, 30);
  // Hauptadresse, aber Deploy nicht veröffentlicht (Permalink-Fall) → TEST-Anfrage → abgelehnt
  const c = await s.call('GET', '/status', undefined, { base: LIVE, prod: false }); assert.equal(c.body.code, 'env-mismatch');
});
await t('LIVE ohne eingetragenes Worker-Image startet keine Maschine', async () => {
  const s = setup({ env: { R2_BUCKET: 'joga-media-live', FLY_APP: 'joga-media-worker-live' }, config: { workerImage: null } });
  const st = await s.call('GET', '/status', undefined, { base: LIVE, prod: true }); assert.equal(st.body.workerPinned, false);
  const r = await s.call('POST', '/kick-now', {}, { base: LIVE, prod: true }); assert.equal(r.body.started, false); assert.equal(r.body.reason, 'image-not-pinned'); assert.equal(s.fly.starts.length, 0);
});
await t('Eingetragene Umgebungen: LIVE-Image und LIVE-Aufräum-Worker nur LIVE, TEST nur TEST, je per Digest', () => {
  const T = EXPORT_ENVS.test, L = EXPORT_ENVS.live;
  assert.match(L.workerImage, /^registry\.fly\.io\/joga-media-worker-live@sha256:[a-f0-9]{64}$/);
  assert.match(T.workerImage, /^registry\.fly\.io\/joga-media-worker-test@sha256:[a-f0-9]{64}$/);
  assert.equal(L.cleanupUrl, 'https://joga-media-cleanup-live.stpauli20359.workers.dev');
  assert.equal(T.cleanupUrl, 'https://joga-media-cleanup-test.stpauli20359.workers.dev');
  assert.ok(!/test/.test(L.workerImage + L.cleanupUrl), 'kein TEST-Wert in LIVE'); assert.ok(!/live/.test(T.workerImage + T.cleanupUrl), 'kein LIVE-Wert in TEST');
  assert.equal(L.dailyLimit, 30); assert.equal(T.dailyLimit, 20);
});
await t('LIVE-Deploy mit echtem LIVE-Eintrag: Selbsttest bestätigt Image aus der LIVE-Registry; Preview-Anfrage bleibt gesperrt', async () => {
  const s = setup({ env: { R2_BUCKET: 'joga-media-live', FLY_APP: 'joga-media-worker-live' }, config: { workerImage: EXPORT_ENVS.live.workerImage } });
  const st = await s.call('GET', '/status', undefined, { base: LIVE, prod: true }); assert.equal(st.body.env, 'live'); assert.equal(st.body.workerPinned, true);
  const self = await s.call('GET', '/selftest', undefined, { base: LIVE, prod: true }); const c = Object.fromEntries(self.body.checks.map(x => [x.name, x]));
  assert.ok(c['Worker-Image aus der Registry dieser Umgebung'].ok, JSON.stringify(c['Worker-Image aus der Registry dieser Umgebung']));
  assert.equal((await s.call('GET', '/status', undefined, { base: PREVIEW })).body.code, 'env-mismatch');
  const s2 = setup({ config: { workerImage: EXPORT_ENVS.live.workerImage } }); const self2 = await s2.call('GET', '/selftest');
  assert.ok(!Object.fromEntries(self2.body.checks.map(x => [x.name, x]))['Worker-Image aus der Registry dieser Umgebung'].ok, 'TEST-Deploy lehnt LIVE-Image ab');
});
await t('Image der anderen Umgebung startet nie eine Maschine (TEST mit LIVE-Image, LIVE mit TEST-Image)', async () => {
  const a = setup({ config: { workerImage: EXPORT_ENVS.live.workerImage } }); const id = await a.upload();
  const r = await a.call('POST', `/jobs/${id}/complete`, {}); assert.equal(r.body.next.reason, 'image-wrong-env'); assert.equal(a.fly.starts.length, 0);
  const b = setup({ env: { R2_BUCKET: 'joga-media-live', FLY_APP: 'joga-media-worker-live' }, config: { workerImage: EXPORT_ENVS.test.workerImage } });
  const k = await b.call('POST', '/kick-now', {}, { base: LIVE, prod: true }); assert.equal(k.body.started, false); assert.equal(b.fly.starts.length, 0);
});
await t('Uneinheitliche Konfiguration (TEST-Bucket + LIVE-App oder umgekehrt) → Sperre', async () => {
  for (const e of [{ R2_BUCKET: 'joga-media-live' }, { FLY_APP: 'joga-media-worker-live' }, { R2_BUCKET: 'joga-media' }]) { const s = setup({ env: e }); const r = await s.call('GET', '/jobs'); assert.equal(r.status, 500); assert.equal(r.body.code, 'config-guard'); }
});
await t('ohne PIN → 401', async () => { const s = setup(); assert.equal((await s.call('GET', '/jobs', undefined, { pin: '' })).status, 401); assert.equal((await s.call('GET', '/jobs', undefined, { pin: 'falsch' })).status, 401); });
await t('Anlage prüft Größe, Segmente, Tageslimit', async () => {
  const s = setup();
  assert.equal((await s.call('POST', '/jobs', { size: 5e9, segments: [{ start: 0, end: 1 }] })).body.code, 'size');
  assert.equal((await s.call('POST', '/jobs', { size: 1e6, segments: [] })).body.code, 'segments');
  assert.equal((await s.call('POST', '/jobs', { size: 1e6, segments: [{ start: 2, end: 1 }] })).body.code, 'segments');
  assert.equal((await s.call('POST', '/jobs', { size: 1e6, segments: [{ start: 0, end: 301 }] })).body.code, 'segments');
  const s2 = setup({ config: { dailyLimit: 2 } });
  for (let i = 0; i < 2; i++) assert.equal((await s2.call('POST', '/jobs', { name: 'd' + i, size: 1e6, segments: [{ start: 0, end: 1 }] })).status, 201);
  const r = await s2.call('POST', '/jobs', { name: 'd9', size: 1e6, segments: [{ start: 0, end: 1 }] }); assert.equal(r.status, 429); assert.equal(r.body.code, 'daily-limit');
});
await t('Upload unvollständig → kein Abschluss; vollständig → wartend und Start genau einer Maschine', async () => {
  const s = setup();
  const c = await s.call('POST', '/jobs', { name: 'x.mp4', size: 40 * 1024 * 1024, segments: [{ start: 0, end: 1 }] });
  const r = await s.call('POST', `/jobs/${c.body.id}/complete`, {}); assert.equal(r.status, 409); assert.equal(r.body.code, 'incomplete');
  const id = await s.upload();
  const done = await s.call('POST', `/jobs/${id}/complete`, {});
  assert.equal(done.status, 200); assert.equal(done.body.next.started, true);
  const spec = s.fly.starts[0];
  assert.equal(spec.image, IMG); assert.equal(spec.size, 'performance-2x'); assert.equal(spec.region, 'fra'); assert.equal(spec.env.MAX_COST_USD, '0.05');
  assert.equal(spec.env.API_BASE, 'https://deploy-preview-99--joga-content.netlify.app'); assert.equal(spec.env.HARD_LIMIT_MS, '660000');
  assert.ok(!JSON.stringify(spec).includes(SECRET), 'Server-Geheimnis darf nicht an die Maschine');
  const again = await s.call('POST', `/jobs/${id}/complete`, {}); assert.equal(again.body.already, true); assert.equal(s.fly.starts.length, 1);
});
await t('höchstens eine Maschine: zweiter Auftrag wartet; parallele Anstöße starten nur einen', async () => {
  const s = setup();
  const a = await s.upload(); await s.call('POST', `/jobs/${a}/complete`, {});
  const b = await s.upload(); const rb = await s.call('POST', `/jobs/${b}/complete`, {});
  assert.equal(rb.body.state, 'queued'); assert.equal(rb.body.next.started, false); assert.equal(s.fly.starts.length, 1);
  // parallel: Sperre frei, keine Maschine aktiv, zwei Anstöße gleichzeitig
  const s2 = setup(); const x = await s2.upload(), y = await s2.upload();
  await s2.call('POST', `/jobs/${x}/complete`, {}); s2.fly.machines.length = 0; await s2.r2.putJson(keys.lock, { jobId: null, at: new Date(s2.clock).toISOString() });
  await s2.r2.objs.delete(keys.job(x));
  await s2.call('POST', `/jobs/${y}/complete`, {}); // startet y
  s2.fly.machines.length = 0; await s2.r2.putJson(keys.lock, { jobId: null, at: new Date(s2.clock).toISOString() });
  const z1 = await s2.upload(), z2 = await s2.upload();
  for (const z of [z1, z2]) { const j = (await s2.r2.getJson(keys.job(z))).data; await s2.r2.completeMultipart(keys.src(z), j.upload.uploadId); j.state = 'queued'; j.queuedAt = new Date(s2.clock).toISOString(); await s2.r2.putJson(keys.job(z), j); }
  await s2.r2.objs.delete(keys.job(y));
  const before = s2.fly.starts.length;
  const res = await Promise.all([1, 2, 3].map(() => s2.call('POST', '/kick-now', {})));
  assert.equal(s2.fly.starts.length - before, 1, 'genau ein Start trotz drei paralleler Anstöße: ' + JSON.stringify(res.map(r => r.body.reason || r.body.started)));
});
await t('Worker-Signatur: gültig → läuft; Wiederholung, Manipulation, veralteter Zeitstempel, falscher Versuch → 401', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {});
  const nonce = randomBytes(12).toString('hex');
  const m = await s.worker('/worker/manifest', id, 1, { machineId: 'm1', freeDisk: 7e9 }, { nonce });
  assert.equal(m.status, 200); assert.equal(m.body.outputs.length, 3); assert.ok(m.body.input.url.includes('in/' + id + '/source'));
  assert.equal(m.body.params.preset, 'fast'); assert.equal((await s.r2.getJson(keys.job(id))).data.state, 'running');
  assert.equal((await s.worker('/worker/manifest', id, 1, { machineId: 'm1', freeDisk: 7e9 }, { nonce })).status, 401, 'Einmalwert doppelt');
  assert.equal((await s.worker('/worker/event', id, 1, { type: 'progress', clip: 1, of: 3 }, { tamper: true })).status, 401, 'manipuliert');
  assert.equal((await s.worker('/worker/event', id, 1, { type: 'progress', clip: 1, of: 3 }, { ts: Math.floor(s.clock / 1000) - 600 })).status, 401, 'veraltet');
  const r = await s.worker('/worker/event', id, 1, { type: 'progress', clip: 1, of: 3 }); assert.equal(r.status, 200);
  // falscher Versuch
  const job = (await s.r2.getJson(keys.job(id))).data; const tok = jobToken(SECRET, id, 2, job.salt), raw = '{"type":"progress"}', ts = Math.floor(s.clock / 1000), n2 = randomBytes(12).toString('hex');
  const bad = await s.call('POST', '/worker/event', raw, { pin: '', headers: { 'x-job-id': id, 'x-job-attempt': '2', 'x-job-ts': String(ts), 'x-job-nonce': n2, 'x-job-sig': signBody(tok, [String(ts), id, '2', n2, sha(raw)]) } });
  assert.equal(bad.status, 401);
});
await t('fertig: idempotent, Sperre frei, nächster Auftrag startet; Download-Links nur bei fertig', async () => {
  const s = setup(); const a = await s.upload(); await s.call('POST', `/jobs/${a}/complete`, {}); const b = await s.upload(); await s.call('POST', `/jobs/${b}/complete`, {});
  await s.worker('/worker/manifest', a, 1, {});
  s.fly.machines[0].state = 'destroyed'; // Maschine hat sich beendet
  const rep = { clips: [1, 2, 3].map(n => ({ n, bytes: 1000 * n })), runtimeSeconds: 42, costUsd: 0.0011 };
  const d1 = await s.worker('/worker/event', a, 1, { type: 'done', report: rep });
  assert.equal(d1.body.state, 'done'); assert.equal(d1.body.next.started, true); assert.equal(d1.body.next.jobId, b);
  const d2 = await s.worker('/worker/event', a, 1, { type: 'done', report: rep }); assert.equal(d2.status, 200); assert.equal(d2.body.state, 'done'); assert.equal(s.fly.starts.length, 2, 'doppelte Meldung startet nichts');
  const st = await s.call('GET', `/jobs/${a}`); assert.equal(st.body.downloads.length, 3); assert.ok(st.body.reportUrl);
  assert.equal((await s.call('GET', `/jobs/${b}`)).body.downloads, undefined);
});
await t('Infrastrukturausfall: höchstens eine Wiederholung; Verarbeitungsfehler: keine', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {});
  await s.worker('/worker/manifest', id, 1, {}); s.fly.machines[0].state = 'destroyed';
  const f1 = await s.worker('/worker/event', id, 1, { type: 'failed', code: 'stopped', message: 'SIGTERM' });
  assert.equal(f1.body.state, 'queued'); assert.equal(f1.body.next.started, true); assert.equal(f1.body.next.attempt, 2);
  await s.worker('/worker/manifest', id, 2, {}); s.fly.machines[1].state = 'destroyed';
  const f2 = await s.worker('/worker/event', id, 2, { type: 'failed', code: 'stopped' }); assert.equal(f2.body.state, 'failed');
  const s2 = setup(); const j2 = await s2.upload(); await s2.call('POST', `/jobs/${j2}/complete`, {}); await s2.worker('/worker/manifest', j2, 1, {}); s2.fly.machines[0].state = 'destroyed';
  const f3 = await s2.worker('/worker/event', j2, 1, { type: 'failed', code: 'timeout', message: 'Zeitlimit' }); assert.equal(f3.body.state, 'failed'); assert.equal(s2.fly.starts.length, 1);
});
await t('Startfehler: einmal erneut, dann fehlgeschlagen', async () => {
  const s = setup(); s.fly.failStart = 5; const id = await s.upload();
  const r1 = await s.call('POST', `/jobs/${id}/complete`, {}); assert.equal(r1.body.next.reason, 'start-failed'); assert.equal((await s.r2.getJson(keys.job(id))).data.state, 'queued');
  const r2 = await s.call('POST', '/kick-now', {}); assert.equal(r2.body.reason, 'start-failed');
  const j = (await s.r2.getJson(keys.job(id))).data; assert.equal(j.state, 'failed'); assert.equal(j.error.code, 'start-failed');
  assert.equal((await s.call('POST', '/kick-now', {})).body.reason, 'empty');
});
await t('CPU-gebunden: einmal manuell mit performance-4x, nicht zweimal, nicht bei anderen Fehlern', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {}); await s.worker('/worker/manifest', id, 1, {}); s.fly.machines[0].state = 'destroyed';
  await s.worker('/worker/event', id, 1, { type: 'failed', code: 'cpu-bound', message: 'Hochrechnung 900 s' });
  const r = await s.call('POST', `/jobs/${id}/retry-large`, {}); assert.equal(r.body.size, 'performance-4x'); assert.equal(r.body.next.started, true);
  assert.equal(s.fly.starts[1].size, 'performance-4x'); assert.equal(s.fly.starts[1].env.RATE_USD_PER_HOUR, String(+(0.1833 * 1.154).toFixed(5)));
  await s.worker('/worker/manifest', id, 2, {}); s.fly.machines[1].state = 'destroyed';
  await s.worker('/worker/event', id, 2, { type: 'failed', code: 'cpu-bound' });
  assert.equal((await s.call('POST', `/jobs/${id}/retry-large`, {})).status, 409);
});
await t('Abbruch: Maschine wird zerstört, Upload abgebrochen, Sperre frei', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {}); await s.worker('/worker/manifest', id, 1, {});
  const r = await s.call('POST', `/jobs/${id}/abort`, {}); assert.equal(r.body.state, 'aborted'); assert.equal(r.body.machineStopped, true); assert.equal(s.fly.machines[0].state, 'destroyed');
  assert.equal((await s.r2.getJson(keys.lock)).data.jobId, null);
  const late = await s.worker('/worker/event', id, 1, { type: 'done', report: {} }); assert.equal(late.body.state, 'aborted', 'späte Fertigmeldung ändert nichts');
  const s2 = setup(); const c = await s2.call('POST', '/jobs', { size: 1e6, segments: [{ start: 0, end: 1 }] }); const up = (await s2.r2.getJson(keys.job(c.body.id))).data.upload.uploadId;
  await s2.call('POST', `/jobs/${c.body.id}/abort`, {}); assert.equal(s2.r2.mp.has(up), false);
});
await t('Anstoß durch Aufräum-Worker nur mit gültiger Signatur', async () => {
  const s = setup(); const raw = '{}', ts = String(Math.floor(s.clock / 1000)), nonce = randomBytes(16).toString('hex');
  const ok = await s.call('POST', '/kick', raw, { pin: '', headers: { 'x-joga-ts': ts, 'x-joga-nonce': nonce, 'x-joga-sig': signBody(SECRET, [ts, nonce, '/kick', sha(raw)]) } });
  assert.equal(ok.status, 200); assert.equal(ok.body.reason, 'empty');
  const bad = await s.call('POST', '/kick', raw, { pin: '', headers: { 'x-joga-ts': ts, 'x-joga-nonce': nonce, 'x-joga-sig': 'f'.repeat(64) } }); assert.equal(bad.status, 401);
  const old = String(Math.floor(s.clock / 1000) - 900);
  assert.equal((await s.call('POST', '/kick', raw, { pin: '', headers: { 'x-joga-ts': old, 'x-joga-nonce': nonce, 'x-joga-sig': signBody(SECRET, [old, nonce, '/kick', sha(raw)]) } })).status, 401);
});
await t('Probeanstoß des Aufräum-Workers: Signatur geprüft, nichts angestoßen, auch wenn ein Auftrag wartet', async () => {
  const s = setup(); const a = await s.upload(); await s.call('POST', `/jobs/${a}/complete`, {}); const b = await s.upload(); await s.call('POST', `/jobs/${b}/complete`, {});
  const startsBefore = s.fly.starts.length; s.fly.machines.forEach(m => { m.state = 'destroyed'; });
  const raw = '{"probe":true}', ts = String(Math.floor(s.clock / 1000)), nonce = randomBytes(16).toString('hex');
  const ok = await s.call('POST', '/kick', raw, { pin: '', headers: { 'x-joga-ts': ts, 'x-joga-nonce': nonce, 'x-joga-sig': signBody(SECRET, [ts, nonce, '/kick', sha(raw)]) } });
  assert.equal(ok.status, 200); assert.deepEqual(ok.body, { ok: true, probe: true, env: 'test' }); assert.equal(s.fly.starts.length, startsBefore, 'keine Maschine gestartet');
  const forged = await s.call('POST', '/kick', raw, { pin: '', headers: { 'x-joga-ts': ts, 'x-joga-nonce': randomBytes(16).toString('hex'), 'x-joga-sig': signBody(SECRET, [ts, nonce, '/kick', sha('{}')]) } }); assert.equal(forged.status, 401);
});
await t('ohne gepinntes Image startet nichts', async () => {
  const s = setup({ config: { workerImage: 'registry.fly.io/joga-media-worker-test:latest' } }); const id = await s.upload();
  const r = await s.call('POST', `/jobs/${id}/complete`, {}); assert.equal(r.body.next.reason, 'image-not-pinned'); assert.equal(s.fly.starts.length, 0);
});
await t('Selbsttest prüft bedingte Schreibvorgänge und gibt keine Geheimnisse aus', async () => {
  const s = setup(); const r = await s.call('GET', '/selftest');
  const failed = r.body.checks.filter(c => !c.ok).map(c => c.name);
  assert.deepEqual(failed, ['Aufräum-Worker eingetragen']);
  const txt = JSON.stringify(r.body);
  for (const v of [ENV.R2_ACCESS_KEY_ID, ENV.R2_SECRET_ACCESS_KEY, ENV.FLY_API_TOKEN, SECRET]) assert.ok(!txt.includes(v));
  assert.equal([...s.r2.objs.keys()].filter(k => k.startsWith('selftest/')).length, 0, 'Prüfschlüssel wieder gelöscht');
});
await t('Selbsttest warnt bei Ausfall des Aufräum-Workers, beschädigten Entwürfen und unbekannten Dateien', async () => {
  const at = (min) => new Date(Date.parse('2026-12-21T10:00:00Z') - min * 60e3).toISOString();
  let probe = { ok: true, status: 200, target: 'export-test--joga-content.netlify.app', body: { probe: true, env: 'test' } };
  const health = (runs) => async (url) => url.endsWith('/health') ? new Response(JSON.stringify({ ok: true, bucket: 'joga-media-test', app: 'joga-media-worker-test', heartbeat: runs }), { status: 200 }) : url.endsWith('/kick-probe') ? new Response(JSON.stringify(probe), { status: 200 }) : null;
  const get = async (runs) => { const s = setup({ config: { cleanupUrl: 'https://joga-media-cleanup-test.example.workers.dev' }, fetchImpl: health(runs) }); return Object.fromEntries((await s.call('GET', '/selftest')).body.checks.map(c => [c.name.replace(/ \(letzte \d+\)/, ''), c])); };
  let c = await get([{ at: at(1), errors: [], foreign: 0, drafts: 3 }, { at: at(2), errors: [], foreign: 0, drafts: 3 }]);
  assert.ok(c['Zeitplan läuft (letzter Lauf < 3 min)'].ok && c['Aufräumläufe ohne Fehler'].ok && c['Keine unbekannten Dateien im Bucket'].ok);
  assert.ok(c['Anstoß vom Aufräum-Worker kommt signiert an (Probe, startet nichts)'].ok);
  probe = { ok: false, status: 401, target: 'x', body: { code: 'sig' } }; c = await get([{ at: at(1), errors: [], foreign: 0 }]);
  assert.ok(!c['Anstoß vom Aufräum-Worker kommt signiert an (Probe, startet nichts)'].ok); assert.match(c['Anstoß vom Aufräum-Worker kommt signiert an (Probe, startet nichts)'].detail, /WARNUNG: HTTP 401 sig/);
  c = await get([{ at: at(42), errors: [], foreign: 0 }]);
  assert.ok(!c['Zeitplan läuft (letzter Lauf < 3 min)'].ok); assert.match(c['Zeitplan läuft (letzter Lauf < 3 min)'].detail, /WARNUNG: letzter Lauf vor 42 min/);
  c = await get([]); assert.ok(!c['Zeitplan läuft (letzter Lauf < 3 min)'].ok);
  c = await get([{ at: at(1), errors: ['Entwurf ' + 'a'.repeat(24) + ': nicht lesbar (Unexpected token)'], foreign: 2 }]);
  assert.ok(!c['Aufräumläufe ohne Fehler'].ok); assert.match(c['Aufräumläufe ohne Fehler'].detail, /1 beschädigte Entwürfe \(bleiben erhalten/);
  assert.ok(!c['Keine unbekannten Dateien im Bucket'].ok); assert.match(c['Keine unbekannten Dateien im Bucket'].detail, /WARNUNG: 2 Dateien/);
});
await t('Antworten an den Browser enthalten keine Geheimnisse und keine Auftragsschlüssel', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {});
  const txt = JSON.stringify((await s.call('GET', '/jobs')).body) + JSON.stringify((await s.call('GET', `/jobs/${id}`)).body);
  for (const v of [ENV.R2_ACCESS_KEY_ID, ENV.R2_SECRET_ACCESS_KEY, ENV.FLY_API_TOKEN, SECRET, 'salt', 'nonces']) assert.ok(!txt.includes(v), v);
});
await t('Startprobe: legt ohne Start an, löscht sofort, keine Maschine bleibt; Fehler werden gemeldet', async () => {
  const s = setup(); const r = await s.call('POST', '/probe', {}); assert.equal(r.body.ok, true, JSON.stringify(r.body)); assert.equal(s.fly.machines.every(m => m.state === 'destroyed'), true); assert.equal(s.fly.starts.length, 0);
  const s2 = setup(); s2.fly.failProbe = true; const r2 = await s2.call('POST', '/probe', {}); assert.equal(r2.body.ok, false);
});
await t('Kostengrenze 0,05 $ (performance-4x, Frankfurt, inkl. 150 MB Datenverkehr) in beiden Abbruchpfaden', () => {
  const rate4 = 0.1833 * 1.154, egress = 0.15 * 0.02;
  const normalS = 11 * 60 + 90;             // Watchdog: harte Grenze + Start/Ende
  const doubleFailS = 11.5 * 60 + 60 + 30;  // Watchdog und Prozess versagen: Aufräum-Schwelle + Takt 1 min + Zerstören
  for (const s of [normalS, doubleFailS]) assert.ok(s / 3600 * rate4 + egress < 0.05, (s / 3600 * rate4 + egress).toFixed(4));
});
await t('Upload-Protokoll: angeforderte Teile, Wiederaufnahme-Prüfung und Abschluss werden protokolliert', async () => {
  const s = setup(); const id = await s.upload();
  const j0 = (await s.r2.getJson(keys.job(id))).data; s.r2.mp.get(j0.upload.uploadId).parts = s.r2.mp.get(j0.upload.uploadId).parts.slice(0, 2);
  const u = await s.call('GET', `/jobs/${id}/uploaded`); assert.equal(u.body.parts.length, 2);
  await s.call('POST', `/jobs/${id}/parts`, { parts: [3] });
  const all = s.r2.mp.get(j0.upload.uploadId); all.parts.push({ n: 3, etag: 'p3', size: (j0.upload.size - all.parts.reduce((a, p) => a + p.size, 0)) });
  assert.equal((await s.call('POST', `/jobs/${id}/complete`, {})).status, 200);
  const log = (await s.call('GET', `/jobs/${id}`)).body.uploadLog.map(e => e.ev + ':' + (e.parts ? (Array.isArray(e.parts) ? e.parts.join(',') : e.parts) : e.present));
  assert.deepEqual(log, ['part-urls:1,2,3', 'resume-check:2', 'part-urls:3', 'complete:3']);
});
await t('Kostenbudget pro Auftrag: Wiederholung erhält nur das Restbudget; erschöpft → kein weiterer Start', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {});
  assert.equal(s.fly.starts[0].env.MAX_COST_USD, '0.05');
  await s.worker('/worker/manifest', id, 1, {}); s.fly.machines[0].state = 'destroyed';
  await s.worker('/worker/event', id, 1, { type: 'failed', code: 'stopped', report: { costUsd: 0.02, runtimeSeconds: 600 } });
  const rest = +s.fly.starts[1].env.MAX_COST_USD; assert.ok(rest < 0.03 && rest > 0.029, String(rest));
  const j = (await s.call('GET', `/jobs/${id}`)).body; assert.equal(j.costs.length, 1); assert.ok(j.costTotalUsd > 0.02);
  // Maschine verloren ohne Meldung → ungünstigster Fall angesetzt; Budget reicht nicht mehr → Fehler statt Start
  const s2 = setup({ config: { maxAttempts: 3 } }); const id2 = await s2.upload(); await s2.call('POST', `/jobs/${id2}/complete`, {});
  for (let a = 1; a <= 2; a++) { const x = (await s2.r2.getJson(keys.job(id2))); const d = x.data; d.state = 'queued'; d.queuedAt = new Date(s2.clock).toISOString(); await s2.r2.putJson(keys.job(id2), d); s2.fly.machines.forEach(m => m.state = 'destroyed'); await s2.r2.putJson(keys.lock, { jobId: null, at: new Date(s2.clock).toISOString() }); await s2.call('POST', '/kick-now', {}); }
  const j2 = (await s2.r2.getJson(keys.job(id2))).data; assert.equal(j2.state, 'failed'); assert.equal(j2.error.code, 'budget-exhausted'); assert.equal(s2.fly.starts.length, 2);
});
await t('Startabweisung kostet nichts und belastet das Budget nicht', async () => {
  const s = setup(); s.fly.failStart = 1; const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {});
  await s.call('POST', '/kick-now', {}); assert.equal(s.fly.starts[0].env.MAX_COST_USD, '0.05');
});
await t('Manuell performance-4x: oberhalb des Restbudgets nur mit ausdrücklicher Freigabe', async () => {
  const s = setup(); const id = await s.upload(); await s.call('POST', `/jobs/${id}/complete`, {}); await s.worker('/worker/manifest', id, 1, {}); s.fly.machines[0].state = 'destroyed';
  await s.worker('/worker/event', id, 1, { type: 'failed', code: 'cpu-bound', report: { costUsd: 0.012 } });
  const r = await s.call('POST', `/jobs/${id}/retry-large`, {}); assert.equal(r.status, 402); assert.equal(r.body.code, 'budget-approval-required'); assert.ok(r.body.need > r.body.remaining);
  assert.equal((await s.call('POST', `/jobs/${id}/retry-large`, { approveBudgetUsd: 1 })).status, 402, 'über Obergrenze');
  const ok = await s.call('POST', `/jobs/${id}/retry-large`, { approveBudgetUsd: 0.1 }); assert.equal(ok.status, 200); assert.equal(ok.body.next.started, true);
  const env = s.fly.starts[1].env; assert.ok(+env.MAX_COST_USD > 0.08 && +env.MAX_COST_USD < 0.1, env.MAX_COST_USD);
  assert.ok((await s.call('GET', `/jobs/${id}`)).body.history.some(h => h.ev === 'budget-approved'));
});
await t('Idempotentes Anlegen: gleicher Schlüssel (auch parallel) → genau ein Auftrag, ein offener Multipart-Upload', async () => {
  const s = setup(); const key = randomBytes(32).toString('hex'); const body = { name: 'a.mov', size: 40 * 1024 * 1024, segments: [{ start: 0, end: 30 }], clientKey: key };
  const [a, b] = await Promise.all([s.call('POST', '/jobs', body), s.call('POST', '/jobs', body)]);
  assert.equal(a.body.id, b.body.id); assert.equal([...s.r2.objs.keys()].filter(k => k.startsWith('jobs/')).length, 1); assert.equal(s.r2.mp.size, 1, 'zweiter Multipart wieder abgebrochen');
  const c = await s.call('POST', '/jobs', body); assert.equal(c.body.id, a.body.id); assert.equal(c.body.reused, true);
  const j = (await s.r2.getJson(keys.job(a.body.id))).data; s.r2.mp.get(j.upload.uploadId).parts = [16, 16, 8].map((x, i) => ({ n: i + 1, etag: 'p' + i, size: x * 1024 * 1024 }));
  await s.call('POST', `/jobs/${a.body.id}/complete`, {});
  assert.equal((await s.call('POST', '/jobs', body)).body.code, 'already-submitted');
  const other = await s.call('POST', '/jobs', { ...body, clientKey: randomBytes(32).toString('hex') }); assert.equal(other.status, 409); assert.equal(other.body.code, 'duplicate');
});
await t('Doppelte Aufträge: ohne Schlüssel abgelehnt; gleiche Datei + Segmente mit anderem Schlüssel abgelehnt, solange offen', async () => {
  const s = setup({ config: { allowWithoutClientKey: false } }); const body = { name: 'IMG_9090.MOV', size: 1069974126, segments: [{ start: 0, end: 30 }, { start: 30, end: 60 }, { start: 60, end: 90 }] };
  const r0 = await s.call('POST', '/jobs', body); assert.equal(r0.status, 400); assert.equal(r0.body.code, 'client-key-required');
  const a = await s.call('POST', '/jobs', { ...body, clientKey: randomBytes(32).toString('hex') }); assert.equal(a.status, 201);
  const b = await s.call('POST', '/jobs', { ...body, clientKey: randomBytes(32).toString('hex') }); assert.equal(b.status, 409); assert.equal(b.body.code, 'duplicate'); assert.equal(b.body.id, a.body.id);
  const other = await s.call('POST', '/jobs', { ...body, segments: [{ start: 0, end: 10 }], clientKey: randomBytes(32).toString('hex') }); assert.equal(other.status, 201, 'andere Segmente erlaubt');
  await s.call('POST', `/jobs/${a.body.id}/abort`, {});
  assert.equal((await s.call('POST', '/jobs', { ...body, clientKey: randomBytes(32).toString('hex') })).status, 201, 'nach Abschluss/Abbruch wieder möglich');
  assert.equal((await s.call('GET', `/jobs/${a.body.id}`)).body.idempotent, true);
});
await t('Gleichzeitige Anfragen mit verschiedenen Schlüsseln, gleiche Datei: genau ein Auftrag (atomare Sperre)', async () => {
  for (let round = 0; round < 5; round++) {
    const s = setup({ config: { allowWithoutClientKey: false } }); const body = { name: 'IMG_9090.MOV', size: 1069974126, segments: [{ start: 0, end: 30 }] };
    const rs = await Promise.all([1, 2, 3, 4].map(() => s.call('POST', '/jobs', { ...body, clientKey: randomBytes(32).toString('hex') })));
    assert.equal(rs.filter(r => r.status === 201).length, 1, JSON.stringify(rs.map(r => r.status)));
    assert.equal(rs.filter(r => r.status === 409 && r.body.code === 'duplicate').length, 3);
    assert.equal([...s.r2.objs.keys()].filter(k => k.startsWith('jobs/')).length, 1); assert.equal(s.r2.mp.size, 1);
  }
});
await t('Maschinengröße manuell: performance-4x erlaubt und passt ins Budget; Startprobe mit 4x; unbekannte Größe abgelehnt', async () => {
  const s = setup(); const c = await s.call('POST', '/jobs', { name: 'x4.mov', size: 40 * 1024 * 1024, segments: [{ start: 0, end: 2 }, { start: 2, end: 4 }, { start: 4, end: 6 }], machineSize: 'performance-4x' });
  assert.equal(c.status, 201); const j = (await s.r2.getJson(keys.job(c.body.id))).data; s.r2.mp.get(j.upload.uploadId).parts = [16, 16, 8].map((x, i) => ({ n: i + 1, etag: 'p', size: x * 1024 * 1024 }));
  await s.call('POST', `/jobs/${c.body.id}/complete`, {}); const st = s.fly.starts[0];
  assert.equal(st.size, 'performance-4x'); assert.equal(st.env.RATE_USD_PER_HOUR, String(+(0.1833 * 1.154).toFixed(5))); assert.equal(st.env.HARD_LIMIT_MS, '660000'); assert.equal(st.env.MAX_COST_USD, '0.05');
  assert.equal((await s.call('POST', '/jobs', { name: 'y', size: 1e6, segments: [{ start: 0, end: 1 }], machineSize: 'performance-16x' })).body.code, 'size-not-allowed');
  const busy = await s.call('POST', '/probe', { size: 'performance-4x' }); assert.equal(busy.body.ok, false, 'keine Probe bei aktiver Maschine'); s.fly.machines.forEach(m => m.state = 'destroyed');
  const p = await s.call('POST', '/probe', { size: 'performance-4x' }); assert.equal(p.body.ok, true); assert.equal(p.body.size, 'performance-4x');
});
await t('ETag-Normalisierung: stark, schwach (komprimiert), HTML-kodiert', () => {
  assert.equal(unq('"abc123"'), 'abc123'); assert.equal(unq('W/"abc123"'), 'abc123'); assert.equal(unq('w/"abc123"'), 'abc123'); assert.equal(unq('&quot;abc123&quot;'), 'abc123'); assert.equal(unq(null), '');
});
await t('Phase 1: Bildratengrenze nur erlaubte Werte; Teile geordnet und mindestens 0,5 s', async () => {
  const s = setup(); const seg = [{ start: 0, end: 2 }];
  assert.equal((await s.call('POST', '/jobs', { name: 'a.mp4', size: 1e6, segments: seg, maxFps: 24 })).body.code, 'max-fps');
  assert.equal((await s.call('POST', '/jobs', { name: 'a.mp4', size: 1e6, segments: [{ start: 0, end: 0.3 }] })).body.code, 'segments-short');
  assert.equal((await s.call('POST', '/jobs', { name: 'a.mp4', size: 1e6, segments: [{ start: 4, end: 6 }, { start: 0, end: 2 }] })).body.code, 'segments-order');
  assert.equal((await s.call('POST', '/jobs', { name: 'a.mp4', size: 1e6, segments: seg, maxFps: 30, mode: 'equal' })).status, 201);
  assert.equal((await s.call('POST', '/jobs', { name: 'b.mp4', size: 1e6, segments: seg, maxFps: null })).status, 201);
});
await t('Phase 1: gleiche Datei mit anderer Bildrate ist kein Doppelauftrag, gleiche Einstellung schon', async () => {
  const s = setup(); const b0 = { name: 'gleich.mp4', size: 1e6, segments: [{ start: 0, end: 2 }] };
  assert.equal((await s.call('POST', '/jobs', { ...b0, maxFps: 30 })).status, 201);
  assert.equal((await s.call('POST', '/jobs', { ...b0 })).status, 201);
  assert.equal((await s.call('POST', '/jobs', { ...b0, maxFps: 30 })).body.code, 'duplicate');
});
await t('Phase 1: Manifest mit ZIP-Ziel, Bildrate und Dateigrundname; fertig liefert benannte Clips und ZIP', async () => {
  const s = setup(); const a = await s.upload({ name: 'Mein Flow (4K60).mov', maxFps: 30, mode: 'interval' }); await s.call('POST', `/jobs/${a}/complete`, {});
  const m = await s.worker('/worker/manifest', a, 1, {});
  assert.equal(m.status, 200); assert.ok(m.body.zip && /out\/[a-f0-9]{32}\/clips\.zip/.test(m.body.zip.url) && /m=PUT/.test(m.body.zip.url));
  assert.equal(m.body.params.maxFps, 30); assert.equal(m.body.params.baseName, 'JOGA_Mein_Flow_4K60'); assert.equal(m.body.params.mode, undefined);
  const rep = { clips: [1, 2, 3].map(n => ({ n, bytes: 1000 * n })), zip: { bytes: 6400, entries: 3, seconds: 0.1 }, runtimeSeconds: 40, costUsd: 0.001 };
  assert.equal((await s.worker('/worker/event', a, 1, { type: 'done', report: rep })).body.state, 'done');
  const st = await s.call('GET', `/jobs/${a}`);
  assert.deepEqual(st.body.downloads.map(d => d.name), ['JOGA_Mein_Flow_4K60_01.mp4', 'JOGA_Mein_Flow_4K60_02.mp4', 'JOGA_Mein_Flow_4K60_03.mp4']);
  assert.equal(st.body.zip.name, 'JOGA_Mein_Flow_4K60.zip'); assert.ok(/clips\.zip/.test(st.body.zip.url)); assert.equal(st.body.zip.bytes, 6400);
  assert.equal(st.body.params.maxFps, 30); assert.equal(st.body.params.mode, 'interval'); assert.equal(st.body.env, 'test');
  assert.ok(!/geheim/.test(JSON.stringify(st.body)), 'keine Schlüssel in der Antwort');
});
console.log(`\n${pass} Tests bestanden (Export Architektur C)`);
