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
