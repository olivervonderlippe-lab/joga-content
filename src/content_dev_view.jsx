/* JOGA LAB – Content Engine PR 2, Oberfläche Creative Development (nur Darstellung; Logik in content_dev.js).
   Im bestehenden CONTENT-Bereich: Ausarbeiten an der gewählten Idee, Konzeptansicht mit acht Bereichen, MINIMAL/ENHANCED,
   Bearbeitung ohne KI, gezielte Regenerierung, Review-Empfehlungen, Versionen, Status, Alternative, Content-Familie, Produktionsprofil.
   Nur bestehende UI-Bausteine und Theme-Variablen. */

const CD_LBL = { title: 'Titel', lead: 'Leitidee', effect: 'Zuschauerwirkung', movementFunction: 'Bewegungsfunktion', special: 'Kreative Besonderheit', why: 'Begründung', goal: 'Ziel', goal2: 'Nebenziel', doPromise: 'Anleitungsversprechen (DO)', videoSec: 'Videodauer (Sek.)', expression: 'Ausdrucksform', ideaStrength: 'Tragfähigkeit der Idee', strengthNote: 'Anmerkung', leadChange: 'Änderung der Leitidee',
  principle: 'Prinzip', flow: 'Verlauf', from: 'von (Sek.)', to: 'bis (Sek.)', what: 'was passiert', note: 'Notiz', light: 'Licht', background: 'Hintergrund', composition: 'Bildkomposition', clothing: 'Kleidung', props: 'Requisiten', color: 'Farbwirkung', typography: 'Typografie', cover: 'Cover-Richtung', omitted: 'Bewusst weggelassen',
  mode: 'Sprache/Text', lines: 'Texte', kind: 'Art', text: 'Wortlaut', personal: 'persönliche Aussage', doseInfo: 'Dosierung im Video', channel: 'Kanal', layers: 'Ebenen', how: 'wie', music: 'Musik', reference: 'Referenz', hashtags: 'Hashtags', keywords: 'Keywords', cta: 'CTA',
  staging: 'Inszenierung', addedValue: 'Kreativer Mehrwert', level: 'Produktionsstufe', minutes: 'Aufwand (Min. von, bis)', deviation: 'Abweichung von der gewählten Stufe', hookChange: 'Abweichender Einstieg', shots: 'Einstellungen', n: 'Nr.', camera: 'Kamera', framing: 'Bildausschnitt', position: 'Position', height: 'Höhe', perspective: 'Perspektive', movement: 'Kamerabewegung', motorized: 'motorisiert', action: 'Handlung', moveSection: 'Bewegungsabschnitt', cut: 'Schnitt/Übergang',
  equipment: 'Equipment', item: 'Gerät', use: 'Anwendung', location: 'Drehort', setup: 'Setup', shootOrder: 'Drehreihenfolge', editOrder: 'Schnittreihenfolge', steps: 'Produktionsanweisung', prerequisites: 'Offene Voraussetzungen', doseVisible: 'Dosierung sichtbar', skip: 'Verzicht auf ENHANCED (Begründung)' };
const cdCol = (st) => ({ 'technisch gültig': 'var(--ok)', 'technisch bereit': 'var(--ok)', 'produktionsbereit': 'var(--ok)', 'überzeugend': 'var(--ok)', 'Bestätigung erforderlich': LAB_PROV_COL.abgeleitet, 'Voraussetzungen offen': LAB_PROV_COL.abgeleitet, 'Verbesserungsbedarf': LAB_PROV_COL.abgeleitet, 'veraltet nach relevanter Änderung': LAB_PROV_COL.abgeleitet, 'technisch bereit, redaktionell nicht freigegeben': LAB_PROV_COL.abgeleitet, ungültig: LAB_PROV_COL.offen, blockiert: LAB_PROV_COL.offen, 'nicht überzeugend': LAB_PROV_COL.offen })[st];
const CdSt = ({ s, d }) => <span data-cd-st={d} style={{ color: cdCol(s) }}>{s || '–'}</span>;
const cdMeta = { textTransform: 'none', letterSpacing: 0 };
// Kreativ-Status zur gewählten Version: ein Review einer Vorgängerversion erscheint nie als Review der aktuellen Version
const cdCrLabel = (cr, n) => cr.of ? 'Review ausstehend für V' + n + ' (letztes Review zu V' + cr.of + ')' : cr.status;

// Synchroner Datensatz-Speicher für Abläufe und Bearbeitung: alle Änderungen eines Konzepts laufen über patch(), damit Ablauf und
// manuelle Eingriffe sich nicht gegenseitig überschreiben. Der Spiegel gilt nur, solange in diesem Tab ein Ablauf läuft.
function cdStore(mirror, stRef, save) {
  const st = { get: (id) => mirror.current[id] || ((stRef.current || {}).labConcepts || []).find(c => c.id === id), state: () => stRef.current,
    patch: (id, fn) => { const cur = JSON.parse(JSON.stringify(st.get(id))); const nx = fn(cur); mirror.current[id] = nx; save(nx); return nx; } };
  return st;
}
const cdDeps = (store) => ({ get: store.get, patch: store.patch, state: store.state, ki: ceKi, poll: (id, type, o) => cePoll(id, type, o && o.resume ? { unknownAfter: 90000 } : {}),
  ensureSaved: (pred) => window.__jogaEnsureSaved ? window.__jogaEnsureSaved(pred) : Promise.resolve('Serverbestätigung nicht verfügbar'), uid, now: () => new Date().toISOString(), usage: labUsageEntries, cost: lpCost,
  // Gespeicherte Rohantwort ohne KI-Aufruf erneut verarbeiten (kein neuer Auftrag, keine Kosten)
  reprocess: async (id) => { const r = await fetch('/api/lab-job?id=' + encodeURIComponent(id) + '&reprocess=1', { method: 'POST', headers: api.headers(), cache: 'no-store' }); return r.json(); } });
const cdMin = (x) => x && (x.minutes || []).length === 2 ? x.minutes.join('–') + ' Min.' : 'Aufwand nicht angegeben (vor Produktionsfreigabe ergänzen)';
const CD_STAGE = { schema: 'Antwort passt nicht zum Schema', abgeschnitten: 'Antwort am Tokenlimit abgeschnitten', format: 'keine strukturierte Antwort', ergebnis: 'Ergebnis nicht übernehmbar', api: 'API-Fehler', sync: 'nicht vom Server bestätigt', intern: 'interner Fehler', pin: 'PIN' };

// Generischer Editor für einen Bereich (Texte, Zahlen, Schalter, Listen); ändert nur die Kopie, gespeichert wird als neue Version
function CdField({ k, v, onChange, depth }) {
  const lbl = CD_LBL[k] || k, box = { width: '100%', fontSize: 13 };
  if (typeof v === 'boolean') return <label style={{ fontSize: 13, display: 'block' }}><input type="checkbox" checked={v} onChange={e => onChange(e.target.checked)} /> {lbl}</label>;
  if (typeof v === 'number') return <div><div className="meta" style={cdMeta}>{lbl}</div><input type="number" value={v} onChange={e => onChange(e.target.value === '' ? 0 : +e.target.value)} style={{ width: 90 }} /></div>;
  if (v === null || typeof v === 'string') return <div><div className="meta" style={cdMeta}>{lbl}</div><textarea data-cd-field={k} rows={Math.min(5, Math.max(1, Math.ceil(String(v || '').length / 70)))} style={box} value={v || ''} onChange={e => onChange(e.target.value === '' && v === null ? null : e.target.value)} /></div>;
  if (Array.isArray(v)) {
    if (v.every(x => typeof x === 'string' || typeof x === 'number')) return <div><div className="meta" style={cdMeta}>{lbl} (eine Zeile je Eintrag)</div><textarea data-cd-field={k} rows={Math.max(2, v.length)} style={box} value={v.join('\n')} onChange={e => onChange(e.target.value.split('\n').filter(x => x.trim() !== '').map(x => typeof v[0] === 'number' ? +x : x))} /></div>;
    const blank = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, typeof b === 'boolean' ? false : typeof b === 'number' ? 0 : Array.isArray(b) ? [] : b && typeof b === 'object' ? blank(b) : '']));
    return <div><div className="meta" style={cdMeta}>{lbl}</div>{v.map((x, i) => <div key={i} className="card slim" style={{ marginTop: 4, padding: 6 }}>
      <CdField k={'#' + (i + 1)} v={x} depth={(depth || 0) + 1} onChange={(nx) => onChange(v.map((y, j) => j === i ? nx : y))} />
      <Btn small onClick={() => onChange(v.filter((y, j) => j !== i))}>Entfernen</Btn></div>)}
      {v.length > 0 && <Btn small onClick={() => onChange(v.concat([blank(v[0])]))}>Eintrag hinzufügen</Btn>}</div>;
  }
  if (typeof v === 'object') return <div style={{ marginLeft: depth ? 6 : 0 }}>{depth ? <div className="meta" style={cdMeta}>{lbl}</div> : null}{Object.keys(v).map(kk => <CdField key={kk} k={kk} v={v[kk]} depth={(depth || 0) + 1} onChange={(nx) => onChange({ ...v, [kk]: nx })} />)}</div>;
  return null;
}

// Lesedarstellung der Bereiche
const cdList = (a) => (a || []).filter(x => x != null && x !== '').join(' · ');
function CdShots({ v }) { return <div data-cd-shots>{(v.shots || []).map((s, i) => <div key={i} style={{ marginTop: 2 }}>{s.n || i + 1}. {s.from}–{s.to} Sek. · <b>{s.camera}</b> · {cdList([s.framing, s.position, s.height, s.perspective])} · {s.movement}{s.motorized ? ' (motorisiert)' : ''}{s.operator ? ' · Kamera: ' + s.operator : ''}<div style={{ marginLeft: 12 }}>{s.action}{s.moveSection ? ' · Bewegung ' + s.moveSection : ''}{s.cut ? ' · ' + s.cut : ''}</div></div>)}</div>; }
function CdArea({ k, a, v }) {
  if (k === 'direction') return v && !v.skip ? <div><div><b>Inszenierung:</b> {v.staging}</div>{v.hookChange && <div style={{ color: LAB_PROV_COL.abgeleitet }}><b>Abweichender Einstieg:</b> {v.hookChange}</div>}<CdShots v={v} /></div> : <div className="meta" style={cdMeta}>{v && v.skip ? 'ENHANCED entfällt: ' + v.skip : '–'}</div>;
  if (k === 'plan') return v && !v.skip ? <div><div className="meta" data-cd-effortline style={cdMeta}>{v.level} · {(v.minutes || []).length === 2 ? 'geschätzt ' + v.minutes.join('–') + ' Min. Gesamtaufwand' : cdMin(v)}{v.recording ? ' · Aufnahme: ' + v.recording : ''}{v.recordingNote ? ' (' + v.recordingNote + ')' : ''}{v.deviation ? ' · Abweichung von der gewählten Stufe' : ''}</div>
    {v.doseHow && <div><b>Dosierung im Video (diese Variante):</b> {v.doseHow}</div>}
    <div><b>Equipment:</b> {(v.equipment || []).map(e => e.item + ' (' + e.use + ')').join(', ') || '–'}</div><div><b>Drehort:</b> {v.location}{v.setup ? ' · Setup ' + v.setup : ''}</div>
    <div><b>Anweisung:</b><ol style={{ margin: '2px 0 2px 18px', padding: 0 }}>{(v.steps || []).map((s, i) => <li key={i}>{s}</li>)}</ol></div>
    {(v.shootOrder || []).length > 0 && <div><b>Drehreihenfolge:</b> {v.shootOrder.join(' → ')}</div>}{(v.editOrder || []).length > 0 && <div><b>Schnittreihenfolge:</b> {v.editOrder.join(' → ')}</div>}</div> : <div className="meta" style={cdMeta}>–</div>;
  if (!a) return <div className="meta" style={cdMeta}>–</div>;
  if (k === 'concept') return <div><div><b>Leitidee:</b> {a.lead}</div><div><b>Zuschauerwirkung:</b> {a.effect}</div><div><b>Bewegungsfunktion:</b> {a.movementFunction}</div><div><b>Besonderheit:</b> {a.special}</div><div><b>Begründung:</b> {a.why}</div>
    <div className="meta" style={cdMeta}>{cdList([a.goal + (a.goal2 ? ' + ' + a.goal2 : ''), a.doPromise ? 'mit Anleitungsversprechen' : null, 'Video ' + a.videoSec + ' Sek.', a.expression, 'Idee ' + a.ideaStrength])}</div>
    {a.strengthNote && <div style={{ color: LAB_PROV_COL.abgeleitet }}>{a.strengthNote}</div>}{a.leadChange && <div style={{ color: LAB_PROV_COL.abgeleitet }}><b>Leitidee verändert:</b> {a.leadChange}</div>}</div>;
  if (k === 'dramaturgy') return <div><div><b>Prinzip:</b> {a.principle}</div>{(a.flow || []).map((f, i) => <div key={i}>{f.from}–{f.to} Sek.: {f.what}</div>)}{a.note && <div className="meta" style={cdMeta}>{a.note}</div>}</div>;
  if (k === 'visual') return <div>{['light', 'background', 'composition', 'clothing', 'color', 'typography', 'cover', 'omitted'].filter(x => a[x]).map(x => <div key={x}><b>{CD_LBL[x]}:</b> {a[x]}</div>)}{(a.props || []).length > 0 && <div><b>Requisiten:</b> {a.props.join(', ')}</div>}{v && v.light && <div><b>Licht in dieser Variante:</b> {v.light}</div>}</div>;
  if (k === 'language') return <div><div className="meta" style={cdMeta}>{a.mode === 'keine' ? 'Bewusst ohne Sprache und Text' : a.mode}{a.why ? ' · ' + a.why : ''}</div>{(a.lines || []).map((l, i) => <div key={i} data-cd-line>{l.from}–{l.to} Sek. · {l.kind}: „{l.text}“{l.personal ? <span style={{ color: LAB_PROV_COL.abgeleitet }}> · persönlich, unbestätigt</span> : null}</div>)}
    {a.doseInfo && <div><b>Dosierung im Video ({a.doseInfo.channel}):</b> {a.doseInfo.text}{a.doseInfo.trainingSec != null ? ' · Trainingsdauer ' + CE.fmtSec(a.doseInfo.trainingSec) : ''}{a.doseInfo.videoVsTraining ? ' · ' + a.doseInfo.videoVsTraining : ''}</div>}
    {(a.doseItems || []).length > 0 && <div data-cd-doseitems>{a.doseItems.map((d, i) => <div key={i} className="meta" style={cdMeta}>{d.step ? 'Schritt ' + d.step + ' · ' : ''}{d.move}: {d.dose} ({d.channel}{d.from != null ? ', ' + d.from + '–' + d.to + ' Sek.' : ''})</div>)}</div>}</div>;
  if (k === 'sound') return <div>{(a.layers || []).map((l, i) => <div key={i}>{l.kind}: {l.how}</div>)}{a.music && <div><b>Musik (Referenz, Verfügbarkeit und Rechte nicht geprüft):</b> {a.music.reference}{a.music.note ? ' – ' + a.music.note : ''}</div>}{a.why && <div className="meta" style={cdMeta}>{a.why}</div>}</div>;
  if (k === 'caption') return <div><div data-cd-caption style={{ whiteSpace: 'pre-wrap' }}>{a.text}</div><div className="meta" style={cdMeta}>{(a.hashtags || []).map(h => '#' + String(h).replace(/^#/, '')).join(' ')}{(a.keywords || []).length ? ' · Keywords: ' + a.keywords.join(', ') : ''}{a.cta ? ' · CTA: ' + a.cta : ''}</div></div>;
  return <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{JSON.stringify(a, null, 1)}</pre>;
}
// Acht fachliche Bereiche → Speicherbereiche; Regie und Kamera sowie Produktionsplan gehören zur gewählten Variante
const CD_VIEW = [['concept', '1 · Kreativkonzept', 'concept'], ['dramaturgy', '2 · Dramaturgie', 'dramaturgy'], ['direction', '3 · Regie und Kamera', null], ['visual', '4 · Visuelle Gestaltung', 'visual'],
  ['language', '5 · Sprache und Overlays', 'language'], ['sound', '6 · Sound und Musik', 'sound'], ['caption', '7 · Caption und Veröffentlichung', 'caption'], ['plan', '8 · Produktionsplan', null]];

// Nächste sinnvolle Aktion aus den Status
function cdNext(dev, v, cr, rd) {
  if ((dev.ops || []).some(o => o.status === 'läuft')) return 'Auftrag läuft';
  if (!v) return 'Ausarbeitung starten';
  if ((v.tech || {}).status === 'ungültig') return 'Technische Fehler beheben: Bereich bearbeiten oder neu entwickeln';
  if (cr.status === 'nicht geprüft') return 'Unabhängig prüfen lassen';
  if (cr.status === 'veraltet nach relevanter Änderung') return 'Geänderte Fassung erneut prüfen lassen';
  if (cr.status === 'nicht überzeugend') return 'Leitidee hinterfragen, Alternative entwickeln oder andere Idee wählen';
  if (rd.status === 'Voraussetzungen offen' || rd.status === 'blockiert') return 'Offene Voraussetzungen klären oder bestätigen';
  if (cr.status === 'Verbesserungsbedarf') return 'Empfehlungen gezielt umsetzen oder bewusst belassen';
  if (!rd.approved) return 'Redaktionell freigeben (Version und Variante)';
  return 'Bereit für die Produktion (Übernahme folgt mit PR 4)';
}

function CdPanel({ c, state, store, runDev, busy }) {
  const [form, setForm] = useState({ effort: 'QUICK', autoRevision: false, wish: '' });
  const [open, setOpen] = useState(null), [showFailed, setShowFailed] = useState(false);
  const can = CD.canDevelop(c, state), devs = c.devs || [];
  // Fehlgeschlagene Ausarbeitungen ohne Version: aus der normalen Übersicht ausblendbar, Historie, Kosten und Diagnose bleiben erhalten
  const emptyFailed = (d) => !(d.versions || []).length && !(d.ops || []).some(o => o.status === 'läuft' || o.status === 'offen' || (o.status === 'Fehler' && o.error && CD.POLLABLE.includes(o.error.stage)));
  const nFailed = devs.filter(emptyFailed).length, shown = devs.filter(d => showFailed || !emptyFailed(d) || d.id === open);
  const cur = devs.find(d => d.id === open) || (devs.length === 1 ? devs[0] : null);
  return <div className="card slim" data-cd-panel style={{ marginTop: 10, borderColor: 'var(--accent)' }}>
    <b>Kreativ ausarbeiten</b>
    {!can.ok ? <div className="meta" data-cd-cannot style={cdMeta}>{can.why}</div> : <div data-cd-start>
      <div className="hint">Aus der gewählten Idee entsteht ein vollständiges Konzept mit acht Bereichen und den Produktionsvarianten MINIMAL und ENHANCED, danach ein unabhängiges Creative Review. Zwei KI-Aufrufe, echte Kosten. Die Bewegungssequenz bleibt unverändert.</div>
      <div className="meta" style={{ marginTop: 4 }}>Produktionsstufe</div>
      <div className="row wrap" data-cd-effort style={{ margin: '2px 0' }}>{CE.EFFORT.map(([k, l]) => <Tag key={k} on={form.effort === k} onClick={() => setForm({ ...form, effort: k })}>{l}</Tag>)}</div>
      <label data-cd-auto style={{ fontSize: 13, display: 'block' }}><input type="checkbox" checked={form.autoRevision} onChange={e => setForm({ ...form, autoRevision: e.target.checked })} /> Automatische Revision (höchstens eine, danach erneutes Review; bis zu zwei weitere KI-Aufrufe)</label>
      <textarea data-cd-wish rows={2} placeholder="Zusätzliche Vorgabe (optional)" value={form.wish} onChange={e => setForm({ ...form, wish: e.target.value })} style={{ width: '100%', marginTop: 4 }} />
      <span data-cd-go><Btn kind="primary" disabled={busy} onClick={() => runDev(async (deps) => { const r = await CD.develop(c.id, { settings: form }, deps); if (r.devId) setOpen(r.devId); return r; })}>{busy ? 'Läuft …' : 'Konzept ausarbeiten'}</Btn></span>
    </div>}
    {nFailed > 0 && <label data-cd-showfailed className="meta" style={{ ...cdMeta, display: 'block', marginTop: 6 }}><input type="checkbox" checked={showFailed} onChange={e => setShowFailed(e.target.checked)} /> {nFailed} fehlgeschlagene Ausarbeitung{nFailed > 1 ? 'en' : ''} ohne Ergebnis anzeigen (Kosten und Diagnose bleiben erhalten)</label>}
    {shown.length > 0 && <div data-cd-devs style={{ marginTop: 8 }}>{shown.map(d => { const v = CD.verOf(d, d.selected) || {}; return <div key={d.id} data-cd-devitem={d.id} onClick={() => setOpen(d.id)} style={{ cursor: 'pointer', fontSize: 13, fontWeight: cur && cur.id === d.id ? 700 : 400 }}>
      {cur && cur.id === d.id ? '● ' : '○ '}{{ ausarbeitung: 'Ausarbeitung', alternative: 'Kreative Alternative', familie: 'Content-Familie' }[d.kind]} · {d.title || '…'} · V{d.selected || '–'} · {d.variant} · {(d.editorial || {}).status} · {(v.tech || {}).status || '–'} · {cdCrLabel(CD.creativeOf(d, d.selected), d.selected)}</div>; })}</div>}
    {cur && <CdDev key={cur.id} c={c} dev={cur} state={state} store={store} runDev={runDev} busy={busy} onOpen={setOpen} />}
  </div>;
}

function CdDev({ c, dev, state, store, runDev, busy, onOpen }) {
  const [edit, setEdit] = useState(null), [regen, setRegen] = useState({}), [instr, setInstr] = useState(''), [sugg, setSugg] = useState({}), [cmp, setCmp] = useState(null), [famTxt, setFamTxt] = useState('');
  const [aEx, setAEx] = useState({}), [aOpt, setAOpt] = useState({});
  const now = () => new Date().toISOString();
  const ctx = { snap: CD.snapOf(c, state), pf: CE.profileOf(state) };
  const patchDev = (fn) => store.patch(c.id, r => { const i = (r.devs || []).findIndex(d => d.id === dev.id); if (i >= 0) r.devs[i] = fn(r.devs[i]); return r; });
  const n = dev.selected, v = CD.verOf(dev, n), f = n != null ? CD.full(dev, n) : null, A = f && f.ok ? f.areas : null;
  const vkey = CD.VARIANT_KEY[dev.variant], va = A ? A[vkey] : null, t = (v && v.tech) || {}, cr = CD.creativeOf(dev, n), rd = CD.readiness(dev, n, dev.variant);
  const running = (dev.ops || []).find(o => o.status === 'läuft'), stuck = (dev.ops || []).filter(o => o.status === 'läuft' || (o.status === 'Fehler' && o.error && CD.POLLABLE.includes(o.error.stage)));
  const failed = (dev.ops || []).filter(o => ['nicht gestartet', 'ungültig'].includes(o.status) || (o.status === 'Fehler' && !(o.error && CD.POLLABLE.includes(o.error.stage))));
  const pv = (t.perVariant || {}), openPre = ((pv[dev.variant] || {}).prereq || []).filter(p => p.open), openC = (t.confirmations || []).filter(x => x.open);
  const targets = Object.keys(regen).filter(k => regen[k]), deps = CD.dependents(targets);
  const rv = cr.review, followUps = ((v && v.meta) || {}).followUps || [];
  const basis = rv && cr.status !== 'veraltet nach relevanter Änderung' ? CD.reviewBasis(v) : null;
  const pickedS = Object.keys(sugg).filter(k => sugg[k]), plan = pickedS.length ? CD.applyPlan(dev, pickedS, Object.keys(aEx).filter(k => aEx[k])) : null;
  const rc = ((v && v.meta) || {}).revisionCheck, rs = n != null ? CD.revisionStatus(dev, n) : null, rcon = rv && !cr.of ? CD.reviewConflicts(v) : [];
  return <div data-cd-dev={dev.id} style={{ marginTop: 8 }}>
    {stuck.length > 0 && <div data-cd-stuck style={{ fontSize: 13, color: LAB_PROV_COL.abgeleitet }}>{stuck.map(o => <div key={o.id}>{CD.OP_NAME[o.kind]}: {o.status === 'läuft' ? 'Auftrag gestartet, Ergebnis noch nicht abgeholt' : 'Status unklar – ' + o.error.error}</div>)}
      <span data-cd-resume><Btn small disabled={busy} onClick={() => runDev((deps) => CD.resume(c.id, dev.id, deps))}>Fortsetzen (nur abfragen, kein neuer Auftrag)</Btn></span></div>}
    {failed.length > 0 && !stuck.length && <div data-cd-failed style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>{failed.slice(-1).map(o => <div key={o.id}>{CD.OP_NAME[o.kind]}: {o.status}{o.error ? ' – Abbruchgrund: ' + (CD_STAGE[o.error.stage] || o.error.stage) + ' – ' + o.error.error : ''}
      {(o.reprocess || []).length > 0 && <div className="meta" style={cdMeta}>Neuverarbeitung ohne KI: {o.reprocess.map(x => (x.ok ? 'erfolgreich' : 'nicht möglich – ' + x.error) + ' (' + x.engine + ')').join(' · ')}</div>}
      {o.error && CD.REPROCESSABLE.includes(o.error.stage) && <span data-cd-reprocess> <Btn small disabled={busy} onClick={() => runDev((deps) => CD.reprocessOp(c.id, dev.id, o.id, deps))}>Rohantwort ohne KI erneut verarbeiten (keine Kosten)</Btn></span>}
      {!(o.kind === 'review' && n != null && CD.creativeOf(dev, n).status !== 'nicht geprüft') && <span data-cd-retry> <Btn small disabled={busy} onClick={() => runDev((deps) => CD.retryOp(c.id, dev.id, o.id, deps))}>Erneut versuchen (neuer kostenpflichtiger KI-Auftrag)</Btn></span>}</div>)}</div>}
    {dev.chain && dev.chain.note && <div className="meta" data-cd-chain style={cdMeta}>{dev.chain.note}</div>}
    {!A && <div className="meta" style={cdMeta}>{running ? 'Ausarbeitung läuft … (etwa 2–4 Min.)' : f && !f.ok ? 'Version nicht rekonstruierbar: ' + f.bad.join(', ') : 'Noch keine Version.'}</div>}
    {A && <>
      <div data-cd-head style={{ marginTop: 6 }}>
        <div className="hook" data-cd-title>{A.concept.title}</div>
        <div style={{ fontSize: 14 }}><b>Leitidee:</b> {A.concept.lead}</div>
        <div className="meta" style={cdMeta}>{cdList([CE.FORMATS[(ctx.snap || {}).format], A.concept.goal + (A.concept.goal2 ? ' + ' + A.concept.goal2 : ''), 'Video ' + A.concept.videoSec + ' Sek.', ctx.snap ? 'Routine ' + CE.fmtSec(ctx.snap.trainSec) : null, 'Stufe ' + dev.settings.effort, va && !va.skip ? 'Aufwand ' + cdMin(va) + ' (' + dev.variant + ', ' + va.level + ')' : null, 'Version ' + n + ' von ' + dev.versions.length])}</div>
        <div style={{ fontSize: 13, marginTop: 2 }}>Technisch: <CdSt s={t.status} d="tech" /> · Kreativ: <CdSt s={cdCrLabel(cr, n)} d="creative" /> · Redaktionell: <span data-cd-st="editorial">{(dev.editorial || {}).status}</span> · {dev.variant}: <CdSt s={rd.status} d="readiness" /></div>
        {(openPre.length > 0 || openC.length > 0 || ((pv[dev.variant] || {}).todo || []).length > 0) && <div data-cd-open style={{ fontSize: 13, color: LAB_PROV_COL.abgeleitet }}>Offen: {openC.concat(openPre).map(x => x.text).concat((pv[dev.variant] || {}).todo || []).join(' · ')}</div>}
        {((pv[dev.variant] || {}).block || []).length > 0 && <div data-cd-block style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>⛔ {pv[dev.variant].block.join(' · ')}</div>}
        {rs && <div data-cd-revstatus className="card slim" style={{ marginTop: 4, padding: 6, fontSize: 13 }}>
          <div data-cd-rev-new>Neue Version vorhanden: V{rs.version} (aus V{rs.base}, {rs.by})</div>
          <div data-cd-rev-tech>Technische Nachprüfung: {rs.techDone ? 'durchgeführt (' + rs.engine + (rs.sameEngine ? ', Basis mit demselben Prüfer' : ', Basis mit anderem Prüferstand – „Ohne KI erneut prüfen“ gleicht an') + ')' : 'ausstehend'}</div>
          <div data-cd-rev-fixed style={{ color: 'var(--ok)' }}>Behoben: {rs.fixed.length ? rs.fixed.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ') : 'nach aktuellem Prüfer nichts'}</div>
          <div data-cd-rev-open style={{ color: rs.remaining.length ? LAB_PROV_COL.offen : 'var(--ok)' }}>Weiterhin offen: {rs.remaining.length ? rs.remaining.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ') : 'nichts'}</div>
          {rs.added.length > 0 && <div data-cd-rev-added style={{ color: LAB_PROV_COL.offen }}>Neu hinzugekommen: {rs.added.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ')}</div>}
          {rc && <div data-cd-revcheck className="meta" style={cdMeta}>Zum Zeitpunkt der Revision ({rc.engine || 'Prüferstand nicht gespeichert'}): behoben {rc.fixed.length ? rc.fixed.join(' · ') : 'nichts'}{rc.remaining.length ? ' · weiterhin offen: ' + rc.remaining.join(' · ') : ''}{rc.added.length ? ' · neu: ' + rc.added.join(' · ') : ''}.{rs.ruleChanged.length ? ' Der aktuelle Prüfer meldet diese Befunde auch in V' + rs.base + ' nicht mehr (geänderte Prüfregel): ' + rs.ruleChanged.join(' · ') + '.' : ''}</div>}
          <div data-cd-rev-review style={{ color: rs.reviewPending ? LAB_PROV_COL.abgeleitet : 'var(--ok)' }}>Unabhängiges Review der neuen Version: {rs.reviewPending ? 'noch ausstehend' + (rs.reviewOf ? ' (vorhandenes Review gilt V' + rs.reviewOf + ')' : '') + ' – startet nicht automatisch (1 KI-Aufruf)' : 'vorhanden (' + rs.verdict + ')'}</div></div>}
        <div data-cd-next style={{ fontSize: 13, marginTop: 2 }}><b>Nächste Aktion:</b> {cdNext(dev, v, cr, rd)}</div>
      </div>
      <div className="card slim" data-cd-variants style={{ marginTop: 6 }}>
        <div className="row wrap" style={{ gap: 4 }}>{['MINIMAL', 'ENHANCED'].map(x => { const vv = A[CD.VARIANT_KEY[x]]; const off = x === 'ENHANCED' && (!vv || vv.skip);
          return <span key={x} data-cd-variant={x}><Tag on={dev.variant === x} onClick={() => !off && patchDev(d => CD.setVariant(d, x, now()))}>{x}{off ? ' (entfällt)' : ''}</Tag></span>; })}</div>
        <table data-cd-compare style={{ fontSize: 12, width: '100%', marginTop: 4, borderCollapse: 'collapse' }}><tbody>
          {[['Inszenierung', x => x.staging], ['Equipment', x => (x.equipment || []).map(e => e.item).join(', ')], ['Aufwand', x => x.level + ' · ' + cdMin(x)], ['Kreativer Mehrwert', x => x.addedValue || '–'], ['Offene Voraussetzungen', (x, k) => ((pv[k] || {}).prereq || []).filter(p => p.open).length + ((pv[k] || {}).block || []).length || 'keine'], ['Status', (x, k) => (pv[k] || {}).status]].map(([l, fn]) =>
            <tr key={l}><td className="meta" style={{ ...cdMeta, verticalAlign: 'top', paddingRight: 6 }}>{l}</td>{['MINIMAL', 'ENHANCED'].map(k => { const vv = A[CD.VARIANT_KEY[k]]; return <td key={k} style={{ verticalAlign: 'top', paddingRight: 6 }}>{vv && !vv.skip ? fn(vv, k) : (k === 'ENHANCED' && l === 'Inszenierung' ? 'entfällt: ' + ((vv && vv.skip) || '–') : '')}</td>; })}</tr>)}
        </tbody></table>
        {rv && !cr.of && rv.variants && <div className="meta" data-cd-varreview style={cdMeta}>Review zu den Varianten: bevorzugt {rv.variants.preferred}, Mehrwert ENHANCED {rv.variants.enhancedValue}{rv.variants.why ? ' – ' + rv.variants.why : ''}</div>}
      </div>
      {CD_VIEW.map(([k, label, area]) => { const ek = area || vkey; const off = !area && (!va || va.skip);
        return <details key={k} data-cd-area={k} style={{ marginTop: 4 }} open={k === 'concept'}><summary><b>{label}</b>{!area ? ' (' + dev.variant + ')' : ''}</summary><div style={{ fontSize: 13 }}>
          {edit && edit.k === k ? <div data-cd-editor><CdField k={ek} v={edit.v} onChange={(nv) => setEdit({ ...edit, v: nv })} />
            <span data-cd-save><Btn small kind="primary" onClick={() => { const r = CD.manualEdit(dev, ek, edit.v, { now: now() }, ctx); if (r.dev !== dev) patchDev(() => r.dev); setEdit(null); }}>Als neue Version speichern (ohne KI)</Btn></span> <Btn small onClick={() => setEdit(null)}>Abbrechen</Btn></div>
            : <><CdArea k={k} a={area ? A[area] : null} v={va} />{!off && <span data-cd-edit={k}><Btn small disabled={!!running} onClick={() => setEdit({ k, v: JSON.parse(JSON.stringify(A[ek])) })}>Bearbeiten</Btn></span>}</>}</div></details>; })}
      <details className="card slim" data-cd-check style={{ marginTop: 6 }}><summary><b>Technische Prüfung</b> · <CdSt s={t.status} /></summary><div style={{ fontSize: 13 }}>
        {(t.errors || []).map((x, i) => <div key={'e' + i} style={{ color: LAB_PROV_COL.offen }}>✗ {x}</div>)}
        {['MINIMAL', 'ENHANCED'].map(k => { const x = pv[k]; if (!x) return null; return <div key={k} data-cd-checkvar={k}><b>{k}:</b> <CdSt s={x.status} />{x.skip ? ' – ' + x.skip : ''}
          {(x.errors || []).map((e, i) => <div key={i} style={{ color: LAB_PROV_COL.offen }}>✗ {e}</div>)}{(x.block || []).map((e, i) => <div key={i} style={{ color: LAB_PROV_COL.offen }}>⛔ {e}</div>)}{(x.todo || []).map((e, i) => <div key={'t' + i} data-cd-todo style={{ color: LAB_PROV_COL.abgeleitet }}>⚠ {e}</div>)}{(x.hints || []).map((e, i) => <div key={i} style={{ color: LAB_PROV_COL.abgeleitet }}>△ {e}</div>)}
          {(x.prereq || []).map(p => <div key={p.key} data-cd-pre={p.open ? 'offen' : 'bestätigt'} style={{ color: p.open ? LAB_PROV_COL.abgeleitet : 'var(--ok)' }}>{p.open ? '○' : '✓'} {p.kind}: {p.text}{p.src === 'ki' ? ' (von der Ausarbeitung genannt)' : ''}{p.open && <span data-cd-confirm> <Btn small onClick={() => patchDev(d => CD.confirm(d, p.key, now(), ctx))}>praktisch bestätigt</Btn></span>}</div>)}</div>; })}
        {(t.confirmations || []).map(x => <div key={x.key} data-cd-conf={x.open ? 'offen' : 'bestätigt'} style={{ color: x.open ? LAB_PROV_COL.abgeleitet : 'var(--ok)' }}>{x.open ? '○' : '✓'} {x.text}{x.open && <span data-cd-confirm> <Btn small onClick={() => patchDev(d => CD.confirm(d, x.key, now(), ctx))}>bestätigt</Btn></span>}</div>)}
        {(t.hints || []).map((x, i) => <div key={'h' + i} style={{ color: LAB_PROV_COL.abgeleitet }}>△ {x}</div>)}
        {t.req && <div className="meta" style={cdMeta}>Movement Requirements: {t.req.state === 'erfasst' ? (t.req.status || []).map(x => x.label + ': ' + x.status).join(' · ') || 'gesetzt' : t.req.state} (übernommen, nicht verändert)</div>}
        <div className="meta" data-cd-techengine style={cdMeta}>Prüferstand {t.engine || 'vor Korrekturstand (unbekannt)'}{t.at ? ' · ' + String(t.at).slice(0, 16).replace('T', ' ') : ''}. Deterministisch geprüft; semantische und praktische Aussagen gelten nicht als technisch bestätigt. Bestätigungen gibst nur du.</div>
        {(v.techHistory || []).length > 0 && <details data-cd-techhist><summary className="meta">Frühere Prüfbefunde dieser Version ({v.techHistory.length})</summary>{v.techHistory.map((h, i) => <div key={i} className="meta" style={cdMeta}>{h.engine}{h.at ? ' · ' + String(h.at).slice(0, 16).replace('T', ' ') : ''}: {h.status}{CD.allErrors(h).length ? ' – ' + CD.allErrors(h).join(' · ') : ''}</div>)}</details>}
        <span data-cd-recheck><Btn small disabled={!!running} onClick={() => patchDev(d => CD.recheckAll(d, ctx, now()))}>Ohne KI erneut prüfen (aktueller Prüfer {CE.VERSION})</Btn></span>
        <div className="meta" style={cdMeta}>Die erneute technische Prüfung ändert keine Version und kein Review und ersetzt kein neues Creative Review.</div></div></details>
      <details className="card slim" data-cd-review open={!!rv} style={{ marginTop: 6 }}><summary><b>Creative Review</b> · <CdSt s={cdCrLabel(cr, n)} /></summary><div style={{ fontSize: 13 }}>
        {cr.of && <div data-cd-reviewpending style={{ color: LAB_PROV_COL.abgeleitet }}>Für V{n} liegt noch kein unabhängiges Review vor. Das folgende Review gehört zu V{cr.of} und gilt nicht für die aktuelle Version.</div>}
        {rv ? <details data-cd-reviewbody open={!cr.of}><summary className="meta">{cr.of ? 'Review der Vorgängerversion V' + cr.of + ' anzeigen' : 'Review zu V' + n}</summary>
          {basis && <div data-cd-reviewbasis style={{ color: LAB_PROV_COL.abgeleitet }}>Technische Befunde beim Review ({basis.seenEngine}) gegenüber heute ({basis.nowEngine}):
            {basis.gone.length > 0 && <div data-cd-basis-gone>Inzwischen entfallen (Review beruht teilweise darauf): {basis.gone.map(f => f.text).join(' · ')}</div>}
            {basis.added.length > 0 && <div data-cd-basis-added>Seit dem Review zusätzlich erkannt (im Review nicht berücksichtigt): {basis.added.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ')}</div>}
            {basis.reworded.length > 0 && <div data-cd-basis-reworded>Umformuliert, weiterhin bestehend (nicht korrigiert): {basis.reworded.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ')}</div>}
            {basis.changed.length > 0 && <div data-cd-basis-changed>Geänderte Bewertung: {basis.changed.map(f => f.text + ' (' + f.before + ' → ' + f.sev + ')').join(' · ')}</div>}
            <div>Das Review bleibt unverändert; für ein aktuelles Urteil ist ein neues Review nötig.</div></div>}
          {rcon.map((x, i) => <div key={i} data-cd-reviewconflict style={{ color: LAB_PROV_COL.offen }}>{x.text}</div>)}
          <div><b>Originalität:</b> {rv.originality}{rv.level ? <> · <b>Einordnung:</b> <span data-cd-level>{rv.level}</span></> : null} · <b>Empfehlung:</b> {rv.recommendation}{rv.recommendationWhy ? ' – ' + rv.recommendationWhy : ''}</div>
          {rv.alternativeCheck && <div data-cd-altcheck><b>Abgrenzung zur Vorlage:</b> {rv.alternativeCheck.kind} – {rv.alternativeCheck.difference}</div>}
          {rv.doCheck && rv.doCheck.fulfilled !== 'nicht zutreffend' && <div data-cd-docheck><b>DO-Ziel:</b> {rv.doCheck.fulfilled} – {rv.doCheck.why}</div>}
          {rv.solo && <div data-cd-solo><b>Solo-Produktion:</b> MINIMAL: {rv.solo.minimal}{rv.solo.enhanced ? ' · ENHANCED: ' + rv.solo.enhanced : ''}{(rv.solo.conflicts || []).length ? ' · Konflikte: ' + rv.solo.conflicts.join(' · ') : ''}</div>}
          {(rv.techFindings || []).length > 0 && <div data-cd-techfindings className="meta" style={cdMeta}>Technische Befunde, eigenständig bewertet: {rv.techFindings.map(x => x.finding + ' → ' + x.assessment + (x.note ? ' (' + x.note + ')' : '')).join(' · ')}</div>}
          {(rv.schemaNotes || []).length > 0 && <div className="meta" data-cd-schemanotes style={cdMeta}>Antwort wich vom Schema ab (übernommen): {rv.schemaNotes.join(' · ')}</div>}
          <div><b>Kreative Substanz:</b> {rv.substance}</div><div><b>Handwerk:</b> {rv.craft}</div>
          {(rv.strengths || []).length > 0 && <div><b>Stärken:</b> {rv.strengths.join(' · ')}</div>}
          {(rv.weaknesses || []).map((w, i) => <div key={i}>– {w.text} <span className="meta" style={cdMeta}>({(w.areas || []).map(a => CD.AREA_NAME[a]).join(', ')})</span></div>)}
          {(rv.contradictions || []).length > 0 && <div><b>Widersprüche:</b> {rv.contradictions.join(' · ')}</div>}
          {(rv.productionIssues || []).map((p, i) => <div key={i}>Produktion ({p.variant}): {p.text}</div>)}
          {cr.status !== 'veraltet nach relevanter Änderung' && (rv.suggestions || []).length > 0 && <div data-cd-suggestions style={{ marginTop: 4 }}><b>Verbesserungsvorschläge</b> (keine Pflicht)
            {rv.suggestions.map((s, i) => { const id = s.id || String(i); return <label key={id} data-cd-sugg={id} style={{ display: 'block' }}><input type="checkbox" checked={!!sugg[id]} onChange={e => setSugg({ ...sugg, [id]: e.target.checked })} /> [{s.severity}] {s.text} <span className="meta" style={cdMeta}>({(s.areas || []).map(a => CD.AREA_NAME[a]).join(', ')}{s.variant && s.variant !== 'keine' ? ' · ' + s.variant : ''})</span></label>; })}
            {plan && !plan.error && <div data-cd-applyplan className="card slim" style={{ marginTop: 4, padding: 6 }}>
              <div><b>Umfang vor dem Aufruf:</b> {plan.fromSuggestions.map(k => CD.AREA_NAME[k]).join(', ') || '–'} (aus den Empfehlungen)</div>
              {plan.required.map(r => <label key={r.area} data-cd-applyreq={r.area} style={{ display: 'block', color: LAB_PROV_COL.abgeleitet }}><input type="checkbox" checked={!aEx[r.area]} onChange={e => setAEx({ ...aEx, [r.area]: !e.target.checked })} /> zusätzlich notwendig: {CD.AREA_NAME[r.area]} <span className="meta" style={cdMeta}>({r.why.join('; ')})</span></label>)}
              {plan.optional.filter(o => !plan.required.some(r => r.area === o.area)).map(o => <label key={o.area} data-cd-applyopt={o.area} style={{ display: 'block' }}><input type="checkbox" checked={!!aOpt[o.area]} onChange={e => setAOpt({ ...aOpt, [o.area]: e.target.checked })} /> möglicherweise betroffen: {CD.AREA_NAME[o.area]} <span className="meta" style={cdMeta}>({o.why.join('; ')})</span></label>)}
              {plan.incomplete.length > 0 && <div data-cd-incomplete style={{ color: LAB_PROV_COL.offen }}>Im freigegebenen Umfang nicht vollständig umsetzbar: {plan.incomplete.map(x => x.id + ' (ohne ' + x.missing.map(a => CD.AREA_NAME[a]).join(', ') + ')').join(' · ')}</div>}
              <div className="meta" style={cdMeta}>Nicht gewählte und ausgeschlossene Bereiche bleiben unverändert. Die bisherige Version bleibt vollständig erhalten.</div></div>}
            <span data-cd-apply><Btn small disabled={busy || !!running || !pickedS.length} onClick={() => runDev(deps => CD.applySuggestions(c.id, dev.id, pickedS, Object.keys(aOpt).filter(k => aOpt[k]), deps, { exclude: Object.keys(aEx).filter(k => aEx[k]) })).then(() => { setSugg({}); setAEx({}); setAOpt({}); })}>Ausgewählte umsetzen (1 KI-Aufruf)</Btn></span></div>}
          <details><summary className="meta">Befunde je Kriterium</summary>{(rv.criteria || []).map((x, i) => <div key={i}><b>{x.name}:</b> {x.finding}</div>)}</details>
        </details> : <div className="meta" style={cdMeta}>Noch kein Review zu dieser Version.</div>}
        {(cr.status === 'nicht geprüft' || cr.status === 'veraltet nach relevanter Änderung') && <span data-cd-rereview><Btn small disabled={busy || !!running} onClick={() => runDev(deps => CD.review(c.id, dev.id, deps))}>Unabhängig prüfen (1 KI-Aufruf)</Btn></span>}
      </div></details>
      <details className="card slim" data-cd-regen style={{ marginTop: 6 }}><summary><b>Bereiche gezielt neu entwickeln</b></summary><div style={{ fontSize: 13 }}>
        {CD.AREAS.map(k => <label key={k} data-cd-regen-area={k} style={{ display: 'block' }}><input type="checkbox" checked={!!regen[k]} onChange={e => setRegen({ ...regen, [k]: e.target.checked })} /> {CD.AREA_NAME[k]}</label>)}
        {deps.length > 0 && <div data-cd-deps style={{ color: LAB_PROV_COL.abgeleitet }}>Möglicherweise betroffen: {deps.map(k => <label key={k} style={{ display: 'block' }}><input type="checkbox" checked={!!regen[k]} onChange={e => setRegen({ ...regen, [k]: e.target.checked })} /> {CD.AREA_NAME[k]} <span className="meta" style={cdMeta}>({targets.filter(x => (CD.DEPS[x] || []).includes(k)).map(x => CD.DEP_NOTE[x]).join('; ')})</span></label>)}<div className="meta" style={cdMeta}>Nicht gewählte Bereiche bleiben unverändert; Folgeänderungen gibst du hier frei.</div></div>}
        {followUps.length > 0 && <div data-cd-followups className="meta" style={cdMeta}>Von der letzten Ausarbeitung vorgeschlagene Folgeänderungen: {followUps.map(x => CD.AREA_NAME[x.area] + ' (' + x.why + ')').join(' · ')}</div>}
        <textarea data-cd-instr rows={2} placeholder="Hinweis (optional)" value={instr} onChange={e => setInstr(e.target.value)} style={{ width: '100%' }} />
        <span data-cd-regen-go><Btn small disabled={busy || !!running || !targets.length} onClick={() => runDev(deps => CD.regenerate(c.id, dev.id, targets, instr, deps)).then(() => { setRegen({}); setInstr(''); })}>Gewählte Bereiche neu entwickeln (1 KI-Aufruf)</Btn></span></div></details>
      <details className="card slim" data-cd-versions style={{ marginTop: 6 }}><summary><b>Versionen ({dev.versions.length})</b></summary><div style={{ fontSize: 13 }}>
        {dev.versions.slice().reverse().map(x => <div key={x.n} data-cd-ver={x.n} style={{ marginTop: 3, fontWeight: x.n === n ? 700 : 400 }}>V{x.n}{x.base != null ? ' (aus V' + x.base + ')' : ''} · {x.by} · {(x.created || '').slice(5, 16).replace('T', ' ')} · {x.why} · geändert: {x.changed.map(k => CD.AREA_NAME[k]).join(', ') || '–'} · <CdSt s={(x.tech || {}).status} /> · <CdSt s={CD.creativeOf(dev, x.n).status} />
          {(x.diff || []).length > 0 && <div data-cd-diff className="meta" style={{ ...cdMeta, marginLeft: 12 }}>Tatsächlich geändert (automatisch ermittelt): {x.diff.join(' · ')}</div>}
          {(() => { const nc = CD.noteCheck(dev, x.n, ctx.snap, ctx.pf); return nc && nc.status !== 'keine Notiz' && <div data-cd-notecheck={nc.findings.length ? 'widerspruch' : 'ohne'} style={{ marginLeft: 12, color: nc.findings.length ? LAB_PROV_COL.abgeleitet : undefined }} className={nc.findings.length ? '' : 'meta'}>
            Versionsnotiz (KI, redaktionell; verbindlich ist das automatisch ermittelte Änderungsprotokoll): {nc.findings.length ? 'Widerspruch – ' + nc.findings.join(' · ') : 'keine deterministisch erkennbaren Widersprüche'}. Inhaltliche Freitext-Aussagen der Notiz sind ohne KI nicht zuverlässig prüfbar.</div>; })()}
          {x.n !== n && <span data-cd-pick-ver> <Btn small onClick={() => patchDev(d => CD.setVersion(d, x.n, now()))}>Diese Version wählen</Btn></span>}
          {x.n !== n && <span data-cd-cmp> <Btn small onClick={() => setCmp(CD.compare(dev, x.n, n))}>Mit gewählter vergleichen</Btn></span>}</div>)}
        {(dev.pruned || []).length > 0 && <div className="meta" style={cdMeta}>Verdichtet (nicht geschützte Zwischenstände): {dev.pruned.map(p => p.removed.join(', ')).join('; ')}</div>}
        {cmp && <div data-cd-cmpview className="card slim" style={{ marginTop: 4 }}>{cmp.error || <>V{cmp.a} → V{cmp.b} · {cmp.by}: {cmp.why}<div>Geändert: {cmp.changed.map(k => CD.AREA_NAME[k]).join(', ') || 'nichts'} · Beibehalten: {cmp.kept.map(k => CD.AREA_NAME[k]).join(', ')}</div>
          {cmp.variants.length > 0 && <div>Betroffene Variante: {cmp.variants.join(', ')}</div>}<div>Technisch: {cmp.tech.join(' → ')} · Kreativ: {cmp.creative.join(' → ')}</div>
          {cmp.texts.map(x => <details key={x.area}><summary>{CD.AREA_NAME[x.area]}</summary><div className="meta" style={cdMeta}>vorher: {x.before}</div><div>nachher: {x.after}</div></details>)}</>}<Btn small onClick={() => setCmp(null)}>schließen</Btn></div>}
      </div></details>
      <div className="card slim" data-cd-actions style={{ marginTop: 6 }}>
        <div className="row wrap" style={{ gap: 6 }}>
          {[['ausgewählt', 'Auswählen'], ['zurückgestellt', 'Zurückstellen'], ['verworfen', 'Verwerfen'], ['freigegeben', 'Redaktionell freigeben: V' + n + ' · ' + dev.variant]].map(([s, l]) =>
            <span key={s} data-cd-ed={s}><Btn small kind={s === 'freigegeben' ? 'primary' : undefined} disabled={(dev.editorial || {}).status === s && (s !== 'freigegeben' || ((dev.editorial || {}).version === n && dev.editorial.variant === dev.variant))} onClick={() => patchDev(d => CD.setEditorial(d, s, now()))}>{l}</Btn></span>)}
          {(dev.editorial || {}).status !== 'entwurf' && <span data-cd-ed="entwurf"><Btn small onClick={() => patchDev(d => CD.setEditorial(d, 'entwurf', now()))}>Zurück zu Entwurf</Btn></span>}
        </div>
        {(dev.editorial || {}).status === 'freigegeben' && <div className="meta" data-cd-approved style={cdMeta}>Freigegeben: Version {dev.editorial.version}, Variante {dev.editorial.variant}. {rd.status === 'produktionsbereit' ? 'Produktionsbereit.' : 'Die Freigabe bestätigt keine offenen Voraussetzungen: ' + rd.status + '.'}</div>}
        <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
          <span data-cd-alt><Btn small disabled={busy || !!running} onClick={() => runDev(async deps => { const r = await CD.develop(c.id, { kind: 'alternative', parentDev: dev.id, settings: dev.settings }, deps); if (r.devId) onOpen(r.devId); return r; })}>Kreative Alternative entwickeln (2 KI-Aufrufe)</Btn></span>
          <input data-cd-famtxt placeholder="Familienmitglied: Richtung (optional)" value={famTxt} onChange={e => setFamTxt(e.target.value)} style={{ fontSize: 13 }} />
          <span data-cd-fam><Btn small disabled={busy || !!running} onClick={() => runDev(async deps => { const r = await CD.develop(c.id, { kind: 'familie', parentDev: dev.id, settings: dev.settings, instruction: famTxt }, deps); if (r.devId) onOpen(r.devId); return r; })}>Content-Familie: weiteres Konzept (2 KI-Aufrufe)</Btn></span>
        </div>
        {dev.kind === 'familie' && ((v && v.meta) || {}).sharedFootage && <div data-cd-shared className="meta" style={cdMeta}>Gemeinsames Filmmaterial: {(v.meta.sharedFootage.shared || []).join(', ') || '–'} · zusätzlich: {(v.meta.sharedFootage.extraShots || []).join(', ') || '–'} · Zusatzaufwand: {v.meta.sharedFootage.extraEffort}{v.meta.sharedFootage.totalEffort ? ' · Gesamtaufwand: ' + v.meta.sharedFootage.totalEffort : ''} · Mehrwert: {v.meta.sharedFootage.worth}{v.meta.sharedFootage.standalone === false ? ' · nur mit Vorwissen verständlich' : ''}</div>}
      </div>
    </>}
    <details style={{ marginTop: 6 }} data-cd-ops><summary className="meta">Aufträge, Kosten {lpCt(CD.devCost(dev))}, Laufzeit {lpSec(CD.devMs(dev))}, Größe {ceKb(CE.bytes(dev))}</summary><div style={{ fontSize: 12 }}>
      {(dev.ops || []).map(o => <div key={o.id} data-cd-op={o.kind + ':' + o.status}>{CD.OP_NAME[o.kind]}{o.forVersion ? ' (V' + o.forVersion + ')' : ''}: {o.status} · {lpSec(o.ms)}{o.aiMs ? ' (KI ' + lpSec(o.aiMs) + ')' : ''} · {lpCt(o.cost || 0)}{(o.usage || []).length ? ' · ' + o.usage.reduce((a, e) => a + e.in + e.cr + e.cw, 0) + ' Token rein, ' + o.usage.reduce((a, e) => a + e.out, 0) + ' raus' : ''}{o.truncRetry ? ' · Wiederholung nach Abschneiden' : ''}{o.jobId ? ' · Auftrag ' + o.jobId : ''}{o.resumed ? ' · ' + o.resumed + '× fortgesetzt' : ''}{(o.failed || []).length ? ' · ' + o.failed.length + ' fehlgeschlagen/aufgegeben' : ''}{o.note ? ' · ' + o.note : ''}{o.error ? ' · ' + o.error.error : ''}</div>)}
      <div>Content Engine {dev.ce} · Modell {CE.MODEL} · Bewegungsfassung {(dev.moveRef || {}).snap}</div></div></details>
  </div>;
}

// Produktionsprofil: kompakter Editor, getrennt vom Trainingsprofil der Movement Engine
function CdProfile({ state, update }) {
  const pf = CE.profileOf(state); const [d, setD] = useState(null);
  const p = d || JSON.parse(JSON.stringify(pf));
  const set = (fn) => setD(fn(JSON.parse(JSON.stringify(p))));
  const kinds = ['Kamera', 'Kamerabewegung', 'Stativ', 'Mikrofon', 'Licht', 'Strom', 'Requisite', 'Raum', 'Software'];
  return <details className="card slim" data-cd-profile style={{ marginTop: 8 }}><summary><b>Produktionsprofil</b> <span className="meta" style={cdMeta}>({(pf.items || []).length} Einträge{state.labProfile ? ', bearbeitet' : ', Startwerte'})</span></summary>
    <div className="meta" style={cdMeta}>Getrennt vom Trainingsprofil. „praktisch bestätigt“ gilt nur für die genannten Anwendungen; ein vorhandenes Gerät bestätigt keine theoretische Funktion.</div>
    {(p.items || []).map((x, i) => <div key={i} data-cd-pfitem={x.name} className="card slim" style={{ marginTop: 4, padding: 6, fontSize: 13 }}>
      <div className="row between" style={{ margin: 0 }}><input value={x.name} onChange={e => set(q => { q.items[i].name = e.target.value; return q; })} style={{ flex: 1, fontSize: 13 }} /><span className="meta" style={cdMeta}>{x.kind}</span></div>
      <div className="row wrap" style={{ gap: 4, margin: '2px 0' }}>{CE.PF_STATUS.map(s => <Tag key={s} on={x.status === s} onClick={() => set(q => { q.items[i].status = s; q.items[i].ok = s !== 'unbestätigt'; return q; })}>{s}</Tag>)}</div>
      <textarea data-cd-pfuses rows={1} placeholder="praktisch bestätigte Anwendungen, eine je Zeile" value={(x.uses || []).join('\n')} onChange={e => set(q => { q.items[i].uses = e.target.value.split('\n').filter(Boolean); return q; })} style={{ width: '100%', fontSize: 12 }} />
      {x.note && <div className="meta" style={cdMeta}>{x.note}</div>}{(x.open || []).length > 0 && <div className="meta" style={cdMeta}>Offen: {x.open.join(' · ')}</div>}
      <Btn small onClick={() => set(q => { q.items.splice(i, 1); return q; })}>Entfernen</Btn></div>)}
    <div className="row wrap" style={{ gap: 4, marginTop: 4 }}>{kinds.map(k => <Btn key={k} small onClick={() => set(q => { q.items.push({ kind: k, name: 'Neu: ' + k, status: 'vorhanden', ok: true, uses: [] }); return q; })}>+ {k}</Btn>)}</div>
    {(p.rooms || []).map((r, i) => <div key={i} style={{ marginTop: 6 }}><div className="meta">{r.name}</div><textarea data-cd-pfroom rows={4} value={(r.facts || []).join('\n')} onChange={e => set(q => { q.rooms[i].facts = e.target.value.split('\n').filter(Boolean); return q; })} style={{ width: '100%', fontSize: 12 }} /></div>)}
    <div className="meta" style={{ marginTop: 6 }}>Setups (keine Schablonen)</div><textarea rows={3} value={(p.setups || []).join('\n')} onChange={e => set(q => { q.setups = e.target.value.split('\n').filter(Boolean); return q; })} style={{ width: '100%', fontSize: 12 }} />
    <div className="meta">Kamerabewegungen (interne Arbeitstitel)</div><textarea rows={3} value={(p.moves || []).join('\n')} onChange={e => set(q => { q.moves = e.target.value.split('\n').filter(Boolean); return q; })} style={{ width: '100%', fontSize: 12 }} />
    <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
      <span data-cd-pfsave><Btn small kind="primary" disabled={!d} onClick={() => { update(s => ({ ...s, labProfile: { ...p, v: 2, source: 'von Oliver bearbeitet', editedAt: new Date().toISOString() } })); setD(null); }}>Profil speichern</Btn></span>
      {d && <Btn small onClick={() => setD(null)}>Verwerfen</Btn>}
      {state.labProfile && <span data-cd-pfreset><Btn small onClick={() => { if (confirm('Produktionsprofil auf die Startwerte zurücksetzen?')) { update(s => { const n = { ...s }; delete n.labProfile; return n; }); setD(null); } }}>Startwerte wiederherstellen</Btn></span>}
    </div></details>;
}
