// Speicherarchitektur S1: Konzept-Objekte der Content Engine im bestehenden umgebungsspezifischen Store (joga-content / joga-content-test).
// - Ein Konzeptlauf (inkl. Ausarbeitungen, Versionen, Reviews, Prüfbefunden, Auftragsreferenzen) = ein Objekt unter ce/<konzeptId>.json.
//   Inhalt unverändert im bisherigen Format; Metadaten: id, rev (je Objekt aufsteigend), sha (sha256 des Inhalts), bytes, wid (Schreib-ID),
//   prevSha, savedAt, client, state (active | removed | excluded), reason.
// - Schreiben nur bedingt (onlyIfNew bzw. onlyIfMatch auf den bekannten ETag). Gleiche Schreib-ID = derselbe Speichervorgang (Wiederholung
//   nach Verbindungsabbruch oder Neuladen): wird nicht doppelt ausgeführt, sondern bestätigt.
// - Schreibsperre der Umgebung (lock.json): während einer Wiederherstellung lehnen ALLE schreibenden Endpunkte dieser Umgebung ab (423):
//   Zustandsdokument, Konzept-Objekte, Kopie aus Live, Backups anlegen. Lesen bleibt möglich.
// - Nichts wird physisch gelöscht: entfernte oder durch Wiederherstellung ausgeschlossene Objekte werden nur markiert.
import { createHash, randomBytes } from 'node:crypto';

export const CE_PREFIX = 'ce/';
export const LOCK_KEY = 'lock.json';
export const JOURNAL_KEY = 'restore-journal.json';
export const STATES = ['active', 'removed', 'excluded'];
export const LOCK_TTL_MS = 15 * 60 * 1000; // abgelaufene Sperre gilt nur mit abgeschlossenem Protokoll als frei (siehe lockState)
const STRONG = { consistency: 'strong' };
export const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
export const byteLen = (s) => Buffer.byteLength(s || '', 'utf8');
export const keyOf = (id) => CE_PREFIX + id + '.json';
export const validId = (id) => /^[A-Za-z0-9_-]{1,80}$/.test(String(id || ''));
export const idOfKey = (k) => String(k).startsWith(CE_PREFIX) && k.endsWith('.json') ? k.slice(CE_PREFIX.length, -5) : null;
export const newId = () => randomBytes(6).toString('hex');
const metaOf = (e) => { const m = (e && e.metadata) || {}; return { etag: (e && e.etag) || '', id: m.id || null, rev: +m.rev || 0, sha: m.sha || null, bytes: +m.bytes || 0, wid: m.wid || null, prevSha: m.prevSha || null, savedAt: m.savedAt || null, client: m.client || null, state: m.state || 'active', reason: m.reason || null }; };
export { metaOf as objMeta };

// ---------- Sperre ----------
export async function readLock(store) { try { const e = await store.getWithMetadata(LOCK_KEY, STRONG); if (!e) return null; const l = JSON.parse(e.data); return { ...l, etag: e.etag }; } catch (e) { return null; } }
export async function readJournal(store) { try { const t = await store.get(JOURNAL_KEY, STRONG); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
// Eine Sperre bleibt wirksam, solange das zugehörige Protokoll nicht abgeschlossen ist – auch nach Ablauf der Frist. So kann eine
// unterbrochene Wiederherstellung nie stillschweigend überschrieben werden; erst „Fortsetzen“ oder „Zurücksetzen“ gibt frei.
export async function lockState(store, now = new Date()) {
  const lock = await readLock(store); if (!lock) return { locked: false };
  const j = await readJournal(store);
  const expired = Date.parse(lock.until || 0) < now.getTime();
  const open = !!(j && j.id === lock.id && !['done', 'rolled-back'].includes(j.state));
  return { locked: !expired || open, lock, journal: j, expired, interrupted: expired && open };
}
// Schreibschutz für jeden schreibenden Endpunkt. Rückgabe null = frei, sonst Antwort-Daten für 423.
export async function writeGuard(store, now = new Date(), allowId = null) {
  const s = await lockState(store, now);
  if (!s.locked || (allowId && s.lock && s.lock.id === allowId)) return null;
  return { error: s.interrupted ? 'Eine Wiederherstellung wurde unterbrochen. Speichern ist gesperrt, bis sie fortgesetzt oder zurückgesetzt wird.' : 'Wiederherstellung läuft. Speichern ist kurz gesperrt; deine Änderungen bleiben lokal gesichert.',
    code: s.interrupted ? 'restore-interrupted' : 'locked-restore', lock: { id: s.lock.id, kind: s.lock.kind, at: s.lock.at, until: s.lock.until }, journal: s.journal ? { id: s.journal.id, state: s.journal.state } : null };
}
export async function acquireLock(store, { kind, id, now = new Date(), ttlMs = LOCK_TTL_MS, note }) {
  const body = JSON.stringify({ kind, id, at: now.toISOString(), until: new Date(now.getTime() + ttlMs).toISOString(), note: note || '' });
  const w = await store.set(LOCK_KEY, body, { onlyIfNew: true });
  if (w && w.modified) return { ok: true, etag: w.etag };
  const s = await lockState(store, now);
  if (s.locked) return { ok: false, lock: s.lock, journal: s.journal || null };
  const w2 = await store.set(LOCK_KEY, body, { onlyIfMatch: s.lock.etag }); // abgelaufen und Protokoll abgeschlossen: übernehmen
  return w2 && w2.modified ? { ok: true, etag: w2.etag, replaced: s.lock.id } : { ok: false, lock: s.lock };
}
export async function releaseLock(store, id) { const l = await readLock(store); if (l && l.id === id) await store.delete(LOCK_KEY); return { ok: true }; }

// ---------- Konzept-Objekte ----------
export async function getConcept(store, id) { const e = await store.getWithMetadata(keyOf(id), STRONG); return e ? { raw: e.data, meta: metaOf(e) } : null; }
export async function headConcept(store, id) { const e = await store.getMetadata(keyOf(id), STRONG); return e ? metaOf(e) : null; }
export async function listConcepts(store) {
  const { blobs } = await store.list({ prefix: CE_PREFIX });
  const out = []; let unreadable = 0;
  for (const b of blobs) { const id = idOfKey(b.key); if (!id) continue; const m = await store.getMetadata(b.key, STRONG); if (m) out.push({ key: b.key, ...metaOf(m), id: metaOf(m).id || id }); else unreadable++; }
  out.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  // Unvollständig, wenn gelistete Objekte keine Metadaten liefern: Aufrufer dürfen darauf weder reparieren, ausschließen noch löschen
  out.unreadable = unreadable; out.complete = unreadable === 0;
  return out;
}
// Bedingtes Schreiben mit Wiederholungsschutz. base: 'none' (neu) oder ETag. wid: Schreib-ID des Clients (für denselben Speichervorgang stabil).
export async function putConcept(store, { id, raw, base, wid, client, now = new Date(), state = 'active', reason = null }) {
  if (!validId(id)) return { status: 400, error: 'Ungültige Konzept-ID', code: 'invalid-id' };
  let rec; try { rec = JSON.parse(raw); } catch (e) { return { status: 400, error: 'Kein gültiges JSON', code: 'invalid' }; }
  if (!rec || rec.id !== id) return { status: 400, error: 'Konzept-ID im Inhalt passt nicht zum Schlüssel', code: 'id-mismatch' };
  if (!wid || !/^[A-Za-z0-9:_.-]{6,80}$/.test(wid)) return { status: 400, error: 'Schreib-ID fehlt', code: 'wid-missing' };
  if (!STATES.includes(state)) return { status: 400, error: 'Ungültiger Objektstatus', code: 'invalid-state' };
  const sha = sha256(raw), cur = await store.getMetadata(keyOf(id), STRONG), cm = cur ? metaOf(cur) : null;
  if (cm && cm.wid === wid) return { status: 200, ok: true, idempotent: true, meta: cm }; // dieser Speichervorgang wurde bereits ausgeführt
  if (!base) return { status: 428, error: 'Basisstand fehlt', code: 'base-missing' };
  if (base === 'none' && cm) return { status: 409, error: 'Konzept existiert bereits auf dem Server', code: 'conflict', server: cm };
  // Entfernte oder bei einer Wiederherstellung ausgeschlossene Objekte werden durch normales Speichern nie wieder aktiviert
  if (cm && cm.state !== 'active' && state === 'active') return { status: 409, error: cm.state === 'excluded' ? 'Dieses Konzept wurde bei einer Wiederherstellung ausgeschlossen und wird nicht überschrieben.' : 'Dieses Konzept wurde entfernt und wird nicht überschrieben.', code: 'inactive', server: cm };
  if (base !== 'none' && (!cm || cm.etag !== base)) return { status: 409, error: cm ? 'Das Konzept wurde inzwischen an anderer Stelle geändert.' : 'Konzept-Objekt fehlt auf dem Server', code: cm ? 'conflict' : 'missing', server: cm };
  const metadata = { id, rev: (cm ? cm.rev : 0) + 1, sha, bytes: byteLen(raw), wid, prevSha: cm ? cm.sha : null, savedAt: now.toISOString(), client: String(client || '').slice(0, 80), state, ...(reason ? { reason: String(reason).slice(0, 120) } : {}) };
  const w = await store.set(keyOf(id), raw, { metadata, ...(base === 'none' ? { onlyIfNew: true } : { onlyIfMatch: base }) });
  if (!w || !w.modified) { const now2 = await store.getMetadata(keyOf(id), STRONG); const m2 = now2 ? metaOf(now2) : null;
    if (m2 && m2.wid === wid) return { status: 200, ok: true, idempotent: true, meta: m2 };
    return { status: 409, error: 'Das Konzept wurde gleichzeitig an anderer Stelle geändert.', code: 'conflict', server: m2 }; }
  return { status: 200, ok: true, meta: { ...metadata, etag: w.etag || '' } };
}
// Status eines Objekts ändern (Inhalt unverändert): entfernt (Verdichtung), ausgeschlossen (Wiederherstellung), wieder aktiv. Kein physisches Löschen.
export async function markConcept(store, { id, state, reason, base, wid, now = new Date(), client }) {
  if (!wid || !/^[A-Za-z0-9:_.-]{6,80}$/.test(wid)) return { status: 400, error: 'Schreib-ID fehlt', code: 'wid-missing' };
  if (!STATES.includes(state)) return { status: 400, error: 'Ungültiger Objektstatus', code: 'invalid-state' };
  const cur = await getConcept(store, id); if (!cur) return { status: 404, error: 'Konzept-Objekt nicht gefunden', code: 'missing' };
  if (cur.meta.wid === wid) return { status: 200, ok: true, idempotent: true, meta: cur.meta };
  if (!base) return { status: 428, error: 'Basisstand fehlt', code: 'base-missing' };
  if (cur.meta.state === 'excluded' && state === 'active') return { status: 409, error: 'Bei einer Wiederherstellung ausgeschlossene Objekte werden nicht reaktiviert.', code: 'inactive', server: cur.meta };
  if (base !== cur.meta.etag) return { status: 409, error: 'Konzept zwischenzeitlich geändert', code: 'conflict', server: cur.meta };
  const metadata = { id, rev: cur.meta.rev + 1, sha: cur.meta.sha || sha256(cur.raw), bytes: byteLen(cur.raw), wid, prevSha: cur.meta.sha, savedAt: now.toISOString(), client: String(client || '').slice(0, 80), state, ...(reason ? { reason: String(reason).slice(0, 120) } : {}) };
  const w = await store.set(keyOf(id), cur.raw, { metadata, onlyIfMatch: cur.meta.etag });
  if (!w || !w.modified) return { status: 409, error: 'Konzept gleichzeitig geändert', code: 'conflict' };
  return { status: 200, ok: true, meta: { ...metadata, etag: w.etag || '' } };
}

// ---------- Zustandsdokument: Verweise ----------
// Im Objektmodus trägt das Dokument ceStore.mode = 'objects' und je Konzept einen Verweis labConceptRefs[id] = { rev, sha, bytes, at, kept, created }.
export const isObjectsDoc = (doc) => !!(doc && doc.ceStore && doc.ceStore.mode === 'objects');
export const refsOf = (doc) => (doc && doc.labConceptRefs && typeof doc.labConceptRefs === 'object') ? doc.labConceptRefs : {};
