/* ---- Bibliothek → Mini-Routinen: zehn Bewegungsroutinen im Stehen (nur lesen, Daten in mini_routines.js) ---- */
function MiniRoutinen() {
  const [open, setOpen] = useState(null);
  const [goal, setGoal] = useState('Alle');
  const list = MINI.ROUTINES.filter(r => goal === 'Alle' || r.goal === goal);
  return (
    <section data-mini>
      <header className="head"><h1>Mini-Routinen</h1></header>
      <p className="hint">{MINI.SERIES} · {MINI.CLAIM} Zehn Routinen mit je fünf Bewegungen. Serien- und Routinennamen sind Arbeitsnamen. Stand: Grundgerüste, noch nicht als durchchoreografierte Flows ausgearbeitet.</p>
      <details className="sheet" data-mini-rules>
        <summary>Prinzipien für alle zehn Routinen</summary>
        <ul>{MINI.PRINCIPLES.map(p => <li key={p}>{p}</li>)}</ul>
        <p className="hint">{MINI.SAFETY}</p>
      </details>
      <div className="row wrap">{['Alle', ...MINI.ROUTINES.map(r => r.goal)].map(g => <Tag key={g} on={goal === g} onClick={() => setGoal(g)}>{g}</Tag>)}</div>
      <ul className="list">
        {list.map(r => (
          <li key={r.id} data-mini-routine={r.id} className="card slim" onClick={() => setOpen(open === r.id ? null : r.id)}>
            <div className="hook">{String(r.nr).padStart(2, '0')} · {r.name}</div>
            <div className="meta">{r.focus} · {MINI.minLabel(r)}</div>
            {open === r.id && (
              <div onClick={e => e.stopPropagation()}>
                {r.intro && <div className="notes">{r.intro}</div>}
                <ol className="notes-list" style={{ listStyle: 'none' }}>
                  {r.moves.map(m => <li key={m.n} style={{ display: 'block' }}><b>{m.n} – {m.title}</b><div className="meta">{m.text}</div></li>)}
                </ol>
                <div className="notes">Dauer: {r.dur}</div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="hint">Content-Varianten je Routine: {MINI.FORMATS.map(f => f.name + ' (' + f.dur + ')').join(' · ')}.</p>
    </section>
  );
}
