// Speicherarchitektur S1: Konzept-Objekte der Content Engine (/api/ce). Gleiche Schutzregeln wie /api/data:
// APP_PIN, serverseitige Umgebungsregel (TEST/LIVE), Rate-Limiting, bedingtes Schreiben, Schreibsperre bei Wiederherstellung.
// LIVE: Objekte dürfen erst nach ausdrücklicher Freigabe geschrieben werden (Umgebungsvariable CE_OBJECTS_LIVE, Standard aus).
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { storeFactory, BK_BASE } from '../lib/backup.mjs';
import { getConcept, listConcepts, putConcept, markConcept, writeGuard, lockState, validId, CE_PREFIX, isObjectsDoc, refsOf, sha256 } from '../lib/ce-store.mjs';
import { buildJobReport } from '../lib/jobs.mjs';

const BASE = 'joga-content', LAB_BASE = 'joga-lab';
const MAX_BYTES = 6 * 1024 * 1024;
const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
const json = (obj, status, env, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', ...extra } });

export function makeCeHandler(getStore, opts = {}) {
  const clock = opts.now || (() => new Date());
  const liveAllowed = () => opts.liveObjects !== undefined ? !!opts.liveObjects : flagOn(process.env.CE_OBJECTS_LIVE);
  return async (req, context) => {
    const env = dataEnv(req, context);
    const u = new URL(req.url), action = u.searchParams.get('action') || '', id = u.searchParams.get('id') || '';
    const denied = await checkAuth(req, context, getStore, {});
    if (denied) { denied.headers.set('x-joga-data', env); return denied; }
    const store = getStore(storeName(BASE, env));

    // Sperr- und Wiederherstellungsstatus (für die Anzeige „Wiederherstellung unterbrochen“)
    if (req.method === 'GET' && action === 'status') {
      const s = await lockState(store, clock());
      return json({ env, locked: !!s.locked, interrupted: !!s.interrupted, lock: s.lock ? { id: s.lock.id, kind: s.lock.kind, at: s.lock.at, until: s.lock.until } : null, journal: s.journal || null, liveObjects: env === 'live' ? liveAllowed() : null }, 200, env);
    }
    // Metadaten aller Konzept-Objekte (ohne Inhalt): Grundlage für Index-Prüfung und Speicheranzeige
    if (req.method === 'GET' && action === 'list') {
      try { const items = await listConcepts(store); return json({ env, items, count: items.length, bytes: items.reduce((n, x) => n + (x.bytes || 0), 0), consistency: 'strong', complete: items.complete !== false, unreadable: items.unreadable || 0 }, 200, env); }
      catch (e) { return json({ error: 'Liste nicht abrufbar: ' + (e && e.message || e), code: 'list-failed' }, 502, env); }
    }
    // Speichergrößen: Konzept-Objekte und Backups gemessen (Metadaten), Aufträge gezählt; deren Größe wird geschätzt (nicht gelesen)
    if (req.method === 'GET' && action === 'sizes') {
      const out = { env, measured: {} };
      try { const items = await listConcepts(store); const act = items.filter(x => x.state === 'active');
        out.measured.objects = { count: items.length, active: act.length, bytes: items.reduce((n, x) => n + (x.bytes || 0), 0), largest: items.reduce((m, x) => (x.bytes || 0) > (m ? m.bytes : -1) ? { id: x.id, bytes: x.bytes } : m, null) }; } catch (e) { out.measured.objects = { error: String(e && e.message || e) }; }
      try { const bs = getStore(storeName(BK_BASE, env)); const { blobs } = await bs.list({ prefix: 'backups/' }); let bytes = 0, unknown = 0;
        for (const b of blobs) { const m = await bs.getMetadata(b.key); const fb = m && m.metadata && +m.metadata.fileBytes; if (fb) bytes += fb; else unknown++; }
        out.measured.backups = { count: blobs.length, bytes, withoutSize: unknown }; } catch (e) { out.measured.backups = { error: String(e && e.message || e) }; }
      try { const js = getStore(storeName(LAB_BASE, env), { strong: true }); const { blobs } = await js.list({ prefix: 'job/' }); out.measured.jobs = { count: blobs.length, bytes: null, method: 'Anzahl gezählt; Größe wird im Probelauf „KI-Aufträge prüfen“ gemessen' }; }
      catch (e) { out.measured.jobs = { error: String(e && e.message || e) }; }
      return json(out, 200, env);
    }
    // S2a: Probelauf zur Aufbewahrung der KI-Aufträge – nur lesend, nur in der eigenen Umgebung (TEST oder LIVE), keine Schreibzugriffe
    if (req.method === 'GET' && action === 'jobs') {
      try { const lab = getStore(storeName(LAB_BASE, env), { strong: true });
        const r = await buildJobReport({ lab, data: store }, { listConcepts, getConcept, sha256, isObjectsDoc, refsOf }, { now: clock(), env });
        return json(r, 200, env); }
      catch (e) { return json({ error: 'Probelauf nicht möglich: ' + (e && e.message || e), code: 'jobs-failed' }, 502, env); }
    }
    if (req.method === 'GET') {
      if (!validId(id)) return json({ error: 'Ungültige Konzept-ID' }, 400, env);
      const c = await getConcept(store, id); if (!c) return json({ error: 'Konzept-Objekt nicht gefunden', code: 'missing' }, 404, env);
      return new Response(c.raw, { status: 200, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', 'x-joga-etag': c.meta.etag, 'x-joga-rev': String(c.meta.rev), 'x-joga-sha': c.meta.sha || '', 'x-joga-state': c.meta.state, 'x-joga-wid': c.meta.wid || '' } });
    }
    // Schreiben: LIVE nur mit Freigabe; Sperre gilt für alle schreibenden Vorgänge
    if (req.method === 'PUT' || (req.method === 'POST' && action === 'mark')) {
      // Wie /api/data: Ohne Freigabe sind Objekt-Schreibvorgänge in LIVE nur gesperrt, solange LIVE nicht nachweislich (Dokument stark gelesen)
      // im Objektmodus ist. Ein bereits umgestelltes LIVE bleibt so auch nach Entfernen von CE_OBJECTS_LIVE vollständig bearbeitbar.
      if (env === 'live' && !liveAllowed()) {
        let objMode = false; try { objMode = isObjectsDoc(JSON.parse((await store.get('state.json', { consistency: 'strong' })) || '{}')); } catch (e) { objMode = false; }
        if (!objMode) return json({ error: 'Die neue Speicherarchitektur ist in LIVE noch nicht freigegeben.', code: 'live-disabled' }, 403, env);
      }
      const g = await writeGuard(store, clock()); if (g) return json(g, 423, env);
      if (req.method === 'PUT') {
        const raw = await req.text(); if (Buffer.byteLength(raw, 'utf8') > MAX_BYTES) return json({ error: 'Konzept zu groß', code: 'too-large' }, 413, env);
        const r = await putConcept(store, { id, raw, base: req.headers.get('x-joga-base-etag') || '', wid: req.headers.get('x-joga-wid') || '', client: req.headers.get('x-joga-client') || '', now: clock() });
        return json(r, r.status, env);
      }
      let b = {}; try { b = JSON.parse((await req.text()) || '{}'); } catch (e) { b = {}; }
      if (!['removed', 'active'].includes(b.state)) return json({ error: 'Nur „entfernt“ oder „aktiv“ zulässig', code: 'invalid-state' }, 400, env);
      const r = await markConcept(store, { id, state: b.state, reason: b.reason, base: req.headers.get('x-joga-base-etag') || '', wid: req.headers.get('x-joga-wid') || '', now: clock(), client: req.headers.get('x-joga-client') || '' });
      return json(r, r.status, env);
    }
    return json({ error: 'Unbekannte Aktion' }, 400, env);
  };
}
export const CE_KEY_PREFIX = CE_PREFIX;
export default makeCeHandler(storeFactory(blobStore));
export const config = { path: '/api/ce', rateLimit: { windowLimit: 240, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
