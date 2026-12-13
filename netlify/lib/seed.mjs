// Schritt E: Neubefüllung der Testumgebung aus Live. Reine Funktion, ohne Speicherzugriff.
// Live liefert den Grundstand. Aus dem bisherigen Teststand wird je nach Auswahl übernommen:
//   review     Freigaben und Prüfstände (Standard an): bei Abweichung gilt der Teststand, Abweichungen werden gemeldet
//   runs       Laufindex (Standard an): Vereinigung über die Lauf-ID
//   feedback   Bewertungen (Standard an): je Lauf Vereinigung über die Ereignis-ID, keine Bewertung geht verloren
//   engineRuns volle Laufdetails (Standard an): Vereinigung, die neuesten 40 aus beiden Beständen
//   concepts   Content Engine (Standard an): Konzepte, Konzeptindex und Bewegungs-Snapshots, Vereinigung über ID bzw. Schlüssel
//   ideas      Testideen (Standard aus): nur auf ausdrücklichen Wunsch
//   pieces     Test-Pieces (Standard aus): nur auf ausdrücklichen Wunsch
// Einträge, die nur im Teststand existieren, tragen env: 'test' (Herkunft). Gleiche IDs werden nie doppelt übernommen;
// bei gleicher ID gilt der Live-Eintrag (Ausnahme: Freigaben, dort gilt wie bisher der Teststand).
export const SEED_DEFAULTS = { review: true, runs: true, feedback: true, engineRuns: true, concepts: true, ideas: false, pieces: false };
export const SEED_AREAS = { review: 'Freigaben und Prüfstände', runs: 'LAB: Laufindex', feedback: 'LAB: Bewertungen', engineRuns: 'LAB: volle Laufdetails', concepts: 'LAB: Content-Konzepte', ideas: 'LAB: Testideen', pieces: 'Test-Pieces' };
const REVIEW_KEYS = ['labReview', 'labLibReview', 'labEdgeReview'];
const KEEP_KEYS = ['labReviewBackups', 'labImportLog'];
const FULL_RUNS = 40;
const norm = (e) => JSON.stringify(Object.keys(e || {}).filter(k => k !== 'at' && k !== 'via').sort().map(k => [k, e[k]]));
const mark = (x) => (x && typeof x === 'object' && x.env !== 'test' ? { ...x, env: 'test' } : x);
const evKey = (e) => e && e.id != null ? 'id:' + e.id : 'json:' + JSON.stringify(e);

export function normalizeOptions(o) { const out = { ...SEED_DEFAULTS }; Object.keys(SEED_DEFAULTS).forEach(k => { if (o && typeof o[k] === 'boolean') out[k] = o[k]; }); return out; }

// Liste mit id: Live-Einträge + Testeinträge mit neuer ID (markiert). Ergebnis und Zählung.
function unionById(live, test) {
  const l = Array.isArray(live) ? live : [], t = Array.isArray(test) ? test : [], have = new Set(l.map(x => x && x.id));
  const extra = t.filter(x => x && x.id != null && !have.has(x.id)).map(mark);
  return { list: l.concat(extra), kept: extra.length, same: t.length - extra.length };
}

export function seedMerge(live, test, options) {
  const o = normalizeOptions(options), data = { ...live }, report = {}, conflicts = [];
  const T = test || {};
  const count = (x) => Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0;
  // Freigaben und Prüfstände
  { let kept = 0, dropped = 0;
    REVIEW_KEYS.forEach(box => {
      const t = T[box] || {}, l = live[box] || {};
      if (!o.review) { dropped += Object.keys(t).filter(k => norm(t[k]) !== norm(l[k])).length; return; }
      if (!T[box] && !live[box]) return;
      const merged = { ...l };
      Object.entries(t).forEach(([k, e]) => { if (l[k] && norm(l[k]) !== norm(e)) conflicts.push(box + ':' + k); merged[k] = e; kept++; });
      data[box] = merged;
    });
    const tb = (T.labSettings || {}).breath;
    if (tb && Object.keys(tb).length) { if (o.review) { const lb = (live.labSettings || {}).breath; if (lb && JSON.stringify(lb) !== JSON.stringify(tb)) conflicts.push('labSettings:breath'); data.labSettings = { ...(live.labSettings || {}), breath: tb }; kept++; } else dropped++; }
    KEEP_KEYS.forEach(k => { if (T[k]) { if (o.review) data[k] = T[k]; else dropped++; } });
    report.review = { on: o.review, fromLive: REVIEW_KEYS.reduce((n, k) => n + count(live[k]), 0), kept, dropped, conflicts: conflicts.length };
  }
  // Laufindex, volle Läufe, Ideen, Pieces: Vereinigung über die ID
  const listArea = (name, key, on, post) => {
    const t = T[key] || [];
    if (!on) { const have = new Set((live[key] || []).map(x => x && x.id)); report[name] = { on, fromLive: count(live[key]), kept: 0, dropped: t.filter(x => x && !have.has(x.id)).length }; return; }
    const u = unionById(live[key], t); let list = u.list, cut = 0;
    if (post) { const p = post(list); cut = list.length - p.length; list = p; }
    if (live[key] !== undefined || u.kept) data[key] = list;
    report[name] = { on, fromLive: count(live[key]), kept: u.kept, dropped: 0, duplicates: u.same, ...(cut ? { trimmed: cut } : {}) };
  };
  listArea('runs', 'labRunIndex', o.runs, (l) => l.slice().sort((a, b) => String(b.created || '').localeCompare(String(a.created || ''))));
  listArea('engineRuns', 'labEngineRuns', o.engineRuns, (l) => l.slice().sort((a, b) => String(b.created || '').localeCompare(String(a.created || ''))).slice(0, FULL_RUNS));
  // Content Engine: Konzepte und Index wie Läufe (Testeinträge markiert, keine Duplikate), Snapshots je Schlüssel (Live hat Vorrang)
  { const byCreated = (l) => l.slice().sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
    const keys = ['labConcepts', 'labConceptIndex', 'labMoveSnaps'];
    if (!o.concepts) { const have = new Set((live.labConceptIndex || []).map(x => x && x.id)); report.concepts = { on: false, fromLive: count(live.labConceptIndex), kept: 0, dropped: (T.labConceptIndex || []).filter(x => x && !have.has(x.id)).length }; }
    else if (keys.some(k => live[k] !== undefined || T[k] !== undefined)) {
      const c = unionById(live.labConcepts, T.labConcepts), ix = unionById(live.labConceptIndex, T.labConceptIndex);
      if (live.labConcepts !== undefined || c.kept) data.labConcepts = byCreated(c.list);
      if (live.labConceptIndex !== undefined || ix.kept) data.labConceptIndex = byCreated(ix.list);
      const ls = live.labMoveSnaps || {}, ts = T.labMoveSnaps || {}, snaps = { ...ls }; let sk = 0;
      Object.entries(ts).forEach(([k, v]) => { if (!(k in ls)) { snaps[k] = mark(v); sk++; } });
      if (live.labMoveSnaps !== undefined || sk) data.labMoveSnaps = snaps;
      report.concepts = { on: true, fromLive: count(live.labConceptIndex), kept: ix.kept, dropped: 0, duplicates: ix.same, conceptsKept: c.kept, snapsKept: sk };
    } else report.concepts = { on: true, fromLive: 0, kept: 0, dropped: 0 }; }
  listArea('ideas', 'labIdeas', o.ideas);
  listArea('pieces', 'content', o.pieces);
  // Bewertungen: je Lauf Vereinigung der Ereignisse
  { const t = T.labFeedback || {}, l = live.labFeedback || {};
    if (!o.feedback) report.feedback = { on: false, fromLive: Object.values(l).reduce((n, a) => n + count(a), 0), kept: 0, dropped: Object.entries(t).reduce((n, [r, a]) => { const h = new Set((l[r] || []).map(evKey)); return n + (a || []).filter(e => !h.has(evKey(e))).length; }, 0) };
    else { const merged = { ...l }; let kept = 0, dup = 0;
      Object.entries(t).forEach(([runId, evs]) => { const base = merged[runId] || [], h = new Set(base.map(evKey));
        const add = (evs || []).filter(e => !h.has(evKey(e))).map(mark); dup += (evs || []).length - add.length; kept += add.length;
        if (add.length) merged[runId] = base.concat(add).sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))); });
      if (live.labFeedback !== undefined || kept) data.labFeedback = merged;
      report.feedback = { on: true, fromLive: Object.values(l).reduce((n, a) => n + count(a), 0), kept, dropped: 0, duplicates: dup }; } }
  return { data, report, conflicts, options: o, kept: report.review.kept };
}

// Speicherarchitektur S1: Ein aus LIVE kopierter Konzeptlauf darf in TEST keinen Auftrag fortsetzen oder neu starten (keine doppelten
// Kosten, keine fremden Auftragsreferenzen). Laufende Aufträge werden als „aus LIVE übernommen, nicht fortsetzbar“ gekennzeichnet.
const SEED_NOTE = 'Aus LIVE übernommen: Der Auftrag lief in LIVE und wird in TEST nicht fortgesetzt.';
export function sanitizeLiveConcept(c) {
  if (!c || typeof c !== 'object') return c;
  const r = JSON.parse(JSON.stringify(c)); let n = 0;
  if (r.status === 'läuft') { r.status = 'abgebrochen'; r.seedNote = SEED_NOTE; n++; }
  (r.stages || []).forEach(st => { if (st && st.jobId && (st.status === 'läuft' || st.status === 'running' || (st.status === 'Fehler' && st.error && ['zeit', 'netz'].includes(st.error.stage)))) { st.liveJobId = st.jobId; delete st.jobId; st.status = 'abgebrochen'; st.error = { stage: 'seed', error: SEED_NOTE }; n++; } });
  (r.devs || []).forEach(d => { (d.ops || []).forEach(o => { if (o && (o.status === 'läuft' || o.status === 'offen' || (o.status === 'Fehler' && o.error && ['zeit', 'netz', 'start', 'unbekannt'].includes(o.error.stage)))) {
    if (o.jobId) { o.liveJobId = o.jobId; delete o.jobId; } o.status = 'Fehler'; o.error = { stage: 'seed', error: SEED_NOTE }; n++; } });
    if (d.chain && !d.chain.done) d.chain = { ...d.chain, done: true, note: SEED_NOTE }; });
  if (n) r.seedSanitized = n;
  return r;
}
