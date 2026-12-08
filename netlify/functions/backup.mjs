// Schritt C + D1: Backups erstellen, auflisten, herunterladen, löschen, prüfen und (nur Testumgebung) wiederherstellen.
// Zugriff: APP_PIN für Liste, Erstellen, Download, Prüfung. ADMIN_PIN für Löschen und Wiederherstellen.
// Wiederherstellung ist serverseitig auf die Testumgebung beschränkt (Live: 403), unabhängig von der Oberfläche.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { BUILD_INFO } from '../lib/build-info.mjs';
// Versionskennung je Backup: Commit und Engine-Version aus dem Build, Deploy-ID aus dem Laufzeitkontext
const appInfo = (context) => ({ commit: BUILD_INFO.commit || '', engineVersion: BUILD_INFO.engineVersion || '', builtAt: BUILD_INFO.builtAt || '', deployId: (context && context.deploy && context.deploy.id) || '' });
import { BK_BASE, KINDS, DELETABLE, verifyBackup, backupEntry, setStatus, storeFactory } from '../lib/backup.mjs';

const DATA_BASE = 'joga-content', KEY = 'state.json';
const MAX_BYTES = 6 * 1024 * 1024;
const STRONG = { consistency: 'strong' };
const json = (obj, status, env, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', ...extra } });
const validKey = (k) => /^backups\/(daily|monthly|manual|pre-restore|pre-seed)\/[A-Za-z0-9._-]+\.json$/.test(k || '');
const metaOf = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null });

export function makeBackupHandler(getStore, opts = {}) {
  const clock = opts.now || (() => new Date());
  return async (req, context) => {
    const env = dataEnv(req, context);
    const u = new URL(req.url), action = u.searchParams.get('action') || '', key = u.searchParams.get('key') || '';
    const admin = req.method === 'DELETE' || action === 'restore';
    const denied = await checkAuth(req, context, getStore, { admin });
    if (denied) { denied.headers.set('x-joga-data', env); return denied; }
    const dstore = getStore(storeName(DATA_BASE, env)), bstore = getStore(storeName(BK_BASE, env));

    if (req.method === 'GET' && action === 'list') {
      // Fehler werden als Fehler gemeldet, nie als leere Liste. Ein Backup ohne lesbare Metadaten erscheint trotzdem (Art aus dem Schlüssel).
      let blobs;
      try { ({ blobs } = await bstore.list({ prefix: 'backups/' })); } catch (e) { return json({ error: 'Backup-Liste nicht abrufbar: ' + (e && e.message || e), code: 'list-failed' }, 502, env); }
      const items = [];
      for (const b of blobs) {
        const kind = b.key.split('/')[1];
        let m = null; try { m = await bstore.getMetadata(b.key, STRONG); } catch (e) { m = null; }
        const md = (m && m.metadata) || {};
        items.push({ key: b.key, kind, id: b.key.replace(/^backups\//, '').replace(/\.json$/, ''), ...md, kindLabel: KINDS[md.kind || kind] || kind, deletable: DELETABLE.includes(md.kind || kind), metaMissing: !m || !md.kind });
      }
      items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      let status = {}; try { status = JSON.parse((await bstore.get('status.json', STRONG)) || '{}'); } catch (e) { status = {}; }
      return json({ env, backups: items, count: items.length, status, restoreAllowed: env === 'test' }, 200, env);
    }

    if (req.method === 'POST' && action === 'create') {
      const entry = await dstore.getWithMetadata(KEY, STRONG);
      if (!entry) return json({ error: 'Kein Dokument vorhanden' }, 404, env);
      const r = await backupEntry(bstore, entry, { env, kind: 'manual', now: clock(), app: appInfo(context), note: (req.headers.get('x-joga-note') || '').slice(0, 120) });
      if (!r.ok) { await setStatus(bstore, { lastAutoError: { at: clock().toISOString(), kind: 'manual', error: r.error } }); return json({ error: 'Backup fehlgeschlagen: ' + r.error, code: 'backup-failed' }, 500, env); }
      return json({ ok: true, key: r.key, id: r.id }, 200, env);
    }

    if (req.method === 'GET' && action === 'download') {
      if (!validKey(key)) return json({ error: 'Ungültiger Schlüssel' }, 400, env);
      const text = await bstore.get(key, STRONG);
      if (text == null) return json({ error: 'Backup nicht gefunden' }, 404, env);
      // Nur geprüfte Backups werden als Datei ausgeliefert. Ein beschädigtes Backup wird nicht als verwendbare Sicherung angeboten.
      const v = verifyBackup(text);
      if (!v.ok) return json({ error: 'Dieses Backup ist beschädigt und wird nicht als Sicherung ausgeliefert: ' + v.errors.join('; '), code: 'corrupt', errors: v.errors }, 422, env);
      return new Response(text, { status: 200, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', 'x-joga-backup-ok': '1', 'content-disposition': 'attachment; filename="joga-backup-' + env + '-' + key.split('/').slice(1).join('-') + '"' } });
    }

    if (req.method === 'DELETE') {
      if (!validKey(key)) return json({ error: 'Ungültiger Schlüssel' }, 400, env);
      const kind = key.split('/')[1];
      if (!DELETABLE.includes(kind)) return json({ error: KINDS[kind] + 'en werden nur über die Aufbewahrungsregel entfernt.', code: 'not-deletable' }, 403, env);
      if (!(await bstore.getMetadata(key, STRONG))) return json({ error: 'Backup nicht gefunden' }, 404, env);
      await bstore.delete(key);
      return json({ ok: true, deleted: key }, 200, env);
    }

    // Quelle: Server-Backup (key) oder hochgeladene Backup-Datei (Body)
    const source = async () => key ? (validKey(key) ? { text: await bstore.get(key, STRONG), from: key } : { error: 'Ungültiger Schlüssel' }) : { text: await req.text(), from: 'Datei' };

    if (req.method === 'POST' && action === 'check') {
      const s = await source(); if (s.error) return json({ error: s.error }, 400, env); if (s.text == null) return json({ error: 'Backup nicht gefunden' }, 404, env);
      const v = verifyBackup(s.text, { maxBytes: MAX_BYTES });
      const envRule = env === 'test' ? 'erlaubt' : 'gesperrt';
      return json({ ok: v.ok && env === 'test', valid: v.ok, errors: v.errors, head: v.head, restore: envRule, from: s.from }, 200, env);
    }

    if (req.method === 'POST' && action === 'restore') {
      // In diesem Entwicklungsschritt ausschließlich in der Testumgebung (serverseitig erzwungen)
      if (env !== 'test') return json({ error: 'Wiederherstellung auf Live ist in diesem Entwicklungsschritt gesperrt.', code: 'live-restore-blocked' }, 403, env);
      const s = await source(); if (s.error) return json({ error: s.error }, 400, env); if (s.text == null) return json({ error: 'Backup nicht gefunden' }, 404, env);
      const v = verifyBackup(s.text, { maxBytes: MAX_BYTES });
      if (!v.ok) return json({ error: 'Backup ungültig: ' + v.errors.join('; '), code: 'invalid', errors: v.errors }, 422, env);
      const base = req.headers.get('x-joga-base-etag') || '';
      if (!base) return json({ error: 'Basisstand fehlt', code: 'base-missing' }, 428, env);
      const cur = await dstore.getWithMetadata(KEY, STRONG);
      const curTag = cur ? cur.etag : 'none';
      if (base !== curTag) return json({ error: 'Der aktuelle Stand wurde seit der Vorschau geändert. Bitte neu prüfen.', code: 'conflict', server: cur ? metaOf(cur) : null }, 409, env);
      // Pflicht: Vorab-Sicherung des aktuellen Stands, geschrieben und geprüft. Sonst keine Wiederherstellung.
      let pre = null;
      if (cur) {
        pre = await backupEntry(bstore, cur, { env, kind: 'pre-restore', now: clock(), app: appInfo(context), note: 'vor Wiederherstellung von ' + (v.head.id || s.from) }).catch(e => ({ ok: false, error: String(e && e.message || e) }));
        if (!pre.ok) return json({ error: 'Vorab-Sicherung fehlgeschlagen, deshalb keine Wiederherstellung: ' + pre.error, code: 'backup-failed' }, 500, env);
      }
      const rev = (cur ? metaOf(cur).rev : 0) + 1, savedAt = clock().toISOString();
      const w = await dstore.set(KEY, v.raw, { metadata: { rev, savedAt, bytes: Buffer.byteLength(v.raw, 'utf8'), client: 'Wiederherstellung ' + (v.head.id || s.from) }, ...(cur ? { onlyIfMatch: curTag } : { onlyIfNew: true }) });
      if (!w || !w.modified) return json({ error: 'Der aktuelle Stand wurde während der Wiederherstellung geändert. Nichts überschrieben.', code: 'conflict', preRestore: pre && pre.key }, 409, env);
      return json({ ok: true, etag: w.etag, rev, savedAt, restored: v.head.id || s.from, preRestore: pre ? pre.key : null, checksum: v.head.checksum }, 200, env);
    }

    return json({ error: 'Unbekannte Aktion' }, 400, env);
  };
}

export default makeBackupHandler(storeFactory(blobStore));
export const config = { path: '/api/backup', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
