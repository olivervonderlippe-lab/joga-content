// JOGA LAB: Einmalige Ausführung kostenpflichtiger Content-Aufträge (PR 2).
// Der Auftrag wird vor dem KI-Aufruf atomar unter seiner Auftrags-ID angelegt (onlyIfNew). Existiert die ID bereits – weil derselbe
// Auftrag erneut, gleichzeitig oder von einem anderen Gerät gestartet wurde –, wird nichts ausgeführt; das bestehende oder
// spätere Ergebnis wird über /api/lab-job abgefragt. Movement-Aufträge (lab…) bleiben unverändert.
export const isContentJob = (type) => /^ce[A-Z]/.test(String(type || ''));
export async function claimJob(store, jobId, type, now = () => new Date().toISOString()) {
  const r = await store.setJSON('job/' + jobId, { status: 'running', type, startedAt: now() }, { onlyIfNew: true });
  return !!(r && r.modified);
}
// Ausführung mit Absicherung: claim → run → Ergebnis speichern. Rückgabe: { ran, rec }
export async function runClaimed(store, { jobId, type, params }, run) {
  if (!(await claimJob(store, jobId, type))) return { ran: false, duplicate: true };
  let rec;
  try { rec = await run(type, params); } catch (e) { rec = { status: 'error', stage: 'intern', error: String((e && e.message) || e), type }; }
  await store.setJSON('job/' + jobId, rec);
  return { ran: true, rec };
}
// Kostenfreie Neuverarbeitung einer gespeicherten Rohantwort (Korrekturauftrag PR 2, Abschnitt 15). Nur Creative-Development-Aufträge mit
// gespeicherter vollständiger Rohantwort; erfolgreiche Annahme ersetzt den Auftragsstatus, der ursprüngliche Fehler bleibt unter previous.
export async function reprocessJob(store, jobId, now = () => new Date().toISOString()) {
  const { ceAccept, CE_NO_AUTO_RETRY } = await import('./content-ai.mjs');
  const rec = await store.get('job/' + jobId, { type: 'json' });
  if (!rec) return { status: 'error', stage: 'reprocess', error: 'Auftrag unbekannt' };
  if (rec.status === 'done') return rec;
  if (rec.status !== 'error' || !CE_NO_AUTO_RETRY.includes(rec.type) || !rec.input) return { status: 'error', stage: 'reprocess', error: 'Keine vollständige Rohantwort gespeichert' + (rec.stage ? ' (Abbruchgrund: ' + rec.stage + ')' : '') };
  const acc = ceAccept(rec.type, rec.input);
  if (acc.status !== 'done') return { status: 'error', stage: 'reprocess', error: acc.error, previous: { stage: rec.stage, error: rec.error } };
  const next = { ...rec, status: 'done', json: acc.json, reprocessed: { at: now(), previous: { stage: rec.stage, error: rec.error } } };
  delete next.stage; delete next.error;
  await store.setJSON('job/' + jobId, next);
  return next;
}
