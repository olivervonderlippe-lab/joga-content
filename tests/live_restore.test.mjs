// Schritt D2: Live-Wiederherstellung. Schalter, Sperre, Quelle, Bestätigung, Prüfung, Vorab-Sicherung, CAS, Protokoll, Rückkehr.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeHandler } from '../netlify/functions/data.mjs';
import { makeBackupHandler } from '../netlify/functions/backup.mjs';
import { verifyBackup, sha256, buildBackup, LIVE_CONFIRM_WORD } from '../netlify/lib/backup.mjs';

process.env.APP_PIN = '1234'; process.env.ADMIN_PIN = 'admin-geheim'; delete process.env.LIVE_RESTORE_ENABLED;
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const PREVIEW = 'https://deploy-preview-41--joga-content.netlify.app/api/', LIVE = 'https://joga-content.netlify.app/api/';
let ipN = 0; const ctx = (prod) => ({ deploy: { context: prod ? 'production' : 'deploy-preview', published: !!prod, id: 'dep1' }, ip: '10.3.0.' + (++ipN % 250) });
const H = { 'x-joga-pin': '1234' }, ADM = { 'x-joga-admin': 'admin-geheim' };
function mem() {
  const data = {}, meta = {}, fail = {}, before = {}; let n = 0;
  const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => { if (before[name]) before[name](k, o); if (fail[name] && fail[name](k, o)) throw new Error('Speicher nicht erreichbar');
      const has = k in data[name];
      if (o.onlyIfNew && has) return { modified: false };
      if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
    return { get: async (k) => (k in data[name] ? data[name][k] : null),
      getWithMetadata: async (k) => (k in data[name] ? { data: data[name][k], ...meta[name][k] } : null),
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null),
      set: async (k, v, o) => put(k, v, o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
      delete: async (k) => { delete data[name][k]; delete meta[name][k]; } }; };
  return { getStore, data, meta, fail, before };
}
const DOC = (x, extra = {}) => JSON.stringify({ v: 1, reels: [], content: [{ id: 'c1', title: 'Teil · ' + x }, { id: 'c2', title: 'Zwei · ' + x }], labReview: { ya1: { status: 'frei' } }, labRunIndex: [{ id: 'r1' }], mark: x, ...extra });
const clockT = new Date('2026-12-09T10:00:00Z');
const B = (s, on) => makeBackupHandler(s.getStore, { now: () => clockT, ...(on === undefined ? {} : { liveRestoreEnabled: on }) });
const D = (s) => makeHandler(s.getStore, { now: () => clockT });
const bk = (s, on, q, init = {}, url = LIVE, prod = true) => B(s, on)(new Request(url + 'backup?' + q, { ...init, headers: { ...H, ...(init.headers || {}) } }), ctx(prod));
const liveDoc = (s, raw, etag = '"L1"', rev = 7) => { s.getStore('joga-content'); s.data['joga-content']['state.json'] = raw; s.meta['joga-content']['state.json'] = { etag, metadata: { rev } }; };
const createLive = async (s) => (await (await bk(s, false, 'action=create', { method: 'POST' })).json()).key;
const restore = (s, on, key, base, extra = {}) => bk(s, on, 'action=restore' + (key ? '&key=' + encodeURIComponent(key) : ''), { method: 'POST', ...(extra.body ? { body: extra.body } : {}), headers: { ...ADM, 'x-joga-base-etag': base, 'x-joga-confirm': LIVE_CONFIRM_WORD, ...(extra.headers || {}) } });
const kinds = (s, store, kind) => Object.keys(s.data[store] || {}).filter(k => k.startsWith('backups/' + kind + '/'));
const log = (s) => JSON.parse(s.data['joga-backups']['restore-log.json'] || '[]');
// Live-Stand mit Backup B (Inhalt ALT), danach geändert (NEU): Ausgangslage jeder Wiederherstellung
const setup = async () => { const s = mem(); liveDoc(s, DOC('ALT'), '"L0"', 6); const key = await createLive(s); liveDoc(s, DOC('NEU'), '"L1"', 7); return { s, key }; };

await t('Standard: Schalter aus (Umgebungsvariable fehlt) → 403, nichts geschrieben, Versuch protokolliert', async () => {
  const { s, key } = await setup();
  const r = await restore(s, undefined, key, '"L1"'); assert.equal(r.status, 403); assert.equal((await r.json()).code, 'live-restore-blocked');
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU')); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
  assert.equal(log(s)[0].result, 'abgelehnt');
  const l = await (await bk(s, undefined, 'action=list')).json(); assert.equal(l.restoreAllowed, false); assert.equal(l.restore.switchOn, false); assert.equal(l.restore.fileAllowed, false);
  for (const v of ['', '0', 'false', 'aus', 'nein']) { process.env.LIVE_RESTORE_ENABLED = v; assert.equal((await restore(s, undefined, key, '"L1"')).status, 403, 'Wert „' + v + '“ schaltet nicht ein'); }
  process.env.LIVE_RESTORE_ENABLED = 'true'; assert.equal((await restore(s, undefined, key, '"L1"')).status, 200, 'true schaltet ein'); delete process.env.LIVE_RESTORE_ENABLED;
});
await t('Schalter an: Wiederherstellung ersetzt byte-genau, neue Revision, geprüfte Vorab-Sicherung, Protokoll', async () => {
  const { s, key } = await setup();
  const r = await restore(s, true, key, '"L1"'); const b = await r.json(); assert.equal(r.status, 200, JSON.stringify(b));
  assert.equal(s.data['joga-content']['state.json'], DOC('ALT')); assert.equal(s.meta['joga-content']['state.json'].metadata.rev, 8);
  assert.match(s.meta['joga-content']['state.json'].metadata.client, /^Wiederherstellung /);
  const pre = s.data['joga-backups'][b.preRestore]; const pv = verifyBackup(pre); assert.ok(pv.ok); assert.equal(pv.raw, DOC('NEU'), 'Vorab-Sicherung = Stand vor der Wiederherstellung');
  assert.equal(pv.head.env, 'live'); assert.equal(pv.head.kind, 'pre-restore');
  const e = log(s)[0]; assert.equal(e.result, 'ok'); assert.equal(e.before.rev, 7); assert.equal(e.after.rev, 8); assert.equal(e.preRestore, b.preRestore); assert.equal(e.checksum, sha256(DOC('ALT'))); assert.ok(b.logged);
  assert.ok(!JSON.stringify(log(s)).includes('admin-geheim') && !JSON.stringify(log(s)).includes('10.3.0'), 'keine PIN, keine IP im Protokoll');
});
await t('Rückkehr: Vorab-Sicherung unter denselben Bedingungen wiederherstellen → wieder exakt der vorherige Stand', async () => {
  const { s, key } = await setup();
  const b = await (await restore(s, true, key, '"L1"')).json();
  assert.equal((await restore(s, true, b.preRestore, '"L1"')).status, 409, 'veralteter Basisstand auch bei Rückkehr abgelehnt');
  assert.equal((await restore(s, false, b.preRestore, b.etag)).status, 403, 'Rückkehr nur mit eingeschaltetem Schalter');
  const r = await restore(s, true, b.preRestore, b.etag); assert.equal(r.status, 200);
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU')); assert.equal(s.meta['joga-content']['state.json'].metadata.rev, 9);
  assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 2);
});
await t('Quelle: keine hochgeladene Datei, kein Test-Backup auf Live', async () => {
  const { s, key } = await setup();
  const r1 = await restore(s, true, null, '"L1"', { body: s.data['joga-backups'][key] }); assert.equal(r1.status, 403); assert.equal((await r1.json()).code, 'source-file-blocked');
  const tb = buildBackup({ raw: DOC('TEST'), entry: null, env: 'test', kind: 'manual', now: clockT, app: {} });
  s.data['joga-backups'][tb.key] = tb.body; s.meta['joga-backups'][tb.key] = { etag: '"x"', metadata: tb.metadata };
  const r2 = await restore(s, true, tb.key, '"L1"'); assert.equal(r2.status, 403); assert.equal((await r2.json()).code, 'source-env');
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU')); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
  const chk = await (await bk(s, true, 'action=check&key=' + encodeURIComponent(tb.key), { method: 'POST' })).json(); assert.equal(chk.restore, 'gesperrt'); assert.match(chk.reason, /Nur Live-Backups/);
  // Test → Live über die Preview ebenfalls nicht möglich: die Preview schreibt nur in den Teststand
  const pr = await bk(s, true, 'action=restore&key=' + encodeURIComponent(key), { method: 'POST', headers: { ...ADM, 'x-joga-base-etag': 'none' } }, PREVIEW, false);
  assert.equal(pr.status, 404, 'Live-Backup ist aus der Preview nicht erreichbar'); assert.equal(s.data['joga-content']['state.json'], DOC('NEU'));
});
await t('Bestätigungswort und Admin-PIN sind Pflicht', async () => {
  const { s, key } = await setup();
  for (const w of ['', 'WIEDERHERSTELLEN', 'live wiederherstellen']) { const r = await restore(s, true, key, '"L1"', { headers: { 'x-joga-confirm': w } }); assert.equal(r.status, 400); assert.equal((await r.json()).code, 'confirm-missing'); }
  const r = await bk(s, true, 'action=restore&key=' + encodeURIComponent(key), { method: 'POST', headers: { 'x-joga-base-etag': '"L1"', 'x-joga-confirm': LIVE_CONFIRM_WORD } }); assert.equal(r.status, 403);
  const r2 = await bk(s, true, 'action=restore&key=' + encodeURIComponent(key), { method: 'POST', headers: { 'x-joga-admin': 'falsch', 'x-joga-base-etag': '"L1"', 'x-joga-confirm': LIVE_CONFIRM_WORD } }); assert.equal(r2.status, 403);
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU')); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
});
await t('Prüfung: Prüfsumme, Datenversion, Pflichtbereiche, Format → 422 ohne Vorab-Sicherung und ohne Schreiben', async () => {
  const s = mem(); liveDoc(s, DOC('NEU'), '"L1"', 7);
  const put = (name, raw, mutate) => { const b = buildBackup({ raw, entry: null, env: 'live', kind: 'manual', now: clockT, app: {} }); const o = JSON.parse(b.body); mutate && mutate(o); const k = 'backups/manual/' + name + '.json'; s.data['joga-backups'][k] = JSON.stringify(o); s.meta['joga-backups'][k] = { etag: '"b"', metadata: {} }; return k; };
  s.getStore('joga-backups');
  const cases = { pruefsumme: put('a', DOC('X'), o => { o.data = o.data.replace('X', 'Y'); }), version2: put('b', DOC('X', { v: 2 })), ohneVersion: put('c', JSON.stringify({ reels: [], content: [] })), ohneContent: put('d', JSON.stringify({ v: 1, reels: [] })), format: put('e', DOC('X'), o => { o.format = 'anders'; }), formatVersion: put('f', DOC('X'), o => { o.formatVersion = 9; }) };
  for (const [n, k] of Object.entries(cases)) { const r = await restore(s, true, k, '"L1"'); assert.equal(r.status, 422, n); }
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU')); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
  assert.ok(log(s).every(e => e.result === 'abgelehnt' && e.code === 'invalid'));
});
await t('Basisstand veraltet → 409; Server ändert sich zwischen Prüfung und Schreiben → 409, nichts überschrieben', async () => {
  const { s, key } = await setup();
  assert.equal((await restore(s, true, key, '"L0"')).status, 409); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
  // Ein anderer Browser speichert genau zwischen Vorab-Sicherung und atomarem Schreiben
  s.before['joga-content'] = (k, o) => { if (o && o.onlyIfMatch) { s.data['joga-content'][k] = DOC('ANDERER'); s.meta['joga-content'][k] = { etag: '"L2"', metadata: { rev: 8 } }; s.before['joga-content'] = null; } };
  const r = await restore(s, true, key, '"L1"'); const b = await r.json(); assert.equal(r.status, 409); assert.ok(b.preRestore);
  assert.equal(s.data['joga-content']['state.json'], DOC('ANDERER'), 'Änderung des anderen Browsers bleibt');
});
await t('Vorab-Sicherung schlägt fehl → keine Wiederherstellung', async () => {
  const { s, key } = await setup();
  s.fail['joga-backups'] = (k) => k.startsWith('backups/pre-restore/');
  const r = await restore(s, true, key, '"L1"'); assert.equal(r.status, 500); assert.equal((await r.json()).code, 'backup-failed');
  assert.equal(s.data['joga-content']['state.json'], DOC('NEU'));
});
await t('Sofortige Sperre (Admin, ohne Deploy) hat Vorrang vor dem Schalter; Freigabe nur mit Admin-PIN', async () => {
  const { s, key } = await setup();
  assert.equal((await bk(s, true, 'action=restore-lock', { method: 'POST', body: '{"locked":true}' })).status, 403, 'Sperren nur mit Admin-PIN');
  assert.equal((await bk(s, true, 'action=restore-lock', { method: 'POST', body: '{"locked":true}', headers: ADM })).status, 200);
  const r = await restore(s, true, key, '"L1"'); assert.equal(r.status, 403); assert.equal((await r.json()).code, 'live-restore-locked');
  const l = await (await bk(s, true, 'action=list')).json(); assert.equal(l.restoreAllowed, false); assert.ok(l.restore.lock);
  assert.equal((await bk(s, true, 'action=restore-lock', { method: 'POST', body: '{"locked":false}' })).status, 403);
  assert.equal((await bk(s, true, 'action=restore-lock', { method: 'POST', body: '{"locked":false}', headers: ADM })).status, 200);
  assert.equal((await restore(s, true, key, '"L1"')).status, 200);
  const g = await (await bk(s, true, 'action=restore-log')).json(); assert.deepEqual(g.log.slice(0, 3).map(e => e.action + ':' + e.result), ['wiederherstellen:ok', 'entsperrt:ok', 'wiederherstellen:abgelehnt']);
});
await t('Andere Browser: Speichern mit dem Stand vor der Wiederherstellung → 409 (Konflikt), Wiederherstellung bleibt', async () => {
  const { s, key } = await setup();
  await restore(s, true, key, '"L1"');
  const r = await D(s)(new Request(LIVE + 'data', { method: 'PUT', body: DOC('ALTER BROWSER'), headers: { ...H, 'x-joga-base-etag': '"L1"', 'x-joga-rev': '8' } }), ctx(true));
  assert.equal(r.status, 409); const b = await r.json(); assert.match(JSON.stringify(b), /Wiederherstellung/);
  assert.equal(s.data['joga-content']['state.json'], DOC('ALT'));
});
// Echtes Live-Backup (Datei über JOGA_LIVE_BACKUP) bzw. realistischer Live-Stand: isoliert in einer Testumgebung wiederherstellen
await t('Live-Backup realer Größe: Prüfung und Wiederherstellung isoliert im Teststand, Live unberührt', async () => {
  let file = process.env.JOGA_LIVE_BACKUP && fs.existsSync(process.env.JOGA_LIVE_BACKUP) ? fs.readFileSync(process.env.JOGA_LIVE_BACKUP, 'utf8') : null, label = 'Datei ' + process.env.JOGA_LIVE_BACKUP;
  // Produktive Daten liegen nicht im Repository: Pfad über JOGA_LIVE_BACKUP (Backup-Datei) oder JOGA_LIVE_STATE (Dokument)
  if (!file) { const fx = process.env.JOGA_LIVE_STATE; if (!fx || !fs.existsSync(fx)) { console.log('   (übersprungen: JOGA_LIVE_BACKUP / JOGA_LIVE_STATE nicht gesetzt)'); return; }
    file = buildBackup({ raw: fs.readFileSync(fx, 'utf8'), entry: { etag: '"live"', metadata: { rev: 0 } }, env: 'live', kind: 'manual', now: clockT, app: {} }).body; label = 'Fixture'; }
  const v = verifyBackup(file, { dataVersion: 1 }); assert.ok(v.ok, v.errors.join('; ')); assert.equal(v.head.env, 'live');
  const s = mem(); s.getStore('joga-content-test'); s.data['joga-content-test']['state.json'] = DOC('TEST'); s.meta['joga-content-test']['state.json'] = { etag: '"T1"', metadata: { rev: 3 } };
  liveDoc(s, DOC('LIVE BLEIBT'));
  const r = await bk(s, undefined, 'action=restore', { method: 'POST', body: file, headers: { ...ADM, 'x-joga-base-etag': '"T1"' } }, PREVIEW, false); assert.equal(r.status, 200);
  const doc = JSON.parse(s.data['joga-content-test']['state.json']); assert.equal(s.data['joga-content-test']['state.json'], v.raw, 'byte-genau');
  assert.equal(doc.content.length, v.head.counts.content); assert.equal(new Set(doc.content.map(c => c.id)).size, doc.content.length, 'IDs eindeutig');
  assert.equal(Object.keys(doc).length, v.head.counts.keys);
  assert.equal(s.data['joga-content']['state.json'], DOC('LIVE BLEIBT'), 'Live unverändert'); assert.equal(kinds(s, 'joga-backups', 'pre-restore').length, 0);
  // Alle Datenbereiche einzeln gegen den ursprünglichen Payload und die Zähler im Backup-Kopf
  const orig = JSON.parse(v.raw); assert.deepEqual(Object.keys(doc).sort(), Object.keys(orig).sort());
  for (const k of Object.keys(orig)) assert.deepEqual(doc[k], orig[k], 'Bereich ' + k);
  const len = (x) => Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0;
  for (const [k, n] of Object.entries(v.head.counts || {})) if (k !== 'keys') assert.equal(len(doc[k]), n, 'Zähler ' + k);
  assert.equal(sha256(s.data['joga-content-test']['state.json']), v.head.checksum); assert.equal(Buffer.byteLength(s.data['joga-content-test']['state.json'], 'utf8'), v.head.bytes);
  console.log('   Kopf: env ' + v.head.env + ', erstellt ' + v.head.createdAt + ', Zähler ' + JSON.stringify(v.head.counts) + ', SHA-256 ' + v.head.checksum.slice(0, 16) + '…, ' + Object.keys(orig).length + ' Bereiche einzeln identisch');
  console.log('   ' + label + ': ' + doc.content.length + ' Pieces, ' + Object.keys(doc).length + ' Felder, ' + v.head.bytes + ' Bytes');
});
console.log(pass + ' Tests bestanden');
