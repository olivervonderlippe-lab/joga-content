/* ---- Export (Phase 1): Video in Clips zerlegen. Eigener Bereich, nur sichtbar, wenn der Server den Export freigibt (EXPORT_ENABLED).
   Upload direkt nach R2 (signierte URLs, Teile zu 8 MiB, Abbruch und Fortsetzen); Verarbeitung serverseitig, Browser darf danach zu. ---- */
const EXPORT_UPLOAD_KEY = 'joga_export_upload';
async function exportApi(method, path, body) {
  const r = await fetch('/api/export' + path, { method, headers: api.headers(), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.code = j.code; e.status = r.status; e.data = j; throw e; }
  return j;
}
const exportKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');

// Teil-Upload per XHR: Fortschritt pro Byte, sofortiger Abbruch aller laufenden Teile
function makeUploader(onProgress) {
  const inflight = new Set(); let stop = false;
  const paused = () => Object.assign(new Error('abgebrochen'), { code: 'paused' });
  const putXhr = (url, blob, onBytes) => new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); inflight.add(x); x.open('PUT', url);
    x.upload.onprogress = (e) => onBytes(e.loaded);
    x.onload = () => { inflight.delete(x); x.status >= 200 && x.status < 300 ? resolve() : reject(Object.assign(new Error('HTTP ' + x.status), { code: x.status === 403 ? 'expired' : 'http' })); };
    x.onerror = () => { inflight.delete(x); reject(Object.assign(new Error('Netzwerkfehler'), { code: 'network' })); };
    x.onabort = () => { inflight.delete(x); reject(paused()); };
    x.send(blob);
  });
  async function putPart(url, blob, onBytes) {
    for (let i = 0; i < 4; i++) {
      if (stop) throw paused();
      try { return await putXhr(url, blob, onBytes); } catch (e) { onBytes(0); if (stop || e.code === 'paused') throw paused(); if (e.code === 'expired') throw e; }
      await new Promise(r => setTimeout(r, 1000 * 2 ** i));
    }
    throw new Error('Teil-Upload fehlgeschlagen');
  }
  async function run(jobId, f, partSize, totalParts, doneSet, partsFn) {
    stop = false;
    const todo = []; for (let n = 1; n <= totalParts; n++) if (!doneSet.has(n)) todo.push(n);
    const partBytes = (n) => Math.min(f.size, n * partSize) - (n - 1) * partSize;
    let doneBytes = [...doneSet].reduce((a, n) => a + partBytes(n), 0); const live = new Map(), t0 = Date.now(), startBytes = doneBytes;
    const show = () => { const cur = doneBytes + [...live.values()].reduce((a, b) => a + b, 0); const sec = (Date.now() - t0) / 1000; onProgress({ bytes: cur, total: f.size, rate: sec > 1 ? (cur - startBytes) / sec : null }); };
    show();
    while (todo.length) {
      if (stop) throw paused();
      const batch = todo.splice(0, 8);
      const { urls } = partsFn ? await partsFn(batch) : await exportApi('POST', `/jobs/${jobId}/parts`, { parts: batch });
      const queue = urls.slice(), workers = [];
      for (let w = 0; w < 3; w++) workers.push((async () => {
        while (queue.length) {
          if (stop) throw paused();
          const { n, url } = queue.shift();
          await putPart(url, f.slice((n - 1) * partSize, Math.min(f.size, n * partSize)), (b) => { live.set(n, b); show(); });
          live.delete(n); doneBytes += partBytes(n); show();
        }
      })());
      await Promise.all(workers);
    }
  }
  return { run, pause: () => { stop = true; for (const x of [...inflight]) x.abort(); } };
}

// Ein oder mehrere Clips ins iPhone-Teilen-Menü („Videos sichern“); sonst normaler Download
async function exportShare(items) {
  try {
    const files = [];
    for (const it of items) { const b = await (await fetch(it.url)).blob(); files.push(new File([b], it.name, { type: 'video/mp4' })); }
    if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files }); return 'geteilt'; }
    for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3); }
    return 'heruntergeladen';
  } catch (e) { if (e.name === 'AbortError') return 'abgebrochen'; throw e; }
}

function ExportBar({ value }) {
  return <div className="export-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}><div style={{ width: (Math.max(0, Math.min(1, value)) * 100).toFixed(1) + '%' }} /></div>;
}

function ExportSplit({ limits, onCreated }) {
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState(null);          // { dur, w, h } aus dem Browser
  const [src, setSrc] = useState(null);
  const [mode, setMode] = useState('equal');
  const [parts, setParts] = useState(3);
  const [every, setEvery] = useState(30);
  const [marksTxt, setMarksTxt] = useState('');
  const [maxFps, setMaxFps] = useState('');        // '' = Original
  const [size, setSize] = useState((limits && limits.defaultSize) || 'performance-2x');
  const [up, setUp] = useState(null);              // { phase, bytes, total, rate, msg }
  const [busy, setBusy] = useState(false);
  const key = useRef(null), uploader = useRef(null), video = useRef(null);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  const saved = (() => { try { return JSON.parse(localStorage.getItem(EXPORT_UPLOAD_KEY) || 'null'); } catch (e) { return null; } })();
  const canResume = !!(saved && file && saved.name === file.name && saved.size === file.size && !busy);

  const pick = (f) => {
    setFile(f || null); setMeta(null); setUp(null); key.current = f ? exportKey() : null;
    if (src) URL.revokeObjectURL(src);
    setSrc(f ? URL.createObjectURL(f) : null);
  };
  const parsed = EXPORT.parseMarks(marksTxt);
  const dur = meta && meta.dur;
  const plan = !file || !dur ? null : mode === 'equal' ? EXPORT.equal(dur, parts) : mode === 'interval' ? EXPORT.interval(dur, every) : (parsed.bad.length ? { ok: false, error: 'Nicht lesbar: ' + parsed.bad.join(', '), segments: [] } : EXPORT.marks(dur, parsed.values));
  const fileErr = file && meta ? EXPORT.fileCheck(file, dur) : null;
  const ready = !!(file && meta && !fileErr && plan && plan.ok && !busy);
  const addMark = () => { const v = video.current; if (!v) return; const t = Math.round(v.currentTime * 10) / 10; setMode('marks'); setMarksTxt(x => (x.trim() ? x.trim() + ' ' : '') + String(t).replace('.', ',')); };

  const runUpload = async (jobId, partSize, totalParts, done) => {
    uploader.current = makeUploader((p) => setUp({ phase: 'upload', ...p }));
    try {
      await uploader.current.run(jobId, file, partSize, totalParts, done);
      setUp(u => ({ ...u, phase: 'complete', msg: 'Upload vollständig – Auftrag wird gestartet …' }));
      const c = await exportApi('POST', `/jobs/${jobId}/complete`, {});
      localStorage.removeItem(EXPORT_UPLOAD_KEY);
      setUp({ phase: 'done', msg: `Auftrag ${jobId.slice(0, 8)} übergeben (${EXPORT.STATE[c.state] || c.state}). Du kannst die App jetzt schließen; das Ergebnis erscheint unten.` });
      onCreated();
    } catch (e) {
      setUp(u => ({ ...(u || {}), phase: 'stopped', msg: e.code === 'paused' ? 'Upload angehalten. „Upload fortsetzen“ macht an der letzten Stelle weiter (gleiche Datei wählen).' : 'Fehler: ' + e.message }));
    }
  };
  // Doppeltipp-Schutz: sofort sperren; der Server verhindert Doppelaufträge zusätzlich (Schlüssel und Fingerabdruck)
  const start = async () => {
    if (!ready) return; setBusy(true);
    try {
      const c = await exportApi('POST', '/jobs', { name: file.name, size: file.size, contentType: file.type || 'video/mp4', segments: plan.segments, mode, maxFps: maxFps ? Number(maxFps) : null, machineSize: size, clientKey: key.current });
      localStorage.setItem(EXPORT_UPLOAD_KEY, JSON.stringify({ jobId: c.id, name: file.name, size: file.size, at: new Date().toISOString() }));
      let done = new Set();
      if (c.reused) { const u = await exportApi('GET', `/jobs/${c.id}/uploaded`); done = new Set(u.parts.map(p => p.n)); }
      onCreated();
      await runUpload(c.id, c.partSize, c.totalParts, done);
    } catch (e) { setUp({ phase: 'stopped', msg: 'Fehler: ' + e.message }); }
    finally { setBusy(false); }
  };
  const resume = async () => {
    if (!canResume) return; setBusy(true);
    try {
      const u = await exportApi('GET', `/jobs/${saved.jobId}/uploaded`);
      if (u.state !== 'uploading') { localStorage.removeItem(EXPORT_UPLOAD_KEY); setUp({ phase: 'stopped', msg: 'Dieser Upload ist nicht mehr offen (' + (EXPORT.STATE[u.state] || u.state) + ').' }); return; }
      await runUpload(saved.jobId, u.partSize, u.totalParts, new Set(u.parts.map(p => p.n)));
    } catch (e) { setUp({ phase: 'stopped', msg: 'Fehler: ' + e.message }); }
    finally { setBusy(false); }
  };

  return (
    <div className="card export-card" data-export-split>
      <h2>Video zerlegen</h2>
      <Field label="Video"><input type="file" accept="video/*" data-export-file onChange={e => pick(e.target.files[0])} /></Field>
      {file && <p className="txt-muted export-meta">{file.name} · {EXPORT.fmtBytes(file.size)}{meta ? ` · ${EXPORT.fmtDur(meta.dur)} · ${meta.w}×${meta.h}` : ' · Dauer wird gelesen …'}</p>}
      {src && <video ref={video} src={src} controls playsInline muted preload="metadata" className="export-video"
        onLoadedMetadata={e => setMeta({ dur: e.target.duration, w: e.target.videoWidth, h: e.target.videoHeight })}
        onError={() => setMeta({ dur: NaN, w: 0, h: 0 })} />}
      {fileErr && <p className="txt-bad">{fileErr}</p>}

      <div className="row wrap" data-export-mode>
        <Tag on={mode === 'equal'} onClick={() => setMode('equal')}>Gleich große Teile</Tag>
        <Tag on={mode === 'interval'} onClick={() => setMode('interval')}>Zeitintervall</Tag>
        <Tag on={mode === 'marks'} onClick={() => setMode('marks')}>Schnittmarken</Tag>
      </div>
      {mode === 'equal' && <Field label="Anzahl Teile (2–10)"><Num value={parts} onChange={setParts} /></Field>}
      {mode === 'interval' && <Field label="Länge je Teil in Sekunden (Rest wird letzter Teil)"><Num value={every} onChange={setEvery} /></Field>}
      {mode === 'marks' && <>
        <Field label="Schnittmarken in Sekunden (z. B. 12,5 31 1:05)"><input type="text" inputMode="text" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done" value={marksTxt} onChange={e => setMarksTxt(e.target.value)} data-export-marks /></Field>
        <div className="btn-row"><Btn small onClick={addMark} disabled={!src}>Marke an Abspielposition setzen</Btn>{marksTxt && <Btn small onClick={() => setMarksTxt('')}>Marken löschen</Btn>}</div>
      </>}
      {plan && (plan.ok
        ? <div className="export-plan" data-export-plan><b>{plan.segments.length} Teile</b>{plan.note ? <span className="txt-muted"> · {plan.note}</span> : null}
            <ol>{plan.segments.map((s, i) => <li key={i}>{EXPORT.fmtDur(s.start)} – {EXPORT.fmtDur(s.end)} <span className="txt-muted">({EXPORT.fmtDur(s.end - s.start)})</span></li>)}</ol></div>
        : <p className="txt-bad" data-export-plan-error>{plan.error}</p>)}

      <div className="grid2">
        <Field label="Bildrate"><select value={maxFps} onChange={e => setMaxFps(e.target.value)} data-export-fps><option value="">Original</option><option value="30">Höchstens 30 fps</option></select></Field>
        <Field label="Maschine"><select value={size} onChange={e => setSize(e.target.value)} data-export-size>{((limits && limits.allowedSizes) || ['performance-2x', 'performance-4x']).map(s => <option key={s} value={s}>{s.replace('performance-', 'perf. ')}{s === (limits && limits.defaultSize) ? ' · Standard' : ''}</option>)}</select></Field>
      </div>
      <p className="txt-muted export-hint">performance-2x reicht für Luna und iPhone 4K mit 30 fps. Für iPhone 4K mit 60 fps performance-4x wählen. Grenze je Auftrag: 10 min Rechenzeit und 0,05 $, alle Schritte und Wiederholungen eingeschlossen.</p>

      <div className="btn-row">
        <Btn kind="primary" onClick={start} disabled={!ready} data-export-start>Hochladen und zerlegen</Btn>
        {up && up.phase === 'upload' && <Btn onClick={() => uploader.current && uploader.current.pause()}>Upload anhalten</Btn>}
        {canResume && (!up || up.phase !== 'upload') && <Btn onClick={resume}>Upload fortsetzen</Btn>}
      </div>
      {up && <div className="export-up" data-export-progress>
        {up.total ? <><ExportBar value={up.bytes / up.total} /><p className="txt-muted">{EXPORT.fmtBytes(up.bytes)} von {EXPORT.fmtBytes(up.total)}{up.rate ? ` · ${(up.rate / 1e6).toFixed(1).replace('.', ',')} MB/s` : ''}</p></> : null}
        {up.msg && <p>{up.msg}</p>}
      </div>}
    </div>
  );
}

function ExportJob({ j, refresh }) {
  const [d, setD] = useState(null), [open, setOpen] = useState(false), [msg, setMsg] = useState(null);
  const load = async () => { try { setD(await exportApi('GET', '/jobs/' + j.id)); } catch (e) { setMsg(e.message); } };
  useEffect(() => { if (open) load(); }, [open, j.state]);
  const abort = async () => { if (!window.confirm('Auftrag abbrechen? Eine laufende Maschine wird sofort beendet.')) return; try { await exportApi('POST', `/jobs/${j.id}/abort`, {}); } catch (e) { setMsg(e.message); } refresh(); };
  const large = async () => {
    try { await exportApi('POST', `/jobs/${j.id}/retry-large`, {}); }
    catch (e) {
      if (e.code !== 'budget-approval-required') { setMsg(e.message); return refresh(); }
      const r = e.data, total = Math.ceil((r.spent + r.need) * 1000) / 1000;
      if (!window.confirm(`Kostenpflichtige Wiederholung über der Grenze von 0,05 $.\nBisher verbraucht: ${r.spent} $\nUngünstigster Fall performance-4x: ${r.need} $\n\nNeue Gesamtgrenze ${total} $ ausdrücklich freigeben?`)) return;
      try { await exportApi('POST', `/jobs/${j.id}/retry-large`, { approveBudgetUsd: total }); } catch (e2) { setMsg(e2.message); }
    }
    refresh();
  };
  const share = async (items) => { setMsg('Wird vorbereitet …'); try { const r = await exportShare(items); setMsg(r === 'abgebrochen' ? null : r === 'geteilt' ? 'An das Teilen-Menü übergeben.' : 'Heruntergeladen.'); } catch (e) { setMsg('Teilen fehlgeschlagen: ' + e.message); } };
  const st = j.state, s = d && d.summary;
  const cls = st === 'done' ? 'txt-ok' : (st === 'failed' || st === 'aborted') ? 'txt-bad' : '';
  return (
    <div className="card slim export-job" data-export-job={j.id}>
      <div className="card-top"><b className={cls}>{EXPORT.STATE[st] || st}</b><span className="txt-muted">{new Date(j.createdAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></div>
      <div>{j.name} · {EXPORT.fmtBytes(j.size)}</div>
      <div className="txt-muted">{j.params ? `${j.params.segments.length} Teile · ${j.params.maxFps ? 'höchstens ' + j.params.maxFps + ' fps' : 'Originalbildrate'} · ` : ''}{j.machineSize}
        {j.progress && EXPORT.active(st) ? ` · Clip ${j.progress.clip}/${j.progress.of}` : ''}
        {j.result && j.result.runtimeSeconds ? ` · ${Math.round(j.result.runtimeSeconds)} s` : ''}
        {j.costTotalUsd ? ` · ${EXPORT.fmtUsd(j.costTotalUsd)}` : ''}</div>
      {EXPORT.active(st) && j.progress && j.progress.of ? <ExportBar value={(j.progress.clip || 0) / j.progress.of} /> : null}
      {j.error && <div className="txt-bad">{EXPORT.ERROR[j.error.code] || j.error.code}{j.error.message && !EXPORT.ERROR[j.error.code] ? ': ' + j.error.message : ''}</div>}
      <div className="btn-row">
        {st === 'done' && <Btn small kind="primary" onClick={() => setOpen(!open)}>{open ? 'Ergebnis schließen' : 'Ergebnis'}</Btn>}
        {(st === 'failed' || st === 'aborted') && <Btn small onClick={() => setOpen(!open)}>{open ? 'Details schließen' : 'Details'}</Btn>}
        {!EXPORT.terminal(st) && <Btn small onClick={abort}>Abbrechen</Btn>}
        {st === 'failed' && j.error && j.error.code === 'cpu-bound' && !j.upsized && <Btn small onClick={large}>Mit performance-4x wiederholen</Btn>}
      </div>
      {msg && <p className="txt-muted">{msg}</p>}
      {open && d && <div className="export-detail">
        {d.downloads && <>
          <div className="btn-row">
            <Btn small kind="primary" onClick={() => share(d.downloads.map(x => ({ url: x.url, name: x.name })))}>Alle Clips in Fotos sichern</Btn>
            {d.zip && <a className="btn btn-sm" href={d.zip.url} data-export-zip>ZIP laden ({EXPORT.fmtBytes(d.zip.bytes)})</a>}
          </div>
          <ul className="export-clips">{d.downloads.map(x => <li key={x.n}><span>{x.name} · {EXPORT.fmtBytes(x.bytes)}</span><span className="btn-row"><Btn small onClick={() => share([{ url: x.url, name: x.name }])}>Teilen / sichern</Btn><a className="btn btn-sm" href={x.url}>Laden</a></span></li>)}</ul>
          <p className="txt-muted">Links gelten 10 Minuten; „Ergebnis“ erneut öffnen erzeugt neue. Dateien werden 24 h nach Fertigstellung gelöscht.</p>
        </>}
        {s && <table className="tbl export-tech"><tbody>
          {s.source && <tr><td>Quelle</td><td>{s.source.codec} {s.source.width}×{s.source.height}, {s.source.fps} fps, {EXPORT.fmtDur(s.source.durationS)}, {s.source.hdr || 'SDR'}</td></tr>}
          {s.output && <tr><td>Ausgabe</td><td>{s.output.width}×{s.output.height}, {s.output.fps} fps{s.output.maxFps ? ' (Grenze ' + s.output.maxFps + ')' : ''}, {s.output.tonemap}</td></tr>}
          {s.speedFactor ? <tr><td>Geschwindigkeit</td><td>{String(s.speedFactor).replace('.', ',')}× Echtzeit</td></tr> : null}
          {s.resources && <tr><td>Maschine</td><td>{s.resources.cores} Kerne, CPU Ø {s.resources.cpuAvgPct} %, RAM max {s.resources.memUsedMaxMB} MB</td></tr>}
          {s.zip && <tr><td>ZIP</td><td>{s.zip.entries} Dateien, {EXPORT.fmtBytes(s.zip.bytes)}, {String(s.zip.seconds).replace('.', ',')} s</td></tr>}
          <tr><td>Kosten</td><td>{EXPORT.fmtUsd(d.costTotalUsd)} von {EXPORT.fmtUsd(d.budgetUsd)} ({(d.costs || []).length} Versuch{(d.costs || []).length === 1 ? '' : 'e'})</td></tr>
          {s.clips && s.clips.length ? <tr><td>Clips</td><td>{s.clips.map(c => `#${c.n} ${EXPORT.fmtDur(c.durationS)} · A/V ${c.avOffsetMs} ms`).join(' · ')}</td></tr> : null}
        </tbody></table>}
        <details><summary className="txt-muted">Verlauf</summary><pre className="export-pre">{(d.history || []).map(h => h.at.slice(11, 19) + ' ' + h.ev + (h.code ? ' ' + h.code : '') + (h.size ? ' ' + h.size : '')).join('\n')}</pre></details>
      </div>}
    </div>
  );
}

function ExportTech() {
  const [out, setOut] = useState(null), [busy, setBusy] = useState(false), [fmt, setFmt] = useState('4:5');
  const run = async (label, fn) => { setBusy(true); setOut({ label, text: 'läuft …' }); try { setOut({ label, data: await fn() }); } catch (e) { setOut({ label, text: 'Fehler: ' + e.message }); } finally { setBusy(false); } };
  const d = out && out.data;
  return (
    <details className="card slim export-techbox" data-export-tech>
      <summary><b>Technik</b> <span className="txt-muted">Selbsttest, Maschinen, Bereinigung (Probelauf)</span></summary>
      <div className="btn-row">
        <Btn small disabled={busy} onClick={() => run('Selbsttest', () => exportApi('GET', '/selftest'))}>Selbsttest</Btn>
        <Btn small disabled={busy} onClick={() => run('Maschinen', () => exportApi('GET', '/machines'))}>Maschinen</Btn>
        <Btn small disabled={busy} onClick={() => run('Bereinigung (Probelauf)', () => exportApi('POST', '/cleanup', { dryRun: true }))}>Bereinigung prüfen</Btn>
      </div>
      <div className="btn-row" data-carousel-proof>
        <select value={fmt} onChange={e => setFmt(e.target.value)} aria-label="Format für den Render-Nachweis">{['4:5', '3:4', '1:1', '9:16'].map(f => <option key={f} value={f}>{f}</option>)}</select>
        <Btn small disabled={busy} onClick={() => run('Render-Nachweis ' + fmt, async () => { const r = await fetch('/api/carousel/proof', { method: 'POST', headers: api.headers(), body: JSON.stringify({ format: fmt }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return { proof: j }; })}>Render-Nachweis (Fotos, Server)</Btn>
      </div>
      {out && <div className="export-detail"><b>{out.label}</b>
        {out.text && <p>{out.text}</p>}
        {d && d.checks && <><p className={d.ok ? 'txt-ok' : 'txt-bad'}>{d.ok ? 'Alle Prüfungen bestanden' : 'Prüfungen mit Fehlern'}</p><ul className="export-checks">{d.checks.map((c, i) => <li key={i} className={c.ok ? '' : 'txt-bad'}>{c.ok ? '✓' : '✗'} {c.name}{c.detail ? <span className="txt-muted"> · {c.detail}</span> : null}</li>)}</ul></>}
        {d && d.proof && <div data-carousel-proof-result>
          <p>{d.proof.coldStart ? 'Kaltstart' : 'Warm'} · {d.proof.slides.length} Slides in {(d.proof.totalMs / 1000).toFixed(2).replace('.', ',')} s ({Math.round(d.proof.perSlideMs)} ms je Slide) · RAM max {d.proof.rssMaxMB} MB von {d.proof.memoryLimitMB || '?'} MB · {d.proof.cost.gbSeconds.toString().replace('.', ',')} GB-s = {d.proof.cost.credits.toString().replace('.', ',')} Credits (≈ {d.proof.cost.usd.toFixed(5).replace('.', ',')} $) · Schrift {d.proof.font}</p>
          <div className="export-proof">{d.proof.slides.map((x, i) => <figure key={i}><img src={x.dataUrl} alt={'Slide ' + (i + 1)} /><figcaption>{x.kind} · {EXPORT.fmtBytes(x.bytes)} · {Math.round(x.timings.totalMs)} ms{x.warnings.length ? ' · ' + x.warnings.join('; ') : ''}</figcaption></figure>)}</div>
        </div>}
        {d && d.machines && <p>{d.app} · {d.active} aktiv · {d.machines.length} gesamt</p>}
        {d && d.jobs && !d.checks && <><p>Probelauf: nichts gelöscht. Fällig wären {d.jobs.filter(x => x.action === 'delete').length} Aufträge.</p><ul className="export-checks">{d.jobs.map(x => <li key={x.id}>{x.id.slice(0, 8)} · {EXPORT.STATE[x.state] || x.state} · {x.reason}{x.dueAt ? ' · fällig ' + new Date(x.dueAt).toLocaleString('de-DE') : ''}</li>)}</ul></>}
      </div>}
    </details>
  );
}

function ExportView({ status, onClose }) {
  const [jobs, setJobs] = useState(null), [err, setErr] = useState(null), [tab, setTab] = useState('split');
  const timer = useRef(null);
  const load = async () => {
    clearTimeout(timer.current);
    try { const r = await exportApi('GET', '/jobs'); setJobs(r.jobs); setErr(null); if (r.jobs.some(j => EXPORT.active(j.state) || j.state === 'uploading')) timer.current = setTimeout(load, 4000); }
    catch (e) { setErr(e.message); timer.current = setTimeout(load, 10000); }
  };
  useEffect(() => { load(); return () => clearTimeout(timer.current); }, []);
  const build = (typeof LAB_ENGINE_BUILD !== 'undefined' && LAB_ENGINE_BUILD.commit) || 'lokal';
  return (
    <section data-export-view>
      <header className="head"><h1>Export</h1><Btn small onClick={onClose}>Schließen</Btn></header>
      <p className="txt-muted export-version" data-export-version>Seitenversion {build} · {status.env === 'live' ? 'LIVE' : 'TEST'}{status.workerPinned ? '' : ' · Worker für diese Umgebung noch nicht eingetragen'}</p>
      <div className="row wrap export-tabs" role="tablist"><Tag on={tab === 'split'} onClick={() => setTab('split')}>Video zerlegen</Tag><Tag on={tab === 'carousel'} onClick={() => setTab('carousel')}>Carousel</Tag></div>
      {tab === 'carousel' ? <CarouselView status={status} /> : <>
      <ExportSplit limits={status.limits} onCreated={load} />
      <div className="head"><h2>Aufträge</h2><Btn small onClick={load}>Aktualisieren</Btn></div>
      {err && <p className="txt-bad">{err}</p>}
      {jobs && !jobs.length && <p className="txt-muted">Noch keine Aufträge.</p>}
      {(jobs || []).map(j => <ExportJob key={j.id} j={j} refresh={load} />)}
      </>}
      <ExportTech />
    </section>
  );
}
