/* JOGA LAB – Content Engine 1.0, Oberfläche (PR 1, Creative Core): Einstieg mit vier Starts, Ergebnis mit ausgewählter
   Grundidee und aufklappbaren Alternativen, getrennter Qualitätsstatus, Wiederaufnahme unterbrochener Läufe.
   Nur bestehende UI-Bausteine. Transport der KI-Aufträge wie im LAB (Hintergrundfunktion + Abfrage), mit fester Auftrags-ID. */

// KI-Auftrag mit vorgegebener Auftrags-ID: die ID steht vor dem Start im Lauf, damit ein unterbrochener Lauf das Ergebnis später abfragen kann.
async function ceKi(type, params, jobId) {
  let r;
  try { r = await fetch('/.netlify/functions/lab-background', { method: 'POST', headers: api.headers(), body: JSON.stringify({ jobId, type, params }) }); }
  catch (e) { throw new LabError({ status: 'error', stage: 'netz', type, error: 'App-Server nicht erreichbar: ' + e.message }); }
  if (r.status === 401) throw new LabError({ status: 'error', stage: 'pin', type, error: 'PIN falsch' });
  if (!r.ok) throw new LabError({ status: 'error', stage: 'start', type, error: 'Hintergrundfunktion antwortet mit HTTP ' + r.status });
  return cePoll(jobId, type, { startWait: 25000 });
}
// Ergebnis eines Auftrags abfragen (auch nach Unterbrechung). Startet nie einen neuen Auftrag.
async function cePoll(jobId, type, opts = {}) {
  const t0 = Date.now(), limit = opts.timeoutMs || 600000;
  while (Date.now() - t0 < limit) {
    await labSleep(opts.pollMs || 2000);
    let rec;
    try { const q = await fetch('/api/lab-job?id=' + jobId, { headers: api.headers(), cache: 'no-store' }); rec = await q.json(); } catch (e) { continue; }
    if (rec.status === 'done') return { json: rec.json, usage: rec.usage, usageParts: rec.usageParts, truncRetry: !!rec.truncRetry, ms: rec.ms };
    if (rec.status === 'error') throw new LabError({ ...rec, type: type || rec.type });
    if (rec.status === 'pending' && opts.startWait && Date.now() - t0 > opts.startWait) throw new LabError({ status: 'error', stage: 'start', type, error: 'Hintergrundfunktion hat nach ' + Math.round(opts.startWait / 1000) + ' Sek. nicht begonnen' });
    // PR 2: Bei der Wiederaufnahme kennt der Server den Auftrag nicht → Status unklar (nie als „nie gestartet“ gewertet, kein automatischer Neustart)
    if (rec.status === 'pending' && opts.unknownAfter && Date.now() - t0 > opts.unknownAfter) throw new LabError({ status: 'error', stage: 'unbekannt', type, error: 'Der Server kennt den Auftrag (noch) nicht. Er wurde möglicherweise nie gestartet. „Fortsetzen“ fragt erneut ab; ein neuer Auftrag entsteht nur über „Erneut versuchen“.' });
  }
  throw new LabError({ status: 'error', stage: 'zeit', type, error: 'Keine Antwort nach ' + Math.round(limit / 1000) + ' Sek. Der Auftrag kann auf dem Server noch fertig werden; „Ergebnis erneut abfragen“ startet keinen neuen Auftrag.' });
}
const ceDeps = (save) => ({ ki: ceKi, poll: (id) => cePoll(id, 'ceExplore'), save, uid, now: () => new Date().toISOString(), usage: labUsageEntries, cost: lpCost });
// Speichern mit Herkunftsmarkierung (Testumgebung) wie bei den Movement-Läufen; Konzept, Index und Bewegungs-Snapshot in einem Schritt
const ceSaver = (update) => (r0) => { const r = r0 && !r0.env && LABI.testMark().env ? { ...r0, ...LABI.testMark() } : r0; update(s => CE.store(s, r)); };
const ceKb = (b) => b == null ? '–' : b >= 1024 * 1024 ? (b / 1024 / 1024).toFixed(2).replace('.', ',') + ' MB' : (b / 1024).toFixed(1).replace('.', ',') + ' KB';
const CE_START = [['bewegung', 'MIT BEWEGUNG'], ['idee', 'EIGENE IDEE'], ['visuell', 'VISUELLE AUFGABE'], ['frei', 'FREI']];
const CE_START_NAME = { bewegung: 'Bewegung → Content', idee: 'Eigene Idee', visuell: 'Visuelle Aufgabe', frei: 'Freier Ausgangsgedanke' };
const ceTechCol = (st) => ({ gültig: 'var(--ok)', 'gültig mit Hinweisen': LAB_PROV_COL.abgeleitet, ungültig: LAB_PROV_COL.offen })[st]; // erst beim Rendern (LAB_PROV_COL kommt aus lab_view.jsx)

function CeView({ state, update, autoStart, onAutoStarted, initialRun }) {
  const [form, setForm] = useState({ start: initialRun ? 'bewegung' : 'bewegung', runId: initialRun || null, text: '', format: null, prefs: {}, wish: '' });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [openId, setOpenId] = useState(null);
  const active = useRef({}); // Läufe, die dieser Tab gerade ausführt
  const save = ceSaver(update);
  // PR 2: synchroner Datensatz-Speicher für Ausarbeitungen (Ablauf und Bearbeitung über dieselbe patch-Funktion)
  const mirror = useRef({}), stRef = useRef(state); stRef.current = state;
  const store = cdStore(mirror, stRef, save);
  useEffect(() => { Object.keys(mirror.current).forEach(id => { if (!active.current[id]) delete mirror.current[id]; }); }, [state]);
  const runDev = (recId) => async (fn) => { if (busy) return; setBusy(true); setErr(null); active.current[recId] = true;
    try { const r = await fn(cdDeps(store)); if (r && r.error) setErr(r.error); return r; } catch (e) { setErr(e.message); } finally { delete active.current[recId]; setBusy(false); } };
  const concepts = state.labConcepts || [];
  // Speicherarchitektur S1: im Objektmodus ist labConcepts nur der Cache geladener Konzepte; Übersicht aus dem Index, Laden bei Bedarf
  const objMode = CS.isObjects(state), refs = CS.refsOf(state);
  const [ceLoad, setCeLoad] = useState({}); const [, setTick] = useState(0);
  useEffect(() => { const f = () => setTick(x => x + 1); ceBus.subs.add(f); return () => ceBus.subs.delete(f); }, []);
  const loadConcept = async (id) => { if (!objMode || !ceBus.mgr || concepts.some(c => c.id === id) || (ceLoad[id] && ceLoad[id].busy)) return; setCeLoad(x => ({ ...x, [id]: { busy: true } }));
    const r = await ceBus.mgr.load(id); setCeLoad(x => ({ ...x, [id]: r.ok ? { ok: true, mismatch: r.mismatch } : { error: r.error } })); };
  const curMissing = !!openId && !concepts.some(c => c.id === openId);
  useEffect(() => { if (curMissing) loadConcept(openId); }, [openId, curMissing, objMode, !!ceBus.mgr]); // auch nach Übernahme eines neueren Stands aus einem anderen Tab
  // Unterbrochene Läufe: laut Index laufend oder abgebrochen → diese wenigen Konzepte laden, damit „Fortsetzen“ möglich ist
  const idxStuck = objMode ? [...new Set(Object.entries(refs).filter(([, r]) => r.status === 'läuft' || r.status === 'abgebrochen').map(([id]) => id).concat((state.labConceptIndex || []).filter(x => refs[x.id] && x.status === 'abgebrochen').map(x => x.id)))] : []; // laufende stehen nicht im Index, aber im Verweis
  useEffect(() => { idxStuck.forEach(id => loadConcept(id)); }, [idxStuck.join(','), !!ceBus.mgr]);
  const runs = CE.runsOf(state).slice(0, 12);
  const used = {}; (state.labConceptIndex || []).forEach(x => { if (x.seq) used[x.seq] = (used[x.seq] || 0) + 1; });
  const exec = async (fn) => { setBusy(true); setErr(null); let first = true;
    try { await fn((r) => { save(r); if (first) { active.current[r.id] = true; setOpenId(r.id); first = false; } }); }
    finally { setBusy(false); } };
  const go = (mode, override) => { if (busy) return; const p = CE.resolve(override || form, mode, state);
    if (p.error) { setErr(p.error); return; }
    exec(async (sv) => { const r = await CE.run(p, state, ceDeps(sv)); delete active.current[r.id]; }); };
  const resume = (c) => { if (busy) return; active.current[c.id] = true; setOpenId(c.id);
    exec(async (sv) => { await CE.resume(c, state, ceDeps(sv)); delete active.current[c.id]; }); };
  useEffect(() => { if (autoStart) { if (onAutoStarted) onAutoStarted(); go(autoStart, autoStart === 'komplett' ? {} : form); } }, []);
  const f = (k, v) => setForm({ ...form, [k]: v });
  const setPref = (k, v) => setForm({ ...form, prefs: { ...form.prefs, [k]: v == null ? undefined : { v, hard: form.prefs[k] ? form.prefs[k].hard : true } } });
  const toggleHard = (k) => setForm({ ...form, prefs: { ...form.prefs, [k]: { ...form.prefs[k], hard: !form.prefs[k].hard } } });
  const cur = concepts.find(c => c.id === openId);
  const stuck = concepts.filter(c => !active.current[c.id] && (c.status === 'läuft' || (c.status === 'abgebrochen' && (c.stages || []).some(s => s.error && ['zeit', 'netz'].includes(s.error.stage)))));
  const st = CE.storage(state);
  const selRun = form.start === 'bewegung' ? runs.find(r => r.id === form.runId) : null;
  return <div data-ce style={{ marginTop: 10 }}>
    <div className="card slim">
      <b>JOGA Content Engine</b>
      <div className="hint">Aus einer Bewegung, einer Idee oder einer visuellen Aufgabe entstehen intern vier unterschiedliche kreative Grundideen; eine wird ausgewählt, die anderen bleiben aufklappbar. Ein KI-Aufruf, echte Kosten. Alles Weitere ist optional.</div>
      <div className="meta" style={{ marginTop: 6 }}>Ausgangspunkt</div>
      <div className="row wrap" style={{ margin: '4px 0' }} data-ce-starts>{CE_START.map(([k, l]) => <Tag key={k} on={form.start === k} onClick={() => f('start', k)}>{l}</Tag>)}</div>
      {form.start === 'bewegung' && <div data-ce-runs>{runs.length === 0 ? <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Noch keine gültige Sequenz. Erst in GENERIEREN eine Sequenz mit der Movement Engine erzeugen, oder mit einer Idee starten.</div>
        : runs.map(r => { const seq = LABI.seqKey(r.result.items); const q = r.result.quality || {};
          return <div key={r.id} data-ce-run={r.id} onClick={() => f('runId', r.id)} style={{ cursor: 'pointer', fontSize: 13, padding: '3px 0', fontWeight: form.runId === r.id ? 700 : 400 }}>
            {form.runId === r.id ? '● ' : '○ '}{(r.finalReview && r.finalReview.name) || (r.leit || {}).title || labFmtName(r.params.format)} · {labFmtName(r.params.format)} · Training {CE.fmtSec(q.trainSec != null ? q.trainSec : r.result.exerciseSec)} · {(r.created || '').slice(5, 10)}{used[seq] ? ' · ' + used[seq] + ' Konzept' + (used[seq] > 1 ? 'e' : '') : ''}</div>; })}</div>}
      {(form.start === 'idee' || form.start === 'visuell') && <textarea data-ce-text rows={3} style={{ width: '100%', marginTop: 4 }} value={form.text} onChange={e => f('text', e.target.value)}
        placeholder={form.start === 'idee' ? 'Idee, Beobachtung, Analogie oder Hook, z. B. „Mein Körper ist wie ein alter Klappstuhl“' : 'Visuelle Aufgabe, z. B. „Eine Sequenz mit einem vollen Wasserglas in beiden Händen“'} />}
      {form.start !== 'bewegung' && <><div className="meta">Format</div><div className="row wrap" style={{ margin: '4px 0' }}><Tag on={form.format == null} onClick={() => f('format', null)}>frei</Tag>{LP_FORMATS.map(([v, l]) => <Tag key={v} on={form.format === v} onClick={() => f('format', v)}>{l}</Tag>)}</div></>}
      {form.start === 'frei' && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Frei: Gezielt entwickelt die Engine eigene Ausgangsgedanken oder visuelle Aufgaben. Beim Überraschen ist die Richtung offen (vorhandene Bewegung oder eigener Ausgangsgedanke).</div>}
      {selRun && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Format {labFmtName(selRun.params.format)} (aus der Sequenz). Die Routine bleibt unverändert.</div>}
      <details style={{ marginTop: 6 }} data-ce-options><summary className="meta">Optionen (alles frei, die KI entscheidet offene Punkte)</summary>
        {CE.PREFS.map(([k, l, opts]) => { const e = form.prefs[k]; return <div key={k} data-ce-pref={k}>
          <div className="meta" style={{ marginTop: 4 }}>{l}{e ? <> · <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => toggleHard(k)}>{e.hard ? 'verbindlich' : 'Präferenz'}</span></> : ''}</div>
          <div className="row wrap" style={{ margin: '2px 0' }}><Tag on={!e} onClick={() => setPref(k, null)}>frei</Tag>{opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, k === 'videoSec' ? o + ' Sek.' : o]; return <Tag key={v} on={!!e && e.v === v} onClick={() => setPref(k, v)}>{t}</Tag>; })}</div></div>; })}
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>„verbindlich“ muss jede Idee erfüllen (wird geprüft), „Präferenz“ ist ein Wunsch. Antippen wechselt.</div>
      </details>
      <textarea data-ce-wish placeholder="Besonderer Wunsch (optional, weich)" value={form.wish} rows={2} onChange={e => f('wish', e.target.value)} style={{ width: '100%', marginTop: 4 }} />
      {err && <div data-ce-err style={{ color: LAB_PROV_COL.offen, fontSize: 13 }}>{err}</div>}
      <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
        <span data-ce-go><Btn kind="primary" disabled={busy} onClick={() => go('gezielt')}>{busy ? 'Läuft …' : 'Ideen entwickeln'}</Btn></span>
        <span data-ce-vorgaben><Btn disabled={busy} onClick={() => go('vorgaben')}>Überraschen – Vorgaben bleiben</Btn></span>
        <span data-ce-surprise><Btn disabled={busy} onClick={() => go('komplett')}>Vollständig überraschen</Btn></span></div>
      <div className="hint" style={{ marginTop: 4 }}>Dauer etwa 3 bis 5 Minuten. Die Steuerung läuft in dieser App: Wird sie geschlossen, rechnet der einzelne KI-Auftrag auf dem Server zu Ende, der Lauf wird beim nächsten Öffnen mit „Fortsetzen“ abgeschlossen, ohne neuen Auftrag.</div>
    </div>
    {stuck.length > 0 && <div className="card slim" data-ce-stuck style={{ marginTop: 8, borderColor: LAB_PROV_COL.abgeleitet }}><b>Unterbrochene Läufe</b>
      {stuck.map(c => <div key={c.id} className="row between" style={{ margin: '4px 0', fontSize: 13 }}><span>{(c.created || '').slice(5, 16).replace('T', ' ')} · {CE_START_NAME[c.params.start]} · {c.status === 'läuft' ? 'KI-Auftrag gestartet, Ergebnis noch nicht abgeholt' : 'Abfrage abgebrochen'}</span>
        <span data-ce-resume><Btn small disabled={busy} onClick={() => resume(c)}>{c.status === 'läuft' ? 'Fortsetzen' : 'Ergebnis erneut abfragen'}</Btn></span></div>)}</div>}
    <CdProfile state={state} update={update} />
    {cur && <CeConcept c={cur} state={state} update={update} store={store} runDev={runDev(cur.id)} busy={busy} onAgain={(runId) => go('gezielt', { start: 'bewegung', runId, prefs: {}, wish: '' })} onRetry={() => resume(cur)} />}
    {openId && objMode && !cur && <div className="meta" data-ce-loading style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>{(ceLoad[openId] || {}).error ? 'Konzept nicht ladbar: ' + ceLoad[openId].error : 'Konzept wird geladen …'}</div>}
    {objMode && (state.labConceptIndex || []).length > 0 && <details className="card slim" style={{ marginTop: 8 }} data-ce-list data-ce-objmode><summary><b>Bisherige Konzeptläufe ({(state.labConceptIndex || []).length}, aus dem Index · volle Details werden beim Öffnen geladen)</b></summary>
      {(state.labConceptIndex || []).map(x => { const loaded = concepts.some(c => c.id === x.id), r = refs[x.id]; return <div key={x.id} data-ce-item={x.id} onClick={() => r && setOpenId(x.id)} style={{ cursor: r ? 'pointer' : 'default', fontSize: 13, marginTop: 4, fontWeight: x.id === openId ? 700 : 400, opacity: r ? 1 : 0.6 }}>
        {(x.created || '').slice(5, 16).replace('T', ' ')} · {CE_START_NAME[x.start]} · {x.title || '–'} · {x.status} · {x.editorial} · {lpSec(x.ms)} · {lpCt(x.cost || 0)}{x.dev ? ' · ' + x.dev.n + ' Ausarbeitung' + (x.dev.n > 1 ? 'en' : '') : ''}{!r ? ' · nur Index' + (x.detailsRemoved ? ' (Details verdichtet)' : '') : loaded ? ' · geladen' : ''}{ceBus.mgr && ceBus.mgr.entries.has(x.id) ? ' · ' + ({ lokal: 'lokal gesichert', objekt: 'Synchronisation ausstehend', konflikt: 'Konflikt', fehler: 'Fehler' })[ceBus.mgr.entries.get(x.id).phase] : ''}</div>; })}
    </details>}
    {!objMode && concepts.length > 0 && <details className="card slim" style={{ marginTop: 8 }} data-ce-list><summary><b>Bisherige Konzeptläufe ({concepts.length}, volle Details)</b></summary>
      {concepts.map(c => { const I = CE.ideaOf(c) || {}; return <div key={c.id} data-ce-item={c.id} onClick={() => setOpenId(c.id)} style={{ cursor: 'pointer', fontSize: 13, marginTop: 4, fontWeight: c.id === openId ? 700 : 400 }}>
        {(c.created || '').slice(5, 16).replace('T', ' ')} · {CE_START_NAME[c.params.start]} · {I.title || '–'} · {c.status} · {((c.quality || {}).editorial || {}).status} · {lpSec(c.totalMs)} · {lpCt(c.totalCost || 0)}{(c.devs || []).length ? ' · ' + c.devs.length + ' Ausarbeitung' + (c.devs.length > 1 ? 'en' : '') : ''}</div>; })}</details>}
    <div className="meta" data-ce-storage style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>{objMode ? <>Speicher (Konzept-Objekte): {Object.keys(refs).length} Konzeptläufe als eigene Objekte auf dem Server ({ceKb(Object.values(refs).reduce((n, r) => n + (r.bytes || 0), 0))} laut Index) · geladen {st.concepts}{ceBus.sum && !ceBus.sum.allSaved ? ' · Konzepte: ' + ceBus.sum.status : ''}</> : <>Speicher: {st.concepts} Konzeptläufe mit vollen Details ({ceKb(st.conceptBytes)})</>} · Index {st.index} Einträge ({ceKb(st.indexBytes)}) · {st.snaps} Bewegungs-Snapshots ({ceKb(st.snapBytes)}){st.indexOnly ? ' · ' + st.indexOnly + ' ältere, nicht gespeicherte Läufe nur noch im Index' : ''}{st.devs ? ' · ' + st.devs + ' Ausarbeitungen mit ' + st.versions + ' Versionen (' + ceKb(st.devBytes) + ')' : ''}. Volle Details: gespeicherte und ausgewählte Konzepte immer, sonst die neuesten {CE.FULL_UNSAVED}. Content Engine {CE.VERSION}.</div>
  </div>;
}

const ceList = (a) => (a || []).filter(Boolean).join(' · ');
function CeIdea({ I, c, state, compact }) {
  const chk = ((c.check || {}).perIdea || {})[I.key] || {};
  return <div data-ce-idea={I.key}>
    {I.principle && <div style={{ fontSize: 14, marginTop: 4 }}><b>Tragender Gedanke:</b> {I.principle}</div>}
    <div style={{ fontSize: 14, marginTop: 2 }}><b>Grundidee:</b> {I.premise}</div>
    <div style={{ fontSize: 13, marginTop: 2 }}><b>Warum:</b> {I.whyWatch}</div>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 2 }}>{ceList([(I.mechanics || []).join(' + '), I.narrative, I.tone, I.expression, (I.filmic || []).map(x => x.device).join(' + ')])}</div>
    {!compact && <>
      <details style={{ marginTop: 6 }} open data-ce-sec="idee"><summary><b>1 · Kreative Idee und Relevanz</b></summary><div style={{ fontSize: 13 }}>
        <div><b>Relevanz für JOGA:</b> {I.relevance}</div><div><b>Integration:</b> {I.integration}</div><div><b>Risiken:</b> {I.risks}</div>{I.hybrid && <div><b>Kombinationspotenzial (nur Hinweis):</b> {I.hybrid}</div>}</div></details>
      <details style={{ marginTop: 4 }} data-ce-sec="bewegung"><summary><b>2 · Bewegung und Dosierung</b></summary><div style={{ fontSize: 13 }}>
        <div><b>Rolle der Bewegung:</b> {I.movementUse}</div>
        {c.moveRef && <CeSnap c={c} state={state} />}
        {chk.need && <CeNeed need={chk.need} />}
        {I.doInstruction != null && <div data-ce-doinstr><b>Mitmach-Anleitung:</b> {I.doInstruction ? 'ja, konkrete Bewegung zum Nachmachen' : 'nein, allgemeiner Bewegungsimpuls'}</div>}
        {(I.doseCommunication || I.doseChannel) && <div><b>Dosierung und Trainingsdauer im Video{I.doseChannel ? ' (' + I.doseChannel + ')' : ''}:</b> {I.doseCommunication || '–'}</div>}
        {(chk.seqClaims || []).length > 0 && <div data-ce-seqclaims><b>Aussagen über die Sequenz:</b> {chk.seqClaims.map((x, i) => <div key={i} data-ce-claim={x.status} style={{ color: x.status === 'Widerspruch' ? LAB_PROV_COL.offen : x.status === 'stimmt' ? 'var(--ok)' : LAB_PROV_COL.abgeleitet }}>{x.kind}{x.step ? ' · Schritt ' + x.step : ''}{x.move ? ' · ' + x.move : ''}: {x.value} – {x.status}{x.note ? ' (' + x.note + ')' : ''}</div>)}
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Geprüft werden nur strukturiert angegebene Aussagen; Fließtext wird nicht vollständig semantisch geprüft.</div></div>}</div></details>
      <details style={{ marginTop: 4 }} data-ce-sec="inszenierung"><summary><b>3 · Inszenierung und Dramaturgie</b></summary><div style={{ fontSize: 13 }}>
        <div><b>Einstieg ({I.opening.kind}):</b> {I.opening.description}</div><div><b>Versprechen und Einlösung:</b> {I.promise}</div>
        <div><b>Dramaturgie:</b> {I.dramaturgy}{I.pattern ? ' (Muster: ' + I.pattern + ')' : ''}</div><div><b>Bild:</b> {I.visual}</div>
        <div><b>Filmische Mittel:</b> {(I.filmic || []).map((x, i) => <div key={i}>· {x.device}: {x.function}</div>)}</div>
        <div data-ce-layers><b>Erzählebenen:</b> {(I.layers || []).map(l => <div key={l.layer}>{l.use === 'verwendet' ? '● ' : '○ '}{l.layer}: {l.how}</div>)}</div></div></details>
      <details style={{ marginTop: 4 }} data-ce-sec="plan"><summary><b>4 · Dreh- und Schnittplan</b></summary><div style={{ fontSize: 13 }}>
        <div>Aufwand: {I.effort}{I.effortNote ? ' – ' + I.effortNote : ''}</div><div>Equipment: {(I.equipment || []).join(', ') || '–'} · Requisiten: {(I.props || []).join(', ') || '–'}</div>
        {I.production && <div data-ce-production><b>Voraussetzungen:</b> {(I.production.needs || []).join(', ') || '–'}{I.production.note ? ' – ' + I.production.note : ''}{I.production.alternative ? <div><b>Realistische Alternative:</b> {I.production.alternative}</div> : null}</div>}
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Der vollständige Dreh- und Schnittplan entsteht mit „Konzept ausarbeiten“.</div></div></details>
      <details style={{ marginTop: 4 }} data-ce-sec="text"><summary><b>5 · Text und Gestaltung</b></summary><div style={{ fontSize: 13 }}>
        <div data-ce-keytexts><b>Tragende Texte:</b> {(I.keyTexts || []).length ? (I.keyTexts || []).map((k, i) => <div key={i}>{k.role}{k.when ? ' (' + k.when + ')' : ''}: „{k.text}“{(chk.textStatus || [])[i] ? <span data-ce-textstatus style={{ color: LAB_PROV_COL.abgeleitet }}> · {chk.textStatus[i]}</span> : null}</div>) : (I.textHook ? '„' + I.textHook + '“' : 'keine (Idee ohne Sprache und Text)')}</div>
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Caption, Overlays und Cover entstehen mit „Konzept ausarbeiten“.</div></div></details>
      <details style={{ marginTop: 4 }} data-ce-sec="pruefung"><summary><b>6 · Qualitätsprüfung</b></summary><div style={{ fontSize: 13 }}>
        <div style={{ color: ceTechCol(chk.status) }}>Technisch: {chk.status}</div>
        {(chk.errors || []).map((x, i) => <div key={'e' + i} style={{ color: LAB_PROV_COL.offen }}>✗ {x}</div>)}
        {(chk.hints || []).map((x, i) => <div key={'h' + i} style={{ color: LAB_PROV_COL.abgeleitet }}>△ {x}</div>)}</div></details>
    </>}
  </div>;
}
function CeSnap({ c, state }) {
  // Bewegungs-Snapshot aus dem Datenbestand (bleibt gültig, auch wenn der volle Movement-Lauf nicht mehr gespeichert ist)
  const s = state || {}, snap = (s.labMoveSnaps || {})[c.moveRef.snap] || CE.snapFor(s, c.moveRef.runId);
  if (!snap) return <div style={{ color: LAB_PROV_COL.offen }}>Bewegungsreferenz {c.moveRef.runId} nicht gefunden.</div>;
  return <div data-ce-snap style={{ marginTop: 2 }}><div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Sequenz (unverändert) · Training {CE.fmtSec(snap.trainSec)} · volle Länge {CE.fmtSec(snap.videoSec)} · Movement {LABI.engineLabel(snap.engine)}</div>
    {snap.items.map((x, i) => <div key={i}>{i + 1}. {x.n} – {x.d}</div>)}</div>;
}
function CeNeed({ need }) {
  const col = { offen: undefined, 'technisch bestätigt': 'var(--ok)', 'fachliche Bestätigung erforderlich': LAB_PROV_COL.abgeleitet, 'praktische Prüfung erforderlich': LAB_PROV_COL.abgeleitet, 'nicht erfüllt': LAB_PROV_COL.offen };
  return <div data-ce-need style={{ marginTop: 4 }}><b>Bewegungsanforderung an die Movement Engine</b>
    <div>Charakter: {need.character}{need.start ? ' · Start: ' + need.start : ''}{need.end ? ' · Ende: ' + need.end : ''}{(need.regions || []).length ? ' · Bereiche: ' + need.regions.join(', ') : ''}{need.space ? ' · Raum: ' + need.space : ''}{(need.props || []).length ? ' · Requisiten: ' + need.props.join(', ') : ''}</div>
    {(need.hard || []).map((h, i) => <div key={i} data-ce-req={h.status}>Hart{h.derived ? ' (abgeleitet)' : ''}: {h.text} <span style={{ color: col[h.status] }}>· {h.status === 'offen' ? 'offen, Prüfung mit dem Movement-Lauf' : h.status}</span> <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>({h.check}{h.note ? '; ' + h.note : ''})</span></div>)}
    {(need.soft || []).length > 0 && <div>Weich: {need.soft.join(' · ')}</div>}
    {need.poolNote && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{need.poolNote}</div>}
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Der Movement-Lauf für diese Richtung folgt mit PR 3. Harte Anforderungen werden nie stillschweigend zu Wünschen.</div></div>;
}

function CeConcept({ c, state, update, store, runDev, busy, onAgain, onRetry }) {
  const I = CE.ideaOf(c), q = c.quality || {}, ed = (q.editorial || {}).status || 'offen';
  const set = (fn) => store ? store.patch(c.id, fn) : update(s => CE.store(s, fn((s.labConcepts || []).find(x => x.id === c.id) || c)));
  const now = () => new Date().toISOString();
  const snap = c.moveRef ? ((state.labMoveSnaps || {})[c.moveRef.snap] || CE.snapFor(state, c.moveRef.runId)) : null;
  return <div className="card" data-ce-concept={c.id} style={{ marginTop: 8 }}>
    {c.status === 'läuft' && <div data-ce-running>Läuft: {(c.stages || []).filter(s => s.status === 'fertig').map(s => s.name).join(', ') || 'Start'} … (ein KI-Auftrag, etwa 3–5 Min.)</div>}
    {c.status === 'abgebrochen' && <div data-ce-error style={{ color: LAB_PROV_COL.offen }}>Abgebrochen: {c.error}{onRetry && <> <span data-ce-retry><Btn small disabled={busy} onClick={onRetry}>{(c.stages || []).some(s => s.error && ['zeit', 'netz'].includes(s.error.stage)) ? 'Ergebnis erneut abfragen' : 'Erneut versuchen (neuer KI-Auftrag, neue Kosten)'}</Btn></span></>}</div>}
    {I && <>
      <div className="hook" data-ce-title>{I.title}</div>
      <div className="meta" data-ce-summary style={{ textTransform: 'none', letterSpacing: 0 }}>{ceList([CE.FORMATS[I.format], I.goal + (I.goal2 ? ' + ' + I.goal2 : ''), 'Video ' + I.videoSec + ' Sek.', snap ? 'Training ' + CE.fmtSec(snap.trainSec) : null, 'Aufwand ' + I.effort, CE_START_NAME[c.params.start]])}</div>
      <div data-ce-quality style={{ fontSize: 13, marginTop: 4 }}>
        <div data-ce-q-tech style={{ color: ceTechCol((q.tech || {}).status) }}>Technische Gültigkeit: {(q.tech || {}).status}{(q.tech || {}).errors && q.tech.errors.length ? ' (' + q.tech.errors.length + ' Fehler)' : ''}{(q.tech || {}).hints && q.tech.hints.length ? ' · ' + q.tech.hints.length + ' Hinweise' : ''}</div>
        <div data-ce-q-creative>Kreative Qualität der Ideenauswahl: Vorauswahl der Exploration, nicht unabhängig geprüft; das unabhängige Review erfolgt mit der Ausarbeitung. KI-Auswahlbegründung: {(q.creative || {}).why}</div>
        {c.selection && c.selection.patternNote && <div data-ce-patternnote>Häufiges Muster, Begründung der KI: {c.selection.patternNote}</div>}
        {c.selection && (c.selection.comparison || []).length > 0 && <details data-ce-comparison><summary className="meta">Vergleichende Beurteilung der KI (Vorauswahl, keine endgültige kreative Auswahl)</summary>
          {c.selection.comparison.map(x => <div key={x.key}><b>{x.key}</b> · Stärken: {x.strengths} · Schwächen: {x.weaknesses} · Aufwand: {x.effort}</div>)}</details>}
        <div data-ce-q-editorial>Redaktionelle Auswahl: {ed}{c.pick && c.pick.by === 'nutzer' ? ' (Idee ' + c.pick.key + ' von dir gewählt)' : ''}</div>
        {c.pick && c.pick.note && <div style={{ color: LAB_PROV_COL.abgeleitet }}>{c.pick.note}</div>}
      </div>
      <CeIdea I={I} c={c} state={state} />
      <details style={{ marginTop: 8 }} data-ce-alts><summary><b>Alternative Grundideen ({(c.ideas || []).length - 1})</b></summary>
        {(c.ideas || []).filter(x => x.key !== I.key).map(A => { const ck = ((c.check || {}).perIdea || {})[A.key] || {};
          return <div key={A.key} className="card slim" data-ce-alt={A.key} style={{ marginTop: 6 }}>
            <div className="row between" style={{ margin: 0 }}><b>{A.key} · {A.title}</b><span style={{ fontSize: 12, color: ceTechCol(ck.status) }}>{ck.status}</span></div>
            <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{ceList([CE.FORMATS[A.format], A.goal, 'Video ' + A.videoSec + ' Sek.', 'Aufwand ' + A.effort])}</div>
            <CeIdea I={A} c={c} state={state} compact />
            <details><summary className="meta">Ganze Idee ansehen</summary><CeIdea I={A} c={c} state={state} /></details>
            <span data-ce-pick={A.key}><Btn small onClick={() => set(r => CE.setPick(r, A.key, now()))}>Diese Idee wählen</Btn></span>
          </div>; })}
        {(c.obvious || []).length > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>Bewusst verworfen (naheliegend): {c.obvious.join(' · ')}</div>}
        {c.selection && c.selection.distinctness && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Unterschiede laut Exploration: {c.selection.distinctness}</div>}
      </details>
      <div className="card slim" data-ce-actions style={{ marginTop: 10, borderColor: 'var(--accent)' }}>
        <div className="row wrap" style={{ gap: 6 }}>
          {ed === 'gespeichert' ? <span data-ce-saved><Btn small onClick={() => set(r => CE.setEditorial(r, 'ausgewählt', now()))}>Gespeichert ✓ – Speichern aufheben</Btn></span>
            : <span data-ce-save><Btn small kind="primary" onClick={() => set(r => CE.setEditorial(r, 'gespeichert', now()))}>Idee speichern</Btn></span>}
          {ed === 'verworfen' ? <span data-ce-undiscard><Btn small onClick={() => set(r => CE.setEditorial(r, 'offen', now()))}>Verwerfen aufheben</Btn></span>
            : <span data-ce-discard><Btn small onClick={() => set(r => CE.setEditorial(r, 'verworfen', now()))}>Verwerfen</Btn></span>}
          {c.moveRef && <span data-ce-again><Btn small disabled={busy} onClick={() => onAgain(c.moveRef.runId)}>Neue Interpretation derselben Bewegung</Btn></span>}
        </div>
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Gespeicherte und ausgearbeitete Konzepte bleiben dauerhaft vollständig erhalten. Produktionsübernahme folgt mit PR 4.</div>
      </div>
      {store && c.status === 'fertig' && <CdPanel c={c} state={state} store={store} runDev={runDev} busy={busy} />}
    </>}
    <details style={{ marginTop: 10 }} data-ce-tech><summary className="meta">Technische Details: Stufen, Kosten {lpCt(c.totalCost || 0)}, Laufzeit {lpSec(c.totalMs)}, Größe {ceKb(c.bytes)}, Versionen</summary>
      <div style={{ fontSize: 13 }}>
        {(c.stages || []).map((s, i) => <div key={i} data-ce-stage={s.name}>{s.name}: {s.status} · {lpSec(s.ms)}{s.aiMs ? ' (KI ' + lpSec(s.aiMs) + ')' : ''}{s.ki ? ' · ' + lpCt(s.cost || 0) + ((s.usage || []).length ? ' · ' + s.usage.reduce((a, e) => a + e.in + e.cr + e.cw, 0) + ' Token rein, ' + s.usage.reduce((a, e) => a + e.out, 0) + ' raus' : '') : ' · lokal, ohne KI'}{s.truncRetry ? ' · Wiederholung nach Abschneiden' : ''}{s.jobId ? ' · Auftrag ' + s.jobId : ''}{(s.failed || []).length ? ' · ' + s.failed.length + ' fehlgeschlagene Aufträge' : ''}{s.error ? ' · Fehler: ' + s.error.error : ''}</div>)}
        <div><b>Gesamt: {lpSec(c.totalMs)} · {lpCt(c.totalCost || 0)}</b>{c.resumed ? ' · ' + c.resumed + '× fortgesetzt' : ''}</div>
        <div>Content Engine {(c.versions || {}).ce} · Modell {(c.versions || {}).model} · Movement Engine (App) {(c.versions || {}).movement}{c.moveRef ? ' · Sequenz erzeugt mit ' + LABI.engineLabel(c.moveRef.engine) : ''}</div>
        <div>Größe des Datensatzes: {ceKb(c.bytes)}{c.env ? ' · Herkunft: Test' : ''}</div>
        {c.context && <div>Kontext: {c.context.memory} frühere Konzepte, {c.context.sameSeq} Interpretationen derselben Sequenz, {c.context.pieces} Beiträge aus dem Produktionsplan · Profil: {c.context.profile}{(c.context.hard || []).length ? ' · verbindlich: ' + c.context.hard.map(x => x.join(' ')).join(', ') : ''}{(c.context.soft || []).length ? ' · Präferenz: ' + c.context.soft.map(x => x.join(' ')).join(', ') : ''}{c.context.impulse ? ' · Zufallsimpuls: ' + c.context.impulse : ''}{(c.context.patterns || []).length ? ' · häufige Muster: ' + c.context.patterns.join(', ') : ''}</div>}
        {c.params.surpriseChoice && <div data-ce-surprise-choice>Surprise Me: {c.params.surpriseChoice.direction}{c.params.surpriseChoice.runId ? ' · Sequenz ' + c.params.surpriseChoice.runId + ' (bisher ' + c.params.surpriseChoice.usedBefore + '× verwendet, ' + c.params.surpriseChoice.candidates + ' zur Wahl)' : ''}</div>}
        {c.params.text && <div>Ausgangstext: „{c.params.text}“</div>}
      </div></details>
  </div>;
}
