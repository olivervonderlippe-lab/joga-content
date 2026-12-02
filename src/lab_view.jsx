// JOGA LAB – Ansicht. Schritt 1: Prüfliste der Bewegungsdaten und Übergangstest. Der Generator kommt im nächsten Schritt dazu.
const LAB_PROV_COL = { bestätigt: '#3a9d5d', übernommen: '#3a9d5d', abgeleitet: '#c9a227', offen: '#d0502f' };
const LAB_ART = { dyn: 'Wiederholungen', hold: 'gehalten', flow: 'fließend (Zeit)' };
const LAB_SIDE = { bi: 'beidseitig', js: 'je Seite', alt: 'abwechselnd' };
const LAB_FMT = { F: 'Mini Flow', M: 'Daily Moves', S: 'Daily Stretch' };
const LAB_AREA = { h: 'Hand', k: 'Knie', s: 'Schulter', r: 'Rücken' };
const LAB_STATUS_COL = { erlaubt: '#3a9d5d', 'mit Zwischenschritt': '#3a9d5d', prüfbedürftig: '#c9a227', 'nicht zulässig': '#d0502f' };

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

function LabMoveCard({ m, setReview }) {
  const [edit, setEdit] = useState(null);
  const [more, setMore] = useState(false);
  const srcLabel = m.src.split(',').map(s => s.startsWith('fb:') ? 'Flow Builder' : s.startsWith('yin:') ? 'Journeys Yin' : s === 'ref001' ? 'Referenz 001' : s).filter((x, i, a) => a.indexOf(x) === i).join(' + ');
  const border = m.review === 'frei' ? '#3a9d5d' : m.review === 'abgelehnt' ? '#d0502f' : undefined;
  return (
    <div data-lab-move={m.id} className="card slim" style={{ marginTop: 8, borderColor: border, opacity: m.review === 'abgelehnt' ? 0.6 : 1 }}>
      <div className="row between" style={{ margin: 0, alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="hook">{m.name}</div>
          <div className="meta">{m.fam} · {srcLabel} · Prio {m.prio}{m.review === 'frei' ? ' · freigegeben' : m.review === 'abgelehnt' ? ' · abgelehnt' : ''}{m.v > 1 && m.review === 'offen' ? ' · überarbeitet' : ''}</div>
        </div>
      </div>
      <div className="row wrap" style={{ margin: '6px 0 0', gap: 5 }}>
        {LAB_FIELDS.filter(([k]) => labFieldShown(m, k)).map(([k, l]) => <button key={k} data-lab-field={k} onClick={() => setEdit(edit === k ? null : k)} style={{ fontSize: 11.5, padding: '3px 7px', borderRadius: 6, background: 'var(--panel2)', color: 'var(--text)', border: '1px solid ' + LAB_PROV_COL[(k === 'count' && m.count === 'offen') ? 'offen' : (m.prov[k] || 'abgeleitet')], cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ color: 'var(--muted)' }}>{l}: </span>{labFieldText(m, k)}</button>)}
      </div>
      {edit && <LabFieldEdit m={m} k={edit} onCancel={() => setEdit(null)} onSave={v => { setReview(m.id, r => ({ ...r, fields: { ...(r.fields || {}), [edit]: v } })); setEdit(null); }} />}
      {(m.note || m.desc || (m.cues || []).length > 0) && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6, cursor: 'pointer' }} onClick={() => setMore(!more)}>
        {m.note && m.note !== m.desc ? <span style={{ color: 'var(--text)' }}>{m.note} </span> : null}{more ? <>{m.desc && <div>{m.desc}</div>}{(m.cues || []).map((c, i) => <div key={i}>– {c}</div>)}</> : (m.desc || (m.cues || []).length) ? <span style={{ color: 'var(--accent)' }}>Beschreibung ›</span> : null}
      </div>}
      <div className="row" style={{ marginTop: 8 }}>
        <Btn small kind={m.review === 'frei' ? 'primary' : undefined} onClick={() => setReview(m.id, r => ({ ...r, status: 'frei', v: m.v || 1 }))}>✓ Freigeben</Btn>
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
  const [txt, setTxt] = useState(e.text), [q, setQ] = useState(e.q);
  const col = e.review === 'frei' ? '#5a9e5a' : e.review === 'abgelehnt' ? '#d0502f' : undefined;
  return <div className="card slim" data-lab-edge={e.key} style={{ marginTop: 6, borderColor: col }}>
    <div className="row between" style={{ margin: 0, alignItems: 'center' }}>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{e.review === 'offen' && <input type="checkbox" checked={picked} onChange={() => pick(e.key)} style={{ width: 18, height: 18 }} />}<b>{LAB.POS[e.from]} → {LAB.POS[e.to]}</b></label>
      <span className="meta">{e.origin === 'neu' ? 'NEU · ' : ''}{LAB_Q[e.q]} · {e.review}</span>
    </div>
    {!edit ? <div style={{ fontSize: 14, marginTop: 2 }}>{e.text}</div> : <div>
      <textarea rows={2} value={txt} onChange={x => setTxt(x.target.value)} />
      <div className="row wrap" style={{ margin: '4px 0' }}>{[1, 2, 3].map(k => <Tag key={k} on={q === k} onClick={() => setQ(k)}>{LAB_Q[k]}</Tag>)}</div>
      <div className="row"><Btn small kind="primary" onClick={() => { setEdge(e.key, r => ({ ...r, text: txt.trim() || undefined, q, status: 'frei' })); setEdit(false); }}>Korrigiert freigeben</Btn><Btn small onClick={() => setEdit(false)}>Abbrechen</Btn></div>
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
      <div className="row wrap" style={{ margin: '6px 0' }}>{['offen', 'frei', 'abgelehnt', 'alle'].map(x => <Tag key={x} on={st === x} onClick={() => setSt(x)}>{x}</Tag>)}<span style={{ width: 8 }} />{[['alle', 'alle'], ['neu', 'neu'], ['v1', 'bisher']].map(([k, l]) => <Tag key={k} on={orig === k} onClick={() => setOrig(k)}>{l}</Tag>)}</div>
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

function LabView({ state, update, onClose, gotoContent, start }) {
  const [sub, setSub] = useState(start === 'pruefen' ? 'pruefen' : 'gen');
  const [prio, setPrio] = useState(1);
  const [st, setSt] = useState('offen');
  const [q, setQ] = useState('');
  const rv = state.labReview || {};
  const setReview = (id, fn) => update(s => { const all = { ...(s.labReview || {}) }; all[id] = { ...fn(all[id] || {}), at: todayISO() }; return { ...s, labReview: all }; });
  const all = LAB.MOVES.map(m => LAB.eff(m.id, rv));
  const count = (p) => { const l = all.filter(m => p === 0 || m.prio === p); return [l.filter(m => m.review === 'frei').length, l.length]; };
  const ql = q.trim().toLowerCase();
  const list = all.filter(m => (prio === 0 || m.prio === prio) && (st === 'alle' || m.review === st) && (!ql || (m.name + ' ' + m.fam + ' ' + (m.pub || '')).toLowerCase().includes(ql)));
  const clean = list.filter(m => m.review === 'offen' && !LAB.isOpen(m) && !Object.values(m.prov).includes('abgeleitet'));
  const cleanDerived = list.filter(m => m.review === 'offen' && !LAB.isOpen(m));
  const bulk = (arr) => { if (!arr.length || !confirm(arr.length + ' Bewegungen freigeben?')) return; update(s => { const r = { ...(s.labReview || {}) }; arr.forEach(m => { r[m.id] = { ...(r[m.id] || {}), status: 'frei', v: m.v || 1, at: todayISO() }; }); return { ...s, labReview: r }; }); };
  const [f1, n1] = count(1), [f2, n2] = count(2), [fa, na] = count(0);
  return (
    <section data-lab>
      <header className="head"><Btn small onClick={onClose}>← Zurück</Btn><span className="meta">{fa} von {na} freigegeben</span></header>
      <h1 style={{ fontSize: 26, marginBottom: 0 }}>JOGA. LAB.</h1>
      <div className="hint" style={{ marginTop: 2 }}>Was drehen wir heute?</div>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <Tag on={sub === 'gen'} onClick={() => setSub('gen')}>GENERIEREN</Tag>
        <Tag on={sub === 'ideen'} onClick={() => setSub('ideen')}>MEINE IDEEN ({(state.labIdeas || []).length})</Tag>
        <Tag on={sub === 'pruefen'} onClick={() => setSub('pruefen')}>BEWEGUNGEN PRÜFEN</Tag>
        <Tag on={sub === 'trans'} onClick={() => setSub('trans')}>ÜBERGÄNGE ({Object.values(state.labEdgeReview || {}).filter(x => x.status === 'frei').length}/{Object.keys(LAB.EDGE_DIR).length})</Tag>
        <Tag on={sub === 'kosten'} onClick={() => setSub('kosten')}>KOSTEN</Tag>
      </div>
      {sub === 'gen' && <LabGenerate state={state} update={update} gotoContent={gotoContent} start={start} />}
      {sub === 'ideen' && <LabIdeas state={state} update={update} gotoContent={gotoContent} />}
      {sub === 'kosten' && <LabCosts state={state} />}
      {sub === 'trans' && <LabTransitionTest state={state} update={update} />}
      {sub === 'pruefen' && <>
        <div className="sheet" style={{ padding: 10 }}>
          <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>
            <span style={{ color: LAB_PROV_COL.übernommen }}>■</span> übernommen oder bestätigt · <span style={{ color: LAB_PROV_COL.abgeleitet }}>■</span> von Claude abgeleitet · <span style={{ color: LAB_PROV_COL.offen }}>■</span> offene Annahme. Feld antippen zum Korrigieren.
          </div>
          <div className="meta" style={{ marginTop: 6 }} data-lab-progress>Prio 1: {f1}/{n1} · Prio 2: {f2}/{n2}</div>
          <div className="row wrap" style={{ marginTop: 6 }}>{[[1, 'PRIO 1'], [2, 'PRIO 2'], [3, 'PRIO 3'], [0, 'ALLE']].map(([p, l]) => <Tag key={p} on={prio === p} onClick={() => setPrio(p)}>{l}</Tag>)}</div>
          <div className="row wrap">{[['offen', 'OFFEN'], ['frei', 'FREIGEGEBEN'], ['abgelehnt', 'ABGELEHNT'], ['alle', 'ALLE']].map(([p, l]) => <Tag key={p} on={st === p} onClick={() => setSt(p)}>{l}</Tag>)}</div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Suchen: Name, Familie …" style={{ marginTop: 6 }} />
          <div className="row wrap" style={{ marginTop: 8 }}>
            {clean.length > 0 && <Btn small kind="primary" onClick={() => bulk(clean)}>Alle grünen freigeben ({clean.length})</Btn>}
            {cleanDerived.length > 0 && <Btn small onClick={() => bulk(cleanDerived)}>Alle ohne rote Punkte freigeben ({cleanDerived.length})</Btn>}
          </div>
        </div>
        <div className="meta" style={{ marginTop: 8 }}>{list.length} Bewegungen</div>
        {list.slice(0, 60).map(m => <LabMoveCard key={m.id} m={m} setReview={setReview} />)}
        {list.length > 60 && <div className="hint">Die ersten 60 von {list.length}. Suche oder Filter nutzen.</div>}
      </>}
    </section>
  );
}
