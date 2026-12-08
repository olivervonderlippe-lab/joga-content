// Speichert den kompletten App-Zustand als ein JSON-Dokument in Netlify Blobs.
// Zugriff nur mit PIN (Umgebungsvariable APP_PIN). Ohne APP_PIN ist der Zugriff gesperrt (fail closed). Kopie aus Live zusätzlich nur mit ADMIN_PIN.
// Die Umgebung (Live/Test) bestimmt allein der Server aus Deploy-Kontext und Hostname, nie eine Angabe des Browsers.
// Live und Test sind getrennt: Deploy-Previews lesen und schreiben nur den Speicher "joga-content-test".
// Die Testumgebung kann mit einer Kopie der Live-Daten neu gestartet werden. Der Live-Speicher wird
// dabei nur gelesen. Eine Übertragung von Test nach Live gibt es nicht.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { BUILD_INFO } from '../lib/build-info.mjs';
// Versionskennung je Backup: Commit und Engine-Version aus dem Build, Deploy-ID aus dem Laufzeitkontext
const appInfo = (context) => ({ commit: BUILD_INFO.commit || '', engineVersion: BUILD_INFO.engineVersion || '', builtAt: BUILD_INFO.builtAt || '', deployId: (context && context.deploy && context.deploy.id) || '' });
import { BK_BASE, backupEntry, dailyBeforeWrite, setStatus, storeFactory } from '../lib/backup.mjs';

// Speicherabsicherung (Schritt A): Jede Speicherung baut auf einem bekannten Stand auf (ETag). Netlify Blobs schreibt mit
// onlyIfMatch/onlyIfNew atomar nur, wenn der Stand unverändert ist – auch wenn zwei Anfragen gleichzeitig eintreffen.
// Ein veralteter Stand wird nie geschrieben (409), der Serverstand bleibt unverändert. Gelesen wird mit starker Konsistenz.
const KEY = 'state.json';
const BASE = 'joga-content';
// Grenze synchroner Netlify Functions: 6 MB je Anfrage und je Antwort. Darüber liefert Netlify 500/502 ohne Aufruf der Function.
export const MAX_BYTES = 6 * 1024 * 1024;
const STRONG = { consistency: 'strong' };
const byteLen = (s) => Buffer.byteLength(s || '', 'utf8');
const json = (obj, status, env, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', ...extra } });
const metaOf = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null, client: (e.metadata || {}).client || null });

export function makeHandler(getStore, opts = {}) {
  const clock = opts.now || (() => new Date());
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
        'x-joga-etag': m.etag || 'none', 'x-joga-rev': String(m.rev), 'x-joga-saved-at': m.savedAt || '', 'x-joga-bytes': String(e ? byteLen(e.data) : 0) } });
    }

    if (req.method === 'POST' && action === 'seed-from-live') {
      if (env !== 'test') return json({ error: 'Nur in der Testumgebung möglich' }, 403, env);
      const raw = await getStore(BASE).get(KEY); // Live nur lesen
      if (!raw) return json({ error: 'Keine Live-Daten gefunden' }, 404, env);
      // Fachliche Prüfstände der Testumgebung bleiben erhalten (03.12.). Bei abweichenden Einträgen gilt der Teststand;
      // die Abweichungen werden gemeldet, nicht still überschrieben.
      // Atomar: Der Teststand, auf dem die Kopie aufbaut, muss der sein, den der Browser zuletzt kannte (x-joga-base-etag),
      // und er darf sich bis zum Schreiben nicht ändern (onlyIfMatch). Sonst 409, nichts wird überschrieben.
      const prev = await store.getWithMetadata(KEY, STRONG);
      const prevTag = prev ? prev.etag : 'none';
      const base = req.headers.get('x-joga-base-etag') || '';
      if (!base) return json({ error: 'Basisstand fehlt. Bitte App neu laden.', code: 'base-missing' }, 428, env);
      if (base !== prevTag) return json({ error: 'Der Teststand wurde inzwischen geändert. Bitte erst neu laden, dann erneut kopieren.', code: 'conflict', server: prev ? metaOf(prev) : null }, 409, env);
      // Pflicht: Sicherung des bisherigen Teststands, geprüft. Scheitert sie, wird nicht kopiert.
      if (prev) {
        const bk = await backupEntry(getStore(storeName(BK_BASE, env)), prev, { env, kind: 'pre-seed', now: clock(), app: appInfo(context), note: 'vor Kopie aus Live' }).catch(e => ({ ok: false, error: String(e && e.message || e) }));
        if (!bk.ok) return json({ error: 'Sicherung des Teststands fehlgeschlagen, deshalb nicht kopiert: ' + bk.error, code: 'backup-failed' }, 500, env);
      }
      const { data, kept, conflicts } = mergeKeepReview(JSON.parse(raw), prev ? parseOr(prev.data) : null);
      const out = JSON.stringify(data);
      const w = await store.set(KEY, out, { metadata: { rev: (prev ? metaOf(prev).rev : 0) + 1, savedAt: new Date().toISOString(), bytes: byteLen(out), client: 'Kopie aus Live' }, ...(prev ? { onlyIfMatch: prevTag } : { onlyIfNew: true }) });
      if (!w || !w.modified) { const cur = await store.getWithMetadata(KEY, STRONG); return json({ error: 'Der Teststand wurde während des Kopierens geändert. Nichts überschrieben.', code: 'conflict', server: cur ? metaOf(cur) : null }, 409, env); }
      await store.setJSON('seeded.json', { at: new Date().toISOString(), bytes: out.length, kept, conflicts });
      return json({ ok: true, copiedAt: new Date().toISOString(), bytes: out.length, kept, conflicts }, 200, env);
    }

    if (req.method === 'PUT') {
      const base = req.headers.get('x-joga-base-etag') || '';
      // Ohne Basisstand kein Schreiben: ältere App-Versionen könnten sonst neuere Stände still überschreiben
      if (!base) return json({ error: 'Die App ist veraltet. Bitte Arbeitsstand sichern und neu laden.', code: 'base-missing' }, 428, env);
      const body = await req.text();
      const bytes = byteLen(body);
      if (bytes > MAX_BYTES) return json({ error: 'Dokument zu groß', code: 'too-large', bytes, maxBytes: MAX_BYTES }, 413, env);
      try { JSON.parse(body); } catch { return json({ error: 'Kein gültiges JSON', code: 'invalid' }, 400, env); }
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
      const r = await store.set(KEY, body, { metadata: { rev, savedAt, bytes, client }, ...cond });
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
const REVIEW_KEYS = ['labReview', 'labLibReview', 'labEdgeReview'];
const KEEP_KEYS = ['labReviewBackups', 'labImportLog'];
const norm = (e) => JSON.stringify(Object.keys(e || {}).filter(k => k !== 'at' && k !== 'via').sort().map(k => [k, e[k]]));
// Live-Daten übernehmen, Prüfstände und Protokolle der Testumgebung behalten
export function mergeKeepReview(live, test) {
  const data = { ...live }; let kept = 0; const conflicts = [];
  if (!test) return { data, kept, conflicts };
  REVIEW_KEYS.forEach(box => {
    if (!test[box] && !live[box]) return;
    const t = test[box] || {}, l = live[box] || {}; const merged = { ...l };
    Object.entries(t).forEach(([k, e]) => { if (l[k] && norm(l[k]) !== norm(e)) conflicts.push(box + ':' + k); merged[k] = e; kept++; });
    data[box] = merged;
  });
  const tb = (test.labSettings || {}).breath; if (tb && Object.keys(tb).length) { const lb = (live.labSettings || {}).breath; if (lb && JSON.stringify(lb) !== JSON.stringify(tb)) conflicts.push('labSettings:breath'); data.labSettings = { ...(live.labSettings || {}), breath: tb }; kept++; }
  KEEP_KEYS.forEach(k => { if (test[k]) data[k] = test[k]; });
  return { data, kept, conflicts };
}

export default makeHandler(storeFactory(blobStore));

// Netlify-Rate-Limiting (alle Tarife): grobe Bremse je IP-Adresse vor der Function. Fehlversuche begrenzt zusätzlich auth.mjs.
export const config = { path: '/api/data', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
