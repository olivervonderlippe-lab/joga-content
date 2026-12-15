// Speichert den kompletten App-Zustand als ein JSON-Dokument in Netlify Blobs.
// Zugriff nur mit PIN (Umgebungsvariable APP_PIN). Ohne APP_PIN ist der Zugriff gesperrt (fail closed). Kopie aus Live zusätzlich nur mit ADMIN_PIN.
// Die Umgebung (Live/Test) bestimmt allein der Server aus Deploy-Kontext und Hostname, nie eine Angabe des Browsers.
// Live und Test sind getrennt: Deploy-Previews lesen und schreiben nur den Speicher "joga-content-test".
// Die Testumgebung kann mit einer Kopie der Live-Daten neu gestartet werden. Der Live-Speicher wird
// dabei nur gelesen. Eine Übertragung von Test nach Live gibt es nicht.
import { getStore as blobStore } from '@netlify/blobs';
import { seedMerge } from '../lib/seed.mjs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { BUILD_INFO } from '../lib/build-info.mjs';
// Versionskennung je Backup: Commit und Engine-Version aus dem Build, Deploy-ID aus dem Laufzeitkontext
const appInfo = (context) => ({ commit: BUILD_INFO.commit || '', engineVersion: BUILD_INFO.engineVersion || '', builtAt: BUILD_INFO.builtAt || '', deployId: (context && context.deploy && context.deploy.id) || '' });
import { BK_BASE, backupEntry, dailyBeforeWrite, setStatus, storeFactory } from '../lib/backup.mjs';
import { writeGuard, acquireLock, releaseLock, newId, isObjectsDoc, refsOf, getConcept, putConcept, markConcept, sha256 as ceSha, byteLen as ceBytes } from '../lib/ce-store.mjs';
import { sanitizeLiveConcept } from '../lib/seed.mjs';

// Speicherabsicherung (Schritt A): Jede Speicherung baut auf einem bekannten Stand auf (ETag). Netlify Blobs schreibt mit
// onlyIfMatch/onlyIfNew atomar nur, wenn der Stand unverändert ist – auch wenn zwei Anfragen gleichzeitig eintreffen.
// Ein veralteter Stand wird nie geschrieben (409), der Serverstand bleibt unverändert. Gelesen wird mit starker Konsistenz.
const KEY = 'state.json';
// Kennung des Schreibers in den Metadaten. Ältere Deploys (vor S1) schreiben sie nicht – ihr Schreibvorgang ist dadurch beim Laden erkennbar.
export const WRITER_SCHEMA = 's1';
const BASE = 'joga-content';
// Grenze synchroner Netlify Functions: 6 MB je Anfrage und je Antwort. Darüber liefert Netlify 500/502 ohne Aufruf der Function.
export const MAX_BYTES = 6 * 1024 * 1024;
const STRONG = { consistency: 'strong' };
const byteLen = (s) => Buffer.byteLength(s || '', 'utf8');
const json = (obj, status, env, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', ...extra } });
const metaOf = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null, client: (e.metadata || {}).client || null });

// LIVE-Freigabe der Speicherarchitektur S1 (Umgebungsvariable CE_OBJECTS_LIVE, Standard aus) – dieselbe Regel wie in /api/ce
const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
export function makeHandler(getStore, opts = {}) {
  const clock = opts.now || (() => new Date());
  const liveObjectsAllowed = () => opts.liveObjects !== undefined ? !!opts.liveObjects : flagOn(process.env.CE_OBJECTS_LIVE);
  return async (req, context) => {
    const env = dataEnv(req, context);
    const action = new URL(req.url).searchParams.get('action') || '';
    const denied = await checkAuth(req, context, getStore, { admin: action === 'seed-from-live' });
    if (denied) { denied.headers.set('x-joga-data', env); return denied; }
    const store = getStore(storeName(BASE, env));

    if (req.method === 'GET' && action === 'meta') {
      // Messung ohne Datenübertragung zum Browser: tatsächliche Größe und Revision des gespeicherten Dokuments
      const e = await store.getWithMetadata(KEY, STRONG);
      if (!e) return json({ exists: false, env, maxBytes: MAX_BYTES }, 200, env);
      return json({ exists: true, env, bytes: byteLen(e.data), maxBytes: MAX_BYTES, ...metaOf(e) }, 200, env);
    }

    if (req.method === 'GET') {
      const e = await store.getWithMetadata(KEY, STRONG);
      const m = e ? metaOf(e) : { etag: 'none', rev: 0, savedAt: null, client: null };
      return new Response(e ? e.data : 'null', { status: 200, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store',
        'x-joga-writer': e && (e.metadata || {}).schema === WRITER_SCHEMA ? WRITER_SCHEMA : (e ? 'alt' : 'none'), 'x-joga-etag': m.etag || 'none', 'x-joga-rev': String(m.rev), 'x-joga-saved-at': m.savedAt || '', 'x-joga-bytes': String(e ? byteLen(e.data) : 0) } });
    }

    // Vorschau der Neubefüllung: was aus Live kommt, was aus dem Teststand bleibt, was entfällt. Nur lesen.
    if (req.method === 'POST' && action === 'seed-preview') {
      if (env !== 'test') return json({ error: 'Nur in der Testumgebung möglich' }, 403, env);
      const raw = await getStore(BASE).get(KEY); if (!raw) return json({ error: 'Keine Live-Daten gefunden' }, 404, env);
      const prev = await store.getWithMetadata(KEY, STRONG);
      let o = {}; try { o = JSON.parse((await req.text()) || '{}'); } catch (e) { o = {}; }
      const { report, conflicts, options } = seedMerge(JSON.parse(raw), prev ? parseOr(prev.data) : null, o);
      return json({ ok: true, report, conflicts, options, base: prev ? prev.etag : 'none' }, 200, env);
    }

    if (req.method === 'POST' && action === 'seed-from-live') {
      if (env !== 'test') return json({ error: 'Nur in der Testumgebung möglich' }, 403, env);
      let opts = {}; try { opts = JSON.parse((await req.text()) || '{}'); } catch (e) { opts = {}; }
      { const g = await writeGuard(store, clock()); if (g) return json(g, 423, env); }
      const liveEntry = await getStore(BASE).getWithMetadata(KEY, STRONG); // Live nur lesen
      const raw = liveEntry ? liveEntry.data : null;
      if (!raw) return json({ error: 'Keine Live-Daten gefunden' }, 404, env);
      // Fachliche Prüfstände der Testumgebung bleiben erhalten (03.12.). Bei abweichenden Einträgen gilt der Teststand;
      // die Abweichungen werden gemeldet, nicht still überschrieben.
      // Atomar: Der Teststand, auf dem die Kopie aufbaut, muss der sein, den der Browser zuletzt kannte (x-joga-base-etag),
      // und er darf sich bis zum Schreiben nicht ändern (onlyIfMatch). Sonst 409, nichts wird überschrieben.
      // Speicherarchitektur S1: Die Kopie sperrt alle Schreibvorgänge der Testumgebung, bis Konzept-Objekte und Dokument geschrieben sind.
      const lockId = 'seed-' + newId(), lk = await acquireLock(store, { kind: 'seed', id: lockId, now: clock(), ttlMs: 5 * 60 * 1000, note: 'Kopie aus Live' });
      if (!lk.ok) return json({ error: 'Gerade läuft eine Wiederherstellung oder Kopie. Bitte später erneut versuchen.', code: 'locked-restore' }, 423, env);
      try {
      const prev = await store.getWithMetadata(KEY, STRONG);
      const prevTag = prev ? prev.etag : 'none';
      const base = req.headers.get('x-joga-base-etag') || '';
      if (!base) return json({ error: 'Basisstand fehlt. Bitte App neu laden.', code: 'base-missing' }, 428, env);
      if (base !== prevTag) return json({ error: 'Der Teststand wurde inzwischen geändert. Bitte erst neu laden, dann erneut kopieren.', code: 'conflict', server: prev ? metaOf(prev) : null }, 409, env);
      // Pflicht: Sicherung des bisherigen Teststands, geprüft. Scheitert sie, wird nicht kopiert.
      let preSeed = null;
      if (prev) {
        preSeed = await backupEntry(getStore(storeName(BK_BASE, env)), prev, { env, kind: 'pre-seed', now: clock(), app: appInfo(context), note: 'vor Kopie aus Live', dstore: store }).catch(e => ({ ok: false, error: String(e && e.message || e) }));
        if (!preSeed.ok) return json({ error: 'Sicherung des Teststands fehlgeschlagen, deshalb nicht kopiert: ' + preSeed.error, code: 'backup-failed' }, 500, env);
      }
      // Live-Konzepte: eingebettet oder (falls LIVE später umgestellt ist) aus den LIVE-Objekten gelesen – LIVE wird nur gelesen.
      // Laufende LIVE-Aufträge werden nie als ausführbare TEST-Aufträge übernommen. Keine umgebungsübergreifenden Verweise: Objekte werden kopiert.
      const liveDoc = JSON.parse(raw), testDoc = prev ? parseOr(prev.data) : null, testObjects = isObjectsDoc(testDoc);
      if (isObjectsDoc(liveDoc)) { const lst = getStore(BASE), list = [];
        for (const id of Object.keys(refsOf(liveDoc))) { const o = await getConcept(lst, id); if (o) { try { list.push(JSON.parse(o.raw)); } catch (e) { /* beschädigtes LIVE-Objekt wird nicht kopiert */ } } }
        liveDoc.labConcepts = list; }
      if (Array.isArray(liveDoc.labConcepts)) liveDoc.labConcepts = liveDoc.labConcepts.map(sanitizeLiveConcept);
      if (Array.isArray(liveDoc.labConceptIndex)) liveDoc.labConceptIndex = liveDoc.labConceptIndex.map(x => x && x.status === 'läuft' ? { ...x, status: 'abgebrochen', seedNote: 'In LIVE laufend, in TEST nicht fortsetzbar' } : x);
      delete liveDoc.ceStore; delete liveDoc.labConceptRefs;
      // Teststand im Objektmodus: dessen Konzepte liegen als Objekte vor; für die Zusammenführung zählen ihre IDs aus den Verweisen
      const testForMerge = testDoc && testObjects ? { ...testDoc, labConcepts: [] } : testDoc;
      const { data, kept, conflicts, report, options } = seedMerge(liveDoc, testForMerge, opts);
      if (testObjects) {
        data.ceStore = testDoc.ceStore; const refs = { ...refsOf(testDoc) }, copied = [];
        if (options.concepts) for (const c of data.labConcepts || []) { if (!c || !c.id || c.env === 'test') continue;
          const rawC = JSON.stringify(c), cur = await getConcept(store, c.id);
          const w = await putConcept(store, { id: c.id, raw: rawC, base: cur ? cur.meta.etag : 'none', wid: 'seed:' + lockId + ':' + c.id, client: 'Kopie aus Live', now: clock() });
          if (!w.ok) throw new Error('Konzept-Objekt ' + c.id + ' nicht geschrieben: ' + w.error);
          refs[c.id] = { rev: w.meta.rev, sha: ceSha(rawC), bytes: ceBytes(rawC), at: clock().toISOString(), created: c.created || null, kept: true, from: 'live' }; copied.push(c.id); }
        data.labConceptRefs = refs; delete data.labConcepts; report.conceptObjects = { copied: copied.length };
      }
      // Herkunft des Teststands: Zeitpunkt, Live-Stand, Auswahl, Ergebnis (die letzten 10 Neubefüllungen)
      const liveMeta = liveEntry;
      data.labSeed = [{ at: clock().toISOString(), live: liveMeta ? { etag: liveMeta.etag || '', rev: +((liveMeta.metadata || {}).rev) || 0, savedAt: (liveMeta.metadata || {}).savedAt || null } : null, app: appInfo(context), options, report, conflicts: conflicts.length, preSeed: preSeed ? preSeed.key : null }, ...((prev && (parseOr(prev.data) || {}).labSeed) || [])].slice(0, 10);
      const out = JSON.stringify(data);
      const w = await store.set(KEY, out, { metadata: { rev: (prev ? metaOf(prev).rev : 0) + 1, savedAt: new Date().toISOString(), bytes: byteLen(out), client: 'Kopie aus Live', schema: WRITER_SCHEMA }, ...(prev ? { onlyIfMatch: prevTag } : { onlyIfNew: true }) });
      if (!w || !w.modified) { const cur = await store.getWithMetadata(KEY, STRONG); return json({ error: 'Der Teststand wurde während des Kopierens geändert. Nichts überschrieben.', code: 'conflict', server: cur ? metaOf(cur) : null }, 409, env); }
      await store.setJSON('seeded.json', { at: new Date().toISOString(), bytes: out.length, kept, conflicts, report, options });
      return json({ ok: true, copiedAt: new Date().toISOString(), bytes: out.length, kept, conflicts, report, options, preSeed: preSeed ? preSeed.key : null }, 200, env);
      } finally { await releaseLock(store, lockId); }
    }

    if (req.method === 'PUT') {
      const base = req.headers.get('x-joga-base-etag') || '';
      // Ohne Basisstand kein Schreiben: ältere App-Versionen könnten sonst neuere Stände still überschreiben
      if (!base) return json({ error: 'Die App ist veraltet. Bitte Arbeitsstand sichern und neu laden.', code: 'base-missing' }, 428, env);
      // Speicherarchitektur S1: Während einer Wiederherstellung oder Kopie ist jedes Schreiben dieser Umgebung gesperrt (423, nichts geschrieben)
      const g = await writeGuard(store, clock()); if (g) return json(g, 423, env);
      const body = await req.text();
      const bytes = byteLen(body);
      if (bytes > MAX_BYTES) return json({ error: 'Dokument zu groß', code: 'too-large', bytes, maxBytes: MAX_BYTES }, 413, env);
      let parsed; try { parsed = JSON.parse(body); } catch { return json({ error: 'Kein gültiges JSON', code: 'invalid' }, 400, env); }
      // Im Objektmodus gehören volle Konzeptläufe nie ins Dokument (Schutz vor Rückfall in eingebettete Speicherung durch einen Fehler)
      // LIVE: Umstellung auf Konzept-Objekte nur mit Freigabe. Ein bereits umgestelltes LIVE-Dokument bleibt speicherbar (Rückweg möglich).
      if (env === 'live' && isObjectsDoc(parsed) && !liveObjectsAllowed()) {
        const curDoc = await store.get(KEY, { consistency: 'strong' }); let curObj = false; try { curObj = isObjectsDoc(JSON.parse(curDoc || '{}')); } catch (e) { curObj = false; }
        if (!curObj) return json({ error: 'Die Speicherarchitektur S1 ist für LIVE nicht freigegeben (CE_OBJECTS_LIVE).', code: 'live-disabled' }, 403, env);
      }
      if (isObjectsDoc(parsed) && Array.isArray(parsed.labConcepts) && parsed.labConcepts.length) return json({ error: 'Im Objektmodus enthält das Dokument keine vollen Konzeptläufe.', code: 'embedded-in-objects-mode' }, 400, env);
      const savedAt = new Date().toISOString();
      const rev = Math.max(0, parseInt(req.headers.get('x-joga-rev') || '0', 10) || 0);
      const client = (req.headers.get('x-joga-client') || '').slice(0, 80);
      const cond = base === 'none' ? { onlyIfNew: true } : { onlyIfMatch: base };
      // Tagessicherung: vor der ersten Änderung des Tages den bisherigen Stand sichern. Ein Fehler blockiert das Speichern nicht,
      // wird aber gemeldet (Antwort + Status), damit er sichtbar bleibt.
      const bstore = getStore(storeName(BK_BASE, env));
      const daily = await dailyBeforeWrite(store, bstore, KEY, { env, now: clock(), app: appInfo(context) });
      if (!daily.ok) await setStatus(bstore, { lastAutoError: { at: clock().toISOString(), kind: 'daily', error: daily.error } });
      else if (daily.created) await setStatus(bstore, { lastAutoError: null, lastDaily: daily.key });
      const r = await store.set(KEY, body, { metadata: { rev, savedAt, bytes, client, schema: WRITER_SCHEMA }, ...cond });
      if (!r || !r.modified) {
        const cur = await store.getWithMetadata(KEY, STRONG);
        return json({ error: 'Konflikt: Der Serverstand wurde inzwischen geändert.', code: 'conflict', server: cur ? { ...metaOf(cur), bytes: byteLen(cur.data) } : null }, 409, env);
      }
      return json({ ok: true, etag: r.etag || '', rev, savedAt, bytes, backup: daily.ok ? (daily.created ? { ok: true, created: daily.key } : { ok: true }) : { ok: false, error: daily.error } }, 200, env);
    }

    return new Response('Method not allowed', { status: 405, headers: { 'x-joga-data': env } });
  };
}

const parseOr = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch { return null; } };
// Live-Daten übernehmen, Prüfstände und Protokolle der Testumgebung behalten
// Bisherige Regel (nur Freigaben und Prüfstände), für bestehende Aufrufer und Tests
export function mergeKeepReview(live, test) { const r = seedMerge(live, test, { review: true, runs: false, feedback: false, engineRuns: false, concepts: false, ideas: false, pieces: false }); return { data: r.data, kept: r.kept, conflicts: r.conflicts }; }

export default makeHandler(storeFactory(blobStore));

// Netlify-Rate-Limiting (alle Tarife): grobe Bremse je IP-Adresse vor der Function. Fehlversuche begrenzt zusätzlich auth.mjs.
export const config = { path: '/api/data', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
