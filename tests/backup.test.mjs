// Schritt C + D1: Backup, Aufbewahrung, Prüfung, Wiederherstellung (nur Test), Rückkehr zum vorherigen Stand
import assert from 'node:assert/strict';
import { makeHandler } from '../netlify/functions/data.mjs';
import { makeBackupHandler } from '../netlify/functions/backup.mjs';
import { verifyBackup, sha256, KEEP, FORMAT_VERSION, storeFactory } from '../netlify/lib/backup.mjs';

process.env.APP_PIN = '1234'; process.env.ADMIN_PIN = 'admin-geheim';
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const PREVIEW = 'https://deploy-preview-40--joga-content.netlify.app/api/', LIVE = 'https://joga-content.netlify.app/api/';
let ipN = 0; const ctx = (prod) => ({ deploy: { context: prod ? 'production' : 'deploy-preview', published: !!prod }, ip: '10.2.0.' + (++ipN % 250) });
const H = { 'x-joga-pin': '1234' };

// Blob-Speicher mit ETag, Metadaten, bedingtem Schreiben, list, delete und Fehlerinjektion
function mem() {
  const data = {}, meta = {}, writes = [], fail = {}; let n = 0;
  const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => { if (fail[name] && fail[name](k, o)) throw new Error('Speicher nicht erreichbar');
      const has = k in data[name];
      if (o.onlyIfNew && has) return { modified: false };
      if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      writes.push(name + ':' + k); data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
    return { get: async (k) => (k in data[name] ? data[name][k] : null),
      getWithMetadata: async (k) => (k in data[name] ? { data: data[name][k], ...meta[name][k] } : null),
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null),
      set: async (k, v, o) => put(k, v, o), setJSON: async (k, v, o) => put(k, JSON.stringify(v), o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
      delete: async (k) => { writes.push(name + ':DEL:' + k); delete data[name][k]; delete meta[name][k]; } }; };
  return { getStore, data, meta, writes, fail };
}
const DOC = (x) => JSON.stringify({ v: 1, reels: [], content: [{ id: 'c1', title: 'Teil 1 · ' + x }], labIdeas: [{ id: 'i1', runId: 'r1' }], labReview: { ya1: { status: 'frei' } }, labRunIndex: [{ id: 'r1' }], labFeedback: { r1: [{ id: 'e1' }] }, mark: x });
let clockT = new Date('2026-12-07T10:00:00Z');
const D = (s) => makeHandler(s.getStore, { now: () => clockT });
const B = (s) => makeBackupHandler(s.getStore, { now: () => clockT });
const get = async (s, url, c) => { const r = await D(s)(new Request(url + 'data', { headers: H }), c); return { etag: r.headers.get('x-joga-etag'), rev: +r.headers.get('x-joga-rev'), raw: await r.text() }; };
const put = async (s, url, c, body, base, rev = 1) => D(s)(new Request(url + 'data', { method: 'PUT', body, headers: { ...H, 'x-joga-base-etag': base, 'x-joga-rev': String(rev) } }), c);
const bk = (s, url, c, q, init = {}) => B(s)(new Request(url + 'backup?' + q, { ...init, headers: { ...H, ...(init.headers || {}) } }), c);
const seedTest = (s, raw) => { s.getStore('joga-content-test'); s.data['joga-content-test']['state.json'] = raw; s.meta['joga-content-test']['state.json'] = { etag: '"alt"', metadata: { rev: 4 } }; };
const keys = (s, store, kind) => Object.keys(s.data[store] || {}).filter(k => k.startsWith('backups/' + kind + '/')).sort();

await t('Tagessicherung beim ersten Speichern des Tages: bisheriger Stand, byte-genau, geprüft; zweites Speichern ohne neue', async () => {
  const s = mem(); seedTest(s, DOC('vorher')); clockT = new Date('2026-12-07T10:00:00Z'); const c = ctx();
  const r = await put(s, PREVIEW, c, DOC('neu'), '"alt"', 5); const b = await r.json(); assert.equal(r.status, 200); assert.ok(b.backup.ok && b.backup.created);
  const k = keys(s, 'joga-backups-test', 'daily'); assert.deepEqual(k, ['backups/daily/2026-12-07.json']);
  const v = verifyBackup(s.data['joga-backups-test'][k[0]]); assert.ok(v.ok); assert.equal(v.raw, DOC('vorher')); assert.equal(v.head.source.rev, 4); assert.equal(v.head.env, 'test');
  assert.deepEqual(keys(s, 'joga-backups-test', 'monthly'), ['backups/monthly/2026-12.json'], 'erste Tagessicherung des Monats auch als Monatssicherung');
  const g = await get(s, PREVIEW, c); await put(s, PREVIEW, c, DOC('noch neuer'), g.etag, 6);
  assert.equal(keys(s, 'joga-backups-test', 'daily').length, 1); assert.equal(verifyBackup(s.data['joga-backups-test'][k[0]]).raw, DOC('vorher'), 'Tagessicherung bleibt der Stand vor der ersten Änderung');
  assert.ok(!s.writes.some(w => w.startsWith('joga-backups:') || w.startsWith('joga-content:')), 'Live unberührt');
});
await t('Tageswechsel nach Berliner Zeit (23:30 UTC = nächster Tag in Berlin)', async () => {
  const s = mem(); seedTest(s, DOC('a')); clockT = new Date('2026-12-07T23:30:00Z');
  await put(s, PREVIEW, ctx(), DOC('b'), '"alt"'); assert.deepEqual(keys(s, 'joga-backups-test', 'daily'), ['backups/daily/2026-12-08.json']);
});
await t('Gleichzeitige Speicherungen: genau eine Tagessicherung, konsistenter Stand', async () => {
  const s = mem(); seedTest(s, DOC('basis')); clockT = new Date('2026-12-09T08:00:00Z');
  const rs = await Promise.all(['A', 'B', 'C', 'D'].map(x => put(s, PREVIEW, ctx(), DOC(x), '"alt"')));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 409, 409, 409]);
  const k = keys(s, 'joga-backups-test', 'daily'); assert.equal(k.length, 1);
  const v = verifyBackup(s.data['joga-backups-test'][k[0]]); assert.ok(v.ok); assert.equal(v.raw, DOC('basis'));
});
await t('Aufbewahrung: 30 Tages-, 12 Monatssicherungen; manuelle und Vorab-Sicherungen bleiben', async () => {
  const s = mem(); seedTest(s, DOC('x')); const c = ctx();
  clockT = new Date('2025-10-01T09:00:00Z'); assert.equal((await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).status, 200);
  s.getStore('joga-backups-test').set('backups/pre-restore/2025-10-01T09-00-00-000Z-aaaaaa.json', 'x', {});
  let etag = '"alt"';
  for (let d = 0; d < 430; d += 3) { clockT = new Date(Date.UTC(2025, 9, 1 + d, 9)); const r = await put(s, PREVIEW, c, DOC('d' + d), etag); etag = (await r.json()).etag; }
  assert.equal(keys(s, 'joga-backups-test', 'daily').length, KEEP.daily); assert.equal(keys(s, 'joga-backups-test', 'monthly').length, KEEP.monthly);
  assert.equal(keys(s, 'joga-backups-test', 'manual').length, 1); assert.equal(keys(s, 'joga-backups-test', 'pre-restore').length, 1);
  const newest = keys(s, 'joga-backups-test', 'daily').pop(); assert.equal(newest, 'backups/daily/' + new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(clockT) + '.json');
});
await t('Alte Sicherungen werden nur nach geprüfter neuer entfernt: misslingt die neue, bleibt alles', async () => {
  const s = mem(); seedTest(s, DOC('x')); const c = ctx(); let etag = '"alt"';
  for (let d = 0; d < 31; d++) { clockT = new Date(Date.UTC(2026, 0, 1 + d, 9)); etag = (await (await put(s, PREVIEW, c, DOC('d' + d), etag)).json()).etag; }
  assert.equal(keys(s, 'joga-backups-test', 'daily').length, 30); const before = keys(s, 'joga-backups-test', 'daily');
  s.fail['joga-backups-test'] = (k) => k.startsWith('backups/daily/');
  clockT = new Date(Date.UTC(2026, 1, 5, 9)); const r = await put(s, PREVIEW, c, DOC('feb'), etag); const b = await r.json();
  assert.equal(r.status, 200, 'Arbeitsänderung trotzdem gespeichert'); assert.equal(b.backup.ok, false); assert.match(b.backup.error, /nicht erreichbar/);
  assert.equal(JSON.parse(s.data['joga-content-test']['state.json']).mark, 'feb'); assert.deepEqual(keys(s, 'joga-backups-test', 'daily'), before, 'nichts gelöscht');
  delete s.fail['joga-backups-test'];
  const l = await (await bk(s, PREVIEW, c, 'action=list')).json(); assert.equal(l.status.lastAutoError.kind, 'daily', 'Fehler sichtbar in der Liste');
});
await t('Manuelles Backup, Liste, Download mit APP_PIN; Prüfsumme und Zählwerte', async () => {
  const s = mem(); seedTest(s, DOC('m')); clockT = new Date('2026-12-07T11:00:00Z'); const c = ctx();
  const r = await bk(s, PREVIEW, c, 'action=create', { method: 'POST' }); const b = await r.json(); assert.equal(r.status, 200); assert.match(b.key, /^backups\/manual\//);
  const l = await (await bk(s, PREVIEW, c, 'action=list')).json(); const it = l.backups.find(x => x.key === b.key);
  assert.equal(it.kind, 'manual'); assert.equal(it.content, 1); assert.equal(it.checksum, sha256(DOC('m'))); assert.ok(it.deletable); assert.equal(l.restoreAllowed, true);
  const d = await bk(s, PREVIEW, c, 'action=download&key=' + encodeURIComponent(b.key)); assert.equal(d.headers.get('x-joga-backup-ok'), '1');
  const v = verifyBackup(await d.text()); assert.ok(v.ok); assert.equal(v.raw, DOC('m')); assert.equal(v.head.counts.labFeedback, 1); assert.equal(v.head.formatVersion, FORMAT_VERSION);
  assert.equal((await B(s)(new Request(PREVIEW + 'backup?action=list'), ctx())).status, 401, 'ohne PIN kein Zugriff');
});
await t('Prüfung erkennt beschädigte, veränderte, fremde, zu neue und unvollständige Dateien', async () => {
  const s = mem(); seedTest(s, DOC('p')); clockT = new Date('2026-12-07T12:00:00Z'); const c = ctx();
  const k = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key; const good = s.data['joga-backups-test'][k]; const f = JSON.parse(good);
  const bad = { tampered: JSON.stringify({ ...f, data: f.data.replace('Teil 1', 'Teil 9') }), newer: JSON.stringify({ ...f, formatVersion: FORMAT_VERSION + 1 }), foreign: JSON.stringify({ format: 'joga-arbeitsstand', state: {} }), broken: good.slice(0, 200),
    noContent: (() => { const raw = JSON.stringify({ reels: [] }); return JSON.stringify({ ...f, data: raw, checksum: sha256(raw), bytes: Buffer.byteLength(raw) }); })() };
  for (const [name, text] of Object.entries(bad)) { const r = await (await bk(s, PREVIEW, c, 'action=check', { method: 'POST', body: text })).json(); assert.equal(r.valid, false, name); assert.ok(r.errors.length, name); }
  const ok = await (await bk(s, PREVIEW, c, 'action=check', { method: 'POST', body: good })).json(); assert.ok(ok.valid && ok.ok); assert.equal(ok.restore, 'erlaubt');
  const r = await bk(s, PREVIEW, c, 'action=restore', { method: 'POST', body: bad.tampered, headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"alt"' } });
  assert.equal(r.status, 422); assert.equal(s.data['joga-content-test']['state.json'], DOC('p'), 'nichts geschrieben');
});
await t('Wiederherstellung in der Preview: byte-genau, Vorab-Sicherung byte-genau, Rückkehr zum vorherigen Stand', async () => {
  const s = mem(); seedTest(s, DOC('A')); clockT = new Date('2026-12-07T13:00:00Z'); const c = ctx();
  const kA = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key;
  let g = await get(s, PREVIEW, c); await put(s, PREVIEW, c, DOC('B'), g.etag, 5); g = await get(s, PREVIEW, c); assert.equal(g.raw, DOC('B'));
  const r = await bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(kA), { method: 'POST', headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': g.etag } }); const b = await r.json();
  assert.equal(r.status, 200, JSON.stringify(b)); const after = await get(s, PREVIEW, c);
  assert.equal(after.raw, DOC('A'), 'Dokument byte-genau gleich Backup'); assert.equal(sha256(after.raw), b.checksum); assert.equal(after.rev, 6);
  const pre = verifyBackup(s.data['joga-backups-test'][b.preRestore]); assert.ok(pre.ok); assert.equal(pre.raw, DOC('B'), 'Vorab-Sicherung = vorheriger Stand');
  const back = await bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(b.preRestore), { method: 'POST', headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': after.etag } });
  assert.equal(back.status, 200); assert.equal((await get(s, PREVIEW, c)).raw, DOC('B'), 'Rückkehr zum vorherigen Stand');
  assert.equal(keys(s, 'joga-backups-test', 'pre-restore').length, 2, 'jede Wiederherstellung mit eigener Vorab-Sicherung');
  // Altes Gerät mit Stand vor der Wiederherstellung kann nicht zurückschreiben
  assert.equal((await put(s, PREVIEW, c, DOC('alt-geraet'), g.etag)).status, 409);
  assert.ok(!s.writes.some(w => w.startsWith('joga-content:') || w.startsWith('joga-backups:')), 'Live unberührt');
});
await t('Wiederherstellung aus hochgeladener Live-Backup-Datei in die Preview; IDs und Zählwerte vollständig', async () => {
  const s = mem(); s.getStore('joga-content'); s.data['joga-content']['state.json'] = DOC('LIVE'); s.meta['joga-content']['state.json'] = { etag: '"L"', metadata: { rev: 9 } }; seedTest(s, DOC('TEST'));
  clockT = new Date('2026-12-07T14:00:00Z');
  const kL = (await (await bk(s, LIVE, ctx(true), 'action=create', { method: 'POST' })).json()).key; const file = s.data['joga-backups'][kL];
  assert.equal(JSON.parse(file).env, 'live');
  const r = await bk(s, PREVIEW, ctx(), 'action=restore', { method: 'POST', body: file, headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"alt"' } });
  assert.equal(r.status, 200); const doc = JSON.parse(s.data['joga-content-test']['state.json']); const src = JSON.parse(DOC('LIVE'));
  assert.deepEqual(doc, src); assert.deepEqual(doc.labIdeas.map(x => x.id), ['i1']); assert.deepEqual(Object.keys(doc.labFeedback), ['r1']); assert.equal(doc.labIdeas[0].runId, doc.labRunIndex[0].id, 'Produktions- und Laufbezüge konsistent');
  assert.equal(s.data['joga-content']['state.json'], DOC('LIVE'), 'Live unverändert');
});
await t('Live-Wiederherstellung serverseitig gesperrt, auch mit Admin-PIN und gültigem Backup', async () => {
  const s = mem(); s.getStore('joga-content'); s.data['joga-content']['state.json'] = DOC('LIVE'); s.meta['joga-content']['state.json'] = { etag: '"L"', metadata: {} };
  const k = (await (await bk(s, LIVE, ctx(true), 'action=create', { method: 'POST' })).json()).key;
  for (const q of ['action=restore&key=' + encodeURIComponent(k), 'action=restore']) {
    const r = await bk(s, LIVE, ctx(true), q, { method: 'POST', body: q.includes('key') ? undefined : s.data['joga-backups'][k], headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"L"' } });
    assert.equal(r.status, 403); assert.equal((await r.json()).code, 'live-restore-blocked'); }
  assert.equal(s.data['joga-content']['state.json'], DOC('LIVE')); assert.equal(keys(s, 'joga-backups', 'pre-restore').length, 0);
  const chk = await (await bk(s, LIVE, ctx(true), 'action=check&key=' + encodeURIComponent(k), { method: 'POST' })).json(); assert.equal(chk.restore, 'gesperrt'); assert.equal(chk.ok, false);
});
await t('Wiederherstellung: Admin-PIN nötig; veralteter Basisstand → 409 ohne Schreiben; misslungene Vorab-Sicherung → keine Wiederherstellung', async () => {
  const s = mem(); seedTest(s, DOC('A')); clockT = new Date('2026-12-07T15:00:00Z'); const c = ctx();
  const k = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key;
  assert.equal((await bk(s, PREVIEW, ctx(), 'action=restore&key=' + encodeURIComponent(k), { method: 'POST', headers: { 'x-joga-base-etag': '"alt"' } })).status, 403);
  const r = await bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(k), { method: 'POST', headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"veraltet"' } });
  assert.equal(r.status, 409); assert.equal(keys(s, 'joga-backups-test', 'pre-restore').length, 0);
  s.fail['joga-backups-test'] = (key) => key.startsWith('backups/pre-restore/');
  const r2 = await bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(k), { method: 'POST', headers: { 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': '"alt"' } });
  assert.equal(r2.status, 500); assert.equal((await r2.json()).code, 'backup-failed'); assert.equal(s.meta['joga-content-test']['state.json'].etag, '"alt"', 'Dokument unverändert');
});
await t('Löschen nur mit ADMIN_PIN und nur manuelle bzw. Vorab-Sicherungen', async () => {
  const s = mem(); seedTest(s, DOC('A')); clockT = new Date('2026-12-07T16:00:00Z'); const c = ctx();
  const k = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key; await put(s, PREVIEW, c, DOC('B'), '"alt"');
  assert.equal((await bk(s, PREVIEW, ctx(), 'key=' + encodeURIComponent(k), { method: 'DELETE' })).status, 403);
  assert.equal((await bk(s, PREVIEW, c, 'key=' + encodeURIComponent('backups/daily/2026-12-07.json'), { method: 'DELETE', headers: { 'x-joga-admin': 'admin-geheim' } })).status, 403);
  assert.equal((await bk(s, PREVIEW, c, 'key=' + encodeURIComponent(k), { method: 'DELETE', headers: { 'x-joga-admin': 'admin-geheim' } })).status, 200);
  assert.ok(!(k in s.data['joga-backups-test'])); assert.equal(keys(s, 'joga-backups-test', 'daily').length, 1);
  assert.equal((await bk(s, PREVIEW, c, 'key=' + encodeURIComponent('../state.json'), { method: 'DELETE', headers: { 'x-joga-admin': 'admin-geheim' } })).status, 400);
});
await t('Live-Kopie in die Preview: Pflicht-Sicherung vorher, ohne sie keine Kopie; die letzten 10 bleiben', async () => {
  const s = mem(); s.getStore('joga-content'); s.data['joga-content']['state.json'] = DOC('LIVE'); s.meta['joga-content']['state.json'] = { etag: '"L"', metadata: {} }; seedTest(s, DOC('T0'));
  const seed = async (c) => { const g = await get(s, PREVIEW, c); return D(s)(new Request(PREVIEW + 'data?action=seed-from-live', { method: 'POST', headers: { ...H, 'x-joga-admin': 'admin-geheim', 'x-joga-base-etag': g.etag } }), c); };
  for (let i = 0; i < 12; i++) { clockT = new Date(Date.UTC(2026, 11, 7, 8, i)); assert.equal((await seed(ctx())).status, 200); }
  assert.equal(keys(s, 'joga-backups-test', 'pre-seed').length, 10);
  const first = verifyBackup(s.data['joga-backups-test'][keys(s, 'joga-backups-test', 'pre-seed')[0]]); assert.ok(first.ok);
  s.fail['joga-backups-test'] = (k) => k.startsWith('backups/pre-seed/'); seedTest(s, DOC('T-neu'));
  const r = await seed(ctx()); assert.equal(r.status, 500); assert.equal((await r.json()).code, 'backup-failed'); assert.equal(s.data['joga-content-test']['state.json'], DOC('T-neu'), 'nicht kopiert');
  assert.equal(s.data['joga-content']['state.json'], DOC('LIVE'));
});
await t('Umgebung nicht manipulierbar: Preview liest und schreibt nur Test-Backups', async () => {
  const s = mem(); s.getStore('joga-content'); s.data['joga-content']['state.json'] = DOC('LIVE'); s.meta['joga-content']['state.json'] = { etag: '"L"', metadata: {} }; seedTest(s, DOC('T'));
  const k = (await (await bk(s, LIVE, ctx(true), 'action=create', { method: 'POST' })).json()).key;
  const l = await (await bk(s, PREVIEW, ctx(), 'action=list&env=live', { headers: { 'x-joga-env': 'live' } })).json(); assert.equal(l.env, 'test'); assert.ok(!l.backups.some(x => x.key === k));
  assert.equal((await bk(s, PREVIEW, ctx(), 'action=download&key=' + encodeURIComponent(k))).status, 404);
});

// ---------- Regression: Tagessicherung bei konkurrierenden und abgelehnten Schreibversuchen ----------
// Gesteuerter Ablauf: Schreibvorgänge auf das Dokument lassen sich anhalten, bis ein anderer Vorgang fertig ist.
function gated(s) {
  const gates = [];
  const getStore = (name) => { const st = s.getStore(name); if (name !== 'joga-content-test') return st;
    return { ...st, set: async (k, v, o) => { const g = gates.shift(); if (g) await g; return st.set(k, v, o); } }; };
  return { getStore, holdNextDocWrite: () => { let open; gates.push(new Promise(r => { open = r; })); return () => open(); } };
}
const Dg = (gs) => makeHandler(gs.getStore, { now: () => clockT });
const putG = (gs, body, base, rev = 1) => Dg(gs)(new Request(PREVIEW + 'data', { method: 'PUT', body, headers: { ...H, 'x-joga-base-etag': base, 'x-joga-rev': String(rev) } }), ctx());
const daily = (s) => { const k = keys(s, 'joga-backups-test', 'daily'); return k.map(x => verifyBackup(s.data['joga-backups-test'][x])); };
const assertSourceMatches = (v) => { assert.ok(v.ok); assert.equal(sha256(v.raw), v.head.checksum); };

await t('Regression: abgelehnter erster Versuch (veralteter Stand) sichert den damals gespeicherten Stand, eindeutig zugeordnet', async () => {
  const s = mem(); seedTest(s, DOC('X')); clockT = new Date('2026-12-10T08:00:00Z'); const gs = gated(s);
  const r1 = await putG(gs, DOC('veraltet'), '"zu-alt"'); assert.equal(r1.status, 409);
  const d = daily(s); assert.equal(d.length, 1); assertSourceMatches(d[0]);
  assert.equal(d[0].raw, DOC('X')); assert.equal(d[0].head.source.etag, '"alt"'); assert.equal(d[0].head.source.rev, 4);
  const r2 = await putG(gs, DOC('A'), '"alt"', 5); assert.equal(r2.status, 200);
  assert.equal(daily(s).length, 1); assert.equal(daily(s)[0].raw, DOC('X'), 'Tagessicherung = Stand vor der ersten erfolgreichen Änderung');
});
await t('Regression: zwei gleichzeitige Versuche auf demselben Stand: eine Sicherung, Stand vor der Änderung', async () => {
  const s = mem(); seedTest(s, DOC('X')); clockT = new Date('2026-12-11T08:00:00Z'); const gs = gated(s);
  const openA = gs.holdNextDocWrite();
  const pA = putG(gs, DOC('A'), '"alt"', 5); await new Promise(r => setTimeout(r, 20));
  const rB = await putG(gs, DOC('B'), '"alt"', 5); assert.equal(rB.status, 200, 'B schreibt, während A angehalten ist');
  openA(); const rA = await pA; assert.equal(rA.status, 409, 'A wird abgelehnt');
  const d = daily(s); assert.equal(d.length, 1); assertSourceMatches(d[0]); assert.equal(d[0].raw, DOC('X')); assert.equal(d[0].head.source.etag, '"alt"');
  assert.equal(JSON.parse(s.data['joga-content-test']['state.json']).mark, 'B');
});
await t('Regression: Sicherung angelegt, dann schreibt ein anderer Vorgang zuerst; Sicherung bleibt der Stand davor', async () => {
  const s = mem(); seedTest(s, DOC('X')); clockT = new Date('2026-12-12T08:00:00Z'); const gs = gated(s);
  const openA = gs.holdNextDocWrite();
  const pA = putG(gs, DOC('A'), '"alt"', 5); await new Promise(r => setTimeout(r, 20));
  assert.equal(daily(s).length, 1, 'A hat die Sicherung schon angelegt, sein Schreiben wartet');
  const rB = await putG(gs, DOC('B'), '"alt"', 5); assert.equal(rB.status, 200);
  const g = s.meta['joga-content-test']['state.json'].etag; const rC = await putG(gs, DOC('C'), g, 6); assert.equal(rC.status, 200);
  openA(); assert.equal((await pA).status, 409);
  const d = daily(s); assert.equal(d.length, 1); assert.equal(d[0].raw, DOC('X')); assert.equal(d[0].head.source.rev, 4); assertSourceMatches(d[0]);
});
await t('Regression: viele gleichzeitige Versuche gemischt mit veralteten: genau eine Sicherung, Inhalt passt zu ETag und Revision', async () => {
  const s = mem(); seedTest(s, DOC('X')); clockT = new Date('2026-12-13T08:00:00Z'); const gs = gated(s);
  const rs = await Promise.all([['A', '"alt"'], ['B', '"zu-alt"'], ['C', '"alt"'], ['D', '"x"'], ['E', '"alt"']].map(([m, b]) => putG(gs, DOC(m), b, 5)));
  assert.equal(rs.filter(r => r.status === 200).length, 1);
  const d = daily(s); assert.equal(d.length, 1); assert.equal(d[0].raw, DOC('X')); assert.equal(d[0].head.source.etag, '"alt"'); assertSourceMatches(d[0]);
});
await t('Regression: misslungene Sicherung beim ersten Versuch wird nachgeholt und als nachgeholt gekennzeichnet', async () => {
  const s = mem(); seedTest(s, DOC('X')); clockT = new Date('2026-12-14T08:00:00Z');
  s.fail['joga-backups-test'] = (k) => k.startsWith('backups/daily/');
  const r1 = await put(s, PREVIEW, ctx(), DOC('A'), '"alt"', 5); const b1 = await r1.json(); assert.equal(r1.status, 200); assert.equal(b1.backup.ok, false);
  delete s.fail['joga-backups-test']; clockT = new Date('2026-12-14T09:00:00Z');
  const r2 = await put(s, PREVIEW, ctx(), DOC('B'), b1.etag, 6); const b2 = await r2.json(); assert.equal(b2.backup.ok, true); assert.ok(b2.backup.created);
  const d = daily(s); assert.equal(d.length, 1); assert.equal(d[0].raw, DOC('A'), 'nachgeholt: Stand zum Zeitpunkt des Nachholens');
  const f = JSON.parse(s.data['joga-backups-test'][keys(s, 'joga-backups-test', 'daily')[0]]); assert.match(f.note, /^Nachgeholt am 2026-12-14/); assert.equal(f.source.rev, 5);
  const ok1 = mem(); seedTest(ok1, DOC('Y')); clockT = new Date('2026-12-15T08:00:00Z'); await put(ok1, PREVIEW, ctx(), DOC('Z'), '"alt"');
  assert.match(JSON.parse(ok1.data['joga-backups-test']['backups/daily/2026-12-15.json']).note, /^Stand vor der ersten erfolgreichen Änderung am 2026-12-15/);
});
await t('Download: beschädigtes oder verändertes Backup wird nicht als Datei ausgeliefert, sondern mit Fehlermeldung', async () => {
  const s = mem(); seedTest(s, DOC('m')); clockT = new Date('2026-12-07T11:00:00Z'); const c = ctx();
  const k = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key;
  const f = JSON.parse(s.data['joga-backups-test'][k]);
  for (const [name, text] of [['verändert', JSON.stringify({ ...f, data: f.data.replace('Teil 1', 'Teil 2') })], ['abgeschnitten', s.data['joga-backups-test'][k].slice(0, 300)], ['Prüfsumme', JSON.stringify({ ...f, checksum: '0'.repeat(64) })]]) {
    s.data['joga-backups-test'][k] = text;
    const r = await bk(s, PREVIEW, c, 'action=download&key=' + encodeURIComponent(k)); const b = await r.json();
    assert.equal(r.status, 422, name); assert.equal(b.code, 'corrupt'); assert.match(b.error, /beschädigt/); assert.ok(!r.headers.get('content-disposition'), name + ': keine Datei'); }
});

// ---------- Abnahmefehler 07.12.: Backup erstellt, Liste leer ----------
// Nachbildung des Verhaltens von @netlify/blobs (main.js/getFinalRequest): Ohne consistency-Angabe gilt die des Stores
// (Standard „eventual“) und Lesezugriffe laufen über den Edge-Cache; list() kennt keine eigene consistency-Option.
// Der Cache hält die erste Antwort je Anfrage bis zu 60 s; schreiben geht immer an den Ursprung.
function netlifyLike() {
  const origin = mem(); const cache = new Map(); const opened = [];
  const blobStore = (arg) => { const name = typeof arg === 'string' ? arg : arg.name; const storeCons = (typeof arg === 'object' && arg.consistency) || 'eventual'; opened.push({ name, consistency: storeCons });
    const o = origin.getStore(name);
    const read = (op, key, cons, fn) => { if ((cons || storeCons) === 'strong') return fn(); const ck = name + '|' + op + '|' + key; if (!cache.has(ck)) cache.set(ck, fn()); return cache.get(ck); };
    return { ...o, get: (k, opt) => read('get', k, opt && opt.consistency, () => o.get(k)), getMetadata: (k, opt) => read('head', k, opt && opt.consistency, () => o.getMetadata(k)),
      getWithMetadata: (k, opt) => read('getm', k, opt && opt.consistency, () => o.getWithMetadata(k)), list: (opt = {}) => read('list', opt.prefix || '', undefined, () => o.list(opt)) }; };
  return { origin, blobStore, opened };
}
const flow = async (factory) => {
  const n = netlifyLike(); const getStore = factory(n.blobStore); n.origin.getStore('joga-content-test'); n.origin.data['joga-content-test']['state.json'] = DOC('L'); n.origin.meta['joga-content-test']['state.json'] = { etag: '"alt"', metadata: { rev: 1 } };
  const h = makeBackupHandler(getStore, { now: () => new Date('2026-12-07T15:31:19Z') }); const c = ctx();
  const r0 = await (await h(new Request(PREVIEW + 'backup?action=list', { headers: H }), c)).json(); // Liste beim Öffnen der Speicheranzeige
  const cr = await (await h(new Request(PREVIEW + 'backup?action=create', { method: 'POST', headers: H }), c)).json();
  const r1 = await (await h(new Request(PREVIEW + 'backup?action=list', { headers: H }), c)).json();
  return { r0, cr, r1, stored: Object.keys(n.origin.data['joga-backups-test'] || {}), opened: n.opened };
};
await t('Abnahmefehler reproduziert: Store ohne consistency → Backup gespeichert, Liste bleibt leer', async () => {
  const x = await flow((bs) => (name) => bs(name));
  assert.equal(x.r0.count, 0); assert.ok(x.cr.ok); assert.ok(x.stored.includes(x.cr.key), 'Backup dauerhaft im Ursprung');
  assert.equal(x.r1.count, 0, 'Fehlerbild: Liste aus dem Cache, leer');
});
await t('Behoben: Backup-Stores stark konsistent → Liste zeigt das neue Backup sofort, mit vollständigen Angaben', async () => {
  const x = await flow(storeFactory);
  assert.equal(x.r0.count, 0); assert.ok(x.cr.ok); assert.ok(x.stored.includes(x.cr.key));
  assert.equal(x.r1.count, 1); const it = x.r1.backups[0]; assert.equal(it.key, x.cr.key); assert.equal(it.kind, 'manual'); assert.ok(!it.metaMissing); assert.equal(it.content, 1);
  assert.ok(x.opened.filter(o => o.name.startsWith('joga-backups')).every(o => o.consistency === 'strong'));
  assert.ok(x.opened.filter(o => o.name === 'joga-content-test').every(o => o.consistency === 'strong'), 'S1-Korrektur: Daten-Store (Dokument, Objekte, Sperre) ebenfalls stark');
  assert.ok(x.opened.filter(o => o.name === 'joga-auth').every(o => o.consistency === 'eventual'), 'andere Stores unverändert');
});
await t('Listenfehler wird als Fehler gemeldet, nicht als leere Liste; fehlende Metadaten blenden kein Backup aus', async () => {
  const s = mem(); seedTest(s, DOC('L')); const c = ctx();
  const k = (await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key;
  const broken = (name) => { const st = s.getStore(name); return name.startsWith('joga-backups') ? { ...st, list: async () => { throw new Error('502 vom Blob-Dienst'); } } : st; };
  const r = await makeBackupHandler(broken)(new Request(PREVIEW + 'backup?action=list', { headers: H }), ctx());
  assert.equal(r.status, 502); assert.match((await r.json()).error, /nicht abrufbar/);
  const nometa = (name) => { const st = s.getStore(name); return name.startsWith('joga-backups') ? { ...st, getMetadata: async () => null } : st; };
  const l = await (await makeBackupHandler(nometa)(new Request(PREVIEW + 'backup?action=list', { headers: H }), ctx())).json();
  assert.equal(l.count, 1); assert.equal(l.backups[0].key, k); assert.equal(l.backups[0].metaMissing, true); assert.equal(l.backups[0].kind, 'manual');
});

// ---------- Versionskennung im Backup ----------
await t('Versionskennung: Commit und Engine-Version aus dem Build, Deploy-ID aus dem Laufzeitkontext', async () => {
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url); const { writeBuildInfo } = require('../scripts/build-info.js');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bi-')), 'build-info.mjs');
  writeBuildInfo(tmp, { commit: 'abc123def4567890', engineVersion: 'P1-d+876be5ec', builtAt: '2026-12-08T08:00:00Z' });
  const { BUILD_INFO } = await import(tmp); assert.equal(BUILD_INFO.commit, 'abc123def4567890'); assert.equal(BUILD_INFO.engineVersion, 'P1-d+876be5ec');
  // Functions lesen die Kennung nicht mehr aus process.env.COMMIT_REF (gibt es zur Laufzeit nicht), sondern aus build-info.mjs
  for (const f of ['netlify/functions/data.mjs', 'netlify/functions/backup.mjs']) { const src = fs.readFileSync(f, 'utf8'); assert.ok(!/process\.env\.COMMIT_REF/.test(src), f); assert.ok(/BUILD_INFO/.test(src), f); }
  const b = fs.readFileSync('build.js', 'utf8'); assert.ok(/writeBuildInfo\('netlify\/lib\/build-info\.mjs'/.test(b) && /process\.env\.COMMIT_REF/.test(b), 'build.js schreibt die Kennung beim Netlify-Build');
  // Deploy-ID kommt aus dem Laufzeitkontext und landet im Backup
  const st = mem(); seedTest(st, DOC('v')); const c = { ...ctx(), deploy: { context: 'deploy-preview', published: false, id: '6756a1b2c3d4e5f6a7b8c9d0' } };
  const k = (await (await bk(st, PREVIEW, c, 'action=create', { method: 'POST' })).json()).key; const f = JSON.parse(st.data['joga-backups-test'][k]);
  assert.equal(f.app.deployId, '6756a1b2c3d4e5f6a7b8c9d0'); assert.ok('commit' in f.app && 'engineVersion' in f.app && 'builtAt' in f.app);
  // Tagessicherung trägt dieselbe Kennung
  const r = await D(st)(new Request(PREVIEW + 'data', { method: 'PUT', body: DOC('w'), headers: { ...H, 'x-joga-base-etag': '"alt"', 'x-joga-rev': '5' } }), c); assert.equal(r.status, 200);
  const dk = keys(st, 'joga-backups-test', 'daily')[0]; assert.equal(JSON.parse(st.data['joga-backups-test'][dk]).app.deployId, '6756a1b2c3d4e5f6a7b8c9d0');
});
console.log(pass + ' Tests bestanden');
