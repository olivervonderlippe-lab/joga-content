// JOGA LAB – Ansicht. Schritt 1: Prüfliste der Bewegungsdaten und Übergangstest. Der Generator kommt im nächsten Schritt dazu.
const LAB_PROV_COL = { bestätigt: 'var(--ok)', übernommen: 'var(--ok)', abgeleitet: 'var(--warn)', offen: 'var(--bad)' };
const LAB_ART = { dyn: 'Wiederholungen', hold: 'gehalten', flow: 'fließend (Zeit)' };
const LAB_SIDE = { bi: 'beidseitig', js: 'je Seite', alt: 'abwechselnd' };
const LAB_FMT = { F: 'Mini Flow', M: 'Daily Moves', S: 'Daily Stretch' };
const LAB_AREA = { h: 'Hand', k: 'Knie', s: 'Schulter', r: 'Rücken' };
const LAB_STATUS_COL = { erlaubt: 'var(--ok)', 'mit Zwischenschritt': 'var(--ok)', prüfbedürftig: 'var(--warn)', 'nicht zulässig': 'var(--bad)' };

const labDose = d => d ? (d.min === d.max ? d.min : d.min + '–' + d.max) + (d.t === 'w' ? ' Wdh.' : ' Sek.') : '–';
function labFieldText(m, k) {
  if (k === 'pos') return LAB.POS[m.pos] || m.pos;
  if (k === 'inp' || k === 'out') return m[k].map(p => LAB.POS[p] || p).join(', ');
  if (k === 'count') return m.count === 'offen' ? 'offen: insgesamt oder je Seite?' : m.count;
  if (k === 'doses') return Object.keys(LAB.FMT).filter(f => m.doses[f]).map(f => LAB.FMT[f].replace('Daily ', '') + ' ' + labDose(m.doses[f])).join(' · ') || '–';
  if (k === 'refDose') return labDose(m.refDose) + ' (Referenz 001)';
  if (k === 'pub') return m.pub ? '„' + m.pub + '“' : 'keiner';
  if (k === 'art') return LAB_ART[m.art];
  if (k === 'side') return LAB_SIDE[m.side];
  if (k === 'load') return Object.keys(LAB_AREA).map(a => LAB_AREA[a] + ' ' + m.load[a]).join(' · ');
  if (k === 'lvl') { const L = ['', 'einfach', 'mittel', 'advanced']; return L[m.lvl] + (m.lvlMax && m.lvlMax !== m.lvl ? ' bis ' + L[m.lvlMax] : ''); }
  if (k === 'equip') return m.equip.length ? m.equip.join(', ') : 'ohne';
  if (k === 'fmt') return m.fmt.map(x => LAB_FMT[x]).join(', ');
  return '';
}
const LAB_FIELDS = [['pos', 'Haltung'], ['inp', 'Einstieg aus'], ['out', 'Ausstieg in'], ['art', 'Art'], ['side', 'Seite'], ['count', 'Zählweise'], ['doses', 'Dosierung'], ['refDose', 'Referenz'], ['load', 'Belastung 0–5'], ['lvl', 'Level'], ['equip', 'Equipment'], ['fmt', 'Formate'], ['pub', 'Overlay-Vorschlag']];
const labFieldShown = (m, k) => k === 'count' ? !!m.count : k === 'refDose' ? !!m.refDose : true;

function LabFieldEdit({ m, k, onSave, onCancel }) {
  const [v, setV] = useState(m[k] == null ? m[k] : JSON.parse(JSON.stringify(m[k])));
  const sel = (opts, val, on) => <select value={val} onChange={e => on(e.target.value)} style={{ width: 'auto' }}>{opts.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>;
  let input = null;
  const posToggle = <span className="row wrap" style={{ margin: 0 }}>{Object.entries(LAB.POS).map(([a, b]) => <Tag key={a} on={(v || []).includes(a)} onClick={() => setV(v.includes(a) ? v.filter(x => x !== a) : [...v, a])}>{b}</Tag>)}</span>;
  if (k === 'pos') input = sel(Object.entries(LAB.POS), v, setV);
  else if (k === 'inp' || k === 'out') input = posToggle;
  else if (k === 'count') input = sel([['gesamt', 'insgesamt'], ['je Seite', 'je Seite'], ['Zyklen', 'volle Zyklen (hin und zurück = 1)'], ['offen', 'offen']], v, setV);
  else if (k === 'pub') input = <input value={v || ''} onChange={e => setV(e.target.value)} placeholder="optional, z. B. Arsch hoch" />;
  else if (k === 'refDose') input = <div className="meta">Referenzwerte sind bestätigt und werden hier nicht geändert.</div>;
  else if (k === 'doses') input = <div>{Object.entries(LAB.FMT).map(([f, l]) => { const d = v[f]; return <div key={f} className="row" style={{ margin: '4px 0', gap: 6, alignItems: 'center' }}>
    <span className="meta" style={{ width: 92 }}>{l}</span>
    {d ? <>{sel([['s', 'Sek.'], ['w', 'Wdh.']], d.t, x => setV({ ...v, [f]: { ...d, t: x } }))}<input type="number" value={d.min} onChange={e => setV({ ...v, [f]: { ...d, min: Number(e.target.value) } })} style={{ width: 56 }} />–<input type="number" value={d.max} onChange={e => setV({ ...v, [f]: { ...d, max: Number(e.target.value) } })} style={{ width: 56 }} /><button className="x" onClick={() => setV({ ...v, [f]: null })}>×</button></>
      : <Btn small onClick={() => setV({ ...v, [f]: { t: 's', min: 20, max: 30 } })}>+ hinzufügen</Btn>}</div>; })}</div>;
  else if (k === 'art') input = sel(Object.entries(LAB_ART), v, setV);
  else if (k === 'side') input = sel(Object.entries(LAB_SIDE), v, setV);
  else if (k === 'lvl') input = sel([[1, 'einfach'], [2, 'mittel'], [3, 'advanced']], v, x => setV(Number(x)));
  else if (k === 'load') input = <span className="row wrap" style={{ margin: 0, gap: 6 }}>{Object.keys(LAB_AREA).map(a => <label key={a} className="meta">{LAB_AREA[a]} {sel([0, 1, 2, 3, 4, 5].map(n => [n, n]), v[a], x => setV({ ...v, [a]: Number(x) }))}</label>)}</span>;
  else if (k === 'equip') input = <input value={v.join(', ')} onChange={e => setV(e.target.value.split(',').map(x => x.trim()).filter(Boolean))} placeholder="z. B. Wand, Stuhl" />;
  else if (k === 'fmt') input = <span className="row wrap" style={{ margin: 0 }}>{Object.entries(LAB_FMT).map(([a, b]) => <Tag key={a} on={v.includes(a)} onClick={() => setV(v.includes(a) ? v.filter(x => x !== a) : [...v, a])}>{b}</Tag>)}</span>;
  return <div data-lab-edit className="card slim" style={{ marginTop: 6, borderColor: 'var(--accent)' }}>{input}<div className="row" style={{ marginTop: 6 }}><Btn small kind="primary" onClick={() => onSave(v)}>Übernehmen</Btn><Btn small onClick={onCancel}>Abbrechen</Btn></div></div>;
}

// Bibliothek V3: Herkunft (wörtliche Quelle) neben den abgeleiteten Feldern
function LabSource({ src }) {
  if (!src || !src.length) return null;
  return <div data-lab-source className="card slim" style={{ marginTop: 6, background: 'var(--panel2)' }}>
    <div className="meta">Quelle (wörtlich)</div>
    {src.map((x, i) => <div key={i} style={{ fontSize: 13, marginTop: 2 }}><span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{x.ref}: </span>{x.text}</div>)}
  </div>;
}
// Ausführungsvarianten mit eigenen Eigenschaften und eigenem Prüfstand (review['<id>#<key>'])
function LabVariants({ m, rv, setReview }) {
  if (!m.variants || !m.variants.length) return null;
  return <div data-lab-variants style={{ marginTop: 6 }}>
    <div className="meta">Varianten{m.variantRequired ? ' · Variante muss im Ablauf festgelegt werden' : ''}</div>
    {m.variants.map(v => { const k = m.id + '#' + v.key, st = (LAB.reviewOf(k, rv) || {}).status || 'offen'; const diff = [v.pos && v.pos !== m.pos ? 'Position ' + LAB.POS[v.pos] : '', v.state && v.state !== (v.pos || m.pos) ? 'Zustand ' + LAB.stateName(v.state) : '', v.endState ? 'endet in ' + LAB.stateName(v.endState) : '', v.inp ? 'Einstieg aus ' + v.inp.map(x => LAB.POS[x]).join('/') : '', v.out ? 'weiter nach ' + v.out.map(x => LAB.POS[x]).join('/') : '', v.sideRef ? 'Seite = ' + v.sideRef : '', v.lvl ? 'Level ' + v.lvl : '', v.load ? 'Belastung ' + Object.keys(LAB_AREA).map(a => LAB_AREA[a] + ' ' + v.load[a]).join(' · ') : '', v.doses ? 'Dosis ' + Object.keys(LAB.FMT).filter(f => v.doses[f]).map(f => LAB.FMT[f].replace('Daily ', '') + ' ' + labDose(v.doses[f])).join(', ') : ''].filter(Boolean).join(' · ');
      return <div key={v.key} data-lab-variant={k} className="card slim" style={{ marginTop: 4, borderColor: st === 'frei' ? 'var(--ok)' : st === 'abgelehnt' ? 'var(--bad)' : undefined }}>
        <div className="row between" style={{ margin: 0 }}><b style={{ fontSize: 14 }}>{v.name}</b><span className="meta">{st}</span></div>
        <div style={{ fontSize: 13 }}>{v.desc}</div>
        {v.next && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{v.next}</div>}
        {v.handPos && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Handposition: {Object.values(v.handPos).join(' / ')}. {v.handPosNote}</div>}
        {(rv[k] || {}).note && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>Korrekturbedarf: {(rv[k] || {}).note}</div>}
        {diff && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>abgeleitet: {diff}</div>}
        <div className="row" style={{ marginTop: 4 }}><Btn small kind={st === 'frei' ? 'primary' : undefined} onClick={() => setReview(k, r => ({ ...r, status: 'frei', v: 1 }))}>✓ Variante freigeben</Btn><Btn small onClick={() => { const n = prompt('Korrekturbedarf für „' + v.name + '“ (kurz beschreiben):', (rv[k] || {}).note || ''); if (n != null) setReview(k, r => ({ ...r, status: 'korrektur', note: n })); }}>Korrektur</Btn><Btn small onClick={() => setReview(k, r => ({ ...r, status: 'abgelehnt' }))}>✗</Btn>{st !== 'offen' && <Btn small onClick={() => setReview(k, () => ({ status: 'offen' }))}>Zurücksetzen</Btn>}</div>
      </div>; })}
  </div>;
}
// Prüfkategorie für die gezielte Paketfreigabe (Korrektur 02.12.)
const labCat = (m) => m.review === 'frei' ? 'frei' : m.review === 'korrektur' ? 'korrektur' : m.review === 'abgelehnt' ? 'abgelehnt' : (m.openQ || m.count === 'offen') ? 'fachlich offen' : 'ungeprüft';
const LAB_CAT_COL = { frei: 'var(--ok)', korrektur: 'var(--warn)', abgelehnt: 'var(--bad)', 'fachlich offen': 'var(--bad)', 'ungeprüft': undefined };
function LabMoveCard({ m, setReview, rv, picked, onPick }) {
  const [edit, setEdit] = useState(null);
  const [more, setMore] = useState(false);
  const srcLabel = m.src.split(',').map(s => s.startsWith('fb:') ? 'Flow Builder' : s.startsWith('yin:') ? 'Journeys Yin' : s === 'ref001' ? 'Referenz 001' : s).filter((x, i, a) => a.indexOf(x) === i).join(' + ');
  const cat = labCat(m); const border = LAB_CAT_COL[cat];
  const rr = (rv || {})[m.id] || {};
  return (
    <div data-lab-move={m.id} className="card slim" style={{ marginTop: 8, borderColor: border, opacity: m.review === 'abgelehnt' ? 0.6 : 1 }}>
      <div className="row between" style={{ margin: 0, alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="row" style={{ margin: 0, gap: 6, alignItems: 'center' }}>{onPick && <input type="checkbox" data-lab-pick={m.id} disabled={cat === 'fachlich offen' || cat === 'frei' || LAB.isOpen(m)} checked={!!picked} onChange={() => onPick(m.id)} title={cat === 'fachlich offen' ? 'Fachlich offen: einzeln entscheiden' : LAB.isOpen(m) ? 'Offene Annahmen (rot) zuerst korrigieren' : 'Für die Paketfreigabe auswählen'} />}<div className="hook">{m.name}</div></div>
          {(() => { const t = LABE.tierOf(m.id, rv); return <div className="meta" data-lab-tier={t.tier} style={{ textTransform: 'none', letterSpacing: 0, color: t.tier === 'A' ? 'var(--ok)' : t.tier === 'C' ? LAB_PROV_COL.offen : undefined }}>Verwendung: Stufe {t.tier} – {t.reasons.join('; ')}{t.flags.length ? ' · ' + t.flags.join('; ') : ''}</div>; })()}
          <div className="meta" data-lab-cat={cat}>{m.fam} · {m.lib ? 'Bibliothek V3 · ' + m.pkg : srcLabel} · Prio {m.prio} · {cat}{m.changed ? ' · nach Freigabe geändert' : ''}</div>
          {m.reviewVia && <div className="meta" data-lab-via style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--ok)' }}>{m.reviewVia}. Bestätigt: {(m.reviewScope || []).map(k => ({ desc: 'Ausführung', cues: 'Cues', doses: 'Dosierung' }[k] || k)).join(', ')}. Übrige Angaben weiterhin abgeleitet.</div>}
          {m.patch && <div className="meta" data-lab-patch style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>Geändert {m.patch}: {m.patchWhy}</div>}
          {m.openQ && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>Fachlich offen: {m.openQ}</div>}
          {rr.status === 'korrektur' && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>Korrekturbedarf: {rr.note || '–'}</div>}
          <div className="meta" data-lab-libinfo style={{ textTransform: 'none', letterSpacing: 0 }}>Ebene {m.layer}{(m.roles || []).length > 1 ? ' (auch ' + m.roles.filter(x => x !== m.layer).map(x => x === 'C' ? 'Verbindungselement' : x).join(', ') + ')' : ''} · {m.family}{m.sub ? ' / ' + m.sub : ''}{m.sideRef ? ' · Seite = ' + m.sideRef : ''}{m.jogaName && m.jogaName !== m.name ? ' · JOGA: ' + m.jogaName : ''}{(m.aliases || []).length ? ' · auch: ' + m.aliases.join(', ') : ''}</div>
          <div className="meta" data-lab-state style={{ textTransform: 'none', letterSpacing: 0 }}>Körperzustand: {LAB.stateName(m.state)}{m.endState && m.endState !== m.state ? ' → endet in ' + LAB.stateName(m.endState) : ''}{m.weight ? ' · Gewicht: ' + m.weight : (LAB.STATES[m.state] || {}).weight ? ' · Gewicht: ' + LAB.STATES[m.state].weight : ''}</div>
          {(m.oneWay || m.cycle || m.dynVariant || m.staticOf || m.decided || m.derivedText || m.countDef || m.repLock) && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{[m.oneWay, m.cycle ? 'Rückbewegung: ' + m.cycle.back + (m.cycle.note ? ' (' + m.cycle.note + ')' : '') : '', m.dynVariant ? 'Dynamische Variante: ' + (LAB.BY_ID[m.dynVariant] || {}).name : '', m.staticOf ? 'Statische Haltung: ' + (LAB.BY_ID[m.staticOf] || {}).name : '', m.decided, m.derivedText, m.countDef ? 'Zählweise: ' + m.countDef : '', m.repLock, m.genLock].filter(Boolean).join(' · ')}</div>}
          {m.cycleProposal && <div className="meta" data-lab-proposal style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>Rückweg – {m.cycleProposal}</div>}
        </div>
      </div>
      <div className="row wrap" style={{ margin: '6px 0 0', gap: 5 }}>
        {LAB_FIELDS.filter(([k]) => labFieldShown(m, k)).map(([k, l]) => <button key={k} data-lab-field={k} onClick={() => setEdit(edit === k ? null : k)} style={{ fontSize: 11.5, padding: '3px 7px', borderRadius: 4, background: 'var(--panel2)', color: 'var(--text)', border: '1px solid ' + LAB_PROV_COL[(k === 'count' && m.count === 'offen') ? 'offen' : (m.prov[k] || 'abgeleitet')], cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ color: 'var(--muted)' }}>{l}: </span>{labFieldText(m, k)}</button>)}
      </div>
      {edit && <LabFieldEdit m={m} k={edit} onCancel={() => setEdit(null)} onSave={v => { setReview(m.id, r => ({ ...r, fields: { ...(r.fields || {}), [edit]: v } })); setEdit(null); }} />}
      {(m.note || m.desc || (m.cues || []).length > 0) && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6, cursor: 'pointer' }} onClick={() => setMore(!more)}>
        {m.note && m.note !== m.desc ? <span style={{ color: 'var(--text)' }}>{m.note} </span> : null}{more ? <>{m.desc && <div>{m.desc}</div>}{(m.cues || []).map((c, i) => <div key={i}>– {c}</div>)}</> : (m.desc || (m.cues || []).length) ? <span style={{ color: 'var(--accent)' }}>Beschreibung ›</span> : null}
      </div>}
      <LabSource src={m.source} />
      <LabVariants m={m} rv={rv || {}} setReview={setReview} />
      <div className="row" style={{ marginTop: 8 }}>
        <Btn small kind={m.review === 'frei' ? 'primary' : undefined} onClick={() => setReview(m.id, r => ({ ...r, status: 'frei', v: m.v || 1 }))}>✓ Freigeben</Btn>
        <Btn small onClick={() => { const n = prompt('Korrekturbedarf für „' + m.name + '“ (kurz beschreiben):', rr.note || ''); if (n != null) setReview(m.id, r => ({ ...r, status: 'korrektur', note: n })); }}>Korrekturbedarf</Btn>
        <Btn small onClick={() => setReview(m.id, r => ({ ...r, status: 'abgelehnt' }))}>✗ Ablehnen</Btn>
        {m.review !== 'offen' && <Btn small onClick={() => setReview(m.id, r => ({ ...r, status: 'offen' }))}>Zurücksetzen</Btn>}
      </div>
    </div>
  );
}

const LAB_Q = { 1: 'organisch', 2: 'funktionell', 3: 'umständlich' };
// Ein Übergang (eine Richtung) in der Prüfliste: Text und Qualität korrigierbar, freigeben oder ablehnen
function LabEdgeCard({ e, setEdge, pick, picked }) {
  const [edit, setEdit] = useState(false);
  const [txt, setTxt] = useState(e.text), [q, setQ] = useState(e.q), [sec, setSec] = useState(e.sec);
  const col = e.review === 'frei' ? 'var(--ok)' : e.review === 'abgelehnt' ? 'var(--bad)' : undefined;
  return <div className="card slim" data-lab-edge={e.key} style={{ marginTop: 6, borderColor: col }}>
    <div className="row between" style={{ margin: 0, alignItems: 'center' }}>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{e.review === 'offen' && <input type="checkbox" checked={picked} onChange={() => pick(e.key)} style={{ width: 18, height: 18 }} />}<b>{LAB.POS[e.from]} → {LAB.POS[e.to]}</b></label>
      <span className="meta">{e.origin === 'neu' ? 'NEU · ' : e.origin === 'v3' ? 'NEU V3 · ' : ''}{LAB_Q[e.q]} · {e.sec} Sek. · {e.review}</span>
    </div>
    {!edit ? <div style={{ fontSize: 14, marginTop: 2 }}>{e.text}</div> : <div>
      <textarea rows={2} value={txt} onChange={x => setTxt(x.target.value)} />
      <div className="row wrap" style={{ margin: '4px 0' }}>{[1, 2, 3].map(k => <Tag key={k} on={q === k} onClick={() => { setQ(k); setSec(LAB.Q_SEC[k]); }}>{LAB_Q[k]}</Tag>)}</div>
      <div className="row wrap" style={{ margin: '4px 0', alignItems: 'center' }} data-lab-edgesec><span className="meta">Dauer</span>{[2, 3, 4, 5, 6, 8].map(k => <Tag key={k} on={sec === k} onClick={() => setSec(k)}>{k} Sek.</Tag>)}</div>
      <div className="row"><Btn small kind="primary" onClick={() => { setEdge(e.key, r => ({ ...r, text: txt.trim() || undefined, q, sec, status: 'frei' })); setEdit(false); }}>Korrigiert freigeben</Btn><Btn small onClick={() => setEdit(false)}>Abbrechen</Btn></div>
    </div>}
    {!edit && <div className="row wrap" style={{ marginTop: 4 }}>
      <Btn small kind={e.review === 'frei' ? 'primary' : undefined} onClick={() => setEdge(e.key, r => ({ ...r, status: 'frei' }))}>✓ Freigeben</Btn>
      <Btn small onClick={() => setEdit(true)}>Bearbeiten</Btn>
      <Btn small onClick={() => setEdge(e.key, r => ({ ...r, status: 'abgelehnt' }))}>✗ Ablehnen</Btn>
      {e.review !== 'offen' && <Btn small onClick={() => setEdge(e.key, () => ({ status: 'offen' }))}>Zurücksetzen</Btn>}
    </div>}
  </div>;
}
function LabTransitionTest({ state, update }) {
  const [a, setA] = useState('r001-7'), [b, setB] = useState('r001-8');
  const [sa, setSa] = useState(''), [sb, setSb] = useState('');
  const [st, setSt] = useState('offen'), [orig, setOrig] = useState('alle'), [q, setQ] = useState('');
  const [picked, setPicked] = useState([]);
  const rv = state.labReview || {}, er = state.labEdgeReview || {};
  const ma = LAB.eff(a, rv), mb = LAB.eff(b, rv);
  const t = ma && mb ? LAB.transition(ma, mb, { level: 3, edgeReview: er }, sa || undefined, sb || undefined) : null;
  const opts = LAB.MOVES.filter(m => m.prio <= 2).slice().sort((x, y) => x.name.localeCompare(y.name, 'de'));
  const sel = (v, on) => <select value={v} onChange={e => on(e.target.value)}>{opts.map(m => <option key={m.id} value={m.id}>{m.name} ({LAB.POS[m.pos]})</option>)}</select>;
  const sideSel = (m, v, on) => m && m.side !== 'bi' ? <select value={v} onChange={e => on(e.target.value)} style={{ width: 'auto', marginTop: 4 }}><option value="">beide Seiten</option><option value="R">rechts</option><option value="L">links</option></select> : null;
  // Prüfliste der Übergänge (je Richtung)
  const setEdge = (key, fn) => update(s => { const all = { ...(s.labEdgeReview || {}) }; all[key] = { ...fn(all[key] || {}), at: todayISO() }; return { ...s, labEdgeReview: all }; });
  const edges = Object.keys(LAB.EDGE_DIR).map(k => LAB.edgeEff(k, er));
  const ql = q.trim().toLowerCase();
  const list = edges.filter(e => (st === 'alle' || e.review === st) && (orig === 'alle' || e.origin === orig) && (!ql || (LAB.POS[e.from] + ' ' + LAB.POS[e.to] + ' ' + e.text).toLowerCase().includes(ql)));
  const nFree = edges.filter(e => e.review === 'frei').length;
  const pick = (k) => setPicked(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k]);
  const bulk = () => { if (!picked.length || !confirm(picked.length + ' Übergänge freigeben?')) return; update(s => { const all = { ...(s.labEdgeReview || {}) }; picked.forEach(k => { all[k] = { ...(all[k] || {}), status: 'frei', at: todayISO() }; }); return { ...s, labEdgeReview: all }; }); setPicked([]); };
  return <div data-lab-trans>
    <div className="sheet">
      <h2>Übergang testen</h2>
      <div className="hint">Zwei Bewegungen wählen. Geprüft werden Position, Aus- und Einstieg, führende Seite und Level. Bevorzugt wird der organischste Weg.</div>
      <Field label="Von">{sel(a, setA)}{sideSel(ma, sa, setSa)}</Field><Field label="Nach">{sel(b, setB)}{sideSel(mb, sb, setSb)}</Field>
      {t && <div className="card slim" style={{ borderColor: LAB_STATUS_COL[t.status] }}><b style={{ color: LAB_STATUS_COL[t.status] }}>{t.status}</b>
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{(t.route || []).map(p => LAB.POS[p]).join(' → ')}</div>
        {t.steps.map((x, i) => <div key={i} style={{ fontSize: 14 }}>{i + 1}. {x.text} <span className="meta">({LAB_Q[x.q]}{t.unapproved.includes(x.key) ? ', nicht freigegeben' : ''})</span></div>)}
        {t.text.filter(x => !t.steps.some(z => x.includes(z.text))).length > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{t.text.filter(x => !t.steps.some(z => x.includes(z.text))).join(' · ')}</div>}
      </div>}
    </div>
    <div className="sheet" data-lab-edges>
      <h2>Übergänge prüfen</h2>
      <div className="hint">{nFree} von {edges.length} Übergängen fachlich freigegeben. Alle Übergänge sind abgeleitet; „NEU“ = in P1-c ergänzt. Nicht freigegebene Übergänge werden genutzt, aber im Ergebnis als „nicht freigegeben“ ausgewiesen. Abgelehnte werden nicht mehr verwendet.</div>
      <div className="row wrap" style={{ margin: '6px 0' }}>{['offen', 'frei', 'abgelehnt', 'alle'].map(x => <Tag key={x} on={st === x} onClick={() => setSt(x)}>{x}</Tag>)}<span style={{ width: 8 }} />{[['alle', 'alle'], ['neu', 'neu (P1-c)'], ['v3', 'neu (V3)'], ['v1', 'bisher']].map(([k, l]) => <Tag key={k} on={orig === k} onClick={() => setOrig(k)}>{l}</Tag>)}</div>
      <input placeholder="Suchen (Position oder Text)" value={q} onChange={e => setQ(e.target.value)} />
      {st === 'offen' && list.length > 0 && <div className="row wrap" style={{ marginTop: 6 }}>
        <Btn small onClick={() => setPicked(list.map(e => e.key))}>Alle angezeigten auswählen</Btn>
        {picked.length > 0 && <Btn small kind="primary" onClick={bulk}>{picked.length} ausgewählte freigeben</Btn>}
        {picked.length > 0 && <Btn small onClick={() => setPicked([])}>Auswahl leeren</Btn>}
      </div>}
      {list.slice(0, 80).map(e => <LabEdgeCard key={e.key} e={e} setEdge={setEdge} pick={pick} picked={picked.includes(e.key)} />)}
      {list.length > 80 && <div className="meta">… {list.length - 80} weitere, Suche oder Filter nutzen</div>}
    </div>
  </div>;
}

// P1: Terminologie. Bestätigt wird nur die Namenszuordnung; der Prüfstand der Bewegung bleibt unverändert (E2).
function LabAliasList({ state, setLib }) {
  const lr = state.labLibReview || {}, rv = state.labReview || {};
  const list = LAB.LIB ? LAB.LIB.aliases.filter(a => LAB.BY_ID[a.id]) : [];
  const open = list.filter(a => ((lr['alias:' + a.id] || {}).status || 'offen') === 'offen');
  const clear = open.filter(a => /Glossar/.test(a.basis));
  const bulk = () => { if (!clear.length) return; if (!confirm('Folgende ' + clear.length + ' Zuordnungen bestätigen (nur Namen, Ausführung und Prüfstand der Bewegungen bleiben unverändert):\n\n' + clear.map(a => LAB.BY_ID[a.id].name + ' = ' + a.jogaName).join('\n'))) return; setLib(clear.map(a => 'alias:' + a.id), 'frei'); };
  return <div data-lab-aliases>
    <div className="sheet" style={{ padding: 10 }}>
      <div className="hint">P1 Terminologie: JOGA-Namen und Aliasse für bestehende Bewegungen. Quelle ist das Glossar JOGA_TO_YOGA in JOGA Journeys. Eine Namensergänzung ändert nichts an der Ausführung und setzt keinen Prüfstand zurück.</div>
      {clear.length > 0 && <Btn small kind="primary" onClick={bulk}>Alle {clear.length} Glossar-Zuordnungen bestätigen</Btn>}
    </div>
    {list.map(a => { const m = LAB.eff(a.id, rv), st = (lr['alias:' + a.id] || {}).status || 'offen';
      return <div key={a.id} data-lab-alias={a.id} className="card slim" style={{ marginTop: 6, borderColor: st === 'frei' ? 'var(--ok)' : st === 'abgelehnt' ? 'var(--bad)' : undefined }}>
        <div className="row between" style={{ margin: 0 }}><b>{m.name} = {a.jogaName}</b><span className="meta">{st}</span></div>
        {(a.aliases || []).length > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>weitere Namen: {a.aliases.join(', ')}</div>}
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: /Glossar/.test(a.basis) ? LAB_PROV_COL.übernommen : LAB_PROV_COL.abgeleitet }}>{a.basis}{a.note ? ' · ' + a.note : ''}</div>
        {a.compare && <div data-lab-compare style={{ marginTop: 4 }}>{Object.entries(a.compare).map(([k, t]) => <div key={k} style={{ fontSize: 13 }}><span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{k}: </span>{t}</div>)}</div>}
        {a.held ? <div className="meta" data-lab-held style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>{a.held}</div> : <div className="row" style={{ marginTop: 4 }}><Btn small kind={st === 'frei' ? 'primary' : undefined} onClick={() => setLib(['alias:' + a.id], 'frei')}>✓ Bestätigen</Btn><Btn small onClick={() => setLib(['alias:' + a.id], 'abgelehnt')}>✗</Btn>{st !== 'offen' && <Btn small onClick={() => setLib(['alias:' + a.id], 'offen')}>Zurücksetzen</Btn>}</div>}
      </div>; })}
  </div>;
}
// Kombination (Ebene D) als vollständiger Ablauf: Schritte, Engine-Prüfung, Zeiten, Quelle. Eigener Prüfstand labLibReview['combo:<id>'].
function LabComboCard({ c, state, setLib }) {
  const rv = { ...(state.labReview || {}), __edges: state.labEdgeReview || {}, __breath: (state.labSettings || {}).breath || {} };
  const v = LAB.validateCombo(c.id, rv, state.labLibReview || {});
  const st = v.comboReview;
  const lines = v.items.map((it, i) => { const m = LAB.effItem(it, rv); const t = i > 0 ? v.trans[i - 1] : null; const z = v.timeline[i];
    return <div key={i} style={{ fontSize: 13, marginTop: 3 }}>
      {t && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>↳ {t.free ? 'direkt (Verbindungselement)' : t.steps.length ? t.steps.map(x => x.text).join(', dann ') : 'gleiche Position'}{it.phase && !t.free && !t.sideSwitch ? ' · in der Atemphase' : ''}{z && (z.trans || (t.sideSwitch && z.side)) ? ' · ' + (z.trans || z.side) + ' Sek.' : ''}{t.sideSwitch ? ' · Seitenwechsel' : ''}</div>}
      <b>{i + 1}. {m ? m.name : it.id}</b>{it.side ? ' · ' + LAB.SIDE_NAME[it.side] : ''}{it.fromCombo ? <span className="meta"> (aus {LAB.BY_COMBO[it.fromCombo].name})</span> : null}{it.breaths ? <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}> · {it.breaths} Atemzüge ({it.rhythm || 'normal'}) = {z ? z.move : ''} Sek.</span> : null}{it.phase ? <span className="meta" data-lab-phase style={{ textTransform: 'none', letterSpacing: 0 }}> · {[].concat(it.phase).map(ph => ph === 'ein' ? 'Einatmen' : 'Ausatmen').join(' + ')} = {z ? String(z.move).replace('.', ',') : ''} Sek.{it.phaseSrc === 'abgeleitet' ? ' (abgeleitet)' : ''}</span> : null}{m && m.variantKey ? <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}> · {LAB.stateName(m.endState || m.state)}</span> : null}{it.note ? <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}> – {it.note}</span> : null}
    </div>; });
  const probs = v.issues.filter(x => x.cat !== 'daten');
  return <div data-lab-combo={c.id} className="card slim" style={{ marginTop: 8, borderColor: st === 'frei' ? 'var(--ok)' : st === 'abgelehnt' ? 'var(--bad)' : undefined }}>
    <div className="hook">{c.name}</div>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Ebene D{(c.roles || []).includes('C') ? ' (auch Verbindungselement ' + LAB.POS[c.conn.from] + ' → ' + LAB.POS[c.conn.to] + ')' : ''} · {c.family} · {c.pkg}{c.parent ? ' · Variante von ' + LAB.BY_COMBO[c.parent].name : ''} · {st}</div>
    <div className="meta" data-lab-combostates style={{ textTransform: 'none', letterSpacing: 0 }}>Einstieg: {LAB.stateName(v.startState)} · Ausstieg: {LAB.stateName(v.endState)} ({LAB.POS[v.end]}) · Seitenlogik: {c.sideLogic} · Runden laut Quelle: {c.rounds || 1} · Prinzipien: {(c.principles || []).join(', ')} · Formate: {(c.formats || []).map(f => LAB_FMT[f]).join(', ')} · teilbar: {c.excerptable ? 'ja' : 'nein'}</div>
    <div style={{ marginTop: 6 }}>{lines}</div>
    <div className="meta" data-lab-combotime style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>Eine Runde (Mini-Flow-Dosis): {String(v.exerciseSec).replace('.', ',')} Sek. = Bewegung {String(v.moveSec).replace('.', ',')} + Seitenwechsel {v.sideSec} + Übergänge {v.transSec} · Level bis {v.lvl}</div>
    <div className="meta" data-lab-combostatus style={{ textTransform: 'none', letterSpacing: 0, color: LAB_STATUS_COL[v.status] }}>Technische Prüfung: {v.label}</div>
    {probs.map((x, i) => <div key={i} className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>· {x.text}</div>)}
    {(v.unapproved + v.unapprovedTrans + v.unapprovedVar) > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Noch nicht fachlich freigegeben: {v.unapproved} Bewegungen, {v.unapprovedVar} Varianten/Variantenwahl, {v.unapprovedTrans} Übergänge</div>}
    {(c.openNotes || []).length > 0 && <div data-lab-opennotes style={{ marginTop: 4 }}>{c.openNotes.map((x, i) => <div key={i} className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>offen: {x}</div>)}</div>}
    {v.open.length > 0 && <div className="meta" style={{ color: LAB_PROV_COL.offen }}>Nicht definiert (nicht ausführbar): {v.open.join(', ')}</div>}
    {c.note && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{c.note}</div>}
    {c.derivedFrom && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>{c.derivedFrom}</div>}
    {c.sideLogicText && <div data-lab-sidelogic style={{ fontSize: 13, marginTop: 4 }}><b>Seitenlogik:</b> {c.sideLogicText}</div>}
    {c.candidate && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>Vorgemerkt aus Referenzvideo. Nicht ausführbar, solange Bausteine fehlen. Der Generator nutzt es nicht.</div>}
    {v.comboStale && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.offen }}>Ablauf wurde nach deiner Freigabe geändert – bitte erneut prüfen.</div>}
    <LabSource src={c.source} />
    <div className="row" style={{ marginTop: 8 }}><Btn small kind={st === 'frei' ? 'primary' : undefined} onClick={() => setLib(['combo:' + c.id], 'frei', { v: c.v || 1 })}>✓ Ablauf freigeben</Btn><Btn small onClick={() => setLib(['combo:' + c.id], 'abgelehnt')}>✗ Ablehnen</Btn>{st !== 'offen' && <Btn small onClick={() => setLib(['combo:' + c.id], 'offen')}>Zurücksetzen</Btn>}</div>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Die Freigabe des Ablaufs gibt nicht die einzelnen Bewegungen, Varianten oder Übergänge frei. Diese werden in ihren Paketen bzw. unter ÜBERGÄNGE geprüft.</div>
  </div>;
}
// Sicherung und Übernahme fachlicher Prüfstände (03.12.): Export als Datei, Import mit Vorschau, Sicherung und Protokoll.
const labDownload = (obj, name) => { const b = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
const LAB_ACT = { neu: 'wird übernommen', gleich: 'bereits gleich', konflikt: 'Konflikt – nur auf Wunsch', veraltet: 'seit Prüfung geändert – bleibt offen', unbekannt: 'hier unbekannt – übersprungen' };
function labFromRecords(recs) { const out = { labReview: {}, labLibReview: {}, labEdgeReview: {}, breath: null };
  recs.forEach(r => { if (r.kind === 'setting') out.breath = r.entry; else out[{ move: 'labReview', variant: 'labReview', alias: 'labLibReview', combo: 'labLibReview', edge: 'labEdgeReview' }[r.kind]][r.key] = r.entry; }); return out; }
function LabTransfer({ state, update }) {
  const [plan, setPlan] = useState(null); const [take, setTake] = useState([]); const [msg, setMsg] = useState(''); const [last, setLast] = useState(null);
  const env = (typeof api !== 'undefined' && api.env) || 'lokal'; const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  const exp = () => { const f = LAB.exportReview(state, { env }); labDownload(f, 'joga-lab-freigaben-' + env + '-' + stamp() + '.json'); setMsg(f.count + ' Prüfstände exportiert (nur Freigaben, Korrekturen, Übergänge, Atemwerte – keine Ideen oder Produktionen).'); };
  const onFile = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { try { const p = LAB.planImport(JSON.parse(rd.result), state); if (p.error) { setMsg(p.error); setPlan(null); } else { setPlan(p); setTake([]); setMsg(''); } } catch (err) { setMsg('Datei nicht lesbar: ' + err.message); } }; rd.readAsText(f); e.target.value = ''; };
  const apply = () => {
    const n = (plan.counts.neu || 0) + take.length; if (!n) { setMsg('Nichts zu übernehmen.'); return; }
    if (!confirm(n + ' Prüfstände in diese Umgebung (' + env + ') übernehmen? Vorher wird eine Sicherung heruntergeladen und gespeichert. Bestehende Einträge werden nur bei ausdrücklich gewählten Konflikten ersetzt; gelöscht wird nichts.')) return;
    const backup = LAB.exportReview(state, { env, backup: true }); labDownload(backup, 'joga-lab-sicherung-' + env + '-' + stamp() + '.json');
    let log = null;
    update(s => { const r = LAB.applyImport(plan, s, take); log = r.log; return { ...r.state, labReviewBackups: [{ at: backup.exportedAt, file: backup }, ...(s.labReviewBackups || [])].slice(0, 3), labImportLog: [r.log, ...(s.labImportLog || [])].slice(0, 10) }; });
    setTimeout(() => setLast(log), 0); setPlan(null);
  };
  const restore = (b) => { if (!confirm('Prüfstände auf die Sicherung vom ' + b.at.slice(0, 16).replace('T', ' ') + ' zurücksetzen? Danach gesetzte Prüfstände gehen verloren.')) return;
    const c = labFromRecords(b.file.records); update(s => ({ ...s, labReview: c.labReview, labLibReview: c.labLibReview, labEdgeReview: c.labEdgeReview, labSettings: { ...(s.labSettings || {}), breath: c.breath || {} }, labImportLog: [{ at: new Date().toISOString(), restored: b.at }, ...(s.labImportLog || [])].slice(0, 10) })); setMsg('Sicherung wiederhergestellt.'); };
  const logs = state.labImportLog || [], backups = state.labReviewBackups || [];
  const L = (k) => (plan.items || []).filter(x => x.action === k);
  return <div data-lab-transfer style={{ marginTop: 8 }}>
    <div className="hint">Fachliche Prüfstände sichern und in eine andere Umgebung übernehmen. Umgebung hier: <b>{env}</b>. Übernommen wird nur, was seit der Prüfung fachlich unverändert ist; Konflikte nur auf ausdrücklichen Wunsch.</div>
    <div className="row wrap" style={{ marginTop: 6 }}><Btn small kind="primary" onClick={exp}>Freigaben exportieren</Btn>
      <label className="btn btn-sm" style={{ cursor: 'pointer' }}>Freigaben importieren …<input type="file" accept="application/json,.json" data-lab-import onChange={onFile} style={{ display: 'none' }} /></label></div>
    {msg && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>{msg}</div>}
    {plan && <div className="card slim" data-lab-plan style={{ marginTop: 8 }}>
      <b>Vorschau</b> <span className="meta">Export vom {String(plan.exportedAt || '').slice(0, 16).replace('T', ' ')} · Umgebung {plan.env || '?'}</span>
      <div style={{ fontSize: 13, marginTop: 4 }}>{Object.keys(LAB_ACT).map(k => <div key={k}>{plan.counts[k] || 0} · {LAB_ACT[k]}</div>)}</div>
      {L('konflikt').length > 0 && <div style={{ marginTop: 6 }}><b>Konflikte</b>{L('konflikt').map(x => <label key={x.key} style={{ display: 'block', fontSize: 13 }}><input type="checkbox" data-lab-take={x.key} checked={take.includes(x.key)} onChange={() => setTake(t => t.includes(x.key) ? t.filter(y => y !== x.key) : [...t, x.key])} /> {x.name}: {x.reason}</label>)}</div>}
      {L('veraltet').length > 0 && <div style={{ marginTop: 6, fontSize: 13 }}><b>Nicht übernommen (geändert)</b>{L('veraltet').map(x => <div key={x.key}>{x.name}: {x.reason}</div>)}</div>}
      {L('neu').length > 0 && <div style={{ marginTop: 6, fontSize: 13 }}><b>Wird übernommen</b><div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{L('neu').slice(0, 80).map(x => x.name + ' (' + (x.imp.status || 'Einstellung') + ')').join(' · ')}{L('neu').length > 80 ? ' …' : ''}</div></div>}
      <div className="row wrap" style={{ marginTop: 8 }}><Btn small kind="primary" onClick={apply}>Sichern und übernehmen ({(plan.counts.neu || 0) + take.length})</Btn><Btn small onClick={() => setPlan(null)}>Abbrechen</Btn></div>
    </div>}
    {last && <div className="card slim" data-lab-log style={{ marginTop: 8, fontSize: 13 }}><b>Ergebnis</b><div>übernommen: {last.applied.length} · Konflikte übernommen: {last.conflictsTaken.length} · Konflikte behalten: {last.conflictsKept.length} · geändert, offen geblieben: {last.stale.length} · unbekannt: {last.unknown.length} · schon gleich: {last.same}</div></div>}
    {logs.length > 0 && <div style={{ marginTop: 8 }}><b style={{ fontSize: 13 }}>Protokoll</b>{logs.map((l, i) => <div key={i} className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{String(l.at).slice(0, 16).replace('T', ' ')} · {l.restored ? 'Sicherung vom ' + String(l.restored).slice(0, 16).replace('T', ' ') + ' wiederhergestellt' : 'Import (Export ' + String(l.from || '').slice(0, 10) + ', ' + (l.env || '?') + '): ' + l.applied.length + ' übernommen, ' + l.conflictsTaken.length + ' Konflikte übernommen, ' + l.conflictsKept.length + ' behalten, ' + l.stale.length + ' geändert'}</div>)}</div>}
    {backups.length > 0 && <div style={{ marginTop: 8 }}><b style={{ fontSize: 13 }}>Sicherungen</b>{backups.map((b, i) => <div key={i} className="row" style={{ margin: '2px 0', gap: 6 }}><span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{b.at.slice(0, 16).replace('T', ' ')} · {b.file.count} Einträge</span><Btn small onClick={() => labDownload(b.file, 'joga-lab-sicherung-' + b.at.slice(0, 16).replace(/[:T]/g, '-') + '.json')}>Laden</Btn><Btn small onClick={() => restore(b)}>Wiederherstellen</Btn></div>)}</div>}
  </div>;
}
// Kompakte Übersicht eines Bündels (03.12.): je Bewegung und Variante nur Ausführung, abgeleitete Dosierung, Zustände, Besonderheiten.
function LabCompact({ moves, rv, setReview }) {
  const doseLine = (d) => Object.keys(LAB.FMT).filter(f => d && d[f]).map(f => LAB.FMT[f].replace('Daily ', '') + ' ' + labDose(d[f])).join(' · ') || '–';
  const states = (x) => LAB.stateName(x.state || x.pos) + (x.endState && x.endState !== x.state ? ' → ' + LAB.stateName(x.endState) : '');
  const flags = (m) => [m.reviewVia ? m.reviewVia + ' – Positionen, Belastung und Level weiterhin abgeleitet' : '', m.genLock, m.repLock, m.practical && !m.practicalOk ? m.practical : m.practicalOk ? 'praktisch geprüft' : '', m.cycleDerived ? 'Rückweg (abgeleitet): ' + m.cycleDerived.back + ' Offen: ' + m.cycleDerived.open : '', m.cycle ? 'Rückweg: ' + m.cycle.back : '', m.countDef, m.note, m.variantRequired ? 'Ausführbar nur über eine Variante' : ''].filter(Boolean);
  const Row = ({ k, name, desc, doses, x, fl, st }) => <div data-lab-row={k} style={{ borderTop: '1px solid var(--line)', padding: '6px 0' }}>
    <div className="row" style={{ margin: 0, justifyContent: 'space-between', gap: 6 }}><b style={{ fontSize: 14 }}>{name}</b><span className="meta" style={{ color: st === 'frei' ? 'var(--ok)' : st === 'korrektur' ? 'var(--warn)' : undefined }}>{st}</span></div>
    <div style={{ fontSize: 13 }}>{desc}</div>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Dosierung ({st === 'frei' ? 'bestätigt' : 'abgeleitet'}): {doseLine(doses)} · Zustand: {states(x)}{x.sideRef ? ' · Seite = ' + x.sideRef : ''}{x.count ? ' · Zählweise: ' + x.count : ''}</div>
    {fl.length > 0 && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, color: LAB_PROV_COL.abgeleitet }}>{fl.join(' · ')}</div>}
    <div className="row" style={{ marginTop: 2 }}><Btn small kind={st === 'frei' ? 'primary' : undefined} onClick={() => setReview(k, r => ({ ...r, status: 'frei', v: k.includes('#') ? 1 : (LAB.BY_ID[k] || {}).v || 1 }))}>✓</Btn>
      <Btn small onClick={() => { const n = prompt('Korrekturbedarf für „' + name + '“:', (rv[k] || {}).note || ''); if (n != null) setReview(k, r => ({ ...r, status: 'korrektur', note: n })); }}>Korrektur</Btn>
      {st !== 'offen' && <Btn small onClick={() => setReview(k, r => ({ ...r, status: 'offen' }))}>Zurücksetzen</Btn>}
      {x.practical && !(rv[k] || {}).practicalOk && <Btn small onClick={() => setReview(k, r => ({ ...r, practicalOk: true, practicalAt: todayISO() }))}>Praktisch geprüft</Btn>}</div>
  </div>;
  return <div data-lab-compact style={{ marginTop: 8 }}>
    <div className="hint">Kompakte Übersicht: nur Ausführung, abgeleitete Dosierung, Zustände und Besonderheiten. Varianten einzeln freigeben; die Freigabe einer Bewegung gibt keine Variante frei.</div>
    {moves.map(m => <div key={m.id}>
      {!m.variantRequired && <Row k={m.id} name={m.name} desc={m.desc} doses={m.doses} x={m} fl={flags(m)} st={m.review} />}
      {m.variantRequired && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><b style={{ fontSize: 14 }}>{m.name}</b><div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{flags(m).join(' · ')}</div></div>}
      {(m.variants || []).map(v => { const k = m.id + '#' + v.key, x = { ...m, ...v }; return <div key={k} style={{ paddingLeft: 10 }}><Row k={k} name={v.name + (v.src ? ' (' + v.src + ')' : '')} desc={v.desc} doses={v.doses || m.doses} x={x} fl={(LAB.reviewOf(k, rv) || {}).data ? ['Schriftlich freigegeben 03.12. (Ausführung, Dosierung)'] : []} st={(LAB.reviewOf(k, rv) || {}).status || 'offen'} /></div>; })}
    </div>)}
  </div>;
}
// Choreografie-Engine (P1-d, PR 1): Verwendungsstufen, Bausteine, Bewertung einer Folge. Ändert keine Daten, steuert noch nicht den Generator.
function LabEngineView({ state, update, gotoContent }) {
  const rv = { ...(state.labReview || {}), __edges: state.labEdgeReview || {} }, lr = state.labLibReview || {};
  const [fmt, setFmt] = useState('F'); const [pick, setPick] = useState(''); const [target, setTarget] = useState(45); const [show, setShow] = useState('');
  const sum = useMemo(() => LABE.tierSummary(rv), [state.labReview, state.labEdgeReview]);
  const bl = useMemo(() => LABE.blocks({ format: fmt, level: 3 }, rv, lr), [fmt, state.labReview, state.labLibReview]);
  const reasonsC = {}; sum.C.forEach(x => { const k = x.reasons[0].split(':')[0]; reasonsC[k] = (reasonsC[k] || 0) + 1; });
  const sources = [['', '– Folge wählen –']].concat(L_COMBO_OPTS()).concat((state.labIdeas || []).slice(0, 15).map(i => ['idea:' + i.id, 'Idee: ' + ((i.result || {}).title || i.id)]));
  const items = !pick ? null : pick.startsWith('idea:') ? (((state.labIdeas || []).find(i => 'idea:' + i.id === pick) || {}).result || {}).moves || [] : LAB.comboItems(LAB.BY_COMBO[pick]).items;
  const ev = items && items.length ? LABE.evaluate(items.map(x => ({ id: x.id, ...(x.variant ? { variant: x.variant } : {}), ...(x.side ? { side: x.side } : {}), ...(x.dose != null ? { dose: x.dose } : {}), ...(x.breaths ? { breaths: x.breaths } : {}), ...(x.phase ? { phase: x.phase } : {}), ...(x.via ? { via: x.via } : {}) })), { format: fmt, targetSec: +target || null }, rv, { referenceVariation: !pick.startsWith('idea:'), oneSided: !!(LAB.BY_COMBO[pick] || {}).oneSide }) : null;
  const pct = (x) => Math.round(x * 100) + ' %';
  return <div data-lab-engine style={{ marginTop: 8 }}>
    <LabPipeline state={state} update={update} gotoContent={gotoContent} />
    <div className="hint" style={{ marginTop: 10 }}>Engine-Kern (P1-d, PR 1). Noch ohne KI und ohne Einfluss auf den bestehenden Generator. Stufe A = fachlich bestätigt, B = quellenbasiert und technisch konsistent (nutzbar ohne Einzelfreigabe), C = offen oder gesperrt (wird nie generiert).</div>
    <div className="card slim" data-lab-tiers style={{ marginTop: 6 }}><b>Verwendungsstufen</b> (Bewegungen und Varianten): A {sum.A.length} · B {sum.B.length} · C {sum.C.length}
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Gründe für C: {Object.entries(reasonsC).map(([k, n]) => k + ' (' + n + ')').join(' · ')}</div>
      <div className="row wrap" style={{ marginTop: 4 }}>{['A', 'B', 'C'].map(t => <Tag key={t} on={show === t} onClick={() => setShow(show === t ? '' : t)}>Liste {t}</Tag>)}</div>
      {show && <div style={{ fontSize: 12, maxHeight: 260, overflow: 'auto', marginTop: 4 }}>{sum[show].map(x => <div key={x.key}>{x.name} – {x.reasons.join('; ')}</div>)}</div>}</div>
    <div className="row wrap" style={{ marginTop: 8 }}>{Object.keys(LABE.RULES).map(f => <Tag key={f} on={fmt === f} onClick={() => setFmt(f)}>{LABE.RULES[f].name}</Tag>)}</div>
    <div className="card slim" data-lab-blocks style={{ marginTop: 6 }}><b>Bausteine {LABE.RULES[fmt].name}</b>: {bl.moves.length} Bewegungen (A {bl.moves.filter(b => b.tier === 'A').length}, B {bl.moves.filter(b => b.tier === 'B').length}, davon dynamisch {bl.moves.filter(b => b.dynamic).length}) · {bl.seqs.length} Teilsequenzen aus {new Set(bl.seqs.map(b => b.combo)).size} Kombinationen</div>
    <div className="card slim" data-lab-eval style={{ marginTop: 6 }}><b>Folge bewerten</b>
      <div className="row wrap" style={{ marginTop: 4 }}><select data-lab-evalsrc value={pick} onChange={e => setPick(e.target.value)} style={{ maxWidth: '100%' }}>{sources.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <label className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Ziel <input type="number" value={target} onChange={e => setTarget(e.target.value)} style={{ width: 60 }} /> Sek.</label></div>
      {ev && <div style={{ fontSize: 13, marginTop: 6 }}>
        <div data-lab-valid style={{ color: ev.valid ? 'var(--ok)' : LAB_PROV_COL.offen }}><b>{ev.valid ? 'Technisch gültig' : 'Nicht gültig (harte Regel verletzt)'}</b></div>
        {ev.hard.map((h, i) => <div key={i} style={{ color: LAB_PROV_COL.offen }}>Harte Regel · {h.rule}: {h.text}</div>)}
        {ev.flags.map((f, i) => <div key={i} style={{ color: LAB_PROV_COL.abgeleitet }}>Richtwert · {f.text}{f.justified ? ' (begründet: ' + f.justified + ')' : ''}</div>)}
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Dynamisch {pct(ev.quality.dynShare)} · statische Haltungen {ev.quality.holds} (max. {ev.quality.maxHoldRun} am Stück) · Durchgangspositionen {ev.quality.passages} · Motive {ev.quality.motifs.join(', ') || '–'} · Familien {ev.quality.families} · Positionsschritte {ev.quality.posChanges} · Ebenen {ev.quality.planes.join(' → ')} · Trainingsdauer {Math.round(ev.quality.trainSec)} Sek. · Nähe zur Referenz: {pct(ev.quality.originality.share)} „{ev.quality.originality.name || '–'}“ · Stufen {ev.tiers.join('')}</div>
      </div>}
    </div>
  </div>;
}
const L_COMBO_OPTS = () => LAB.COMBOS.map(c => [c.id, 'Kombination: ' + c.name]);
// Ergebnis der automatisierten Konsistenzprüfung (ändert keine Daten)
function LabCheckList({ check }) {
  const RULE = { 'statisch-wdh': 'Statisch mit Wiederholungen', 'einweg-wdh': 'Wiederholungen ohne Rückbewegung', zaehlweise: 'Zählweise unklar', seitenbezug: 'Seitenangabe nicht eindeutig', zustand: 'Körperzustand', variante: 'Varianten', kombination: 'Kombinationen', 'wave-unload': 'Wave Unload' };
  const groups = {}; check.forEach(x => { (groups[x.rule] = groups[x.rule] || []).push(x); });
  return <div data-lab-check style={{ marginTop: 8 }}>
    <div className="hint">Automatische Prüfung der gesamten Bibliothek. Fehler widersprechen einer Regel; Hinweise sind fachlich zu klären. Es wird nichts automatisch geändert.</div>
    {!check.length && <div className="meta">Keine Auffälligkeiten.</div>}
    {Object.entries(groups).map(([r, xs]) => <div key={r} className="card slim" style={{ marginTop: 6 }}>
      <b>{RULE[r] || r} ({xs.length})</b>
      {xs.map((x, i) => <div key={i} style={{ fontSize: 13, marginTop: 2 }}><span style={{ color: x.level === 'fehler' ? LAB_PROV_COL.offen : LAB_PROV_COL.abgeleitet }}>{x.level}</span> · {x.name}: {x.text}</div>)}
    </div>)}
  </div>;
}
// GENERIEREN: Movement Engine als Haupteinstieg, bisheriger Generator als gekennzeichnete Rückfalloption (unverändert, inkl. Mini Statement)
function LabGenMain({ state, update, gotoContent, autoStart, onAutoStarted, openIdea, onContent }) {
  const [legacy, setLegacy] = useState(false);
  return <div data-lab-genmain>
    <div className="row wrap" style={{ marginTop: 8 }}><Tag on={!legacy} onClick={() => setLegacy(false)}>MOVEMENT ENGINE</Tag><Tag on={legacy} onClick={() => setLegacy(true)}>BISHERIGER GENERATOR (RÜCKFALL)</Tag></div>
    {legacy ? <><div className="hint" data-lab-legacy>Rückfalloption: der bisherige Generator mit allen Funktionen, unverändert. Mini Statements gibt es vorerst nur hier. Seine Ergebnisse erscheinen nicht in INSIGHTS.</div>
      <LabGenerate state={state} update={update} gotoContent={gotoContent} start={null} /></>
      : <LabPipeline state={state} update={update} gotoContent={gotoContent} main autoStart={autoStart} onAutoStarted={onAutoStarted} openIdea={openIdea} onContent={onContent} />}
  </div>;
}
function LabView({ state, update, onClose, gotoContent, start }) {
  const [sub, setSub] = useState(start === 'pruefen' ? 'pruefen' : start === 'ce-surprise' ? 'content' : 'gen');
  const [prio, setPrio] = useState(1);
  const [st, setSt] = useState('ungeprüft');
  const [q, setQ] = useState('');
  const [pkg, setPkg] = useState('');
  const [picked, setPicked] = useState([]);
  const [ideaOpen, setIdeaOpen] = useState(null);
  const [pendingStart, setPendingStart] = useState(start === 'surprise' ? 'komplett' : null); // wird beim ersten Start verbraucht
  // Content Engine: Surprise Me von HEUTE (einmalig) und Start aus einem Movement-Ergebnis
  const [ceStart, setCeStart] = useState(start === 'ce-surprise' ? 'komplett' : null); const [ceRun, setCeRun] = useState(null);
  const toContent = (runId) => { setCeRun(runId); setSub('content'); };
  // Laufindex nachtragen: abgeschlossene Läufe, die noch nicht im dauerhaften Index stehen (rein additiv)
  useEffect(() => { if (LABI.syncIndex(state.labRunIndex, state.labEngineRuns)) update(s => { const n = LABI.syncIndex(s.labRunIndex, s.labEngineRuns); return n ? { ...s, labRunIndex: n } : s; }); }, [(state.labEngineRuns || []).length]);
  const openIdea = (id) => { setIdeaOpen(id); setSub('ideen'); };
  const rv = state.labReview || {};
  const setLib = (keys, status, extra) => update(s => { const all = { ...(s.labLibReview || {}) }; keys.forEach(k => { all[k] = { status, at: todayISO(), ...(extra || {}) }; }); return { ...s, labLibReview: all }; });
  const br = { ...LAB.BREATH, ...((state.labSettings || {}).breath || {}) };
  const setBreath = (k, val) => update(s => ({ ...s, labSettings: { ...(s.labSettings || {}), breath: { ...((s.labSettings || {}).breath || {}), [k]: val } } }));
  const setReview = (id, fn) => update(s => { const all = { ...(s.labReview || {}) }; all[id] = { ...fn(all[id] || {}), at: todayISO() }; return { ...s, labReview: all }; });
  const all = LAB.MOVES.map(m => LAB.eff(m.id, rv));
  const count = (p) => { const l = all.filter(m => p === 0 || m.prio === p); return [l.filter(m => m.review === 'frei').length, l.length]; };
  const ql = q.trim().toLowerCase();
  const inPkg = (m) => pkg === 'K' ? (m.pkg === 'K' || !!m.patch) : pkg ? m.pkg === pkg : (prio === 0 || m.prio === prio);
  const cats = {}; all.forEach(m => { const c = labCat(m); cats[c] = (cats[c] || 0) + 1; });
  const list = all.filter(m => inPkg(m) && (st === 'alle' || labCat(m) === st) && (!ql || (m.name + ' ' + m.fam + ' ' + (m.pub || '') + ' ' + (m.jogaName || '') + ' ' + (m.aliases || []).join(' ')).toLowerCase().includes(ql)));
  // Gezielte Paketfreigabe: nur ausdrücklich ausgewählte, geprüfte Bewegungen. Fachlich offene sind nicht auswählbar.
  // Varianten, Übergänge und andere Bewegungen bleiben unberührt.
  const pick = (id) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const pickedMoves = all.filter(m => picked.includes(m.id) && labCat(m) !== 'fachlich offen' && !LAB.isOpen(m));
  const bulk = (arr) => { if (!arr.length) return;
    // Transparenz: welche Datensätze, welche Felder sind übernommen bzw. abgeleitet
    const detail = arr.slice(0, 25).map(m => '• ' + m.name + (Object.entries(m.prov).filter(([, v]) => v === 'abgeleitet').length ? ' – abgeleitet: ' + Object.entries(m.prov).filter(([, v]) => v === 'abgeleitet').map(([k]) => (LAB_FIELDS.find(f => f[0] === k) || [k, k])[1]).join(', ') : ' – nur übernommene Daten')).join('\n');
    if (!confirm(arr.length + ' Bewegungen freigeben. Freigegeben werden alle angezeigten Felder dieser Datensätze (Varianten und Übergänge NICHT):\n\n' + detail + (arr.length > 25 ? '\n… und ' + (arr.length - 25) + ' weitere' : ''))) return; update(s => { const r = { ...(s.labReview || {}) }; arr.forEach(m => { r[m.id] = { ...(r[m.id] || {}), status: 'frei', v: m.v || 1, at: todayISO(), via: 'Paket' }; }); return { ...s, labReview: r }; }); setPicked([]); };
  const check = LAB.libCheck();
  const [f1, n1] = count(1), [f2, n2] = count(2), [fa, na] = count(0);
  return (
    <section data-lab data-lab-sub={sub}>
      <header className="head"><Btn small onClick={onClose}>← Zurück</Btn><span className="meta">{fa} von {na} freigegeben</span></header>
      <h1 style={{ fontSize: 26, marginBottom: 0 }}>JOGA. LAB.</h1>
      <div className="hint" style={{ marginTop: 2 }}>Was drehen wir heute?</div>
      <div className="row wrap lab-nav" style={{ marginTop: 8 }}>
        <Tag on={sub === 'gen'} onClick={() => setSub('gen')}>GENERIEREN</Tag>
        <Tag on={sub === 'content'} onClick={() => setSub('content')}>CONTENT</Tag>
        <Tag on={sub === 'ideen'} onClick={() => setSub('ideen')}>MEINE IDEEN ({(state.labIdeas || []).length})</Tag>
        <Tag on={sub === 'pruefen'} onClick={() => setSub('pruefen')}>BEWEGUNGEN PRÜFEN</Tag>
        <Tag on={sub === 'trans'} onClick={() => setSub('trans')}>ÜBERGÄNGE ({Object.values(state.labEdgeReview || {}).filter(x => x.status === 'frei').length}/{Object.keys(LAB.EDGE_DIR).length})</Tag>
        <Tag on={sub === 'insights'} onClick={() => setSub('insights')}>INSIGHTS</Tag>
        <Tag on={sub === 'kosten'} onClick={() => setSub('kosten')}>KOSTEN</Tag>
      </div>
      {sub === 'gen' && <LabGenMain state={state} update={update} gotoContent={gotoContent} autoStart={pendingStart} onAutoStarted={() => setPendingStart(null)} openIdea={openIdea} onContent={toContent} />}
      {sub === 'content' && <CeView key={ceRun || 'ce'} state={state} update={update} autoStart={ceStart} onAutoStarted={() => setCeStart(null)} initialRun={ceRun} />}
      {sub === 'ideen' && <LabIdeas key={ideaOpen || 'list'} state={state} update={update} gotoContent={gotoContent} initial={ideaOpen} />}
      {sub === 'insights' && <LabInsights state={state} update={update} />}
      {sub === 'kosten' && <LabCosts state={state} />}
      {sub === 'trans' && <LabTransitionTest state={state} update={update} />}
      {sub === 'pruefen' && <>
        <div className="sheet" style={{ padding: 10 }}>
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>
            <span style={{ color: LAB_PROV_COL.übernommen }}>■</span> übernommen oder bestätigt · <span style={{ color: LAB_PROV_COL.abgeleitet }}>■</span> von Claude abgeleitet · <span style={{ color: LAB_PROV_COL.offen }}>■</span> offene Annahme. Feld antippen zum Korrigieren.
          </div>
          <div className="meta" style={{ marginTop: 6 }} data-lab-progress>Prio 1: {f1}/{n1} · Prio 2: {f2}/{n2}</div>
          <div className="row wrap" style={{ marginTop: 6 }} data-lab-pkgs>{[['', 'BESTAND'], ['A', 'BÜNDEL A – VERBINDUNGEN & WELLEN'], ['B', 'BÜNDEL B – STEHENDE FLOWS'], ['K', 'GEÄNDERT 02./03.12.'], ['P1', 'P1 TERMINOLOGIE'], ['P2', 'P2 VINYASA-BAUSTEINE'], ['P3', 'P3 SONNENGRÜSSE'], ['REF', 'VORGEMERKT'], ['CHK', 'KONSISTENZ (' + check.length + ')'], ['ENG', 'ENGINE'], ['TX', 'FREIGABEN SICHERN']].map(([p, l]) => <Tag key={p} on={pkg === p} onClick={() => setPkg(p)}>{l}</Tag>)}</div>
          <div className="row wrap" data-lab-breath style={{ marginTop: 6, alignItems: 'center', gap: 6 }}><span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Atemzyklus (Planungswert, Sek.):</span>
            {['dynamisch', 'normal', 'ruhig'].map(k => <label key={k} className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{k} <input type="number" min="2" max="15" value={br[k]} onChange={e => setBreath(k, Number(e.target.value) || LAB.BREATH[k])} style={{ width: 48 }} /></label>)}
            <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Standard: normal = {br.normal} Sek. je Atemzug (Ein + Aus), Ein- oder Ausatmung allein = {String(br.normal / 2).replace('.', ',')} Sek. Nur Rechenwert, kein Atemtempo.</span></div>
          {!pkg && <div className="row wrap" style={{ marginTop: 6 }}>{[[1, 'PRIO 1'], [2, 'PRIO 2'], [3, 'PRIO 3'], [0, 'ALLE']].map(([p, l]) => <Tag key={p} on={prio === p} onClick={() => setPrio(p)}>{l}</Tag>)}</div>}
          <div className="row wrap" data-lab-cats>{[['ungeprüft', 'UNGEPRÜFT'], ['korrektur', 'KORREKTURBEDARF'], ['fachlich offen', 'FACHLICH OFFEN'], ['frei', 'FREIGEGEBEN'], ['abgelehnt', 'ABGELEHNT'], ['alle', 'ALLE']].map(([p, l]) => <Tag key={p} on={st === p} onClick={() => setSt(p)}>{l}{p !== 'alle' ? ' (' + (cats[p] || 0) + ')' : ''}</Tag>)}</div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Suchen: Name, Familie …" style={{ marginTop: 6 }} />
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>Paketfreigabe: Kästchen bei den Bewegungen ankreuzen, die du fachlich geprüft hast. Fachlich offene Bewegungen bleiben offen und blockieren nichts. Varianten werden einzeln freigegeben.</div>
          <div className="row wrap" style={{ marginTop: 6 }} data-lab-package>
            <Btn small kind="primary" onClick={() => bulk(pickedMoves)}>Auswahl freigeben ({pickedMoves.length})</Btn>
            {picked.length > 0 && <Btn small onClick={() => setPicked([])}>Auswahl leeren</Btn>}
          </div>
        </div>
        {pkg === 'P1' && <LabAliasList state={state} setLib={setLib} />}
        {pkg === 'CHK' && <LabCheckList check={check} />}
        {pkg === 'TX' && <LabTransfer state={state} update={update} />}
        {pkg === 'ENG' && <LabEngineView state={state} update={update} gotoContent={gotoContent} />}
        {(pkg === 'A' || pkg === 'B') && <>{(() => { const pack = LAB.COMBOS.filter(c => c.pack && c.pack[0] === pkg); if (!pack.length) return null; const done = pack.every(c => (LAB.reviewOf('combo:' + c.id, state.labLibReview) || {}).status === 'frei');
            return <div className="card slim" data-lab-pack style={{ marginTop: 8 }}><b>Freigabepaket: {pack.length} bestätigte Kombinationen</b><div style={{ fontSize: 13 }}>{pack.map(c => c.name).join(' · ')}</div>
              <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Gibt nur die Abläufe frei, nicht die darin neuen Einzelbewegungen.</div>
              <Btn small kind="primary" onClick={() => { if (!confirm('Abläufe freigeben?\n\n' + pack.map(c => '• ' + c.name + ' (Version ' + (c.v || 1) + ')').join('\n'))) return; update(s => { const all = { ...(s.labLibReview || {}) }; pack.forEach(c => { all['combo:' + c.id] = { status: 'frei', v: c.v || 1, at: todayISO(), via: 'Paket ' + c.pack }; }); return { ...s, labLibReview: all }; }); }}>{done ? 'Paket ist freigegeben' : 'Paket freigeben'}</Btn></div>; })()}
          <LabCompact moves={list} rv={rv} setReview={setReview} /></>}
        {pkg !== 'P1' && pkg !== 'P3' && pkg !== 'REF' && pkg !== 'CHK' && pkg !== 'TX' && pkg !== 'ENG' && pkg !== 'A' && pkg !== 'B' && <><div className="meta" style={{ marginTop: 8 }}>{list.length} Bewegungen</div>
        {list.slice(0, 60).map(m => <LabMoveCard key={m.id} m={m} setReview={setReview} rv={rv} picked={picked.includes(m.id)} onPick={pick} />)}</>}
        {(pkg === 'P2' || pkg === 'P3' || pkg === 'REF' || pkg === 'K' || pkg === 'A' || pkg === 'B') && <><div className="meta" style={{ marginTop: 10 }}>Kombinationen ({pkg})</div>{LAB.COMBOS.filter(c => pkg === 'K' ? (c.v || 1) > 1 : c.pkg === pkg).map(c => <LabComboCard key={c.id} c={c} state={state} setLib={setLib} />)}</>}
        {list.length > 60 && <div className="hint">Die ersten 60 von {list.length}. Suche oder Filter nutzen.</div>}
      </>}
    </section>
  );
}
