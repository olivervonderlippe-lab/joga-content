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
// Bewegungseinschränkungen (PR 1b): nur übergeben, wenn aktiv. Ohne Einschränkungen bleibt opt exakt wie bisher.
const lpReqOpt = (r) => !r ? {} : { ...(r.excl.length ? { excl: r.excl } : {}), ...(r.equip.length ? { equip: r.equip } : {}), ...(r.space ? { space: r.space } : {}) };
const lpOpt = (p) => ({ format: p.format, level: p.level, realtime: p.format === 'F', targetSec: lpTarget(p), restSec: p.format === 'M' ? (p.restSec || 0) : 0, ...lpReqOpt(p.req) });
const lpReqPrompt = (p) => p.req ? { restrictions: LAB.reqText(p.req) } : {};
const lpSideMode = (p) => p.sides === 'einseitig' ? 'einseitig (bewusst gebrieft)' : 'symmetrisch';
const LP_DUR = { F: [30, 45, 60, 90, 120], M: [120, 180, 300, 480, 600], S: [180, 300, 600, 900] }, LP_VIDEO = [15, 30, 45, 60];
const LP_DEFAULT = { F: 45, M: 300, S: 600 };
const LP_FIELDS = [['format', 'Format'], ['theme', 'Thema'], ['situation', 'Situation'], ['focus', 'Körperbereich'], ['level', 'Level'], ['dur', 'Dauer'], ['videoSec', 'Videodauer']];
// Aus Formular und Modus die verbindlichen Parameter bilden. null = frei.
// gezielt: freie Felder entwickelt die KI (Format, Level und Dauer bekommen einen nachvollziehbaren Standard bzw. Zufallswert)
// vorgaben: gesetzte Felder bleiben verbindlich, freie Felder werden zufällig gewählt
// komplett: alles zufällig, Formular und Wunsch werden ignoriert
function lpResolve(form, mode, last) {
  const src = mode === 'komplett' ? { sides: 'symmetrisch' } : form;
  const fixed = [], free = [], notes = [];
  const pick = (k, list) => { if (src[k] != null && src[k] !== '') { fixed.push(k); return src[k]; } free.push(k); return labPick(list); };
  const format = src.format || (mode === 'komplett' ? labPick(['F', 'M', 'S'].filter(f => f !== (last || {}).format)) : labPick(['F', 'M', 'S']));
  (src.format ? fixed : free).push('format');
  const keepAI = mode === 'gezielt'; // im gezielten Modus entwickelt die KI Thema, Situation und Körperbereich selbst
  const soft = (k, list) => src[k] != null && src[k] !== '' ? (fixed.push(k), src[k]) : (free.push(k), keepAI ? null : labPick(list));
  const theme = soft('theme', LAB_THEMES), situation = soft('situation', LAB_SITUATIONS), focus = soft('focus', Object.keys(LAB_FOCUS));
  let level = src.level; if (level == null) { free.push('level'); level = keepAI ? 2 : labPick([1, 2, 2, 3]); if (keepAI) notes.push('Level frei → Standard mittel'); } else fixed.push('level');
  let dur = src.format === format && src.dur != null ? src.dur : null; if (dur == null) { free.push('dur'); dur = keepAI ? LP_DEFAULT[format] : labPick(LP_DUR[format]); } else fixed.push('dur');
  dur = LABE.clampDur(format, dur);
  let videoSec = format === 'F' ? dur : src.videoSec; if (format !== 'F') { if (videoSec == null) { free.push('videoSec'); videoSec = keepAI ? 30 : labPick(LP_VIDEO); } else fixed.push('videoSec'); videoSec = Math.max(15, Math.min(60, +videoSec)); }
  const p = { format, theme, situation, focus, level, sides: src.sides || 'symmetrisch', videoSec, exerciseSec: format === 'F' ? 0 : dur, wish: mode === 'komplett' ? '' : (src.wish || ''), mode, fixed: [...new Set(fixed)], free: [...new Set(free)], notes, surprise: mode !== 'gezielt' };
  // Einschränkungen gelten bei Generieren und „Überraschen – Vorgaben bleiben“, nie bei „Vollständig überraschen“
  const req = mode === 'komplett' ? null : LAB.normReq(form.req);
  if (req) { p.req = req; p.reqSource = { kind: (form.reqSource || {}).kind || 'manuell', ...(form.reqSource || {}) }; }
  p.conflicts = LABE.briefConflicts(p);
  return p;
}
const lpModeName = { gezielt: 'Gezielt', vorgaben: 'Überraschen innerhalb meiner Vorgaben', komplett: 'Vollständig überraschen' };
const lpFieldName = (k) => (LP_FIELDS.find(f => f[0] === k) || [k, k])[1];
const lpDose = (m, p, x) => x.once ? '1× (eine Ausführung' + ((LAB.doseFor(m, p.format) || {}).t === 's' && x.dose ? ', ca. ' + x.dose + ' Sek.' : '') + ')' : labDoseOf(m, p, x);
// Kosten und Dauer je Stufe aus den Usage-Einträgen der Stufe
const lpCost = (u) => (u || []).reduce((s, e) => s + labCost(e), 0);
const lpCt = (x) => (x * 100).toFixed(1).replace('.', ',') + ' Ct.';
const lpSec = (ms) => ms == null ? '–' : (ms / 1000).toFixed(1).replace('.', ',') + ' Sek.';

// Bewertung eines Ergebnisses: gültig vor ungültig, dann weniger harte Verstöße, dann weniger Richtwert-Hinweise
const lpRank = (ev) => (ev.valid ? 0 : 1000) + ev.hard.length * 10 + ev.flags.filter(f => !f.justified).length;

async function lpPipeline(p, state, save) {
  const rv = LAB.reviewState(state), lr = state.labLibReview || {};
  const opt = lpOpt(p), fmtName = labFmtName(p.format), run = 'lp-' + uid();
  const rec = { id: run, created: new Date().toISOString(), engineVersion: LABI.ENGINE_VERSION, engineCommit: LABI.BUILD.commit || null, params: p, stages: [], status: 'läuft' };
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
    // Vorabprüfung der Einschränkungen (lokal, kostenfrei). Blockiert nur, wenn keine zulässige Bewegung bleibt.
    if (p.req) {
      const B = LABE.blocks(opt, rv, lr), ids = new Set(B.moves.map(b => b.items[0].id)), combos = new Set(B.seqs.map(b => b.combo));
      rec.reqCheck = { moves: ids.size, variants: B.moves.length, combos: combos.size, text: LAB.reqText(p.req),
        note: !ids.size ? null : ids.size < 8 ? 'Eingeschränkte Vielfalt: ' + ids.size + ' zulässige Bewegungen' + (combos.size ? ' (dazu ' + combos.size + ' Referenzabläufe aus diesen Bewegungen)' : '') + '. Eine kurze oder ruhige Sequenz kann trotzdem sinnvoll sein.' : null };
      if (!ids.size) { rec.status = 'abgebrochen'; rec.error = 'Anforderung nicht erfüllbar: Mit „' + rec.reqCheck.text + '“ bleibt keine zulässige Bewegung für ' + fmtName + '. Es wurde kein KI-Auftrag gestartet.'; throw Object.assign(new Error(rec.error), { handled: true }); }
    }
    // 1. Leitidee (KI)
    const sp = LABE.space(opt, rv, lr);
    const usage = LABE.usageFrom(state.labEngineRuns, 10);
    const cat = LABE.catalog(opt, rv, lr, run, usage);
    rec.catalog = cat.map(e => ({ code: e.code, key: e.key, kind: e.kind, name: e.name, tier: e.tier }));
    rec.leit = await stage('Leitidee', async (call) => {
      const d = await call('labLeitidee', { format: p.format, formatName: fmtName, theme: p.theme, situation: p.situation, focus: p.focus, level: ['', 'einfach', 'mittel', 'advanced'][p.level],
        targetLabel, videoLabel: p.format === 'F' ? '' : p.videoSec + ' Sek.', sideMode: lpSideMode(p), wish: p.wish, formatLogic: LP_LOGIC[p.format], catalog: LABE.catalogText(cat, p.format, rv), families: Object.keys(sp.families).join(', '), recent,
        conflicts: p.conflicts || [], free: (p.free || []).filter(k => ['theme', 'situation', 'focus'].includes(k)).map(lpFieldName), ...lpReqPrompt(p) });
      const L0 = d.json; const known = Object.keys(sp.families);
      const unknown = (L0.families || []).filter(f => !known.includes(f));
      // Anker auf Katalogbausteine abbilden; unbekannte Codes dokumentiert verwerfen
      const byCode = {}; cat.forEach(e => { byCode[e.code] = e; });
      const anchors = (L0.anchors || []).map(a => ({ ...a, key: (byCode[(a.code || '').trim()] || {}).key || null, name: (byCode[(a.code || '').trim()] || {}).name || null }));
      return { ...L0, title: L0.title || null, anchors, anchorKeys: anchors.filter(a => a.key).map(a => a.key), unknownAnchors: anchors.filter(a => !a.key).map(a => a.code),
        families: (L0.families || []).filter(f => known.includes(f)), unknownFamilies: unknown };
    });
    // 2. Bausteinmenü (lokal, ohne KI)
    const mn = await stage('Bausteinmenü', async () => LABE.menu(rec.leit, { ...opt, usage, catalog: cat }, rv, lr, run));
    rec.menu = { log: mn.log, entries: mn.entries.map(e => ({ code: e.code, kind: e.kind, key: e.key, name: e.name, tier: e.tier, wild: !!e.wild, entry: e.entry.pos, exit: e.exit.pos, dynamic: e.dynamic })) };
    const menuTxt = LABE.menuText(mn, opt, rv);
    // 3. Sequenz (KI) und 4. Prüfung mit ideeerhaltender Reparatur; bei verbleibenden harten Verstößen genau ein zweiter Versuch
    const base = { format: p.format, formatName: fmtName, leit: { title: rec.leit.title, idea: rec.leit.idea, principle: rec.leit.principle, motifMovement: rec.leit.motifMovement, anchors: (rec.leit.anchors || []).filter(a => a.key).map(a => { const e = mn.entries.find(x => x.key === a.key); return (e ? e.code : a.code) + ' ' + a.name + ' – ' + a.role; }), motif: rec.leit.motif, character: rec.leit.character, structure: rec.leit.structure, dynamics: rec.leit.dynamics, sides: rec.leit.sides, dose: rec.leit.dose, distinct: rec.leit.distinct, avoid: rec.leit.avoid },
      level: ['', 'einfach', 'mittel', 'advanced'][p.level], targetLabel, realtime: p.format === 'F', sideMode: lpSideMode(p), formatLogic: LP_LOGIC[p.format], guide: LP_GUIDE[p.format], menu: menuTxt, ...lpReqPrompt(p) };
    // Prüfkette für einen KI-Entwurf. Alle Zeit- und Qualitätswerte stammen aus EINER abschließenden Bewertung der finalen Schritte.
    const check = (choreo) => {
      const norm = LABE.normalizeSteps(choreo.steps || [], mn, rv);
      const ex = LABE.expand(norm.steps.map(s => ({ code: s.code, side: s.side, dose: s.dose, breaths: s.breaths, rounds: s.rounds, fn: s.function, restAfter: p.format === 'M' && !!s.restAfter })), mn, rv);
      ex.items = ex.items.map(x => ({ ...x, kiDose: x.dose }));
      const ctx = { oneSided: p.sides === 'einseitig', justify: choreo.justify || {}, referenceVariation: false };
      const restAsked = choreo.restSec != null ? choreo.restSec : opt.restSec;
      const o2 = { ...opt, restSec: LABE.clampRest(restAsked), videoTarget: p.format === 'F' ? null : p.videoSec, focus: p.focus || 'Ganzkörper' };
      const rd = LABE.restDecision(restAsked, ex.items, p.format); o2.restSec = rd.restSec; const restFix = rd.fixes;
      const fit = LABE.fitDoses(ex.items, o2, rv);
      const rep = LABE.repair(fit.items, o2, rv, mn, ctx);
      const fit2 = rep.log.length ? LABE.fitDoses(rep.items, o2, rv) : { items: rep.items, notes: [], changes: [] };
      // Daily Moves/Stretch: Zielzeit erst über Dosen, dann über gezielte Ergänzungen (dokumentiert); Mini Flow nicht automatisch
      const tf = LABE.timeFit(fit2.items, o2, rv, mn, { focus: o2.focus });
      rep.log.push(...tf.log);
      const vp = LABE.planVideo(tf.items, o2);
      const ev = LABE.evaluate(vp.items, o2, rv, ctx);
      return { items: vp.items, expandLog: ex.log, stepFixes: norm.fixes.concat(restFix), videoNote: vp.note, origin: ex.origin, doseNotes: fit.notes.concat(fit2.notes), doseChanges: fit.changes.concat(fit2.changes.map(c => ({ ...c, afterRepair: true }))), repairs: rep.log, ev, opt: o2, violations: LABE.violations(ev) };
    };
    const choreo1 = await stage('Sequenz', async (call) => (await call('labChoreo', base)).json);
    const timed = (name, choreo, label) => { const t0 = Date.now(); const res = check(choreo); rec.stages.push({ name, status: 'fertig', ms: Date.now() - t0, cost: 0, usage: [], note: (res.ev.valid ? 'gültig' : res.ev.hard.length + ' harte Verstöße') + ', ' + res.repairs.length + ' Reparaturen' }); push(); return { choreo, res, label }; };
    const tries = [timed('Prüfung und Reparatur', choreo1, '1. Entwurf')];
    // Zweiter Entwurf nur bei harter Regelverletzung oder deutlich verfehlter Zielzeit (genau ein Versuch, keine Schleife)
    const timeMiss = (res) => { const t = LABE.timeMiss(res.ev, p.format); return t ? t.text : null; };
    if (!tries[0].res.ev.valid || timeMiss(tries[0].res)) {
      const fb = tries[0].res.ev.hard.map(h => 'Schritt ' + (h.i + 1) + ': ' + h.text).concat(tries[0].res.expandLog.map(l => l.text)).concat(timeMiss(tries[0].res) ? [timeMiss(tries[0].res)] : []).slice(0, 10).join('; ');
      const choreo2 = await stage('Sequenz · 2. Versuch', async (call) => (await call('labChoreo', { ...base, feedback: fb }, 'Sequenz · 2. Versuch')).json);
      tries.push(timed('Prüfung 2. Entwurf', choreo2, '2. Entwurf (nach Rückmeldung: ' + fb.slice(0, 200) + ')'));
    }
    const best = tries.slice().sort((a, b) => lpRank(a.res.ev) - lpRank(b.res.ev))[0];
    const pack = (t, label) => { const v = t.res.ev.v; return {
      chosen: label || t.label, choreo: t.choreo, items: t.res.items, repairs: t.res.repairs, expandLog: t.res.expandLog, stepFixes: t.res.stepFixes, videoNote: t.res.videoNote, violations: t.res.violations, restPer: t.res.opt.restSec, doseNotes: t.res.doseNotes, doseChanges: t.res.doseChanges,
      valid: t.res.ev.valid, hard: t.res.ev.hard, flags: t.res.ev.flags, quality: t.res.ev.quality, tiers: t.res.ev.tiers,
      trans: v.trans.map(x => ({ text: (x.steps || []).map(s => s.text).join(', dann '), sideSwitch: !!x.sideSwitch, route: x.route })),
      timeline: v.timeline.map(z => ({ move: z.move, trans: z.trans, side: z.side, total: z.total })), exerciseSec: v.exerciseSec, videoSec: v.videoSec,
      ...(p.req ? { requirements: LAB.reqStatus(t.res.items, t.res.opt, rv, v) } : {}) }; };
    rec.draft = { ...pack(best), tries: tries.map(t => ({ label: t.label, valid: t.res.ev.valid, hard: t.res.ev.hard })) };
    rec.result = rec.draft; push();
    // Review der tatsächlichen Sequenz, ggf. genau eine gezielte Revision. Fehler hier lassen den Entwurf bestehen.
    const leitShort = { idea: rec.leit.idea, principle: rec.leit.principle, motifMovement: rec.leit.motifMovement, anchors: (rec.leit.anchors || []).filter(a => a.key).map(a => a.name + ' – ' + a.role), planes: rec.leit.planes };
    const brief = labFmtName(p.format) + ' · ' + (p.theme || 'Thema frei') + ' · ' + (p.situation || 'Situation frei') + ' · ' + (p.focus || 'Körperbereich frei') + ' · Level ' + p.level + ' · Ziel ' + targetLabel + (p.wish ? ' · Wunsch: ' + p.wish : '');
    const langOf = (choreo) => LABE.languageCheck([['Leitidee', [rec.leit.idea, rec.leit.principle, rec.leit.structure, rec.leit.dynamics, rec.leit.character].join(' ')], ['Begründung', choreo.realization], ['Schritte', (choreo.steps || []).map(x => x.why).join(' ')]]);
    const doReview = (name, t) => stage(name, async (call) => { const tx = LABE.reviewText(t.res.items, t.res.ev, t.res.opt, rv); const lang = langOf(t.choreo);
      const d = await call('labReview', { format: p.format, formatName: fmtName, leit: leitShort, brief, ...tx, language: lang.join('; '), ...lpReqPrompt(p) }, name);
      const j = LABE.screenWeaknesses(d.json, p.format);
      return { ...j, overall: LABE.reviewScore(j), score: LABE.reviewScore(j), high: (j.weaknesses || []).filter(w => w.severity === 'hoch' && !w.dropped).length, appLanguage: lang, descLanguage: LABE.languageCheck([['Beschreibung', j.description]]) }; });
    try {
      rec.review = await doReview('Review', best);
      rec.revisionNeed = LABE.revisionNeed(rec.review);
      if (!rec.revisionNeed.revise && timeMiss(best.res)) rec.revisionNeed = { revise: true, why: 'Zielzeit verfehlt: ' + timeMiss(best.res) };
      let choice = { pick: 'original', why: 'Keine Revision: ' + rec.revisionNeed.why };
      if (rec.revisionNeed.revise) {
        const orig = (best.choreo.steps || []).map(x => x.code + (x.side ? ' ' + x.side : '') + (x.dose != null ? ' ' + x.dose : '') + (x.rounds > 1 ? ' ×' + x.rounds : '')).join(', ');
        const revCh = await stage('Revision', async (call) => (await call('labChoreo', { ...base, revision: { original: orig,
          strengths: (rec.review.strengths || []).join('; ') || '–', weaknesses: (rec.review.weaknesses || []).filter(w => !w.dropped).map(w => (w.steps && w.steps.length ? 'Schritt ' + w.steps.join('/') + ': ' : '') + w.issue + ' → ' + w.fix + ' (' + w.severity + ')').join('; '),
          ideaViable: rec.review.ideaViable !== false, ideaNote: rec.review.ideaNote || '', newMotif: !!rec.revisionNeed.newMotif, time: timeMiss(best.res) } }, 'Revision')).json);
        const revT = timed('Prüfung Revision', revCh, 'Revision');
        rec.revision = { ...pack(revT, 'Revision'), changes: revCh.changes || [], leitChange: revCh.leitChange || null };
        if (revT.res.ev.valid) rec.review2 = await doReview('Review Revision', revT);
        // Bei ungeeigneter Leitidee zählt die Revision nur mit neuem Bewegungsmotiv (andere tragende Bausteine), nicht mit der alten Metapher
        const oldAnchors = new Set((rec.leit.anchors || []).map(a => a.name)), nm = revCh.newMotif || {};
        const motifUnchanged = !!rec.revisionNeed.newMotif && (!nm.motifMovement || !(nm.anchors || []).length || (nm.anchors || []).every(a => [...oldAnchors].some(o => String(a).includes(o) || o.includes(String(a)))));
        const objOf = (res, rvw) => ({ valid: res.ev.valid, hard: res.ev.hard.length, violations: res.violations, score: (rvw || {}).score, high: (rvw || {}).high,
          flags: res.ev.flags.filter(f => !f.justified).length, dev: Math.abs(res.ev.quality.dev || 0) });
        choice = LABE.pickBetter({ ...objOf(best.res, rec.review), motifUnchanged }, objOf(revT.res, rec.review2));
        if (choice.pick === 'revision') rec.result = rec.revision;
      }
      rec.selection = choice;
      rec.finalReview = choice.pick === 'revision' ? rec.review2 : rec.review;
      rec.finalDescription = (rec.finalReview || {}).description || null;
      rec.readiness = LABE.readiness(rec.result.valid, rec.result.violations || [], rec.finalReview);
      rec.status = rec.result.valid ? ((rec.result.violations || []).some(v => /Zeitkorridor/.test(v)) ? 'gültig, Zeitvorgabe verfehlt' : 'gültig') : 'nicht gültig';
    } catch (e) { rec.reviewError = e.message; rec.selection = { pick: 'original', why: 'Review/Revision abgebrochen, technisch geprüfter Entwurf bleibt' }; rec.readiness = LABE.readiness(rec.result.valid, rec.result.violations || [], null); }
    if (rec.status === 'läuft') rec.status = rec.result.valid ? ((rec.result.violations || []).some(v => /Zeitkorridor/.test(v)) ? 'gültig, Zeitvorgabe verfehlt' : 'gültig') : 'nicht gültig';
  } catch (e) {
    rec.status = 'abgebrochen'; if (!e.handled) rec.error = e.message;
  }
  rec.totalMs = rec.stages.reduce((s, x) => s + (x.ms || 0), 0); rec.totalCost = rec.stages.reduce((s, x) => s + (x.cost || 0), 0);
  rec.finishedAt = new Date().toISOString();
  push();
  return rec;
}

// Export der gespeicherten Läufe (nur lesend, ändert keine Daten)
const lpExport = (runs) => ({ kind: 'joga-lab-pipeline-runs', exportedAt: new Date().toISOString(), host: location.host, count: runs.length, runs });
function LabPipeline({ state, update, gotoContent, main, autoStart, onAutoStarted, openIdea, onContent }) {
  const [form, setForm] = useState({ format: 'F', theme: null, situation: null, focus: null, level: 2, dur: 45, videoSec: 30, sides: 'symmetrisch', wish: '', req: LP_REQ0 });
  const [wishFrom, setWishFrom] = useState(null); // Format, unter dem der Wunsch geschrieben wurde
  const [wishOk, setWishOk] = useState(false); // Nutzer hat einen unpassenden oder widersprüchlichen Wunsch ausdrücklich bestätigt
  const [busy, setBusy] = useState(false); const [openId, setOpenId] = useState(null);
  const runs = state.labEngineRuns || [];
  // Volle Details: letzte 40 Läufe. Abgeschlossene Läufe zusätzlich dauerhaft kompakt im Laufindex (INSIGHTS, Kosten, Bewertung).
  // Herkunft (env: 'test') wird beim Speichern gesetzt, nicht in der Generierung: sie ist Infrastruktur und gehört nicht in die Engine-Version
  const save = (r0) => { const r = r0 && !r0.env && LABI.testMark().env ? { ...r0, ...LABI.testMark() } : r0; update(s => ({ ...s, labEngineRuns: [r, ...(s.labEngineRuns || []).filter(x => x.id !== r.id)].slice(0, 40), ...(r.status !== 'läuft' ? { labRunIndex: LABI.upsert(s.labRunIndex, r) } : {}) })); };
  const go = async (mode) => {
    if (busy) return;
    if (mode !== 'komplett' && wishBlocked) return;
    setBusy(true);
    const p = { ...lpResolve(form, mode, (runs[0] || {}).params), wishFormat: form.wish && mode !== 'komplett' ? wishFrom : null, wishConfirmed: !!(form.wish && wishOk && mode !== 'komplett') };
    let first = true;
    await lpPipeline(p, state, (r) => { save(r); if (first) { setOpenId(r.id); first = false; } });
    setBusy(false);
  };
  // Surprise Me: genau ein Lauf je Klick. Der Auftrag wird beim Start verbraucht, ein erneutes Einblenden startet nichts.
  useEffect(() => { if (autoStart) { if (onAutoStarted) onAutoStarted(); go(autoStart); } }, []);
  const f = (k, v) => setForm({ ...form, [k]: v });
  const setFormat = (v) => { setForm({ ...form, format: v, dur: v ? LP_DEFAULT[v] : null }); setWishOk(false); };
  const chips = (opts, k, withFree) => <div className="row wrap" style={{ margin: '4px 0' }}>{withFree && <Tag on={form[k] == null} onClick={() => f(k, null)}>frei</Tag>}{opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <Tag key={v} on={form[k] === v} onClick={() => f(k, v)}>{l}</Tag>; })}</div>;
  const fmt = form.format, unitMin = fmt && fmt !== 'F';
  const preview = lpResolve(form, 'gezielt', null);
  const stale = !!(form.wish && wishFrom && wishFrom !== fmt);
  const wishConflict = !!(form.wish && fmt && preview.conflicts.length);
  const wishBlocked = (stale || wishConflict) && !wishOk;
  const cur = runs.find(r => r.id === openId);
  const show = (k) => form[k] == null ? 'frei' : k === 'format' ? labFmtName(form[k]) : k === 'level' ? ['', 'einfach', 'mittel', 'advanced'][form[k]] : form[k];
  return <div data-lp style={{ marginTop: 10 }}>
    <div className="card slim">
      <b>{main ? 'JOGA Movement Engine' : 'Neue Pipeline testen'}</b>
      <div className="hint">{main ? 'Leitidee, Bausteinmenü, Sequenz mit technischer Prüfung, Review und höchstens eine Revision. Echte KI-Aufrufe mit Kosten. „frei“ heißt: nicht vorgegeben.' : 'Leitidee zuerst, dann ein kontextbezogenes Bausteinmenü, dann die Sequenz mit technischer Prüfung. Echte KI-Aufrufe mit Kosten. Der bisherige Generator bleibt unverändert. „frei“ heißt: nicht vorgegeben.'}</div>
      <div className="meta" style={{ marginTop: 6 }}>Format</div><div className="row wrap" style={{ margin: '4px 0' }}><Tag on={fmt == null} onClick={() => setFormat(null)}>frei</Tag>{LP_FORMATS.map(([v, l]) => <Tag key={v} on={fmt === v} onClick={() => setFormat(v)}>{l}</Tag>)}</div>
      <div className="meta">Thema</div>{chips(LAB_THEMES.slice(0, 9), 'theme', true)}
      <div className="meta">Situation</div>{chips(LAB_SITUATIONS.slice(0, 6), 'situation', true)}
      <div className="meta">Körperbereich</div>{chips(Object.keys(LAB_FOCUS), 'focus', true)}
      <div className="meta">Level</div>{chips([[1, 'einfach'], [2, 'mittel'], [3, 'advanced']], 'level', true)}
      {fmt && <><div className="meta">{fmt === 'F' ? 'Dauer (Echtzeit, 30–120 Sek.)' : 'Trainingsdauer (' + (fmt === 'M' ? '2–10' : '3–15') + ' Min.)'}</div>
        <div className="row wrap" style={{ margin: '4px 0', alignItems: 'center' }}><Tag on={form.dur == null} onClick={() => f('dur', null)}>frei</Tag>{LP_DUR[fmt].map(v => <Tag key={v} on={form.dur === v} onClick={() => f('dur', v)}>{fmt === 'F' ? v + ' Sek.' : v / 60 + ' Min.'}</Tag>)}
          <input type="number" data-lp-dur value={form.dur == null ? '' : unitMin ? form.dur / 60 : form.dur} placeholder={unitMin ? 'Min.' : 'Sek.'} style={{ width: 64 }}
            onChange={e => f('dur', e.target.value === '' ? null : LABE.clampDur(fmt, unitMin ? +e.target.value * 60 : +e.target.value))} /></div></>}
      {fmt && fmt !== 'F' && <><div className="meta">Videodauer (15–60 Sek.)</div>{chips(LP_VIDEO.map(v => [v, v + ' Sek.']), 'videoSec', true)}</>}
      <div className="meta">Seiten</div>{chips(['symmetrisch', 'einseitig'], 'sides')}
      <textarea placeholder="Wunsch (optional), z. B. „mit Pendel“" value={form.wish} rows={2} onChange={e => { f('wish', e.target.value); setWishFrom(fmt); setWishOk(false); }} style={{ width: '100%', marginTop: 4 }} data-lp-wish />
      {(stale || wishConflict) && <div data-lp-wishcheck style={{ fontSize: 12, color: wishOk ? LAB_PROV_COL.abgeleitet : LAB_PROV_COL.offen, border: '1px solid currentColor', borderRadius: 4, padding: 6, marginTop: 4 }}>
        {stale && <div>Dieser Wunsch wurde für {labFmtName(wishFrom) || 'ein anderes Format'} geschrieben, gewählt ist {labFmtName(fmt) || 'kein Format'}.</div>}
        {wishConflict && <div>Widerspruch: {preview.conflicts.join(' · ')}</div>}
        {wishOk ? <div>Wunsch ausdrücklich bestätigt. Die Vorgaben haben Vorrang, die KI benennt den Widerspruch.</div>
          : <div className="row wrap" style={{ gap: 6, marginTop: 4 }}><Btn small onClick={() => { f('wish', ''); setWishFrom(null); }}>Wunsch entfernen</Btn><Btn small onClick={() => setWishOk(true)}>Trotzdem verwenden</Btn><span>oder den Text oben ändern</span></div>}</div>}
      <LpReqPanel form={form} setForm={setForm} state={state} update={update} />
      <div data-lp-applies style={{ fontSize: 12, marginTop: 6 }}><b>Es gilt:</b> {LP_FIELDS.filter(([k]) => k !== 'videoSec' || (fmt && fmt !== 'F')).map(([k, l]) => l + ' ' + (k === 'dur' ? (form.dur == null ? 'frei' : fmt === 'F' ? form.dur + ' Sek.' : form.dur / 60 + ' Min.') : k === 'videoSec' ? (form.videoSec == null ? 'frei' : form.videoSec + ' Sek.') : show(k))).join(' · ')} · Seiten {form.sides}{form.wish ? ' · Wunsch: „' + form.wish + '“' : ''}{LAB.normReq(form.req) ? <span data-lp-req-active> · Einschränkungen: {LAB.reqText(LAB.normReq(form.req))} (gelten nicht bei „Vollständig überraschen“)</span> : null}</div>
      {wishBlocked && <div data-lp-conflicts style={{ fontSize: 12, color: LAB_PROV_COL.offen, marginTop: 4 }}>Generieren und „Überraschen – Vorgaben bleiben“ sind gesperrt, bis der Wunsch angepasst, entfernt oder bestätigt ist.</div>}
      <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
        <Btn kind="primary" disabled={wishBlocked} onClick={() => go('gezielt')}>{busy ? 'Läuft …' : 'Generieren'}</Btn>
        <Btn disabled={wishBlocked} onClick={() => go('vorgaben')}>Überraschen – Vorgaben bleiben</Btn>
        <Btn onClick={() => go('komplett')}>Vollständig überraschen</Btn></div>
      <div className="hint" style={{ marginTop: 4 }}>Generieren: „frei“ entwickelt die KI selbst. Überraschen – Vorgaben bleiben: gesetzte Felder gelten, freie Felder werden zufällig gewählt. Vollständig überraschen: alle Einstellungen und der Wunsch werden ignoriert.</div>
    </div>
    {cur && <LpRun r={cur} state={state} update={update} gotoContent={gotoContent} openIdea={openIdea} onContent={onContent} />}
    {runs.length > 0 && <details className="card slim" style={{ marginTop: 8 }} data-lp-runs open={!main}><summary><b>Bisherige Läufe ({runs.length}{main ? ', volle Details der letzten 40' : ''})</b></summary>
      <div className="row wrap" style={{ marginTop: 4 }}><Btn small onClick={() => labDownload(lpExport(runs), 'joga-lab-pipeline-laeufe-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json')}>Läufe exportieren</Btn>
        <Btn small onClick={() => { try { navigator.clipboard.writeText(JSON.stringify(lpExport(runs))).then(() => alert('Kopiert'), () => alert('Kopieren nicht möglich')); } catch (e) { alert('Kopieren nicht möglich'); } }}>Kopieren</Btn></div>
      {runs.map(r => <div key={r.id} onClick={() => setOpenId(r.id)} style={{ cursor: 'pointer', fontSize: 13, marginTop: 4, fontWeight: r.id === openId ? 700 : 400 }}>
        {(r.created || '').slice(5, 16).replace('T', ' ')} · {labFmtName(r.params.format)} · {r.leit ? r.leit.title : '–'} · {r.status} · {lpSec(r.totalMs)} · {lpCt(r.totalCost || 0)}</div>)}</details>}
  </div>;
}

// ---------- Bewegungseinschränkungen (PR 1b): Eingabe, Trainingsprofil, Ergebnis ----------
const LP_REQ0 = { excl: [], equip: [], space: null };
const LP_SPACE = [[null, 'keine zusätzliche Einschränkung'], ['matte', 'Mattenfläche'], ['raum', 'zusätzliche Bewegungsfläche vorhanden']];
const lpTraining = (state) => (((state.labSettings || {}).training || {}).equip || []);
function LpReqPanel({ form, setForm, state, update }) {
  const r = form.req || LP_REQ0, prof = lpTraining(state), all = LAB.equipList(), active = LAB.normReq(r);
  const set = (x) => setForm({ ...form, req: { ...r, ...x } });
  const tog = (k, v) => set({ [k]: (r[k] || []).includes(v) ? r[k].filter(x => x !== v) : [...(r[k] || []), v] });
  const setProf = (eq) => update(s => ({ ...s, labSettings: { ...(s.labSettings || {}), training: { equip: eq, updated: new Date().toISOString() } } }));
  return <details data-lp-req style={{ marginTop: 6 }}><summary className="meta">Bewegungseinschränkungen (optional){active ? ': ' + LAB.reqText(active) : ''}</summary>
    <div style={{ fontSize: 13 }}>
      <div className="meta" style={{ marginTop: 4 }}>Ausschlüsse (einzeln kombinierbar)</div>
      <div className="row wrap" style={{ margin: '4px 0' }} data-lp-req-excl>{Object.entries(LAB.EXCL).map(([k, l]) => <Tag key={k} on={r.excl.includes(k)} onClick={() => tog('excl', k)}>ohne {l}</Tag>)}</div>
      <div className="meta">Verfügbare Trainingsgeräte für diesen Lauf (dürfen genutzt werden, müssen nicht)</div>
      <div className="row wrap" style={{ margin: '4px 0' }} data-lp-req-equip>{prof.length ? prof.map(e => <Tag key={e} on={r.equip.includes(e)} onClick={() => tog('equip', e)}>{e}</Tag>) : <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Trainingsprofil leer: keine Geräte.</span>}</div>
      <details data-lp-training><summary className="meta">Trainingsprofil: grundsätzlich verfügbare Geräte ({prof.length})</summary>
        <div className="hint">Aus den Geräten der Bewegungsbibliothek. Getrennt vom Produktionsprofil (Filmtechnik). Gilt nur, wenn du ein Gerät für einen Lauf auswählst.</div>
        <div className="row wrap" style={{ margin: '4px 0' }}>{all.map(e => <Tag key={e} on={prof.includes(e)} onClick={() => setProf(prof.includes(e) ? prof.filter(x => x !== e) : [...prof, e].sort((a, b) => a.localeCompare(b, 'de')))}>{e}</Tag>)}</div></details>
      <div className="meta">Platzbedarf</div>
      <div className="row wrap" style={{ margin: '4px 0' }} data-lp-req-space>{LP_SPACE.map(([v, l]) => <Tag key={String(v)} on={(r.space || null) === v} onClick={() => set({ space: v })}>{l}</Tag>)}</div>
      <div className="row wrap" style={{ gap: 6 }}><span data-lp-req-reset><Btn small onClick={() => setForm({ ...form, req: LP_REQ0 })}>Einschränkungen zurücksetzen</Btn></span>
        <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }} data-lp-req-summary>{active ? 'Aktiv: ' + LAB.reqText(active) : 'Keine Einschränkung aktiv: Generierung wie bisher.'}</span></div>
    </div></details>;
}
// Nur Darstellung: Die Gerätezeile ohne aktive Geräteauswahl ist keine Nutzeranforderung. Sie bleibt im Laufprotokoll erhalten
// und wird hier als Hinweis gezeigt; ein Verstoß („nicht erfüllt“) erscheint weiterhin als Statuszeile.
const lpEquipDefault = (r, x) => x.key === 'equip' && !((r.params.req || {}).equip || []).length && x.status !== 'nicht erfüllt';
function LpReqResult({ r }) {
  const res = r.result || {}, list = res.requirements || [], col = { 'technisch bestätigt': 'var(--ok)', 'fachliche Bestätigung erforderlich': LAB_PROV_COL.abgeleitet, 'nicht erfüllt': LAB_PROV_COL.offen };
  return <div data-lp-reqres style={{ fontSize: 13, marginTop: 4 }}><b>Anforderungen:</b> {LAB.reqText(r.params.req)}{r.params.reqSource ? ' (' + r.params.reqSource.kind + ')' : ''}
    {list.filter(x => !lpEquipDefault(r, x)).map(x => <div key={x.key} data-lp-reqstatus={x.status}>{x.label}: <span style={{ color: col[x.status] }}>{x.status}</span>{x.note ? <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}> · {x.note}</span> : null}</div>)}
    {list.some(x => lpEquipDefault(r, x)) && <div data-lp-req-equipdefault className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Geräte: keine ausgewählt · Bewegungen mit Trainingsgeräten bleiben wie bisher ausgeschlossen (Standard, technisch geprüft)</div>}
    {r.reqCheck && r.reqCheck.note && <div style={{ color: LAB_PROV_COL.abgeleitet }}>{r.reqCheck.note}</div>}
    {r.reqCheck && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Vorabprüfung: {r.reqCheck.moves} zulässige Bewegungen, {r.reqCheck.combos} Referenzabläufe.</div>}
    {r.revision && r.revision.requirements && r.revision !== res && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Nicht gewählte Fassung: {r.revision.requirements.map(x => x.label + ' ' + x.status).join(' · ')}</div>}
  </div>;
}

function LpRun({ r, state, update, gotoContent, openIdea, onContent }) {
  const rv = labRv(state);
  const res = r.result, L0 = r.leit;
  const col = r.status === 'gültig' ? 'var(--ok)' : r.status === 'läuft' ? undefined : LAB_PROV_COL.offen;
  const title = (r.finalReview && r.finalReview.name) || (L0 && L0.title) || labFmtName(r.params.format);
  return <div className="card" data-lp-run={r.id} style={{ marginTop: 8 }}>
    <div className="hook" data-lp-title>{title}</div>
    <div data-lp-status style={{ color: col, fontWeight: 700, marginTop: 2 }}>Status: {r.status}{r.error ? ' – ' + r.error : ''}</div>
    {(r.params.req || r.reqCheck) && <LpReqResult r={r} />}
    {r.readiness && <div data-lp-readiness style={{ fontSize: 13, marginTop: 2, color: r.readiness.level === 'überzeugend' ? 'var(--ok)' : r.readiness.level === 'brauchbar' ? LAB_PROV_COL.abgeleitet : LAB_PROV_COL.offen }}>KI-Einstufung: {r.readiness.text}</div>}
    {res && <div data-lp-seq style={{ marginTop: 8 }}><b>{r.review ? 'Finale Sequenz' : 'Sequenz'}</b> <LpSeq res={res} r={r} rv={rv} compact /></div>}
    {r.finalDescription && <div data-lp-final style={{ fontSize: 13, marginTop: 6 }}><b>Beschreibung:</b> {r.finalDescription}
      {(r.finalReview.descLanguage || []).length > 0 && <div style={{ color: LAB_PROV_COL.offen }}>Sprachhinweis: {r.finalReview.descLanguage.join('; ')}</div>}</div>}
    {r.status !== 'läuft' && res && (res.items || []).length > 0 && update && <LpActions r={r} state={state} update={update} gotoContent={gotoContent} openIdea={openIdea} onContent={onContent} />}
    <details style={{ marginTop: 10 }} data-lp-tech><summary className="meta">Technische Details: Briefing, Stufen, Kosten {lpCt(r.totalCost || 0)}, Laufzeit {lpSec(r.totalMs)}, Leitidee, Review, Revision</summary>
    <div className="meta" data-lp-brief style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>{lpModeName[r.params.mode] || (r.params.surprise ? 'Surprise Me (alt)' : 'Gezielt')} · {labFmtName(r.params.format)} · Thema {r.params.theme || 'frei'} · Situation {r.params.situation || 'frei'} · Körperbereich {r.params.focus || 'frei'} · Level {r.params.level} · Ziel {labMin(lpTarget(r.params))}{r.params.format !== 'F' ? ' · Video ' + r.params.videoSec + ' Sek.' : ''}{r.params.wish ? ' · Wunsch: ' + r.params.wish + (r.params.wishFormat && r.params.wishFormat !== r.params.format ? ' (geschrieben für ' + labFmtName(r.params.wishFormat) + ')' : '') + (r.params.wishConfirmed ? ' – ausdrücklich bestätigt' : '') : ''}
      {r.params.fixed && <><br />Vorgegeben: {r.params.fixed.map(lpFieldName).join(', ') || '–'} · frei: {r.params.free.map(lpFieldName).join(', ') || '–'}{(r.params.notes || []).length ? ' · ' + r.params.notes.join(', ') : ''}</>}
      {(r.params.conflicts || []).length > 0 && <><br /><span style={{ color: LAB_PROV_COL.offen }}>Widerspruch: {r.params.conflicts.join(' · ')}</span></>}
      <br />Engine-Version: {r.engineVersion || LABI.UNKNOWN}</div>
    <div data-lp-stages style={{ fontSize: 13, marginTop: 4 }}>{r.stages.map((s, i) => <div key={i}>{s.name}: {s.status} · {lpSec(s.ms)}{s.usage && s.usage.length ? ' · ' + lpCt(s.cost || 0) + ' · ' + s.usage.reduce((a, e) => a + e.in + e.cr + e.cw, 0) + ' Token rein, ' + s.usage.reduce((a, e) => a + e.out, 0) + ' raus' : s.ki ? ' · KI ohne gemeldete Token' : ' · lokal, ohne KI'}{s.note ? ' · ' + s.note : ''}{s.error ? ' · ' + (LAB_STAGE[s.error.stage] || s.error.stage) + ': ' + s.error.error : ''}</div>)}
      {r.status !== 'läuft' && <div><b>Gesamt: {lpSec(r.totalMs)} · {lpCt(r.totalCost || 0)}</b></div>}</div>
    {L0 && <div data-lp-leit style={{ marginTop: 8 }}><b>{L0.title || (r.params.format === 'F' ? 'Leitidee' : 'Ordnungsprinzip')}</b>
      {r.catalog && <details><summary className="meta">Bewegungskatalog ({r.catalog.length} Bausteine, Inspiration)</summary><div style={{ fontSize: 12 }}>{r.catalog.map(e => <div key={e.code}>{e.code} · {e.name}{(L0.anchors || []).some(a => a.key === e.key) ? ' ★' : ''}</div>)}</div></details>}
      <div style={{ fontSize: 13 }}>{L0.idea}</div>
      <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Prinzip: {L0.principle} · Motiv: {L0.motif} · Charakter: {L0.character}<br />Aufbau: {L0.structure}<br />Dynamik: {L0.dynamics} · Seiten: {L0.sides}{L0.dose ? ' · Dosis: ' + L0.dose : ''}<br />Unverwechselbar: {L0.distinct}<br />Vermeidet: {L0.avoid}<br />{L0.motifMovement ? <><b>Bewegung:</b> {L0.motifMovement}<br /></> : null}{(L0.anchors || []).length ? <><b>Tragende Bausteine:</b> {L0.anchors.map(a => (a.name || a.code + ' (unbekannt)') + ' – ' + a.role).join(' · ')}<br /></> : null}{L0.conflicts ? <><span style={{ color: LAB_PROV_COL.offen }}>Umgang mit Widersprüchen: {L0.conflicts}</span><br /></> : null}Familien: {(L0.families || []).join(', ') || '–'} · Ebenen: {(L0.planes || []).join(', ')}{(L0.unknownFamilies || []).length ? ' · unbekannte Familien verworfen: ' + L0.unknownFamilies.join(', ') : ''}</div></div>}
    {r.menu && <details style={{ marginTop: 6 }} data-lp-menu><summary className="meta">Bausteinmenü: {r.menu.log.moves} Bewegungen aus {r.menu.log.families} Familien (davon {r.menu.log.wild} außerhalb der Wunschfamilien), {r.menu.log.seqs} Teilsequenzen · Pool {r.menu.log.poolMoves} / {r.menu.log.poolSeqs} · {r.menu.log.dupSeqs} ähnliche Teilsequenzen aussortiert</summary>
      <div style={{ fontSize: 12 }}>{r.menu.entries.map(e => <div key={e.code}>{e.code} · {e.name} · {e.tier}{e.wild ? ' · Öffnung' : ''} · {LAB.POS[e.entry]} → {LAB.POS[e.exit]}</div>)}</div></details>}
    {res && <details style={{ marginTop: 6 }}><summary className="meta">Prüfdetails der finalen Sequenz (Reparaturen, Dosisanpassungen, Richtwerte, Begründungen)</summary><LpSeq res={res} r={r} rv={rv} /></details>}
    {r.review && <LpReview rv1={r.review} title="Review des Entwurfs" />}
    {r.revision && <details style={{ marginTop: 8 }} data-lp-draft><summary><b>Ursprünglicher Entwurf</b></summary><LpSeq res={r.draft} r={r} rv={rv} /></details>}
    {r.revision && <div className="card slim" data-lp-revision style={{ marginTop: 8 }}><b>Revision</b> · {r.revision.valid ? 'technisch gültig' : 'technisch ungültig'}
      {r.revision.leitChange && <div style={{ fontSize: 13 }}>Leitidee angepasst: {r.revision.leitChange}</div>}
      <div style={{ fontSize: 13 }}>{(r.revision.changes || []).map((c, i) => <div key={i}>· {c.what} – {c.why}</div>)}</div>
      {(!r.selection || r.selection.pick !== 'revision') && <details><summary className="meta">Revision ansehen</summary><LpSeq res={r.revision} r={r} rv={rv} /></details>}</div>}
    {r.review2 && <LpReview rv1={r.review2} title="Review der Revision" />}
    {r.revisionNeed && <div style={{ fontSize: 13 }}>Revision: {r.revisionNeed.revise ? 'ausgelöst' : 'nicht ausgelöst'} – {r.revisionNeed.why}</div>}
    {r.selection && <div data-lp-selection style={{ fontSize: 13, marginTop: 8 }}><b>Auswahl:</b> {r.selection.pick === 'revision' ? 'Revision' : 'Ursprünglicher Entwurf'} – {r.selection.why}</div>}
    {r.reviewError && <div style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>Review/Revision: {r.reviewError}</div>}
    </details>
  </div>;
}

// Maßgebliches Engine-Ergebnis für Idee, Drehansicht und Produktionsübernahme (Zeiten, Übergänge, Pausen, Status)
const lpEngineSnap = (r) => { const res = r.result, q = res.quality || {};
  return { items: LABI.compactItems(res.items), trans: (res.trans || []).map(t => ({ text: t.text || '', sideSwitch: !!t.sideSwitch })), timeline: res.timeline || [],
    trainSec: q.trainSec != null ? q.trainSec : res.exerciseSec, exerciseSec: q.exerciseSec != null ? q.exerciseSec : res.exerciseSec, videoSec: res.videoSec, restPer: res.restPer || 0, pauses: q.pauses || 0,
    target: lpTarget(r.params), valid: !!res.valid, status: r.status, hard: (res.hard || []).map(h => h.rule + ': ' + h.text) }; };
// Bewegungsdaten vollständig übernehmen (Variante, Seite, Dosis, Runden, einmalige Ausführung, Pausen, Clip); nur KI-Rohwerte bleiben im Lauf
const lpMoveOf = (x) => { const o = { ...x, label: '' }; delete o.kiDose; delete o.fn; return o; };
// Lauf als Idee in der bestehenden Struktur state.labIdeas. Feste ID je Lauf → keine Doppelanlage.
function lpIdeaFromRun(r) {
  const p = r.params, res = r.result;
  return { id: 'idea-' + r.id, runId: r.id, engineVersion: r.engineVersion || LABI.UNKNOWN, seq: LABI.seqKey(res.items), created: new Date().toISOString(),
    params: { format: p.format, theme: p.theme || '', situation: p.situation || '', focus: p.focus || 'Ganzkörper', level: p.level, videoSec: p.videoSec, exerciseSec: p.format === 'F' ? p.videoSec : p.exerciseSec, realtime: p.format === 'F', withStatement: false, excl: (p.req || {}).excl || [], equip: (p.req || {}).equip || [], ...(p.req && p.req.space ? { space: p.req.space } : {}), onlyApproved: false, engine: true },
    result: { title: (r.finalReview && r.finalReview.name) || (r.leit || {}).title || 'Movement-Engine-Idee', idea: r.finalDescription || (r.leit || {}).idea || '',
      moves: (res.items || []).map(lpMoveOf), hook: '', hooks: [], caption: '', hashtags: [], engineRun: true },
    engine: lpEngineSnap(r), saved: true, practical: 'nicht getestet', ki: true };
}
const lpIdeaOf = (s, runId) => (s.labIdeas || []).find(i => i.runId === runId) || null;
// Idee anlegen, falls noch keine existiert (nie doppelt). Bestehende Ideen werden nicht gekürzt.
const lpEnsureIdea = (s, r) => lpIdeaOf(s, r.id) ? s : { ...s, labIdeas: [lpIdeaFromRun(r), ...(s.labIdeas || [])] };
// Produktionsübernahme: vorhandene Idee und vorhandenes Piece wiederverwenden
function lpToProduction(s, r) {
  const s1 = lpEnsureIdea(s, r), idea = lpIdeaOf(s1, r.id);
  const exist = LABI.linkOf(s1, r.id).pieces.find(c => !c.variantOf || c.labRunId === r.id);
  if (exist) return s1.labIdeas.some(i => i.id === idea.id && i.pieceId) ? s1 : { ...s1, labIdeas: s1.labIdeas.map(i => i.id === idea.id ? { ...i, pieceId: exist.id } : i) };
  const n = labToPiece(idea, s1, { labRunId: r.id, evidence: 'JOGA Movement Engine (' + (r.engineVersion || LABI.UNKNOWN) + '), Lauf ' + r.id + '. Texte folgen mit dem Text-Schritt. Praktisch noch nicht getestet.' });
  return { ...s1, content: [...(s1.content || []), n], labIdeas: s1.labIdeas.map(i => i.id === idea.id ? { ...i, pieceId: n.id } : i) };
}

function LpActions({ r, state, update, gotoContent, openIdea, onContent }) {
  const st = LABI.statusOf(state, r.id), idea = st.idea;
  const piece = st.pieces.find(c => !c.variantOf) || st.pieces[0];
  const disc = st.status === 'Verworfen';
  const res = r.result, other = r.revision ? ((r.selection || {}).pick === 'revision' ? r.draft : r.revision) : null;
  const versions = [{ seq: LABI.seqKey(res.items), kind: 'original', label: 'Finale Sequenz', items: LABI.compactItems(res.items) }];
  if (other && other.items) versions.push({ seq: LABI.seqKey(other.items), kind: 'alternativ', label: (r.selection || {}).pick === 'revision' ? 'Ursprünglicher Entwurf' : 'Revision (nicht gewählt)', items: LABI.compactItems(other.items) });
  return <div data-lp-actions className="card slim" style={{ marginTop: 10, borderColor: 'var(--accent)' }}>
    <div className="row between" style={{ margin: 0 }}><b>Weiter mit diesem Ergebnis</b><span className="tag" data-lp-pstatus>{st.status}{disc && st.reached !== 'Generiert' ? ' (zuvor: ' + st.reached + ')' : ''}</span></div>
    <div className="row wrap" style={{ marginTop: 6, gap: 6 }}>
      {idea ? <Btn small onClick={() => openIdea && openIdea(idea.id)}>Als Idee gespeichert ✓{openIdea ? ' – öffnen' : ''}</Btn>
        : <Btn small kind="primary" data-lp-save onClick={() => update(s => lpEnsureIdea(s, r))}>Als Idee speichern</Btn>}
      {piece ? <Btn small onClick={() => gotoContent && gotoContent(piece.id)}>Im Produktionsplan öffnen{st.pieces.length > 1 ? ' (' + st.pieces.length + ' Pieces)' : ''}</Btn>
        : <Btn small data-lp-prod onClick={() => update(s => lpToProduction(s, r))}>In Produktion übernehmen</Btn>}
      {disc ? <Btn small onClick={() => update(s => ({ ...s, labFeedback: LABI.addEvent(s.labFeedback, r.id, { id: uid(), at: new Date().toISOString(), level: 'status', value: 'aktiv' }) }))}>Verwerfen aufheben</Btn>
        : <Btn small data-lp-discard onClick={() => update(s => ({ ...s, labFeedback: LABI.addEvent(s.labFeedback, r.id, { id: uid(), at: new Date().toISOString(), level: 'status', value: 'verworfen' }) }))}>Verwerfen</Btn>}
      {onContent && CE.validRun(r) && <span data-lp-content><Btn small onClick={() => onContent(r.id)}>Content-Konzept entwickeln</Btn></span>}
    </div>
    {piece && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Produktionsstatus wird aus dem Content-Plan abgeleitet ({piece.status}). Texte (Hook, Caption) folgen mit dem Text-Schritt.</div>}
    <LpFeedback runId={r.id} format={r.params.format} versions={versions} idea={idea} state={state} update={update} />
  </div>;
}

const lpStatusEvent = (update, runId, value) => update(s => ({ ...s, labFeedback: LABI.addEvent(s.labFeedback, runId, { id: uid(), at: new Date().toISOString(), level: 'status', value }) }));
// Bewertung und Status einer gespeicherten Engine-Idee (gleiche Ablage wie direkt nach der Generierung)
function LpIdeaPanel({ idea, state, update }) {
  const run = LABI.allRuns(state).find(x => x.id === idea.runId);
  const st = LABI.statusOf(state, idea.runId);
  const versions = [{ seq: run ? run.seq : idea.seq, kind: 'original', label: 'Generierte Sequenz', items: run ? run.items : null }];
  if (run && run.altSeq) versions.push({ seq: run.altSeq, kind: 'alternativ', label: run.altKind, items: null });
  return <div className="card slim" data-lp-ideapanel style={{ marginTop: 8, borderColor: 'var(--accent)' }}>
    <div className="row between" style={{ margin: 0 }}><b>JOGA Movement Engine</b><span className="tag">{st.status}</span></div>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Engine-Version {idea.engineVersion || LABI.UNKNOWN}{run ? ' · ' + (run.created || '').slice(0, 10) + ' · ' + run.status + (run.totalCost != null ? ' · ' + lpCt(run.totalCost) : '') : ''}. – Zeiten und Prüfhinweise weiter unten stammen aus dem bisherigen Prüfmodell der Ideenansicht; maßgeblich für INSIGHTS sind die Laufdaten. Änderst du unten Bewegungen oder Dosen, gilt das als angepasste Fassung.</div>
    <div className="row wrap" style={{ marginTop: 4 }}>{st.status === 'Verworfen' ? <Btn small onClick={() => lpStatusEvent(update, idea.runId, 'aktiv')}>Verwerfen aufheben</Btn> : <Btn small onClick={() => lpStatusEvent(update, idea.runId, 'verworfen')}>Verwerfen</Btn>}</div>
    <LpFeedback runId={idea.runId} format={idea.params.format} versions={versions} idea={idea} state={state} update={update} />
  </div>;
}

// Bewertung: schnell, optional, jederzeit änderbar. Jede Änderung ist ein neues Ereignis (Historie bleibt).
function LpFeedback({ runId, format, versions, idea, state, update }) {
  const evs = LABI.events(state, runId);
  const vs = versions.slice();
  if (idea && idea.result && LABI.seqKey(idea.result.moves) !== vs[0].seq && !vs.some(v => v.seq === LABI.seqKey(idea.result.moves))) vs.push({ seq: LABI.seqKey(idea.result.moves), kind: 'angepasst', label: 'In der Idee bearbeitete Fassung', items: LABI.compactItems(idea.result.moves) });
  const [vi, setVi] = useState(0);
  const v = vs[Math.min(vi, vs.length - 1)];
  const curC = LABI.latest(evs, 'creative', e => e.seq === v.seq);
  const [crit, setCrit] = useState(null), [note, setNote] = useState(null);
  const critNow = crit != null ? crit : (curC ? curC.critique || [] : []), noteNow = note != null ? note : (curC ? curC.note || '' : '');
  const add = (ev) => update(s => ({ ...s, labFeedback: LABI.addEvent(s.labFeedback, runId, { id: uid(), at: new Date().toISOString(), seq: v.seq, seqKind: v.kind, ...ev }) }));
  const saveC = (value) => { add({ level: 'creative', value, critique: critNow, note: noteNow }); setCrit(null); setNote(null); };
  const dirtyC = curC && (crit != null || note != null);
  // Praktisch: unabhängig von der kreativen Bewertung; Bezug auf generierte oder angepasste Fassung
  const curP = LABI.latest(evs, 'practical');
  const [pr, setPr] = useState(null);
  const prNow = pr || { value: curP ? curP.value : 'offen', adapted: curP ? curP.seqKind === 'angepasst' : false, actualSec: curP ? curP.actualSec || '' : '', changedMoves: curP ? curP.changedMoves || '' : '', changedDoses: curP ? curP.changedDoses || '' : '', transitionIssues: curP ? curP.transitionIssues || '' : '', note: curP ? curP.note || '' : '' };
  const setP = (k, x) => setPr({ ...prNow, [k]: x });
  const adaptedIdea = vs.find(x => x.kind === 'angepasst');
  const saveP = () => { const a = prNow.adapted;
    add({ level: 'practical', value: prNow.value, seq: a ? (adaptedIdea ? adaptedIdea.seq : 'angepasst:' + vs[0].seq) : vs[0].seq, seqKind: a ? 'angepasst' : 'original', items: a && adaptedIdea ? adaptedIdea.items : undefined, basedOn: vs[0].seq,
      actualSec: prNow.actualSec === '' ? null : +prNow.actualSec, changedMoves: prNow.changedMoves, changedDoses: prNow.changedDoses, transitionIssues: prNow.transitionIssues, note: prNow.note }); setPr(null); };
  const fields = LABI.practicalFieldsFor(format), crits = LABI.critiqueFor(format);
  const time = (e) => (e.at || '').slice(0, 16).replace('T', ' ');
  return <div data-lp-feedback style={{ marginTop: 8 }}>
    {vs.length > 1 && <div className="row wrap" style={{ margin: '2px 0 4px' }}><span className="meta">Bewertete Fassung</span>{vs.map((x, i) => <Tag key={x.seq} on={i === vi} onClick={() => { setVi(i); setCrit(null); setNote(null); }}>{x.label}</Tag>)}</div>}
    <div className="meta">Deine Bewertung{v.kind !== 'original' ? ' · ' + v.label + ' (zählt nicht als Bewertung der generierten Sequenz)' : ''}{!curC ? ' · noch unbewertet' : ' · ' + time(curC)}</div>
    <div className="row wrap" style={{ margin: '4px 0' }} data-lp-creative>{LABI.CREATIVE.map(([k, l]) => <Tag key={k} on={curC && curC.value === k} onClick={() => saveC(k)}>{l}</Tag>)}</div>
    <details data-lp-crit><summary className="meta">Kritikpunkte und Notiz (optional){critNow.length ? ' · ' + critNow.length + ' gewählt' : ''}</summary>
      <div className="row wrap" style={{ margin: '4px 0' }}>{crits.map(([k, l]) => <Tag key={k} on={critNow.includes(k)} onClick={() => setCrit(critNow.includes(k) ? critNow.filter(x => x !== k) : [...critNow, k])}>{l}</Tag>)}</div>
      <textarea rows={2} value={noteNow} placeholder="Notiz (optional)" onChange={e => setNote(e.target.value)} style={{ width: '100%' }} />
      {!curC && (crit != null || note != null) && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Wird mit der Bewertung oben gespeichert.</div>}
      {dirtyC && <Btn small onClick={() => saveC(curC.value)}>Ergänzung speichern</Btn>}
    </details>
    <div className="meta" style={{ marginTop: 8 }}>Praktisch ausprobiert{curP ? ' · ' + time(curP) + (curP.seqKind === 'angepasst' ? ' · angepasste Fassung' : '') : ''}</div>
    <div className="row wrap" style={{ margin: '4px 0' }} data-lp-practical>{LABI.PRACTICAL.map(([k, l]) => <Tag key={k} on={prNow.value === k} onClick={() => setP('value', k)}>{l}</Tag>)}</div>
    {prNow.value !== 'offen' && <div data-lp-practical-detail>
      <label className="meta" style={{ display: 'flex', gap: 6, alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}><input type="checkbox" checked={prNow.adapted} onChange={e => setP('adapted', e.target.checked)} style={{ width: 18, height: 18 }} /> Ich habe eine angepasste Fassung ausprobiert{adaptedIdea ? ' (bearbeitete Idee wird als Fassung gespeichert)' : ''}</label>
      {fields.includes('actualSec') && <label className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Tatsächliche Dauer (Sek.) <input type="number" value={prNow.actualSec} onChange={e => setP('actualSec', e.target.value)} style={{ width: 80 }} /></label>}
      {fields.includes('changedMoves') && <input value={prNow.changedMoves} placeholder="Geänderte Bewegungen (optional)" onChange={e => setP('changedMoves', e.target.value)} />}
      {fields.includes('changedDoses') && <input value={prNow.changedDoses} placeholder="Geänderte Dosierungen (optional)" onChange={e => setP('changedDoses', e.target.value)} />}
      {fields.includes('transitionIssues') && <input value={prNow.transitionIssues} placeholder="Probleme bei Übergängen (optional)" onChange={e => setP('transitionIssues', e.target.value)} />}
      <textarea rows={2} value={prNow.note} placeholder="Persönliche Anmerkungen (optional)" onChange={e => setP('note', e.target.value)} style={{ width: '100%' }} />
    </div>}
    {pr && <Btn small kind="primary" data-lp-psave onClick={saveP}>Praktische Erfahrung speichern</Btn>}
    {evs.length > 0 && <details style={{ marginTop: 6 }} data-lp-history><summary className="meta">Bewertungshistorie ({evs.length})</summary><div style={{ fontSize: 12 }}>{evs.slice().reverse().map(e => <div key={e.id}>{time(e)} · {e.level === 'creative' ? 'Kreativ: ' + LABI.label(LABI.CREATIVE, e.value) + ((e.critique || []).length ? ' · ' + e.critique.map(c => LABI.label(LABI.CRITIQUE, c)).join(', ') : '') : e.level === 'practical' ? 'Praktisch: ' + LABI.label(LABI.PRACTICAL, e.value) + (e.actualSec ? ' · ' + e.actualSec + ' Sek.' : '') : 'Status: ' + e.value}{e.seqKind && e.seqKind !== 'original' ? ' · ' + LABI.SEQ_KIND[e.seqKind] : ''}{e.note ? ' · „' + e.note + '“' : ''}</div>)}</div></details>}
  </div>;
}

function LpReview({ rv1, title }) {
  return <div className="card slim" data-lp-review style={{ marginTop: 8 }}><b>{title}</b> · Note {rv1.score != null ? rv1.score : rv1.overall}/5 (Mittel der Kriterien; KI-Gesamt {rv1.overall}) · {rv1.assessment || rv1.verdict}{rv1.ideaViable === false ? ' · Leitidee nicht tragfähig' : ''}
    <div style={{ fontSize: 12, marginTop: 2 }}>{(rv1.criteria || []).map((c, i) => <div key={i}>{c.name}: {c.score}/5 – {c.note}</div>)}</div>
    {(rv1.strengths || []).length > 0 && <div style={{ fontSize: 13, marginTop: 4 }}><b>Stärken:</b> {rv1.strengths.join(' · ')}</div>}
    {(rv1.weaknesses || []).length > 0 && <div style={{ fontSize: 13, marginTop: 4 }}><b>Kritik:</b>{rv1.weaknesses.map((w, i) => <div key={i} style={w.dropped ? { textDecoration: 'line-through', opacity: 0.6 } : null}>· [{w.severity}{w.correctable === false ? ', nicht korrigierbar' : ''}] {w.steps && w.steps.length ? 'Schritt ' + w.steps.join('/') + ': ' : ''}{w.issue} → {w.fix}{w.dropped ? ' (verworfen: ' + w.dropped + ')' : ''}</div>)}</div>}
    {rv1.ideaNote && <div style={{ fontSize: 13 }}>Leitidee: {rv1.ideaNote}</div>}
    {((rv1.language || []).length + (rv1.appLanguage || []).length) > 0 && <div style={{ fontSize: 13, color: LAB_PROV_COL.abgeleitet }}>Sprache: {(rv1.appLanguage || []).concat(rv1.language || []).join(' · ')}</div>}
  </div>;
}

function LpSeq({ res, r, rv, compact }) {
  const pct = (x) => Math.round(x * 100) + ' %';
  if (compact) return <div data-lp-seqc>
    {/* Gestaltung: je Bewegung ein Block (Nummer, Name, Dosierung); der Übergang steht als eigene Zeile zwischen den Blöcken und führt in die folgende Bewegung */}
    <div className="seq">{res.items.map((x, i) => { const m = LAB.effItem(x, rv); const t = i > 0 ? res.trans[i - 1] : null;
      return <React.Fragment key={i}>{t && t.text ? <div className="seq-trans"><span className="seq-trans-l">Übergang</span>{t.sideSwitch ? 'Seitenwechsel · ' : ''}{t.text}</div> : null}
        <div className="seq-move"><span className="seq-n">{i + 1}</span><span className="seq-name">{m ? m.name : x.id}{labSideName(x, m)}</span><span className="seq-dose">{m ? lpDose(m, r.params, x) : ''}</span>{x.restAfter && res.restPer ? <span className="seq-rest">danach {res.restPer} Sek. Pause</span> : null}</div></React.Fragment>; })}</div>
    {!res.valid && res.hard.map((h, i) => <div key={i} style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>Harte Regel · {h.rule}: {h.text}</div>)}
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>{res.valid ? 'Technisch gültig' : 'Nicht gültig'} · Trainingsdauer {labMin(res.quality.trainSec)} (Ziel {labMin(lpTarget(r.params))}){r.params.format === 'F' ? '' : ' · Video geplant ' + labMin(res.videoSec)}{(res.repairs.length + (res.doseChanges || []).length) ? ' · ' + res.repairs.length + ' Reparaturen, ' + (res.doseChanges || []).length + ' Dosisanpassungen (Details unten)' : ''}</div>
  </div>;
  return <div>
      <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>({res.chosen})</span>
      <div style={{ fontSize: 13, marginTop: 2 }}><span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Begründung der KI zum Entwurf{((res.doseChanges || []).length + res.repairs.length + res.flags.filter(f => f.metric === 'funktion').length) ? ' (bezieht sich auf den Entwurf, Abweichungen siehe unten)' : ''}: </span>{res.choreo.realization}</div>
      <div style={{ fontSize: 13, marginTop: 4 }}>{res.items.map((x, i) => { const m = LAB.effItem(x, rv); const t = i > 0 ? res.trans[i - 1] : null; const k = res.quality.kinds[i];
        return <div key={i} style={{ marginTop: 3 }}>{t && t.text ? <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>↳ {t.sideSwitch ? 'Seitenwechsel · ' : ''}{t.text}</div> : null}
          {i + 1}. {m ? m.name : x.id}{labSideName(x, m)} – {m ? lpDose(m, r.params, x) : ''}{x.kiDose != null && x.kiDose !== x.dose ? ' (KI: ' + x.kiDose + ')' : ''} · <i>{k === 'dyn' ? 'Bewegung' : k === 'passage' ? 'Durchgang' : 'gehalten'}</i>{x.fn ? ' (KI: ' + x.fn + ')' : ''} · Stufe {res.tiers[i]}{x.repair ? ' · Reparatur' : ''}</div>; })}</div>
      <details style={{ marginTop: 4 }}><summary className="meta">Begründungen der KI je Schritt</summary><div style={{ fontSize: 12 }}>{(res.choreo.steps || []).map((s, i) => <div key={i}>{s.code}{s.side ? ' ' + s.side : ''} · {s.function}: {s.why}</div>)}</div></details>
      <div data-lp-valid style={{ marginTop: 6, color: res.valid ? 'var(--ok)' : LAB_PROV_COL.offen }}><b>{res.valid ? 'Technisch gültig' : 'Nicht gültig – harte Regel verletzt'}</b></div>
      {res.hard.map((h, i) => <div key={i} style={{ fontSize: 13, color: LAB_PROV_COL.offen }}>Harte Regel · {h.rule}: {h.text}</div>)}
      {res.flags.map((f, i) => <div key={i} style={{ fontSize: 13, color: LAB_PROV_COL.abgeleitet }}>Richtwert · {f.text}{f.justified ? ' – Begründung der KI: ' + f.justified : ''}</div>)}
      {(res.repairs.length + res.expandLog.length + res.doseNotes.length + (res.doseChanges || []).length + (res.stepFixes || []).length + (res.videoNote ? 1 : 0)) > 0 && <div data-lp-repairs style={{ fontSize: 13, marginTop: 4 }}><b>Reparaturen und Anpassungen</b>
        {res.expandLog.map((l, i) => <div key={'e' + i}>· {l.text}</div>)}{res.repairs.map((l, i) => <div key={'r' + i}>· {l.text}</div>)}
        {(res.stepFixes || []).map((c, i) => <div key={'f' + i} data-lp-stepfix>· {c.kind === 'mehrdeutig' ? 'Mehrdeutig, verworfen' : 'Korrigiert'}{c.step ? ' (Schritt ' + c.step + ')' : ''}: {c.text}</div>)}
        {res.videoNote && <div>· {res.videoNote}</div>}
        {(res.doseChanges || []).map((c, i) => <div key={'c' + i} data-lp-dosechange>· Dosis {c.name}: {c.from == null ? '–' : c.from} → {c.to} {c.unit} ({c.reason}){c.afterRepair ? ', nach Reparatur' : ''}</div>)}
        {res.doseNotes.map((l, i) => <div key={'d' + i}>· Dosis: {l}</div>)}</div>}
      {(res.tries || []).length > 1 && <div style={{ fontSize: 13, marginTop: 4 }}>Versuche: {res.tries.map(t => t.label.split(' (')[0] + (t.valid ? ' gültig' : ' ungültig (' + t.hard.length + ')')).join(' · ')}</div>}
      <div className="meta" data-lp-quality style={{ textTransform: 'none', letterSpacing: 0, marginTop: 6 }}>Trainingsdauer {labMin(res.quality.trainSec)} (Übungszeit {labMin(res.quality.exerciseSec != null ? res.quality.exerciseSec : res.exerciseSec)}{res.quality.restSec ? ' + Erholung ' + res.quality.pauses + ' × ' + res.quality.restPer + ' Sek.' : ''}; Ziel {labMin(lpTarget(r.params))}) · Video {r.params.format === 'F' ? labMin(res.videoSec) + ' (Echtzeit)' : 'geplant ' + labMin(res.videoSec) + ' (Wunsch ' + r.params.videoSec + ' Sek., getrennt von der Trainingsdauer)'} · Dynamisch {pct(res.quality.dynShare)} · gehalten {res.quality.holds} (max. {res.quality.maxHoldRun} am Stück) · Durchgänge {res.quality.passages} · Familien {res.quality.families} · Motive {res.quality.motifs.join(', ') || '–'} · Ebenen {res.quality.planes.join(' → ')} · Positionsschritte {res.quality.posChanges} · Nähe zur Referenz {pct(res.quality.originality.share)}{res.quality.originality.name ? ' („' + res.quality.originality.name + '“, ' + res.quality.originality.run + ' gleiche Schritte am Stück)' : ''}</div>
    
  </div>;
}

