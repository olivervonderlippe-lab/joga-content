/* Speicherarchitektur S1: Anzeige für Konzept-Objekte – Speicherstatus der Konzepte, Konfliktlösung, Speicheranzeige,
   Umstellung (nur TEST), Rückweg, vollständiger Export, Index-Prüfung und unterbrochene Wiederherstellung.
   Nur bestehende UI-Bausteine (btn, syncbar, store-panel). */
const ceKbx = (b) => b == null ? '–' : b >= 1024 * 1024 ? (b / 1024 / 1024).toFixed(2).replace('.', ',') + ' MB' : (b / 1024).toFixed(1).replace('.', ',') + ' KB';
const CE_PHASE = { lokal: 'lokal gesichert', objekt: 'Synchronisation ausstehend', konflikt: 'Konflikt', fehler: 'Fehler' };

// Hinweis im Speicherbalken: nur wenn nicht alles gespeichert ist oder die lokale Sicherung nicht funktioniert
function CeSyncNotice({ s }) {
  const x = s.ceSum, c = s.ce ? s.ce() : null; if (!x || (x.allSaved && !x.localError && !(c && c.pending && c.pending.unavailable))) return null;
  const Bt = ({ onClick, children, primary }) => <button className={'btn btn-sm' + (primary ? ' primary' : '')} onClick={onClick} style={{ marginRight: 6, marginTop: 4 }}>{children}</button>;
  const mgr = c && c.mgr; const [busy, setBusy] = useState(null);
  const act = async (id, fn) => { setBusy(id); try { await fn(id); } finally { setBusy(null); } };
  return <div data-ce-sync-notice style={{ marginTop: 4 }}>
    <b>Konzepte: {x.status}.</b>{' '}
    {x.lokal.length > 0 && <span data-ce-lokal>{x.lokal.length} lokal gesichert, Speicherung auf dem Server folgt{x.lokal[0].error ? ' (' + x.lokal[0].error + ')' : ''}. </span>}
    {x.ausstehend.length > 0 && <span data-ce-ausstehend>{x.ausstehend.length} auf dem Server gespeichert, Index noch nicht bestätigt (nicht vollständig gespeichert). </span>}
    {x.fehler.map(f => <div key={f.id} data-ce-fehler>Fehler bei {f.id}: {f.error}</div>)}
    {x.konflikt.map(f => <div key={f.id} data-ce-konflikt={f.id}><b>Konflikt bei Konzept {f.id}</b> – nichts überschrieben. {f.server ? 'Auf dem Server liegt inzwischen Revision ' + f.server.rev + (f.server.savedAt ? ' vom ' + syncTime(f.server.savedAt) : '') + (f.server.client ? ' (' + f.server.client + ')' : '') + '.' : f.error}
      <div><Bt primary onClick={s.downloadWork}>Arbeitsstand herunterladen</Bt><Bt onClick={() => window.confirm('Serverfassung laden? Deine lokale Fassung dieses Konzepts wird verworfen.') && act(f.id, mgr.takeServer)}>Serverfassung laden (meine verwerfen)</Bt><Bt onClick={() => window.confirm('Deine Fassung bewusst über die Serverfassung speichern?') && act(f.id, mgr.keepMine)}>Meine Fassung bewusst speichern</Bt>{busy === f.id ? ' …' : ''}</div></div>)}
    {x.localError && <div data-ce-localerror style={{ marginTop: 2 }}>{x.localError}</div>}
    {c && c.pending && c.pending.unavailable && <div data-ce-noidb>Lokale Zwischenablage (IndexedDB) nicht verfügbar: {c.pending.unavailable}. Ungespeicherte Konzeptänderungen liegen nur im Arbeitsspeicher dieses Tabs.</div>}
  </div>;
}

// Unterbrochene oder laufende Wiederherstellung: Speichern gesperrt, bis fortgesetzt oder zurückgesetzt
function CeRestoreNotice({ s }) {
  const [st, setSt] = useState(null), [msg, setMsg] = useState(null);
  const check = async () => { try { setSt(await api.bkJson('action=restore-status')); } catch (e) { setSt(null); } };
  useEffect(() => { check(); }, [s.info.backupsChanged, s.sync === 'fehler']);
  if (!st || !st.locked) return null;
  const run = async (action) => { const a = await s.askAdmin(action === 'restore-resume' ? 'Wiederherstellung fortsetzen' : 'Auf den Stand vor der Wiederherstellung zurücksetzen'); if (!a) return;
    try { const r = await api.bkJson('action=' + action, { method: 'POST', headers: { 'x-joga-admin': a } }); setMsg(action === 'restore-resume' ? 'Fortgesetzt und abgeschlossen.' : 'Zurückgesetzt.'); await check(); await s.afterRestore(); } catch (e) { setMsg('Nicht möglich: ' + e.message); } };
  return <div data-ce-restore-notice style={{ marginTop: 4 }}>
    <b>{st.interrupted ? 'Wiederherstellung unterbrochen – Speichern gesperrt.' : 'Wiederherstellung läuft – Speichern kurz gesperrt.'}</b> {st.journal ? 'Schritt: ' + st.journal.state + (st.journal.source ? ', Quelle ' + st.journal.source : '') + (st.journal.preRestore ? ', Vorab-Sicherung ' + st.journal.preRestore : '') + '.' : ''} Deine Änderungen bleiben lokal gesichert.
    {st.interrupted && <div><button className="btn btn-sm primary" style={{ marginRight: 6, marginTop: 4 }} onClick={() => run('restore-resume')}>Wiederherstellung fortsetzen</button><button className="btn btn-sm" style={{ marginTop: 4 }} onClick={() => run('restore-reset')}>Auf den Stand davor zurücksetzen</button></div>}
    {msg && <div>{msg}</div>}
  </div>;
}

// Speicheranzeige: gemessen vs. geschätzt, Umstellung (nur TEST), Rückweg, Export, Index-Prüfung
function CeStoragePanel({ s }) {
  const st = s.stateRef.current || {}, objMode = CS.isObjects(st), c = s.ce ? s.ce() : null, mgr = c && c.mgr, x = s.ceSum;
  const [sz, setSz] = useState(null), [jr, setJr] = useState(null), [est, setEst] = useState(null), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false), [rep, setRep] = useState(null);
  // LIVE-Freigabe vom Server (CE_OBJECTS_LIVE); ohne sie wird die Umstellung in LIVE nicht angeboten
  const [liveOk, setLiveOk] = useState(false);
  useEffect(() => { if (api.env !== 'live') return; api.ce('GET', 'action=status').then(r => setLiveOk(!!(r && r.status === 200 && r.data && r.data.liveObjects === true))).catch(() => setLiveOk(false)); }, []);
  const measure = async () => { try { const r = await api.ce('GET', 'action=sizes'); setSz(r.status === 200 ? r.data : { error: (r.data && r.data.error) || r.status }); } catch (e) { setSz({ error: e.message }); }
    try { if (navigator.storage && navigator.storage.estimate) setEst(await navigator.storage.estimate()); } catch (e) { setEst(null); } };
  useEffect(() => { measure(); }, [objMode]);
  const idxBytes = SYNC.utf8(JSON.stringify(st.labConceptIndex || [])), snapBytes = SYNC.utf8(JSON.stringify(st.labMoveSnaps || {})), refBytes = SYNC.utf8(JSON.stringify(st.labConceptRefs || {}));
  const pend = mgr ? [...mgr.entries.values()] : [], pendBytes = pend.reduce((n, e) => n + SYNC.utf8(e.raw || ''), 0);
  const deps = () => s.ceDeps();
  const waitSaved = async (pred) => { const r = await window.__jogaEnsureSaved(pred, 30000); return r; };
  const backup = async (note) => { const r = await api.bkJson('action=create&kind=pre-migration', { method: 'POST', headers: { 'x-joga-note': note } }); return r; };
  const migrate = async () => {
    // LIVE nur, wenn der Server die Freigabe meldet (CE_OBJECTS_LIVE), und nur nach ausdrücklicher Eingabe
    if (api.env !== 'test' && !(api.env === 'live' && liveOk)) { setMsg('Die Umstellung ist für ' + String(api.env).toUpperCase() + ' nicht freigegeben.'); return; }
    if (api.env === 'live' && (window.prompt('LIVE auf Konzept-Objekte umstellen. Vorher: Freigabe erteilt, ältere Produktions-Deploys gelöscht, LIVE-Sicherung geprüft.\nZur Bestätigung LIVE UMSTELLEN eingeben:') || '').trim() !== 'LIVE UMSTELLEN') { setMsg('Nicht umgestellt: Bestätigung fehlt.'); return; }
    if (api.env !== 'live' && !window.confirm('Content Engine auf Konzept-Objekte umstellen?\n\n1. Vollständige Sicherung „Vor Speicherumstellung“\n2. Jedes Konzept als eigenes Objekt speichern und per Prüfsumme bestätigen\n3. Erst danach das Dokument umstellen\n\nDer Rückweg bleibt jederzeit möglich.')) return;
    setBusy(true); setMsg('Sicherung wird erstellt …');
    try {
      if (s.pending || s.sync !== 'gespeichert') { const w = await waitSaved(() => true); if (w !== 'ok') throw new Error('Erst müssen alle Änderungen gespeichert sein (' + w + ')'); }
      const b = await backup('vor Umstellung auf Konzept-Objekte'); setMsg('Sicherung ' + b.key + ' geprüft. Konzepte werden geschrieben und bestätigt …');
      const r = await CS.migrate(deps(), s.stateRef.current, { backupKey: b.key, overwriteStale: true }); if (!r.ok) throw new Error(r.error);
      const w = await waitSaved(st2 => CS.isObjects(st2)); if (w !== 'ok') throw new Error('Objekte geschrieben und bestätigt, Umstellung des Dokuments aber nicht vom Server bestätigt (' + w + '). Erneut ausführen ist gefahrlos.');
      setRep(r); setMsg('Umgestellt: ' + r.report.length + ' Konzepte als Objekte gespeichert und bestätigt (' + ceKbx(r.migration.bytes) + '). Sicherung: ' + b.key);
    } catch (e) { setMsg('Nicht umgestellt: ' + e.message); } finally { setBusy(false); measure(); }
  };
  const unmigrate = async () => {
    if (!window.confirm('Zurück zur eingebetteten Speicherung? Alle Konzepte werden geladen, geprüft und wieder im Dokument gespeichert. Die Objekte bleiben auf dem Server erhalten.')) return;
    setBusy(true); setMsg('Sicherung wird erstellt …');
    try { const ens = mgr ? await mgr.ensure(20000) : 'ok'; if (ens !== 'ok') throw new Error(ens);
      const b = await backup('vor Rückweg zur eingebetteten Speicherung'); const r = await CS.unmigrate(deps(), s.stateRef.current); if (!r.ok) throw new Error(r.error);
      const w = await waitSaved(st2 => !CS.isObjects(st2)); if (w !== 'ok') throw new Error('Rückweg nicht vom Server bestätigt (' + w + ')');
      setMsg('Zurückgestellt: ' + r.concepts + ' Konzepte wieder eingebettet. Sicherung: ' + b.key); } catch (e) { setMsg('Nicht zurückgestellt: ' + e.message); } finally { setBusy(false); measure(); }
  };
  const exportAll = async () => { setBusy(true); try { const ex = await CS.exportFull(deps(), mgr, s.stateRef.current); saveText(JSON.stringify(ex), 'joga-export-' + (api.env || 'unbekannt') + '-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json');
    setMsg('Export: Dokument + ' + Object.keys(ex.objects).length + ' Konzept-Objekte' + (ex.localPending.length ? ' + ' + ex.localPending.length + ' lokal ungespeicherte Fassungen' : '') + (ex.problems.length ? ' · Probleme: ' + ex.problems.join(', ') : '')); } catch (e) { setMsg('Export fehlgeschlagen: ' + e.message); } finally { setBusy(false); } };
  const repair = async () => { if (!mgr) return; setBusy(true); try { const r = await CS.repair(deps(), mgr, s.stateRef.current, { trigger: 'manuell' }); setMsg(r.ok === false && r.error ? r.error : 'Index geprüft: ' + r.plan.ok + ' passend, ' + (r.entry.updated.length + r.entry.adopted.length) + ' repariert, ' + r.plan.missing.length + ' fehlend, ' + r.plan.orphanInactive.length + ' ausgeschlossen/entfernt (nicht reaktiviert), ' + r.plan.fresh.length + ' gerade gespeichert (später erneut prüfen)' + (r.entry.failed.length ? ', nicht reparierbar: ' + r.entry.failed.join(', ') : '')); } finally { setBusy(false); measure(); } };
  // S2a: Probelauf zur Aufbewahrung der KI-Aufträge (nur lesend, eigene Umgebung); Bericht als JSON herunterladbar
  const jobsDryRun = async () => { setBusy(true); setMsg('KI-Aufträge werden geprüft (Probelauf, nur lesend) …');
    try { const r = await api.ce('GET', 'action=jobs'); if (r.status !== 200) throw new Error((r.data && r.data.error) || ('HTTP ' + r.status)); setJr(r.data);
      const m = r.data.summary; setMsg('Probelauf ' + String(r.data.env).toUpperCase() + ': ' + r.data.total.count + ' Aufträge · ' + ceKbx(r.data.total.bytes) + ' (gemessen) · bereinigungsfähig ' + m['bereinigungsfähig'].count + ' · noch nicht fällig ' + m['noch nicht fällig'].count + ' · geschützt ' + m['geschützt'].count + ' · Movement ' + m.movement.count + '. Nichts verändert.'); }
    catch (e) { setMsg('Probelauf nicht möglich: ' + e.message); } finally { setBusy(false); } };
  const jobsDownload = () => { if (jr) saveText(JSON.stringify(jr, null, 1), 'joga-ki-auftraege-probelauf-' + jr.env + '-' + jr.at.slice(0, 16).replace(/[:T]/g, '-') + '.json'); };
  const o = sz && sz.measured && sz.measured.objects, bk = sz && sz.measured && sz.measured.backups, jobs = sz && sz.measured && sz.measured.jobs;
  return <div data-ce-storage-panel style={{ marginTop: 8 }}>
    <div><b>Content Engine · Speicherart:</b> {objMode ? 'Konzept-Objekte (seit ' + syncTime((st.ceStore || {}).since) + ')' : 'eingebettet im Dokument'}</div>
    <div style={{ fontSize: 12 }}>
      <div>Kompakter Index: {(st.labConceptIndex || []).length} Einträge · {ceKbx(idxBytes)} (gemessen){objMode ? ' · Verweise ' + Object.keys(st.labConceptRefs || {}).length + ' (' + ceKbx(refBytes) + ')' : ''} · Bewegungs-Snapshots {Object.keys(st.labMoveSnaps || {}).length} ({ceKbx(snapBytes)}, im Dokument)</div>
      <div data-ce-objsize>Konzept-Objekte auf dem Server: {!sz ? 'misst …' : o && !o.error ? o.count + ' Objekte (' + o.active + ' aktiv) · ' + ceKbx(o.bytes) + ' (gemessen)' + (o.largest ? ' · größtes ' + ceKbx(o.largest.bytes) : '') : 'nicht messbar – ' + ((o && o.error) || sz.error)}</div>
      <div data-ce-idbsize>Lokale Zwischenablage (IndexedDB): {objMode ? pend.length + ' ungespeicherte Konzeptfassungen · ' + ceKbx(pendBytes) + ' (gemessen)' : 'nicht aktiv'}{est ? ' · Browser-Speicher dieser Website insgesamt ' + ceKbx(est.usage) + ' von ca. ' + ceKbx(est.quota) + ' (Angabe des Browsers)' : ''}</div>
      <div data-ce-pendsync>Ausstehende Synchronisationen: {x ? (x.allSaved ? 'keine' : x.lokal.length + ' lokal gesichert, ' + x.ausstehend.length + ' Index ausstehend, ' + x.konflikt.length + ' Konflikt') : 'keine'}</div>
      <div data-ce-jobsize>KI-Aufträge und Rohantworten: {jr ? jr.total.count + ' Aufträge · ' + ceKbx(jr.total.bytes) + ' (gemessen im Probelauf' + (jr.total.unmeasured ? ', ' + jr.total.unmeasured + ' nicht messbar' : '') + ')' : jobs && !jobs.error ? jobs.count + ' Aufträge · Größe: „KI-Aufträge prüfen“' : 'nicht ermittelbar'} · nicht im Backup · nicht gelöscht</div>
      <div data-ce-bksize>Backups: {bk && !bk.error ? bk.count + ' Sicherungen · ' + ceKbx(bk.bytes) + ' (gemessen' + (bk.withoutSize ? ', ' + bk.withoutSize + ' ohne Größenangabe' : '') + ')' : 'nicht messbar'}</div>
    </div>
    <div className="btn-row">
      {!objMode && (api.env === 'test' || (api.env === 'live' && liveOk)) && <button className="btn btn-sm" data-ce-migrate disabled={busy} onClick={migrate} style={{ marginRight: 6, marginTop: 6 }}>{api.env === 'live' ? 'LIVE auf Konzept-Objekte umstellen …' : 'Auf Konzept-Objekte umstellen (nur TEST) …'}</button>}
      {objMode && <button className="btn btn-sm" data-ce-repair disabled={busy} onClick={repair} style={{ marginRight: 6, marginTop: 6 }}>Index prüfen und reparieren</button>}
      <button className="btn btn-sm" data-ce-export disabled={busy} onClick={exportAll} style={{ marginRight: 6, marginTop: 6 }}>Vollständiger Export</button>
      <button className="btn btn-sm" data-ce-jobs disabled={busy} onClick={jobsDryRun} style={{ marginRight: 6, marginTop: 6 }}>KI-Aufträge prüfen (Probelauf)</button>
      {jr && <button className="btn btn-sm" data-ce-jobs-dl onClick={jobsDownload} style={{ marginRight: 6, marginTop: 6 }}>Probelauf-Bericht (JSON)</button>}
      {objMode && <button className="btn btn-sm" data-ce-unmigrate disabled={busy} onClick={unmigrate} style={{ marginRight: 6, marginTop: 6 }}>Zurück zur eingebetteten Speicherung …</button>}
    </div>
    {msg && <div data-ce-msg style={{ marginTop: 4 }}>{msg}</div>}
    {jr && <details data-ce-jobreport style={{ fontSize: 12 }}><summary>Probelauf KI-Aufträge · {String(jr.env).toUpperCase()} · {syncTime(jr.at)} · Fristen {jr.rules.doneDays}/{jr.rules.errorDays} Tage{jr.trusted ? '' : ' · Konzepte nicht vollständig prüfbar – alles geschützt'}</summary>
      {['bereinigungsfähig', 'noch nicht fällig', 'geschützt', 'movement'].map(c => <details key={c} data-ce-jobcat={c}><summary>{c === 'movement' ? 'Movement Engine (nur erfasst)' : c}: {jr.summary[c].count} · {ceKbx(jr.summary[c].bytes)}</summary>
        {jr.jobs.filter(j => j.category === c).map(j => <div key={j.id}>{j.id} · {j.type || '?'} · {j.status || '?'} · {j.bytes === null ? '–' : ceKbx(j.bytes)}{j.dueAt ? ' · fällig ab ' + j.dueAt.slice(0, 10) : ''} · {j.reason}</div>)}</details>)}
      {jr.errors.length > 0 && <div>Hinweise: {jr.errors.join(' · ')}</div>}
      <div>{jr.notes.join(' ')}</div></details>}
    {rep && <details data-ce-migreport style={{ fontSize: 12 }}><summary>Umstellungsbericht ({rep.report.length} Objekte)</summary>{rep.report.map(r => <div key={r.id}>{r.id} · {ceKbx(r.bytes)} · sha256 {r.sha.slice(0, 16)}… · {r.devs} Ausarbeitungen · {r.versions} Versionen · {r.reviews} Reviews · bestätigt</div>)}</details>}
    {objMode && ((st.ceStore || {}).repairs || []).length > 0 && <details style={{ fontSize: 12 }} data-ce-repairlog><summary>Protokoll der Index-Prüfungen ({st.ceStore.repairs.length})</summary>{st.ceStore.repairs.map((r, i) => <div key={i} data-ce-repair-entry={r.invalid ? 'ungueltig' : 'ok'}>{r.invalid ? <b>UNGÜLTIG · </b> : null}{syncTime(r.at)} · {r.trigger} · {r.ok} passend · repariert {r.updated.concat(r.adopted).join(', ') || '–'} · fehlend {r.missing.join(', ') || '–'} · ausgeschlossen {r.orphanInactive}{r.invalid ? ' · ' + r.note : ''}</div>)}</details>}
    {mgr && mgr.log().length > 0 && <details style={{ fontSize: 12 }} data-ce-log><summary>Konzeptspeicher in diesem Tab ({mgr.log().length})</summary>{mgr.log().map((l, i) => <div key={i}>{l.at.slice(11, 19)} · {l.t}</div>)}</details>}
  </div>;
}
