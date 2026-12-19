/* ---- Bibliothek → DAILY MOVES: Serie mit Seriennummer, Drehskript und Produktionsstatus (Daten in daily_moves.js, Status im App-Zustand: dailyMoves) ---- */
function DailyMoves({ state, update }) {
  const dm = DM.normalizeState(state.dailyMoves);
  const [open, setOpen] = useState(null);
  const [group, setGroup] = useState('Alle');
  const [stat, setStat] = useState('Alle');
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(null);
  const rows = DM.all(dm);
  const c = DM.counts(dm);
  const list = rows.filter(r => (group === 'Alle' || r.group === group) && (stat === 'Alle' || DM.statusOf(dm, r.id).s === stat)
    && (!q || (r.name + ' ' + r.nr + ' ' + DM.nr3(r.nr) + ' ' + r.moves.map(m => m.title).join(' ')).toLowerCase().includes(q.toLowerCase())));
  const setStatus = (id, s) => update(st => ({ ...st, dailyMoves: DM.setStatus(st.dailyMoves, id, s, todayISO()) }));
  const copy = async (r) => {
    const text = DM.scriptText(r);
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) { /* Kopieren nicht möglich */ } ta.remove(); }
    setCopied(r.id); setTimeout(() => setCopied(x => x === r.id ? null : x), 2000);
  };
  return (
    <section data-daily>
      <header className="head"><h1>{DM.SERIES}</h1></header>
      <p className="hint">{DM.SUB} Absender {DM.SENDER} · Welt {DM.WORLD}. {rows.length} Routinen mit je fünf Bewegungen, fortlaufend nummeriert. Anleitungen, Hooks, Drehskripte und Captions sind Entwürfe zur Prüfung, die Bewegungen sind noch keine durchchoreografierten Flows.</p>
      <p className="meta" data-daily-counts>Offen {c.Offen} · Gedreht {c.Gedreht} · Veröffentlicht {c['Veröffentlicht']}</p>
      <input className="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Suchen (Name, Nummer, Bewegung)" aria-label="Routinen suchen" />
      <div className="row wrap" data-daily-groups>{['Alle', ...DM.groupsOf(dm)].map(g => <Tag key={g} on={group === g} onClick={() => setGroup(g)}>{g}</Tag>)}</div>
      <div className="row wrap dim" data-daily-status>{['Alle', ...DM.STATUS].map(s => <Tag key={s} on={stat === s} onClick={() => setStat(s)}>{s === 'Alle' ? 'Alle Status' : s}</Tag>)}</div>
      <ul className="list">
        {list.map(r => {
          const st = DM.statusOf(dm, r.id), isOpen = open === r.id;
          return (
            <li key={r.id} data-daily-routine={r.id} className={'dm-card' + (isOpen ? ' open' : '')}>
              <button type="button" className="dm-top" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
                <span>
                  <span className="hook">{DM.SERIES} {DM.nr3(r.nr)} · {r.name}</span>
                  <span className="meta" style={{ display: 'block' }}>{r.group} · {r.pos} · {r.moves.length} Bewegungen · {DM.mmss(DM.fullSec(r))} Min.</span>
                </span>
                <span className={'dm-badge s-' + st.s} data-daily-badge>{st.s}</span>
              </button>
              {isOpen && (
                <div className="dm-body">
                  <div className="row wrap" data-daily-setstatus>
                    {DM.STATUS.map(s => <Tag key={s} on={st.s === s} onClick={() => setStatus(r.id, s)}>{s}</Tag>)}
                    {st.at && <span className="meta">seit {fmtD(st.at)}</span>}
                  </div>
                  <h3>Drehskript</h3>
                  <p className="meta">Format: {DM.FORMAT}</p>
                  <p>Bild: {r.setup}</p>
                  <h3>Reel-Schema ({DM.reelSec(r)} Sek., für alle Routinen gleich)</h3>
                  <ul className="dm-steps">
                    {DM.reelPlan(r).map(x => <li key={x.fenster}><b>{x.fenster}</b> {x.titel}<div>{x.text}</div></li>)}
                  </ul>
                  <h3>Full Follow Along ({DM.mmss(DM.fullSec(r))} Min., optional zweiter Durchgang: {DM.mmss(DM.fullSec(r) * 2)} Min.)</h3>
                  <ol className="dm-steps">
                    {r.moves.map(m => <li key={m.n}><b>{m.n}. {m.title}</b> <span className="meta">({DM.mmss((m.n - 1) * m.sec)}–{DM.mmss(m.n * m.sec)})</span><div>Einblendung: „{m.ein}“{m.wechsel && <> · {DM.wechselText(m)}</>}</div><div>{m.how}</div>{m.easier && <div className="meta">Leichter: {m.easier}</div>}</li>)}
                  </ol>
                  <p className="meta">Jede Bewegung läuft 60 Sekunden und wird in dieser Zeit wiederholt. Zeitangaben in der Anleitung sind Teile dieser 60 Sekunden. Positionswechsel gehören zu den 60 Sekunden, es gibt keine zusätzlichen Übergangszeiten.</p>
                  <p><b>Endcard (einheitlich):</b></p>
                  <div className="dm-caption">{r.end}</div>
                  {r.note && <p><b>Hinweis:</b> {r.note}</p>}
                  <p className="hint">{DM.SAFETY}</p>
                  <h3>Caption (Entwurf)</h3>
                  <div className="dm-caption">{r.caption}</div>
                  <div className="row end"><Btn small onClick={() => copy(r)}>{copied === r.id ? 'Kopiert' : 'Skript kopieren'}</Btn></div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="empty">Keine Routine für diese Auswahl.</p>}
    </section>
  );
}
