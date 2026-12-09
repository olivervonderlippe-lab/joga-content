// JOGA LAB – INSIGHTS: Kennzahlen, Wochenansicht, Läufe mit Bewertung, Export. Liest nur; Bewertungen nur über LpFeedback.
const liPct = (r) => LABI.pctTxt(r);
const liCt = (x) => x == null ? '–' : (x * 100).toFixed(1).replace('.', ',') + ' Ct.';
const liUsd = (x) => x == null ? '–' : x.toFixed(2).replace('.', ',') + ' $';
const liSec = (ms) => ms == null ? '–' : Math.round(ms / 1000) + ' Sek.';
function LiRow({ label, children, hint }) {
  return <div style={{ fontSize: 13, marginTop: 4 }}><b>{label}:</b> {children}{hint && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}> · {hint}</span>}</div>;
}
function LiMetrics({ m }) {
  const c = LABI.CREATIVE, p = LABI.PRACTICAL;
  return <div data-li-metrics>
    {m.small && <div className="warn" data-li-small>Nur {m.n} Läufe. Bei so kleinen Fallzahlen sind Quoten Einzelfälle, keine belastbaren Trends.</div>}
    <div className="sheet" style={{ padding: 10 }}><h2 style={{ marginTop: 0 }}>Technik</h2>
      <LiRow label="Generierungen">{m.n}</LiRow>
      <LiRow label="Technische Erfolgsquote" hint="gültig, inkl. Zielzeit verfehlt">{liPct(m.technical)}</LiRow>
      <LiRow label="Abgebrochen">{liPct(m.aborted)}</LiRow>
      <LiRow label="Einhaltung der Zielzeit" hint={m.inTime.baseLabel}>{liPct(m.inTime)}</LiRow>
      <LiRow label="Gültig, Zielzeit verfehlt" hint={m.validTimeMissed.baseLabel}>{liPct(m.validTimeMissed)}</LiRow>
      <LiRow label="Laufzeit" hint={m.runtime.n + ' Läufe mit Zeitangabe'}>Ø {liSec(m.runtime.avg)} · Median {liSec(m.runtime.median)}</LiRow>
      <LiRow label="API-Kosten" hint={m.cost.n + ' Läufe mit Kostenangabe' + (m.cost.unknown ? ', bei ' + m.cost.unknown + ' unvollständig gemeldet' : '')}>gesamt {liUsd(m.cost.total)} · je Generierung {liCt(m.cost.perRun)}</LiRow>
      <LiRow label="Review-Abbrüche" hint={m.reviewErrors.baseLabel}>{liPct(m.reviewErrors)}</LiRow>
      <LiRow label="Zweiter Sequenz-Versuch" hint={m.secondTry.baseLabel}>{liPct(m.secondTry)}</LiRow>
      <LiRow label="Revision ausgelöst" hint={m.revision.baseLabel}>{liPct(m.revision)}</LiRow>
      <LiRow label="Revision übernommen" hint={m.revisionPicked.baseLabel}>{liPct(m.revisionPicked)}</LiRow>
      <LiRow label="Mehrwert der Revisionen" hint="KI-Note Revision minus Entwurf, nur übernommene Revisionen">{m.revisionGain.n ? '+' + m.revisionGain.avg.toFixed(2).replace('.', ',') + ' Punkte (' + m.revisionGain.n + ' Fälle)' : '– (0 Fälle)'}</LiRow>
    </div>
    <div className="sheet" style={{ padding: 10 }}><h2 style={{ marginTop: 0 }}>Deine Bewertung</h2>
      <LiRow label="Bewertungsquote" hint={'unbewertet: ' + m.unrated + ', zählt nicht negativ'}>{liPct(m.ratedCreative)}</LiRow>
      <LiRow label="Kreative Brauchbarkeit" hint="Überzeugend oder Gut, Basis: alle kreativ bewerteten Läufe">{liPct(m.creativeUsable)}</LiRow>
      <div style={{ fontSize: 12, marginTop: 2 }}>{c.map(([k, l]) => l + ' ' + m.creativeDist[k]).join(' · ')}</div>
      <LiRow label="Praktisch ausprobiert">{liPct(m.practicalTried)}</LiRow>
      <LiRow label="Praktische Brauchbarkeit" hint="sehr gut oder mit Anpassungen, Basis: ausprobierte Läufe">{liPct(m.practicalWorks)}</LiRow>
      <LiRow label="… davon unverändert ausprobiert">{liPct(m.practicalWorksOriginal)}</LiRow>
      <LiRow label="… davon in angepasster Fassung">{liPct(m.practicalWorksAdapted)}</LiRow>
      <div style={{ fontSize: 12, marginTop: 2 }}>{p.map(([k, l]) => l + ' ' + m.practicalDist[k]).join(' · ')}</div>
      <LiRow label="Häufigste Kritikpunkte">{m.critique.length ? m.critique.map(x => x.label + ' ' + x.n + '×' + (x.recurring ? ' ●' : '')).join(' · ') : '–'}</LiRow>
      {m.critique.some(x => x.recurring) && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>● wiederkehrend (mindestens 3 Fälle)</div>}
    </div>
    <div className="sheet" style={{ padding: 10 }}><h2 style={{ marginTop: 0 }}>Produktion</h2>
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Basis: eindeutige Läufe, nicht die Zahl der daraus entstandenen Pieces oder Varianten. Junge Läufe hatten noch keine Zeit; daher zusätzlich die reife Basis.</div>
      <LiRow label="Speicherquote">{liPct(m.saved)}</LiRow>
      <LiRow label="Auswahlquote (in Produktion)">{liPct(m.selected)}</LiRow><LiRow label="… reife Basis" hint={m.selectedMature.baseLabel}>{liPct(m.selectedMature)}</LiRow>
      <LiRow label="Produktionsquote">{liPct(m.produced)}</LiRow><LiRow label="… reife Basis" hint={m.producedMature.baseLabel}>{liPct(m.producedMature)}</LiRow>
      <LiRow label="Veröffentlichungsquote">{liPct(m.published)}</LiRow><LiRow label="… reife Basis" hint={m.publishedMature.baseLabel}>{liPct(m.publishedMature)}</LiRow>
      <LiRow label="Verworfen">{liPct(m.discarded)}</LiRow>
    </div>
  </div>;
}
function LiTimeline({ rs }) {
  const t = LABI.timeline(rs);
  if (!t.length) return null;
  return <div className="sheet" style={{ padding: 10 }} data-li-timeline><h2 style={{ marginTop: 0 }}>Entwicklung je Woche</h2>
    {t.map(w => <div key={w.week} style={{ fontSize: 13, marginTop: 3 }}><b>ab {w.week.slice(8, 10)}.{w.week.slice(5, 7)}.</b> · {w.n} Läufe · gültig {liPct(w.technical)} · kreativ brauchbar {liPct(w.creativeUsable)} · {liCt(w.costPerRun)} je Lauf · Median {liSec(w.runtimeMedian)}{w.small ? ' · kleine Fallzahl' : ''}</div>)}
  </div>;
}
function LiWeek({ state, src }) {
  const w = LABI.weekly(state, null, { src }), m = w.metrics, txt = LABI.weeklyText(w);
  return <div data-li-week>
    <div className="sheet" style={{ padding: 10 }}>
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{w.range.from.slice(0, 10)} bis heute · {w.n} Läufe{w.small ? ' · kleine Fallzahl: keine Trends ableiten' : ''}. Nur Daten, keine automatischen Maßnahmen oder KI-Empfehlungen.</div>
      <LiRow label="1. Brauchbarste Formate">{w.formats.map(f => f.name + ': ' + f.n + ' Läufe, kreativ brauchbar ' + liPct(f.usable) + ', praktisch ' + liPct(f.practical)).join(' · ') || '–'}</LiRow>
      <LiRow label="2. Ausprobiert">{w.tried.map(t => (t.title || t.id) + ' (' + LABI.label(LABI.PRACTICAL, t.value) + (t.seqKind === 'angepasst' ? ', angepasst' : '') + ')').join(' · ') || '–'}</LiRow>
      <LiRow label="   In Produktion">{w.produced.map(t => (t.title || t.id) + ' (' + t.status + ')').join(' · ') || '–'}</LiRow>
      <LiRow label="3. Kritikpunkte">{w.critique.map(c => (c.recurring ? '● ' : '') + c.label + ' ' + c.n + '×').join(' · ') || '–'}</LiRow>
      <LiRow label="4. Technische Probleme">{w.technical.length ? '' : 'keine'}</LiRow>
      {w.technical.map((x, i) => <div key={i} style={{ fontSize: 12, color: LAB_PROV_COL.offen }}>· {x}</div>)}
      <LiRow label="5. Qualität, Kosten, Laufzeit">gültig {liPct(m.technical)} (Vorwoche {liPct(w.prev.technical)}) · kreativ brauchbar {liPct(m.creativeUsable)} (Vorwoche {liPct(w.prev.creativeUsable)}) · {liCt(m.cost.perRun)} je Lauf (Vorwoche {liCt(w.prev.cost.perRun)}) · Median {liSec(m.runtime.median)} (Vorwoche {liSec(w.prev.runtime.median)})</LiRow>
      <LiRow label="6. Hinweise aus den Daten">{w.needs.join(' · ') || '–'}</LiRow>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <Btn small data-li-weektxt onClick={() => { try { navigator.clipboard.writeText(txt).then(() => alert('Wochenzusammenfassung kopiert'), () => alert('Kopieren nicht möglich')); } catch (e) { alert('Kopieren nicht möglich'); } }}>Wochenzusammenfassung kopieren</Btn>
        <Btn small onClick={() => { const b = new Blob([txt], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'joga-lab-woche-' + new Date().toISOString().slice(0, 10) + '.txt'; document.body.appendChild(a); a.click(); a.remove(); }}>Als Textdatei</Btn>
      </div>
    </div>
  </div>;
}
function LiRuns({ rs, state, update }) {
  const [open, setOpen] = useState(null);
  return <div data-li-runs>{rs.map(r => { const x = r.run;
    return <div key={x.id} className="card slim" style={{ marginTop: 6 }}>
      <div onClick={() => setOpen(open === x.id ? null : x.id)} style={{ cursor: 'pointer', fontSize: 13 }}>
        <b>{(x.created || '').slice(5, 16).replace('T', ' ')} · {LABI.FORMATS[x.format] || x.format || '?'} · {x.title || '–'}</b><br />
        {x.status} · {r.status} · {r.creative ? LABI.label(LABI.CREATIVE, r.creative.value) : 'unbewertet'} · praktisch: {r.practical ? LABI.label(LABI.PRACTICAL, r.practical.value) : '–'} · {liCt(x.totalCost)} · {x.engineVersion}</div>
      {open === x.id && <>
        <div className="row wrap" style={{ marginTop: 4 }}>{r.status === 'Verworfen' ? <Btn small onClick={() => lpStatusEvent(update, x.id, 'aktiv')}>Verwerfen aufheben</Btn> : <Btn small onClick={() => lpStatusEvent(update, x.id, 'verworfen')}>Verwerfen</Btn>}</div>
        <LpFeedback runId={x.id} format={x.format} versions={[{ seq: x.seq, kind: 'original', label: 'Generierte Sequenz', items: x.items }].concat(x.altSeq ? [{ seq: x.altSeq, kind: 'alternativ', label: x.altKind, items: null }] : [])} idea={r.idea} state={state} update={update} />
      </>}
    </div>; })}
    {!rs.length && <div className="hint">Keine Läufe für diese Auswahl.</div>}
  </div>;
}
function LabInsights({ state, update }) {
  const [per, setPer] = useState('30'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [fl, setFl] = useState({}); const [view, setView] = useState('zahlen');
  const rg = LABI.range(per, null, from, to);
  // Herkunft: In der Testumgebung zählen Testläufe und Testbewertungen standardmäßig nicht mit
  const withTest = LABI.hasTest(state), src = fl.src || (withTest ? 'live' : 'alle');
  const rs = LABI.rows(state, rg, { ...fl, src });
  const m = LABI.metrics(rs), opts = LABI.options(state);
  const sel = (k, label, list) => <label className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{label} <select value={fl[k] || ''} onChange={e => setFl({ ...fl, [k]: e.target.value || undefined })} style={{ width: 'auto' }}><option value="">alle</option>{list.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return <div data-li style={{ marginTop: 10 }}>
    <div className="sheet" style={{ padding: 10 }}>
      <div className="row wrap">{[['zahlen', 'KENNZAHLEN'], ['woche', 'WOCHE'], ['laeufe', 'LÄUFE (' + rs.length + ')']].map(([k, l]) => <Tag key={k} on={view === k} onClick={() => setView(k)}>{l}</Tag>)}</div>
      {view !== 'woche' && <>
        <div className="row wrap" style={{ marginTop: 6 }} data-li-period>{[['7', 'LETZTE 7 TAGE'], ['30', 'LETZTE 30 TAGE'], ['all', 'GESAMT'], ['custom', 'INDIVIDUELL']].map(([k, l]) => <Tag key={k} on={per === k} onClick={() => setPer(k)}>{l}</Tag>)}</div>
        {per === 'custom' && <div className="row wrap" style={{ gap: 6 }}><input type="date" value={from} onChange={e => setFrom(e.target.value)} style={{ width: 'auto' }} /><input type="date" value={to} onChange={e => setTo(e.target.value)} style={{ width: 'auto' }} /></div>}
        <div className="row wrap" style={{ marginTop: 6, gap: 8 }} data-li-filters>
          {sel('format', 'Format', opts.formats.map(f => [f, LABI.FORMATS[f] || f]))}
          {sel('engine', 'Engine', opts.engines.map(e => [e, LABI.engineLabel(e)]))}
          {sel('mode', 'Modus', opts.modes.map(x => [x, LABI.MODES[x] || x]))}
          {sel('rating', 'Bewertung', LABI.CREATIVE.concat([['unbewertet', 'unbewertet']]))}
          {sel('status', 'Status', LABI.STATUS.map(x => [x, x]))}
          {withTest && <label className="meta" data-li-src style={{ textTransform: 'none', letterSpacing: 0 }}>Herkunft <select value={src} onChange={e => setFl({ ...fl, src: e.target.value })} style={{ width: 'auto' }}><option value="live">nur Live-Läufe</option><option value="alle">auch Testläufe</option></select></label>}
        </div>
      </>}
      <div className="row wrap" style={{ marginTop: 6 }} data-li-export>
        <Btn small onClick={() => labDownload(LABI.exportData(state, rg), 'joga-lab-insights-' + (per === 'all' ? 'gesamt' : per === 'custom' ? 'zeitraum' : per + 'tage') + '-' + stamp() + '.json')}>Export Zeitraum ({rg.label})</Btn>
        <Btn small onClick={() => labDownload(LABI.exportData(state, null), 'joga-lab-insights-gesamt-' + stamp() + '.json')}>Gesamtexport</Btn>
      </div>
      {(() => { const st = LABI.storage(state); return <div className="meta" data-li-storage style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4, color: st.warn ? LAB_PROV_COL.offen : undefined }}>Aktuelle Engine-Version {LABI.ENGINE_VERSION}{LABI.BUILD.commit ? ' (Commit ' + LABI.BUILD.commit + ')' : ''} · Laufindex {st.runs} Läufe, {Math.round(st.indexBytes / 1024)} KB · Bewertungen {Math.round(st.feedbackBytes / 1024)} KB · volle Details der letzten 40 Läufe {Math.round(st.fullRunsBytes / 1024)} KB. Nichts davon wird automatisch gelöscht.{st.warn ? ' Der Datenbestand ist groß geworden: bitte Gesamtexport sichern; eine Auslagerung entscheiden wir gemeinsam.' : ''}</div>; })()}
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Erfasst sind Läufe der Movement Engine, auch nicht gespeicherte und verworfene. Der bisherige Generator ist nicht enthalten. Keine Gesamtnote: die vier Ebenen stehen getrennt.</div>
    </div>
    {view === 'zahlen' && <><LiMetrics m={m} /><LiTimeline rs={rs} /></>}
    {view === 'woche' && <LiWeek state={state} src={src} />}
    {view === 'woche' && withTest && <div className="meta" data-li-week-src style={{ textTransform: 'none', letterSpacing: 0 }}>{src === 'live' ? 'Nur Live-Läufe, ohne Testläufe und Testbewertungen.' : 'Einschließlich Testläufen und Testbewertungen.'}</div>}
    {view === 'laeufe' && <LiRuns rs={rs} state={state} update={update} />}
  </div>;
}
