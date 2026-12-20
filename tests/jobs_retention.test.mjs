// S2a: Aufbewahrung der KI-Aufträge – nur lesender Probelauf. Reine Klassifizierung (Matrix, Fristgrenzen, Zweifelsfälle) und
// Probelauf über den echten /api/ce-Handler gegen einen Speicher im Arbeitsspeicher mit künstlichen Zeitangaben.
// Prüft ausdrücklich: keine Schreibzugriffe, strikte Trennung TEST/LIVE. Keine KI-Aufrufe.
import assert from 'node:assert/strict';
import { makeCeHandler } from '../netlify/functions/ce.mjs';
import { putConcept } from '../netlify/lib/ce-store.mjs';
import { classifyJob, jobIdTime, jobRefsOf, RETENTION } from '../netlify/lib/jobs.mjs';

process.env.APP_PIN = '1234';
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const DAY = 86400000;
const NOW = new Date('2027-06-01T12:00:00Z');
const idAt = (prefix, iso, tail = 'abc1234') => prefix + '-' + Date.parse(iso).toString(36) + '-' + tail;
const fin = (iso, plusMin = 2) => new Date(Date.parse(iso) + plusMin * 60000).toISOString();
const ok = { ok: true, rev: 2, sha: 'x' };
const ref = (o = {}) => ({ conceptId: 'k1', where: 'Stufe Exploration und Auswahl', role: 'aktuell', owner: 'fertig', proof: ok, ...o });
const C = (o) => classifyJob({ conceptsTrusted: true, now: NOW, bytes: 100, ...o });

// ---------- Reine Funktionen ----------
await t('Startzeit aus der Auftrags-ID: gültig, ungültig, Zukunft, Altlast', async () => {
  const id = idAt('ce', '2026-12-14T10:00:00Z'); assert.equal(jobIdTime(id, NOW), Date.parse('2026-12-14T10:00:00Z'));
  assert.equal(jobIdTime('ce-zz-1', NOW), null); assert.equal(jobIdTime('ohne-format', NOW), null); assert.equal(jobIdTime('', NOW), null);
  assert.equal(jobIdTime(idAt('ce', '2027-07-01T00:00:00Z'), NOW), null, 'Zukunft');
  assert.equal(jobIdTime(idAt('ce', '2020-01-01T00:00:00Z'), NOW), null, 'unplausibel alt');
});

await t('Auftragsverweise eines Konzeptlaufs: Stufe, Operation, Fehlversuche mit recovered/abandoned', async () => {
  const r = jobRefsOf({ stages: [{ name: 'Exploration und Auswahl', status: 'fertig', jobId: 'ce-1', failed: [{ jobId: 'ce-0' }] }, { name: 'Andere', status: 'offen' }],
    devs: [{ id: 'cd-a', ops: [{ kind: 'develop', status: 'fertig', jobId: 'cd-2', failed: [{ jobId: 'cd-1', recovered: '2026-12-15' }, { jobId: 'cd-0', abandoned: true }] }] }] });
  assert.deepEqual(r.map(x => [x.jobId, x.role, x.owner, !!x.recovered, !!x.abandoned]), [['ce-1', 'aktuell', 'fertig', false, false], ['ce-0', 'fehlgeschlagen', 'fertig', false, false],
    ['cd-2', 'aktuell', 'fertig', false, false], ['cd-1', 'fehlgeschlagen', 'fertig', true, false], ['cd-0', 'fehlgeschlagen', 'fertig', false, true]]);
  assert.deepEqual(jobRefsOf(null), []); assert.deepEqual(jobRefsOf({ stages: 'kaputt' }), []);
});

await t('Abgeschlossen + Übernahmenachweis: Fristgrenze 90 Tage (89 Tage noch nicht fällig, 90 Tage bereinigungsfähig)', async () => {
  const start = '2027-03-03T11:58:00Z', f = fin(start); // finishedAt 12:00 → genau 90 Tage vor NOW
  assert.equal(Date.parse(f) + 90 * DAY, NOW.getTime());
  const done = { status: 'done', type: 'ceExplore', finishedAt: f, json: {} };
  const a = C({ id: idAt('ce', start), rec: done, refs: [ref()] }); assert.equal(a.category, 'bereinigungsfähig', a.reason); assert.equal(a.dueAt, NOW.toISOString());
  const startB = '2027-03-04T11:58:00Z'; const b = C({ id: idAt('ce', startB), rec: { ...done, finishedAt: fin(startB) }, refs: [ref()] });
  assert.equal(b.category, 'noch nicht fällig'); assert.ok(b.dueAt > NOW.toISOString());
  const c = C({ id: idAt('ce', start), rec: done, refs: [ref()], now: new Date(NOW.getTime() - 1) }); assert.equal(c.category, 'noch nicht fällig', '1 ms vor Fristende');
  assert.equal(RETENTION.doneDays, 90); assert.equal(RETENTION.errorDays, 180);
});

await t('Fehlerfall: Fristgrenze 180 Tage; ohne Rohantwort mit dokumentiertem Fehlversuch bereinigungsfähig', async () => {
  const start = '2026-12-03T11:58:00Z', f = fin(start); assert.equal(Date.parse(f) + 180 * DAY, NOW.getTime());
  const err = { status: 'error', type: 'ceDevelop', stage: 'api', error: 'HTTP 529', finishedAt: f };
  const r = [ref({ role: 'fehlgeschlagen', owner: 'fertig', where: 'Ausarbeitung cd-a · develop' })];
  assert.equal(C({ id: idAt('cd', start), rec: err, refs: r }).category, 'bereinigungsfähig');
  assert.equal(C({ id: idAt('cd', start), rec: err, refs: r, now: new Date(NOW.getTime() - DAY) }).category, 'noch nicht fällig', '179 Tage');
  // 90 Tage reichen für Fehlerfälle nicht
  const s2 = '2027-03-01T00:00:00Z'; assert.equal(C({ id: idAt('cd', s2), rec: { ...err, finishedAt: fin(s2) }, refs: r }).category, 'noch nicht fällig');
});

await t('Fehlerfall mit gespeicherter Rohantwort: geschützt, bis sie verarbeitet ist (recovered) – dann 180 Tage', async () => {
  const start = '2026-10-01T10:00:00Z', err = { status: 'error', type: 'ceDevelop', stage: 'schema', error: 'x', input: { a: 1 }, finishedAt: fin(start) };
  const p = C({ id: idAt('cd', start), rec: err, refs: [ref({ role: 'fehlgeschlagen', owner: 'Fehler' })] }); assert.equal(p.category, 'geschützt'); assert.ok(/Rohantwort/.test(p.reason));
  const also = C({ id: idAt('cd', start), rec: err, refs: [ref({ role: 'fehlgeschlagen', owner: 'Fehler', abandoned: true })] }); assert.equal(also.category, 'geschützt', 'verworfen, aber Rohantwort nie verarbeitet');
  const q = C({ id: idAt('cd', start), rec: err, refs: [ref({ role: 'fehlgeschlagen', owner: 'fertig', recovered: true })] }); assert.equal(q.category, 'bereinigungsfähig', q.reason);
});

await t('Zweifelsfälle bleiben immer geschützt', async () => {
  const start = '2026-09-01T10:00:00Z', id = idAt('ce', start), done = { status: 'done', type: 'ceExplore', finishedAt: fin(start), json: {} };
  const cases = [
    ['läuft', { rec: { status: 'running', type: 'ceExplore', startedAt: start }, refs: [ref({ owner: 'läuft' })] }, /running/],
    ['unbekannter Status', { rec: { ...done, status: 'pending' }, refs: [ref()] }, /Unbekannter Status/],
    ['Typ fehlt', { rec: { status: 'done', finishedAt: done.finishedAt }, refs: [ref()] }, /Typ unbekannt/],
    ['Präfix/Typ widersprüchlich', { rec: { ...done, type: 'labIdee' }, refs: [ref()] }, /Widerspruch/],
    ['finishedAt fehlt', { rec: { status: 'done', type: 'ceExplore', json: {} }, refs: [ref()] }, /Abschlusszeit/],
    ['finishedAt ungültig', { rec: { ...done, finishedAt: 'gestern' }, refs: [ref()] }, /Abschlusszeit/],
    ['finishedAt passt nicht zur ID', { rec: { ...done, finishedAt: '2026-06-01T00:00:00Z' }, refs: [ref()] }, /widersprüchlich/],
    ['Konzepte nicht prüfbar', { rec: done, refs: [ref()], conceptsTrusted: false }, /nicht vollständig prüfbar/],
    ['verwaist', { rec: done, refs: [] }, /verwaist/],
    ['Nachweis ungültig', { rec: done, refs: [ref({ proof: { ok: false, reason: 'Revision/Prüfsumme weichen vom Dokumentverweis ab' } })] }, /nachweis ungültig/i],
    ['Nachweis fehlt', { rec: done, refs: [ref({ proof: null })] }, /nachweis ungültig/i],
    ['Stufe nicht fertig', { rec: done, refs: [ref({ owner: 'ungültig' })] }, /nicht eindeutig/],
    ['zusätzlich als Fehlversuch geführt', { rec: done, refs: [ref(), ref({ role: 'fehlgeschlagen', abandoned: true })] }, /nicht eindeutig/],
    ['zweites Konzept läuft', { rec: done, refs: [ref(), ref({ conceptId: 'k2', owner: 'läuft' })] }, /läuft/],
    ['bereits bereinigt', { rec: { ...done, purged: { at: 'x' } }, refs: [ref()] }, /Bereits bereinigt/],
    ['nicht lesbar', { rec: null, readError: 'kein gültiges JSON', refs: [ref()] }, /nicht lesbar/],
    ['kein Datensatz', { rec: null, refs: [ref()] }, /Kein gültiger/],
    ['Fehler ohne dokumentierten Fehlversuch', { rec: { status: 'error', type: 'ceExplore', stage: 'api', finishedAt: done.finishedAt }, refs: [ref({ owner: 'Fehler' })] }, /ohne dokumentierten/],
    ['Fehler, Operation noch offen', { rec: { status: 'error', type: 'ceExplore', stage: 'api', finishedAt: done.finishedAt }, refs: [ref({ role: 'fehlgeschlagen', owner: 'Fehler' }), ref({ owner: 'Fehler' })] }, /nicht abgeschlossen/],
  ];
  for (const [name, o, re] of cases) { const r = C({ id, ...o }); assert.equal(r.category, 'geschützt', name + ': ' + r.reason); assert.ok(re.test(r.reason), name + ': ' + r.reason); }
  // ungültige ID-Zeit
  assert.equal(C({ id: 'ce-zz-1', rec: done, refs: [ref()] }).category, 'geschützt');
});

await t('Movement-Aufträge werden nur erfasst, nie bereinigungsfähig', async () => {
  const start = '2026-01-01T10:00:00Z', r = C({ id: idAt('lab', start), rec: { status: 'done', type: 'labIdee', finishedAt: fin(start), json: {} } });
  assert.equal(r.category, 'movement'); assert.equal(r.kind, 'movement');
  assert.equal(C({ id: idAt('lab', start), rec: { status: 'error', type: 'labSequenz', finishedAt: fin(start) } }).category, 'movement');
});

// ---------- Probelauf über den echten Handler ----------
function mem() {
  const data = {}, meta = {}, writes = []; let n = 0;
  const getStore = (name) => { const nm = typeof name === 'object' ? name.name : name; data[nm] = data[nm] || {}; meta[nm] = meta[nm] || {};
    const put = (k, v, o = {}) => { if (o.onlyIfNew && k in data[nm]) return { modified: false }; if (o.onlyIfMatch && (!(k in data[nm]) || meta[nm][k].etag !== o.onlyIfMatch)) return { modified: false };
      writes.push(nm + ':' + k); data[nm][k] = v; meta[nm][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[nm][k].etag }; };
    return { get: async (k) => (k in data[nm] ? data[nm][k] : null), getWithMetadata: async (k) => (k in data[nm] ? { data: data[nm][k], ...meta[nm][k] } : null),
      getMetadata: async (k) => (k in data[nm] ? { ...meta[nm][k] } : null), set: async (k, v, o) => put(k, v, o), setJSON: async (k, v, o) => put(k, JSON.stringify(v), o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[nm]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[nm][k].etag })), directories: [] }),
      delete: async (k) => { writes.push(nm + ':DEL:' + k); delete data[nm][k]; } }; };
  return { getStore, data, writes };
}
const PREVIEW = 'https://deploy-preview-60--joga-content.netlify.app/api/', LIVE = 'https://joga-content.netlify.app/api/';
let ipN = 0; const ctx = (prod) => ({ deploy: { context: prod ? 'production' : 'deploy-preview', published: !!prod }, ip: '10.9.0.' + (++ipN % 250) });
const run = async (s, url, c) => { const r = await makeCeHandler(s.getStore, { now: () => NOW })(new Request(url + 'ce?action=jobs', { headers: { 'x-joga-pin': '1234' } }), c); return { status: r.status, body: await r.json() }; };

// Bestand: Konzept k1 (fertig, Auftrag alt), k2 (fertig, Auftrag jung), k3 (Verweis im Dokument manipuliert), dazu Fehlerfälle, verwaister Auftrag, Movement
async function seed(s, env = 'test', { embedded = false, tamper = true } = {}) {
  const sfx = env === 'test' ? '-test' : '', data = s.getStore('joga-content' + sfx), lab = s.getStore('joga-lab' + sfx);
  const old = '2027-01-10T09:00:00Z', young = '2027-05-20T09:00:00Z', older = '2026-11-01T09:00:00Z';
  const J = { done: idAt('ce', old, 'aaa0001'), young: idAt('ce', young, 'aaa0002'), tamp: idAt('ce', old, 'aaa0003'), err: idAt('cd', older, 'bbb0001'), raw: idAt('cd', older, 'bbb0002'),
    orphan: idAt('ce', old, 'ccc0001'), run: idAt('ce', young, 'ddd0001'), mv: idAt('lab', older, 'eee0001') };
  const conc = (id, stages, devs = []) => ({ id, created: '2027-01-10', kind: 'concept', status: 'fertig', stages, devs });
  const recs = {
    k1: conc('k1', [{ name: 'Exploration und Auswahl', status: 'fertig', jobId: J.done }], [{ id: 'cd-x', ops: [{ kind: 'develop', status: 'fertig', jobId: 'cd-neu-1', failed: [{ jobId: J.err }, { jobId: J.raw }] }] }]),
    k2: conc('k2', [{ name: 'Exploration und Auswahl', status: 'fertig', jobId: J.young }]),
    k3: conc('k3', [{ name: 'Exploration und Auswahl', status: 'fertig', jobId: J.tamp }]),
    k4: conc('k4', [{ name: 'Exploration und Auswahl', status: 'läuft', jobId: J.run }]) };
  const refs = {};
  for (const [id, r] of Object.entries(recs)) { const raw = JSON.stringify(r); const p = await putConcept(data, { id, raw, base: 'none', wid: 'seed-' + id, now: NOW }); refs[id] = { rev: p.meta.rev, sha: p.meta.sha }; }
  if (tamper) refs.k3 = { ...refs.k3, rev: refs.k3.rev + 1 };
  const doc = embedded ? { v: 1, labConcepts: Object.values(recs) } : { v: 1, ceStore: { mode: 'objects' }, labConceptRefs: refs };
  await data.set('state.json', JSON.stringify(doc));
  const put = (id, rec) => lab.set('job/' + id, JSON.stringify(rec));
  await put(J.done, { status: 'done', type: 'ceExplore', finishedAt: fin(old), json: { ideas: [1, 2, 3] }, usage: { input_tokens: 9 } });
  await put(J.young, { status: 'done', type: 'ceExplore', finishedAt: fin(young), json: {} });
  await put(J.tamp, { status: 'done', type: 'ceExplore', finishedAt: fin(old), json: {} });
  await put(J.err, { status: 'error', type: 'ceDevelop', stage: 'api', error: 'HTTP 529', finishedAt: fin(older) });
  await put(J.raw, { status: 'error', type: 'ceDevelop', stage: 'schema', error: 'x', input: { a: 1 }, finishedAt: fin(older) });
  await put(J.orphan, { status: 'done', type: 'ceExplore', finishedAt: fin(old), json: {} });
  await put(J.run, { status: 'running', type: 'ceExplore', startedAt: young });
  await put(J.mv, { status: 'done', type: 'labIdee', finishedAt: fin(older), json: {} });
  await lab.set('job/kaputt-1', '{nicht json');
  return J;
}
const cat = (b, id) => (b.jobs.find(j => j.id === id) || {}).category;

await t('Probelauf TEST: bereinigungsfähig, noch nicht fällig, geschützt, Movement – Größen gemessen, Nachweis geprüft', async () => {
  const s = mem(), J = await seed(s, 'test'); const w0 = s.writes.length;
  const { status, body } = await run(s, PREVIEW, ctx());
  assert.equal(status, 200); assert.equal(body.env, 'test'); assert.equal(body.dryRun, true); assert.equal(body.trusted, true);
  assert.equal(cat(body, J.done), 'bereinigungsfähig'); assert.equal(cat(body, J.err), 'bereinigungsfähig', 'Fehler ohne Rohantwort, 212 Tage');
  assert.equal(cat(body, J.young), 'noch nicht fällig'); assert.equal(cat(body, J.tamp), 'geschützt'); assert.ok(/Dokumentverweis/.test(body.jobs.find(j => j.id === J.tamp).reason));
  assert.equal(cat(body, J.raw), 'geschützt'); assert.equal(cat(body, J.orphan), 'geschützt'); assert.equal(cat(body, J.run), 'geschützt');
  assert.equal(cat(body, J.mv), 'movement'); assert.equal(cat(body, 'kaputt-1'), 'geschützt');
  const d = body.jobs.find(j => j.id === J.done); assert.equal(d.refs[0].conceptId, 'k1'); assert.equal(d.refs[0].proof.ok, true); assert.ok(d.refs[0].proof.sha && d.refs[0].proof.rev === 1);
  const real = Object.entries(s.data['joga-lab-test']).reduce((n, [, v]) => n + Buffer.byteLength(v), 0); assert.equal(body.total.bytes, real, 'Größe gemessen, nicht geschätzt'); assert.equal(body.total.count, 9);
  assert.equal(body.summary['bereinigungsfähig'].count, 2); assert.equal(body.summary.movement.count, 1);
  assert.ok(body.notes.some(n => /500 Einträge/.test(n)));
  assert.equal(s.writes.length, w0, 'Probelauf schreibt nichts');
});

await t('TEST und LIVE strikt getrennt: jeder Probelauf sieht nur seine Umgebung', async () => {
  const s = mem(); const JT = await seed(s, 'test'); const lab = s.getStore('joga-lab'); await lab.set('job/' + idAt('lab', '2026-12-02T11:11:00Z', 'live001'), JSON.stringify({ status: 'done', type: 'labIdee', finishedAt: '2026-12-02T11:12:00Z' }));
  const w0 = s.writes.length;
  const live = (await run(s, LIVE, ctx(true))).body, test = (await run(s, PREVIEW, ctx())).body;
  assert.equal(live.env, 'live'); assert.equal(live.total.count, 1); assert.equal(live.summary.movement.count, 1); assert.ok(!live.jobs.some(j => j.id === JT.done));
  assert.equal(test.env, 'test'); assert.ok(!test.jobs.some(j => j.id.endsWith('live001')));
  assert.equal(live.concepts.mode, 'unbekannt', 'LIVE hat hier kein Dokument'); assert.equal(s.writes.length, w0);
});

await t('Eingebettete Speicherung oder unvollständige Objektliste: alle Content-Aufträge geschützt', async () => {
  const s = mem(), J = await seed(s, 'test', { embedded: true }); const b = (await run(s, PREVIEW, ctx())).body;
  assert.equal(b.concepts.mode, 'eingebettet'); assert.equal(b.trusted, false); assert.equal(b.summary['bereinigungsfähig'].count, 0); assert.equal(b.summary['noch nicht fällig'].count, 0);
  assert.ok(/nicht vollständig prüfbar/.test(b.jobs.find(j => j.id === J.done).reason));
  // Objekt mit nicht lesbaren Metadaten → Liste unvollständig → nichts bereinigungsfähig
  const s2 = mem(); const J2 = await seed(s2, 'test'); const st = s2.getStore('joga-content-test'); const gm = st.getMetadata; st.getMetadata = async (k) => (k === 'ce/k2.json' ? null : gm(k));
  const orig = s2.getStore; s2.getStore = (n) => (n === 'joga-content-test' ? st : orig(n));
  const b2 = (await run(s2, PREVIEW, ctx())).body; assert.equal(b2.concepts.complete, false); assert.equal(b2.summary['bereinigungsfähig'].count, 0); assert.equal(cat(b2, J2.done), 'geschützt');
});

await t('Objektinhalt verändert (Prüfsumme passt nicht zu Metadaten): Nachweis ungültig', async () => {
  const s = mem(), J = await seed(s, 'test', { tamper: false }); const k = 'ce/k1.json'; const d = s.data['joga-content-test'];
  d[k] = d[k].replace('"fertig"', '"fertig" '); // Inhalt geändert, Metadaten unverändert
  const b = (await run(s, PREVIEW, ctx())).body; const j = b.jobs.find(x => x.id === J.done); assert.equal(j.category, 'geschützt'); assert.ok(/Prüfsumme des Inhalts/.test(j.reason), j.reason);
  assert.ok(j.refs[0].proof.ok === false);
});

await t('Ohne PIN kein Probelauf; Schreibmethoden auf action=jobs nicht vorhanden', async () => {
  const s = mem(); await seed(s, 'test');
  const r = await makeCeHandler(s.getStore, { now: () => NOW })(new Request(PREVIEW + 'ce?action=jobs'), ctx()); assert.equal(r.status, 401);
  const w0 = s.writes.length; const p = await makeCeHandler(s.getStore, { now: () => NOW })(new Request(PREVIEW + 'ce?action=jobs', { method: 'POST', headers: { 'x-joga-pin': '1234' }, body: '{}' }), ctx());
  assert.equal(p.status, 400); assert.equal(s.writes.length, w0);
});

console.log(pass + ' Tests bestanden');
