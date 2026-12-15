// Speicherarchitektur S1: Wiederherstellung mit Sperre, Protokoll (Journal), Zwischenablage (Staging) und Abschluss (Commit).
// Ablauf:
//   1. Sperre der Umgebung (lock.json, onlyIfNew). Ab jetzt lehnen alle schreibenden Endpunkte ab (423).
//   2. Basisstand prüfen (ETag aus der Vorschau), vollständige Vorab-Sicherung (v2 bzw. v1) schreiben und prüfen.
//   3. Protokoll „staging“: alle Konzept-Objekte der Quelle unter staging/<id>/… ablegen und per Prüfsumme bestätigen.
//   4. Protokoll „committing“: Objekte an ihren Platz schreiben (bedingt, mit Schreib-ID der Wiederherstellung → wiederholbar),
//      Objekte, die nicht zum wiederhergestellten Bestand gehören, als „ausgeschlossen“ markieren (nie löschen),
//      zuletzt das Dokument (bedingt auf den gesperrten Stand).
//   5. Protokoll „done“, Sperre frei, Zwischenablage entfernt.
// Fehler während 4: sofortige Rücknahme aus der Vorab-Sicherung im Arbeitsspeicher (Dokument wurde zuletzt geschrieben, ist also
// noch unverändert). Scheitert auch das (z. B. Abbruch der Function), bleiben Sperre und Protokoll stehen: Schreiben bleibt gesperrt,
// bis „Fortsetzen“ den Abschluss aus der Zwischenablage nachholt oder „Zurücksetzen“ den Vorab-Stand wiederherstellt.
// Nach der Wiederherstellung verweist das Dokument nur auf die wiederhergestellten Objekte; ausgeschlossene Objekte nimmt die
// Index-Reparatur nicht wieder auf.
import { acquireLock, releaseLock, readJournal, lockState, listConcepts, keyOf, idOfKey, sha256, byteLen, objMeta, JOURNAL_KEY, newId, isObjectsDoc } from './ce-store.mjs';
import { backupEntry, snapshot, verifyBackup, DATA_VERSION } from './backup.mjs';

const STRONG = { consistency: 'strong' };
const DOC_KEY = 'state.json';
const STAGE = (rid, key) => 'staging/' + rid + '/' + key;
const metaDoc = (e) => ({ etag: e.etag || '', rev: +((e.metadata || {}).rev) || 0, savedAt: (e.metadata || {}).savedAt || null });
const pool = async (items, n, fn) => { const out = []; let i = 0; const run = async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }; await Promise.all(Array.from({ length: Math.min(n, items.length) }, run)); return out; };
const conc = (m) => Object.assign(new Error(m), { concurrent: true });
const writeJournal = (dstore, j) => dstore.set(JOURNAL_KEY, JSON.stringify(j));

// Ziel-Bestand aus einer geprüften Sicherung (v1: keine Objekte; v2: Objekte aus dem Manifest)
export function targetOf(v) { const objs = {}; Object.entries(v.objects || {}).forEach(([k, x]) => { objs[k] = { raw: x.raw, sha256: x.sha256 }; }); return { raw: v.raw, objects: objs, id: (v.head && v.head.id) || null }; }

// Phase 4 (wiederholbar): Objekte setzen, fremde ausschließen, Dokument schreiben. state hält, was bereits geschrieben wurde.
async function commit(dstore, j, target, now, fail) {
  const rid = j.id, wrote = (j.wrote = j.wrote || {}); // laufend im Protokoll mitgeführt: auch bei Abbruch mitten im Abschluss weiß die Rücknahme, was geschrieben wurde
  const keys = Object.keys(target.objects);
  await pool(keys, 4, async (key) => {
    if (fail) fail('commit', key);
    const id = idOfKey(key), x = target.objects[key], wid = 'restore:' + rid + ':' + id;
    const cur = await dstore.getMetadata(key, STRONG), cm = cur ? objMeta(cur) : null;
    if (cm && cm.wid === wid) { wrote[key] = { etag: cm.etag, created: !!(j.before.objects[key] == null) }; return; }
    // Nur auf genau den Stand der Vorab-Sicherung schreiben: ein Schreibvorgang, der vor dem Setzen der Sperre begonnen hat und erst danach
    // ankam, würde sonst unbemerkt überschrieben (und fehlte in der Vorab-Sicherung). Abweichung = gleichzeitige Änderung → Rücknahme, 409.
    if ((cm ? cm.etag : null) !== (j.before.objects[key] || null) && !(cm && String(cm.wid || '').startsWith('rollback:' + rid + ':'))) throw conc('Objekt ' + key + ' seit der Vorab-Sicherung geändert');
    const metadata = { id, rev: (cm ? cm.rev : 0) + 1, sha: x.sha256, bytes: byteLen(x.raw), wid, prevSha: cm ? cm.sha : null, savedAt: now.toISOString(), client: 'Wiederherstellung ' + (target.id || ''), state: 'active', reason: 'wiederhergestellt aus ' + (target.id || 'Sicherung') };
    const w = await dstore.set(key, x.raw, { metadata, ...(cm ? { onlyIfMatch: cm.etag } : { onlyIfNew: true }) });
    if (!w || !w.modified) throw conc('Objekt ' + key + ' gleichzeitig geändert');
    wrote[key] = { etag: w.etag, created: !cm };
  });
  // Nicht zum Ziel gehörende aktive Objekte: als ausgeschlossen markieren (Inhalt bleibt, keine Löschung)
  const excl = []; const all = await listConcepts(dstore);
  if (all.complete === false) throw new Error('Objektliste unvollständig (' + all.unreadable + ' ohne Metadaten) – kein Ausschluss auf unsicherer Grundlage');
  for (const o of all) { const key = keyOf(o.id); if (target.objects[key] || o.state !== 'active') continue;
    if (o.wid !== 'restore:' + rid + ':x:' + o.id && !String(o.wid || '').startsWith('rollback:' + rid + ':') && o.etag !== (j.before.objects[key] || null)) throw conc('Objekt ' + key + ' seit der Vorab-Sicherung geändert oder neu');
    if (fail) fail('exclude', key);
    const wid = 'restore:' + rid + ':x:' + o.id; if (o.wid === wid) { excl.push(o.id); continue; }
    const e = await dstore.getWithMetadata(key, STRONG); if (!e) continue;
    const m = objMeta(e), metadata = { id: o.id, rev: m.rev + 1, sha: m.sha || sha256(e.data), bytes: byteLen(e.data), wid, prevSha: m.sha, savedAt: now.toISOString(), client: 'Wiederherstellung ' + (target.id || ''), state: 'excluded', reason: 'nicht im wiederhergestellten Bestand (' + (target.id || 'Sicherung') + ')' };
    const w = await dstore.set(key, e.data, { metadata, onlyIfMatch: m.etag }); if (!w || !w.modified) throw conc('Objekt ' + key + ' gleichzeitig geändert');
    excl.push(o.id); wrote['x:' + key] = { etag: w.etag, excluded: true, prev: m }; }
  j.wrote = wrote; j.excluded = excl;
  if (fail) fail('doc');
  // Nachprüfung unmittelbar vor dem Dokument: kein aktives Objekt außerhalb des Ziels darf neu hinzugekommen sein
  const again = await listConcepts(dstore);
  if (again.complete === false) throw new Error('Objektliste unvollständig – Abschluss abgebrochen');
  const extra = again.filter(o => o.state === 'active' && !target.objects[keyOf(o.id)]);
  if (extra.length) throw conc('Objekte während der Wiederherstellung neu angelegt: ' + extra.map(o => o.id).join(', '));
  // Dokument zuletzt, bedingt auf den beim Sperren gelesenen Stand
  const cur = await dstore.getWithMetadata(DOC_KEY, STRONG);
  const mine = cur && (cur.metadata || {}).restoreId === rid;
  if (!mine) {
    if ((cur ? cur.etag : 'none') !== j.before.docEtag) throw conc('Dokument gleichzeitig geändert');
    const rev = (cur ? metaDoc(cur).rev : 0) + 1, savedAt = now.toISOString();
    const w = await dstore.set(DOC_KEY, target.raw, { metadata: { rev, savedAt, bytes: byteLen(target.raw), client: 'Wiederherstellung ' + (target.id || ''), restoreId: rid, schema: 's1' }, ...(cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true }) });
    if (!w || !w.modified) throw conc('Dokument gleichzeitig geändert');
    j.after = { etag: w.etag, rev, savedAt };
  } else j.after = { etag: cur.etag, rev: metaDoc(cur).rev, savedAt: (cur.metadata || {}).savedAt };
}
// Rücknahme aus dem Vorab-Stand (Arbeitsspeicher oder Vorab-Sicherung): Objekte zurück, ausgeschlossene wieder aktiv, neu angelegte ausgeschlossen
async function rollback(dstore, j, prior, now) {
  const rid = j.id, wrote = j.wrote || {};
  for (const [k, w] of Object.entries(wrote)) {
    const key = k.startsWith('x:') ? k.slice(2) : k, id = idOfKey(key), e = await dstore.getWithMetadata(key, STRONG); if (!e) continue;
    const m = objMeta(e); if (!String(m.wid || '').startsWith('restore:' + rid + ':')) continue; // inzwischen anders geändert: nicht anfassen
    const p = prior.objects[key];
    const raw = w.excluded ? e.data : (p ? p.raw : e.data), state = w.excluded ? 'active' : p ? p.state || 'active' : 'excluded';
    const metadata = { id, rev: m.rev + 1, sha: sha256(raw), bytes: byteLen(raw), wid: 'rollback:' + rid + ':' + id, prevSha: m.sha, savedAt: now.toISOString(), client: 'Rücknahme Wiederherstellung', state, reason: p || w.excluded ? 'Rücknahme' : 'Rücknahme: vor der Wiederherstellung nicht vorhanden' };
    const r = await dstore.set(key, raw, { metadata, onlyIfMatch: m.etag }); if (!r || !r.modified) throw new Error('Rücknahme für ' + key + ' nicht möglich');
  }
}

// Wiederherstellung. v = Ergebnis von verifyBackup (geprüft), base = ETag aus der Vorschau.
export const SETTLE_MS = 1500;
export async function restoreStaged({ dstore, bstore, v, base, env, now = () => new Date(), app, sourceLabel, fail, settleMs = SETTLE_MS }) {
  const rid = 'r' + newId(), t0 = now();
  const lk = await acquireLock(dstore, { kind: 'restore', id: rid, now: t0 });
  if (!lk.ok) return { status: 423, code: 'locked-restore', error: 'Es läuft bereits eine Wiederherstellung oder sie wurde unterbrochen.', lock: lk.lock || null };
  let j = null, prior = null;
  try {
    // Kurz warten: Schreibvorgänge, die die Sperrprüfung unmittelbar vor dem Setzen der Sperre passiert haben, kommen jetzt an
    // und landen damit in der Vorab-Sicherung. Spätere Nachzügler erkennt der Abschluss am ETag (siehe commit).
    if (settleMs > 0) await new Promise(r => setTimeout(r, settleMs));
    const cur = await dstore.getWithMetadata(DOC_KEY, STRONG), curTag = cur ? cur.etag : 'none';
    if (base !== curTag) { await releaseLock(dstore, rid); return { status: 409, code: 'conflict', error: 'Der aktuelle Stand wurde seit der Vorschau geändert. Bitte neu prüfen.', server: cur ? metaDoc(cur) : null }; }
    // Vorab-Sicherung des aktuellen Stands (unter Sperre: konsistent). Ohne geprüfte Sicherung keine Wiederherstellung.
    let pre = null; prior = { objects: {} };
    if (cur) {
      // Objektliste zuerst vollständig prüfen: unvollständige oder fehlgeschlagene Liste = keine Wiederherstellung (nichts geändert)
      const all0 = await listConcepts(dstore);
      if (all0.complete === false) { await releaseLock(dstore, rid); return { status: 503, code: 'list-incomplete', error: 'Objektliste unvollständig – keine Wiederherstellung auf unsicherer Grundlage. Bitte erneut versuchen.' }; }
      const snap = await snapshot(dstore);
      pre = await backupEntry(bstore, cur, { env, kind: 'pre-restore', now: now(), app, note: 'vor Wiederherstellung von ' + (sourceLabel || ''), dstore, snap }).catch(e => ({ ok: false, error: String(e && e.message || e) }));
      if (!pre.ok) { await releaseLock(dstore, rid); return { status: 500, code: 'backup-failed', error: 'Vorab-Sicherung fehlgeschlagen, deshalb keine Wiederherstellung: ' + pre.error }; }
      // Vorab-Stand aller Objekte (auch nicht verwiesener) für die Rücknahme im Arbeitsspeicher
      const all = await listConcepts(dstore);
      if (all.complete === false) { await releaseLock(dstore, rid); return { status: 503, code: 'list-incomplete', error: 'Objektliste unvollständig – keine Wiederherstellung auf unsicherer Grundlage. Bitte erneut versuchen.' }; }
      for (const o of all) { const e = await dstore.getWithMetadata(keyOf(o.id), STRONG); if (e) prior.objects[keyOf(o.id)] = { raw: e.data, state: objMeta(e).state, etag: e.etag }; }
    }
    const target = targetOf(v);
    j = { id: rid, state: 'staging', at: t0.toISOString(), env, source: sourceLabel || target.id, preRestore: pre ? pre.key : null, objects: Object.keys(target.objects),
      before: { docEtag: curTag, docRev: cur ? metaDoc(cur).rev : 0, objects: Object.fromEntries(Object.entries(prior.objects).map(([k, x]) => [k, x.etag])) } };
    await writeJournal(dstore, j);
    // Zwischenablage: Objekte der Quelle ablegen und bestätigen
    await pool(Object.keys(target.objects), 4, async (key) => { if (fail) fail('stage', key); const x = target.objects[key];
      await dstore.set(STAGE(rid, key), x.raw, { metadata: { sha: x.sha256 } }); const back = await dstore.get(STAGE(rid, key), STRONG);
      if (back == null || sha256(back) !== x.sha256) throw new Error('Zwischenablage für ' + key + ' nicht bestätigt'); });
    await dstore.set(STAGE(rid, DOC_KEY), target.raw); if (sha256((await dstore.get(STAGE(rid, DOC_KEY), STRONG)) || '') !== sha256(target.raw)) throw new Error('Zwischenablage des Dokuments nicht bestätigt');
    j.state = 'committing'; await writeJournal(dstore, j);
    try { await commit(dstore, j, target, now(), fail); }
    catch (e) {
      j.error = String(e && e.message || e);
      try { await rollback(dstore, j, prior, now()); j.state = 'rolled-back'; await writeJournal(dstore, j); await cleanup(dstore, rid, target); await releaseLock(dstore, rid);
        if (e && e.concurrent) return { status: 409, code: 'conflict', error: 'Der aktuelle Stand wurde während der Wiederherstellung geändert. Nichts überschrieben (Wiederherstellung zurückgenommen).', preRestore: j.preRestore, journal: j };
        return { status: 500, code: 'restore-rolled-back', error: 'Wiederherstellung abgebrochen und vollständig zurückgenommen: ' + j.error, preRestore: j.preRestore, journal: j }; }
      catch (e2) { j.state = 'interrupted'; j.rollbackError = String(e2 && e2.message || e2); await writeJournal(dstore, j).catch(() => {});
        return { status: 500, code: 'restore-interrupted', error: 'Wiederherstellung unterbrochen. Speichern bleibt gesperrt, bis sie fortgesetzt oder zurückgesetzt wird.', preRestore: j.preRestore, journal: j }; }
    }
    j.state = 'done'; j.doneAt = now().toISOString(); await writeJournal(dstore, j);
    await cleanup(dstore, rid, target); await releaseLock(dstore, rid);
    return { status: 200, ok: true, restoreId: rid, etag: j.after.etag, rev: j.after.rev, savedAt: j.after.savedAt, preRestore: j.preRestore, objects: Object.keys(target.objects).length, excluded: j.excluded || [] };
  } catch (e) {
    // Fehler vor dem Abschluss (Vorab-Sicherung, Zwischenablage): nichts am aktiven Bestand geändert
    if (j && j.state === 'staging') { j.state = 'rolled-back'; j.error = String(e && e.message || e); await writeJournal(dstore, j).catch(() => {}); }
    await releaseLock(dstore, rid).catch(() => {});
    return { status: 500, code: 'restore-failed', error: 'Wiederherstellung nicht begonnen, aktiver Bestand unverändert: ' + (e && e.message || e) };
  }
}
async function cleanup(dstore, rid, target) { for (const key of Object.keys(target.objects).concat([DOC_KEY])) { try { await dstore.delete(STAGE(rid, key)); } catch (e) { /* Zwischenablage ist eine Kopie, kein Bestand */ } } }
// Unterbrochene Wiederherstellung zurücksetzen: den geprüften Vorab-Stand (Vorab-Sicherung) unter derselben Sperre wiederherstellen
export async function resetRestore({ dstore, bstore, now = () => new Date() }) {
  const s = await lockState(dstore, now()), j = s.journal;
  if (!s.lock || !j || j.id !== s.lock.id || ['done', 'rolled-back'].includes(j.state)) return { status: 409, code: 'nothing-to-reset', error: 'Keine unterbrochene Wiederherstellung vorhanden.' };
  if (!j.preRestore) return { status: 409, code: 'no-pre-restore', error: 'Keine Vorab-Sicherung vorhanden.' };
  const text = await bstore.get(j.preRestore, STRONG); const v = verifyBackup(text || '', { dataVersion: DATA_VERSION });
  if (!v.ok) return { status: 422, code: 'invalid', error: 'Vorab-Sicherung nicht verwendbar: ' + v.errors.join('; ') };
  const cur = await dstore.getWithMetadata(DOC_KEY, STRONG);
  // Unter der weiterhin gehaltenen Sperre ist der aktuelle Stand die Bezugsgröße (niemand sonst darf schreiben)
  const all = await listConcepts(dstore); if (all.complete === false) return { status: 503, code: 'list-incomplete', error: 'Objektliste unvollständig – bitte erneut versuchen.' };
  const j2 = { id: j.id + 'z', before: { docEtag: cur ? cur.etag : 'none', objects: Object.fromEntries(all.map(o => [keyOf(o.id), o.etag])) } };
  try { await commit(dstore, j2, targetOf(v), now()); } catch (e) { return { status: 500, code: 'reset-failed', error: 'Zurücksetzen nicht möglich: ' + (e && e.message || e) }; }
  j.state = 'rolled-back'; j.note = 'Auf den Vorab-Stand ' + j.preRestore + ' zurückgesetzt'; j.resetAt = now().toISOString(); await writeJournal(dstore, j);
  await cleanup(dstore, j.id, { objects: Object.fromEntries((j.objects || []).map(k => [k, 1])) }); await releaseLock(dstore, j.id);
  return { status: 200, ok: true, state: 'rolled-back', etag: j2.after.etag, rev: j2.after.rev, preRestore: j.preRestore };
}

// Unterbrochene Wiederherstellung fortsetzen: Abschluss aus der Zwischenablage wiederholen (Schreib-IDs machen das wiederholbar)
export async function resumeRestore({ dstore, now = () => new Date() }) {
  const s = await lockState(dstore, now()), j = s.journal;
  if (!s.lock || !j || j.id !== s.lock.id || ['done', 'rolled-back'].includes(j.state)) return { status: 409, code: 'nothing-to-resume', error: 'Keine unterbrochene Wiederherstellung vorhanden.' };
  if (j.state === 'staging') { j.state = 'rolled-back'; j.note = 'Vor dem Abschluss unterbrochen: aktiver Bestand unverändert'; await writeJournal(dstore, j); await releaseLock(dstore, j.id); return { status: 200, ok: true, state: 'rolled-back', note: j.note }; }
  const target = { raw: null, objects: {}, id: j.source };
  for (const key of j.objects) { const raw = await dstore.get(STAGE(j.id, key), STRONG); if (raw == null) return { status: 500, code: 'staging-missing', error: 'Zwischenablage unvollständig (' + key + '). Bitte „Zurücksetzen“ verwenden.' }; target.objects[key] = { raw, sha256: sha256(raw) }; }
  const docRaw = await dstore.get('staging/' + j.id + '/' + DOC_KEY, STRONG); if (docRaw == null) return { status: 500, code: 'staging-missing', error: 'Dokument der Zwischenablage fehlt. Bitte „Zurücksetzen“ verwenden.' };
  target.raw = docRaw;
  try { await commit(dstore, j, target, now()); } catch (e) { j.error = String(e && e.message || e); await writeJournal(dstore, j); return { status: 500, code: 'restore-interrupted', error: 'Fortsetzen nicht möglich: ' + j.error }; }
  j.state = 'done'; j.doneAt = now().toISOString(); j.resumed = true; await writeJournal(dstore, j);
  await cleanup(dstore, j.id, target); try { await dstore.delete('staging/' + j.id + '/' + DOC_KEY); } catch (e) { /* Kopie */ }
  await releaseLock(dstore, j.id);
  return { status: 200, ok: true, state: 'done', restoreId: j.id, etag: j.after.etag, rev: j.after.rev };
}
export { isObjectsDoc };
