/* ---- Carousel-Builder (Phase 2): Entwürfe mit Fotos und Videos, feste Bausteine nach dem abgenommenen Design,
   Vorschau mit derselben Layout-Engine wie der Server, Export läuft serverseitig weiter, auch wenn der Browser zu ist. ---- */
async function carouselApi(method, path, body) {
  const r = await fetch('/api/carousel' + path, { method, headers: api.headers(), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.code = j.code; e.status = r.status; e.data = j; throw e; }
  return j;
}
// Foto im Browser vorbereiten: EXIF-Drehung anwenden, lange Kante höchstens 2160 px, JPEG (HEIC wird so ebenfalls zu JPEG)
async function carouselPreparePhoto(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const s = Math.min(1, 2160 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
  const blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Foto nicht lesbar')), 'image/jpeg', 0.92));
  return { blob, width: w, height: h };
}
function carouselVideoMeta(file) {
  return new Promise((res, rej) => { const v = document.createElement('video'); const u = URL.createObjectURL(file); v.preload = 'metadata'; v.muted = true; v.src = u;
    v.onloadedmetadata = () => { res({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, url: u }); }; v.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Video nicht lesbar')); }; });
}
function carouselPutXhr(url, blob, onProgress) {
  return new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('content-type', 'image/jpeg'); x.upload.onprogress = (e) => onProgress && onProgress(e.loaded / (e.total || blob.size));
    x.onload = () => x.status < 300 ? res() : rej(new Error('Upload HTTP ' + x.status)); x.onerror = () => rej(new Error('Netzwerkfehler')); x.send(blob); });
}

// Vorschau einer Slide: Foto per SVG, Video als echtes <video> unter der SVG-Ebene (gleiche Platzierung wie im Export)
function CarouselSlidePreview({ draft, index, urls, small }) {
  const spec = CAROUSEL_CORE.specFor(draft, index), l = CAROUSEL_LAYOUT.layout(spec);
  const s = draft.slides[index], m = s ? draft.media[s.mediaId] : null, url = m ? urls[m.id] : null;
  const pct = (v, of) => (v / of * 100).toFixed(3) + '%';
  if (m && m.type === 'video' && l.photo) {
    const p = l.photo;
    return (
      <div className="cs-frame" style={{ aspectRatio: `${l.W} / ${l.H}`, background: p.bg }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: pct(l.area.h, l.H), overflow: 'hidden' }}>
          {url && <video src={url + (small ? '#t=' + (s.trim ? s.trim.start : 0) : '')} muted playsInline loop={!small} autoPlay={!small} preload="metadata"
            style={{ position: 'absolute', left: pct(p.x, l.W), top: pct(p.y, l.area.h), width: pct(p.w, l.W), height: pct(p.h, l.area.h), objectFit: 'fill' }} />}
        </div>
        <div className="cs-overlay" dangerouslySetInnerHTML={{ __html: CAROUSEL_LAYOUT.overlaySvg(l).replace('<svg ', '<svg style="width:100%;height:100%;display:block" ') }} />
      </div>
    );
  }
  return <div className="cs-frame" style={{ aspectRatio: `${l.W} / ${l.H}` }} dangerouslySetInnerHTML={{ __html: CAROUSEL_LAYOUT.previewSvg(l, url) }} />;
}

// Sekundenfeld: während der Eingabe nichts prüfen; erst beim Verlassen des Felds oder mit Enter übernehmen (Komma oder Punkt)
function CarouselSeconds({ value, onCommit }) {
  const [txt, setTxt] = useState(String(Math.round(value * 10) / 10).replace('.', ','));
  const commit = () => { const v = Number(txt.replace(',', '.').trim()); if (txt.trim() === '' || !Number.isFinite(v)) { setTxt(String(Math.round(value * 10) / 10).replace('.', ',')); return; } if (Math.abs(v - value) > 1e-6) onCommit(v); };
  return <input type="text" inputMode="decimal" value={txt} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}
function CarouselEditor({ draftId, onBack, status }) {
  const [draft, setDraft] = useState(null), [etag, setEtag] = useState(null), [urls, setUrls] = useState({});
  const [sel, setSel] = useState(0), [saveState, setSaveState] = useState('gespeichert'), [msg, setMsg] = useState(null), [uploads, setUploads] = useState([]);
  const [size, setSize] = useState((status && status.limits && status.limits.defaultSize) || 'performance-2x');
  const [job, setJob] = useState(null), [jobBusy, setJobBusy] = useState(false);
  const saveTimer = useRef(null), etagRef = useRef(null), draftRef = useRef(null), key = useRef(exportKey());
  useEffect(() => { (async () => { try { const r = await carouselApi('GET', '/drafts/' + draftId); setDraft(r.draft); draftRef.current = r.draft; setEtag(r.etag); etagRef.current = r.etag; setUrls(r.mediaUrls); } catch (e) { setMsg(e.message); } })(); return () => clearTimeout(saveTimer.current); }, [draftId]);
  // Automatisch speichern (1,2 s nach der letzten Änderung); bei Konflikt gewinnt der Server-Stand
  const save = async (retry = true) => {
    setSaveState('speichert …');
    try { const r = await carouselApi('PUT', '/drafts/' + draftId, { draft: draftRef.current, etag: etagRef.current }); etagRef.current = r.etag; setEtag(r.etag); setSaveState('gespeichert'); }
    catch (e) {
      // Uploads ändern die Version auf dem Server (Medien verwaltet nur der Server): einmal mit dessen Medien und den eigenen Slides erneut speichern
      if (retry && e.code === 'stale' && e.data && e.data.draft) { draftRef.current = { ...draftRef.current, media: e.data.draft.media }; etagRef.current = e.data.etag; setUrls(u => ({ ...e.data.mediaUrls, ...u })); return save(false); }
      if (e.code === 'stale' && e.data && e.data.draft) { draftRef.current = e.data.draft; setDraft(e.data.draft); etagRef.current = e.data.etag; setEtag(e.data.etag); setUrls(u => ({ ...u, ...e.data.mediaUrls })); setSaveState('gespeichert'); setMsg('Der Entwurf wurde an anderer Stelle geändert – aktueller Stand geladen.'); } else setSaveState('Fehler: ' + e.message); }
  };
  const change = (fn) => { const next = fn(structuredClone(draftRef.current)); draftRef.current = next; setDraft(next); setSaveState('ungespeichert'); clearTimeout(saveTimer.current); saveTimer.current = setTimeout(save, 1200); };
  const setSlide = (patch) => change(d => { Object.assign(d.slides[sel], typeof patch === 'function' ? patch(d.slides[sel]) : patch); return d; });

  // Medien hinzufügen: Fotos verkleinert als JPEG, Videos mehrteilig (Anhalten/Fortsetzen wie im Video-Split)
  const addFiles = async (files) => {
    for (const f of files) {
      const tag = Math.random().toString(36).slice(2, 8), video = /^video\//.test(f.type);
      setUploads(u => u.concat({ tag, name: f.name, p: 0 }));
      const prog = (p) => setUploads(u => u.map(x => x.tag === tag ? { ...x, p } : x));
      try {
        let mid, localUrl;
        if (video) {
          const meta = await carouselVideoMeta(f); localUrl = meta.url;
          const c = await carouselApi('POST', `/drafts/${draftId}/media`, { type: 'video', name: f.name, size: f.size, contentType: f.type || 'video/mp4', width: meta.width, height: meta.height, duration: meta.duration });
          mid = c.mediaId;
          const up = makeUploader((x) => prog(x.bytes / x.total));
          await up.run(mid, f, c.partSize, c.totalParts, new Set(), (parts) => carouselApi('POST', `/drafts/${draftId}/media/${mid}/parts`, { parts }));
        } else {
          const ph = await carouselPreparePhoto(f); localUrl = URL.createObjectURL(ph.blob);
          const c = await carouselApi('POST', `/drafts/${draftId}/media`, { type: 'photo', name: f.name, size: ph.blob.size, width: ph.width, height: ph.height });
          mid = c.mediaId; await carouselPutXhr(c.url, ph.blob, prog);
        }
        const done = await carouselApi('POST', `/drafts/${draftId}/media/${mid}/complete`, {});
        setUrls(u => ({ ...u, [mid]: localUrl || done.url }));
        // Medien verwaltet der Server: aktuellen Stand holen, dann Slide anhängen
        const r = await carouselApi('GET', '/drafts/' + draftId); etagRef.current = r.etag;
        const base = { ...draftRef.current, media: r.draft.media };
        if (base.slides.length < CAROUSEL_CORE.MAX_SLIDES - (base.end.on ? 1 : 0)) base.slides = base.slides.concat(CAROUSEL_CORE.newSlide(r.draft.media[mid], base.slides.length));
        else setMsg('Höchstens ' + CAROUSEL_CORE.MAX_SLIDES + ' Slides inklusive End-Slide');
        change(() => base);
        setUploads(u => u.filter(x => x.tag !== tag));
      } catch (e) { setUploads(u => u.map(x => x.tag === tag ? { ...x, err: e.message } : x)); }
    }
  };
  const move = (i, dir) => change(d => { const j = i + dir; if (j < 0 || j >= d.slides.length) return d; [d.slides[i], d.slides[j]] = [d.slides[j], d.slides[i]]; d.slides.forEach((s, k) => { if (k > 0 && s.kind === 'cover') s.kind = 'content'; }); setSel(j); return d; });
  const remove = (i) => { if (!window.confirm('Slide entfernen?')) return; change(d => { d.slides.splice(i, 1); return d; }); setSel(Math.max(0, i - 1)); };

  // Export: serverseitig; Fortschritt wird abgefragt, Ergebnis bleibt 24 h abrufbar
  const pollRef = useRef(null);
  const poll = async (id) => { clearTimeout(pollRef.current); try { const j = await carouselApi('GET', '/jobs/' + id); setJob(j); if (!['done', 'failed', 'aborted'].includes(j.state)) pollRef.current = setTimeout(() => poll(id), 4000); } catch (e) { setMsg(e.message); } };
  useEffect(() => () => clearTimeout(pollRef.current), []);
  const startExport = async () => {
    if (jobBusy) return; setJobBusy(true);
    try { clearTimeout(saveTimer.current); await save(); const j = await carouselApi('POST', `/drafts/${draftId}/render`, { clientKey: key.current, machineSize: size }); setJob(j); poll(j.id); key.current = exportKey(); }
    catch (e) { setMsg(e.message); } finally { setJobBusy(false); }
  };

  if (!draft) return <div className="card">{msg || 'Lädt …'} <Btn small onClick={onBack}>Zurück</Btn></div>;
  const total = draft.slides.length + (draft.end.on ? 1 : 0), s = draft.slides[sel], m = s ? draft.media[s.mediaId] : null;
  const lay = total ? CAROUSEL_LAYOUT.layout(CAROUSEL_CORE.specFor(draft, Math.min(sel, total - 1))) : null;
  const est = CAROUSEL_CORE.estimate(draft, { machine: size });
  const ready = draft.slides.length > 0 && draft.slides.every(x => draft.media[x.mediaId] && draft.media[x.mediaId].ready) && !uploads.length;
  const T = ({ on, onClick, children }) => <Tag on={on} onClick={onClick}>{children}</Tag>;
  return (
    <div data-carousel-editor>
      <div className="head"><Btn small onClick={onBack}>← Entwürfe</Btn><span className="txt-muted">{saveState} · bleibt 7 Tage nach der letzten Änderung</span></div>
      {msg && <p className="txt-muted" role="status">{msg} <button className="linkbtn" onClick={() => setMsg(null)}>ok</button></p>}
      <div className="card export-card">
        <div className="grid2">
          <Field label="Titel (für Dateinamen und Caption-Vorschlag)"><input type="text" value={draft.title} onChange={e => change(d => { d.title = e.target.value; return d; })} /></Field>
          <Field label="Format (für alle Slides)"><select value={draft.format} onChange={e => change(d => { d.format = e.target.value; return d; })}>{CAROUSEL_CORE.FORMATS.map(f => <option key={f} value={f}>{f}</option>)}</select></Field>
        </div>
        <Field label="Fotos und Videos hinzufügen"><input type="file" multiple accept="image/*,video/*" onChange={e => { addFiles([...e.target.files]); e.target.value = ''; }} data-carousel-add /></Field>
        {uploads.map(u => <div key={u.tag} className="txt-muted">{u.name}: {u.err ? <span className="txt-bad">{u.err}</span> : <ExportBar value={u.p} />}</div>)}
      </div>

      {total > 0 && <div className="cs-strip" data-carousel-strip>{Array.from({ length: total }, (_, i) => (
        <button key={i} className={'cs-thumb' + (i === sel ? ' on' : '')} onClick={() => setSel(i)} aria-label={'Slide ' + (i + 1)}><CarouselSlidePreview draft={draft} index={i} urls={urls} small /></button>))}</div>}

      {total > 0 && <div className="cs-edit">
        <div className="cs-big"><CarouselSlidePreview draft={draft} index={Math.min(sel, total - 1)} urls={urls} />
          {lay && lay.warnings.length > 0 && <p className="txt-bad">{lay.warnings.join(' · ')}</p>}</div>
        <div className="card export-card cs-controls">
          {s ? <>
            <div className="btn-row"><b>Slide {sel + 1} von {total}</b><Btn small onClick={() => move(sel, -1)} disabled={sel === 0}>↑ früher</Btn><Btn small onClick={() => move(sel, 1)} disabled={sel >= draft.slides.length - 1}>↓ später</Btn><Btn small onClick={() => remove(sel)}>Entfernen</Btn></div>
            {sel === 0 && <div className="row wrap"><T on={s.kind === 'cover'} onClick={() => setSlide({ kind: 'cover' })}>Cover</T><T on={s.kind !== 'cover'} onClick={() => setSlide({ kind: 'content' })}>Inhalt</T></div>}
            <Field label="Text"><textarea rows={3} value={s.text} onChange={e => setSlide({ text: e.target.value })} data-carousel-text /></Field>
            <div className="row wrap">{[['top', 'oben'], ['middle', 'Mitte'], ['bottom', 'unten']].map(([v, t]) => <T key={v} on={s.textPos === v} onClick={() => setSlide({ textPos: v })}>{t}</T>)}</div>
            {s.kind !== 'cover' && <div className="row wrap">{['S', 'M', 'L'].map(v => <T key={v} on={s.size === v} onClick={() => setSlide({ size: v })}>Größe {v}</T>)}</div>}
            <div className="row wrap"><T on={s.box === 'dark'} onClick={() => setSlide({ box: 'dark' })}>Box Anthrazit</T><T on={s.box === 'light'} onClick={() => setSlide({ box: 'light' })}>Box Offwhite</T></div>
            <div className="row wrap"><T on={s.image.mode === 'cover'} onClick={() => setSlide(x => ({ image: { ...x.image, mode: 'cover' } }))}>Zuschneiden</T><T on={s.image.mode === 'contain'} onClick={() => setSlide(x => ({ image: { ...x.image, mode: 'contain' } }))}>Ganz einpassen</T>
              {s.image.mode === 'contain' && <><T on={s.image.bg === 'dark'} onClick={() => setSlide(x => ({ image: { ...x.image, bg: 'dark' } }))}>Fläche Anthrazit</T><T on={s.image.bg === 'light'} onClick={() => setSlide(x => ({ image: { ...x.image, bg: 'light' } }))}>Fläche Offwhite</T></>}</div>
            {[['focusX', 'Ausschnitt waagerecht', 0, 1, 0.01], ['focusY', 'Ausschnitt senkrecht', 0, 1, 0.01], ['zoom', 'Zoom', 1, 2, 0.05]].map(([k, label, a, b, st]) => (
              <Field key={k} label={`${label}: ${k === 'zoom' ? Math.round(s.image[k] * 100) + ' %' : Math.round(s.image[k] * 100) + ' %'}`}><input type="range" min={a} max={b} step={st} value={s.image[k]} onChange={e => setSlide(x => ({ image: { ...x.image, [k]: Number(e.target.value) } }))} /></Field>))}
            {m && m.type === 'video' && s.trim && <div className="grid2">
              <Field label={`Anfang (s, Video ${String(Math.round(m.duration * 10) / 10).replace('.', ',')} s)`}><CarouselSeconds key={s.id + 'a' + s.trim.start} value={s.trim.start} onCommit={v => setSlide(x => ({ trim: { ...x.trim, start: Math.max(0, Math.min(v, x.trim.end - 0.5)) } }))} /></Field>
              <Field label="Ende (s)"><CarouselSeconds key={s.id + 'e' + s.trim.end} value={s.trim.end} onCommit={v => setSlide(x => ({ trim: { ...x.trim, end: Math.min(m.duration, Math.max(v, x.trim.start + 0.5)) } }))} /></Field>
            </div>}
            <div className="row wrap" data-carousel-toggles>
              <T on={s.showText} onClick={() => setSlide({ showText: !s.showText })}>Text {s.showText ? 'an' : 'aus'}</T>
              {s.kind !== 'cover' && <T on={s.showNumber} onClick={() => setSlide({ showNumber: !s.showNumber })}>Nummer {s.showNumber ? 'an' : 'aus'}</T>}
              <T on={s.showBar} onClick={() => setSlide({ showBar: !s.showBar })}>Markenleiste {s.showBar ? 'an' : 'aus'}</T>
              {m && m.type === 'video' && <T on={s.showVideoHint} onClick={() => setSlide({ showVideoHint: !s.showVideoHint })}>Video-Hinweis {s.showVideoHint ? 'an' : 'aus'}</T>}
            </div>
          </> : <>
            <b>End-Slide</b>
            <div className="row wrap"><T on={draft.end.theme === 'light'} onClick={() => change(d => { d.end.theme = 'light'; return d; })}>Offwhite</T><T on={draft.end.theme === 'dark'} onClick={() => change(d => { d.end.theme = 'dark'; return d; })}>Anthrazit</T>
              <T on={draft.end.showHandle} onClick={() => change(d => { d.end.showHandle = !d.end.showHandle; return d; })}>Handle {draft.end.showHandle ? 'an' : 'aus'}</T></div>
          </>}
          <div className="row wrap"><T on={draft.end.on} onClick={() => { change(d => { d.end.on = !d.end.on; return d; }); setSel(0); }}>End-Slide {draft.end.on ? 'an' : 'aus'}</T></div>
        </div>
      </div>}

      <div className="card export-card" data-carousel-caption>
        <h2>Caption</h2>
        <Field label="Text (frei editierbar)"><textarea rows={6} value={draft.caption.text} onChange={e => change(d => { d.caption.text = e.target.value; return d; })} /></Field>
        <div className="btn-row"><Btn small onClick={() => change(d => { d.caption.text = CAROUSEL_CORE.suggestCaption(d); return d; })}>Vorschlag aus den Slide-Texten</Btn>
          <Btn small onClick={() => navigator.clipboard && navigator.clipboard.writeText(CAROUSEL_CORE.captionText(draft)).then(() => setMsg('Caption kopiert'))}>Caption kopieren</Btn></div>
        <Field label="Hashtags (optional)"><input type="text" value={draft.caption.hashtags} placeholder="z. B. joga beweglichkeit" onChange={e => change(d => { d.caption.hashtags = e.target.value; return d; })} /></Field>
      </div>

      <div className="card export-card" data-carousel-export>
        <h2>Exportieren</h2>
        <div className="grid2">
          <Field label="Videos: Bildrate"><select value={draft.maxFps === 30 ? '30' : ''} onChange={e => change(d => { d.maxFps = e.target.value ? 30 : null; return d; })}><option value="30">Höchstens 30 fps (empfohlen)</option><option value="">Original</option></select></Field>
          <Field label="Videos: Maschine"><select value={size} onChange={e => setSize(e.target.value)}>{['performance-2x', 'performance-4x'].map(x => <option key={x} value={x}>{x.replace('performance-', 'perf. ')}</option>)}</select></Field>
        </div>
        <p className={est.ok ? 'txt-muted' : 'txt-bad'}>{est.videos ? `Videos: geschätzt ${est.seconds} s Rechenzeit, ${String(est.usd).replace('.', ',')} $ (Grenzen 600 s, 0,05 $ je Auftrag)` : 'Nur Fotos: Rendering auf dem Server, keine Maschine nötig'}{!est.ok ? ' – bitte Videos kürzen oder performance-4x wählen' : ''}</p>
        <div className="btn-row"><Btn kind="primary" onClick={startExport} disabled={!ready || !est.ok || jobBusy}>Carousel exportieren</Btn></div>
        {job && <CarouselJobView job={job} />}
      </div>
    </div>
  );
}

// Fortschritt immer in Slides des ganzen Carousels (Fotos und End-Slide sind vor den Videos fertig)
function slideProgress(job) {
  const total = job.slides; if (!total) return '';
  if (job.state === 'done') return ` · ${total}/${total} Slides`;
  const videos = job.videos || 0, ready = total - videos;
  if (job.state === 'rendering') return ` · ${total} Slides`;
  const clips = job.progress && job.progress.of ? Math.min(job.progress.clip || 0, videos) : 0;
  return ` · ${ready + clips}/${total} Slides`;
}
function CarouselJobView({ job }) {
  const [msg, setMsg] = useState(null);
  const share = async (items) => { setMsg('Wird vorbereitet …'); try { const files = []; for (const it of items) { const b = await (await fetch(it.url)).blob(); files.push(new File([b], it.name, { type: b.type || (it.name.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg') })); } if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files }); setMsg(null); } else { for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); } setMsg('Heruntergeladen.'); } } catch (e) { setMsg(e.name === 'AbortError' ? null : 'Teilen fehlgeschlagen: ' + e.message); } };
  const label = { rendering: 'Fotos werden gerendert', queued: 'Wartet auf die Video-Maschine', starting: 'Maschine startet', running: 'Videos werden gerechnet', finalizing: 'Wird abgeschlossen', done: 'Fertig', failed: 'Fehlgeschlagen' }[job.state] || job.state;
  return (
    <div className="export-detail" data-carousel-job={job.id}>
      <p><b className={job.state === 'done' ? 'txt-ok' : job.state === 'failed' ? 'txt-bad' : ''}>{label}</b>{slideProgress(job)} · Kosten {EXPORT.fmtUsd(job.costTotalUsd)}</p>
      {job.error && <p className="txt-bad">{job.error.message || job.error.code}</p>}
      {!['done', 'failed'].includes(job.state) && <p className="txt-muted">Du kannst die App schließen. Das Ergebnis erscheint unter „Exporte“ und bleibt 24 h abrufbar.</p>}
      {job.downloads && <>
        <div className="btn-row"><Btn small kind="primary" onClick={() => share(job.downloads)}>Alle Slides in Fotos sichern</Btn>{job.zip && <a className="btn btn-sm" href={job.zip.url}>ZIP laden ({EXPORT.fmtBytes(job.zip.bytes)})</a>}{job.caption && <Btn small onClick={() => navigator.clipboard.writeText(job.caption.text).then(() => setMsg('Caption kopiert'))}>Caption kopieren</Btn>}</div>
        <ul className="export-clips">{job.downloads.map(d => <li key={d.n}><span>{d.name}{d.bytes ? ' · ' + EXPORT.fmtBytes(d.bytes) : ''}</span><span className="btn-row"><Btn small onClick={() => share([d])}>Teilen / sichern</Btn><a className="btn btn-sm" href={d.url}>Laden</a></span></li>)}</ul>
      </>}
      {msg && <p className="txt-muted">{msg}</p>}
      <CarouselTech jobId={job.id} state={job.state} />
    </div>
  );
}

// Technik (nur Anzeige): Ausführungsversuche = Maschinenstarts; Kostenposten = Abrechnungen (Netlify-Rendering, je Fly-Versuch einer)
const HIST_LABEL = { rendering: 'Rendering auf dem Server gestartet', queued: 'Wartet auf die Video-Maschine', starting: 'Maschinenstart angefordert', 'machine-created': 'Maschine erstellt', running: 'Maschine rechnet', requeued: 'Erneut eingereiht', finalizing: 'Wird abgeschlossen', done: 'Fertig', failed: 'Fehlgeschlagen', aborted: 'Abgebrochen' };
function CarouselTech({ jobId, state }) {
  const [open, setOpen] = useState(false), [t, setT] = useState(null), [err, setErr] = useState(null);
  const load = async () => { setErr(null); try { const j = await carouselApi('GET', `/jobs/${jobId}?tech=1`); setT(j.tech); } catch (e) { setErr(e.message); } };
  useEffect(() => { if (open) load(); }, [open, state]);
  const tm = (x) => x ? new Date(x).toLocaleTimeString('de-DE') : '–', usd = (v) => (v || 0).toFixed(5).replace('.', ',') + ' $';
  return (
    <details className="card slim export-techbox" data-carousel-tech onToggle={e => setOpen(e.currentTarget.open)}>
      <summary><b>Technik</b> <span className="txt-muted">Verlauf, Kostenposten, Maschine</span></summary>
      {err && <p className="txt-bad">{err}</p>}
      {open && !t && !err && <p className="txt-muted">Lädt …</p>}
      {t && <div className="export-detail">
        <p><b>Ausführungsversuche (Maschinenstarts):</b> {t.attempts.used} von höchstens {t.attempts.max}{t.attempts.used === 0 ? ' – keine Video-Maschine nötig' : ''}</p>
        <p><b>Maschine:</b> {t.machine.id ? `${t.machine.id} · ${t.machine.size || ''}${t.machine.region ? ' · ' + t.machine.region : ''} · erstellt ${tm(t.machine.startedAt)} · rechnet ab ${tm(t.machine.runningAt)} · ` : ''}Status jetzt: <b>{t.machine.status}</b></p>
        <p><b>Kostenposten</b> ({t.costs.length}, Summe {usd(t.costTotalUsd)} von {usd(t.budgetUsd)}):</p>
        <ul className="export-checks">{t.costs.map((c, i) => <li key={i}>{c.source === 'netlify' ? 'Netlify-Rendering (Fotos, End-Slide, Video-Ebenen)' : `Fly-Maschine, Versuch ${c.attempt} · ${c.size}`} · {usd(c.usd)}{c.runtimeSeconds != null ? ` · ${String(c.runtimeSeconds).replace('.', ',')} s` : ''}{c.reported ? '' : ' · vorläufig (Höchstwert)'}{c.note && c.source !== 'netlify' ? ' · ' + c.note : ''}</li>)}</ul>
        <p><b>Verlauf</b></p>
        <ul className="export-checks">{t.history.map((h, i) => <li key={i}>{tm(h.at)} · {HIST_LABEL[h.ev] || h.ev}{h.attempt ? ` (Versuch ${h.attempt})` : ''}{h.machine ? ' · ' + h.machine : ''}{h.code ? ' · ' + h.code : ''}{h.reason ? ' · ' + h.reason : ''}</li>)}</ul>
        <Btn small onClick={load}>Aktualisieren</Btn>
      </div>}
    </details>
  );
}

function CarouselView({ status }) {
  const [drafts, setDrafts] = useState(null), [jobs, setJobs] = useState([]), [open, setOpen] = useState(null), [openJob, setOpenJob] = useState(null), [err, setErr] = useState(null), [fmt, setFmt] = useState('4:5');
  const load = async () => { try { const [d, j] = await Promise.all([carouselApi('GET', '/drafts'), carouselApi('GET', '/jobs')]); setDrafts(d.drafts); setJobs(j.jobs); setErr(null); } catch (e) { setErr(e.message); } };
  useEffect(() => { if (!open) load(); }, [open]);
  useEffect(() => { if (!openJob) return; let t; const f = async () => { try { const j = await carouselApi('GET', '/jobs/' + openJob); setJobs(js => js.map(x => x.id === j.id ? j : x)); if (!['done', 'failed'].includes(j.state)) t = setTimeout(f, 4000); } catch (e) {} }; f(); return () => clearTimeout(t); }, [openJob]);
  if (open) return <CarouselEditor draftId={open} status={status} onBack={() => setOpen(null)} />;
  const create = async () => { try { const r = await carouselApi('POST', '/drafts', { format: fmt }); setOpen(r.draft.id); } catch (e) { setErr(e.message); } };
  const del = async (id) => { if (!window.confirm('Entwurf mit allen Medien löschen?')) return; await carouselApi('DELETE', '/drafts/' + id).catch(e => setErr(e.message)); load(); };
  return (
    <div data-carousel-view>
      <div className="card export-card">
        <h2>Carousel</h2>
        <div className="btn-row"><select value={fmt} onChange={e => setFmt(e.target.value)} aria-label="Format">{CAROUSEL_CORE.FORMATS.map(f => <option key={f} value={f}>{f}</option>)}</select><Btn kind="primary" onClick={create} data-carousel-new>Neues Carousel</Btn></div>
        {err && <p className="txt-bad">{err}</p>}
        {drafts && !drafts.length && <p className="txt-muted">Noch keine Entwürfe.</p>}
        <ul className="export-clips">{(drafts || []).map(d => <li key={d.id}><span><b>{d.title || 'Ohne Titel'}</b> · {d.format} · {d.slides} Slides · gelöscht am {new Date(d.expiresAt).toLocaleDateString('de-DE')}</span><span className="btn-row"><Btn small kind="primary" onClick={() => setOpen(d.id)}>Öffnen</Btn><Btn small onClick={() => del(d.id)}>Löschen</Btn></span></li>)}</ul>
      </div>
      {jobs.length > 0 && <div className="card export-card"><h2>Exporte</h2>
        {jobs.map(j => <div key={j.id} className="export-job"><div className="card-top"><b>{j.title || 'Ohne Titel'}</b><span className="txt-muted">{new Date(j.createdAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></div>
          <div className="txt-muted">{j.format} · {j.slides} Slides{j.videos ? ` · ${j.videos} Videos` : ''} · {EXPORT.STATE[j.state] || j.state}</div>
          {openJob === j.id ? <CarouselJobView job={j} /> : <Btn small onClick={() => setOpenJob(j.id)}>{j.state === 'done' ? 'Ergebnis' : 'Status'}</Btn>}</div>)}
      </div>}
    </div>
  );
}
