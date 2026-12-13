// JOGA LAB – Generator (Version 1). Regeln und Zeiten lokal, kreative Teile über /api/joga (Claude Sonnet 4.6).
const LAB_THEMES = ['Körperpflege', 'Steifheit', 'Beweglichkeit', 'Älter werden', 'Kraft', 'Körperkontrolle', 'Koordination', 'Gleichgewicht', 'Regeneration', 'Bewegungsmangel', 'Sitzender Alltag', 'Gewohnheiten', 'Selbstständigkeit im Alter', 'Spaß an Bewegung', 'Anfangen', 'Dranbleiben', 'Bewegung ohne Leistungsdruck'];
const LAB_SITUATIONS = ['Morgens', 'Abends', 'Morgens und abends', 'Nach dem Aufstehen', 'Nach langem Sitzen', 'Nach acht Stunden am Schreibtisch', 'Vor dem Sport', 'Nach dem Sport', 'Zu Hause', 'Zwischendurch', 'Ohne konkreten Anlass'];
const LAB_FOCUS = { 'Ganzkörper': null, 'Hüfte': /hüft|taube|90\/90|lunge|schmetterling|frosch|happy|figure|eidechse|hocke|ape|krieger|warrior/i, 'Wirbelsäule': /wirbel|rotation|twist|katze|cat|welle|open book|sphinx|kobra|upward|vorbeuge|brücke/i,
  'Schultern': /schulter|brust|down dog|delfin|plank|stütz|thread|puppy|heart/i, 'Beine': /bein|hocke|squat|lunge|krieger|wade|hamstring|beinrückseite/i, 'Core': /core|plank|stütz|hollow|dead bug|beast|bär|krabbe/i };
const LAB_FORMATS = [['S', 'Daily Stretch'], ['M', 'Daily Moves'], ['F', 'Mini Flow'], ['MS', 'Mini Statement']];
const LAB_EXCL = [['hand', 'Ohne Handstütz'], ['knie', 'Ohne kniende Positionen'], ['spruenge', 'Ohne Sprünge'], ['umkehr', 'Ohne Umkehrhaltungen'], ['rueckbeuge', 'Ohne intensive Rückbeugen'], ['balance', 'Ohne Balanceübungen']];
const LAB_PRICE = { in: 3, out: 15, cacheRead: 0.3, cacheWrite: 3.75 }; // USD pro Million Token, Claude Sonnet 4.6
const LAB_EX_DEFAULT = { S: 300, M: 300, F: 60 };
const LAB_RANK = ['ST', 'STB', 'W1', 'W2', 'TRI', 'EB', 'LU', 'HO', 'LL', 'KN', 'FS', 'VF', 'BE', 'DD', 'PL', 'UD', 'UA', 'SPH', 'SPU', 'TA', 'S9', 'SI', 'RT', 'KR', 'SE', 'BA', 'RU'];
const labPick = (a) => a[Math.floor(Math.random() * a.length)];
const labNorm = (t) => (t || '').toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3);
function labSimilar(a, b) { const x = new Set(labNorm(a)), y = new Set(labNorm(b)); if (!x.size || !y.size) return 0; let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return n / Math.min(x.size, y.size); }

// KI-Aufruf als Hintergrund-Auftrag: Netlify bricht normale Functions nach 10 Sekunden ab, eine ganze Idee dauert länger.
// Fehler tragen eine Stufe (stage), damit Erreichbarkeit, API, Abschneiden, Format und Schema getrennt sichtbar sind.
const LAB_STAGE = { netz: 'Server nicht erreichbar', start: 'Hintergrundfunktion startet nicht', pin: 'PIN', zeit: 'Zeitüberschreitung', konfiguration: 'Konfiguration', api: 'Fehler der Claude-API',
  abgeschnitten: 'Antwort abgeschnitten', format: 'Keine strukturierte Antwort', schema: 'Antwort passt nicht zum Schema', intern: 'Interner Fehler', anfrage: 'Ungültige Anfrage' };
class LabError extends Error { constructor(rec) { super(rec.error || 'KI-Fehler'); this.rec = rec; } }
const labSleep = (ms) => new Promise(r => setTimeout(r, ms));
async function labKi(type, params, opts = {}) {
  const jobId = 'lab-' + Date.now().toString(36) + '-' + uid();
  const t0 = Date.now();
  let r;
  try { r = await fetch('/.netlify/functions/lab-background', { method: 'POST', headers: api.headers(), body: JSON.stringify({ jobId, type, params }) }); }
  catch (e) { throw new LabError({ status: 'error', stage: 'netz', type, error: 'App-Server nicht erreichbar: ' + e.message }); }
  if (r.status === 401) throw new LabError({ status: 'error', stage: 'pin', type, error: 'PIN falsch' });
  if (!r.ok) throw new LabError({ status: 'error', stage: 'start', type, error: 'Hintergrundfunktion antwortet mit HTTP ' + r.status + (r.status === 404 ? ' (nicht ausgeliefert?)' : '') });
  const limit = opts.timeoutMs || 300000; // inkl. eines zweiten Versuchs mit höherem Token-Limit
  while (Date.now() - t0 < limit) {
    await labSleep(opts.pollMs || 1500);
    let rec;
    try { const q = await fetch('/api/lab-job?id=' + jobId, { headers: api.headers(), cache: 'no-store' }); rec = await q.json(); }
    catch (e) { continue; }
    if (rec.status === 'done') return { json: rec.json, usage: rec.usage, usageParts: rec.usageParts, truncRetry: !!rec.truncRetry, ms: rec.ms };
    if (rec.status === 'error') throw new LabError({ ...rec, type });
    if (rec.status === 'pending' && Date.now() - t0 > 25000) throw new LabError({ status: 'error', stage: 'start', type, error: 'Hintergrundfunktion hat nach 25 Sek. nicht begonnen' });
  }
  throw new LabError({ status: 'error', stage: 'zeit', type, error: 'Keine Antwort nach ' + Math.round(limit / 1000) + ' Sek.' });
}
const labUsageEntry = (type, u, phase, run) => ({ at: new Date().toISOString(), type, phase: phase || type, run: run || null, in: u.input_tokens || 0, out: u.output_tokens || 0, cr: u.cache_read_input_tokens || 0, cw: u.cache_creation_input_tokens || 0 });
// Ein Aufruf kann aus zwei API-Anfragen bestehen (abgeschnitten → Wiederholung). Beide werden getrennt erfasst.
const labUsageEntries = (type, d, phase, run) => (d && d.usageParts && d.usageParts.length ? d.usageParts.map(x => labUsageEntry(type, x.usage || {}, phase + (x.note ? ' · ' + x.note : ''), run)) : d && d.usage ? [labUsageEntry(type, d.usage, phase, run)] : []);
const LAB_PHASE = { labSequenz: 'Bewegungsfolge', labContent: 'Texte', labStatement: 'Statement', labText: 'Einzelfeld neu', labIdee: 'Idee (alt)' };
const labCost = (e) => (e.in * LAB_PRICE.in + e.out * LAB_PRICE.out + e.cr * LAB_PRICE.cacheRead + e.cw * LAB_PRICE.cacheWrite) / 1e6;

// Kandidaten: passend zu Format, Level, Ausschlüssen, Equipment; abgelehnte nie; wahlweise nur freigegebene
function labCandidates(p, rv) {
  const opt = { format: p.format, excl: p.excl, equip: p.equip, level: p.level };
  const noForce = p.level < 3 ? ['Balance', 'Umkehrhaltungen', 'Armbalancen'] : [];
  return LAB.MOVES.map(m => LAB.eff(m.id, rv)).filter(m => m.review !== 'abgelehnt' && m.review !== 'korrektur' && m.count !== 'offen' && !m.genLock && !(m.practical && !m.practicalOk) && m.prio <= 2 && m.fmt.includes(p.format) && m.lvl <= p.level && !noForce.includes(m.fam)
    && LAB.excluded(m, opt).length === 0 && (!p.onlyApproved || m.review === 'frei')
    // Bibliothek V3: neue Bewegungen erst nach fachlicher Freigabe; Bewegungen mit Pflicht-Variante erst, wenn der Generator Varianten wählen kann (P1-d)
    && !(m.lib === 3 && m.review !== 'frei') && !m.variantRequired);
}
function labMoveLine(m, fmt) {
  const d = LAB.doseFor(m, fmt) || {};
  return [m.id, m.name, LAB.POS[m.pos], m.inp.map(x => LAB.POS[x]).join('/'), m.out.map(x => LAB.POS[x]).join('/'), m.art, m.side + (m.count ? ' (' + m.count + ')' : ''),
    d.t ? d.min + '–' + d.max + (d.t === 'w' ? ' Wdh.' : ' Sek.') : '–', d.t === 'w' ? (d.spr || 3) : '–', m.fam, [m.load.h, m.load.k, m.load.s, m.load.r].join('/'), m.review === 'frei' ? '✓' : ''].join(' | ');
}
// Ohne KI: nur ein regelbasierter Bewegungsvorschlag, ausdrücklich ohne Texte.
function labRuleSequence(p, rv) {
  let c = labCandidates(p, rv);
  const rx = LAB_FOCUS[p.focus]; if (rx) { const f = c.filter(m => rx.test(m.name + ' ' + m.fam)); if (f.length >= 4) c = f; }
  c = c.slice().sort(() => Math.random() - 0.5);
  const out = [], fams = {};
  if (p.format === 'F') {
    let cur = labPick(c.filter(m => ['ST', 'STB', 'W1', 'LU', 'HO'].includes(m.pos)).concat(c).slice(0, 5)); if (!cur) return [];
    out.push(cur); fams[cur.fam] = 1;
    while (out.length < 7) {
      const nx = c.find(m => !out.includes(m) && !fams[m.fam] && (() => { const r = LAB.bestRoute(cur, m); return r && r.length <= 2; })());
      if (!nx) break; out.push(nx); fams[nx.fam] = 1; cur = nx;
    }
  } else {
    for (const m of c) { if (out.length >= 6) break; if ((fams[m.fam] || 0) >= 1) continue; out.push(m); fams[m.fam] = 1; }
    out.sort((a, b) => LAB_RANK.indexOf(b.pos) - LAB_RANK.indexOf(a.pos)); // vom Boden nach oben
  }
  let items = out.map(m => ({ id: m.id, dose: null, clip: null, label: '' }));
  return labShape(items, p, rv).items;
}

const labOpt = (p, r) => ({ format: p.format, excl: p.excl, equip: p.equip, level: p.level, realtime: !!p.realtime, targetSec: p.realtime ? p.videoSec : p.exerciseSec, videoTarget: p.videoSec, minMoves: 3,
  statementPlan: r && r.statementPlan ? r.statementPlan : null, texts: r ? { Hook: r.hook, 'Hook-Alternativen': (r.hooks || []).join(' | '), Covertext: r.cover, Caption: r.caption, Statement: r.statement, Voiceover: r.voiceover } : null });
// Sequenz formen: Daily Stretch / Daily Moves nach Lage gruppieren, dann Dosierungen an die Zieldauer anpassen
function labShape(items, p, rv) {
  let regrouped = false;
  if (p.format === 'S' || p.format === 'M') { const g = LAB.groupByPosition(items, rv); items = g.items; regrouped = g.changed; }
  const f = LAB.fitToTarget(items, labOpt(p), rv);
  return { items: f.items, notes: f.notes, regrouped };
}
const labOv = (x, m, fmt) => m ? LAB.overlayText({ label: x.label != null ? x.label : x.overlay, dose: x.dose, side: x.side }, m, fmt) : '';
const labStatementSec = (p) => p.format === 'MS' ? p.videoSec : p.withStatement ? Math.max(5, Math.min(10, Math.round(p.videoSec * 0.3))) : 0;
// Videolänge auf die Bewegungen verteilen. Fehlen Clips oder weicht die Summe um mehr als 20 % ab, wird verteilt:
// 2 Sek. für den Einstieg, der Rest anteilig (Wiederholungen etwas länger als Haltungen), mindestens 2 Sek. je Bewegung.
// Bei Echtzeit-Flows ist der Clip die Übungszeit der Bewegung.
function labDistributeClips(moves, p, rv) {
  if (!moves.length) return moves;
  if (p.realtime) { const v = LAB.validate(moves, { format: p.format, realtime: true }, rv); return moves.map((x, i) => ({ ...x, clip: v.timeline[i].total })); } // Echtzeit: Bewegung + Seitenwechsel + Übergang davor
  const target = Math.max(moves.length * 2, (p.videoSec || 30) - LAB.T_INTRO - (p._stmtSec || 0));
  const sum = moves.reduce((s, x) => s + (x.clip || 0), 0);
  if (moves.every(x => x.clip != null) && Math.abs(sum - target) <= target * 0.2) return moves;
  const w = moves.map(x => { const m = LAB.effItem(x, rv); return m && (LAB.doseFor(m, p.format) || {}).t === 'w' ? 1.3 : 1; });
  const tw = w.reduce((a, b) => a + b, 0);
  const out = moves.map((x, i) => ({ ...x, clip: Math.max(2, Math.round(target * w[i] / tw)) }));
  const diff = target - out.reduce((s, x) => s + x.clip, 0);
  if (diff) out[out.length - 1] = { ...out[out.length - 1], clip: Math.max(2, out[out.length - 1].clip + diff) };
  return out;
}
function labParamsFromForm(f, surprise, history) {
  const p = { ...f };
  if (surprise) {
    const last = (history[0] || {}).params || {};
    p.format = labPick(['S', 'M', 'F', 'MS', 'S', 'M', 'F'].filter(x => x !== last.format));
    p.theme = labPick(LAB_THEMES); p.situation = labPick(LAB_SITUATIONS); p.focus = labPick(Object.keys(LAB_FOCUS));
    p.withStatement = p.format !== 'MS' && Math.random() < 0.4;
    p.videoSec = p.format === 'F' ? labPick([30, 45, 60]) : p.format === 'MS' ? 15 : labPick([20, 30, 45]);
    p.exerciseSec = p.format === 'F' ? p.videoSec : labPick([180, 300, 600]);
    p.realtime = p.format === 'F';
  }
  return p;
}
const labFmtName = (f) => (LAB_FORMATS.find(x => x[0] === f) || [f, f])[1];
// "+ Statement" nur bei Bewegungsformaten. Ein Mini Statement ist bereits ein Statement.
const labFmtLabel = (p) => labFmtName(p.format) + (p.withStatement && p.format !== 'MS' ? ' + Statement' : '');
const labMin = (s) => s >= 120 ? (Math.round(s / 6) / 10).toString().replace('.', ',') + ' Min.' : Math.round(s) + ' Sek.'; // unter 2 Min. sekundengenau

const labLogEntry = (rec) => ({ at: new Date().toISOString(), type: rec.type, stage: rec.stage, error: rec.error, raw: rec.raw || '', ms: rec.ms || null, stopReason: rec.stopReason || null });
const LAB_INSTRUCTION = /\b(hook|sprich|sag |einsprechen|voiceover:|regie)/i;
// Inhaltliche Prüfungen nach der Generierung. Ergebnis: Liste von Problemen (Text). Leere Liste = ok.
function labContentProblems(r, p, dur, statements) {
  const probs = [];
  if (r.statement) {
    const sim = statements.map(s => [s, labSimilar(r.statement, s)]).sort((a, b) => b[1] - a[1])[0];
    r.similar = sim && sim[1] >= 0.6 ? sim[0] : null;
    if (r.similar) probs.push('Statement ist fast identisch mit „' + r.similar + '“. Entwickle einen neuen Gedanken.');
    const sec = p.format === 'MS' ? p.videoSec : (r.statementPlan && r.statementPlan.sec) || labStatementSec(p);
    const wb = LAB.wordBudget(sec), wc = LAB.wordCount(r.statement);
    if (wc > wb * 1.2) probs.push('Statement hat ' + wc + ' Wörter, höchstens ' + wb + ' für ' + sec + ' Sek.');
  }
  if (r.voiceover && LAB_INSTRUCTION.test(r.voiceover)) probs.push('Voiceover enthält eine Anweisung statt des gesprochenen Textes.');
  if (r.cover && LAB.wordCount(r.cover) > 8) probs.push('Covertext ist zu lang (' + LAB.wordCount(r.cover) + ' Wörter), höchstens 6 Wörter Thumbnail-Text.');
  if (dur) LAB.checkClaims({ Hook: r.hook, 'Hook-Alternativen': (r.hooks || []).join(' | '), Covertext: r.cover, Caption: r.caption, Statement: r.statement, Voiceover: r.voiceover }, dur).forEach(c => probs.push(c.text));
  return probs;
}
// Prüfstand für Bewegungen (labReview) und Übergänge (labEdgeReview, eigener Schlüssel im App-Zustand)
const labRv = (state) => LAB.reviewState(state); // generierungsrelevant, daher im versionierten Kern (lab_core.js)
// Name mit Seite und Dosis (Seite nur bei einseitig ausgeführten Schritten)
// Seite mit eindeutigem Bezug (Bibliothek V3, sideRef): „rechtes Bein vorn“ statt nur „rechts“
const LAB_SIDE_REF = { 'vorderes Bein': (w) => w + 'es Bein vorn', Standbein: (w) => 'auf dem ' + w + 'en Bein', 'Stützseite': (w, s) => 'Stütze ' + s,
  'bewegtes Bein': (w) => w + 'es Bein bewegt sich', 'Bewegungsrichtung': (w, s) => 'nach ' + s, 'gedehnte Seite': (w) => w + 'e Seite gedehnt' };
const labSideName = (x, m) => { if (!x.side) return ''; const s = LAB.SIDE_NAME[x.side], w = x.side === 'R' ? 'recht' : 'link'; const f = m && LAB_SIDE_REF[m.sideRef]; return ' · ' + (f ? f(w, s) : s); };
const labDoseOf = (m, p, x) => x.phase ? [].concat(x.phase).map(ph => ph === 'ein' ? 'Einatmen' : 'Ausatmen').join(', ') : x.breaths ? x.breaths + ' Atemzüge' + (x.rhythm && x.rhythm !== 'normal' ? ' (' + x.rhythm + ')' : '') : LAB.doseText(m, p.format, LAB.resolvedDose(m, p.format, {}, x.dose), {}, x.side);
const LAB_SIDE_IN = { rechts: 'R', links: 'L' };
const labStatements = (state) => state.content.filter(c => c.format === 'Statement' && (c.hook || c.title)).map(c => c.hook || c.title).slice(0, 40);
// KI-Aufruf mit Kostenerfassung je Phase. run = eine Generierung (für "Kosten pro Idee").
function labCaller(usage, run) {
  return async (type, params, phase) => {
    const ph = phase || LAB_PHASE[type] || type;
    try { const d = await labKi(type, params); usage.push(...labUsageEntries(type, d, ph, run)); return d; }
    catch (e) { if (e.rec) usage.push(...labUsageEntries(type, e.rec, ph + ' · Fehler', run)); throw e; }
  };
}
// Texte zu einer feststehenden Bewegungsfolge. Wird bei der Generierung und beim Ergänzen fehlender Texte genutzt.
async function labContentPart(p, items, concept, notes, state, call) {
  const rv = labRv(state), statements = labStatements(state);
  const v = LAB.validate(items, labOpt(p), rv);
  const manuscript = items.map((x, i) => { const m = LAB.effItem(x, rv); if (!m) return (i + 1) + '. ' + x.id + ' (unbekannt)'; const t = i > 0 ? v.trans[i - 1] : null;
    return (t && t.steps && t.steps.length ? '   Übergang: ' + t.steps.map(z => z.text).join(', dann ') + '\n' : '') + (i + 1) + '. ' + m.name + labSideName(x, m) + ' – ' + labDoseOf(m, p, x) + ' – ' + LAB.POS[m.pos] + (t && t.sideSwitch ? ' (Seitenwechsel davor)' : ''); }).join('\n');
  const last = LAB.eff((items[items.length - 1] || {}).id, rv);
  const stmtSec = labStatementSec(p);
  const cParams = { format: p.format, formatName: labFmtName(p.format), withStatement: !!p.withStatement, theme: p.theme, situation: p.situation, manuscript, endsIn: last ? LAB.POS[LAB.endPos(last)] : '–',
    exerciseLabel: labMin(v.exerciseSec), videoSec: p.realtime ? v.videoSec : p.videoSec, realtime: !!p.realtime, count: items.length, statementSec: stmtSec, wordBudget: LAB.wordBudget(stmtSec), statements };
  const assemble = (c) => {
    const plan = c.statement && c.statementPlan ? { ...c.statementPlan, sec: stmtSec } : null;
    const r = { ...c, concept: concept || '', statementPlan: plan, voiceover: plan && plan.mode === 'voiceover' ? (c.voiceover || c.statement) : null,
      moves: items.map((x, i) => ({ ...x, label: LAB.stripNums((c.overlays || [])[i] || '') })), fitNotes: notes || [] };
    delete r.overlays;
    r.moves = labDistributeClips(r.moves, { ...p, _stmtSec: LAB.statementSec(plan) }, rv);
    return r;
  };
  let r = assemble((await call('labContent', cParams)).json);
  let dur = LAB.validate(r.moves, labOpt(p, r), rv);
  let probs = labContentProblems(r, p, dur, statements);
  if (probs.length) { r = assemble((await call('labContent', { ...cParams, feedback: probs.join(' ') }, 'Texte · Überarbeitung')).json); dur = LAB.validate(r.moves, labOpt(p, r), rv); probs = labContentProblems(r, p, dur, statements); }
  r.contentIssues = probs.filter(x => !/passt nicht \(Übung/.test(x)); // Zeitangaben prüft die Validierung live
  return r;
}
async function labGenerate(p, state, usage = [], run = uid()) {
  const rv = labRv(state);
  const statements = labStatements(state);
  const history = (state.labIdeas || []).slice(0, 10).map(i => (i.result.title || '') + ': ' + (i.result.hook || i.result.statement || ''));
  const call = labCaller(usage, run);
  if (p.format === 'MS') {
    const wb = LAB.wordBudget(p.videoSec);
    const base = { theme: p.theme, tone: p.tone, stype: p.stype, speakSec: p.videoSec, wordBudget: wb, statements, history };
    let r = (await call('labStatement', base)).json;
    let probs = labContentProblems(r, p, null, statements);
    if (probs.length) { r = (await call('labStatement', { ...base, feedback: probs.join(' ') }, 'Statement · Überarbeitung')).json; probs = labContentProblems(r, p, null, statements); }
    r.moves = []; r.contentIssues = probs; r.voiceover = r.voiceover || null;
    return { result: r, usage };
  }
  const cands = labCandidates(p, rv);
  if (cands.length < 4) throw new Error('Zu wenige passende Bewegungen (' + cands.length + '). Ausschlüsse lockern oder „nur freigegebene“ abschalten.');
  const ids = new Set(cands.map(m => m.id));
  const seqParams = { format: p.format, formatName: labFmtName(p.format), theme: p.theme, situation: p.situation, focus: p.focus, level: ['', 'einfach', 'mittel', 'advanced'][p.level],
    targetSec: p.realtime ? p.videoSec : p.exerciseSec, videoSec: p.videoSec, realtime: !!p.realtime, moves: cands.slice(0, 120).map(m => labMoveLine(m, p.format)).join('\n'), history };
  // 1. Sequenz von der KI, 2. in der App formen (Lage, natürliche Dosierung, Zieldauer), 3. prüfen, bei UNGEEIGNET ein zweiter Versuch
  const shapeFrom = (seq) => labShape((seq.moves || []).map(x => { const m = LAB.BY_ID[x.id]; const sd = m && m.side !== 'bi' ? LAB_SIDE_IN[x.side] : undefined;
    return { id: x.id, dose: ids.has(x.id) && typeof x.dose === 'number' ? x.dose : null, clip: null, label: '', ...(sd ? { side: sd } : {}) }; }), p, rv);
  let seq = (await call('labSequenz', seqParams)).json;
  let shaped = shapeFrom(seq);
  let v = LAB.validate(shaped.items, labOpt(p), rv);
  if (v.label === 'UNGEEIGNET') {
    const fb = v.issues.filter(x => x.status === 'nicht zulässig').map(x => x.text).concat(shaped.notes).join('; ');
    seq = (await call('labSequenz', { ...seqParams, feedback: fb }, 'Bewegungsfolge · 2. Versuch')).json;
    shaped = shapeFrom(seq);
  }
  // Ab hier ist die Bewegungsfolge gültig erzeugt. Scheitern die Texte, bleibt sie erhalten und die Texte lassen sich gezielt ergänzen.
  try {
    const r = await labContentPart(p, shaped.items, seq.concept, shaped.notes, state, call);
    r.regrouped = shaped.regrouped;
    return { result: r, usage };
  } catch (e) {
    const rec = e.rec || { stage: 'intern', error: e.message, type: 'labContent' };
    const moves = labDistributeClips(shaped.items, p, rv);
    return { result: { title: seq.concept ? seq.concept.split(/[.:]/)[0].slice(0, 60) : 'Bewegungsfolge ohne Texte', idea: seq.concept || '', concept: seq.concept || '', moves, fitNotes: shaped.notes, regrouped: shaped.regrouped,
      hook: '', hooks: [], caption: '', hashtags: [], textsMissing: { stage: rec.stage, error: rec.error } }, usage, textError: rec };
  }
}
// Fehlende Texte nachholen (nach Text-Fehler oder beim Notfall-Vorschlag ohne KI). Bewegungsfolge und Dosierungen bleiben.
async function labCompleteTexts(idea, state, usage, run) {
  const call = labCaller(usage, run);
  const keep = idea.result;
  const r = await labContentPart(idea.params, keep.moves.map(x => ({ id: x.id, dose: x.dose, clip: x.clip, label: x.label || '' })), keep.concept || keep.idea || '', keep.fitNotes || [], state, (t, prm, ph) => call(t, prm, ph || 'Texte ergänzen'));
  return { ...keep, ...r, moves: r.moves, title: r.title || keep.title, textsMissing: null, fallback: false, completedFrom: keep.fallback ? 'Notfall-Vorschlag' : 'Bewegungsfolge ohne Texte' };
}

// Zeitstand einer Idee: wird beim Erzeugen und bei jeder bewussten Bearbeitung gespeichert. Ältere Ideen ohne Zeitstand
// zeigen die berechneten Werte mit Hinweis. Ein neueres Zeitmodell ändert gespeicherte Werte nur über „Zeiten aktualisieren“.
const LAB_TIME_MODEL = 3;
function labSnap(v) { return v ? { model: LAB_TIME_MODEL, at: new Date().toISOString(), exerciseSec: v.exerciseSec, videoSec: v.videoSec, moveSec: v.moveSec, sideSec: v.sideSec, transSec: v.transSec, introSec: v.introSec, clipSec: v.clipSec, statementSec: v.statementSec, timeline: v.timeline } : null; }
function labValidateLive(idea, state) {
  const p = idea.params;
  if (p.format === 'MS') return null;
  return LAB.validate(idea.result.moves, labOpt(p, idea.result), labRv(state));
}
// Prüfung mit gespeichertem Zeitstand (Zeiten aus dem Snapshot, Hinweise aktuell)
function labValidateIdea(idea, state) {
  const v = labValidateLive(idea, state), sn = idea.result.timeSnap;
  return v && sn && sn.timeline && sn.timeline.length === idea.result.moves.length ? { ...v, ...sn } : v;
}

// Übernahme in den Produktionsplan: ein Content-Piece mit Shotlist. Kein zweites Piece für dieselbe Idee.
// Engine-Ideen: Ergebnis der Movement Engine ist maßgeblich, solange Bewegungen, Varianten, Seiten und Dosen unverändert sind.
// Nach einer manuellen Änderung gilt die Idee als angepasste Fassung (Prüfung dann nach dem bisherigen Prüfmodell).
function labEngineSnap(idea, state) {
  if (!idea || !idea.runId) return null;
  let snap = idea.engine;
  if (!snap) { const run = (state.labEngineRuns || []).find(x => x.id === idea.runId); snap = run && run.result ? lpEngineSnap(run) : null; }
  if (!snap) return null;
  return { ...snap, same: LABI.seqKey(idea.result.moves) === (idea.seq || LABI.seqKey(snap.items)) };
}
const labDoseShow = (m, p, x, eo) => eo ? lpDose(m, p, x) : labDoseOf(m, p, x);
function labToPiece(idea, state, extra = {}) {
  const r = idea.result, p = idea.params, rv = labRv(state);
  const es = labEngineSnap(idea, state), eo = !!(es && es.same);
  const v = labValidateIdea(idea, state);
  const shots = r.moves.map((x, i) => { const m = LAB.effItem(x, rv); if (!m) return null; const ov = labOv(x, m, p.format); return { id: uid(), camera: r.shooting || '', action: (i + 1) + '. ' + m.name + labSideName(x, m) + ' · ' + labDoseShow(m, p, x, eo), speech: '', onscreen: ov, onscreenRequired: !!ov, audio: r.voiceover ? 'Voice-over' : 'Musik', dur: (x.clip || 3) + ' s', note: LAB.POS[m.pos] }; }).filter(Boolean);
  const manus = r.moves.map((x, i) => { const m = LAB.effItem(x, rv); if (!m) return ''; const ov = labOv(x, m, p.format); const t = eo && i > 0 ? es.trans[i - 1] : null; return (t && t.text ? '   Übergang: ' + (t.sideSwitch ? 'Seitenwechsel, ' : '') + t.text + '\n' : '') + (i + 1) + '. ' + m.name + labSideName(x, m) + ' – ' + labDoseShow(m, p, x, eo) + (ov ? ' · Bild: „' + ov + '“' : '') + (eo && x.restAfter && es.restPer ? '\n   danach Pause ' + es.restPer + ' Sek.' : ''); }).join('\n');
  const script = ['JOGA LAB · ' + labFmtLabel(p), r.idea || '',
    eo ? 'Movement Engine (' + (idea.engineVersion || LABI.UNKNOWN) + '): Training ca. ' + labMin(es.trainSec) + ' · Video ' + (p.realtime ? 'Echtzeit' : 'geplant ca. ' + labMin(es.videoSec)) + ' · ' + es.status + ' · praktisch nicht getestet'
      : v ? (es ? 'ANGEPASSTE FASSUNG (gegenüber dem Engine-Ergebnis manuell geändert), Prüfung nach bisherigem Modell: ' : '') + 'Video ca. ' + labMin(v.videoSec) + ' · Übung ca. ' + labMin(v.exerciseSec) + ' · Prüfung: ' + v.label + ' · praktisch nicht getestet' : 'Sprechdauer ca. ' + (r.speakSec || p.videoSec) + ' Sek.',
    manus ? '\nBEWEGUNGSMANUSKRIPT\n' + manus : '', r.statement ? '\nSTATEMENT (Vorschlag zur Freigabe)\n' + r.statement + (r.statementPlan ? '\nEinsatz: ' + r.statementPlan.mode + ', ' + r.statementPlan.at + (r.statementPlan.function ? ' – ' + r.statementPlan.function : '') : '') : '', r.coverMotif ? '\nCOVERMOTIV\n' + r.coverMotif : '', r.voiceover ? '\nVOICEOVER\n' + r.voiceover : '',
    r.shooting ? '\nDREH\n' + r.shooting : '', r.cut ? 'SCHNITT: ' + r.cut : '', r.music ? 'MUSIK: ' + r.music : ''].filter(Boolean).join('\n');
  return newPiece({ world: p.format === 'MS' ? 'OLI' : 'JOGA', fn: p.format === 'MS' ? 'ME' : 'DO', format: 'LAB · ' + labFmtName(p.format), title: (r.title || 'LAB-Idee').toUpperCase(),
    hook: r.hook || '', cover: r.cover || '', caption: [r.caption, (r.hashtags || []).slice(0, 5).join(' ')].filter(Boolean).join('\n\n'), shots, scriptText: script,
    entry: 'Move first', audio: r.voiceover ? 'Voice-over' : p.format === 'MS' ? 'On-Cam' : 'Silent/Musik', platforms: ['Instagram', 'TikTok', 'Facebook'], status: 'Skript fertig', prodType: 'Neudreh',
    tip: r.statement || '', evidence: eo ? 'Movement Engine: ' + es.status + '. Praktisch noch nicht getestet.' : v ? 'LAB-Prüfung: ' + v.label + (es ? ' (angepasste Fassung)' : '') + '. Praktisch noch nicht getestet.' : 'Statement: Vorschlag, vor Veröffentlichung freigeben.', src: 'lab:' + idea.id, ...extra });
}

function LabShootView({ idea, state, onClose }) {
  const r = idea.result, p = idea.params, rv = labRv(state);
  const v = labValidateIdea(idea, state);
  const es = labEngineSnap(idea, state), eo = !!(es && es.same);
  const clipOf = (x, i) => eo ? (p.realtime ? (es.timeline[i] || {}).total : x.clip) : p.realtime && v && v.timeline[i] ? v.timeline[i].total : x.clip;
  return <div data-lab-shoot style={{ position: 'fixed', inset: 0, background: 'var(--bg)', color: 'var(--text)', zIndex: 50, overflowY: 'auto', padding: '18px 16px 40px' }}>
    <div className="row between" style={{ margin: 0 }}><b style={{ fontSize: 18 }}>{r.title}</b><button className="btn btn-sm" onClick={onClose}>Schließen</button></div>
    {r.hook && <div style={{ fontSize: 22, fontWeight: 800, margin: '12px 0', color: 'var(--accent)' }}>{r.hook}</div>}
    {r.statement && r.statementPlan && r.statementPlan.at === 'Anfang' && <div style={{ fontSize: 20, margin: '8px 0' }}>{r.statementPlan.mode === 'direkt' ? 'In die Kamera: ' : r.statementPlan.mode === 'voiceover' ? 'Voiceover: ' : 'Overlay: '}{r.statement}</div>}
    {r.moves.map((x, i) => { const m = LAB.effItem(x, rv); if (!m) return null; return <div key={i} style={{ borderTop: '1px solid #333', padding: '12px 0' }}>
      <div style={{ fontSize: 24, fontWeight: 800 }}>{i + 1}. {m.name}{labSideName(x, m)}</div>
      <div style={{ fontSize: 22 }}>{labDoseShow(m, p, x, eo)}{m.side === 'js' && !x.side ? ' · Seitenwechsel' : ''}{eo && x.restAfter && es.restPer ? ' · danach ' + es.restPer + ' Sek. Pause' : ''}</div>
      {labOv(x, m, p.format) && <div style={{ fontSize: 18, color: 'var(--warn)' }}>Bild: „{labOv(x, m, p.format)}“</div>}
      <div style={{ fontSize: 15, color: 'var(--muted)' }}>{LAB.POS[m.pos]}{clipOf(x, i) ? ' · ' + clipOf(x, i) + ' Sek. im Video' : ''}</div>
    </div>; })}
    {r.statement && !(r.statementPlan && r.statementPlan.at === 'Anfang') && <div style={{ borderTop: '1px solid #333', paddingTop: 12, fontSize: 22, lineHeight: 1.35 }}>{r.statementPlan ? (r.statementPlan.at === 'Ende' ? 'Zum Schluss, ' : 'Über der Bewegung, ') + (r.statementPlan.mode === 'direkt' ? 'in die Kamera: ' : r.statementPlan.mode + ': ') : ''}{r.statement}</div>}
  </div>;
}

function LabResult({ idea, state, update, setIdea, gotoContent, onSave }) {
  const [busy, setBusy] = useState('');
  const [shoot, setShoot] = useState(false);
  const [swap, setSwap] = useState(null);
  const r = idea.result, p = idea.params, rv = labRv(state);
  const es = labEngineSnap(idea, state), eo = !!(es && es.same);
  const vLive = labValidateLive(idea, state);
  // Gespeicherter Zeitstand hat Vorrang vor der Neuberechnung (keine stillschweigende Änderung)
  const snap = r.timeSnap && vLive && r.timeSnap.timeline && r.timeSnap.timeline.length === r.moves.length ? r.timeSnap : null;
  const v = vLive && snap ? { ...vLive, ...snap } : vLive;
  const snapDiff = snap && vLive && (snap.exerciseSec !== vLive.exerciseSec || snap.videoSec !== vLive.videoSec);
  // Bewusste Bearbeitung: Zeitstand nach aktuellem Modell neu speichern
  const setR = (patch) => { const nr = { ...r, ...patch }; if (patch.moves && idea.params.format !== 'MS') nr.timeSnap = labSnap(LAB.validate(patch.moves, labOpt(idea.params, nr), rv)); setIdea({ ...idea, result: nr }); };
  const setMoves = (moves) => setR({ moves });
  const logUsage = (entries) => update(s => ({ ...s, labUsage: [...entries, ...(s.labUsage || [])].slice(0, 500) }));
  const [completeErr, setCompleteErr] = useState(null);
  const complete = async () => {
    setBusy('complete'); setCompleteErr(null);
    const usage = [];
    try { const nr = await labCompleteTexts(idea, state, usage, idea.id); setIdea({ ...idea, result: nr, ki: true }); }
    catch (e) { const rec = e.rec || { stage: 'intern', error: e.message, type: 'labContent' }; setCompleteErr(rec); update(s => ({ ...s, labLog: [labLogEntry(rec), ...(s.labLog || [])].slice(0, 30) })); }
    logUsage(usage);
    setBusy('');
  };
  const regen = async (field, style) => {
    setBusy(field);
    try {
      const statements = state.content.filter(c => c.format === 'Statement').map(c => c.hook || c.title).slice(0, 30);
      const d = await labKi('labText', { field, style, current: { title: r.title, idea: r.idea, hook: r.hook, statement: r.statement, caption: r.caption, moves: r.moves.map(x => (LAB.BY_ID[x.id] || {}).name) }, statements });
      logUsage(labUsageEntries('labText', d, 'Einzelfeld neu · ' + field, idea.id));
      const val = d.json.value;
      if (field === 'hook') setR({ hook: val, hooks: [r.hook, ...(d.json.alternatives || [])].filter(Boolean).slice(0, 4) });
      else setR({ [field]: val });
    } catch (e) { if (e.rec) logUsage(labUsageEntries('labText', e.rec, 'Einzelfeld neu · Fehler', idea.id)); alert((e.rec ? (LAB_STAGE[e.rec.stage] || e.rec.stage) + ': ' : '') + e.message); }
    setBusy('');
  };
  const piece = idea.pieceId && state.content.find(c => c.id === idea.pieceId);
  const toPlan = () => {
    if (piece) { gotoContent(piece.id); return; }
    const n = labToPiece(idea, state, idea.runId ? { labRunId: idea.runId } : {});
    update(s => ({ ...s, content: [...s.content, n], labIdeas: (s.labIdeas || []).map(i => i.id === idea.id ? { ...i, pieceId: n.id } : i) }));
    setIdea({ ...idea, pieceId: n.id, saved: true });
  };
  const trial = async () => {
    if (!piece) return;
    setBusy('trial');
    try {
      const d = await labKi('labText', { field: 'hook', style: 'neue Hook für ein Trial-Reel, anderer Mechanismus', current: { title: r.title, hook: r.hook, moves: r.moves.map(x => (LAB.BY_ID[x.id] || {}).name) } });
      const n = { ...labToPiece(idea, state, { variantOf: piece.id, hook: d.json.value, title: piece.title + ' · TRIAL-REEL', variants: 'Trial-Reel: nur die Hook geändert. Ausgangscontent: ' + piece.title }) };
      update(s => ({ ...s, content: [...s.content, n], labUsage: [...labUsageEntries('labText', d, 'Trial-Reel-Hook', idea.id), ...(s.labUsage || [])] }));
      gotoContent(n.id);
    } catch (e) { if (e.rec) update(s => ({ ...s, labUsage: [...labUsageEntries('labText', e.rec, 'Trial-Reel-Hook · Fehler', idea.id), ...(s.labUsage || [])] })); alert((e.rec ? (LAB_STAGE[e.rec.stage] || e.rec.stage) + ': ' : '') + e.message); }
    setBusy('');
  };
  const field = (k, label, rows = 2, regenOk = true) => <div style={{ marginTop: 8 }}>
    <div className="row between" style={{ margin: 0 }}><span className="meta">{label}</span>{regenOk && <button className="btn btn-sm" disabled={!!busy} onClick={() => regen(k)}>{busy === k ? '…' : 'Neu'}</button>}</div>
    <textarea data-lab-text={k} rows={rows} value={Array.isArray(r[k]) ? r[k].join(' ') : (r[k] || '')} onChange={e => setR({ [k]: k === 'hashtags' ? e.target.value.split(/\s+/).filter(Boolean) : e.target.value })} />
  </div>;
  const alts = (m) => labCandidates({ ...p, onlyApproved: false }, rv).filter(x => x.id !== m.id && (x.pos === m.pos || x.fam === m.fam)).slice(0, 25);
  return <div data-lab-result>
    {shoot && <LabShootView idea={idea} state={state} onClose={() => setShoot(false)} />}
    <div className="sheet">
      <div className="meta">{labFmtLabel(p)} · {p.theme || '–'}{p.situation ? ' · ' + p.situation : ''}</div>
      <input data-lab-title value={r.title || ''} onChange={e => setR({ title: e.target.value })} style={{ fontSize: 20, fontWeight: 800 }} />
      {r.idea && <div className="hint">{r.idea}</div>}
      {(r.fallback || r.textsMissing) && <div className="warn" data-lab-incomplete>
        <b>{r.fallback ? 'Notfall-Vorschlag, kein vollwertiges Ergebnis.' : 'Bewegungsfolge von der KI, Texte fehlen.'}</b> {r.fallback ? 'Regelbasiert ausgewählt, ohne Choreografie und ohne Texte.' : 'Grund: ' + (LAB_STAGE[r.textsMissing.stage] || r.textsMissing.stage) + (r.textsMissing.error ? ' (' + r.textsMissing.error + ')' : '') + '.'}
        <div className="row wrap" style={{ marginTop: 6 }}><Btn small kind="primary" onClick={complete}>{busy === 'complete' ? 'Claude schreibt …' : 'Texte mit KI ergänzen'}</Btn>{r.fallback && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Oder oben komplett neu generieren.</span>}</div>
        {completeErr && <div style={{ marginTop: 4 }}><b>{LAB_STAGE[completeErr.stage] || completeErr.stage}</b>: {completeErr.error}</div>}
      </div>}
      {r.completedFrom && <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Texte nachträglich ergänzt ({r.completedFrom}).</div>}
      {eo && <div data-lab-engine style={{ marginTop: 6 }}><div className="row wrap" style={{ margin: 0 }}><span className="tag on">Training {labMin(es.trainSec)} (Ziel {labMin(es.target)})</span><span className="tag on">Video {p.realtime ? 'Echtzeit' : 'geplant ' + labMin(es.videoSec)}</span><span className="tag" style={{ borderColor: es.valid ? 'var(--ok)' : 'var(--bad)', color: es.valid ? 'var(--ok)' : 'var(--bad)' }}>{es.status}</span></div>
        <div className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>Maßgeblich ist das Ergebnis der Movement Engine (unverändert übernommen). Keine Neuberechnung nach dem bisherigen Prüfmodell.{(es.hard || []).length ? ' Harte Regel: ' + es.hard.join('; ') : ''}</div></div>}
      {es && !eo && <div className="warn" data-lab-adapted><b>Angepasste Fassung.</b> Bewegungen, Seiten oder Dosen wurden gegenüber dem Engine-Ergebnis geändert. Zeiten und Prüfhinweise unten stammen aus dem bisherigen Prüfmodell, nicht aus der Engine. Das Engine-Ergebnis ({labMin(es.trainSec)}, {es.status}) gilt nur für die ursprüngliche Fassung.</div>}
      {v && !eo && <div className="row wrap" style={{ marginTop: 6 }} data-lab-times>
        <span className="tag on" data-lab-video>Video ca. {labMin(v.videoSec)}{p.videoSec ? ' (Ziel ' + p.videoSec + ' Sek.)' : ''}</span><span className="tag on" data-lab-ex>Übung ca. {labMin(v.exerciseSec)}{!p.realtime && p.exerciseSec ? ' (Ziel ' + labMin(p.exerciseSec) + ')' : ''}</span>
        <span className="tag" style={{ borderColor: LAB_STATUS_COL[v.status], color: LAB_STATUS_COL[v.status] }} data-lab-valid>{v.label}</span>{!idea.runId && <span className="tag">Praktisch: {idea.practical || 'nicht getestet'}</span>}
      </div>}
      {vLive && !r.timeSnap && !es && <div className="meta" data-lab-legacytime style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4, color: 'var(--warn)' }}>Für diese ältere Idee wurden keine Zeiten gespeichert. Angezeigt wird die Berechnung nach aktuellem Zeitmodell. <button className="btn btn-sm" onClick={() => setIdea({ ...idea, result: { ...r, timeSnap: labSnap(vLive) } })}>Diese Zeiten festhalten</button></div>}
      {snapDiff && !es && <div className="meta" data-lab-snapdiff style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4, color: 'var(--warn)' }}>Gespeicherter Zeitstand ({(r.timeSnap.at || '').slice(0, 10)}). Nach aktuellem Zeitmodell wären es {vLive.exerciseSec} Sek. Übung / {vLive.videoSec} Sek. Video. <button className="btn btn-sm" data-lab-snapupdate onClick={() => setIdea({ ...idea, result: { ...r, timeSnap: labSnap(vLive) } })}>Zeiten aktualisieren</button></div>}
      {v && !eo && <div className="meta" data-lab-timecalc style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>
        Übung {v.exerciseSec} Sek. = Bewegung {v.moveSec} + Seitenwechsel {v.sideSec} + Übergänge {v.transSec}.{' '}
        {p.realtime ? 'Video = Übung' + (v.statementSec ? ' + Statement ' + v.statementSec : '') + ' = ' + v.videoSec + ' Sek.' : 'Video = Ausschnitte ' + v.clipSec + ' + Einstieg ' + v.introSec + (v.statementSec ? ' + Statement ' + v.statementSec : '') + ' = ' + v.videoSec + ' Sek. Die Dosierung im Bild gilt für die ganze Übung.'}
      </div>}
      {v && !eo && <div className="meta" data-lab-issues style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>
        {['ausschluss', 'uebergang', 'seite', 'zeit', 'dosierung', 'format', 'inhalt'].map(cat => { const l = v.issues.filter(x => x.cat === cat); return l.length ? <div key={cat} data-lab-cat={cat}><b>{LAB.CAT[cat]}:</b> {l.slice(0, 4).map((x, i) => <span key={i} style={{ color: LAB_STATUS_COL[x.status] }}>{i ? ' · ' : ''}{x.text}</span>)}</div> : null; })}
        {(r.contentIssues || []).length > 0 && <div data-lab-cat="text"><b>Text:</b> {r.contentIssues.join(' · ')}</div>}
        {v.unapproved > 0 && <div data-lab-cat="daten">Bewegungsdaten noch nicht fachlich freigegeben: {v.unapproved} von {r.moves.length}</div>}
        {v.unapprovedTrans > 0 && <div data-lab-cat="datentrans">Übergänge noch nicht fachlich freigegeben: {v.unapprovedTrans}</div>}
        {(r.fitNotes || []).length > 0 && <div>An die Zieldauer angepasst: {r.fitNotes.join(' · ')}</div>}
        {r.regrouped && <div>Nach Lage sortiert, um unnötige Positionswechsel zu vermeiden.</div>}
      </div>}
    </div>
    {p.format !== 'MS' && <div className="sheet" data-lab-manus>
      <h2>Bewegungsmanuskript</h2>
      {r.moves.map((x, i) => { const m = LAB.effItem(x, rv); const t = !eo && v && i > 0 ? v.trans[i - 1] : null; const et = eo && i > 0 ? es.trans[i - 1] : null;
        return <div key={i} data-lab-row={i} className="card slim" style={{ marginTop: 6 }}>
          {et && et.text && <div className="meta" data-lab-trans-text style={{ textTransform: 'none', letterSpacing: 0 }}>↓ {et.sideSwitch ? 'Seitenwechsel · ' : ''}{et.text}</div>}
          {t && t.status !== 'erlaubt' && <div className="meta" style={{ color: LAB_STATUS_COL[t.status], textTransform: 'none', letterSpacing: 0 }}>↓ {t.status}: {t.text.join(' · ')}</div>}
          {t && t.status === 'erlaubt' && t.text.length > 0 && <div className="meta" data-lab-trans-text style={{ textTransform: 'none', letterSpacing: 0 }}>↓ {t.text.join(' · ')}</div>}
          {!m ? <div style={{ color: 'var(--bad)' }}>Unbekannte Bewegung „{x.id}“ (nicht in der Bibliothek)</div> : <>
            <div className="row between" style={{ margin: 0 }}><b>{i + 1}. {m.name}{labSideName(x, m)}</b><span className="meta">{LAB.POS[m.pos]}</span></div>
            <div className="row wrap" style={{ margin: '4px 0 0', gap: 6, alignItems: 'center' }}>
              <input data-lab-dose type="number" value={LAB.resolvedDose(m, p.format, {}, x.dose)} onChange={e => setMoves(r.moves.map((y, j) => j === i ? { ...y, dose: e.target.value === '' ? null : Number(e.target.value) } : y))} style={{ width: 64 }} />
              <span className="meta">{(LAB.doseFor(m, p.format) || {}).t === 'w' ? 'Wdh.' : 'Sek.'}{x.side ? '' : m.side === 'js' ? ' je Seite' : m.count && m.count !== 'offen' ? ' ' + m.count : ''}</span>
              {m.side !== 'bi' && <select data-lab-side value={x.side || ''} onChange={e => setMoves(r.moves.map((y, j) => j === i ? { ...y, side: e.target.value || undefined } : y))} style={{ width: 'auto' }}><option value="">beide Seiten</option><option value="R">nur rechts</option><option value="L">nur links</option></select>}
              {p.realtime ? null : <><input type="number" value={x.clip == null ? '' : x.clip} placeholder="Clip" onChange={e => setMoves(r.moves.map((y, j) => j === i ? { ...y, clip: e.target.value === '' ? null : Number(e.target.value) } : y))} style={{ width: 60 }} /><span className="meta">Sek. im Video</span></>}
            </div>
            {eo && es.timeline[i] && <div className="meta" data-lab-rowtime style={{ textTransform: 'none', letterSpacing: 0 }}>{(() => { const z = es.timeline[i]; const parts = ['Bewegung ' + z.move]; if (z.side) parts.push('Seitenwechsel ' + z.side); if (z.trans) parts.push('Übergang davor ' + z.trans); return parts.join(' + ') + ' = ' + z.total + ' Sek. (Engine)'; })()}{x.once ? ' · eine Ausführung' : ''}{x.restAfter && es.restPer ? ' · danach ' + es.restPer + ' Sek. Pause' : ''}</div>}
            {!eo && v && v.timeline[i] && <div className="meta" data-lab-rowtime style={{ textTransform: 'none', letterSpacing: 0 }}>{(() => { const z = v.timeline[i]; const parts = ['Bewegung ' + z.move]; if (z.side) parts.push('Seitenwechsel ' + z.side); if (z.trans) parts.push('Übergang davor ' + z.trans); return parts.join(' + ') + ' = ' + z.total + ' Sek.' + (p.realtime ? ' im Video' : ' Übung'); })()}</div>}
            <input data-lab-overlay value={x.label != null ? x.label : LAB.stripNums(x.overlay)} placeholder="Overlay-Text ohne Zahlen (optional)" onChange={e => setMoves(r.moves.map((y, j) => j === i ? { ...y, label: e.target.value, overlay: undefined } : y))} style={{ marginTop: 4 }} />
            <div className="meta" data-lab-ovtext style={{ textTransform: 'none', letterSpacing: 0 }}>Im Bild: „{labOv(x, m, p.format)}“</div>
          </>}
          <div className="row" style={{ marginTop: 4 }}>
            <button className="btn btn-sm" disabled={i === 0} onClick={() => { const a = r.moves.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; setMoves(a); }}>↑</button>
            <button className="btn btn-sm" disabled={i === r.moves.length - 1} onClick={() => { const a = r.moves.slice(); [a[i + 1], a[i]] = [a[i], a[i + 1]]; setMoves(a); }}>↓</button>
            <button className="btn btn-sm" data-lab-swap onClick={() => setSwap(swap === i ? null : i)}>Ersetzen</button>
            <button className="btn btn-sm" onClick={() => setMoves(r.moves.filter((_, j) => j !== i))}>Entfernen</button>
          </div>
          {swap === i && m && <select data-lab-swapsel value="" onChange={e => { const n = LAB.eff(e.target.value, rv); const d = LAB.doseFor(n, p.format); setMoves(r.moves.map((y, j) => j === i ? { ...y, id: n.id, dose: d ? LAB.resolvedDose(n, p.format, {}, null) : null } : y)); setSwap(null); }}>
            <option value="">Ersetzen durch …</option>{alts(m).map(a => <option key={a.id} value={a.id}>{a.name} ({LAB.POS[a.pos]}){a.review === 'frei' ? ' ✓' : ''}</option>)}
          </select>}
        </div>; })}
      {r.moves.some(x => x.side === 'R') && <button className="btn btn-sm" data-lab-mirror style={{ marginTop: 8 }} onClick={() => {
        // Rechte Seite spiegeln: alle Schritte „rechts“, die noch keine Gegenseite haben, in gleicher Reihenfolge als „links“ anhängen
        const cnt = (id, sd) => r.moves.filter(y => y.id === id && y.side === sd).length;
        const seen = {}; const add = [];
        r.moves.forEach(y => { if (y.side !== 'R') return; seen[y.id] = (seen[y.id] || 0) + 1; if (seen[y.id] > cnt(y.id, 'L')) add.push({ ...y, side: 'L' }); });
        if (add.length) setMoves([...r.moves, ...add]);
      }}>Rechte Seite links wiederholen</button>}
      <select value="" onChange={e => { if (!e.target.value) return; const n = LAB.eff(e.target.value, rv); const d = LAB.doseFor(n, p.format); setMoves([...r.moves, { id: n.id, dose: d ? LAB.resolvedDose(n, p.format, {}, null) : null, clip: 3, label: '' }]); }} style={{ marginTop: 8 }}>
        <option value="">+ Bewegung hinzufügen …</option>{labCandidates({ ...p, onlyApproved: false }, rv).slice().sort((a, b) => a.name.localeCompare(b.name, 'de')).map(a => <option key={a.id} value={a.id}>{a.name} ({LAB.POS[a.pos]})</option>)}
      </select>
    </div>}
    <div className="sheet" data-lab-content>
      <h2>Content</h2>
      {field('hook', 'Hook', 2)}
      {(r.hooks || []).length > 0 && <div className="row wrap" style={{ margin: '4px 0 0' }}>{r.hooks.filter(h => h && h !== r.hook).map((h, i) => <Tag key={i} onClick={() => setR({ hook: h })}>{h}</Tag>)}</div>}
      {field('cover', 'Covertext (Thumbnail, kurz)', 1)}
      {field('coverMotif', 'Covermotiv (Bild)', 2, false)}
      {((p.withStatement && p.format !== 'MS') || p.format === 'MS') && field('statement', 'Statement (Vorschlag zur Freigabe)', 4)}
      {r.similar && <div className="warn">Sehr ähnlich zu einem vorhandenen Statement: „{r.similar}“</div>}
      {p.withStatement && p.format !== 'MS' && r.statement && <div className="row wrap" data-lab-plan style={{ margin: '6px 0 0', gap: 6, alignItems: 'center' }}><span className="meta">Einsatz</span>
        <select value={(r.statementPlan || {}).mode || 'direkt'} onChange={e => setR({ statementPlan: { ...(r.statementPlan || { at: 'Anfang', function: '', sec: labStatementSec(p) }), mode: e.target.value }, voiceover: e.target.value === 'voiceover' ? (r.voiceover || r.statement) : null })} style={{ width: 'auto' }}>{['direkt', 'voiceover', 'overlay'].map(x => <option key={x}>{x}</option>)}</select>
        <select value={(r.statementPlan || {}).at || 'Anfang'} onChange={e => setR({ statementPlan: { ...(r.statementPlan || { mode: 'direkt', function: '', sec: labStatementSec(p) }), at: e.target.value } })} style={{ width: 'auto' }}>{['Anfang', 'Ende', 'über der Bewegung'].map(x => <option key={x}>{x}</option>)}</select>
        {r.statementPlan && r.statementPlan.function && <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{r.statementPlan.function}</span>}
        <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>{LAB.wordCount(r.statement)} von max. {LAB.wordBudget(labStatementSec(p))} Wörtern</span></div>}
      {((r.statementPlan && r.statementPlan.mode === 'voiceover') || (p.format === 'MS' && r.voiceover)) && field('voiceover', 'Voiceover (gesprochener Text)', 3)}
      {p.format === 'MS' && (r.alternatives || []).length > 0 && <div className="row wrap" style={{ margin: '4px 0 0' }}>{r.alternatives.map((h, i) => <Tag key={i} onClick={() => setR({ statement: h, alternatives: [r.statement, ...r.alternatives.filter(x => x !== h)] })}>{h}</Tag>)}</div>}
      {field('caption', 'Caption', 4)}
      {field('hashtags', 'Hashtags (max. 5)', 1)}
      {field('shooting', 'Drehhinweise', 2, false)}
      {field('cut', 'Schnittidee', 1, false)}
      {field('music', 'Musikcharakter', 1, false)}
    </div>
    <div className="row wrap" style={{ marginTop: 8 }}>
      <Btn small kind="primary" onClick={onSave}>{idea.saved ? 'Gespeichert ✓' : 'Speichern'}</Btn>
      <Btn small onClick={() => setShoot(true)}>Drehansicht</Btn>
      <Btn small onClick={toPlan}>{piece ? 'Im Produktionsplan öffnen' : 'In Produktionsplan übernehmen'}</Btn>
      {piece && <Btn small onClick={trial}>{busy === 'trial' ? '…' : 'Trial-Reel-Variante (neue Hook)'}</Btn>}
      {!idea.runId && <select value={idea.practical || 'nicht getestet'} onChange={e => setIdea({ ...idea, practical: e.target.value })} style={{ width: 'auto' }}>{['nicht getestet', 'praktisch getestet', 'überarbeitet', 'freigegeben'].map(x => <option key={x}>{x}</option>)}</select>}
    </div>
  </div>;
}

function LabGenerate({ state, update, gotoContent, start }) {
  const [form, setForm] = useState({ format: 'S', theme: 'Steifheit', situation: 'Morgens', focus: 'Ganzkörper', withStatement: false, videoSec: 30, exerciseSec: 300, level: 2, excl: [], equip: [], onlyApproved: false, realtime: false, tone: '', stype: '' });
  const [adv, setAdv] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState(null);
  const [idea, setIdea] = useState(null);
  const ideas = state.labIdeas || [];
  const run = async (surprise) => {
    if (busy) return;
    setErr(null); setBusy(surprise ? 'surprise' : 'gezielt'); setIdea(null);
    const p = labParamsFromForm(form, surprise, ideas);
    const usage = [], run = uid();
    const t0 = Date.now();
    try {
      const { result, textError } = await labGenerate(p, state, usage, run);
      update(s => ({ ...s, labUsage: [...usage, ...(s.labUsage || [])].slice(0, 500), labLog: textError ? [labLogEntry(textError), ...(s.labLog || [])].slice(0, 30) : (s.labLog || []) }));
      if (p.format !== 'MS' && result.moves && result.moves.length) result.timeSnap = labSnap(LAB.validate(result.moves, labOpt(p, result), labRv(state)));
      setIdea({ id: run, created: new Date().toISOString(), params: p, result, saved: false, practical: 'nicht getestet', ki: true, genMs: Date.now() - t0 });
    } catch (e) {
      const rec = e.rec || { stage: 'intern', error: e.message, type: 'labIdee' };
      setErr(rec);
      update(s => ({ ...s, labUsage: [...usage, ...(s.labUsage || [])].slice(0, 500), labLog: [labLogEntry(rec), ...(s.labLog || [])].slice(0, 30) }));
      if (p.format !== 'MS') {
        const moves = labDistributeClips(labRuleSequence(p, labRv(state)), p, labRv(state));
        if (moves.length) setIdea({ id: uid(), created: new Date().toISOString(), params: p, result: { title: 'Notfall-Vorschlag ohne KI', idea: 'Nur regelbasiert ausgewählt, keine Texte, keine Choreografie. Kein vollwertiges Ergebnis. Grund: ' + (LAB_STAGE[rec.stage] || rec.stage) + '.', moves, hook: '', hooks: [], caption: '', hashtags: [], fallback: true }, saved: false, practical: 'nicht getestet', ki: false });
      }
    }
    setBusy(false);
  };
  useEffect(() => { if (start === 'surprise') run(true); }, []);
  const save = () => {
    if (!idea) return;
    const it = { ...idea, saved: true };
    update(s => { const l = (s.labIdeas || []).filter(i => i.id !== it.id); return { ...s, labIdeas: [it, ...l].slice(0, 300) }; });
    setIdea(it);
  };
  const setAndKeep = (it) => { setIdea(it); if (it.saved) update(s => ({ ...s, labIdeas: (s.labIdeas || []).map(i => i.id === it.id ? it : i) })); };
  const f = (k, v) => setForm({ ...form, [k]: v });
  const chips = (opts, k) => <div className="row wrap" style={{ margin: '4px 0' }}>{opts.map(o => <Tag key={o} on={form[k] === o} onClick={() => f(k, o)}>{o}</Tag>)}</div>;
  return <div data-lab-gen>
    <div className="sheet">
      <Btn kind="primary" onClick={() => run(true)}>{busy === 'surprise' ? 'Denke nach …' : 'SURPRISE ME'}</Btn>
      <div className="meta" style={{ marginTop: 10 }}>Format</div>
      <div className="row wrap" style={{ margin: '4px 0' }}>{LAB_FORMATS.map(([k, l]) => <Tag key={k} on={form.format === k} onClick={() => setForm({ ...form, format: k, realtime: k === 'F', videoSec: k === 'F' ? 60 : k === 'MS' ? 15 : 30, exerciseSec: k === 'F' ? 60 : 300 })}>{l}</Tag>)}</div>
      {form.format !== 'MS' && <label className="meta" style={{ display: 'flex', gap: 6, alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}><input type="checkbox" checked={form.withStatement} onChange={e => f('withStatement', e.target.checked)} style={{ width: 18, height: 18 }} /> + Mini Statement</label>}
      <div className="meta" style={{ marginTop: 6 }}>Thema</div>{chips(LAB_THEMES.slice(0, 9), 'theme')}
      <div className="meta">Videolänge</div>
      <div className="row wrap" style={{ margin: '4px 0' }}>{[10, 15, 20, 30, 45, 60, 90].map(s => <Tag key={s} on={form.videoSec === s} onClick={() => f('videoSec', s)}>{s} Sek.</Tag>)}</div>
      <button className="btn btn-sm" onClick={() => setAdv(!adv)} style={{ marginTop: 6 }}>{adv ? 'Weniger' : 'Mehr Einstellungen'}</button>
      {adv && <div data-lab-adv>
        <div className="meta" style={{ marginTop: 8 }}>Alltagssituation</div>{chips(LAB_SITUATIONS, 'situation')}
        <div className="meta">Körperbereich</div>{chips(Object.keys(LAB_FOCUS), 'focus')}
        {form.format !== 'MS' && <><div className="meta">Übungsdauer</div>
          <div className="row wrap" style={{ margin: '4px 0' }}><Tag on={form.realtime} onClick={() => setForm({ ...form, realtime: !form.realtime })}>wie Video (Echtzeit)</Tag>{[120, 180, 300, 600, 900].map(s => <Tag key={s} on={!form.realtime && form.exerciseSec === s} onClick={() => setForm({ ...form, realtime: false, exerciseSec: s })}>{s / 60} Min.</Tag>)}</div>
          <div className="meta">Level</div>
          <div className="row wrap" style={{ margin: '4px 0' }}>{[[1, 'einfach'], [2, 'mittel'], [3, 'advanced']].map(([k, l]) => <Tag key={k} on={form.level === k} onClick={() => f('level', k)}>{l}</Tag>)}</div>
          <div className="meta">Ausschlüsse</div>
          <div className="row wrap" style={{ margin: '4px 0' }}>{LAB_EXCL.map(([k, l]) => <Tag key={k} on={form.excl.includes(k)} onClick={() => f('excl', form.excl.includes(k) ? form.excl.filter(x => x !== k) : [...form.excl, k])}>{l}</Tag>)}</div>
          <div className="meta">Equipment vorhanden</div>
          <div className="row wrap" style={{ margin: '4px 0' }}>{['Wand', 'Stuhl', 'Türrahmen', 'Couch', 'Block', 'Pilates-Rolle'].map(k => <Tag key={k} on={form.equip.includes(k)} onClick={() => f('equip', form.equip.includes(k) ? form.equip.filter(x => x !== k) : [...form.equip, k])}>{k}</Tag>)}</div>
          <label className="meta" style={{ display: 'flex', gap: 6, alignItems: 'center', textTransform: 'none', letterSpacing: 0 }}><input type="checkbox" checked={form.onlyApproved} onChange={e => f('onlyApproved', e.target.checked)} style={{ width: 18, height: 18 }} /> Nur freigegebene Bewegungen</label>
        </>}
        {form.format === 'MS' && <><div className="meta">Tonalität</div>{chips(['Direkt', 'Trocken', 'Humorvoll', 'Frech', 'Persönlich', 'Nachdenklich', 'Entdramatisierend', 'Beobachtend'], 'tone')}
          <div className="meta">Statement-Typ</div>{chips(['ONE LINER', 'MINI STATEMENT', 'PERSÖNLICH', 'BEOBACHTUNG', 'FRAGE', 'AUFFORDERUNG', 'KONTRAST', 'MINI MONOLOG'], 'stype')}</>}
      </div>}
      <div className="row" style={{ marginTop: 10 }}><Btn kind="primary" onClick={() => run(false)}>{busy === 'gezielt' ? 'Denke nach …' : 'Gezielt generieren'}</Btn></div>
      {busy && <div className="hint" data-lab-busy>Claude arbeitet. Das dauert meist 30 bis 90 Sekunden.</div>}
      {err && <div className="warn" data-lab-err><b data-lab-stage={err.stage}>{LAB_STAGE[err.stage] || err.stage}</b>: {err.error}
        {(err.raw || err.stopReason) && <details style={{ marginTop: 4 }}><summary>Details</summary><div className="meta" style={{ textTransform: 'none', letterSpacing: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{err.stopReason ? 'stop_reason: ' + err.stopReason + '\n' : ''}{err.raw}</div></details>}</div>}
    </div>
    {idea && <LabResult idea={idea} state={state} update={update} setIdea={setAndKeep} gotoContent={gotoContent} onSave={save} />}
  </div>;
}

function LabIdeas({ state, update, gotoContent, initial }) {
  const [open, setOpen] = useState(initial || null);
  const ideas = state.labIdeas || [];
  const cur = open && ideas.find(i => i.id === open);
  const setIdea = (it) => update(s => ({ ...s, labIdeas: (s.labIdeas || []).map(i => i.id === it.id ? it : i) }));
  if (cur) return <div><Btn small onClick={() => setOpen(null)}>← Alle Ideen</Btn>{cur.runId && <LpIdeaPanel idea={cur} state={state} update={update} />}<LabResult idea={cur} state={state} update={update} setIdea={setIdea} gotoContent={gotoContent} onSave={() => setIdea({ ...cur, saved: true })} /></div>;
  return <div data-lab-ideas>
    {ideas.length === 0 && <div className="hint">Noch nichts gespeichert.</div>}
    {ideas.map(i => <div key={i.id} className="card slim" style={{ marginTop: 6, cursor: 'pointer' }} onClick={() => setOpen(i.id)}>
      <div className="hook">{i.result.title}</div>
      <div className="meta">{labFmtLabel(i.params)} · {(i.created || '').slice(0, 10)} · {i.runId ? 'Movement Engine · ' + LABI.statusOf(state, i.runId).status : i.practical + (i.pieceId ? ' · im Produktionsplan' : '')}</div>
      <div className="row" style={{ marginTop: 4 }} onClick={e => e.stopPropagation()}>
        <Btn small onClick={() => { const n = { ...JSON.parse(JSON.stringify(i)), id: uid(), created: new Date().toISOString(), pieceId: null, runId: undefined, fromRunId: i.runId || i.fromRunId, result: { ...i.result, title: i.result.title + ' (Kopie)' } }; update(s => ({ ...s, labIdeas: [n, ...(s.labIdeas || [])] })); }}>Duplizieren</Btn>
        <Btn small onClick={() => { if (confirm('Idee löschen?')) update(s => ({ ...s, labIdeas: (s.labIdeas || []).filter(x => x.id !== i.id) })); }}>Löschen</Btn>
      </div>
    </div>)}
  </div>;
}

function LabCosts({ state }) {
  const u = state.labUsage || [];
  const month = new Date().toISOString().slice(0, 7);
  const m = u.filter(e => (e.at || '').slice(0, 7) === month);
  const sum = (l) => l.reduce((s, e) => s + labCost(e), 0);
  const eur = (x) => x.toFixed(2).replace('.', ',') + ' $';
  const ct = (x) => (x * 100).toFixed(1).replace('.', ',') + ' Ct.';
  // Eine Generierung = alle Aufrufe mit derselben run-ID. Ältere Einträge ohne run: gezählt wie bisher.
  const gen = m.filter(e => e.type !== 'labText');
  const runs = new Set(gen.filter(e => e.run).map(e => e.run));
  const legacy = gen.filter(e => !e.run && ['labSequenz', 'labStatement', 'labIdee'].includes(e.type) && !/Versuch|Überarbeitung/.test(e.phase || '')).length;
  const ideas = runs.size + legacy;
  const phases = {}; m.forEach(e => { const k = e.phase || LAB_PHASE[e.type] || e.type; phases[k] = phases[k] || { n: 0, c: 0 }; phases[k].n++; phases[k].c += labCost(e); });
  const days = Math.max(1, new Date().getDate());
  return <div className="sheet" data-lab-costs>
    <h2>KI-Kosten</h2>
    <div className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>Claude Sonnet 4.6: 3 $ pro Mio. Token Eingabe, 15 $ Ausgabe, Cache-Lesen 0,30 $. Gemessen mit den Token-Zahlen, die die API zu jedem Aufruf meldet.</div>
    <div style={{ marginTop: 8 }}>Dieser Monat: <b>{m.length}</b> Aufrufe ({ideas} Generierungen) · <b>{eur(sum(m))}</b></div>
    <div>Pro Generierung im Schnitt: {ideas ? ct(sum(gen) / ideas) : '–'} ($), inklusive zweiter Versuche, Überarbeitungen und Wiederholungen nach Abschneiden</div>
    <div>Hochrechnung Monat: {eur(sum(m) / days * 30)}</div>
    {(() => { const er = LABI.allRuns(state).filter(x => (x.created || '').slice(0, 7) === month); const c = er.reduce((t, x) => t + (x.totalCost || 0), 0);
      return <div data-lab-enginecost style={{ marginTop: 4 }}>Movement Engine diesen Monat: <b>{er.length}</b> Läufe · <b>{eur(c)}</b> <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>(aus den Laufprotokollen; in den Zahlen oben nicht enthalten)</span></div>; })()}
    {(() => { const ix = (state.labConceptIndex || []).filter(x => (x.created || '').slice(0, 7) === month); const c = ix.reduce((t, x) => t + (x.cost || 0) + ((x.dev || {}).cost || 0), 0); const dn = ix.reduce((t, x) => t + ((x.dev || {}).n || 0), 0);
      return <div data-lab-cecost>Content Engine diesen Monat: <b>{ix.length}</b> Konzeptläufe, {dn} Ausarbeitungen · <b>{eur(c)}</b> <span className="meta" style={{ textTransform: 'none', letterSpacing: 0 }}>(aus den Konzeptprotokollen, gemessene Token; oben nicht enthalten; Ausarbeitungen im Monat des Konzeptlaufs)</span></div>; })()}
    <div className="meta" style={{ marginTop: 8 }}>Nach Phase (dieser Monat)</div>
    <div data-lab-phases>{Object.entries(phases).sort((a, b) => b[1].c - a[1].c).map(([k, x]) => <div key={k} className="row between" style={{ margin: 0, fontSize: 13 }}><span>{k}</span><span>{x.n}× · {ct(x.c)}</span></div>)}</div>
    {(state.labLog || []).length > 0 && <details style={{ marginTop: 6 }}><summary className="meta">Fehlerprotokoll ({state.labLog.length})</summary>{state.labLog.slice(0, 10).map((l, i) => <div key={i} className="meta" style={{ textTransform: 'none', letterSpacing: 0, marginTop: 4 }}>{(l.at || '').slice(0, 16).replace('T', ' ')} · {l.type} · {LAB_STAGE[l.stage] || l.stage}: {l.error}{l.stopReason ? ' · stop_reason ' + l.stopReason : ''}</div>)}</details>}
    <div className="meta" style={{ marginTop: 6 }}>Gesamt bisher: {u.length} Aufrufe · {eur(sum(u))} · Token rein {u.reduce((s, e) => s + e.in + e.cr + e.cw, 0)}, raus {u.reduce((s, e) => s + e.out, 0)}</div>
  </div>;
}
