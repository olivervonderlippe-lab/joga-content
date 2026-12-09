// Schritt C, D1, D2: Backups erstellen, auflisten, herunterladen, löschen, prüfen und wiederherstellen.
// Zugriff: APP_PIN für Liste, Erstellen, Download, Prüfung, Protokoll. ADMIN_PIN für Löschen, Wiederherstellen und Sperre.
// Live-Wiederherstellung (D2) nur, wenn alle Bedingungen serverseitig erfüllt sind:
// - Schalter LIVE_RESTORE_ENABLED in den Netlify-Umgebungsvariablen (Standard: aus)
// - keine Sperre (sofort wirksam, per Admin-PIN in der App setzbar, ohne Deploy)
// - Quelle ist ein auf dem Server liegendes Live-Backup (keine hochgeladene Datei, kein Test-Backup)
// - Bestätigungswort LIVE WIEDERHERSTELLEN und Admin-PIN
// - Prüfung von Format, Prüfsumme, Datenversion und Pflichtbereichen
// - Basisstand unverändert, geprüfte Vorab-Sicherung, atomares Schreiben mit neuer Revision
// Jeder Versuch wird protokolliert.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv, storeName } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { BUILD_INFO } from '../lib/build-info.mjs';
// Versionskennung je Backup: Commit und Engine-Version aus dem Build, Deploy-ID aus dem Laufzeitkontext
const appInfo = (context) => ({ commit: BUILD_INFO.commit || '', engineVersion: BUILD_INFO.engineVersion || '', builtAt: BUILD_INFO.builtAt || '', deployId: (context && context.deploy && context.deploy.id) || '' });
import { BK_BASE, KINDS, DELETABLE, DATA_VERSION, LIVE_CONFIRM_WORD, verifyBackup, backupEntry, setStatus, readStatus, appendLog, readLog, storeFactory } from '../lib/backup.mjs';
import { createHash } from 'node:crypto';
const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());

const DATA_BASE = 'joga-content', KEY = 'state.json';
const MAX_BYTES = 6 * 1024 * 1024;
const STRONG = { consistency: 'strong' };
const json = (obj, status, env, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'x-joga-data': env, 'cache-control': 'no-store', ...extra } });
const validKey = (k) => /^backups\/(daily|monthly|manual|pre-restore|pre-seed)\/[A-Za-z0-9._-]+\.json$/.test(k || '');
const metaOf = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null });

export function makeBackupHandler(getStore, opts = {}) {
  const clock = opts.now || (() => new Date());
  // Zur Laufzeit gelesen; in Tests überschreibbar
  const liveSwitch = () => opts.liveRestoreEnabled !== undefined ? !!opts.liveRestoreEnabled : flagOn(process.env.LIVE_RESTORE_ENABLED);
  return async (req, context) => {
    const env = dataEnv(req, context);
    const u = new URL(req.url), action = u.searchParams.get('action') || '', key = u.searchParams.get('key') || '';
    const admin = req.method === 'DELETE' || action === 'restore' || action === 'restore-lock';
    const denied = await checkAuth(req, context, getStore, { admin });
    if (denied) { denied.headers.set('x-joga-data', env); return denied; }
    const dstore = getStore(storeName(DATA_BASE, env)), bstore = getStore(storeName(BK_BASE, env));
    // Darf in dieser Umgebung wiederhergestellt werden? Test: immer. Live: Schalter an und nicht gesperrt.
    const restoreRule = async () => {
      if (env === 'test') return { allowed: true, reason: 'erlaubt' };
      const st = await readStatus(bstore);
      if (!liveSwitch()) return { allowed: false, code: 'live-restore-disabled', reason: 'Live-Wiederherstellung ist ausgeschaltet (Umgebungsvariable LIVE_RESTORE_ENABLED).', lock: st.restoreLock || null, switchOn: false };
      if (st.restoreLock) return { allowed: false, code: 'live-restore-locked', reason: 'Live-Wiederherstellung ist gesperrt seit ' + st.restoreLock.at + '.', lock: st.restoreLock, switchOn: true };
      return { allowed: true, reason: 'erlaubt', lock: null, switchOn: true };
    };
    const ipHash = (context && context.ip) ? createHash('sha256').update(String(context.ip)).digest('hex').slice(0, 10) : '';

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
      const status = await readStatus(bstore), rule = await restoreRule();
      return json({ env, backups: items, count: items.length, status, restoreAllowed: rule.allowed, restore: { allowed: rule.allowed, reason: rule.reason, code: rule.code || null, switchOn: env === 'test' ? null : rule.switchOn, lock: rule.lock || null, fileAllowed: env === 'test', confirmWord: env === 'live' ? LIVE_CONFIRM_WORD : 'WIEDERHERSTELLEN', dataVersion: DATA_VERSION } }, 200, env);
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

    // Live: nur Backups, die auf dem Live-Server liegen und als Live-Backup gekennzeichnet sind
    const sourceRule = (s, v) => {
      if (s.from === 'Datei') return { code: 'source-file-blocked', error: 'Auf Live wird nur aus Backups wiederhergestellt, die auf dem Server liegen, nicht aus hochgeladenen Dateien.' };
      if (v.head && v.head.env !== 'live') return { code: 'source-env', error: 'Nur Live-Backups dürfen auf Live wiederhergestellt werden (Quelle: ' + (v.head.env || 'unbekannt') + ').' };
      return null;
    };

    if (req.method === 'GET' && action === 'restore-log') return json({ env, log: await readLog(bstore) }, 200, env);

    // Sofortige Sperre bzw. Freigabe der Live-Wiederherstellung (ohne Deploy). Die Freigabe wirkt nur, wenn der Schalter an ist.
    if (req.method === 'POST' && action === 'restore-lock') {
      let body = {}; try { body = JSON.parse((await req.text()) || '{}'); } catch (e) { body = {}; }
      const locked = body.locked !== false, at = clock().toISOString();
      await setStatus(bstore, { restoreLock: locked ? { at, by: ipHash } : null });
      const st = await readStatus(bstore); if (!!st.restoreLock !== locked) return json({ error: 'Sperre konnte nicht gespeichert werden', code: 'lock-failed' }, 500, env);
      await appendLog(bstore, { at, env, action: locked ? 'gesperrt' : 'entsperrt', result: 'ok', by: ipHash });
      return json({ ok: true, locked, at }, 200, env);
    }

    if (req.method === 'POST' && action === 'check') {
      const s = await source(); if (s.error) return json({ error: s.error }, 400, env); if (s.text == null) return json({ error: 'Backup nicht gefunden' }, 404, env);
      const v = verifyBackup(s.text, { maxBytes: MAX_BYTES, dataVersion: DATA_VERSION });
      const rule = await restoreRule(), src = env === 'live' ? sourceRule(s, v) : null;
      const allowed = rule.allowed && !src;
      return json({ ok: v.ok && allowed, valid: v.ok, errors: v.errors, head: v.head, restore: allowed ? 'erlaubt' : 'gesperrt', reason: src ? src.error : rule.reason, from: s.from }, 200, env);
    }

    if (req.method === 'POST' && action === 'restore') {
      const at = clock().toISOString(), logBase = { at, env, action: 'wiederherstellen', source: key || 'Datei', by: ipHash };
      const deny = async (status, code, error, extra = {}) => { await appendLog(bstore, { ...logBase, result: 'abgelehnt', code, error, ...extra }); return json({ error, code, ...extra }, status, env); };
      const rule = await restoreRule();
      if (!rule.allowed) return deny(403, env === 'live' && !rule.switchOn ? 'live-restore-blocked' : rule.code, rule.reason);
      const s = await source(); if (s.error) return deny(400, 'invalid-key', s.error); if (s.text == null) return deny(404, 'not-found', 'Backup nicht gefunden');
      const v = verifyBackup(s.text, { maxBytes: MAX_BYTES, dataVersion: DATA_VERSION });
      if (env === 'live') {
        const src = sourceRule(s, v); if (src) return deny(403, src.code, src.error);
        if ((req.headers.get('x-joga-confirm') || '') !== LIVE_CONFIRM_WORD) return deny(400, 'confirm-missing', 'Bestätigungswort fehlt oder ist falsch.');
      }
      if (!v.ok) return deny(422, 'invalid', 'Backup ungültig: ' + v.errors.join('; '), { errors: v.errors });
      const base = req.headers.get('x-joga-base-etag') || '';
      if (!base) return deny(428, 'base-missing', 'Basisstand fehlt');
      const cur = await dstore.getWithMetadata(KEY, STRONG);
      const curTag = cur ? cur.etag : 'none';
      if (base !== curTag) return deny(409, 'conflict', 'Der aktuelle Stand wurde seit der Vorschau geändert. Bitte neu prüfen.', { server: cur ? metaOf(cur) : null });
      // Pflicht: Vorab-Sicherung des aktuellen Stands, geschrieben und geprüft. Sonst keine Wiederherstellung.
      let pre = null;
      if (cur) {
        pre = await backupEntry(bstore, cur, { env, kind: 'pre-restore', now: clock(), app: appInfo(context), note: 'vor Wiederherstellung von ' + (v.head.id || s.from) }).catch(e => ({ ok: false, error: String(e && e.message || e) }));
        if (!pre.ok) return deny(500, 'backup-failed', 'Vorab-Sicherung fehlgeschlagen, deshalb keine Wiederherstellung: ' + pre.error);
      }
      const rev = (cur ? metaOf(cur).rev : 0) + 1, savedAt = clock().toISOString();
      const w = await dstore.set(KEY, v.raw, { metadata: { rev, savedAt, bytes: Buffer.byteLength(v.raw, 'utf8'), client: 'Wiederherstellung ' + (v.head.id || s.from) }, ...(cur ? { onlyIfMatch: curTag } : { onlyIfNew: true }) });
      if (!w || !w.modified) return deny(409, 'conflict', 'Der aktuelle Stand wurde während der Wiederherstellung geändert. Nichts überschrieben.', { preRestore: pre && pre.key });
      const log = await appendLog(bstore, { ...logBase, result: 'ok', restored: v.head.id || s.from, checksum: v.head.checksum, counts: v.head.counts, before: cur ? metaOf(cur) : null, after: { etag: w.etag, rev, savedAt }, preRestore: pre ? pre.key : null });
      if (!log.ok) await setStatus(bstore, { lastAutoError: { at: savedAt, kind: 'restore-log', error: log.error } });
      return json({ ok: true, etag: w.etag, rev, savedAt, restored: v.head.id || s.from, preRestore: pre ? pre.key : null, checksum: v.head.checksum, logged: log.ok }, 200, env);
    }

    return json({ error: 'Unbekannte Aktion' }, 400, env);
  };
}

export default makeBackupHandler(storeFactory(blobStore));
export const config = { path: '/api/backup', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
