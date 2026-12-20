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

// ---------- S2a: Aufbewahrung der KI-Aufträge – nur lesender Probelauf ----------
// Klassifiziert die Aufträge job/<id> einer Umgebung. Schreibt nichts. Im Zweifel immer „geschützt“.
// Fristen: 90 Tage für abgeschlossene Content-Aufträge mit Übernahmenachweis, 180 Tage für Fehlerfälle ohne noch benötigte Rohantwort.
export const RETENTION = { doneDays: 90, errorDays: 180 };
const DAY = 86400000;
const PREFIX_KIND = { ce: 'content', cd: 'content', lab: 'movement' };
// Startzeit aus der Auftrags-ID (<präfix>-<Date.now() base36>-<zufall>); null, wenn nicht plausibel
export function jobIdTime(id, now = new Date()) {
  const m = /^([a-z]+)-([0-9a-z]{6,10})-[0-9a-z]+$/i.exec(String(id || '')); if (!m) return null;
  const t = parseInt(m[2], 36); return Number.isFinite(t) && t >= Date.parse('2025-01-01T00:00:00Z') && t <= now.getTime() + DAY ? t : null;
}
const isoTime = (s) => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(s)) return null; const t = Date.parse(s); return Number.isFinite(t) ? t : null; };
// Alle Auftragsverweise eines Konzeptlaufs: Stufen (Exploration) und Operationen der Ausarbeitungen, jeweils aktuell und fehlgeschlagen
export function jobRefsOf(rec) {
  const out = [];
  const add = (jobId, o) => { if (typeof jobId === 'string' && jobId) out.push({ jobId, ...o }); };
  for (const s of (rec && Array.isArray(rec.stages) ? rec.stages : [])) {
    add(s.jobId, { where: 'Stufe ' + (s.name || '?'), role: 'aktuell', owner: s.status || null });
    for (const f of (Array.isArray(s.failed) ? s.failed : [])) add(f && f.jobId, { where: 'Stufe ' + (s.name || '?'), role: 'fehlgeschlagen', owner: s.status || null, recovered: !!(f && f.recovered), abandoned: !!(f && f.abandoned) });
  }
  for (const d of (rec && Array.isArray(rec.devs) ? rec.devs : [])) for (const o of (Array.isArray(d.ops) ? d.ops : [])) {
    add(o.jobId, { where: 'Ausarbeitung ' + (d.id || '?') + ' · ' + (o.kind || o.type || '?'), role: 'aktuell', owner: o.status || null });
    for (const f of (Array.isArray(o.failed) ? o.failed : [])) add(f && f.jobId, { where: 'Ausarbeitung ' + (d.id || '?') + ' · ' + (o.kind || o.type || '?'), role: 'fehlgeschlagen', owner: o.status || null, recovered: !!(f && f.recovered), abandoned: !!(f && f.abandoned) });
  }
  return out;
}
// Reine Klassifizierung eines Auftrags. refs: Verweise aus Konzepten mit geprüftem Nachweis ({ ...ref, conceptId, proof: {ok, rev, sha, reason} })
// Ergebnis category: 'bereinigungsfähig' | 'noch nicht fällig' | 'geschützt' | 'movement'
export function classifyJob({ id, rec, bytes = null, readError = null, refs = [], conceptsTrusted = false, now = new Date() }) {
  const startT = jobIdTime(id, now), prefix = String(id || '').split('-')[0], type = rec && typeof rec.type === 'string' ? rec.type : null;
  const base = { id, type, status: rec && typeof rec.status === 'string' ? rec.status : null, bytes, startedAt: startT ? new Date(startT).toISOString() : null,
    finishedAt: rec && typeof rec.finishedAt === 'string' ? rec.finishedAt : null, refs: refs.map(r => ({ conceptId: r.conceptId, where: r.where, role: r.role, owner: r.owner, proof: r.proof })) };
  const P = (reason) => ({ ...base, kind: base.kind || 'unbekannt', category: 'geschützt', reason });
  const typeKind = type ? (isContentJob(type) ? 'content' : 'movement') : null, prefixKind = PREFIX_KIND[prefix] || null;
  base.kind = typeKind || prefixKind || 'unbekannt';
  if (readError) return P('Auftrag nicht lesbar: ' + readError);
  if (!rec || typeof rec !== 'object') return P('Kein gültiger Auftragsdatensatz');
  if (typeKind && prefixKind && typeKind !== prefixKind) { base.kind = 'unbekannt'; return P('Widerspruch: ID-Präfix „' + prefix + '“ passt nicht zum Typ ' + type); }
  if (base.kind === 'movement') return { ...base, category: 'movement', reason: 'Movement Engine – nur erfasst, nicht Teil von S2a' };
  if (base.kind !== 'content' || !type) return P('Typ unbekannt oder fehlt');
  if (rec.purged) return P('Bereits bereinigt (unerwartet in S2a)');
  if (base.status === 'running') return P('Läuft oder Ergebnis nicht abgeholt (Status running)');
  if (base.status !== 'done' && base.status !== 'error') return P('Unbekannter Status ' + JSON.stringify(base.status));
  // Zeit: abgeschlossene Datensätze tragen finishedAt; muss gültig sein und zur Startzeit aus der ID passen
  const finT = isoTime(rec.finishedAt);
  if (!startT) return P('Startzeit aus der Auftrags-ID nicht ermittelbar');
  if (!finT) return P('Abschlusszeit fehlt oder ist ungültig');
  if (finT < startT - 5 * 60000 || finT > startT + 2 * DAY || finT > now.getTime() + 5 * 60000) return P('Zeitangaben widersprüchlich (Start aus ID / finishedAt)');
  if (!conceptsTrusted) return P('Konzept-Objekte nicht vollständig prüfbar (eingebettete Speicherung oder unvollständige Liste)');
  if (!refs.length) return P('Kein Konzept verweist auf diesen Auftrag (verwaist) – nur manuelle Entscheidung');
  const bad = refs.find(r => !r.proof || !r.proof.ok); if (bad) return P('Übernahmenachweis ungültig: ' + ((bad.proof && bad.proof.reason) || 'nicht geprüft') + ' (' + bad.conceptId + ')');
  if (refs.some(r => r.owner === 'läuft')) return P('Zugehörige Stufe/Operation läuft');
  const cur = refs.filter(r => r.role === 'aktuell'), fail = refs.filter(r => r.role === 'fehlgeschlagen');
  let ok = false, why = '', days = 0;
  if (base.status === 'done') {
    days = RETENTION.doneDays;
    // Abgeschlossen: genau als aktueller Auftrag einer fertigen Stufe/Operation übernommen; kein widersprechender Verweis
    if (cur.length && cur.every(r => r.owner === 'fertig') && !fail.length) { ok = true; why = 'Abgeschlossen und übernommen (' + cur.map(r => r.conceptId).join(', ') + ')'; }
    else return P('Abgeschlossen, aber Übernahme nicht eindeutig nachgewiesen (' + refs.map(r => r.role + '/' + (r.owner || '?')).join(', ') + ')');
  } else {
    days = RETENTION.errorDays;
    const rawKept = rec.input !== undefined && rec.input !== null;
    const settled = refs.every(r => r.owner === 'fertig' || (r.role === 'fehlgeschlagen' && (r.recovered || r.abandoned)) || (r.role === 'fehlgeschlagen' && !rawKept));
    if (!fail.length && !refs.every(r => r.owner === 'fertig')) return P('Fehlerfall ohne dokumentierten Fehlversuch im Konzept');
    // Gespeicherte Rohantwort: nur wenn genau diese Rohantwort nachweislich verarbeitet wurde (recovered). Eine später erfolgreiche Operation genügt nicht.
    if (rawKept && !refs.some(r => r.role === 'fehlgeschlagen' && r.recovered)) return P('Fehlerfall mit gespeicherter Rohantwort – Neuverarbeitung möglich');
    if (!settled) return P('Fehlerfall noch nicht abgeschlossen (' + refs.map(r => r.role + '/' + (r.owner || '?')).join(', ') + ')');
    ok = true; why = 'Fehlerfall dokumentiert' + (rawKept ? ', Rohantwort bereits verarbeitet' : ', keine Rohantwort gespeichert');
  }
  const dueT = finT + days * DAY, due = new Date(dueT).toISOString();
  if (now.getTime() < dueT) return { ...base, category: 'noch nicht fällig', reason: why + ' · Frist ' + days + ' Tage', dueAt: due };
  return ok ? { ...base, category: 'bereinigungsfähig', reason: why + ' · Frist ' + days + ' Tage abgelaufen', dueAt: due } : P('Regel nicht erfüllt');
}

// Bericht des Probelaufs. Liest ausschließlich: Auftragsspeicher (job/), Dokument (state.json) und Konzept-Objekte derselben Umgebung.
// stores: { lab, data } – bereits umgebungsspezifisch (TEST oder LIVE). deps: { listConcepts, getConcept, sha256, isObjectsDoc, refsOf }
export async function buildJobReport(stores, deps, { now = new Date(), env = null, parallel = 8 } = {}) {
  const S = { consistency: 'strong' }, errors = [];
  const { blobs } = await stores.lab.list({ prefix: 'job/' });
  const keys = blobs.map(b => b.key).filter(k => /^job\/[A-Za-z0-9-]{1,80}$/.test(k)).sort();
  // Konzepte: nur im Objektmodus mit vollständiger Liste vertrauenswürdig
  let doc = null; try { const t = await stores.data.get('state.json', S); doc = t ? JSON.parse(t) : null; } catch (e) { errors.push('Dokument nicht lesbar: ' + (e && e.message || e)); }
  const objMode = !!(doc && deps.isObjectsDoc(doc)), docRefs = doc ? deps.refsOf(doc) : {};
  let concepts = { mode: doc ? (objMode ? 'objects' : 'eingebettet') : 'unbekannt', count: 0, complete: false, checked: 0 }, byJob = new Map();
  if (objMode) {
    try {
      const list = await deps.listConcepts(stores.data); concepts.count = list.length; concepts.complete = list.complete !== false;
      for (const it of list) {
        let proof = { ok: false, reason: '' }, rec = null;
        try {
          const c = await deps.getConcept(stores.data, it.id); const ref = docRefs[it.id];
          if (!c) proof.reason = 'Objekt fehlt';
          else { try { rec = JSON.parse(c.raw); } catch (e) { rec = null; }
            const sha = deps.sha256(c.raw);
            proof = { rev: c.meta.rev, sha: c.meta.sha, ok: false, reason: '' };
            if (!rec || rec.id !== it.id) proof.reason = 'Inhalt nicht lesbar oder ID passt nicht';
            else if (c.meta.state !== 'active') proof.reason = 'Objekt nicht aktiv (' + c.meta.state + ')';
            else if (!c.meta.sha || sha !== c.meta.sha) proof.reason = 'Prüfsumme des Inhalts passt nicht zu den Metadaten';
            else if (!ref) proof.reason = 'Kein Verweis im Dokument (labConceptRefs)';
            else if (+ref.rev !== +c.meta.rev || ref.sha !== c.meta.sha) proof.reason = 'Revision/Prüfsumme weichen vom Dokumentverweis ab';
            else proof.ok = true; }
        } catch (e) { proof = { ok: false, reason: 'Lesefehler: ' + (e && e.message || e) }; }
        concepts.checked++;
        for (const r of (rec ? jobRefsOf(rec) : [])) { const a = byJob.get(r.jobId) || []; a.push({ ...r, conceptId: it.id, proof }); byJob.set(r.jobId, a); }
      }
    } catch (e) { errors.push('Konzept-Objekte nicht prüfbar: ' + (e && e.message || e)); concepts.complete = false; }
  }
  const trusted = objMode && concepts.complete && !errors.length;
  // Aufträge lesen (begrenzt parallel), Größe gemessen in Byte
  const out = new Array(keys.length);
  for (let i = 0; i < keys.length; i += parallel) {
    await Promise.all(keys.slice(i, i + parallel).map(async (k, j) => {
      const id = k.slice(4); let raw = null, rec = null, readError = null;
      try { raw = await stores.lab.get(k, S); if (raw === null) readError = 'nicht vorhanden'; else { try { rec = JSON.parse(raw); } catch (e) { readError = 'kein gültiges JSON'; } } }
      catch (e) { readError = String(e && e.message || e); }
      const bytes = raw === null ? null : Buffer.byteLength(raw, 'utf8');
      out[i + j] = classifyJob({ id, rec, bytes, readError, refs: byJob.get(id) || [], conceptsTrusted: trusted, now });
    }));
  }
  const cats = ['bereinigungsfähig', 'noch nicht fällig', 'geschützt', 'movement'], sum = {};
  for (const c of cats) { const l = out.filter(x => x.category === c); sum[c] = { count: l.length, bytes: l.reduce((n, x) => n + (x.bytes || 0), 0) }; }
  return { env, at: now.toISOString(), dryRun: true, rules: { ...RETENTION, scope: 'Nur Content-Engine-Aufträge (ce…/cd…); Movement Engine nur erfasst' },
    total: { count: out.length, bytes: out.reduce((n, x) => n + (x.bytes || 0), 0), unmeasured: out.filter(x => x.bytes === null).length },
    summary: sum, concepts, errors, trusted, jobs: out,
    notes: ['Probelauf: es wurde nichts verändert oder gelöscht.', 'Kostenprotokoll labUsage ist im Dokument auf 500 Einträge begrenzt – ungelöste Anforderung (siehe docs/Speicher_S2.md).'] };
}
