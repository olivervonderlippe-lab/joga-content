/* JOGA LAB – Content Engine 1.0, Creative Core (PR 1): Repertoire, Produktionsprofil (Startwerte), Context Builder,
   kreatives Gedächtnis, Ablaufsteuerung mit Wiederaufnahme, deterministische Prüfung, Daten- und Indexverträge.
   Ohne Oberfläche und ohne Netzwerkzugriff: KI-Aufrufe, Speichern und Uhr kommen als Abhängigkeiten (deps) herein.
   Generierungsrelevant zusammen mit netlify/lib/content-ai.mjs → eigene Version CE1-a+<hash> (build.js).
   Die Movement Engine wird nur gelesen (LAB, LABI); jeder Konzeptlauf speichert beide Versionen. */
const CE = (() => {
  const BUILD = typeof CE_BUILD !== 'undefined' ? CE_BUILD : { phase: 'CE1-a', hash: 'dev' };
  const VERSION = BUILD.phase + '+' + BUILD.hash;
  const MODEL = 'claude-sonnet-4-6';
  const FORMATS = { F: 'Mini Flow', M: 'Daily Moves', S: 'Daily Stretch' };
  const VIDEO_RANGE = { F: [30, 120], M: [15, 60], S: [15, 60] };
  const GOALS = [['WATCH', 'WATCH – sehen wollen'], ['DO', 'DO – ausprobieren'], ['THINK', 'THINK – nachdenken']];
  const MECHANICS = ['Pure Movement', 'Analogie', 'Kontrast', 'Umkehrung', 'Übertreibung', 'Selbstironie', 'Überraschung', 'Alltagsbezug', 'Reduktion', 'Rekombination', 'Experiment', 'Challenge', 'Transformation', 'Enthüllung', 'Wiederholung', 'Eskalation', 'Perspektivwechsel', 'Zweckentfremdung', 'Ritual', 'Statement'];
  const NARRATIVES = ['Demonstration', 'Anleitung', 'Beobachtung', 'Persönlicher Monolog', 'Voiceover', 'Dialog', 'Visuelle Geschichte', 'Frage und Antwort', 'Test', 'Gegenüberstellung', 'Mini-Sketch', 'Entdeckungsreise', 'Loop', 'Pure Performance'];
  const TONES = ['Trocken-humorvoll', 'Ästhetisch', 'Provokant', 'Persönlich', 'Athletisch', 'Ruhig', 'Verspielt', 'Pragmatisch', 'Emotional', 'Intellektuell'];
  const FILMIC = ['One Take', 'Match Cut', 'Split Screen', 'Detail und Auflösung', 'Rhythmischer Schnitt', 'Lichtinszenierung', 'Slow Motion', 'Jump Cuts', 'Freeze Frames', 'Zeitraffer', 'Subjektive Kamera', 'Nahtloser Loop', 'Wechselnde Einstellungsgrößen', 'Bewusst eingesetzte Stille', 'Freie Inszenierung'];
  const EXPRESSIONS = ['REDUCED', 'REAL', 'ATHLETIC', 'PLAYFUL', 'ARTISTIC', 'PERSONAL'];
  const EFFORT = [['QUICK', 'QUICK (ca. 5–15 Min.)'], ['CREATIVE', 'CREATIVE (ca. 15–45 Min.)'], ['SIGNATURE', 'SIGNATURE (ca. 45–120 Min.)']];
  const LAYERS = ['Bewegung', 'Bildkomposition', 'Gesprochene Sprache', 'Text-Overlay', 'Musik', 'Originalton', 'Sounddesign', 'Schnitt', 'Stille'];
  const EXCL = { hand: 'kein Handstütz', knie: 'keine kniende Position', spruenge: 'keine Sprünge', umkehr: 'keine Umkehrhaltung', rueckbeuge: 'keine intensive Rückbeuge', balance: 'keine Balanceübung' };
  // Steuerfelder: [Schlüssel, Bezeichnung, Optionen]; jeder gesetzte Wert ist verbindlich oder Präferenz
  const PREFS = [['goal', 'Primäres Ziel', GOALS], ['mechanic', 'Kreative Mechanik', MECHANICS], ['narrative', 'Erzählweise', NARRATIVES], ['tone', 'Tonalität', TONES],
    ['filmic', 'Filmische Umsetzung', FILMIC], ['expression', 'Visueller Stil', EXPRESSIONS], ['videoSec', 'Videodauer', [15, 30, 45, 60, 90, 120]], ['effort', 'Produktionsaufwand', EFFORT]];
  const FULL_UNSAVED = 30; // volle Details nicht gespeicherter Läufe; gespeicherte, ausgewählte und übernommene bleiben immer vollständig

  // Produktionsprofil: Startwerte aus dem Briefing (Abschnitt 18). Editierbar ab PR 2 (state.labProfile).
  // Unbestätigtes wird gekennzeichnet und nicht als verfügbar eingeplant.
  const PROFILE_DEFAULT = { v: 1, source: 'Startwerte Briefing 09.12.2026', solo: 'überwiegend Solo-Produktion', items: [
    { kind: 'Kamera', name: 'iPhone Duo', ok: true }, { kind: 'Kamera', name: 'DJI Pocket 3', ok: true },
    { kind: 'Kamera', name: 'weitere Insta-Kamera (Modell und Fähigkeiten offen)', ok: false },
    { kind: 'Mikrofon', name: 'DJI Mic 2', ok: true }, { kind: 'Mikrofon', name: 'weiteres Mikrofon-Equipment (offen)', ok: false },
    { kind: 'Licht', name: 'ChillBeam LED', ok: true }, { kind: 'Licht', name: 'NEEWER 80 W Bi-Color COB Videolicht', ok: true }, { kind: 'Licht', name: 'NEEWER 90-cm-Parabol-Softbox', ok: true },
    { kind: 'Strom', name: '72-Wh-Akku und 100-W-PD-Adapter', ok: true }, { kind: 'Stativ', name: 'C-Rope CreatorPod', ok: true },
    { kind: 'Raum', name: 'Wohnzimmer zu Hause (frühere Angabe, im Profil zu bestätigen)', ok: true }, { kind: 'Raum', name: 'draußen und unterwegs (frühere Angabe, im Profil zu bestätigen)', ok: true },
    { kind: 'Raum', name: 'Studio: dort ist kein Dreh möglich (frühere Angabe)', ok: true, no: true },
    { kind: 'Requisite', name: 'Yogablöcke (frühere Angabe)', ok: true },
  ] };
  const profileOf = (state) => (state && state.labProfile) || PROFILE_DEFAULT;
  const profileText = (pf) => [pf.solo ? 'Produktion: ' + pf.solo + '.' : ''].concat(['Kamera', 'Mikrofon', 'Licht', 'Strom', 'Stativ', 'Raum', 'Requisite', 'Software'].map(k => {
    const l = (pf.items || []).filter(x => x.kind === k); if (!l.length) return '';
    return k + ': ' + l.map(x => x.name + (x.ok ? '' : ' [unbestätigt – nicht einplanen]')).join('; ');
  })).filter(Boolean).join('\n');

  // ---------- Hilfen ----------
  const bytes = (x) => { const s = JSON.stringify(x); try { return new TextEncoder().encode(s).length; } catch (e) { return s.length; } };
  const clip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const pick = (a, rnd) => a[Math.floor((rnd || Math.random)() * a.length)];
  const STOP = new Set('aber alle auch dann dass dein deine dem den der des die dies diese dieser doch durch eine einem einen einer eines etwas für gegen hier ihre immer jede jeder jedes kann kein keine mehr mich mit nach nicht noch nur oder ohne sich sind über unter viel vom von vor wenn werden wieder wird wie zum zur zwischen weil wird jetzt einfach dabei damit beim selbst dein seine sein video bewegung bewegungen idee beitrag zuschauer zeigt zeigen oliver joga'.split(' '));
  const words = (t) => new Set(String(t || '').toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w)));
  const similar = (a, b) => { const x = words(a), y = words(b); if (!x.size || !y.size) return 0; let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return n / (x.size + y.size - n); };
  const SIM = 0.3;
  const normHook = (t) => String(t || '').toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
  const EMOJI = /\p{Extended_Pictographic}/u;
  const has = (list, v) => (list || []).some(x => String(x || '').toLowerCase().includes(String(v).toLowerCase()));

  // ---------- Bewegungsreferenz und dauerhafter Snapshot ----------
  // Ein Konzept verweist auf runId + seqKey + Movement-Version. Damit die Referenz nicht ins Leere läuft, wenn der volle Lauf
  // aus labEngineRuns (40) fällt, wird einmal je Sequenz ein kompakter Snapshot in labMoveSnaps abgelegt (Schlüssel runId:seq).
  const validRun = (r) => !!(r && r.result && r.result.valid && (r.result.items || []).length && r.status !== 'läuft');
  const runsOf = (state) => (state.labEngineRuns || []).filter(validRun);
  const doseText = (x, format) => {
    try {
      const m = LAB.BY_ID[x.id]; if (!m) return x.dose != null ? String(x.dose) : '';
      if (x.once) return '1× (eine Ausführung)';
      if (x.phase) return [].concat(x.phase).map(ph => ph === 'ein' ? 'Einatmen' : 'Ausatmen').join(', ');
      if (x.breaths) return x.breaths + ' Atemzüge';
      return LAB.doseText(m, format, LAB.resolvedDose(m, format, {}, x.dose), {}, x.side);
    } catch (e) { return x.dose != null ? String(x.dose) : ''; }
  };
  const moveName = (x) => { const m = LAB.BY_ID[x.id]; if (!m) return x.id; const v = x.variant && (m.variants || []).find(y => y.key === x.variant); return v ? v.name : m.name; };
  function snapOf(r) {
    const res = r.result, q = res.quality || {}, seq = LABI.seqKey(res.items);
    return { key: r.id + ':' + seq, runId: r.id, seq, engine: r.engineVersion || LABI.UNKNOWN, format: r.params.format, level: r.params.level, created: r.created || null,
      items: LABI.compactItems(res.items).map((c, i) => ({ ...c, n: moveName(res.items[i]), d: doseText(res.items[i], r.params.format), ...(res.items[i].once ? { once: true } : {}) })),
      trans: (res.trans || []).map(t => clip(t.text, 160)), timeline: (res.timeline || []).map(z => [z.move, z.trans, z.side, z.total]),
      trainSec: q.trainSec != null ? q.trainSec : res.exerciseSec, videoSec: res.videoSec, valid: !!res.valid, status: r.status,
      moveIdea: clip((r.leit || {}).idea, 400), description: clip(r.finalDescription, 1600) };
  }
  const snapFor = (state, runId) => { const r = (state.labEngineRuns || []).find(x => x.id === runId); if (r && validRun(r)) return snapOf(r);
    return Object.values(state.labMoveSnaps || {}).find(s => s.runId === runId) || null; };
  const ensureSnap = (snaps, snap) => (!snap || (snaps || {})[snap.key]) ? (snaps || {}) : { ...(snaps || {}), [snap.key]: snap };
  const fmtSec = (s) => s == null ? '–' : s >= 120 ? (Math.round(s / 6) / 10).toString().replace('.', ',') + ' Min.' : Math.round(s) + ' Sek.';
  const describe = (snap) => snap.items.map((x, i) => (i + 1) + '. ' + x.n + ' – ' + (x.d || '–') + (snap.trans[i] ? '\n   ↳ ' + snap.trans[i] : '')).join('\n');

  // ---------- Start auflösen (gezielt, Überraschen mit Vorgaben, vollständig überraschen) ----------
  // form: { start: 'bewegung'|'idee'|'visuell'|null, runId, text, format, prefs: { key: { v, hard } }, wish }
  function resolve(form, mode, state, rnd) {
    rnd = rnd || Math.random;
    const src = mode === 'komplett' ? {} : (form || {});
    const runs = runsOf(state), usedSeq = new Set((state.labConceptIndex || []).map(x => x.seq).filter(Boolean));
    let start = src.start || null, runId = src.runId || null;
    const surprise = mode !== 'gezielt';
    if (!start) {
      if (!surprise) return { error: 'Bitte einen Ausgangspunkt wählen.' };
      start = runs.length && rnd() < 0.5 ? 'bewegung' : 'frei';
    }
    if (start === 'bewegung' && !runId) {
      if (!surprise) return { error: 'Bitte eine Bewegungssequenz wählen.' };
      const fresh = runs.filter(r => !usedSeq.has(LABI.seqKey(r.result.items)));
      const r = pick(fresh.length ? fresh : runs, rnd); if (!r) return { error: 'Keine gültige Bewegungssequenz vorhanden.' }; runId = r.id;
    }
    if ((start === 'idee' || start === 'visuell') && !String(src.text || '').trim()) return { error: start === 'idee' ? 'Bitte die Ausgangsidee eintragen.' : 'Bitte die visuelle Aufgabe eintragen.' };
    const run = start === 'bewegung' ? (state.labEngineRuns || []).find(x => x.id === runId) : null;
    const snap = start === 'bewegung' ? snapFor(state, runId) : null;
    if (start === 'bewegung' && !snap) return { error: 'Die gewählte Sequenz ist nicht (mehr) gültig vorhanden.' };
    const format = start === 'bewegung' ? snap.format : (src.format || (surprise && rnd() < 0.5 ? pick(['F', 'M', 'S'], rnd) : null));
    const hard = [], soft = [], fixed = [];
    if (format) (start === 'bewegung' || src.format ? hard : soft).push(['Format', FORMATS[format]]);
    PREFS.forEach(([k, l, opts]) => { const e = (src.prefs || {})[k]; if (!e || e.v == null || e.v === '') return; fixed.push(k);
      const label = k === 'videoSec' ? e.v + ' Sek.' : Array.isArray(opts[0]) ? ((opts.find(o => o[0] === e.v) || [e.v, e.v])[1]) : e.v;
      (e.hard ? hard : soft).push([l, label]); });
    const pv = (src.prefs || {}).videoSec;
    const impulse = surprise ? (rnd() < 0.5 ? 'Mechanik ' + pick(MECHANICS, rnd) : 'visuelle Ausdrucksform ' + pick(EXPRESSIONS, rnd)) : null;
    return { mode, start, runId: run ? run.id : runId, seq: snap ? snap.seq : null, text: start === 'idee' || start === 'visuell' ? String(src.text).trim() : null,
      format: format || null, prefs: src.prefs || {}, hard, soft, fixed, impulse, wish: mode === 'komplett' ? '' : String(src.wish || '').trim(),
      videoHard: pv && pv.hard ? +pv.v : null };
  }

  // ---------- Context Builder (Stufe 1) ----------
  function memoryOf(state, seq) {
    const idx = (state.labConceptIndex || []).slice().sort((a, b) => String(b.created).localeCompare(String(a.created)));
    const line = (x) => (x.title ? x.title + ': ' : '') + clip(x.premise, 220) + ' [' + [(x.mechanics || []).join('/'), x.narrative, x.expression].filter(Boolean).join(' · ') + ']';
    const memory = idx.filter(x => x.premise).slice(0, 20).map(line);
    const sameSeq = seq ? idx.filter(x => x.seq === seq).flatMap(x => [line(x)].concat((x.alts || []).map(a => (a.t ? a.t + ': ' : '') + clip(a.pr, 160) + ' [' + (a.m || []).join('/') + (a.x ? ' · ' + a.x : '') + ']'))) : [];
    const pieces = (state.content || []).filter(c => c && (c.title || c.hook)).slice(-30).reverse().map(c => clip([c.title, c.hook && c.hook !== c.title ? '„' + c.hook + '“' : ''].filter(Boolean).join(' – '), 140));
    return { memory, sameSeq, pieces, hooks: idx.map(x => x.textHook).filter(Boolean).concat((state.content || []).map(c => c && c.hook).filter(Boolean)), premises: idx.flatMap(x => [{ id: x.id, title: x.title, premise: x.premise }].concat((x.alts || []).map(a => ({ id: x.id, title: a.t, premise: a.pr })))) };
  }
  function buildContext(p, state) {
    const pf = profileOf(state), snap = p.start === 'bewegung' ? snapFor(state, p.runId) : null;
    const mem = memoryOf(state, snap ? snap.seq : null);
    const params = { start: p.start, format: p.format, text: p.text, hard: p.hard, soft: p.soft, impulse: p.impulse, wish: p.wish, videoHard: p.videoHard, profile: profileText(pf),
      memory: mem.memory, sameSeq: mem.sameSeq, pieces: mem.pieces };
    if (snap) Object.assign(params, { level: ['', 'einfach', 'mittel', 'advanced'][snap.level] || '–', sequence: describe(snap), trainLabel: fmtSec(snap.trainSec), fullVideoLabel: fmtSec(snap.videoSec), moveIdea: snap.moveIdea, moveDescription: snap.description });
    return { params, snap, mem, summary: { memory: mem.memory.length, sameSeq: mem.sameSeq.length, pieces: mem.pieces.length, profile: pf.source + (state.labProfile ? ' (bearbeitet)' : ''), hard: p.hard, soft: p.soft, impulse: p.impulse } };
  }

  // ---------- Bewegungsanforderung (Weg B) einordnen ----------
  // Status je harter Anforderung: offen (noch kein Movement-Lauf) | technisch bestätigt | fachliche Bestätigung erforderlich | nicht erfüllt.
  // Prüfbarkeit: technisch (Bibliothek kennt Ausschluss/Equipment/Raum; Übergabe an die Engine ab PR 1b), nachträglich technisch
  // (aus dem Ergebnis ableitbar), fachlich (nicht modelliert, nur durch Oliver bestätigbar). Eine KI-Einschätzung bestätigt nie.
  const CHECK = { ausschluss: 'technisch prüfbar', equipment: 'technisch prüfbar', raum: 'technisch prüfbar', ebene: 'nachträglich technisch prüfbar', position: 'nachträglich technisch prüfbar', requisite: 'nur fachlich bestätigbar', charakter: 'nur fachlich bestätigbar', sonstiges: 'nur fachlich bestätigbar' };
  function classifyNeed(need, format) {
    if (!need) return null;
    const excl = [...new Set((need.hard || []).map(h => h.excl).filter(k => EXCL[k]))];
    let pool = null;
    if (excl.length && format) { try { pool = LAB.MOVES.filter(m => (m.fmt || []).includes(format) && LAB.excluded(m, { excl }).length === 0).length; } catch (e) { pool = null; } }
    const tooSmall = pool != null && pool < 8;
    const hard = (need.hard || []).map(h => { const check = CHECK[h.type] || 'nur fachlich bestätigbar';
      const status = h.type === 'ausschluss' && h.excl && tooSmall ? 'nicht erfüllt' : check === 'nur fachlich bestätigbar' ? 'fachliche Bestätigung erforderlich' : 'offen';
      return { ...h, check, status, ...(h.type === 'ausschluss' && !h.excl ? { note: 'Ausschluss ohne Bibliotheksschlüssel: nicht technisch prüfbar' } : {}) }; });
    return { ...need, hard, excl, pool, poolNote: pool == null ? null : 'Nach den Ausschlüssen bleiben ' + pool + ' Bewegungen im Katalog für ' + FORMATS[format] + (tooSmall ? ' – zu wenige für eine Sequenz' : '') + '. Übergabe der Ausschlüsse an die Movement Engine folgt mit PR 1b.' };
  }

  // ---------- Deterministische Prüfung der Ideen (Stufe 6a, Ideenebene) ----------
  function checkIdeas(json, p, ctx) {
    const ideas = (json.ideas || []), out = {}, global = [];
    const keys = ideas.map(i => i.key);
    if (new Set(keys).size !== keys.length) global.push({ level: 'fehler', text: 'Doppelte Ideenschlüssel' });
    if (ideas.length !== 4) global.push({ level: 'hinweis', text: ideas.length + ' statt 4 Grundideen' });
    if (!keys.includes((json.selection || {}).key)) global.push({ level: 'fehler', text: 'Auswahl verweist auf keine vorhandene Idee' });
    const pf = profileOf(ctx.state || {}), snap = ctx.snap;
    ideas.forEach(I => {
      const e = [], h = []; const E = (t) => e.push(t), H = (t) => h.push(t);
      // Format und Bewegungsbezug
      if (p.start === 'bewegung') { if (I.format !== snap.format) E('Format ' + I.format + ' passt nicht zur Sequenz (' + snap.format + ')'); if (I.movementNeed) H('Bewegungsanforderung trotz vorhandener Sequenz (wird ignoriert)'); }
      else if (!I.movementNeed) E('Bewegungsanforderung fehlt');
      if (p.format && I.format !== p.format) E('Format weicht von der Vorgabe ab');
      const vr = VIDEO_RANGE[I.format]; if (vr && (I.videoSec < vr[0] || I.videoSec > vr[1])) E('Videodauer ' + I.videoSec + ' Sek. außerhalb des Formatrahmens ' + vr[0] + '–' + vr[1] + ' Sek.');
      if (snap && I.videoSec > snap.videoSec + 15) H('Videodauer ' + I.videoSec + ' Sek. länger als die Sequenz in voller Länge (' + Math.round(snap.videoSec) + ' Sek.)');
      // Erzählebenen: jede bewusst entschieden
      const L = I.layers || []; const missing = LAYERS.filter(x => !L.some(y => y.layer === x));
      if (missing.length) E('Erzählebenen nicht entschieden: ' + missing.join(', '));
      if (L.length !== new Set(L.map(x => x.layer)).size) E('Erzählebene doppelt');
      const use = (x) => (L.find(y => y.layer === x) || {}).use === 'verwendet';
      if (!use('Bewegung')) E('Bewegung als Erzählebene abgewählt – für Bewegungsformate nicht möglich');
      const verbal = use('Gesprochene Sprache') || use('Text-Overlay');
      const wantsText = ['sprachlich', 'Text'].includes((I.opening || {}).kind);
      if (wantsText && !I.textHook) E('Sprachlicher Einstieg ohne Wortlaut');
      if (I.textHook && !verbal) E('Text-Hook, obwohl Sprache und Text-Overlay bewusst nicht verwendet werden');
      if (I.textHook && EMOJI.test(I.textHook)) E('Emoji im Text-Hook');
      if (/#\w/.test(I.textHook || '')) E('Hashtag im Text-Hook');
      // Vollständigkeit der Pflichtangaben (nur, was das Konzept selbst braucht)
      ['title', 'premise', 'whyWatch', 'integration', 'movementUse', 'promise', 'dramaturgy', 'visual', 'relevance'].forEach(k => { if (!String(I[k] || '').trim()) E('Leeres Feld: ' + k); });
      if (I.goal === 'DO' && !String(I.doseCommunication || '').trim()) E('Mitmach-Idee ohne Angabe, wie Dosierung und Trainingsdauer vermittelt werden');
      // Verbindliche Vorgaben
      const pr = p.prefs || {}, hardV = (k) => pr[k] && pr[k].hard && pr[k].v != null && pr[k].v !== '' ? pr[k].v : null;
      if (hardV('goal') && I.goal !== hardV('goal')) E('Vorgabe Ziel ' + hardV('goal') + ' nicht erfüllt');
      if (hardV('mechanic') && !has(I.mechanics, hardV('mechanic'))) E('Vorgabe Mechanik „' + hardV('mechanic') + '“ nicht erfüllt');
      if (hardV('narrative') && !has([I.narrative], hardV('narrative'))) E('Vorgabe Erzählweise „' + hardV('narrative') + '“ nicht erfüllt');
      if (hardV('tone') && !has([I.tone], hardV('tone'))) E('Vorgabe Tonalität „' + hardV('tone') + '“ nicht erfüllt');
      if (hardV('expression') && !has([I.expression], hardV('expression'))) E('Vorgabe visueller Stil „' + hardV('expression') + '“ nicht erfüllt');
      if (hardV('filmic') && !has((I.filmic || []).map(f => f.device), hardV('filmic'))) E('Vorgabe filmische Umsetzung „' + hardV('filmic') + '“ nicht erfüllt');
      if (hardV('effort') && I.effort !== hardV('effort')) E('Vorgabe Produktionsaufwand ' + hardV('effort') + ' nicht erfüllt');
      if (hardV('videoSec') && +I.videoSec !== +hardV('videoSec')) E('Vorgabe Videodauer ' + hardV('videoSec') + ' Sek. nicht erfüllt');
      // Zeit- und Dosisangaben gegen die Sequenz (Weg A): öffentliche Texte hart, interne Beschreibung als Hinweis
      if (snap) {
        const allowed = [snap.trainSec, snap.videoSec, I.videoSec].concat(snap.items.map(x => { const m = /^(\d+)\s*Sek/.exec(x.d || ''); return m ? +m[1] : null; })).filter(x => x != null);
        [['textHook', true], ['doseCommunication', true], ['premise', false], ['promise', false], ['dramaturgy', false]].forEach(([k, strict]) => {
          let claims = []; try { claims = LAB.timeClaims(I[k] || ''); } catch (x) { claims = []; }
          claims.forEach(c => { if (!allowed.some(v => Math.abs(c.sec - v) <= Math.max(2, v * 0.1))) (strict ? E : H)('Zeitangabe „' + c.raw + '“ (' + k + ') passt nicht zur Sequenz (Training ' + fmtSec(snap.trainSec) + ', Video ' + fmtSec(snap.videoSec) + ')'); });
        });
      }
      // Equipment gegen das Profil
      (I.equipment || []).forEach(x => { const it = (pf.items || []).find(y => y.name.toLowerCase().includes(String(x).toLowerCase()) || String(x).toLowerCase().includes(y.name.toLowerCase().split(' (')[0]));
        if (!it) H('Equipment „' + x + '“ nicht im Produktionsprofil'); else if (!it.ok) H('Equipment „' + x + '“ ist unbestätigt'); });
      // Gedächtnis: Ähnlichkeit zu früheren Konzepten und identische Hooks (Hinweise, keine Sperre)
      const mem = ctx.mem || { premises: [], hooks: [] };
      const near = mem.premises.map(m => ({ m, s: similar(I.premise, m.premise) })).filter(x => x.s >= SIM).sort((a, b) => b.s - a.s)[0];
      if (near) H('Ähnlich zu früherem Konzept „' + (near.m.title || near.m.id) + '“');
      if (I.textHook && mem.hooks.some(x => normHook(x) === normHook(I.textHook))) H('Identischer Hook wurde schon verwendet');
      out[I.key] = { errors: e, hints: h, status: e.length ? 'ungültig' : h.length ? 'gültig mit Hinweisen' : 'gültig', need: classifyNeed(I.movementNeed, I.format) };
      if (out[I.key].need && out[I.key].need.hard.some(x => x.status === 'nicht erfüllt')) { out[I.key].errors.push('Bewegungsanforderung im Katalog nicht erfüllbar'); out[I.key].status = 'ungültig'; }
    });
    // Unterscheidbarkeit der Ideen untereinander (deterministischer Hinweis)
    for (let i = 0; i < ideas.length; i++) for (let j = i + 1; j < ideas.length; j++) {
      const a = ideas[i], b = ideas[j];
      const same = (a.mechanics || [])[0] === (b.mechanics || [])[0] && a.narrative === b.narrative && a.expression === b.expression;
      if (same || similar(a.premise, b.premise) >= SIM) global.push({ level: 'hinweis', text: 'Ideen ' + a.key + ' und ' + b.key + ' sind sich ähnlich' + (same ? ' (gleiche Mechanik, Erzählweise und Ausdrucksform)' : '') });
    }
    return { perIdea: out, global };
  }

  // Angezeigte Idee: KI-Auswahl, außer sie ist technisch ungültig; dann die bestplatzierte gültige (transparent vermerkt)
  function choose(json, check) {
    const sel = json.selection || {}, ideas = json.ideas || [], ok = (k) => check.perIdea[k] && check.perIdea[k].status !== 'ungültig';
    if (ok(sel.key)) return { key: sel.key, by: 'ki', note: null };
    const order = (sel.ranking || []).concat(ideas.map(i => i.key)).filter((k, i, a) => a.indexOf(k) === i);
    const alt = order.find(ok);
    return alt ? { key: alt, by: 'regel', note: 'KI-Auswahl ' + (sel.key || '–') + ' ist technisch ungültig; angezeigt wird ' + alt + ' (nächste gültige im KI-Ranking).' }
      : { key: sel.key || (ideas[0] || {}).key, by: 'ki', note: 'Keine Idee ist technisch gültig.' };
  }

  // ---------- Lauf (Ablaufsteuerung im Browser, Wiederaufnahme) ----------
  // deps: { ki(type, params, jobId) → {json, usage, usageParts, ms}, poll(jobId) → gleich, save(rec), uid(), now() → ISO, usage(type, d, phase, run) → Einträge, cost(entries) }
  const STAGES = ['Kontext', 'Exploration und Auswahl', 'Prüfung'];
  function newRecord(p, state, deps) {
    const snap = p.start === 'bewegung' ? snapFor(state, p.runId) : null;
    const run = snap ? (state.labEngineRuns || []).find(r => r.id === p.runId) : null;
    return { id: 'ce-' + deps.uid(), created: deps.now(), kind: 'concept', status: 'läuft',
      versions: { ce: VERSION, model: MODEL, movement: (typeof LABI !== 'undefined' && LABI.ENGINE_VERSION) || null, movementOfSequence: snap ? snap.engine : null },
      params: { mode: p.mode, start: p.start, runId: p.runId || null, text: p.text, format: p.format, prefs: p.prefs, hard: p.hard, soft: p.soft, impulse: p.impulse, wish: p.wish, videoHard: p.videoHard },
      moveRef: snap ? { runId: snap.runId, seq: snap.seq, engine: snap.engine, snap: snap.key, inFullRuns: !!run } : null,
      stages: STAGES.map(name => ({ name, status: 'offen' })), quality: { editorial: { status: 'offen', history: [] } } };
  }
  const stageOf = (rec, name) => rec.stages.find(s => s.name === name);
  async function run(p, state, deps) { const rec = newRecord(p, state, deps); deps.save(clone(rec)); return proceed(rec, state, deps); }
  // Setzt einen Lauf fort: abgeschlossene Stufen bleiben, ein laufender KI-Auftrag wird über seine Auftrags-ID abgefragt (kein neuer Aufruf, keine neuen Kosten).
  async function resume(rec0, state, deps) { const rec = clone(rec0); rec.resumed = (rec.resumed || 0) + 1; return proceed(rec, state, deps); }
  const clone = (x) => JSON.parse(JSON.stringify(x));
  async function proceed(rec, state, deps) {
    const save = () => deps.save(clone(rec));
    const p = rec.params;
    let ctx;
    try {
      // 1. Kontext (lokal). Wird bei Wiederaufnahme neu gebildet; er ist nur für einen noch nicht gestarteten KI-Auftrag nötig.
      const s1 = stageOf(rec, 'Kontext'); const t1 = Date.now();
      ctx = buildContext(p, state); ctx.state = state;
      if (s1.status !== 'fertig') { rec.context = ctx.summary; s1.status = 'fertig'; s1.ms = Date.now() - t1; s1.cost = 0; save(); }
      // 2. Exploration und Auswahl (ein KI-Auftrag)
      const s2 = stageOf(rec, 'Exploration und Auswahl');
      if (s2.status !== 'fertig') {
        let d;
        // Ein Auftrag, der noch laufen kann (laufend, Zeitüberschreitung, Netzfehler beim Abfragen), wird nur abgefragt, nie neu gestartet.
        const pollable = s2.jobId && (s2.status === 'läuft' || (s2.status === 'Fehler' && s2.error && ['zeit', 'netz'].includes(s2.error.stage)));
        const failedCost = () => (s2.failed || []).reduce((n, f) => n + (f.cost || 0), 0);
        try {
          if (pollable) { if (s2.status === 'Fehler') { s2.status = 'läuft'; delete s2.error; save(); } d = await deps.poll(s2.jobId); }
          else { s2.jobId = 'ce-' + Date.now().toString(36) + '-' + deps.uid(); s2.status = 'läuft'; s2.startedAt = deps.now(); s2.ki = true; delete s2.error; save(); d = await deps.ki('ceExplore', ctx.params, s2.jobId); }
        } catch (e) {
          s2.status = 'Fehler'; s2.error = e.rec ? { stage: e.rec.stage, error: e.rec.error } : { stage: 'intern', error: e.message }; s2.finishedAt = deps.now();
          // Fehlgeschlagene, abgeschlossene Aufträge werden mit ihren gemeldeten Kosten festgehalten; ein evtl. noch laufender nicht.
          if (!['zeit', 'netz'].includes(s2.error.stage)) { const u = e.rec ? deps.usage('ceExplore', e.rec, 'Exploration · Fehler', rec.id) : []; s2.failed = (s2.failed || []).concat([{ jobId: s2.jobId, error: s2.error, usage: u, cost: deps.cost(u) }]); }
          s2.cost = failedCost(); throw Object.assign(new Error(s2.name + ': ' + s2.error.error), { handled: true });
        }
        // Kosten genau einmal je Auftrag (Zuweisung statt Anhängen: eine doppelte Wiederaufnahme bucht nichts doppelt)
        s2.usage = deps.usage('ceExplore', d, 'Exploration und Auswahl', rec.id); s2.cost = deps.cost(s2.usage) + failedCost(); s2.aiMs = d.ms || null; s2.truncRetry = !!d.truncRetry;
        s2.finishedAt = deps.now(); s2.ms = Date.parse(s2.finishedAt) - Date.parse(s2.startedAt); s2.status = 'fertig';
        const ideas = (d.json.ideas || []).slice().sort((a, b) => String(a.key).localeCompare(String(b.key)));
        rec.obvious = d.json.obvious || []; rec.ideas = ideas; rec.selection = d.json.selection || {}; save();
      }
      // 3. Prüfung (lokal, deterministisch)
      const s3 = stageOf(rec, 'Prüfung'); const t3 = Date.now();
      const chk = checkIdeas({ ideas: rec.ideas, selection: rec.selection }, p, ctx);
      const ch = choose({ ideas: rec.ideas, selection: rec.selection }, chk);
      rec.check = chk; rec.pick = { key: ch.key, by: ch.by, note: ch.note, at: deps.now() };
      rec.quality.tech = techOf(rec); rec.quality.creative = { status: 'KI-Auswahl', independent: false, note: 'Begründete Auswahl der Exploration. Eine unabhängige kreative Prüfung folgt mit PR 2.', why: rec.selection.why || '' };
      s3.status = 'fertig'; s3.ms = Date.now() - t3; s3.cost = 0;
      rec.status = 'fertig';
    } catch (e) { rec.status = 'abgebrochen'; rec.error = e.message; }
    rec.totalCost = rec.stages.reduce((s, x) => s + (x.cost || 0), 0);
    rec.totalMs = rec.stages.reduce((s, x) => s + (x.ms || 0), 0);
    rec.finishedAt = deps.now();
    save();
    return rec;
  }
  const techOf = (rec) => { const c = (rec.check || { perIdea: {} }).perIdea[(rec.pick || {}).key] || { errors: ['keine Idee'], hints: [], status: 'ungültig' };
    return { status: c.status, errors: c.errors, hints: c.hints.concat((rec.check.global || []).map(g => g.text)) }; };

  // ---------- Redaktionelle Entscheidungen (ohne KI) ----------
  const EDITORIAL = { offen: 'offen', ausgewaehlt: 'ausgewählt', gespeichert: 'gespeichert', verworfen: 'verworfen' };
  function setPick(rec, key, now) { if (!(rec.ideas || []).some(i => i.key === key)) return rec; const r = clone(rec); r.pick = { key, by: 'nutzer', note: null, at: now };
    r.quality.tech = techOf(r); r.quality.editorial = { ...r.quality.editorial, status: r.quality.editorial.status === 'gespeichert' ? 'gespeichert' : 'ausgewählt', history: (r.quality.editorial.history || []).concat([{ at: now, pick: key }]) }; return r; }
  function setEditorial(rec, status, now) { const r = clone(rec); r.quality.editorial = { ...r.quality.editorial, status, history: (r.quality.editorial.history || []).concat([{ at: now, status }]) }; return r; }
  const kept = (c) => ['gespeichert', 'ausgewählt'].includes(((c.quality || {}).editorial || {}).status) || (c.protected || []).length > 0 || (c.pieceIds && Object.keys(c.pieceIds).length > 0) || c.status === 'läuft';

  // ---------- Index (dauerhaft, ohne Obergrenze) ----------
  const ideaOf = (rec, key) => (rec.ideas || []).find(i => i.key === (key || (rec.pick || {}).key)) || null;
  function indexEntry(rec) {
    const I = ideaOf(rec) || {}, tech = (rec.quality || {}).tech || {};
    return { id: rec.id, created: rec.created, finishedAt: rec.finishedAt || null, ...(rec.env ? { env: rec.env } : {}), ce: (rec.versions || {}).ce, movement: (rec.versions || {}).movement,
      start: rec.params.start, mode: rec.params.mode, runId: (rec.moveRef || {}).runId || null, seq: (rec.moveRef || {}).seq || null, snap: (rec.moveRef || {}).snap || null,
      status: rec.status, error: rec.error || null, pick: (rec.pick || {}).key || null, pickBy: (rec.pick || {}).by || null,
      format: I.format || rec.params.format || null, title: I.title || null, premise: clip(I.premise, 300), goal: I.goal || null, mechanics: I.mechanics || [], narrative: I.narrative || null, tone: I.tone || null,
      expression: I.expression || null, filmic: (I.filmic || []).map(f => f.device), textHook: I.textHook || null, effort: I.effort || null, videoSec: I.videoSec || null,
      tech: tech.status || null, editorial: ((rec.quality || {}).editorial || {}).status || 'offen', ideas: (rec.ideas || []).length,
      alts: (rec.ideas || []).filter(i => i.key !== I.key).map(i => ({ k: i.key, t: i.title, pr: clip(i.premise, 160), m: i.mechanics || [], x: i.expression || null })),
      cost: rec.totalCost != null ? rec.totalCost : null, ms: rec.totalMs != null ? rec.totalMs : null, bytes: rec.bytes || null, resumed: rec.resumed || 0 };
  }
  const upsertIndex = (index, rec) => rec.status === 'läuft' ? (index || []) : [indexEntry(rec), ...(index || []).filter(x => x.id !== rec.id)];

  // Speichern: Konzept, Index und Snapshot in einem Schritt. Volle Details nicht gespeicherter Läufe: die neuesten 30;
  // gespeicherte, ausgewählte, geschützte, übernommene und laufende Konzepte bleiben immer vollständig. Der Index bleibt immer.
  function store(s, rec0) {
    const rec = { ...rec0, bytes: 0 }; rec.bytes = bytes(rec);
    const list = [rec, ...(s.labConcepts || []).filter(x => x.id !== rec.id)].sort((a, b) => String(b.created).localeCompare(String(a.created)));
    let unsaved = 0; const next = list.filter(c => kept(c) || ++unsaved <= FULL_UNSAVED);
    let snaps = s.labMoveSnaps || {};
    if (rec.moveRef && !(snaps[rec.moveRef.snap])) { const sn = snapFor(s, rec.moveRef.runId); if (sn && sn.key === rec.moveRef.snap) snaps = ensureSnap(snaps, sn); }
    return { ...s, labConcepts: next, labConceptIndex: upsertIndex(s.labConceptIndex, rec), labMoveSnaps: snaps };
  }
  // Einträge im Index, deren volle Details nicht mehr gespeichert sind (sichtbar statt stillschweigend)
  const indexOnly = (s) => { const have = new Set((s.labConcepts || []).map(c => c.id)); return (s.labConceptIndex || []).filter(x => !have.has(x.id)).length; };
  const storage = (s) => ({ concepts: (s.labConcepts || []).length, conceptBytes: bytes(s.labConcepts || []), index: (s.labConceptIndex || []).length, indexBytes: bytes(s.labConceptIndex || []), snaps: Object.keys(s.labMoveSnaps || {}).length, snapBytes: bytes(s.labMoveSnaps || {}), indexOnly: indexOnly(s) });

  return { BUILD, VERSION, MODEL, FORMATS, VIDEO_RANGE, GOALS, MECHANICS, NARRATIVES, TONES, FILMIC, EXPRESSIONS, EFFORT, LAYERS, EXCL, PREFS, FULL_UNSAVED, PROFILE_DEFAULT, EDITORIAL, STAGES,
    profileOf, profileText, bytes, similar, validRun, runsOf, snapOf, snapFor, ensureSnap, describe, fmtSec, resolve, memoryOf, buildContext, classifyNeed, checkIdeas, choose,
    newRecord, run, resume, setPick, setEditorial, kept, ideaOf, indexEntry, upsertIndex, store, indexOnly, storage };
})();
