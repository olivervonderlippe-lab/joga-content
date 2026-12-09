// Schritt C + D1: vollständige Backups des App-Dokuments in Netlify Blobs.
// Stores: joga-backups (Live) und joga-backups-test (Previews), über dieselbe serverseitige Umgebungsregel wie die Daten.
// Schlüssel nach Art: backups/<art>/<name>.json  · Arten: daily, monthly, manual, pre-restore, pre-seed
// Inhalt: Backup-Format joga-backup v1 (Kopf + Dokument unverändert als Text, damit die Prüfsumme byte-genau prüfbar bleibt).
// Metadaten (max. 2 KB je Objekt) nur kompakt für die Liste.
// Jede neue Sicherung wird nach dem Schreiben zurückgelesen und geprüft. Ältere werden erst danach entfernt,
// und nur bei den Arten mit Aufbewahrungsregel (daily 30, monthly 12, pre-seed 10). manual und pre-restore nie automatisch.
import { createHash, randomBytes } from 'node:crypto';

export const BK_BASE = 'joga-backups';
export const FORMAT = 'joga-backup', FORMAT_VERSION = 1;
export const KINDS = { daily: 'Tagessicherung', monthly: 'Monatssicherung', manual: 'Manuell', 'pre-restore': 'Vor Wiederherstellung', 'pre-seed': 'Vor Live-Kopie' };
export const KEEP = { daily: 30, monthly: 12, 'pre-seed': 10 };
export const DELETABLE = ['manual', 'pre-restore', 'pre-seed'];
export const REQUIRED = ['content', 'reels'];
export const DATA_VERSION = 1; // höchste Datenversion (Feld v im Dokument), die diese App-Version übernehmen kann
export const LIVE_CONFIRM_WORD = 'LIVE WIEDERHERSTELLEN';
const LOG_KEY = 'restore-log.json', LOG_KEEP = 200;
const STRONG = { consistency: 'strong' };

// Backup-Stores immer stark konsistent öffnen. Ursache des Abnahmefehlers (07.12.2026): Ohne Angabe nutzt @netlify/blobs
// für list() und getMetadata() den zwischengespeicherten Edge-Zugang (eventual consistency, Aktualisierung bis zu 60 s).
// Die Liste lieferte so den Stand vor dem Erstellen (leer), obwohl das Backup dauerhaft gespeichert und geprüft war.
// Mit consistency: 'strong' auf Store-Ebene gehen auch list() und getMetadata() an den nicht zwischengespeicherten Zugang.
export const storeFactory = (blobStore) => (name) => String(name).startsWith(BK_BASE) ? blobStore({ name, consistency: 'strong' }) : blobStore(name);
export const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
export const berlinDate = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const byteLen = (s) => Buffer.byteLength(s || '', 'utf8');
const metaOf = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null, client: (e.metadata || {}).client || null });

export function countsOf(doc) {
  const len = (x) => Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0;
  return { content: len(doc.content), labIdeas: len(doc.labIdeas), labReview: len(doc.labReview), labRunIndex: len(doc.labRunIndex), labFeedback: len(doc.labFeedback), labEngineRuns: len(doc.labEngineRuns), moves: len(doc.moves), keys: Object.keys(doc).length };
}
export function keyFor(kind, now, id) {
  if (kind === 'daily') return 'backups/daily/' + berlinDate(now) + '.json';
  if (kind === 'monthly') return 'backups/monthly/' + berlinDate(now).slice(0, 7) + '.json';
  return 'backups/' + kind + '/' + now.toISOString().replace(/[:.]/g, '-') + '-' + (id || randomBytes(3).toString('hex')) + '.json';
}
// Backup-Datei aus dem gelesenen Dokument (Text + ETag + Metadaten derselben Version: konsistenter Schnappschuss)
export function buildBackup({ raw, entry, env, kind, now, app, note }) {
  const doc = JSON.parse(raw);
  const key = keyFor(kind, now);
  const id = key.replace(/^backups\//, '').replace(/\.json$/, '');
  const head = { format: FORMAT, formatVersion: FORMAT_VERSION, id, kind, createdAt: now.toISOString(), env, app: { commit: (app && app.commit) || '', engineVersion: (app && app.engineVersion) || '', builtAt: (app && app.builtAt) || '', deployId: (app && app.deployId) || '' }, source: entry ? metaOf(entry) : null, counts: countsOf(doc), bytes: byteLen(raw), checksum: sha256(raw), note: note || '' };
  const body = JSON.stringify({ ...head, data: raw });
  const metadata = { id, kind, createdAt: head.createdAt, env, rev: head.source ? head.source.rev : 0, bytes: head.bytes, checksum: head.checksum, content: head.counts.content, fileBytes: byteLen(body), commit: head.app.commit.slice(0, 12) };
  return { key, id, head, body, metadata };
}
// Vollständige Prüfung einer Backup-Datei: Format, Version, Prüfsumme, lesbares Dokument, Pflichtbereiche, Größe
export function verifyBackup(text, opts = {}) {
  const errors = []; let f = null;
  try { f = JSON.parse(text); } catch (e) { return { ok: false, errors: ['Keine gültige JSON-Datei'] }; }
  if (!f || f.format !== FORMAT) errors.push('Kein JOGA-Backup (Format „' + (f && f.format) + '“)');
  else if (typeof f.formatVersion !== 'number' || f.formatVersion > FORMAT_VERSION) errors.push('Formatversion ' + (f && f.formatVersion) + ' wird von dieser App-Version nicht unterstützt (bis ' + FORMAT_VERSION + ')');
  if (f && typeof f.data !== 'string') errors.push('Dokument fehlt');
  let doc = null;
  if (f && typeof f.data === 'string') {
    if (sha256(f.data) !== f.checksum) errors.push('Prüfsumme stimmt nicht: Datei beschädigt oder verändert');
    if (byteLen(f.data) !== f.bytes) errors.push('Größe stimmt nicht mit der Angabe überein');
    try { doc = JSON.parse(f.data); } catch (e) { errors.push('Dokument nicht lesbar'); }
    if (doc && (typeof doc !== 'object' || Array.isArray(doc))) { errors.push('Dokument hat keine gültige Struktur'); doc = null; }
    // Inhaltliche Mindestanforderungen nur für die Wiederherstellung; beim Sichern zählt, dass der Stand unverändert erhalten ist
    if (doc && opts.schema !== false) { REQUIRED.forEach(k => { if (!(k in doc)) errors.push('Pflichtbereich „' + k + '“ fehlt'); }); if (!Array.isArray(doc.content)) errors.push('Content-Pieces haben keine gültige Struktur'); }
    // Datenversion: nur für die Wiederherstellung. Fehlt sie oder ist sie neuer als diese App, wird nicht übernommen.
    if (doc && opts.dataVersion) { if (!Number.isInteger(doc.v) || doc.v < 1) errors.push('Datenversion fehlt oder ist ungültig'); else if (doc.v > opts.dataVersion) errors.push('Datenversion ' + doc.v + ' ist neuer als diese App (bis ' + opts.dataVersion + ')'); }
    if (opts.maxBytes && byteLen(f.data) > opts.maxBytes) errors.push('Dokument zu groß für die Übertragung');
  }
  const head = f ? { id: f.id, kind: f.kind, createdAt: f.createdAt, env: f.env, formatVersion: f.formatVersion, source: f.source, counts: f.counts, bytes: f.bytes, checksum: f.checksum } : null;
  return { ok: errors.length === 0, errors, head, raw: f && typeof f.data === 'string' ? f.data : null, doc };
}
// Schreiben + Zurücklesen + Prüfen. onlyIfNew: Tages-/Monatssicherung entsteht bei gleichzeitigen Anfragen genau einmal.
export async function writeVerified(bstore, b, { onlyIfNew } = {}) {
  const w = await bstore.set(b.key, b.body, { metadata: b.metadata, ...(onlyIfNew ? { onlyIfNew: true } : {}) });
  if (onlyIfNew && (!w || !w.modified)) return { ok: true, existed: true, key: b.key };
  if (!w || !w.modified) return { ok: false, error: 'Sicherung nicht geschrieben', key: b.key };
  const back = await bstore.get(b.key, STRONG);
  const v = verifyBackup(back || '', { schema: false });
  if (!v.ok || v.head.checksum !== b.head.checksum) return { ok: false, error: 'Prüfung nach dem Schreiben fehlgeschlagen: ' + (v.errors.join('; ') || 'abweichende Prüfsumme'), key: b.key };
  return { ok: true, key: b.key, id: b.id };
}
// Aufbewahrung: nur nach erfolgreich geprüfter neuer Sicherung aufrufen; entfernt die ältesten über der Anzahl
export async function prune(bstore, kind) {
  const keep = KEEP[kind]; if (!keep) return { removed: [] };
  const { blobs } = await bstore.list({ prefix: 'backups/' + kind + '/' }); // stark konsistent über storeFactory
  const keys = blobs.map(b => b.key).sort();
  const remove = keys.slice(0, Math.max(0, keys.length - keep));
  for (const k of remove) await bstore.delete(k);
  return { removed: remove };
}
// Sicherung eines gelesenen Stands anlegen (inkl. Prüfung und Aufbewahrung)
export async function backupEntry(bstore, entry, { env, kind, now, app, note, onlyIfNew }) {
  const b = buildBackup({ raw: entry.data, entry, env, kind, now, app, note });
  const r = await writeVerified(bstore, b, { onlyIfNew });
  if (r.ok && !r.existed) r.pruned = (await prune(bstore, kind)).removed;
  return r;
}
// Tages- und Monatssicherung. Tatsächliches Verhalten:
// - Ausgelöst vom ersten Speicherversuch des Tages (Europe/Berlin), noch vor dessen atomarem Schreiben, unabhängig davon,
//   ob dieser Versuch danach gelingt oder (z. B. wegen veraltetem Stand) abgelehnt wird.
// - Gesichert wird der in diesem Moment gespeicherte Serverstand; Inhalt, ETag und Revision stammen aus EINEM Lesevorgang
//   und sind in source eindeutig zugeordnet.
// - Weil jeder Speichervorgang erst nach dieser Prüfung schreibt, ist das der Stand vor der ersten erfolgreichen Änderung
//   des Tages. Ausnahme: Scheitert die Sicherung, wird trotzdem gespeichert; der nächste Speichervorgang holt sie nach und
//   sichert dann den zu diesem Zeitpunkt aktuellen Stand (im Backup als „nachgeholt“ vermerkt, Fehler im Status gemeldet).
// Fehler werden zurückgegeben, nie geworfen.
export async function dailyBeforeWrite(dstore, bstore, key, { env, now, app }) {
  try {
    const dk = keyFor('daily', now);
    if (await bstore.getMetadata(dk, STRONG)) return { ok: true, skipped: true };
    const entry = await dstore.getWithMetadata(key, STRONG);
    if (!entry) return { ok: true, skipped: true };
    let note = 'Stand vor der ersten erfolgreichen Änderung am ' + berlinDate(now);
    try { const st = JSON.parse((await bstore.get('status.json', STRONG)) || '{}'); const e = st.lastAutoError;
      if (e && e.kind === 'daily' && berlinDate(new Date(e.at)) === berlinDate(now)) note = 'Nachgeholt am ' + berlinDate(now) + ': der erste Versuch des Tages ist fehlgeschlagen; gesichert ist der Stand zum Zeitpunkt des Nachholens'; } catch (e) { /* Status nur Zusatzinfo */ }
    const d = await backupEntry(bstore, entry, { env, kind: 'daily', now, app, note, onlyIfNew: true });
    if (!d.ok) return d;
    const mk = keyFor('monthly', now);
    if (!(await bstore.getMetadata(mk, STRONG))) { const m = await backupEntry(bstore, entry, { env, kind: 'monthly', now, app, onlyIfNew: true }); if (!m.ok) return m; }
    return { ok: true, created: !d.existed, key: d.key };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
export async function setStatus(bstore, patch) { try { const cur = JSON.parse((await bstore.get('status.json', STRONG)) || '{}'); await bstore.set('status.json', JSON.stringify({ ...cur, ...patch })); } catch (e) { /* Status ist nur Anzeige */ } }
// Protokoll aller Wiederherstellungsversuche (auch abgelehnter), neueste zuerst, begrenzt. Fehler werden zurückgegeben, nie geworfen.
export async function readLog(bstore) { try { const l = JSON.parse((await bstore.get(LOG_KEY, STRONG)) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
export async function appendLog(bstore, entry) {
  try { const l = await readLog(bstore); l.unshift(entry); await bstore.set(LOG_KEY, JSON.stringify(l.slice(0, LOG_KEEP))); return { ok: true }; }
  catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
export async function readStatus(bstore) { try { return JSON.parse((await bstore.get('status.json', STRONG)) || '{}'); } catch (e) { return {}; } }
