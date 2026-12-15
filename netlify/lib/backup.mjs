// Schritt C + D1: vollständige Backups des App-Dokuments in Netlify Blobs.
// Stores: joga-backups (Live) und joga-backups-test (Previews), über dieselbe serverseitige Umgebungsregel wie die Daten.
// Schlüssel nach Art: backups/<art>/<name>.json  · Arten: daily, monthly, manual, pre-restore, pre-seed
// Inhalt: Backup-Format joga-backup v1 (Kopf + Dokument unverändert als Text, damit die Prüfsumme byte-genau prüfbar bleibt).
// Metadaten (max. 2 KB je Objekt) nur kompakt für die Liste.
// Jede neue Sicherung wird nach dem Schreiben zurückgelesen und geprüft. Ältere werden erst danach entfernt,
// und nur bei den Arten mit Aufbewahrungsregel (daily 30, monthly 12, pre-seed 10). manual und pre-restore nie automatisch.
import { createHash, randomBytes } from 'node:crypto';

export const BK_BASE = 'joga-backups';
export const FORMAT = 'joga-backup', FORMAT_VERSION = 1, FORMAT_VERSION_V2 = 2, FORMAT_VERSION_MAX = 2;
import { isObjectsDoc, refsOf, keyOf, getConcept, listConcepts, sha256 as ceSha } from './ce-store.mjs';
export const KINDS = { daily: 'Tagessicherung', monthly: 'Monatssicherung', manual: 'Manuell', 'pre-restore': 'Vor Wiederherstellung', 'pre-seed': 'Vor Live-Kopie', 'pre-migration': 'Vor Speicherumstellung' };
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
// S1-Korrektur (Abnahme 13.12.2026): Dasselbe gilt für die Daten-Stores (joga-content[-test]) mit Dokument, Konzept-Objekten,
// Schreibsperre und Wiederherstellungsprotokoll. Ohne starke Konsistenz meldete die Objektliste direkt nach der Umstellung 0 statt 15
// Objekte (Index-Prüfung, Wiederherstellung, Backup und Speicheranzeige hätten mit einem veralteten Stand gearbeitet).
export const DATA_BASE = 'joga-content';
export const isStrongStore = (name) => String(name).startsWith(BK_BASE) || String(name).startsWith(DATA_BASE);
export const storeFactory = (blobStore) => (name, o) => isStrongStore(name) || (o && o.strong) ? blobStore({ name, consistency: 'strong' }) : blobStore(name);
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
  else if (typeof f.formatVersion !== 'number' || f.formatVersion > FORMAT_VERSION_MAX) errors.push('Formatversion ' + (f && f.formatVersion) + ' wird von dieser App-Version nicht unterstützt (bis ' + FORMAT_VERSION_MAX + ')');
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
  // Backup v2 (Speicherarchitektur S1): Konzept-Objekte mit Manifest. Jedes Objekt wird gegen seine Prüfsumme geprüft; das Manifest muss
  // genau die enthaltenen Objekte beschreiben. Eine als unvollständig gekennzeichnete Sicherung ist lesbar, aber nicht wiederherstellbar.
  let objects = null;
  if (f && f.formatVersion === FORMAT_VERSION_V2 && f.format === FORMAT) {
    const man = f.manifest;
    if (!man || !Array.isArray(man.objects) || typeof f.objects !== 'object' || !f.objects) errors.push('Manifest oder Konzept-Objekte fehlen');
    else {
      objects = {};
      const listed = new Set(man.objects.filter(o => o.included !== false).map(o => o.key)), present = Object.keys(f.objects);
      present.forEach(k => { if (!listed.has(k)) errors.push('Objekt ohne Manifest-Eintrag: ' + k); });
      man.objects.filter(o => o.included !== false).forEach(o => { const x = f.objects[o.key];
        if (!x || typeof x.raw !== 'string') { errors.push('Objekt fehlt: ' + o.key); return; }
        if (sha256(x.raw) !== o.sha256 || x.sha256 !== o.sha256) errors.push('Prüfsumme des Objekts stimmt nicht: ' + o.key);
        else if (byteLen(x.raw) !== o.bytes) errors.push('Größe des Objekts stimmt nicht: ' + o.key);
        else objects[o.key] = x; });
      if (opts.dataVersion && man.complete !== true) errors.push('Sicherung als unvollständig bzw. inkonsistent gekennzeichnet (' + (man.reason || 'ohne Angabe') + '): nicht wiederherstellbar');
      if (doc && isObjectsDoc(doc)) { const refs = refsOf(doc); Object.keys(refs).forEach(id => { if (!man.objects.some(o => o.key === keyOf(id))) errors.push('Verweis ohne Objekt im Manifest: ' + id); }); }
    }
  }
  const head = f ? { id: f.id, kind: f.kind, createdAt: f.createdAt, env: f.env, formatVersion: f.formatVersion, source: f.source, counts: f.counts, bytes: f.bytes, checksum: f.checksum,
    ...(f.formatVersion === FORMAT_VERSION_V2 ? { complete: !!(f.manifest && f.manifest.complete), objects: f.manifest ? f.manifest.objects.length : 0, objectBytes: f.manifest ? f.manifest.objectBytes : 0, reason: f.manifest ? f.manifest.reason || null : null } : {}) } : null;
  return { ok: errors.length === 0, errors, head, raw: f && typeof f.data === 'string' ? f.data : null, doc, objects, manifest: f && f.manifest ? f.manifest : null };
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
export async function backupEntry(bstore, entry, { env, kind, now, app, note, onlyIfNew, dstore, snap }) {
  // Objektmodus: vollständige Sicherung v2 aus einem konsistenten Schnappschuss (Dokument + aktive Konzept-Objekte)
  let parsed = null; try { parsed = JSON.parse(entry.data); } catch (e) { parsed = null; }
  if (dstore && isObjectsDoc(parsed)) {
    const s = snap || await snapshot(dstore);
    if (!s || !s.entry) return { ok: false, error: 'Kein Dokument vorhanden' };
    // Automatische Sicherungen nur vollständig. Eine manuelle Sicherung darf inkonsistent gespeichert werden, ist dann eindeutig gekennzeichnet und nicht wiederherstellbar.
    if (!s.complete && kind !== 'manual') return { ok: false, error: 'Sicherung inkonsistent nach ' + s.attempts + ' Versuchen: ' + s.reason, incomplete: true };
    const b = buildBackupV2({ snap: s, env, kind, now, app, note });
    const r = await writeVerified(bstore, b, { onlyIfNew });
    if (r.ok && !r.existed) r.pruned = (await prune(bstore, kind)).removed;
    if (r.ok) { r.formatVersion = 2; r.complete = s.complete; r.objects = s.manifest.length; if (!s.complete) r.warning = 'Sicherung gespeichert, aber als inkonsistent gekennzeichnet: ' + s.reason; }
    return r;
  }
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
    let objMode = false; try { objMode = isObjectsDoc(JSON.parse(entry.data)); } catch (e) { objMode = false; }
    const snap = objMode ? await snapshot(dstore) : null;
    const d = await backupEntry(bstore, entry, { env, kind: 'daily', now, app, note, onlyIfNew: true, dstore, snap });
    if (!d.ok) return d;
    const mk = keyFor('monthly', now);
    if (!(await bstore.getMetadata(mk, STRONG))) { const m = await backupEntry(bstore, entry, { env, kind: 'monthly', now, app, onlyIfNew: true, dstore, snap }); if (!m.ok) return m; }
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

// ---------- Backup v2 (Speicherarchitektur S1) ----------
// Konsistenter Schnappschuss: Dokument lesen, alle Konzept-Objekte mit Verweis lesen, Dokument erneut prüfen. Ändert sich das Dokument
// dazwischen oder passt ein Objekt nicht zu seinem Verweis, wird neu begonnen – höchstens MAX_SNAP_ATTEMPTS Mal. Ein Objekt, das genau
// eine oder mehrere Revisionen weiter ist als sein Verweis (Konzept gespeichert, Index-Aktualisierung noch ausstehend), gilt als
// konsistent und wird als „voraus“ ausgewiesen: der Index wird nach einer Wiederherstellung aus dem Objekt repariert.
export const MAX_SNAP_ATTEMPTS = 3;
export const NOT_INCLUDED = 'Nicht enthalten: KI-Auftragsdaten und Rohantworten (Store joga-lab, Aufträge job/<id>). Übernommene Ergebnisse liegen vollständig in den Konzept-Objekten; noch nicht übernommene Ergebnisse bleiben bis S2 unbefristet im Auftragsspeicher und lassen sich über „Fortsetzen“ abholen.';
const DOC_KEY = 'state.json';
export async function snapshot(dstore, { attempts = MAX_SNAP_ATTEMPTS } = {}) {
  let last = null;
  for (let a = 1; a <= attempts; a++) {
    const entry = await dstore.getWithMetadata(DOC_KEY, STRONG); if (!entry) return null;
    let doc; try { doc = JSON.parse(entry.data); } catch (e) { return { entry, attempts: a, complete: false, reason: 'Dokument nicht lesbar', manifest: [], objects: {} }; }
    const refs = isObjectsDoc(doc) ? refsOf(doc) : {}, objects = {}, manifest = [], problems = [];
    for (const id of Object.keys(refs)) {
      const ref = refs[id] || {}, key = keyOf(id), o = await getConcept(dstore, id);
      if (!o) { problems.push('fehlt: ' + id); manifest.push({ key, id, refRev: ref.rev || 0, refSha: ref.sha || null, status: 'fehlt', included: false }); continue; }
      const sha = ceSha(o.raw);
      const status = o.meta.sha && sha !== o.meta.sha ? 'beschädigt' : sha === ref.sha ? 'passend' : o.meta.rev > (ref.rev || 0) ? 'voraus' : 'abweichend';
      if (status === 'beschädigt' || status === 'abweichend') problems.push(status + ': ' + id);
      if (o.meta.state !== 'active') problems.push('nicht aktiv (' + o.meta.state + '): ' + id);
      objects[key] = { raw: o.raw, sha256: sha, bytes: byteLen(o.raw), rev: o.meta.rev, state: o.meta.state };
      manifest.push({ key, id, rev: o.meta.rev, refRev: ref.rev || 0, refSha: ref.sha || null, bytes: byteLen(o.raw), sha256: sha, status, included: true });
    }
    // Aktive Objekte ohne Verweis (Konzept gespeichert, Index noch nicht bestätigt) gehören zum Bestand: mitsichern, Index wird später repariert
    let all = [];
    if (isObjectsDoc(doc)) { try { all = await listConcepts(dstore); } catch (e) { all = []; all.complete = false; all.unreadable = '?'; problems.push('Objektliste nicht abrufbar: ' + (e && e.message || e)); } }
    if (all.complete === false && all.unreadable !== '?') problems.push('Objektliste unvollständig (' + all.unreadable + ' ohne Metadaten)');
    for (const m of all) { if (refs[m.id] || m.state !== 'active') continue;
      const o = await getConcept(dstore, m.id); if (!o || o.meta.state !== 'active') continue; const sha = ceSha(o.raw), key = keyOf(m.id);
      if (o.meta.sha && sha !== o.meta.sha) { problems.push('beschädigt: ' + m.id); continue; }
      objects[key] = { raw: o.raw, sha256: sha, bytes: byteLen(o.raw), rev: o.meta.rev, state: 'active' };
      manifest.push({ key, id: m.id, rev: o.meta.rev, refRev: 0, refSha: null, bytes: byteLen(o.raw), sha256: sha, status: 'ohne Verweis', included: true }); }
    const again = await dstore.getMetadata(DOC_KEY, STRONG);
    const moved = !again || again.etag !== entry.etag;
    last = { entry, doc, objects, manifest, attempts: a, complete: !moved && problems.length === 0, reason: moved ? 'Dokument änderte sich während der Sicherung' : problems.join('; ') || null };
    if (last.complete) return last;
  }
  return last;
}
export function buildBackupV2({ snap, env, kind, now, app, note }) {
  const raw = snap.entry.data, doc = snap.doc || JSON.parse(raw);
  const key = keyFor(kind, now), id = key.replace(/^backups\//, '').replace(/\.json$/, '');
  const objectBytes = snap.manifest.reduce((n, o) => n + (o.included === false ? 0 : (o.bytes || 0)), 0);
  const manifest = { env, backupId: id, createdAt: now.toISOString(), formatVersion: FORMAT_VERSION_V2, complete: !!snap.complete, attempts: snap.attempts, reason: snap.complete ? null : snap.reason,
    docKey: DOC_KEY, docRev: metaOf(snap.entry).rev, docBytes: byteLen(raw), docSha256: sha256(raw), objects: snap.manifest, objectBytes, ahead: snap.manifest.filter(o => o.status === 'voraus').length, unreferenced: snap.manifest.filter(o => o.status === 'ohne Verweis').length,
    movementSnapshots: Object.keys(doc.labMoveSnaps || {}).length, notIncluded: NOT_INCLUDED };
  const head = { format: FORMAT, formatVersion: FORMAT_VERSION_V2, id, kind, createdAt: now.toISOString(), env, app: { commit: (app && app.commit) || '', engineVersion: (app && app.engineVersion) || '', builtAt: (app && app.builtAt) || '', deployId: (app && app.deployId) || '' },
    source: metaOf(snap.entry), counts: { ...countsOf(doc), conceptObjects: Object.keys(snap.objects).length }, bytes: byteLen(raw), checksum: sha256(raw), note: note || '' };
  const body = JSON.stringify({ ...head, data: raw, manifest, objects: snap.objects });
  const metadata = { id, kind, createdAt: head.createdAt, env, rev: head.source.rev, bytes: head.bytes, checksum: head.checksum, content: head.counts.content, fileBytes: byteLen(body), commit: head.app.commit.slice(0, 12),
    formatVersion: FORMAT_VERSION_V2, complete: manifest.complete, objects: Object.keys(snap.objects).length, objectBytes };
  return { key, id, head, body, metadata, manifest };
}
