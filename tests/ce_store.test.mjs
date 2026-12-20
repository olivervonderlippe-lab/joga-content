// Speicherarchitektur S1 (Server): Konzept-Objekte, Wiederholungsschutz, Konflikte, Schreibsperre für ALLE Schreibvorgänge,
// Backup v2 (vollständig / voraus / ohne Verweis / inkonsistent mit begrenzten Wiederholungen), gestufte Wiederherstellung mit
// Abbruch, Rücknahme, Fortsetzen und Zurücksetzen, v1-Wiederherstellung, Kopie aus Live (Objekte, laufende Aufträge entschärft), LIVE-Schalter.
// Nur kostenlose Attrappen, keine KI-Aufrufe.
import assert from 'node:assert/strict';
import { makeHandler } from '../netlify/functions/data.mjs';
import { makeBackupHandler } from '../netlify/functions/backup.mjs';
import { makeCeHandler } from '../netlify/functions/ce.mjs';
import { verifyBackup, sha256, snapshot, storeFactory } from '../netlify/lib/backup.mjs';
import { putConcept, keyOf, LOCK_KEY, JOURNAL_KEY, acquireLock } from '../netlify/lib/ce-store.mjs';

process.env.APP_PIN = '1234'; process.env.ADMIN_PIN = 'admin-geheim';
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const PREVIEW = 'https://deploy-preview-49--joga-content.netlify.app/api/', LIVE = 'https://joga-content.netlify.app/api/';
let ipN = 0; const ctx = (prod) => ({ deploy: { context: prod ? 'production' : 'deploy-preview', published: !!prod }, ip: '10.4.0.' + (++ipN % 250) });
const H = { 'x-joga-pin': '1234' }, ADM = { 'x-joga-admin': 'admin-geheim' };

function mem() {
  const data = {}, meta = {}, writes = [], fail = {}, onGet = {}; let n = 0;
  const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => { if (fail[name] && fail[name](k, o)) throw new Error('Speicher nicht erreichbar');
      const has = k in data[name];
      if (o.onlyIfNew && has) return { modified: false };
      if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      writes.push(name + ':' + k); data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
    const hook = async (k) => { if (onGet[name]) await onGet[name](k); };
    return { get: async (k) => { await hook(k); return k in data[name] ? data[name][k] : null; },
      getWithMetadata: async (k) => { await hook(k); return k in data[name] ? { data: data[name][k], ...meta[name][k] } : null; },
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null),
      set: async (k, v, o) => put(k, v, o), setJSON: async (k, v, o) => put(k, JSON.stringify(v), o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
      delete: async (k) => { writes.push(name + ':DEL:' + k); delete data[name][k]; delete meta[name][k]; } }; };
  return { getStore, data, meta, writes, fail, onGet };
}
let clockT = new Date('2026-12-13T10:00:00Z');
const now = () => clockT;
const D = (s, o = {}) => makeHandler(s.getStore, { now, ...o });
const B = (s, o = {}) => makeBackupHandler(s.getStore, { now, ...o });
const C = (s, o = {}) => makeCeHandler(s.getStore, { now, ...o });
const TS = 'joga-content-test', TB = 'joga-backups-test', LS = 'joga-content', LB = 'joga-backups';

const conc = (id, x = {}) => ({ id, created: '2026-12-0' + (1 + (id.length % 8)) + 'T10:00:00Z', status: 'fertig', params: { start: 'frei' }, stages: [], ideas: [{ key: 'A', title: 'Idee ' + id, premise: 'P ' + id }], pick: { key: 'A' }, quality: { editorial: { status: 'offen' } }, devs: [], ...x });
const docObj = (refs, extra = {}) => ({ v: 1, reels: [], content: [{ id: 'p1', title: 'Teil' }], labIdeas: [], labReview: {}, labRunIndex: [], labFeedback: {}, labConceptIndex: Object.keys(refs).map(id => ({ id, created: '2026-12-01', title: 'Idee ' + id, status: 'fertig' })), labMoveSnaps: { s1: { key: 's1' } }, ceStore: { mode: 'objects', since: '2026-12-13' }, labConceptRefs: refs, ...extra });
const ceReq = (s, url, c, q, init = {}, o) => C(s, o)(new Request(url + 'ce?' + q, { ...init, headers: { ...H, ...(init.headers || {}) } }), c);
const putObj = (s, c, id, rec, base, wid, url = PREVIEW, o) => ceReq(s, url, c, 'id=' + id, { method: 'PUT', body: JSON.stringify(rec), headers: { 'x-joga-base-etag': base, 'x-joga-wid': wid } }, o);
const getDoc = async (s, url, c) => { const r = await D(s)(new Request(url + 'data', { headers: H }), c); return { status: r.status, etag: r.headers.get('x-joga-etag'), rev: +r.headers.get('x-joga-rev'), raw: await r.text() }; };
const putDoc = (s, url, c, body, base, rev = 1) => D(s)(new Request(url + 'data', { method: 'PUT', body, headers: { ...H, 'x-joga-base-etag': base, 'x-joga-rev': String(rev) } }), c);
const bk = (s, url, c, q, init = {}, o) => B(s, o)(new Request(url + 'backup?' + q, { ...init, headers: { ...H, ...(init.headers || {}) } }), c);
// TEST-Bestand im Objektmodus anlegen: n Objekte + Dokument mit passenden Verweisen
async function seedObjects(s, ids, store = TS) {
  const st = s.getStore(store), refs = {};
  for (const id of ids) { const raw = JSON.stringify(conc(id)); const r = await putConcept(st, { id, raw, base: 'none', wid: 'seed-' + id, now: clockT }); refs[id] = { rev: r.meta.rev, sha: r.meta.sha, bytes: r.meta.bytes, created: conc(id).created, kept: false, devs: 0 }; }
  await st.set('state.json', JSON.stringify(docObj(refs)), { metadata: { rev: 3 } });
  return refs;
}

await t('Objekt anlegen, lesen, bedingt ändern; Inhalt/Prüfsumme/Revision in Metadaten; ID im Inhalt muss passen', async () => {
  const s = mem(), c = ctx();
  const r1 = await (await putObj(s, c, 'k1', conc('k1'), 'none', 'w-000001')).json(); assert.ok(r1.ok); assert.equal(r1.meta.rev, 1); assert.equal(r1.meta.sha, sha256(JSON.stringify(conc('k1'))));
  const g = await ceReq(s, PREVIEW, c, 'id=k1'); assert.equal(g.status, 200); assert.equal(g.headers.get('x-joga-sha'), r1.meta.sha); assert.equal(await g.text(), JSON.stringify(conc('k1')));
  const r2 = await (await putObj(s, c, 'k1', conc('k1', { status: 'Fehler' }), r1.meta.etag, 'w-000002')).json(); assert.equal(r2.meta.rev, 2); assert.equal(r2.meta.prevSha, r1.meta.sha);
  assert.equal((await putObj(s, c, 'k2', conc('anders'), 'none', 'w-000003')).status, 400, 'ID im Inhalt ≠ Schlüssel');
  assert.equal((await putObj(s, c, 'k2', conc('k2'), 'none', '')).status, 400, 'Schreib-ID Pflicht');
  assert.equal((await putObj(s, c, 'k2', conc('k2'), '', 'w-000004')).status, 428, 'Basisstand Pflicht');
  assert.equal((await ceReq(s, PREVIEW, c, 'id=../x')).status, 400); assert.equal((await ceReq(s, PREVIEW, c, 'id=nix')).status, 404);
  assert.ok(Object.keys(s.data[TS]).every(k => k === 'ce/k1.json'), 'nur im TEST-Store'); assert.ok(!s.data[LS], 'LIVE unberührt');
});

await t('Wiederholungsschutz: gleiche Schreib-ID nach Verbindungsabbruch/Neuladen = bestätigt statt doppelt; doppeltes Absenden identisch', async () => {
  const s = mem(), c = ctx();
  const a = await (await putObj(s, c, 'k1', conc('k1'), 'none', 'w-retry1')).json();
  const n0 = s.writes.length; const b = await (await putObj(s, c, 'k1', conc('k1'), 'none', 'w-retry1')).json();
  assert.ok(b.ok && b.idempotent); assert.equal(b.meta.rev, 1); assert.equal(s.writes.length, n0, 'kein zweiter Schreibvorgang');
  // Antwort verloren, Client wiederholt mit derselben ID und altem Basisstand: bestätigt
  const u = await (await putObj(s, c, 'k1', conc('k1', { x: 1 }), a.meta.etag, 'w-retry2')).json(); const u2 = await (await putObj(s, c, 'k1', conc('k1', { x: 1 }), a.meta.etag, 'w-retry2')).json();
  assert.ok(u2.idempotent); assert.equal(u2.meta.rev, u.meta.rev);
});

await t('Konflikt: zwei Tabs mit gleichem Basisstand – zweiter erhält 409 mit Serverstand, nichts überschrieben; parallel verschiedene Konzepte unabhängig', async () => {
  const s = mem(), c = ctx();
  const a = await (await putObj(s, c, 'k1', conc('k1'), 'none', 'w-tab-a0')).json();
  const [x, y, z] = await Promise.all([putObj(s, c, 'k1', conc('k1', { tab: 'A' }), a.meta.etag, 'w-tab-a1'), putObj(s, c, 'k1', conc('k1', { tab: 'B' }), a.meta.etag, 'w-tab-b1'), putObj(s, c, 'k9', conc('k9'), 'none', 'w-tab-b9')]);
  const st = [x.status, y.status].sort(); assert.deepEqual(st, [200, 409]); assert.equal(z.status, 200, 'anderes Konzept unabhängig');
  const lose = x.status === 409 ? await x.json() : await y.json(); assert.equal(lose.code, 'conflict'); assert.equal(lose.server.rev, 2);
  const saved = JSON.parse(s.data[TS]['ce/k1.json']); assert.ok(['A', 'B'].includes(saved.tab));
  // Neues Konzept doppelt angelegt (zwei Tabs, gleiche ID, verschiedene Schreib-IDs): nur eins
  assert.equal((await putObj(s, c, 'k9', conc('k9', { y: 2 }), 'none', 'w-tab-c9')).status, 409, 'keine doppelten Konzepte');
});

await t('Entfernte/ausgeschlossene Objekte: normales Speichern reaktiviert nie; Markieren nur bedingt mit Schreib-ID; ausgeschlossen → aktiv abgelehnt', async () => {
  const s = mem(), c = ctx();
  const a = await (await putObj(s, c, 'k1', conc('k1'), 'none', 'w-m00001')).json();
  assert.equal((await ceReq(s, PREVIEW, c, 'action=mark&id=k1', { method: 'POST', body: '{"state":"removed"}', headers: { 'x-joga-base-etag': a.meta.etag } })).status, 400, 'ohne Schreib-ID');
  assert.equal((await ceReq(s, PREVIEW, c, 'action=mark&id=k1', { method: 'POST', body: '{"state":"removed"}', headers: { 'x-joga-wid': 'prune:k1:1' } })).status, 428, 'ohne Basisstand');
  const m = await (await ceReq(s, PREVIEW, c, 'action=mark&id=k1', { method: 'POST', body: '{"state":"removed","reason":"verdichtet"}', headers: { 'x-joga-base-etag': a.meta.etag, 'x-joga-wid': 'prune:k1:1' } })).json();
  assert.ok(m.ok); assert.equal(s.data[TS]['ce/k1.json'], JSON.stringify(conc('k1')), 'Inhalt unverändert, nicht gelöscht');
  const p = await putObj(s, c, 'k1', conc('k1', { neu: 1 }), m.meta.etag, 'w-m00002'); assert.equal(p.status, 409); assert.equal((await p.json()).code, 'inactive');
  s.meta[TS]['ce/k1.json'].metadata.state = 'excluded';
  const r = await ceReq(s, PREVIEW, c, 'action=mark&id=k1', { method: 'POST', body: '{"state":"active"}', headers: { 'x-joga-base-etag': s.meta[TS]['ce/k1.json'].etag, 'x-joga-wid': 'w-m00003' } });
  assert.equal(r.status, 409); assert.equal((await r.json()).code, 'inactive');
});

await t('LIVE: Objekt-Schreiben ohne Freigabe (CE_OBJECTS_LIVE) abgelehnt; mit Freigabe nur im LIVE-Store; Lesen erlaubt', async () => {
  const s = mem(), c = ctx(true); delete process.env.CE_OBJECTS_LIVE;
  const r = await putObj(s, c, 'k1', conc('k1'), 'none', 'w-live01', LIVE); assert.equal(r.status, 403); assert.equal((await r.json()).code, 'live-disabled'); assert.ok(!s.data[LS] || !s.data[LS]['ce/k1.json']);
  assert.equal((await ceReq(s, LIVE, c, 'action=list')).status, 200);
  const ok = await putObj(s, c, 'k1', conc('k1'), 'none', 'w-live02', LIVE, { liveObjects: true }); assert.equal(ok.status, 200); assert.ok(s.data[LS]['ce/k1.json']); assert.ok(!s.data[TS] || !s.data[TS]['ce/k1.json'], 'TEST unberührt');
});

await t('Schreibsperre: während einer Wiederherstellung lehnen Dokument, Konzept-Objekte, Markieren, Backup anlegen und Live-Kopie ab (423); Lesen geht', async () => {
  const s = mem(), c = ctx(); const refs = await seedObjects(s, ['k1']);
  const lk = await acquireLock(s.getStore(TS), { kind: 'restore', id: 'rtest1', now: clockT }); assert.ok(lk.ok);
  const g = await getDoc(s, PREVIEW, c); assert.equal(g.status, 200);
  assert.equal((await putDoc(s, PREVIEW, c, JSON.stringify(docObj(refs)), g.etag, 4)).status, 423, 'Dokument');
  assert.equal((await putObj(s, c, 'k2', conc('k2'), 'none', 'w-lock01')).status, 423, 'Objekt');
  assert.equal((await ceReq(s, PREVIEW, c, 'action=mark&id=k1', { method: 'POST', body: '{"state":"removed"}', headers: { 'x-joga-base-etag': 'x', 'x-joga-wid': 'w-lock02' } })).status, 423, 'Markieren');
  assert.equal((await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).status, 423, 'Backup anlegen');
  const seed = await D(s)(new Request(PREVIEW + 'data?action=seed-from-live', { method: 'POST', headers: { ...H, ...ADM, 'x-joga-base-etag': g.etag } }), c); assert.equal(seed.status, 423, 'Kopie aus Live');
  assert.equal((await ceReq(s, PREVIEW, c, 'id=k1')).status, 200, 'Lesen bleibt möglich');
  // Abgelaufene Sperre mit offenem Protokoll bleibt wirksam (unterbrochen); mit abgeschlossenem Protokoll frei
  await s.getStore(TS).set(JOURNAL_KEY, JSON.stringify({ id: 'rtest1', state: 'committing' }));
  clockT = new Date(clockT.getTime() + 20 * 60000);
  const st = await (await ceReq(s, PREVIEW, c, 'action=status')).json(); assert.ok(st.locked && st.interrupted);
  assert.equal((await putObj(s, c, 'k2', conc('k2'), 'none', 'w-lock03')).status, 423);
  await s.getStore(TS).set(JOURNAL_KEY, JSON.stringify({ id: 'rtest1', state: 'done' }));
  assert.equal((await putObj(s, c, 'k2', conc('k2'), 'none', 'w-lock04')).status, 200);
  assert.equal((await bk(s, LIVE, ctx(true), 'action=create', { method: 'POST' })).status !== 423, true, 'LIVE-Sperre unabhängig von TEST');
});

await t('Dokument im Objektmodus: eingebettete volle Konzepte werden abgelehnt (keine Vermischung)', async () => {
  const s = mem(), c = ctx(); const refs = await seedObjects(s, ['k1']); const g = await getDoc(s, PREVIEW, c);
  const r = await putDoc(s, PREVIEW, c, JSON.stringify({ ...docObj(refs), labConcepts: [conc('k1')] }), g.etag, 4); assert.equal(r.status, 400); assert.equal((await r.json()).code, 'embedded-in-objects-mode');
  assert.equal((await putDoc(s, PREVIEW, c, JSON.stringify(docObj(refs)), g.etag, 4)).status, 200);
});

await t('Backup v2: Dokument + alle aktiven Objekte + Manifest (Prüfsummen, Größen, Revisionen); prüfbar; „voraus“ und „ohne Verweis“ konsistent', async () => {
  const s = mem(), c = ctx(); const refs = await seedObjects(s, ['k1', 'k2', 'k3']);
  // k2 ist weiter als sein Verweis (Objekt gespeichert, Index ausstehend); k4 neu ohne Verweis
  const st = s.getStore(TS); await putConcept(st, { id: 'k2', raw: JSON.stringify(conc('k2', { v2: 1 })), base: s.meta[TS]['ce/k2.json'].etag, wid: 'w-ahead1', now: clockT });
  await putConcept(st, { id: 'k4', raw: JSON.stringify(conc('k4')), base: 'none', wid: 'w-new004', now: clockT });
  const r = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.ok(r.ok, JSON.stringify(r)); assert.equal(r.formatVersion, 2); assert.equal(r.complete, true); assert.equal(r.objects, 4);
  const text = s.data[TB][r.key]; const v = verifyBackup(text, { dataVersion: 1 }); assert.ok(v.ok, v.errors.join(';'));
  const f = JSON.parse(text); assert.equal(f.manifest.env, 'test'); assert.ok(f.manifest.backupId && f.manifest.createdAt); assert.equal(f.manifest.docSha256, sha256(f.data));
  assert.equal(f.manifest.ahead, 1); assert.equal(f.manifest.unreferenced, 1); assert.equal(f.manifest.movementSnapshots, 1); assert.ok(/KI-Auftragsdaten/.test(f.manifest.notIncluded));
  f.manifest.objects.forEach(o => { assert.equal(sha256(f.objects[o.key].raw), o.sha256); assert.equal(Buffer.byteLength(f.objects[o.key].raw), o.bytes); });
  // Manipulation eines Objekts wird erkannt
  const bad = JSON.parse(text); bad.objects['ce/k1.json'].raw = bad.objects['ce/k1.json'].raw.replace('Idee', 'Idex'); assert.ok(!verifyBackup(JSON.stringify(bad), { dataVersion: 1 }).ok);
  const extra = JSON.parse(text); extra.objects['ce/zz.json'] = { raw: '{}', sha256: sha256('{}') }; assert.ok(verifyBackup(JSON.stringify(extra)).errors.some(e => /ohne Manifest/.test(e)));
  const lst = await (await bk(s, PREVIEW, c, 'action=list')).json(); const it = lst.backups.find(x => x.key === r.key); assert.equal(it.formatVersion, 2); assert.equal(it.complete, true); assert.equal(it.objects, 4);
});

await t('Backup v2 inkonsistent: höchstens 3 Versuche; automatische Sicherung wird nicht geschrieben; manuelle eindeutig gekennzeichnet und nicht wiederherstellbar', async () => {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1', 'k2']);
  // Bei jedem Lesen von k1 ändert ein anderer Tab das Dokument → nie konsistent
  let reads = 0; s.onGet[TS] = async (k) => { if (k === 'ce/k1.json') { reads++; const m = s.meta[TS]['state.json']; s.data[TS]['state.json'] = s.data[TS]['state.json']; m.etag = '"bewegt' + reads + '"'; } };
  const snap = await snapshot(s.getStore(TS)); assert.equal(snap.complete, false); assert.equal(snap.attempts, 3); assert.equal(reads, 3, 'begrenzt auf 3 Versuche');
  const r = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.ok(r.ok); assert.equal(r.complete, false); assert.ok(/inkonsistent/.test(r.warning));
  const f = JSON.parse(s.data[TB][r.key]); assert.equal(f.manifest.complete, false); assert.ok(f.manifest.reason);
  const v = verifyBackup(s.data[TB][r.key], { dataVersion: 1 }); assert.ok(!v.ok && v.errors.some(e => /nicht wiederherstellbar/.test(e)));
  const it = (await (await bk(s, PREVIEW, c, 'action=list')).json()).backups.find(x => x.key === r.key); assert.equal(it.complete, false);
  // Tagessicherung beim ersten Speichern: inkonsistent → keine Datei, Speichern geht trotzdem
  const before = Object.keys(s.data[TB]).filter(k => k.startsWith('backups/daily/')).length;
  s.onGet[TS] = null; const g = await getDoc(s, PREVIEW, c); s.onGet[TS] = async (k) => { if (k === 'ce/k1.json') { s.meta[TS]['state.json'].etag = '"bewegt-x' + Math.random() + '"'; } };
  clockT = new Date('2026-12-14T08:00:00Z'); const p = await putDoc(s, PREVIEW, c, JSON.stringify(docObj({})), s.meta[TS]['state.json'].etag, 4);
  assert.ok([200, 409].includes(p.status)); assert.equal(Object.keys(s.data[TB]).filter(k => k.startsWith('backups/daily/')).length, before, 'keine inkonsistente Tagessicherung');
  s.onGet[TS] = null; void g;
});

await t('Backup v2: fehlendes oder beschädigtes Objekt → inkonsistent gekennzeichnet', async () => {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1', 'k2']);
  s.data[TS]['ce/k2.json'] = s.data[TS]['ce/k2.json'].replace('Idee', 'Idex'); // Inhalt passt nicht mehr zur Metadaten-Prüfsumme
  delete s.data[TS]['ce/k1.json']; delete s.meta[TS]['ce/k1.json'];
  const snap = await snapshot(s.getStore(TS)); assert.equal(snap.complete, false); assert.ok(/fehlt: k1/.test(snap.reason) && /beschädigt: k2/.test(snap.reason));
});

// ---------- Wiederherstellung ----------
async function v2Setup() {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1', 'k2']);
  const b = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.ok(b.ok && b.complete);
  // Danach: k1 geändert, k3 neu, Dokument verweist auf k1(neu),k2,k3
  const st = s.getStore(TS); const n1 = await putConcept(st, { id: 'k1', raw: JSON.stringify(conc('k1', { spaeter: 1 })), base: s.meta[TS]['ce/k1.json'].etag, wid: 'w-later1', now: clockT });
  const n3 = await putConcept(st, { id: 'k3', raw: JSON.stringify(conc('k3')), base: 'none', wid: 'w-later3', now: clockT });
  const d = JSON.parse(s.data[TS]['state.json']); d.labConceptRefs.k1 = { rev: n1.meta.rev, sha: n1.meta.sha }; d.labConceptRefs.k3 = { rev: 1, sha: n3.meta.sha }; d.mark = 'spaeter';
  await st.set('state.json', JSON.stringify(d), { metadata: { rev: 5 } });
  return { s, c, b };
}
const restore = async (s, c, key, extra = {}, o) => { const g = await getDoc(s, PREVIEW, c); return bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(key), { method: 'POST', headers: { ...ADM, 'x-joga-base-etag': g.etag, ...extra } }, o); };

await t('Wiederherstellung v2: vollständig und konsistent; nicht enthaltene Objekte ausgeschlossen (nicht gelöscht); Vorab-Sicherung v2; Sperre freigegeben', async () => {
  const { s, c, b } = await v2Setup();
  const r = await restore(s, c, b.key); const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j));
  assert.equal(j.objects, 2); assert.deepEqual(j.excluded, ['k3']);
  assert.equal(s.data[TS]['ce/k1.json'], JSON.stringify(conc('k1')), 'k1 auf Sicherungsstand'); assert.equal(s.meta[TS]['ce/k1.json'].metadata.state, 'active');
  assert.ok(s.data[TS]['ce/k3.json'], 'k3 nicht gelöscht'); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'excluded');
  assert.ok(!JSON.parse(s.data[TS]['state.json']).mark, 'Dokument auf Sicherungsstand');
  const pre = JSON.parse(s.data[TB][j.preRestore]); assert.equal(pre.formatVersion, 2); assert.equal(pre.manifest.complete, true); assert.equal(pre.manifest.objects.length, 3, 'Vorab-Sicherung enthält k1(neu), k2, k3');
  assert.ok(!s.data[TS][LOCK_KEY], 'Sperre freigegeben'); assert.equal(JSON.parse(s.data[TS][JOURNAL_KEY]).state, 'done');
  assert.ok(!Object.keys(s.data[TS]).some(k => k.startsWith('staging/')), 'Zwischenablage aufgeräumt');
  // Rückweg: Vorab-Sicherung wiederherstellen → k3 wieder aktiv (gehört zum Ziel), k1 wieder „später“
  const back = await restore(s, c, j.preRestore); assert.equal(back.status, 200); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'active'); assert.ok(/spaeter/.test(s.data[TS]['ce/k1.json']));
});

await t('Wiederherstellung: Abbruch mitten im Abschluss → vollständige Rücknahme, kein Mischzustand; ausgeschlossene nicht reaktiviert', async () => {
  const { s, c, b } = await v2Setup();
  const beforeDoc = s.data[TS]['state.json'], beforeK1 = s.data[TS]['ce/k1.json'];
  let n = 0; const fail = (phase, key) => { if (phase === 'commit' && ++n === 2) throw new Error('Netzwerkfehler simuliert (' + key + ')'); };
  const r = await restore(s, c, b.key, {}, { fail }); const j = await r.json(); assert.equal(r.status, 500); assert.equal(j.code, 'restore-rolled-back', JSON.stringify(j));
  assert.equal(s.data[TS]['state.json'], beforeDoc, 'Dokument unverändert'); assert.equal(s.data[TS]['ce/k1.json'], beforeK1, 'k1 zurückgenommen');
  ['k1', 'k2', 'k3'].forEach(id => assert.equal(s.meta[TS][keyOf(id)].metadata.state, 'active'));
  assert.ok(!s.data[TS][LOCK_KEY], 'Sperre frei'); assert.equal(JSON.parse(s.data[TS][JOURNAL_KEY]).state, 'rolled-back');
  // Abbruch beim Ausschließen und beim Dokument
  for (const ph of ['exclude', 'doc']) { const f2 = (phase) => { if (phase === ph) throw new Error('Abbruch ' + ph); };
    const r2 = await restore(s, c, b.key, {}, { fail: f2 }); assert.equal(r2.status, 500, ph); assert.equal(s.data[TS]['state.json'], beforeDoc, ph); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'active', ph + ': nichts ausgeschlossen'); assert.equal(s.data[TS]['ce/k1.json'], beforeK1, ph); }
  // Abbruch in der Zwischenablage: aktiver Bestand unberührt
  const r3 = await restore(s, c, b.key, {}, { fail: (p) => { if (p === 'stage') throw new Error('stage'); } }); assert.equal((await r3.json()).code, 'restore-failed'); assert.equal(s.data[TS]['state.json'], beforeDoc);
});

await t('Wiederherstellung: gleichzeitige Änderung während des Abschlusses → 409, zurückgenommen, nichts überschrieben', async () => {
  const { s, c, b } = await v2Setup(); const beforeK2 = s.data[TS]['ce/k2.json'];
  // Ein anderer Schreiber umgeht die Sperre (simuliert) und ändert k2 genau vor dessen Abschluss
  // genau zwischen Lesen und bedingtem Schreiben von k2 (wie ein paralleler Schreiber)
  let hit = false; s.fail[TS] = (k, o) => { if (!hit && k === 'ce/k2.json' && o.metadata && String(o.metadata.wid).startsWith('restore:')) { hit = true; s.meta[TS][k].etag = '"fremd"'; } return false; };
  const r = await restore(s, c, b.key); s.fail[TS] = null; assert.ok(hit); const j = await r.json(); assert.equal(r.status, 409, JSON.stringify(j)); assert.equal(j.code, 'conflict');
  assert.equal(s.data[TS]['ce/k2.json'], beforeK2); assert.ok(!s.data[TS][LOCK_KEY]);
});

await t('Wiederherstellung unterbrochen (Rücknahme scheitert): Sperre bleibt, Status sichtbar; Fortsetzen schließt ab; Zurücksetzen stellt Vorab-Stand her', async () => {
  for (const mode of ['resume', 'reset']) {
    const { s, c, b } = await v2Setup(); const beforeDoc = s.data[TS]['state.json'];
    let k = 0; const fail = (phase) => { if (phase === 'doc') { s.fail[TS] = (key) => key.startsWith('ce/') && ++k > 0; throw new Error('Funktion abgebrochen'); } };
    const r = await restore(s, c, b.key, {}, { fail }); const j = await r.json(); s.fail[TS] = null;
    assert.equal(j.code, 'restore-interrupted', JSON.stringify(j)); assert.ok(s.data[TS][LOCK_KEY], 'Sperre bleibt');
    const st = await (await bk(s, PREVIEW, c, 'action=restore-status')).json(); assert.ok(st.locked);
    const g = await getDoc(s, PREVIEW, c); assert.equal((await putDoc(s, PREVIEW, c, beforeDoc, g.etag, 9)).status, 423, 'Speichern gesperrt');
    assert.ok([401, 403].includes((await bk(s, PREVIEW, c, 'action=restore-resume', { method: 'POST' })).status), 'nur mit Admin-PIN');
    const x = await bk(s, PREVIEW, c, 'action=restore-' + mode, { method: 'POST', headers: ADM }); const xj = await x.json(); assert.equal(x.status, 200, JSON.stringify(xj));
    assert.ok(!s.data[TS][LOCK_KEY], mode + ': Sperre frei');
    if (mode === 'resume') { assert.equal(s.data[TS]['ce/k1.json'], JSON.stringify(conc('k1'))); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'excluded'); assert.ok(!JSON.parse(s.data[TS]['state.json']).mark); }
    else { assert.equal(JSON.parse(s.data[TS]['state.json']).mark, 'spaeter'); assert.ok(/spaeter/.test(s.data[TS]['ce/k1.json'])); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'active'); }
    const log = await (await bk(s, PREVIEW, c, 'action=restore-log')).json(); assert.ok(log.log.some(l => l.action === (mode === 'resume' ? 'fortsetzen' : 'zurücksetzen') && l.result === 'ok'));
  }
});

await t('Wiederherstellung v1 (alte Sicherung) im Objektmodus: v1 lesbar und wiederherstellbar; alle Objekte ausgeschlossen, nicht gelöscht', async () => {
  const s = mem(), c = ctx();
  const v1doc = JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1', title: 'alt' }], labIdeas: [], labReview: {}, labRunIndex: [], labFeedback: {}, labConcepts: [conc('a1')], labConceptIndex: [{ id: 'a1' }] });
  s.getStore(TS).set('state.json', v1doc, { metadata: { rev: 1 } });
  const b1 = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.equal(JSON.parse(s.data[TB][b1.key]).formatVersion, 1, 'eingebettet: weiterhin v1');
  await s.getStore(TS).delete('state.json'); await seedObjects(s, ['k1', 'k2']);
  const r = await restore(s, c, b1.key); const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); assert.deepEqual(j.excluded.sort(), ['k1', 'k2']);
  assert.equal(s.data[TS]['state.json'], v1doc); assert.ok(s.data[TS]['ce/k1.json'] && s.meta[TS]['ce/k1.json'].metadata.state === 'excluded');
});

await t('LIVE-Wiederherstellung: bestehende Schutzregeln unverändert (ohne Schalter gesperrt)', async () => {
  const s = mem(), c = ctx(true); await seedObjects(s, ['k1'], LS); delete process.env.LIVE_RESTORE;
  const g = await getDoc(s, LIVE, c); const r = await bk(s, LIVE, c, 'action=restore&key=backups%2Fmanual%2Fx.json', { method: 'POST', headers: { ...ADM, 'x-joga-base-etag': g.etag } });
  assert.equal(r.status, 403);
});

await t('Kopie aus Live in den Objektmodus: LIVE nur gelesen; Objekte konsistent kopiert; laufende LIVE-Aufträge nicht ausführbar übernommen; TEST-Konzepte bleiben', async () => {
  const s = mem(), c = ctx();
  // LIVE eingebettet mit einem laufenden Lauf (Auftrag) und einem fertigen
  const run = conc('L1', { status: 'läuft', stages: [{ k: 'ideen', status: 'läuft', jobId: 'job-live-1' }] }), done = conc('L2');
  const liveDoc = { v: 1, reels: [], content: [{ id: 'lp', title: 'Live' }], labIdeas: [], labReview: {}, labRunIndex: [], labFeedback: {}, labConcepts: [run, done], labConceptIndex: [{ id: 'L2', status: 'fertig' }, { id: 'L1', status: 'läuft' }] };
  s.getStore(LS).set('state.json', JSON.stringify(liveDoc), { metadata: { rev: 7 } }); const liveBefore = JSON.stringify(s.data[LS]);
  await seedObjects(s, ['t1']);
  const g = await getDoc(s, PREVIEW, c);
  const r = await D(s)(new Request(PREVIEW + 'data?action=seed-from-live', { method: 'POST', headers: { ...H, ...ADM, 'x-joga-base-etag': g.etag } }), c); const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j));
  assert.equal(JSON.stringify(s.data[LS]), liveBefore, 'LIVE unverändert');
  const d = JSON.parse(s.data[TS]['state.json']); assert.equal(d.ceStore.mode, 'objects'); assert.ok(!(d.labConcepts || []).length, 'nichts eingebettet');
  assert.ok(d.labConceptRefs.t1 && d.labConceptRefs.L1 && d.labConceptRefs.L2, 'TEST-Konzept bleibt, LIVE-Konzepte als Objekte');
  const l1 = JSON.parse(s.data[TS]['ce/L1.json']); assert.notEqual(l1.status, 'läuft'); assert.ok(!l1.stages[0].jobId, 'kein ausführbarer Auftrag'); assert.equal(l1.stages[0].liveJobId, 'job-live-1');
  assert.ok(!JSON.stringify(l1.stages).includes('"läuft"'));
  ['L1', 'L2'].forEach(id => assert.equal(sha256(s.data[TS][keyOf(id)]), d.labConceptRefs[id].sha, 'Verweis passt zum Objekt'));
  assert.ok(!s.data[TS][LOCK_KEY], 'Sperre freigegeben');
  assert.ok(Object.keys(s.data[TB]).some(k => k.startsWith('backups/pre-seed/')), 'Vorab-Sicherung');
  assert.ok(!Object.keys(s.data[LS]).some(k => k.startsWith('ce/')), 'keine Objekte in LIVE angelegt');
});

await t('Speicheranzeige: Objekte und Backups gemessen, Aufträge gezählt und als geschätzt gekennzeichnet; Sicherung „Vor Speicherumstellung“ geschützt', async () => {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1', 'k2']); s.getStore('joga-lab-test').set('job/x1', '{}');
  const b = await (await bk(s, PREVIEW, c, 'action=create&kind=pre-migration', { method: 'POST' })).json(); assert.ok(b.key.startsWith('backups/pre-migration/'));
  const z = await (await ceReq(s, PREVIEW, c, 'action=sizes')).json(); assert.equal(z.measured.objects.count, 2); assert.ok(z.measured.objects.bytes > 0); assert.equal(z.measured.backups.count, 1); assert.ok(z.measured.backups.bytes > 0);
  assert.equal(z.measured.jobs.count, 1); assert.equal(z.measured.jobs.bytes, null); assert.equal(z.estimated, undefined);
  const it = (await (await bk(s, PREVIEW, c, 'action=list')).json()).backups[0]; assert.equal(it.deletable, false, 'nicht löschbar');
  assert.equal((await bk(s, PREVIEW, c, 'key=' + encodeURIComponent(b.key), { method: 'DELETE', headers: ADM })).status, 403);
});

// ---------- S1-Korrektur: Netlify Blobs ohne starke Konsistenz liefert list()/getMetadata() aus einem Zwischenspeicher (bis 60 s alt) ----------
// Attrappe mit derselben Aufrufform wie @netlify/blobs getStore(name | { name, consistency }): ohne 'strong' sehen list() und getMetadata()
// den Stand beim ersten Zugriff (eingefroren), mit 'strong' den aktuellen. Genau so trat der Fehler in der echten TEST-Umgebung auf.
function eventualBlobs() {
  const base = mem(), frozen = {}; const calls = [];
  const blobStore = (arg) => { const name = typeof arg === 'string' ? arg : arg.name, strong = typeof arg === 'object' && arg.consistency === 'strong'; calls.push(name + (strong ? ':strong' : ':eventual'));
    const st = base.getStore(name); if (strong) return st;
    const snap = () => (frozen[name] = frozen[name] || { keys: Object.keys(base.data[name] || {}), data: { ...(base.data[name] || {}) }, meta: JSON.parse(JSON.stringify(base.meta[name] || {})) });
    const strongCall = (o) => o && o.consistency === 'strong';
    return { ...st, list: async ({ prefix = '' } = {}) => ({ blobs: snap().keys.filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: snap().meta[k].etag })), directories: [] }),
      getMetadata: async (k, o) => strongCall(o) ? st.getMetadata(k) : (snap().meta[k] ? { ...snap().meta[k] } : null),
      get: async (k, o) => strongCall(o) ? st.get(k) : (k in snap().data ? snap().data[k] : null),
      getWithMetadata: async (k, o) => strongCall(o) ? st.getWithMetadata(k) : (k in snap().data ? { data: snap().data[k], ...snap().meta[k] } : null) }; };
  return { blobStore, base, calls };
}
await t('Korrektur: Attrappe bildet den Fehler nach (ohne starke Konsistenz meldet die Liste 0 statt 2 Objekte)', async () => {
  const e = eventualBlobs(); const st = e.blobStore('joga-content-test'); await st.list({ prefix: 'ce/' });
  await putConcept(e.blobStore({ name: 'joga-content-test', consistency: 'strong' }), { id: 'k1', raw: JSON.stringify(conc('k1')), base: 'none', wid: 'w-ev0001', now: clockT });
  await putConcept(e.blobStore({ name: 'joga-content-test', consistency: 'strong' }), { id: 'k2', raw: JSON.stringify(conc('k2')), base: 'none', wid: 'w-ev0002', now: clockT });
  assert.equal((await st.list({ prefix: 'ce/' })).blobs.length, 0, 'veraltete Liste');
});
await t('Korrektur: Daten-Stores (Dokument, Objekte, Sperre, Protokoll) werden stark konsistent geöffnet; Liste/Größen/Status sofort aktuell', async () => {
  const e = eventualBlobs(); const f = storeFactory(e.blobStore);
  for (const n of ['joga-content', 'joga-content-test', 'joga-backups', 'joga-backups-test']) { f(n); assert.ok(e.calls.pop().endsWith(':strong'), n); }
  const c = ctx(); const H2 = makeCeHandler(f, { now });
  const req = (q, init = {}) => H2(new Request(PREVIEW + 'ce?' + q, { ...init, headers: { ...H, ...(init.headers || {}) } }), c);
  assert.equal((await (await req('action=list')).json()).count, 0); // Erstzugriff (würde ohne Korrektur einfrieren)
  for (const id of ['k1', 'k2']) assert.equal((await req('id=' + id, { method: 'PUT', body: JSON.stringify(conc(id)), headers: { 'x-joga-base-etag': 'none', 'x-joga-wid': 'w-evh' + id } })).status, 200);
  const l = await (await req('action=list')).json(); assert.equal(l.count, 2, 'Liste sofort aktuell'); assert.equal(l.consistency, 'strong');
  assert.equal((await (await req('action=sizes')).json()).measured.objects.count, 2);
  // Sperre wird sofort gesehen (Schreibvorgänge anderer Funktionsaufrufe)
  await acquireLock(f('joga-content-test'), { kind: 'restore', id: 'rev01', now: clockT });
  assert.equal((await req('id=k3', { method: 'PUT', body: JSON.stringify(conc('k3')), headers: { 'x-joga-base-etag': 'none', 'x-joga-wid': 'w-evk3' } })).status, 423);
});
await t('Korrektur: Wiederherstellung und Backup sehen ein gerade geschriebenes Objekt (Ausschluss bzw. Erfassung vollständig)', async () => {
  const e = eventualBlobs(); const f = storeFactory(e.blobStore); const c = ctx(); const s = { getStore: f };
  const ds = f('joga-content-test'); await ds.list({ prefix: 'ce/' });
  const refs = {}; for (const id of ['k1', 'k2']) { const r = await putConcept(ds, { id, raw: JSON.stringify(conc(id)), base: 'none', wid: 'w-rst-' + id, now: clockT }); assert.ok(r.meta, JSON.stringify(r)); refs[id] = { rev: 1, sha: r.meta.sha }; }
  await ds.set('state.json', JSON.stringify(docObj(refs)), { metadata: { rev: 3 } });
  const b = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.ok(b.complete); assert.equal(b.objects, 2);
  await putConcept(ds, { id: 'k9', raw: JSON.stringify(conc('k9')), base: 'none', wid: 'w-rst-k9', now: clockT }); // neu, ohne Verweis
  const b2 = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.equal(b2.objects, 3, 'Backup erfasst das neue Objekt');
  const g = await getDoc(s, PREVIEW, c); const r = await (await bk(s, PREVIEW, c, 'action=restore&key=' + encodeURIComponent(b.key), { method: 'POST', headers: { ...ADM, 'x-joga-base-etag': g.etag } })).json();
  assert.deepEqual(r.excluded, ['k9'], 'nicht enthaltenes Objekt sofort erkannt und ausgeschlossen');
  assert.equal(e.base.meta['joga-content-test']['ce/k9.json'].metadata.state, 'excluded');
});

await t('Korrektur: Sperre auch für einen Store ohne starke Konsistenz sofort sichtbar (Sperre/Protokoll werden je Aufruf stark gelesen)', async () => {
  const e = eventualBlobs(); const weak = e.blobStore('joga-content-test'); await weak.get('lock.json'); // Zwischenspeicher „vor der Sperre“
  await acquireLock(e.blobStore({ name: 'joga-content-test', consistency: 'strong' }), { kind: 'restore', id: 'rlate1', now: clockT });
  assert.equal(await weak.get('lock.json'), null, 'Attrappe: normaler Lesezugriff sieht die Sperre noch nicht');
  const g = await (await import('../netlify/lib/ce-store.mjs')).writeGuard(weak, clockT); assert.ok(g && g.code === 'locked-restore', 'Schreibschutz greift trotzdem');
});
await t('Objekt vorhanden, aber Liste liefert keine Metadaten (unvollständig): als unvollständig gemeldet; Backup inkonsistent; Wiederherstellung startet nicht; nichts geändert', async () => {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1', 'k2']);
  const real = s.getStore; const broken = (name, o) => { const st = real(name, o); return name === TS ? { ...st, getMetadata: async (k, x) => (k === 'ce/k2.json' ? null : st.getMetadata(k, x)) } : st; };
  const sb = { getStore: broken };
  const l = await (await ceReq(sb, PREVIEW, c, 'action=list')).json(); assert.equal(l.complete, false); assert.equal(l.unreadable, 1);
  const snap = await snapshot(broken(TS)); assert.equal(snap.complete, false); assert.ok(/unvollständig/.test(snap.reason));
  const b = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.ok(b.complete);
  const before = JSON.stringify(s.data[TS]); const g = await getDoc(s, PREVIEW, c);
  const r = await B(sb)(new Request(PREVIEW + 'backup?action=restore&key=' + encodeURIComponent(b.key), { method: 'POST', headers: { ...H, ...ADM, 'x-joga-base-etag': g.etag } }), c);
  const j = await r.json(); assert.equal(r.status, 503, JSON.stringify(j)); assert.equal(j.code, 'list-incomplete');
  const after = JSON.parse(JSON.stringify(s.data[TS])); delete after['lock.json']; const bef = JSON.parse(before);
  assert.deepEqual(Object.keys(after).filter(k => !k.startsWith('staging/')).sort(), Object.keys(bef).sort()); ['ce/k1.json', 'ce/k2.json', 'state.json'].forEach(k => assert.equal(after[k], bef[k]));
  assert.ok(!s.data[TS]['lock.json'], 'Sperre freigegeben');
});
await t('Fehlgeschlagener Listenabruf: Liste 502 (kein leeres Ergebnis); Wiederherstellung bricht ohne Änderung ab; Backup nicht als vollständig gemeldet', async () => {
  const s = mem(), c = ctx(); await seedObjects(s, ['k1']);
  const b = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json();
  const real = s.getStore; const broken = (name, o) => { const st = real(name, o); return name === TS ? { ...st, list: async () => { throw new Error('502 vom Blob-Dienst'); } } : st; };
  const sb = { getStore: broken };
  const l = await ceReq(sb, PREVIEW, c, 'action=list'); assert.equal(l.status, 502);
  const before = s.data[TS]['state.json'], k1 = s.data[TS]['ce/k1.json']; const g = await getDoc(s, PREVIEW, c);
  const r = await B(sb)(new Request(PREVIEW + 'backup?action=restore&key=' + encodeURIComponent(b.key), { method: 'POST', headers: { ...H, ...ADM, 'x-joga-base-etag': g.etag } }), c);
  assert.ok(r.status >= 500); assert.equal(s.data[TS]['state.json'], before); assert.equal(s.data[TS]['ce/k1.json'], k1); assert.ok(!s.data[TS]['lock.json']);
  const cb = await B(sb)(new Request(PREVIEW + 'backup?action=create', { method: 'POST', headers: H }), c); const cj = await cb.json();
  assert.ok(!(cj.ok && cj.complete), 'kein vollständiges Backup auf fehlgeschlagener Liste: ' + JSON.stringify(cj).slice(0, 120));
});
await t('Paralleler Schreibvorgang während der Wiederherstellung (nach der Vorab-Sicherung): erkannt, 409, zurückgenommen, die neue Fassung bleibt erhalten', async () => {
  const { s, c, b } = await v2Setup(); let late = null;
  // Nachzügler: Schreibvorgang, der die Sperrprüfung vor dem Setzen der Sperre passiert hat, landet erst in der Zwischenablage-Phase
  const fail = async (phase, key) => { if (phase === 'stage' && !late) { late = 1; const st = s.getStore(TS); const m = s.meta[TS]['ce/k2.json'];
    await putConcept(st, { id: 'k2', raw: JSON.stringify(conc('k2', { nachzuegler: 1 })), base: m.etag, wid: 'w-late-k2', now: clockT }); } };
  const r = await restore(s, c, b.key, {}, { fail: (p, k) => { if (p === 'stage' && !late) { late = 1; s.data[TS]['ce/k2.json'] = JSON.stringify(conc('k2', { nachzuegler: 1 })); s.meta[TS]['ce/k2.json'].etag = '"nachzuegler"'; } } });
  const j = await r.json(); assert.equal(r.status, 409, JSON.stringify(j)); assert.equal(j.code, 'conflict');
  assert.ok(/nachzuegler/.test(s.data[TS]['ce/k2.json']), 'nicht überschrieben'); assert.ok(!s.data[TS][LOCK_KEY]); void fail;
});
await t('Neues Objekt während der Wiederherstellung angelegt: nicht stillschweigend ausgeschlossen, sondern 409 und Rücknahme', async () => {
  const { s, c, b } = await v2Setup(); let made = false;
  const r = await restore(s, c, b.key, {}, { fail: (p) => { if (p === 'doc' && !made) { made = true; s.data[TS]['ce/k8.json'] = JSON.stringify(conc('k8')); s.meta[TS]['ce/k8.json'] = { etag: '"neu8"', metadata: { id: 'k8', rev: 1, state: 'active', wid: 'w-neu-k8' } }; } } });
  const j = await r.json(); assert.equal(r.status, 409, JSON.stringify(j)); assert.equal(s.meta[TS]['ce/k8.json'].metadata.state, 'active', 'neues Objekt aktiv geblieben');
  assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'active', 'nichts ausgeschlossen (zurückgenommen)'); assert.ok(!s.data[TS][LOCK_KEY]);
});
await t('Schreibvorgang läuft beim Setzen der Sperre noch: kommt im Wartefenster an, ist in der Vorab-Sicherung enthalten, nichts geht verloren', async () => {
  const { s, c, b } = await v2Setup(); const st = s.getStore(TS); const origSet = st.set; let fired = false;
  // Sobald die Sperre gesetzt ist, landet ein zuvor zugelassener Schreibvorgang (Sperrprüfung bereits passiert) 100 ms später
  s.fail[TS] = (k) => { if (k === 'lock.json' && !fired) { fired = true; setTimeout(() => { putConcept(st, { id: 'k2', raw: JSON.stringify(conc('k2', { inflight: 1 })), base: s.meta[TS]['ce/k2.json'].etag, wid: 'w-inflight-1', now: clockT }); }, 100); } return false; };
  const r = await restore(s, c, b.key, {}, { settleMs: 600 }); const j = await r.json(); s.fail[TS] = null; void origSet;
  assert.equal(r.status, 200, JSON.stringify(j)); const pre = JSON.parse(s.data[TB][j.preRestore]);
  assert.ok(/inflight/.test(pre.objects['ce/k2.json'].raw), 'Nachzügler in der Vorab-Sicherung enthalten (verlustfrei wiederherstellbar)');
});
await t('Ausgeschlossene Objekte: Wiederherstellung einer Sicherung ohne sie lässt sie ausgeschlossen; weder Speichern noch Markieren reaktiviert', async () => {
  const { s, c, b } = await v2Setup(); assert.equal((await restore(s, c, b.key)).status, 200); assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'excluded');
  const b2 = await (await bk(s, PREVIEW, c, 'action=create', { method: 'POST' })).json(); assert.equal((await restore(s, c, b2.key)).status, 200);
  assert.equal(s.meta[TS]['ce/k3.json'].metadata.state, 'excluded', 'bleibt ausgeschlossen');
  const m = s.meta[TS]['ce/k3.json']; assert.equal((await putObj(s, c, 'k3', conc('k3', { x: 1 }), m.etag, 'w-react-01')).status, 409);
  assert.equal((await ceReq(s, PREVIEW, c, 'action=mark&id=k3', { method: 'POST', body: '{"state":"active"}', headers: { 'x-joga-base-etag': m.etag, 'x-joga-wid': 'w-react-02' } })).status, 409);
});
await t('Schutz gegen ältere Deploys: neue Schreibvorgänge tragen die Schreiberkennung; ein Schreibvorgang ohne sie wird beim Laden als „alt“ gemeldet', async () => {
  const s = mem(), c = ctx(); const refs = await seedObjects(s, ['k1']); let g = await D(s)(new Request(PREVIEW + 'data', { headers: H }), c);
  assert.equal(g.headers.get('x-joga-writer'), 'alt', 'ohne Kennung (wie ein älterer Deploy)');
  const p = await putDoc(s, PREVIEW, c, JSON.stringify(docObj(refs)), g.headers.get('x-joga-etag'), 4); assert.equal(p.status, 200);
  g = await D(s)(new Request(PREVIEW + 'data', { headers: H }), c); assert.equal(g.headers.get('x-joga-writer'), 's1');
  // Älterer Deploy schreibt direkt (seine Function kennt weder Sperre noch Kennung) – Kennung verschwindet
  await s.getStore(TS).set('state.json', JSON.stringify({ ...docObj(refs), labConcepts: [conc('alt1')] }), { metadata: { rev: 9 } });
  g = await D(s)(new Request(PREVIEW + 'data', { headers: H }), c); assert.equal(g.headers.get('x-joga-writer'), 'alt');
});

await t('LIVE-Aktivierung vorbereitet: Umstellung des LIVE-Dokuments nur mit Freigabe; ein bereits umgestelltes Dokument bleibt speicherbar; Status meldet die Freigabe', async () => {
  const s = mem(), c = ctx(true); delete process.env.CE_OBJECTS_LIVE;
  await s.getStore(LS).set('state.json', JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1' }], labConceptIndex: [] }), { metadata: { rev: 1 } });
  let g = await getDoc(s, LIVE, c); const objDoc = JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1' }], labConceptIndex: [], ceStore: { mode: 'objects' }, labConceptRefs: {} });
  const r1 = await putDoc(s, LIVE, c, objDoc, g.etag, 2); assert.equal(r1.status, 403); assert.equal((await r1.json()).code, 'live-disabled'); assert.ok(!/objects/.test(s.data[LS]['state.json']), 'LIVE unverändert');
  assert.equal((await putDoc(s, LIVE, c, JSON.stringify({ v: 1, reels: [], content: [{ id: 'p2' }] }), g.etag, 2)).status, 200, 'normales Speichern in LIVE unverändert möglich');
  assert.equal((await (await ceReq(s, LIVE, c, 'action=status')).json()).liveObjects, false);
  // Mit Freigabe
  g = await getDoc(s, LIVE, c); const on = (req) => makeHandler(s.getStore, { now, liveObjects: true })(req, c);
  const r2 = await on(new Request(LIVE + 'data', { method: 'PUT', body: objDoc, headers: { ...H, 'x-joga-base-etag': g.etag, 'x-joga-rev': '3' } })); assert.equal(r2.status, 200);
  assert.equal((await (await ceReq(s, LIVE, c, 'action=status', {}, { liveObjects: true })).json()).liveObjects, true);
  // Freigabe wieder entfernt (Rückweg-Reihenfolge verletzt): umgestelltes Dokument bleibt speicherbar, Rückweg (eingebettet) ebenfalls
  g = await getDoc(s, LIVE, c); assert.equal((await putDoc(s, LIVE, c, objDoc, g.etag, 4)).status, 200);
  g = await getDoc(s, LIVE, c); assert.equal((await putDoc(s, LIVE, c, JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1' }], ceStore: { mode: 'embedded' } }), g.etag, 5)).status, 200);
  // TEST unberührt von der Regel
  const t2 = mem(); await seedObjects(t2, ['k1']); const gt = await getDoc(t2, PREVIEW, ctx()); assert.equal((await putDoc(t2, PREVIEW, ctx(), t2.data[TS]['state.json'], gt.etag, 4)).status, 200);
});

await t('LIVE ohne Freigabe: Objekt-Schreiben gesperrt, solange LIVE nicht im Objektmodus ist; bereits umgestelltes LIVE bleibt voll bearbeitbar; Sperren gelten weiter', async () => {
  const s = mem(), c = ctx(true); delete process.env.CE_OBJECTS_LIVE;
  // Vor der Umstellung (LIVE eingebettet): gesperrt
  await s.getStore(LS).set('state.json', JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1' }] }), { metadata: { rev: 1 } });
  const r0 = await putObj(s, c, 'k1', conc('k1'), 'none', 'w-live-a1', LIVE); assert.equal(r0.status, 403); assert.equal((await r0.json()).code, 'live-disabled');
  // Mit Freigabe umgestellt, danach Freigabe entfernt
  assert.equal((await putObj(s, c, 'k1', conc('k1'), 'none', 'w-live-a2', LIVE, { liveObjects: true })).status, 200);
  const refs = { k1: { rev: 1, sha: s.meta[LS]['ce/k1.json'].metadata.sha } }; await s.getStore(LS).set('state.json', JSON.stringify(docObj(refs)), { metadata: { rev: 2 } });
  const e1 = s.meta[LS]['ce/k1.json'].etag;
  const r1 = await putObj(s, c, 'k1', conc('k1', { neu: 1 }), e1, 'w-live-a3', LIVE); assert.equal(r1.status, 200, 'Änderung ohne Schalter möglich');
  assert.equal((await putObj(s, c, 'k2', conc('k2'), 'none', 'w-live-a4', LIVE)).status, 200, 'neues Konzept ohne Schalter möglich');
  const e2 = s.meta[LS]['ce/k2.json'].etag;
  assert.equal((await ceReq(s, LIVE, c, 'action=mark&id=k2', { method: 'POST', body: '{"state":"removed"}', headers: { 'x-joga-base-etag': e2, 'x-joga-wid': 'w-live-a5' } })).status, 200, 'Markieren ohne Schalter möglich');
  // Konflikt- und Authentifizierungsregeln unverändert
  assert.equal((await putObj(s, c, 'k1', conc('k1', { alt: 1 }), e1, 'w-live-a6', LIVE)).status, 409, 'veralteter Basisstand → Konflikt');
  assert.equal((await C(s)(new Request(LIVE + 'ce?id=k1', { method: 'PUT', body: JSON.stringify(conc('k1')), headers: { 'x-joga-pin': 'falsch', 'x-joga-base-etag': 'none', 'x-joga-wid': 'w-live-a7' } }), c)).status, 401, 'ohne gültige PIN abgelehnt');
  // Restore-Sperre gilt weiter
  await acquireLock(s.getStore(LS), { kind: 'restore', id: 'rlive1', now: clockT });
  assert.equal((await putObj(s, c, 'k1', conc('k1', { gesperrt: 1 }), s.meta[LS]['ce/k1.json'].etag, 'w-live-a8', LIVE)).status, 423);
  await s.getStore(LS).delete('lock.json');
  // Rückweg (LIVE wieder eingebettet) → ohne Schalter wieder gesperrt
  await s.getStore(LS).set('state.json', JSON.stringify({ v: 1, reels: [], content: [{ id: 'p1' }], ceStore: { mode: 'embedded' } }), { metadata: { rev: 3 } });
  assert.equal((await putObj(s, c, 'k3', conc('k3'), 'none', 'w-live-a9', LIVE)).status, 403);
});

console.log(pass + ' Speicher-S1-Servertests bestanden');
