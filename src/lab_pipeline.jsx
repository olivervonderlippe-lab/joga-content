/* JOGA LAB – Neue Generierungspipeline (P1-d, PR 2): Leitidee → Bausteinmenü → Sequenz → Prüfung und Reparatur.
   Eigenständig neben dem bisherigen Generator (der unverändert bleibt). Ergebnisse liegen in state.labEngineRuns.
   Review und gezielte Überarbeitung folgen in PR 3, die Qualitätsbewertung in PR 4. */
const LP_FORMATS = [['F', 'Mini Flow'], ['M', 'Daily Moves'], ['S', 'Daily Stretch']];
const LP_LOGIC = {
  F: 'Formatlogik Mini Flow: kontinuierlicher Fluss, Dynamik bevorzugt. Bei 30 Sek. genügt ein starkes Motiv. Welle oder Rotation sind keine Pflicht. Einzelne dynamische Bewegungen dürfen einmalig als Verbindung dienen. Langsame oder reduzierte Flows sind möglich. Dosis ergibt sich aus Rhythmus, Idee, Level und Zeit. Symmetrisch, einseitig nur laut Briefing.',
  M: 'Formatlogik Daily Moves: eigenständige Übungen in sinnvoller Reihenfolge, kein erzwungener Flow. Die Leitidee ist eine Ablaufidee (z. B. Progression, Fokus, Kontrast, Aufbau), keine Choreografie. Keine Pflichtpausen, kurze Erholung optional. Positionswechsel, Vorbereitung und Pausen zählen zur Trainingszeit. Wiederholungen nur mit definiertem Rückweg.',
  S: 'Formatlogik Daily Stretch: ruhige Haltungen und sanfte Mobilisation. Haltezeiten passend zu Ziel, Level und Bewegung. Keine künstliche Dynamik. Die Leitidee ist eine Ablaufidee (z. B. von unten nach oben, eine Kette, Atemruhe), keine Choreografie.',
};
const LP_GUIDE = {
  F: 'dynamischer Zeitanteil um 60 %, höchstens 2 gehaltene Positionen hintereinander, Zeitkorridor ±8 %, mehrere Bewegungsfamilien, keine unnötigen Positionswechsel',
  M: 'Zeitkorridor ±15 %, sinnvolle Reihenfolge, keine unnötigen Positionswechsel, mehrere Bewegungsfamilien',
  S: 'überwiegend ruhig, Zeitkorridor ±15 %, wenige Positionswechsel',
};
const LP_STAGE_NAMES = ['Leitidee', 'Bausteinmenü', 'Sequenz', 'Prüfung und Reparatur'];
const lpTarget = (p) => p.format === 'F' ? p.videoSec : p.exerciseSec;
const lpOpt = (p) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: lpTarget(p), restSec: p.format === 'M' ? (p.restSec || 0) : 0 });
const lpSideMode = (p) => p.sides === 'einseitig' ? 'einseitig (bewusst gebrieft)' : 'symmetrisch';
const lpSurprise = (last) => {
  const format = labPick(['F', 'M', 'S'].filter(f => f !== (last || {}).format));
  return { format, theme: labPick(LAB_THEMES), situation: labPick(LAB_SITUATIONS), focus: labPick(Object.keys(LAB_FOCUS)), level: labPick([1, 2, 2, 3]), sides: 'symmetrisch',
    videoSec: format === 'F' ? labPick([30, 45, 60]) : 30, exerciseSec: format === 'F' ? 0 : labPick([180, 300]), wish: '', surprise: true };
};
// Kosten und Dauer je Stufe aus den Usage-Einträgen der Stufe
const lpCost = (u) => (u || []).reduce((s, e) => s + labCost(e), 0);
const lpCt = (x) => (x * 100).toFixed(1).replace('.', ',') + ' Ct.';
const lpSec = (ms) => ms == null ? '–' : (ms / 1000).toFixed(1).replace('.', ',') + ' Sek.';

// Bewertung eines Ergebnisses: gültig vor ungültig, dann weniger harte Verstöße, dann weniger Richtwert-Hinweise
const lpRank = (ev) => (ev.valid ? 0 : 1000) + ev.hard.length * 10 + ev.flags.filter(f => !f.justified).length;

async function lpPipeline(p, state, save) {
  const rv = labRv(state), lr = state.labLibReview || {};
  const opt = lpOpt(p), fmtName = labFmtName(p.format), run = 'lp-' + uid();
  const rec = { id: run, created: new Date().toISOString(), params: p, stages: [], status: 'läuft' };
  const push = () => save(JSON.parse(JSON.stringify(rec)));
  const stage = async (name, fn) => {
    const st = { name, status: 'läuft', usage: [] }; rec.stages.push(st); push();
    const t0 = Date.now();
    const call = async (type, params, ph) => { st.ki = true; try { const d = await labKi(type, params); st.usage.push(...labUsageEntries(type, d, ph || name, run)); return d; }
      catch (e) { if (e.rec) st.usage.push(...labUsageEntries(type, e.rec, (ph || name) + ' · Fehler', run)); throw e; } };
    let out; try { out = await fn(call); st.status = 'fertig'; }
    catch (e) { st.status = 'Fehler'; st.error = e.rec ? { stage: e.rec.stage, error: e.rec.error } : { stage: 'intern', error: e.message }; }
    st.ms = Date.now() - t0; st.cost = lpCost(st.usage); push();
    if (st.status === 'Fehler') throw e2(st);
    return out;
  };
  const e2 = (st) => { const x = new Error(st.name + ': ' + st.error.error); x.handled = true; return x; };
  const targetLabel = labMin(lpTarget(p));
  const recent = (state.labEngineRuns || []).filter(r => r.leit).slice(0, 8).map(r => r.leit.title + ' – ' + r.leit.principle);
  try {
    // 1. Leitidee (KI)
    const sp = LABE.space(opt, rv, lr);
    rec.leit = await stage('Leitidee', async (call) => {
      const d = await call('labLeitidee', { format: p.format, formatName: fmtName, theme: p.theme, situation: p.situation, focus: p.focus, level: ['', 'einfach', 'mittel', 'advanced'][p.level],
        targetLabel, videoLabel: p.format === 'F' ? '' : p.videoSec + ' Sek.', sideMode: lpSideMode(p), wish: p.wish, formatLogic: LP_LOGIC[p.format], space: LABE.spaceText(sp), recent });
      const L0 = d.json; const known = Object.keys(sp.families);
      const unknown = (L0.families || []).filter(f => !known.includes(f));
      return { ...L0, families: (L0.families || []).filter(f => known.includes(f)), unknownFamilies: unknown };
    });
    // 2. Bausteinmenü (lokal, ohne KI)
    const mn = await stage('Bausteinmenü', async () => LABE.menu(rec.leit, opt, rv, lr, run));
    rec.menu = { log: mn.log, entries: mn.entries.map(e => ({ code: e.code, kind: e.kind, key: e.key, name: e.name, tier: e.tier, wild: !!e.wild, entry: e.entry.pos, exit: e.exit.pos, dynamic: e.dynamic })) };
    const menuTxt = LABE.menuText(mn, opt, rv);
    // 3. Sequenz (KI) und 4. Prüfung mit ideeerhaltender Reparatur; bei verbleibenden harten Verstößen genau ein zweiter Versuch
    const base = { format: p.format, formatName: fmtName, leit: { title: rec.leit.title, idea: rec.leit.idea, principle: rec.leit.principle, motif: rec.leit.motif, character: rec.leit.character, structure: rec.leit.structure, dynamics: rec.leit.dynamics, sides: rec.leit.sides, dose: rec.leit.dose, distinct: rec.leit.distinct, avoid: rec.leit.avoid },
      level: ['', 'einfach', 'mittel', 'advanced'][p.level], targetLabel, realtime: p.format === 'F', sideMode: lpSideMode(p), formatLogic: LP_LOGIC[p.format], guide: LP_GUIDE[p.format], menu: menuTxt };
    const check = (choreo) => {
      const ex = LABE.expand((choreo.steps || []).map(s => ({ code: s.code, side: s.side, dose: s.dose, breaths: s.breaths, fn: s.function })), mn, rv);
      const ctx = { oneSided: p.sides === 'einseitig', justify: choreo.justify || {}, referenceVariation: false };
      const o2 = { ...opt, restSec: choreo.restSec != null ? choreo.restSec : opt.restSec };
      const fit = LABE.fitDoses(ex.items, o2, rv);
      const rep = LABE.repair(fit.items, o2, rv, mn, ctx);
      const fit2 = rep.log.length ? LABE.fitDoses(rep.items, o2, rv) : { items: rep.items, notes: [] };
      const ev = LABE.evaluate(fit2.items, o2, rv, ctx);
      return { items: fit2.items, expandLog: ex.log, origin: ex.origin, doseNotes: fit.notes.concat(fit2.notes), repairs: rep.log, ev, opt: o2 };
    };
    const choreo1 = await stage('Sequenz', async (call) => (await call('labChoreo', base)).json);
    const timed = (name, choreo, label) => { const t0 = Date.now(); const res = check(choreo); rec.stages.push({ name, status: 'fertig', ms: Date.now() - t0, cost: 0, usage: [], note: (res.ev.valid ? 'gültig' : res.ev.hard.length + ' harte Verstöße') + ', ' + res.repairs.length + ' Reparaturen' }); push(); return { choreo, res, label }; };
    const tries = [timed('Prüfung und Reparatur', choreo1, '1. Entwurf')];
    if (!tries[0].res.ev.valid) {
      const fb = tries[0].res.ev.hard.map(h => 'Schritt ' + (h.i + 1) + ': ' + h.text).concat(tries[0].res.expandLog.map(l => l.text)).slice(0, 10).join('; ');
      const choreo2 = await stage('Sequenz · 2. Versuch', async (call) => (await call('labChoreo', { ...base, feedback: fb }, 'Sequenz · 2. Versuch')).json);
      tries.push(timed('Prüfung 2. Entwurf', choreo2, '2. Entwurf (nach Rückmeldung: ' + fb.slice(0, 200) + ')'));
    }
    const best = tries.slice().sort((a, b) => lpRank(a.res.ev) - lpRank(b.res.ev))[0];
    const v = best.res.ev.v;
    rec.result = {
      chosen: best.label, tries: tries.map(t => ({ label: t.label, valid: t.res.ev.valid, hard: t.res.ev.hard })),
      choreo: best.choreo, items: best.res.items, repairs: best.res.repairs, expandLog: best.res.expandLog, doseNotes: best.res.doseNotes,
      valid: best.res.ev.valid, hard: best.res.ev.hard, flags: best.res.ev.flags, quality: best.res.ev.quality, tiers: best.res.ev.tiers,
      trans: v.trans.map(t => ({ text: (t.steps || []).map(s => s.text).join(', dann '), sideSwitch: !!t.sideSwitch, route: t.route })),
      timeline: v.timeline.map(z => ({ move: z.move, trans: z.trans, side: z.side, total: z.total })), exerciseSec: v.exerciseSec, videoSec: v.videoSec,
    };
    rec.status = best.res.ev.valid ? 'gültig' : 'nicht gültig';
  } catch (e) {
    rec.status = 'abgebrochen'; if (!e.handled) rec.error = e.message;
  }
  rec.totalMs = rec.stages.reduce((s, x) => s + (x.ms || 0), 0); rec.totalCost = rec.stages.reduce((s, x) => s + (x.cost || 0), 0);
  push();
  return rec;
}

// Export der gespeicherten Läufe (nur lesend, ändert keine Daten)
const lpExport = (runs) => ({ kind: 'joga-lab-pipeline-runs', exportedAt: new Date().toISOString(), host: location.host, count: runs.length, runs });
function LabPipeline({ state, update }) {
  const [form, setForm] = useState({ format: 'F', theme: 'Beweglichkeit', situation: 'Morgens', focus: 'Ganzkörper', level: 2, videoSec: 45, exerciseSec: 300, sides: 'symmetrisch', wish: '' });
  const [busy, setBusy] = useState(false); const [openId, setOpenId] = useState(null);
  const runs = state.labEngineRuns || [];
  const save = (r) => update(s => ({ ...s, labEngineRuns: [r, ...(s.labEngineRuns || []).filter(x => x.id !== r.id)].slice(0, 40) }));
  const go = async (surprise) => {
    if (busy) return; setBusy(true);
    const p = surprise ? lpSurprise((runs[0] || {}).params) : { ...form };
    let first = true;
    await lpPipeline(p, state, (r) => { save(r); if (first) { setOpenId(r.id); first = false; } });
    setBusy(false);
  };
  const f = (k, v) => setForm({ ...form, [k]: v });
  const chips = (opts, k) => <div className="row wrap" style={{ margin: '4px 0' }}>{opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <Tag key={v} on={form[k] === v} onClick={() => f(k, v)}>{l}</Tag>; })}</div>;
  const cur = runs.find(r => r.id === openId);
  return <div data-lp style={{ marginTop: 10 }}>
    <div className="card slim">
      <b>Neue Pipeline testen</b>
      <div className="hint">Leitidee zuerst, dann ein kontextbezogenes Bausteinmenü, dann die Sequenz mit technischer Prüfung. Echte KI-Aufrufe mit Kosten. Der bisherige Generator bleibt unverändert. Review und Überarbeitung folgen in PR 3.</div>
      <div className="meta" style={{ marginTop: 6 }}>Format</div>{chips(LP_FORMATS, 'format')}
      <div className="meta">Thema</div>{chips(LAB_THEMES.slice(0, 9), 'theme')}
      <div className="meta">Situation</div>{chips(LAB_SITUATIONS.slice(0, 6), 'situation')}
      <div className="meta">Körperbereich</div>{chips(Object.keys(LAB_FOCUS), 'focus')}
      <div className="meta">Level</div>{chips([[1, 'einfach'], [2, 'mittel'], [3, 'advanced']], 'level')}
      {form.format === 'F' ? <><div className="meta">Dauer (Echtzeit)</div>{chips([[30, '30 Sek.'], [45, '45 Sek.'], [60, '60 Sek.']], 'videoSec')}</>
        : <><div className="meta">Trainingsdauer</div>{chips([[180, '3 Min.'], [300, '5 Min.'], [600, '10 Min.']], 'exerciseSec')}</>}
      <div className="meta">Seiten</div>{chips(['symmetrisch', 'einseitig'], 'sides')}
      <input placeholder="Wunsch (optional), z. B. „mit Pendel“" value={form.wish} onChange={e => f('wish', e.target.value)} style={{ width: '100%', marginTop: 4 }} data-lp-wish />
      <div className="row" style={{ marginTop: 8 }}><Btn kind="primary" onClick={() => go(false)} data-lp-go>{busy ? 'Läuft …' : 'Gezielt generieren'}</Btn><Btn onClick={() => go(true)} data-lp-surprise>Surprise Me</Btn></div>
    </div>
    {cur && <LpRun r={cur} state={state} />}
    {runs.length > 0 && <div className="card slim" style={{ marginTop: 8 }} data-lp-runs><b>Bisherige Läufe ({runs.length})</b>
      <div className="row wrap" style={{ marginTop: 4 }}><Btn small onClick={() => labDownload(lpExport(runs), 'joga-lab-pipeline-laeufe-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json')}>Läufe exportieren</Btn>
        <Btn small onClick={() => { try { navigator.clipboard.writeText(JSON.stringify(lpExport(runs))).then(() => alert('Kopiert'), () => alert('Kopieren nicht möglich')); } catch (e) { alert('Kopieren nicht möglich'); } }}>Kopieren</Btn></div>
      {runs.map(r => <div key={r.id} onClick={() => setOpenId(r.id)} style={{ cursor: 'pointer', fontSize: 13, marginTop: 4, fontWeight: r.id === openId ? 700 : 400 }}>
        {(r.created || '').slice(5, 16).replace('T', ' ')} · {labFmtName(r.params.format)} · {r.leit ? r.leit.title : '–'} · {r.status} · {lpSec(r.totalMs)} · {lpCt(r.totalCost || 0)}</div>)}</div>}
  </div>;
}

function LpRun({ r, state }) {
  const rv = labRv(state);
  const res = r.result, L0 = r.leit;
  const pct = (x) => Math.round(x * 100) + ' %';
  const col = r.status === 'gültig' ? '#3a9d5d' : r.status === 'läuft' ? undefined : LAB_PROV_COL.offen;
  return <div className="card" data-lp-run={r.id} style={{ marginTop: 8 }}>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{labFmtName(r.params.format)} · {r.params.theme} · {r.params.situation} · {r.params.focus} · Level {r.params.level} · Ziel {labMin(lpTarget(r.params))}{r.params.surprise ? ' · Surprise Me' : ''}{r.params.wish ? ' · Wunsch: ' + r.params.wish : ''}</div>
    <div data-lp-status style={{ color: col, fontWeight: 700, marginTop: 4 }}>Status: {r.status}{r.error ? ' – ' + r.error : ''}</div>
    <div data-lp-stages style={{ fontSize: 13, marginTop: 4 }}>{r.stages.map((s, i) => <div key={i}>{s.name}: {s.status} · {lpSec(s.ms)}{s.usage && s.usage.length ? ' · ' + lpCt(s.cost || 0) + ' · ' + s.usage.reduce((a, e) => a + e.in + e.cr + e.cw, 0) + ' Token rein, ' + s.usage.reduce((a, e) => a + e.out, 0) + ' raus' : s.ki ? ' · KI ohne gemeldete Token' : ' · lokal, ohne KI'}{s.note ? ' · ' + s.note : ''}{s.error ? ' · ' + (LAB_STAGE[s.error.stage] || s.error.stage) + ': ' + s.error.error : ''}</div>)}
      {r.status !== 'läuft' && <div><b>Gesamt: {lpSec(r.totalMs)} · {lpCt(r.totalCost || 0)}</b></div>}</div>
    {L0 && <div data-lp-leit style={{ marginTop: 8 }}><div className="hook">{L0.title}</div>
      <div style={{ fontSize: 13 }}>{L0.idea}</div>
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Prinzip: {L0.principle} · Motiv: {L0.motif} · Charakter: {L0.character}<br />Aufbau: {L0.structure}<br />Dynamik: {L0.dynamics} · Seiten: {L0.sides}{L0.dose ? ' · Dosis: ' + L0.dose : ''}<br />Unverwechselbar: {L0.distinct}<br />Vermeidet: {L0.avoid}<br />Familien: {(L0.families || []).join(', ') || '–'} · Ebenen: {(L0.planes || []).join(', ')}{(L0.unknownFamilies || []).length ? ' · unbekannte Familien verworfen: ' + L0.unknownFamilies.join(', ') : ''}</div></div>}
    {r.menu && <details style={{ marginTop: 6 }} data-lp-menu><summary className="meta">Bausteinmenü: {r.menu.log.moves} Bewegungen aus {r.menu.log.families} Familien (davon {r.menu.log.wild} außerhalb der Wunschfamilien), {r.menu.log.seqs} Teilsequenzen · Pool {r.menu.log.poolMoves} / {r.menu.log.poolSeqs} · {r.menu.log.dupSeqs} ähnliche Teilsequenzen aussortiert</summary>
      <div style={{ fontSize: 12 }}>{r.menu.entries.map(e => <div key={e.code}>{e.code} · {e.name} · {e.tier}{e.wild ? ' · Öffnung' : ''} · {LAB.POS[e.entry]} → {LAB.POS[e.exit]}</div>)}</div></details>}
    {res && <div data-lp-seq style={{ marginTop: 8 }}>
      <b>Sequenz</b> <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>({res.chosen})</span>
      <div style={{ fontSize: 13, marginTop: 2 }}>{res.choreo.realization}</div>
      <div style={{ fontSize: 13, marginTop: 4 }}>{res.items.map((x, i) => { const m = LAB.effItem(x, rv); const t = i > 0 ? res.trans[i - 1] : null; const k = res.quality.kinds[i];
        return <div key={i} style={{ marginTop: 3 }}>{t && t.text ? <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>↳ {t.sideSwitch ? 'Seitenwechsel · ' : ''}{t.text}</div> : null}
          {i + 1}. {m ? m.name : x.id}{labSideName(x, m)} – {m ? labDoseOf(m, r.params, x) : ''} · <i>{k === 'dyn' ? 'Bewegung' : k === 'passage' ? 'Durchgang' : 'gehalten'}</i>{x.fn ? ' (KI: ' + x.fn + ')' : ''} · Stufe {res.tiers[i]}{x.repair ? ' · Reparatur' : ''}</div>; })}</div>
      <details style={{ marginTop: 4 }}><summary className="meta">Begründungen der KI je Schritt</summary><div style={{ fontSize: 12 }}>{(res.choreo.steps || []).map((s, i) => <div key={i}>{s.code}{s.side ? ' ' + s.side : ''} · {s.function}: {s.why}</div>)}</div></details>
      <div data-lp-valid style={{ marginTop: 6, color: res.valid ? '#3a9d5d' : LAB_PROV_COL.offen }}><b>{res.valid ? 'Technisch gültig' : 'Nicht gültig – harte Regel verletzt'}</b></div>
      {res.hard.map((h, i) => <div key={i} style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>Harte Regel · {h.rule}: {h.text}</div>)}
      {res.flags.map((f, i) => <div key={i} style={{ fontSize: 13, color: LAB_PROV_COL.abgeleitet }}>Richtwert · {f.text}{f.justified ? ' – Begründung der KI: ' + f.justified : ''}</div>)}
      {(res.repairs.length + res.expandLog.length + res.doseNotes.length) > 0 && <div data-lp-repairs style={{ fontSize: 13, marginTop: 4 }}><b>Reparaturen und Anpassungen</b>
        {res.expandLog.map((l, i) => <div key={'e' + i}>· {l.text}</div>)}{res.repairs.map((l, i) => <div key={'r' + i}>· {l.text}</div>)}{res.doseNotes.map((l, i) => <div key={'d' + i}>· Dosis: {l}</div>)}</div>}
      {res.tries.length > 1 && <div style={{ fontSize: 13, marginTop: 4 }}>Versuche: {res.tries.map(t => t.label.split(' (')[0] + (t.valid ? ' gültig' : ' ungültig (' + t.hard.length + ')')).join(' · ')}</div>}
      <div className="meta" data-lp-quality style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>Trainingsdauer {labMin(res.exerciseSec + (res.quality.restSec || 0))} (Ziel {labMin(lpTarget(r.params))}) · Video {r.params.format === 'F' ? labMin(res.videoSec) + ' (Echtzeit)' : 'getrennt, ca. ' + r.params.videoSec + ' Sek.'} · Dynamisch {pct(res.quality.dynShare)} · gehalten {res.quality.holds} (max. {res.quality.maxHoldRun} am Stück) · Durchgänge {res.quality.passages} · Familien {res.quality.families} · Motive {res.quality.motifs.join(', ') || '–'} · Ebenen {res.quality.planes.join(' → ')} · Positionsschritte {res.quality.posChanges} · Nähe zur Referenz {pct(res.quality.originality.share)}{res.quality.originality.name ? ' („' + res.quality.originality.name + '“, ' + res.quality.originality.run + ' gleiche Schritte am Stück)' : ''}</div>
    </div>}
  </div>;
}
