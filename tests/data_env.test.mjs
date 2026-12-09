// P0: Live- und Testdaten getrennt. Läuft ohne Netlify mit einem Speicher im Arbeitsspeicher.
import assert from 'node:assert/strict';
import { dataEnv, storeName } from '../netlify/lib/env.mjs';
import { makeHandler, mergeKeepReview, MAX_BYTES } from '../netlify/functions/data.mjs';
import { checkAuth, recordFail, lockState, MAX_FAILS, LOCK_MS, AUTH_STORE } from '../netlify/lib/auth.mjs';

let pass = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ' + name); } catch (e) { console.error('FEHLER  ' + name + '\n' + e.stack); process.exitCode = 1; } };

const LIVE = 'https://joga-content.netlify.app/api/data';
const PREVIEW = 'https://deploy-preview-24--joga-content.netlify.app/api/data';
let ipN = 0; const ctx = (context, published, ip) => ({ deploy: { context, published }, ip: ip || '10.0.0.' + (++ipN) });
const req = (url, method = 'GET', body, extra = {}) => new Request(url, { method, body, headers: { 'x-joga-pin': '1234', ...(method === 'PUT' && !('x-joga-base-etag' in extra) ? { 'x-joga-base-etag': '"any"' } : {}), ...extra } });

// Speicher im Arbeitsspeicher mit dem Verhalten von Netlify Blobs: ETag je Schreibvorgang, Metadaten,
// bedingtes Schreiben (onlyIfMatch / onlyIfNew) als atomarer Vergleich und Tausch. 'any' als Basis = Altbestand der Tests.
// Kopie aus Live: Admin-PIN und Basisstand (ETag des Teststands, wie der Browser ihn kennt)
async function seedReq(s, url, c, extra = {}) {
  const g = await makeHandler(s.getStore)(req(url), c); const base = g.headers.get('x-joga-etag') || 'none';
  return makeHandler(s.getStore)(req(url + '?action=seed-from-live', 'POST', undefined, { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': base, ...extra }), c);
}
function memStores(seed = {}) {
  const data = {}, meta = {}, writes = []; let n = 0;
  const tag = () => '"e' + (++n) + '"';
  Object.entries(seed).forEach(([nm, v]) => { data[nm] = { ...v }; meta[nm] = {}; Object.keys(v).forEach(k => { meta[nm][k] = { etag: tag(), metadata: {} }; }); });
  const getStore = (name) => {
    data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => {
      const has = k in data[name];
      if (o.onlyIfNew && has) return { modified: false };
      if (o.onlyIfMatch && o.onlyIfMatch !== '"any"' && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      writes.push(name); data[name][k] = v; meta[name][k] = { etag: tag(), metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag };
    };
    return {
      get: async (k) => (k in data[name] ? data[name][k] : null),
      getWithMetadata: async (k) => (k in data[name] ? { data: data[name][k], ...meta[name][k] } : null),
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
      delete: async (k) => { delete data[name][k]; delete meta[name][k]; },
      set: async (k, v, o) => put(k, v, o),
      setJSON: async (k, v, o) => put(k, JSON.stringify(v), o),
    };
  };
  return { getStore, data, meta, writes };
}
process.env.APP_PIN = '1234'; process.env.ADMIN_PIN = 'admin-geheim';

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
  const r = await seedReq(s, PREVIEW, ctx('deploy-preview', false));
  assert.equal(r.status, 200);
  const { labSeed, ...rest } = JSON.parse(s.data['joga-content-test']['state.json']);
  assert.deepEqual(rest, { live: 1 }); assert.equal(labSeed.length, 1); assert.ok(labSeed[0].live && labSeed[0].options && labSeed[0].report, 'Herkunft vermerkt');
  assert.equal(s.data['joga-content']['state.json'], '{"live":1}');
  assert.ok(!s.writes.includes('joga-content'));
});
await t('Kopie in der Live-Umgebung wird abgelehnt', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' } });
  const r = await seedReq(s, LIVE, ctx('production', true));
  assert.equal(r.status, 403); assert.ok(!s.writes.includes('joga-content'));
});
await t('Ohne PIN kein Zugriff, auch nicht auf Testdaten', async () => {
  const s = memStores();
  const r = await makeHandler(s.getStore)(new Request(PREVIEW + '?action=seed-from-live', { method: 'POST' }), ctx('deploy-preview', false));
  assert.equal(r.status, 401); assert.ok(!s.writes.some(w => w.startsWith('joga-content')), 'nur der Fehlversuch wird gezählt');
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
  const r = await seedReq(s, PREVIEW, ctx('deploy-preview', false));
  const out = JSON.parse(s.data['joga-content-test']['state.json']); const body = await r.json();
  assert.deepEqual(out.labIdeas, [{ id: 'L' }], 'Ideen kommen aus Live');
  assert.equal(out.labReview.ya1.status, 'korrektur'); assert.equal(out.labReview.st8.status, 'frei'); assert.equal(out.labReview.ya4.status, 'frei');
  assert.equal(out.labEdgeReview['DD>BE'].sec, 2); assert.equal(out.labLibReview['combo:k-sun-a'].v, 2); assert.equal(out.labSettings.breath.normal, 5); assert.deepEqual(out.labImportLog, [{ at: 'x' }]);
  assert.deepEqual(body.conflicts.sort(), ['labReview:ya1', 'labSettings:breath']);
  assert.equal(s.data['joga-content']['state.json'], JSON.stringify(live), 'Live unverändert'); assert.ok(!s.writes.includes('joga-content'));
});
await t('Zusammenführung ohne Testdaten: reine Live-Kopie', () => { const { data, kept } = mergeKeepReview({ a: 1 }, null); assert.deepEqual(data, { a: 1 }); assert.equal(kept, 0); });


// ---------- Speicherabsicherung (Schritt A) ----------
const H = makeHandler; const P = ctx('deploy-preview', false);
const getDoc = async (s) => { const r = await H(s.getStore)(req(PREVIEW), P); return { etag: r.headers.get('x-joga-etag'), rev: +r.headers.get('x-joga-rev'), bytes: +r.headers.get('x-joga-bytes'), body: await r.text() }; };
const put = (s, body, base, rev = 1, client = 'A') => H(s.getStore)(req(PREVIEW, 'PUT', body, { 'x-joga-base-etag': base, 'x-joga-rev': String(rev), 'x-joga-client': client }), P);

await t('Bestehendes Dokument ohne Revision: Laden liefert ETag und Revision 0, Speichern funktioniert', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"alt":1}' } });
  const d = await getDoc(s); assert.ok(d.etag && d.etag !== 'none'); assert.equal(d.rev, 0); assert.equal(d.body, '{"alt":1}'); assert.equal(d.bytes, 9);
  const r = await put(s, '{"alt":2}', d.etag, 1); assert.equal(r.status, 200); const b = await r.json(); assert.equal(b.rev, 1); assert.ok(b.etag && b.etag !== d.etag);
  assert.equal((await getDoc(s)).rev, 1);
});
await t('Veralteter Stand wird abgelehnt (409), Serverstand bleibt unverändert, Antwort nennt den Serverstand', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"v":0}' } }); const d = await getDoc(s);
  assert.equal((await put(s, '{"v":"A"}', d.etag, 1, 'Gerät A')).status, 200);
  const r = await put(s, '{"v":"B"}', d.etag, 1, 'Gerät B'); assert.equal(r.status, 409); const b = await r.json();
  assert.equal(b.code, 'conflict'); assert.equal(b.server.rev, 1); assert.equal(b.server.client, 'Gerät A');
  assert.equal(s.data['joga-content-test']['state.json'], '{"v":"A"}');
});
await t('Nahezu gleichzeitige Schreibvorgänge mit demselben Basisstand: genau einer gewinnt', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"v":0}' } }); const d = await getDoc(s);
  const rs = await Promise.all(['A', 'B', 'C', 'D', 'E'].map(c => put(s, '{"v":"' + c + '"}', d.etag, 1, c)));
  const st = rs.map(r => r.status).sort(); assert.deepEqual(st, [200, 409, 409, 409, 409]);
  const w = rs.findIndex(r => r.status === 200); assert.equal(s.data['joga-content-test']['state.json'], '{"v":"' + 'ABCDE'[w] + '"}');
});
await t('Ohne Basisstand (alte App-Version) wird nicht geschrieben', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"v":0}' } });
  const r = await H(s.getStore)(new Request(PREVIEW, { method: 'PUT', body: '{"v":1}', headers: { 'x-joga-pin': '1234' } }), P);
  assert.equal(r.status, 428); assert.equal(s.data['joga-content-test']['state.json'], '{"v":0}');
});
await t('Erstes Dokument nur mit Basis „none“; existiert schon eines, Konflikt statt Überschreiben', async () => {
  const s = memStores(); assert.equal((await getDoc(s)).etag, 'none');
  assert.equal((await put(s, '{"neu":1}', 'none')).status, 200);
  assert.equal((await put(s, '{"neu":2}', 'none')).status, 409); assert.equal(s.data['joga-content-test']['state.json'], '{"neu":1}');
});
await t('Messung: Größe, Revision und Grenze ohne Datenübertragung', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"ä":1}' } });
  const r = await H(s.getStore)(req(PREVIEW + '?action=meta'), P); const b = await r.json();
  assert.equal(b.exists, true); assert.equal(b.bytes, 8, 'Bytes in UTF-8'); assert.equal(b.maxBytes, MAX_BYTES); assert.equal(b.env, 'test'); assert.ok(!('data' in b));
});
await t('Zu großes Dokument wird abgelehnt, Serverstand bleibt', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"v":0}' } }); const d = await getDoc(s);
  const r = await put(s, JSON.stringify({ x: 'a'.repeat(MAX_BYTES) }), d.etag); assert.equal(r.status, 413); assert.equal(s.data['joga-content-test']['state.json'], '{"v":0}');
});
await t('Kopie aus Live erhöht die Revision: offene Testgeräte bekommen einen Konflikt statt zu überschreiben', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } }); const d = await getDoc(s);
  assert.equal((await seedReq(s, PREVIEW, P)).status, 200);
  assert.equal((await put(s, '{"t":2}', d.etag)).status, 409); assert.equal((await getDoc(s)).rev, 1);
});
await t('Bedingtes Schreiben bleibt in der jeweiligen Umgebung: Live-ETag gilt nicht für Test', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } });
  const live = await H(s.getStore)(req(LIVE), ctx('production', true)); const le = live.headers.get('x-joga-etag');
  assert.equal((await put(s, '{"t":2}', le)).status, 409); assert.equal(s.data['joga-content']['state.json'], '{"live":1}');
});


// ---------- Zugriffsschutz ----------
await t('Fail closed: ohne APP_PIN kein Zugriff (503), auch nicht auf Testdaten', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"t":1}' } }); const keep = process.env.APP_PIN; delete process.env.APP_PIN;
  try { const r = await H(s.getStore)(new Request(PREVIEW), ctx('deploy-preview', false)); assert.equal(r.status, 503); assert.equal((await r.json()).code, 'not-configured');
    assert.equal((await H(s.getStore)(new Request(PREVIEW, { method: 'PUT', body: '{}', headers: { 'x-joga-base-etag': 'none' } }), ctx('deploy-preview', false))).status, 503);
  } finally { process.env.APP_PIN = keep; }
});
await t('Sperre nach ' + MAX_FAILS + ' Fehlversuchen je IP, auch für die richtige PIN; andere IP unberührt', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"t":1}' } }); const bad = { ...ctx('deploy-preview', false, '203.0.113.7') };
  for (let i = 0; i < MAX_FAILS; i++) assert.equal((await H(s.getStore)(new Request(PREVIEW, { headers: { 'x-joga-pin': '000' + i } }), bad)).status, 401);
  const r = await H(s.getStore)(req(PREVIEW), bad); assert.equal(r.status, 429); assert.ok(+r.headers.get('retry-after') > 800);
  assert.equal((await H(s.getStore)(req(PREVIEW), ctx('deploy-preview', false, '198.51.100.2'))).status, 200);
  const keys = Object.keys(s.data[AUTH_STORE]); assert.ok(keys.every(k => !k.includes('203.0.113.7')), 'nur Hash der Adresse gespeichert');
  assert.ok(!JSON.stringify(s.data[AUTH_STORE]).includes('0001'), 'keine PIN gespeichert');
});
await t('Sperre läuft nach ' + (LOCK_MS / 60000) + ' Minuten ab; alte Fehlversuche verfallen', async () => {
  const s = memStores(); const st = s.getStore(AUTH_STORE); const t0 = 1e12;
  for (let i = 0; i < MAX_FAILS; i++) await recordFail(st, '1.2.3.4', t0 + i);
  assert.ok(await lockState(st, '1.2.3.4', t0 + 10)); assert.equal(await lockState(st, '1.2.3.4', t0 + LOCK_MS + 10), 0);
  const r = await recordFail(st, '1.2.3.4', t0 + 2 * LOCK_MS); assert.equal(r.fails.length, 1);
});
await t('Gleichzeitige Fehlversuche werden atomar gezählt (keiner geht verloren)', async () => {
  const s = memStores(); const st = s.getStore(AUTH_STORE);
  const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => recordFail(st, '5.6.7.8', 1e12 + i)));
  assert.ok(rs.every(Boolean)); assert.equal(Math.max(...rs.map(r => r.fails.length)), 8);
});
await t('Kopie aus Live braucht ADMIN_PIN; ohne konfiguriertes ADMIN_PIN gesperrt; falsche Admin-PIN zählt als Fehlversuch', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } }); const c = ctx('deploy-preview', false, '192.0.2.50');
  assert.equal((await seedReq(s, PREVIEW, c, { 'x-joga-admin': '' })).status, 403);
  assert.equal((await seedReq(s, PREVIEW, c, { 'x-joga-admin': 'falsch' })).status, 403);
  assert.equal(s.data['joga-content-test']['state.json'], '{"t":1}');
  const keep = process.env.ADMIN_PIN; delete process.env.ADMIN_PIN;
  try { const r = await seedReq(s, PREVIEW, ctx('deploy-preview', false)); assert.equal(r.status, 503); assert.equal((await r.json()).code, 'admin-not-configured'); } finally { process.env.ADMIN_PIN = keep; }
  const rec = JSON.parse(Object.values(s.data[AUTH_STORE])[0]); assert.equal(rec.fails.length, 2);
  // Normale Datenzugriffe brauchen keine Admin-PIN
  assert.equal((await H(s.getStore)(req(PREVIEW), ctx('deploy-preview', false))).status, 200);
});
await t('Umgebung nicht vom Browser manipulierbar: Header oder Parameter für Live wirken in der Preview nicht', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } });
  const r = await H(s.getStore)(req(PREVIEW + '?env=live&store=joga-content', 'GET', undefined, { 'x-joga-data': 'live', 'x-joga-env': 'live', 'x-nf-deploy-context': 'production' }), ctx('deploy-preview', false));
  assert.equal(await r.text(), '{"t":1}'); assert.equal(r.headers.get('x-joga-data'), 'test');
  const d = await H(s.getStore)(req(PREVIEW + '?env=live', 'GET'), ctx('deploy-preview', false)); const e = d.headers.get('x-joga-etag');
  await H(s.getStore)(req(PREVIEW + '?env=live', 'PUT', '{"x":1}', { 'x-joga-base-etag': e, 'x-joga-env': 'live' }), ctx('deploy-preview', false));
  assert.equal(s.data['joga-content']['state.json'], '{"live":1}');
});
await t('Antworten enthalten keine Geheimnisse', async () => {
  const s = memStores({ 'joga-content-test': { 'state.json': '{"t":1}' } }); const bodies = [];
  for (const h of [{}, { 'x-joga-pin': 'x' }]) bodies.push(await (await H(s.getStore)(new Request(PREVIEW, { headers: h }), ctx('deploy-preview', false))).text());
  bodies.push(await (await seedReq(s, PREVIEW, ctx('deploy-preview', false), { 'x-joga-admin': 'nein' })).text());
  assert.ok(bodies.every(b => !b.includes('1234') && !b.includes('admin-geheim')));
});
await t('Kopie aus Live atomar: veralteter Basisstand → 409, nichts überschrieben', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } });
  const r = await H(s.getStore)(req(PREVIEW + '?action=seed-from-live', 'POST', undefined, { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"veraltet"' }), ctx('deploy-preview', false));
  assert.equal(r.status, 409); assert.equal(s.data['joga-content-test']['state.json'], '{"t":1}');
  const r2 = await H(s.getStore)(req(PREVIEW + '?action=seed-from-live', 'POST', undefined, { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '' }), ctx('deploy-preview', false));
  assert.equal(r2.status, 428);
});
await t('Kopie aus Live atomar: Änderung zwischen Lesen und Schreiben → 409, die Änderung bleibt', async () => {
  const s = memStores({ 'joga-content': { 'state.json': '{"live":1}' }, 'joga-content-test': { 'state.json': '{"t":1}' } });
  const race = (name) => { const st = s.getStore(name); if (name !== 'joga-content-test') return st; return { ...st, set: async (k, v, o) => { if (o && o.onlyIfMatch && !o.__) await st.set(k, '{"t":"zwischendurch"}'); return st.set(k, v, o); } }; };
  const g = await H(s.getStore)(req(PREVIEW), ctx('deploy-preview', false));
  const r = await H(race)(req(PREVIEW + '?action=seed-from-live', 'POST', undefined, { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': g.headers.get('x-joga-etag') }), ctx('deploy-preview', false));
  assert.equal(r.status, 409); assert.equal(s.data['joga-content-test']['state.json'], '{"t":"zwischendurch"}');
});

console.log(pass + ' Tests bestanden');
