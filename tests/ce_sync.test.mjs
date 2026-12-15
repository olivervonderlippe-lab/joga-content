// Speicherarchitektur S1 (Browser-Logik): Zwei-Schritt-Speichern (Objekt → Verweis im Dokument), lokale Zwischenablage erst nach
// vollständiger Bestätigung bereinigt, Verbindungsabbruch/Neuladen/verlorene Antwort ohne Doppelungen, Konflikte, Index-Reparatur
// (inkl. ausgeschlossener Objekte), Aufbewahrung 100, Umstellung mit Verifikation, Rückweg, Export, Kreativgedächtnis unverändert.
// Läuft gegen den echten Server-Handler (/api/ce) mit Speicher-Attrappe. Keine KI-Aufrufe.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm';
import { makeCeHandler } from '../netlify/functions/ce.mjs';
import { sha256 as nodeSha } from '../netlify/lib/ce-store.mjs';

process.env.APP_PIN = '1234';
let pass = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok ', n); } catch (e) { console.error('FEHLER ', n); throw e; } };
const ctx = { console, TextEncoder, crypto: globalThis.crypto, setTimeout, clearTimeout, Date }; vm.createContext(ctx);
vm.runInContext(['src/lab_lib.js', 'src/lab_core.js', 'src/lab_engine.js', 'src/lab_insights.js', 'src/content_engine.js', 'src/ce_sync.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';this.CE=CE;this.CS=CS;', ctx);
const { CE, CS } = ctx;
const J = (x) => JSON.parse(JSON.stringify(x));
const wait = (ms = 5) => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t0 = Date.now(); while (!(await f())) { if (Date.now() - t0 > ms) throw new Error('Zeitüberschreitung'); await wait(10); } };

function mem() {
  const data = {}, meta = {}; let n = 0;
  const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
    const put = (k, v, o = {}) => { const has = k in data[name]; if (o.onlyIfNew && has) return { modified: false }; if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
      data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
    return { get: async (k) => (k in data[name] ? data[name][k] : null), getWithMetadata: async (k) => (k in data[name] ? { data: data[name][k], ...meta[name][k] } : null),
      getMetadata: async (k) => (k in data[name] ? { ...meta[name][k] } : null), set: async (k, v, o) => put(k, v, o),
      list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
      delete: async (k) => { delete data[name][k]; delete meta[name][k]; } }; };
  return { getStore, data, meta };
}
let clock = Date.parse('2026-12-13T10:00:00Z');
// Ein Browser-Tab: Dokument im Arbeitsspeicher, „Server-Dokument“ gemeinsam, api gegen den echten Handler
function world() {
  const s = mem(), h = makeCeHandler(s.getStore, { now: () => new Date(clock) }), server = { doc: null, etag: 0 }, net = { down: false, loseResponse: 0, calls: [] };
  const api = async (method, query, init = {}) => {
    net.calls.push(method + ' ' + query);
    if (net.down) return { status: 0, data: { error: 'Keine Verbindung' } };
    const r = await h(new Request('https://deploy-preview-49--joga-content.netlify.app/api/ce?' + query, { method, body: init.body, headers: { 'x-joga-pin': '1234', ...(init.headers || {}) } }), { deploy: { context: 'deploy-preview' }, ip: '10.9.9.9' });
    const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) { data = null; }
    if (net.loseResponse > 0 && method === 'PUT') { net.loseResponse--; return { status: 0, data: { error: 'Antwort verloren' } }; }
    return { status: r.status, data, text, headers: { etag: r.headers.get('x-joga-etag') || '', rev: r.headers.get('x-joga-rev') || '0', sha: r.headers.get('x-joga-sha') || '', state: r.headers.get('x-joga-state') || 'active' } };
  };
  return { s, api, server, net, store: () => s.data['joga-content-test'] || {}, meta: () => s.meta['joga-content-test'] || {} };
}
function tab(w, name, pending, initial) {
  let state = J(initial); const sums = [];
  const T = { name, get state() { return state; }, pending };
  const deps = { api: w.api, pending, getState: () => state, update: (fn) => { state = fn(state); T.dirty = true; }, setCache: (fn) => { state = fn(state); }, notify: (x) => sums.push(x),
    now: () => new Date(clock).toISOString(), uid: () => Math.random().toString(36).slice(2, 8), tab: name, client: 'Test ' + name, env: 'test' };
  T.deps = deps; T.mgr = CS.manager(deps); T.sums = sums;
  T.edit = (fn) => { state = fn(state); T.mgr.observe(state); };
  // Dokument speichern (bedingt wie /api/data): im Objektmodus ohne volle Läufe
  T.saveDoc = async (opts = {}) => { if (opts.fail) return false; const body = JSON.stringify(CS.persistView(state));
    if (w.server.etag !== (T.base || 0) && !opts.force) return 'konflikt'; w.server.doc = body; w.server.etag++; T.base = w.server.etag; T.dirty = false; await T.mgr.onDocSaved(state); return true; };
  T.adopt = () => { state = { ...JSON.parse(w.server.doc), labConcepts: (state.labConcepts || []) }; T.base = w.server.etag; };
  return T;
}
const conc = (id, x = {}) => ({ id, created: x.created || '2026-12-0' + (1 + (id.charCodeAt(id.length - 1) % 8)) + 'T10:00:00Z', status: 'fertig', params: { start: 'frei', format: 'F' }, stages: [], ideas: [{ key: 'A', title: 'Idee ' + id, premise: 'Prämisse ' + id + ' mit Spiegel und Uhr', whyWatch: 'w', visual: 'v', mechanics: ['Spiegel'], filmic: [{ device: 'Zeitlupe' }] }], pick: { key: 'A', by: 'ki' }, quality: { editorial: { status: 'offen' } }, devs: [], ...x });
const embedded = (cs) => ({ v: 1, content: [], labConcepts: cs, labConceptIndex: cs.map(c => ({ id: c.id, created: c.created, title: 'Idee ' + c.id, premise: 'Prämisse ' + c.id + ' mit Spiegel und Uhr', status: 'fertig', editorial: 'offen' })), labMoveSnaps: {} });
async function migrated(w, cs, name = 'A') {
  const T = tab(w, name, CS.memPending('test'), embedded(cs)); T.base = 0; w.server.doc = JSON.stringify(T.state); w.server.etag = 0;
  const r = await CS.migrate(T.deps, T.state, { backupKey: 'backups/pre-migration/x.json' }); assert.ok(r.ok, r.error); assert.equal(await T.saveDoc(), true);
  for (const c of T.state.labConcepts || []) await T.mgr.seen(c);
  return { T, r };
}

await t('Umstellung: jedes Konzept als Objekt, gleiche IDs, byte-genau, per Prüfsumme verifiziert; Dokument/lokale Kopie ohne volle Läufe; Ausarbeitungen/Versionen/Reviews/Prüfhistorie unverändert', async () => {
  const w = world();
  const dev = { id: 'd1', kind: 'concept', ideaKey: 'A', selected: 2, versions: [{ n: 1, areas: {}, tech: { status: 'ok', history: [{ at: 'x', status: 'ok' }] }, review: { verdict: 'gut' } }, { n: 2, areas: {}, tech: { status: 'ok' }, review: { verdict: 'stark' } }], editorial: { status: 'entwurf' }, ops: [{ status: 'fertig', cost: 0.12 }] };
  const cs = [conc('c1'), conc('c2', { devs: [dev] }), conc('c3', { quality: { editorial: { status: 'gespeichert' } } })];
  const { T, r } = await migrated(w, cs);
  assert.equal(r.report.length, 3); assert.ok(r.report.every(x => x.verified));
  cs.forEach(c => { const raw = w.store()['ce/' + c.id + '.json']; assert.equal(raw, JSON.stringify(c), 'Inhalt byte-genau'); assert.equal(T.state.labConceptRefs[c.id].sha, nodeSha(raw)); });
  const x2 = r.report.find(x => x.id === 'c2'); assert.equal(x2.devs, 1); assert.equal(x2.versions, 2); assert.equal(x2.reviews, 2);
  assert.deepEqual(JSON.parse(w.store()['ce/c2.json']).devs, cs[1].devs, 'Ausarbeitung inkl. Versionen, Reviews, Prüfhistorie unverändert');
  const doc = JSON.parse(w.server.doc); assert.ok(!('labConcepts' in doc), 'Dokument ohne volle Läufe'); assert.equal(doc.ceStore.mode, 'objects'); assert.equal(Object.keys(doc.labConceptRefs).length, 3);
  assert.equal(T.state.labConceptRefs.c3.kept, true); assert.equal(T.state.labConceptRefs.c2.devs, 1);
  // Wiederholbar: zweite Umstellung desselben Stands (z. B. nach Abbruch vor dem Dokument) erkennt identische Objekte, keine Doppelungen
  const T2 = tab(w, 'B', CS.memPending('test'), embedded(cs)); const r2 = await CS.migrate(T2.deps, T2.state); assert.ok(r2.ok); assert.equal(Object.keys(w.store()).filter(k => k.startsWith('ce/')).length, 3);
  assert.ok(Object.values(w.meta()).every(m => m.metadata.rev === 1), 'nicht erneut geschrieben');
});

await t('Kreativgedächtnis, INSIGHTS-Grundlage und Kosten aus dem Index: vor und nach der Umstellung identisch (auch ohne geladene Läufe)', async () => {
  const w = world(); const cs = [conc('c1', { totalCost: 0.5 }), conc('c2', { totalCost: 0.25 }), conc('c3')];
  const before = embedded(cs); before.labConceptIndex = cs.map(c => ({ ...CE.indexEntry(c) })).map(x => { const y = { ...x }; delete y.f; delete y.alts; return y; }); // ältere Einträge ohne Merkmale
  const memBefore = CE.memoryOf(J(before), null);
  const T = tab(w, 'A', CS.memPending('test'), before); T.base = 0; const r = await CS.migrate(T.deps, T.state); assert.ok(r.ok); await T.saveDoc();
  const after = JSON.parse(w.server.doc); assert.ok(!after.labConcepts);
  assert.deepEqual(J(CE.memoryOf(after, null)), J(memBefore), 'Gedächtnis identisch ohne geladene Läufe');
  assert.equal(after.labConceptIndex.reduce((n, x) => n + (x.cost || 0), 0), before.labConceptIndex.reduce((n, x) => n + (x.cost || 0), 0));
});

await t('Zwei-Schritt-Speichern: lokal gesichert → Objekt gespeichert (Synchronisation ausstehend) → Dokument bestätigt → gespeichert; Zwischenablage erst dann leer', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1')]);
  T.edit(s => CE.store(s, { ...s.labConcepts[0], status: 'fertig', quality: { editorial: { status: 'gespeichert' } } }));
  await until(() => T.mgr.entries.get('c1') && T.mgr.entries.get('c1').phase === 'objekt');
  assert.equal(T.mgr.summary().status, 'Synchronisation ausstehend', 'nicht als vollständig gespeichert angezeigt');
  assert.equal(T.pending.map.size, 1, 'Zwischenablage noch vorhanden'); assert.ok(T.dirty, 'Verweis im Dokument geändert');
  assert.equal(await T.saveDoc({ fail: true }), false); assert.equal(T.pending.map.size, 1, 'fehlgeschlagenes Dokument-Speichern: weiter gesichert');
  await T.saveDoc(); assert.equal(T.pending.map.size, 0); assert.equal(T.mgr.summary().status, 'gespeichert');
  const ref = JSON.parse(w.server.doc).labConceptRefs.c1; assert.equal(ref.rev, 2); assert.equal(ref.sha, nodeSha(w.store()['ce/c1.json'])); assert.equal(ref.kept, true);
  assert.ok(T.sums.some(x => x.status === 'lokal gesichert') || T.sums.some(x => x.status === 'Synchronisation ausstehend'));
});

await t('Verbindungsabbruch: lokal gesichert, automatische Wiederholung; Neuladen übernimmt die Zwischenablage; kein Verlust, keine Doppelung', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1')]); const pend = T.pending;
  w.net.down = true; T.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], status: 'Fehler', marker: 'offline' }] }));
  await until(() => T.mgr.entries.get('c1') && /neuer Versuch/.test(T.mgr.entries.get('c1').error || ''));
  assert.equal(T.mgr.summary().status, 'lokal gesichert'); assert.equal(pend.map.size, 1);
  // Tab wird geschlossen und neu geöffnet (gleicher Tab-Name = gleiche Sitzung); Verbindung wieder da
  T.mgr.dispose(); w.net.down = false;
  const T2 = tab(w, 'A', pend, JSON.parse(w.server.doc)); T2.base = w.server.etag; const restored = await T2.mgr.init(T2.state);
  assert.equal(restored.length, 1); assert.ok(T2.state.labConcepts.some(c => c.marker === 'offline'), 'ungespeicherter Inhalt sichtbar');
  await until(() => T2.mgr.entries.get('c1') && T2.mgr.entries.get('c1').phase === 'objekt'); await T2.saveDoc();
  assert.equal(JSON.parse(w.store()['ce/c1.json']).marker, 'offline'); assert.equal(w.meta()['ce/c1.json'].metadata.rev, 2, 'genau ein Schreibvorgang'); assert.equal(pend.map.size, 0);
});

await t('Verlorene Antwort: Objekt gespeichert, Antwort weg; erneutes Senden wird erkannt (Schreib-ID), auch nach Neuladen; keine Doppelung', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1')]);
  T.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], marker: 'v1' }] })); await until(() => T.mgr.entries.get('c1') && T.mgr.entries.get('c1').phase === 'objekt'); await T.saveDoc();
  w.net.loseResponse = 1; T.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], marker: 'v2' }] }));
  await until(() => T.mgr.entries.get('c1') && /neuer Versuch/.test(T.mgr.entries.get('c1').error || ''));
  assert.equal(w.meta()['ce/c1.json'].metadata.rev, 3, 'Server hat gespeichert');
  // Zwischendurch weitere Änderung (neue Schreib-ID, alter Basisstand): eigener früherer Vorgang wird erkannt, kein Konflikt
  T.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], marker: 'v3' }] }));
  await until(() => T.mgr.entries.get('c1') && T.mgr.entries.get('c1').phase === 'objekt'); await T.saveDoc();
  assert.equal(JSON.parse(w.store()['ce/c1.json']).marker, 'v3'); assert.equal(w.meta()['ce/c1.json'].metadata.rev, 4, 'v2 einmal, v3 einmal'); assert.equal(T.mgr.summary().konflikt.length, 0);
  // Neuladen mit Eintrag „objekt“ und unbestätigtem Index: Verweis wird nachgetragen, nichts neu geschrieben
  const w2 = world(); const { T: A } = await migrated(w2, [conc('c1')]);
  A.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], marker: 'x' }] })); await until(() => A.mgr.entries.get('c1') && A.mgr.entries.get('c1').phase === 'objekt'); A.mgr.dispose();
  const B = tab(w2, 'A', A.pending, JSON.parse(w2.server.doc)); B.base = w2.server.etag; await B.mgr.init(B.state); assert.ok(B.dirty, 'Verweis nachgetragen');
  await B.saveDoc(); assert.equal(B.pending.map.size, 0); assert.equal(w2.meta()['ce/c1.json'].metadata.rev, 2);
});

await t('Mehrere Tabs: gleiches Konzept → Konflikt sichtbar, nichts überschrieben; ausdrücklich lösen (Server übernehmen / eigene behalten); verschiedene Konzepte unabhängig', async () => {
  const w = world(); const { T: A } = await migrated(w, [conc('c1'), conc('c2')]);
  const B = tab(w, 'B', CS.memPending('test'), { ...JSON.parse(w.server.doc), labConcepts: J(A.state.labConcepts) }); B.base = w.server.etag; for (const c of B.state.labConcepts) await B.mgr.seen(c);
  A.edit(s => ({ ...s, labConcepts: s.labConcepts.map(c => c.id === 'c1' ? { ...c, by: 'A' } : c) }));
  B.edit(s => ({ ...s, labConcepts: s.labConcepts.map(c => c.id === 'c1' ? { ...c, by: 'B' } : c.id === 'c2' ? { ...c, by: 'B2' } : c) }));
  await until(() => A.mgr.entries.get('c1') && B.mgr.entries.get('c1') && B.mgr.entries.get('c2') && [A.mgr.entries.get('c1').phase, B.mgr.entries.get('c1').phase].includes('konflikt') && B.mgr.entries.get('c2').phase === 'objekt');
  const loser = A.mgr.entries.get('c1').phase === 'konflikt' ? A : B, winner = loser === A ? B : A;
  assert.equal(JSON.parse(w.store()['ce/c1.json']).by, winner.name, 'Gewinner gespeichert, nichts überschrieben');
  assert.equal(loser.mgr.summary().status, 'Konflikt'); assert.equal(loser.pending.map.size >= 1, true, 'Verliererfassung bleibt gesichert');
  assert.equal(JSON.parse(w.store()['ce/c2.json']).by, 'B2', 'anderes Konzept unabhängig gespeichert');
  assert.equal((await loser.mgr.ensure(300)), 'Konzept-Konflikt', 'kostenpflichtige Aufträge warten');
  const r = await loser.mgr.keepMine('c1'); assert.ok(r.ok); await until(() => loser.mgr.entries.get('c1') && loser.mgr.entries.get('c1').phase === 'objekt');
  assert.equal(JSON.parse(w.store()['ce/c1.json']).by, loser.name, 'eigene Fassung erst nach ausdrücklicher Entscheidung');
  // Gegenrichtung: Serverfassung übernehmen
  winner.edit(s => ({ ...s, labConcepts: s.labConcepts.map(c => c.id === 'c1' ? { ...c, by: winner.name + '-2' } : c) }));
  await until(() => winner.mgr.entries.get('c1') && winner.mgr.entries.get('c1').phase === 'konflikt');
  const t2 = await winner.mgr.takeServer('c1'); assert.ok(t2.ok); assert.equal(winner.state.labConcepts.find(c => c.id === 'c1').by, loser.name); assert.ok(!winner.mgr.entries.has('c1'));
});

await t('Erste Änderung direkt nach der Umstellung (ETag noch unbekannt): setzt nur auf genau den Ursprungsstand auf; veralteter Cache → Konflikt', async () => {
  const w = world(); const { T: A } = await migrated(w, [conc('c1')]);
  const fresh = tab(w, 'F', CS.memPending('test'), { ...JSON.parse(w.server.doc), labConcepts: J(A.state.labConcepts) }); for (const c of fresh.state.labConcepts) await fresh.mgr.seen(c);
  fresh.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], ok: 1 }] })); await until(() => fresh.mgr.entries.get('c1') && fresh.mgr.entries.get('c1').phase === 'objekt'); assert.equal(JSON.parse(w.store()['ce/c1.json']).ok, 1);
  const stale = tab(w, 'S', CS.memPending('test'), { ...JSON.parse(w.server.doc), labConcepts: J(A.state.labConcepts) }); for (const c of stale.state.labConcepts) await stale.mgr.seen(c); // Cache aus Ursprungsstand, Server ist weiter
  stale.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], stale: 1 }] })); await until(() => stale.mgr.entries.get('c1') && stale.mgr.entries.get('c1').phase === 'konflikt');
  assert.equal(JSON.parse(w.store()['ce/c1.json']).ok, 1, 'nicht überschrieben');
});

await t('Index-Reparatur: Objekt gespeichert, Index-Aktualisierung fehlgeschlagen (anderer Tab abgestürzt) → wiederholbar repariert, protokolliert; fehlende gemeldet; ausgeschlossene/entfernte nie reaktiviert; nichts gelöscht', async () => {
  const w = world(); const { T: A } = await migrated(w, [conc('c1'), conc('c2'), conc('c3')]);
  // Abgestürzter Tab X: Objekt c1 weiter, neues c9, beide ohne Dokument-Speicherung
  const X = tab(w, 'X', CS.memPending('test'), { ...JSON.parse(w.server.doc), labConcepts: J(A.state.labConcepts) }); for (const c of X.state.labConcepts) await X.mgr.seen(c);
  X.edit(s => CE.store(s, { ...s.labConcepts.find(c => c.id === 'c1'), crash: 1 })); X.edit(s => CE.store(s, conc('c9')));
  await until(() => X.mgr.entries.get('c1') && X.mgr.entries.get('c9') && X.mgr.entries.get('c1').phase === 'objekt' && X.mgr.entries.get('c9').phase === 'objekt'); X.mgr.dispose();
  // c2 bei einer Wiederherstellung ausgeschlossen, c3 fehlt (simuliert)
  w.meta()['ce/c2.json'].metadata.state = 'excluded'; const c3raw = w.store()['ce/c3.json']; delete w.store()['ce/c3.json']; delete w.meta()['ce/c3.json'];
  // Neues ausgeschlossenes Objekt ohne Verweis darf nicht übernommen werden
  w.store()['ce/c7.json'] = JSON.stringify(conc('c7')); w.meta()['ce/c7.json'] = { etag: '"x7"', metadata: { id: 'c7', rev: 3, sha: nodeSha(w.store()['ce/c7.json']), state: 'excluded', savedAt: '2026-12-01T00:00:00Z' } };
  const r0 = await CS.repair(A.deps, A.mgr, A.state, { trigger: 'Test' }); assert.ok(r0.plan.fresh.length >= 2, 'frisch gespeicherte: Schonfrist für den anderen Tab');
  clock += 5 * 60000;
  const r = await CS.repair(A.deps, A.mgr, A.state, { trigger: 'Test' });
  assert.deepEqual(J(r.entry.updated), ['c1']); assert.deepEqual(J(r.entry.adopted), ['c9']); assert.ok(r.plan.missing.includes('c3')); assert.equal(r.plan.inactive[0].id, 'c2'); assert.equal(r.plan.orphanInactive[0].id, 'c7');
  assert.equal(A.state.labConceptRefs.c1.sha, nodeSha(w.store()['ce/c1.json'])); assert.ok(A.state.labConceptRefs.c9); assert.ok(!A.state.labConceptRefs.c7, 'ausgeschlossenes nicht übernommen');
  assert.ok(A.state.labConceptIndex.some(x => x.id === 'c9')); assert.equal(w.meta()['ce/c2.json'].metadata.state, 'excluded', 'nicht reaktiviert');
  assert.equal(A.state.ceStore.repairs[0].trigger, 'Test'); assert.ok(w.store()['ce/c7.json'] && w.store()['ce/c2.json'], 'nichts gelöscht');
  await A.saveDoc(); const r2 = await CS.repair(A.deps, A.mgr, A.state, { trigger: 'Test' }); assert.equal(r2.entry.updated.length + r2.entry.adopted.length, 0, 'wiederholbar: zweiter Lauf ändert nichts');
  void c3raw;
});

await t('Index-Prüfung nur mit stark konsistenter Objektliste: sonst ausgesetzt, kein Protokolleintrag, keine Änderung', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1'), conc('c2')]);
  const weak = async (m, q, i) => { const r = await w.api(m, q, i); if (q === 'action=list' && r.data) { r.data = { ...r.data, items: [], count: 0 }; delete r.data.consistency; } return r; };
  const before = JSON.stringify(T.state); const r = await CS.repair({ ...T.deps, api: weak }, T.mgr, T.state, { trigger: 'Start' });
  assert.equal(r.ok, false); assert.ok(/nicht stark konsistent/.test(r.error)); assert.equal(JSON.stringify(T.state), before, 'kein falsches „fehlend“ im Protokoll');
  const ok = await CS.repair(T.deps, T.mgr, T.state, { trigger: 'Start' }); assert.equal(ok.plan.missing.length, 0); assert.equal(ok.plan.ok, 2);
});

await t('Index-Prüfung: unvollständige Liste (Objekte ohne Metadaten) → ausgesetzt, nichts geändert', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1')]);
  const inc = async (m, q, i) => { const r = await w.api(m, q, i); if (q === 'action=list' && r.data) r.data = { ...r.data, complete: false, unreadable: 1 }; return r; };
  const before = JSON.stringify(T.state); const r = await CS.repair({ ...T.deps, api: inc }, T.mgr, T.state, { trigger: 'Start' });
  assert.equal(r.ok, false); assert.ok(/unvollständig/.test(r.error)); assert.equal(JSON.stringify(T.state), before);
  const failing = async (m, q, i) => (q === 'action=list' ? { status: 502, data: { error: 'x' } } : w.api(m, q, i));
  const r2 = await CS.repair({ ...T.deps, api: failing }, T.mgr, T.state, { trigger: 'Start' }); assert.equal(r2.ok, false); assert.equal(JSON.stringify(T.state), before, 'fehlgeschlagener Abruf: nichts geändert');
});
await t('Historischer Fehlbefund „fehlend“ (ohne starke Konsistenz): bleibt erhalten, wird als nachweislich falsch gekennzeichnet; wiederholte Prüfung ändert nichts mehr', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1'), conc('c2')]);
  T.deps.update(s => ({ ...s, ceStore: { ...s.ceStore, repairs: [{ at: '2026-12-13T17:33:32.440Z', trigger: 'Start', updated: [], adopted: [], failed: [], missing: ['c1', 'c2'], inactive: 0, orphanInactive: 0, fresh: 0, ok: 0 }] } }));
  const r = await CS.repair(T.deps, T.mgr, T.state, { trigger: 'Start' }); assert.equal(r.plan.ok, 2);
  const reps = T.state.ceStore.repairs; const old = reps.find(x => x.at === '2026-12-13T17:33:32.440Z');
  assert.ok(old, 'nicht gelöscht'); assert.equal(old.invalid, true); assert.ok(/Nachweislich falscher Befund/.test(old.note)); assert.deepEqual(J(old.missing), ['c1', 'c2'], 'Originalbefund unverändert');
  assert.equal(reps[0].consistency, 'strong'); const n = reps.length;
  const r2 = await CS.repair(T.deps, T.mgr, T.state, { trigger: 'Start' }); assert.equal(T.state.ceStore.repairs.length, n, 'wiederholt: kein neuer Eintrag ohne Befund'); void r2;
});
await t('Von einem älteren Deploy eingebetteter Lauf (ohne Verweis) wird nicht verworfen, sondern als Objekt gespeichert und verwiesen', async () => {
  const w = world(); const { T } = await migrated(w, [conc('c1')]);
  // Älterer Deploy hat c5 eingebettet; die neue App lädt das Dokument: c5 im Cache, ohne Verweis → wie eine neue Änderung behandeln
  const A = tab(w, 'N', CS.memPending('test'), { ...JSON.parse(w.server.doc), labConcepts: [conc('c5')] }); A.base = w.server.etag;
  await A.mgr.init(A.state); A.mgr.observe(A.state);
  await until(() => A.mgr.entries.get('c5') && A.mgr.entries.get('c5').phase === 'objekt'); await A.saveDoc();
  assert.equal(w.store()['ce/c5.json'], JSON.stringify(conc('c5'))); const d = JSON.parse(w.server.doc); assert.ok(d.labConceptRefs.c5 && !('labConcepts' in d)); void T;
});

await t('Laden bei Bedarf: Prüfsumme und Status geprüft; beschädigtes/ausgeschlossenes Objekt wird nicht als Konzept angezeigt', async () => {
  const w = world(); const { T: A } = await migrated(w, [conc('c1'), conc('c2')]);
  const B = tab(w, 'B', CS.memPending('test'), JSON.parse(w.server.doc)); assert.ok(!B.state.labConcepts);
  const l = await B.mgr.load('c1'); assert.ok(l.ok && !l.mismatch); assert.equal(B.state.labConcepts[0].id, 'c1');
  w.store()['ce/c2.json'] = w.store()['ce/c2.json'].replace('Idee', 'Idex'); const l2 = await B.mgr.load('c2'); assert.ok(!l2.ok && l2.corrupt);
  w.meta()['ce/c1.json'].metadata.state = 'excluded'; const B2 = tab(w, 'C', CS.memPending('test'), JSON.parse(w.server.doc)); const l3 = await B2.mgr.load('c1'); assert.ok(!l3.ok && l3.inactive === 'excluded');
  void A;
});

await t('Lokale Zwischenablage: Fehler (z. B. Speicher voll) sichtbar gemeldet, Speichern auf dem Server läuft weiter; Umgebungen getrennt', async () => {
  const w = world(); let full = false; const pend = CS.memPending('test', { fail: () => full });
  const T = tab(w, 'A', pend, embedded([conc('c1')])); T.base = 0; await CS.migrate(T.deps, T.state); await T.saveDoc(); for (const c of T.state.labConcepts) await T.mgr.seen(c);
  full = true; T.edit(s => ({ ...s, labConcepts: [{ ...s.labConcepts[0], m: 1 }] }));
  await until(() => T.mgr.summary().localError); assert.ok(/Lokale Sicherung im Browser fehlgeschlagen/.test(T.mgr.summary().localError));
  await until(() => T.mgr.entries.get('c1') && T.mgr.entries.get('c1').phase === 'objekt'); full = false; await T.saveDoc(); assert.equal(JSON.parse(w.store()['ce/c1.json']).m, 1);
  const live = CS.memPending('live'); live.map = pend.map; await pend.put({ key: 'x|A', id: 'x', env: 'test' }); assert.equal((await CS.memPending('live').all()).length, 0);
  const shared = new Map(); const pt = CS.memPending('test'), pl = CS.memPending('live'); pt.map.set('a', { key: 'a', env: 'test' }); pl.map.set('b', { key: 'b', env: 'live' });
  assert.equal((await pt.all()).length, 1); assert.equal((await pl.all()).length, 1); void shared;
});

await t('Aufbewahrung 100: nur ältere ungeschützte Läufe ohne Ausarbeitung; Inhalt vorher geprüft; als „entfernt“ markiert (nicht gelöscht); Index bleibt; geschützte/laufende nie', async () => {
  const w = world(); const cs = [];
  for (let i = 0; i < 108; i++) cs.push(conc('u' + String(i).padStart(3, '0'), { created: new Date(Date.UTC(2026, 10, 1) + i * 3600000).toISOString() }));
  cs[0] = { ...cs[0], quality: { editorial: { status: 'gespeichert' } } }; cs[1] = { ...cs[1], devs: [{ id: 'd', versions: [], ops: [], editorial: { status: 'verworfen' } }] }; cs[2] = { ...cs[2], status: 'läuft' }; cs[3] = { ...cs[3], pieceIds: { p: 'x' } };
  const { T } = await migrated(w, cs);
  const plan = CS.retentionPlan(T.state); assert.deepEqual(J(plan).sort(), ['u004', 'u005', 'u006', 'u007'].sort().slice(0, plan.length));
  const r = await CS.retention(T.deps, T.mgr, T.state); assert.deepEqual(J(r.removed).sort(), ['u004', 'u005', 'u006', 'u007']); assert.deepEqual(J(CS.retentionPlan(T.state)), [], 'danach genau 100');
  r.removed.forEach(id => { assert.equal(w.meta()['ce/' + id + '.json'].metadata.state, 'removed'); assert.ok(w.store()['ce/' + id + '.json'], 'nicht gelöscht'); assert.ok(!T.state.labConceptRefs[id]); assert.ok(T.state.labConceptIndex.find(x => x.id === id).detailsRemoved); });
  ['u000', 'u001', 'u002', 'u003'].forEach(id => assert.equal(w.meta()['ce/' + id + '.json'].metadata.state, 'active', 'geschützt: ' + id));
  assert.equal(Object.keys(T.state.labConceptRefs).length, 104);
});

await t('Rückweg (eingebettet) und vollständiger Export: alle Inhalte zurück, Objekte bleiben; Export enthält Dokument, Objekte und lokal Ungespeichertes', async () => {
  const w = world(); const cs = [conc('c1'), conc('c2', { devs: [{ id: 'd1', versions: [{ n: 1 }], ops: [] }] })]; const { T } = await migrated(w, cs);
  w.net.down = true; T.edit(s => ({ ...s, labConcepts: s.labConcepts.map(c => c.id === 'c1' ? { ...c, unsaved: 1 } : c) })); await until(() => T.mgr.entries.has('c1')); w.net.down = false;
  const ex = await CS.exportFull(T.deps, T.mgr, T.state); assert.equal(Object.keys(ex.objects).length, 2); assert.equal(ex.localPending.length, 1); assert.ok(!('labConcepts' in ex.doc));
  ex.localPending = []; const back = CS.docFromExport(J(ex)); assert.equal(back.labConcepts.length, 2); assert.equal(back.ceStore.mode, 'embedded');
  T.mgr.dispose();
  const U = tab(w, 'U', CS.memPending('test'), JSON.parse(w.server.doc)); U.base = w.server.etag; const u = await CS.unmigrate(U.deps, U.state); assert.ok(u.ok); await U.saveDoc();
  const d = JSON.parse(w.server.doc); assert.equal(d.ceStore.mode, 'embedded'); assert.deepEqual(d.labConcepts.map(c => c.id).sort(), ['c1', 'c2']); assert.ok(!d.labConceptRefs);
  assert.deepEqual(d.labConcepts.find(c => c.id === 'c2'), cs[1]); assert.ok(w.store()['ce/c1.json'], 'Objekte bleiben');
  // Abweichendes Objekt (Index nicht geprüft) → Rückweg verweigert, nichts geändert
  const w3 = world(); const { T: T3 } = await migrated(w3, [conc('c1')]); w3.store()['ce/c1.json'] = JSON.stringify(conc('c1', { anders: 1 }));
  const u3 = await CS.unmigrate(T3.deps, T3.state); assert.ok(!u3.ok);
});

await t('persistView: im Objektmodus keine vollen Läufe im Dokument und in der lokalen Kopie; eingebettet unverändert', async () => {
  const st = { ceStore: { mode: 'objects' }, labConcepts: [conc('c1')], x: 1 }; assert.ok(!('labConcepts' in CS.persistView(st))); assert.equal(st.labConcepts.length, 1);
  const e = { labConcepts: [conc('c1')] }; assert.equal(CS.persistView(e), e);
});

console.log(pass + ' Speicher-S1-Clienttests bestanden');
process.exit(0);
