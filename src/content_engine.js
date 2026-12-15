/* JOGA LAB – Content Engine, Creative Core (PR 1) mit Erweiterungen aus PR 2: Repertoire, Produktionsprofil, Context Builder,
   kreatives Gedächtnis, Ablaufsteuerung mit Wiederaufnahme, deterministische Prüfung, Daten- und Indexverträge.
   Ohne Oberfläche und ohne Netzwerkzugriff: KI-Aufrufe, Speichern und Uhr kommen als Abhängigkeiten (deps) herein.
   Generierungsrelevant zusammen mit src/content_dev.js und netlify/lib/content-ai.mjs → eigene Version CE2-a+<hash> (build.js).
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
  // Produktionsstufen (PR 2): geschätzter Gesamtaufwand inkl. Vorbereitung, Aufbau, ggf. Kameraprogrammierung, Dreh, Wiederholungen, Schnitt, Export.
  // Vorläufige Planungskorridore, keine garantierten Zeiten. Stufen beschreiben Aufwand, nicht Qualität oder Equipment-Menge.
  const EFFORT = [['QUICK', 'QUICK (ca. 5–10 Min.)'], ['CREATIVE', 'CREATIVE (ca. 10–25 Min.)'], ['SIGNATURE', 'SIGNATURE (ca. 25–60 Min.)']];
  const EFFORT_MIN = { QUICK: [5, 10], CREATIVE: [10, 25], SIGNATURE: [25, 60] };
  const LAYERS = ['Bewegung', 'Bildkomposition', 'Gesprochene Sprache', 'Text-Overlay', 'Musik', 'Originalton', 'Sounddesign', 'Schnitt', 'Stille'];
  const EXCL = { hand: 'kein Handstütz', knie: 'keine kniende Position', spruenge: 'keine Sprünge', umkehr: 'keine Umkehrhaltung', rueckbeuge: 'keine intensive Rückbeuge', balance: 'keine Balanceübung' };
  // Steuerfelder: [Schlüssel, Bezeichnung, Optionen]; jeder gesetzte Wert ist verbindlich oder Präferenz
  const PREFS = [['goal', 'Primäres Ziel', GOALS], ['mechanic', 'Kreative Mechanik', MECHANICS], ['narrative', 'Erzählweise', NARRATIVES], ['tone', 'Tonalität', TONES],
    ['filmic', 'Filmische Umsetzung', FILMIC], ['expression', 'Visueller Stil', EXPRESSIONS], ['videoSec', 'Videodauer', [15, 30, 45, 60, 90, 120]], ['effort', 'Produktionsaufwand', EFFORT]];
  const FULL_UNSAVED = 100; // volle Details nicht gespeicherter Läufe ohne Ausarbeitung (Speicherarchitektur S1: 100); gespeicherte, ausgewählte, geschützte, übernommene und ausgearbeitete bleiben immer vollständig

  // Produktionsprofil (PR 2, Briefing 12.12.2026 Abschnitte 9–13): editierbar (state.labProfile), getrennt vom Trainingsprofil der Movement Engine.
  // Status je Gerät: vorhanden | einsatzbereit | unbestätigt. Praktisch bestätigt sind nur die in `uses` genannten Anwendungen;
  // ein vorhandenes Gerät bestätigt keine theoretische Funktion. `open` nennt offene Prüfungen. Nachweislich falsche Angaben
  // (DJI Pocket 3, iPhone Duo, weitere DJI-Kameras) sind entfernt, nicht als unbestätigt weitergeführt.
  const PF_STATUS = ['vorhanden', 'einsatzbereit', 'unbestätigt'];
  const PROFILE_DEFAULT = { v: 2, source: 'Produktionsprofil Briefing 12.12.2026', solo: 'Solo-Produktion: eine Person vor und hinter der Kamera', items: [
    { kind: 'Kamera', name: 'iPhone', status: 'einsatzbereit', uses: ['statische Aufnahme auf Stativ (Setup A)'], note: 'Standardaufbau laut Briefing; weitere Anwendungen nicht bestätigt' },
    { kind: 'Kamera', name: 'Insta360 Luna Pro', status: 'vorhanden', uses: [] },
    { kind: 'Kamera', name: 'Insta360 GO Ultra', status: 'vorhanden', uses: [], note: 'kompakte statische Zusatzkamera' },
    { kind: 'Kamera', name: 'DJI Neo 2 (Kameradrohne)', alias: 'Drohne', status: 'vorhanden', uses: [], safety: true, note: 'neu gekauft; ca. 151 g, Propellerschutz, Rundum-Hinderniserkennung, LiDAR vorn, 4K quer / 2,7K hoch, 2-Achsen-Gimbal, Motivverfolgung, Flugprogramme, Gestensteuerung, Start und Landung auf der Hand, Positionsbestimmung ohne GPS, ca. 19 Min. Flugzeit (Herstellerangaben)',
      open: ['Tracking bei liegenden, gebeugten und umgekehrten Positionen', 'Mindestabstände der Flugprogramme', 'Zuverlässigkeit der Positionsbestimmung', 'Hinderniserkennung im möblierten Wohnraum', 'Eignung konkreter Flugbewegungen in der Raumgeometrie', 'Zunächst nur beaufsichtigte Testflüge mit Sicherheitsabstand; keine autonomen Flüge über oder neben Oliver während der Bewegung'] },
    { kind: 'Kamerabewegung', name: 'iFootage Pico Pro (motorisierter 2-Achs-Kameraslider)', alias: 'Slider', status: 'vorhanden', uses: [], note: 'neu gekauft; 40 cm Schiene, 25,5 cm Verfahrweg, 360°-Drehung, horizontal/vertikal/diagonal, programmierbar und wiederholbar, Akku, App; ca. 820 g; Last horizontal 1,5 kg, vertikal 800 g (Herstellerangaben, keine Einsatzfreigabe)',
      open: ['Mechanische Kompatibilität je Kamera', 'Stabilität des Aufbaus aus Stativ, Slider, Kamera und Zubehör', 'Schwerpunkt, Ausrichtung, Bewegungsraum und Kollisionsfreiheit je Aufbau'] },
    { kind: 'Stativ', name: 'C-Rope CreatorPod', status: 'einsatzbereit', uses: ['statische Kamera'], note: '360°-Kugelkopf, Arca-Swiss, angegeben 2 kg; kombinierter Aufbau mit Slider nicht bestätigt' },
    { kind: 'Mikrofon', name: 'Pro-Mikrofon (genaues Modell nicht bestätigt)', status: 'vorhanden', uses: [] },
    { kind: 'Licht', name: 'ChillBeam LED', status: 'einsatzbereit', uses: [] },
    { kind: 'Licht', name: 'NEEWER 80 W LED Bi-Color COB Videolicht', status: 'einsatzbereit', uses: [] },
    { kind: 'Licht', name: 'NEEWER Parabol-Softbox 90 cm (Bowens)', status: 'einsatzbereit', uses: [] },
    { kind: 'Strom', name: '72-Wh-Akku', status: 'einsatzbereit', uses: [] }, { kind: 'Strom', name: '100-W-PD-Adapter', status: 'einsatzbereit', uses: [] },
    { kind: 'Requisite', name: 'Yogamatte', status: 'einsatzbereit', uses: [] },
    { kind: 'Requisite', name: 'Yogablöcke (frühere Angabe)', status: 'unbestätigt', uses: [] },
  ].map(x => ({ ...x, ok: x.status !== 'unbestätigt' })),
  rooms: [{ name: 'Altbauwohnung Hamburg (Wohnzimmer und Esszimmer)', facts: ['Deckenhöhe ca. 3,60 m', 'Wohn- und Esszimmer durch große Doppelflügeltür verbunden, Öffnung ca. 1,40 m', 'Esstisch bis Tür ca. 1,30 m, Tür bis Yogamatte ca. 1,40–1,50 m', 'Aufnahmeabstand Kamera zur Matte ca. 2–2,50 m', 'Möbliert: Sofa, Regale, Holzboden; kein dauerhaftes Filmstudio', 'Begrenzte horizontale Bewegungsfreiheit', 'Kamera kann aus dem Esszimmer durch die Tür ins Wohnzimmer filmen: Tiefe, Vordergrund, Parallaxe, Reveal, erhöhte Perspektiven', 'Hohe Decke heißt nicht automatisch, dass jede erhöhte Kameraposition oder Drohnenbewegung sicher ist'] }],
  setups: ['A Klassische Ganzkörperaufnahme: Hauptkamera auf Stativ im Esszimmer bzw. an der Doppelflügeltür, Matte im Wohnzimmer, 2–2,50 m, vorhandenes Licht oder NEEWER mit Softbox',
    'B Motorisierte Kamerafahrt: Pico Pro auf stabiler Unterlage oder geeignetem Stativ, an der Tür oder näher an der Matte; Kamera je nach bestätigter Kompatibilität; nur nach Bestätigung der mechanischen Kombination',
    'C Bodennahe Perspektive: Pico Pro bodennah oder GO Ultra als statische Zusatzkamera; Hände, Füße, Körperspannung, Details',
    'D Fliegende Kamera: Neo 2 als zusätzliche Perspektive, kurze kontrollierte Bewegungen; zunächst nur beaufsichtigte Testflüge, keine ungeprüften autonomen Flüge während der Bewegung',
    'E Multikamera: Hauptkamera plus höchstens die eine Zusatzperspektive, die die Idee braucht; keine Empfehlung, alles gleichzeitig einzusetzen'],
  moves: ['JOGA FLOW: seitliche Fahrt mit Gegenschwenk (Routinen, Flows)', 'JOGA RISE: vertikale Fahrt (Aufrichten, Balance, Stand)', 'JOGA REVEAL: Fahrt an einem Vordergrundelement vorbei (Einstiege)',
    'JOGA FOCUS: langsame Annäherung (Einstiege, Erklärungen)', 'JOGA DETAIL: bodennahe Fahrt (Bewegungsdetails)', 'JOGA AIR: erhöhte, schwebende Perspektive (Zusatzaufnahmen)', 'JOGA PERSPECTIVE: Wechsel zwischen Kamerahöhen (Sequenzen)'] };
  // Bestehende Profile v1 (Startwerte von PR 1, nie bearbeitet) werden durch v2 ersetzt; ein bearbeitetes v1-Profil verliert nur die nachweislich falschen Geräte.
  const WRONG_GEAR = /dji ?pocket|iphone duo|weitere insta-kamera|weiteres mikrofon-equipment|dji mic 2/i;
  const profileOf = (state) => { const p = state && state.labProfile; if (!p) return PROFILE_DEFAULT; if ((p.v || 1) >= 2) return p;
    return { ...PROFILE_DEFAULT, items: PROFILE_DEFAULT.items.concat((p.items || []).filter(x => !WRONG_GEAR.test(x.name) && !PROFILE_DEFAULT.items.some(y => y.name === x.name)).map(x => ({ ...x, status: x.ok ? 'vorhanden' : 'unbestätigt', uses: [] }))), migratedFrom: 1 }; };
  const pfItemLine = (x) => x.name + ' [' + (x.status || (x.ok ? 'vorhanden' : 'unbestätigt')) + (x.status === 'unbestätigt' || x.ok === false ? ' – nicht einplanen' : '') + ']'
    + ((x.uses || []).length ? ' praktisch bestätigt: ' + x.uses.join(', ') : ['Kamera', 'Kamerabewegung', 'Stativ'].includes(x.kind) ? ' keine Anwendung praktisch bestätigt' : '') + (x.note ? ' (' + x.note + ')' : '') + ((x.open || []).length ? ' Offen: ' + x.open.join('; ') : '');
  const profileText = (pf) => [pf.solo ? 'Produktion: ' + pf.solo + '.' : ''].concat(['Kamera', 'Kamerabewegung', 'Stativ', 'Mikrofon', 'Licht', 'Strom', 'Requisite', 'Raum', 'Software'].map(k => {
    const l = (pf.items || []).filter(x => x.kind === k); if (!l.length) return '';
    return k + ': ' + l.map(pfItemLine).join('; ');
  })).concat((pf.rooms || []).map(r => 'Drehort ' + r.name + ': ' + (r.facts || []).join('; ')))
    .concat((pf.setups || []).length ? ['Wiederverwendbare Setups (keine Schablonen): ' + pf.setups.join(' | ')] : [])
    .concat((pf.moves || []).length ? ['Interne Arbeitstitel für Kamerabewegungen (offener Katalog, keine Pflicht, keine Bevorzugung bewegter Kameras): ' + pf.moves.join(' | ')] : []).filter(Boolean).join('\n');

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
      moveIdea: clip((r.leit || {}).idea, 400), description: clip(r.finalDescription, 1600),
      // PR 2: Pausen, Anforderungen (Quelle und Status aus PR 1b). Ältere Läufe ohne erfasste Anforderungen: „nicht erfasst“, nie „keine“.
      rest: res.restPer != null ? res.restPer : null, rounds: r.params.rounds != null ? r.params.rounds : null,
      req: reqOfRun(r) };
  }
  // Movement Requirements eines Laufs: erfasst seit PR 1b (Movement-Versionen P1-d+e20ae801 und später bzw. Läufe ab 11.12.2026).
  const PR1B_ENGINES = ['P1-d+e20ae801', 'P1-d+2a866393'];
  function reqOfRun(r) {
    const p = r.params || {}, rec = p.req !== undefined || PR1B_ENGINES.includes(r.engineVersion) || String(r.created || '') >= '2026-12-11';
    if (!rec) return { state: 'nicht erfasst' };
    if (!p.req) return { state: 'keine' };
    return { state: 'erfasst', excl: p.req.excl || [], equip: p.req.equip || [], space: p.req.space || null, source: p.reqSource || null,
      status: ((r.result || {}).requirements || []).map(x => ({ key: x.key, label: x.label, status: x.status, note: x.note || null })) };
  }
  // Anforderungsstand eines Snapshots (ältere Snapshots ohne Feld: nicht erfasst)
  const reqOfSnap = (snap) => (snap && snap.req) || { state: 'nicht erfasst' };
  const snapFor = (state, runId) => { const r = (state.labEngineRuns || []).find(x => x.id === runId); if (r && validRun(r)) return snapOf(r);
    return Object.values(state.labMoveSnaps || {}).find(s => s.runId === runId) || null; };
  const ensureSnap = (snaps, snap) => (!snap || (snaps || {})[snap.key]) ? (snaps || {}) : { ...(snaps || {}), [snap.key]: snap };
  const fmtSec = (s) => s == null ? '–' : s >= 120 ? (Math.round(s / 6) / 10).toString().replace('.', ',') + ' Min.' : Math.round(s) + ' Sek.';
  const describe = (snap) => snap.items.map((x, i) => (i + 1) + '. ' + x.n + ' – ' + (x.d || '–') + (snap.trans[i] ? '\n   ↳ ' + snap.trans[i] : '')).join('\n');

  // ---------- Start auflösen (gezielt, Überraschen mit Vorgaben, vollständig überraschen) ----------
  // form: { start: 'bewegung'|'idee'|'visuell'|'frei'|null, runId, text, format, prefs: { key: { v, hard } }, wish }
  // 'frei': gezielt = die Engine entwickelt eigene Ausgangsgedanken oder visuelle Aufgaben; beim Überraschen = Richtung offen.
  const IMPULSES = ['ein Alltagsgegenstand', 'eine Alltagssituation', 'ein Geräusch', 'ein Ort', 'eine Tageszeit', 'ein verbreitetes Missverständnis über Bewegung', 'ein Vergleich aus Handwerk oder Technik', 'eine Beobachtung über Zeit', 'eine Regel, die gebrochen wird', 'ein Gegenstück aus der Natur', 'eine Frage, die man sich beim Bewegen stellt'];
  const seqUses = (state) => { const u = {}; (state.labConceptIndex || []).forEach(x => { if (x.seq) u[x.seq] = (u[x.seq] || 0) + 1; }); return u; };
  // Gewichtete Wahl: seltener verwendete Sequenzen sind deutlich wahrscheinlicher, ohne starre Rotation
  function pickRun(runs, uses, rnd) {
    const w = runs.map(r => 1 / Math.pow(1 + (uses[LABI.seqKey(r.result.items)] || 0), 2)); const sum = w.reduce((a, b) => a + b, 0);
    let x = rnd() * sum; for (let i = 0; i < runs.length; i++) { x -= w[i]; if (x <= 0) return runs[i]; } return runs[runs.length - 1];
  }
  function resolve(form, mode, state, rnd) {
    rnd = rnd || Math.random;
    const src = mode === 'komplett' ? {} : (form || {});
    const runs = runsOf(state), uses = seqUses(state);
    const surprise = mode !== 'gezielt';
    let start = src.start || null, runId = src.start === 'bewegung' ? (src.runId || null) : null, choice = null;
    if (surprise && start === 'frei') start = null;
    if (!start) {
      if (!surprise) return { error: 'Bitte einen Ausgangspunkt wählen.' };
      start = runs.length && rnd() < 0.5 ? 'bewegung' : 'frei';
      choice = { direction: start === 'bewegung' ? 'Weg A: vorhandene Bewegung → Content' : 'Weg B: eigener Ausgangsgedanke oder visuelle Aufgabe → Bewegungsanforderung' };
    }
    if (start === 'bewegung' && !runId) {
      if (!surprise) return { error: 'Bitte eine Bewegungssequenz wählen.' };
      if (!runs.length) return { error: 'Keine gültige Bewegungssequenz vorhanden.' };
      const r = pickRun(runs, uses, rnd); runId = r.id;
      choice = { ...(choice || { direction: 'Weg A: vorhandene Bewegung → Content' }), runId: r.id, usedBefore: uses[LABI.seqKey(r.result.items)] || 0, candidates: runs.length };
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
    // Zufallsimpuls als weicher Ausgangspunkt: inhaltliche Felder und Mechaniken, keine bloße Stilvorgabe
    const impulse = surprise ? ('Ausgangsfeld: ' + pick(IMPULSES, rnd) + (rnd() < 0.5 ? '; Mechanik: ' + pick(MECHANICS, rnd) : '')) : null;
    if (choice) choice.impulse = impulse;
    return { mode, start, runId: run ? run.id : runId, seq: snap ? snap.seq : null, text: start === 'idee' || start === 'visuell' ? String(src.text).trim() : null,
      format: format || null, prefs: src.prefs || {}, hard, soft, fixed, impulse, wish: mode === 'komplett' ? '' : String(src.wish || '').trim(),
      videoHard: pv && pv.hard ? +pv.v : null, surpriseChoice: choice };
  }

  // ---------- Kreatives Gedächtnis ----------
  // Merkmale je Idee: tragender Gedanke, Erlebnis, Mechanik, Erzählweise, Inszenierung, dramaturgisches Muster und erkennbare Inszenierungsmuster.
  const MOTIFS = [['Draufsicht', /draufsicht|vogelperspektive|top ?shot|von oben|überkopf/i], ['Bodenperspektive', /bodenperspektive|kamera (flach )?am boden|froschperspektive/i],
    ['Detail ohne Gesicht', /extreme nahaufnahme|makro|kein gesicht|nur (die )?hände|ohne gesicht/i], ['Split Screen', /split ?screen|triptychon/i],
    ['Kamera bewegt sich um die Person', /umkreist|kamerakreis|mitdrehende kamera|kreist um/i], ['Schatten oder Silhouette', /schatten|silhouette/i],
    ['Rückwärts oder Loop', /rückwärts|nahtlose[rn]? loop/i], ['Boden als Gegenüber', /der boden (hält|zieht|verlangt|gibt|stellt)/i]];
  const SENTENCE_END = /schlusssatz|ein(en)? (einzigen? )?satz am ende|am ende (sagt|spricht)|einziger satz/i;
  function motifsOf(I) {
    const txt = [I.premise, I.principle, I.visual, I.dramaturgy, I.pattern, (I.filmic || []).map(f => f.device).join(' ')].join(' ');
    const m = MOTIFS.filter(([, re]) => re.test(txt)).map(x => x[0]);
    if ((I.keyTexts || []).some(k => k.role === 'Schlusssatz') || SENTENCE_END.test(txt)) m.push('Stille Bewegung plus ein Satz');
    return m;
  }
  const memLine = (x, status) => [(x.t || x.title) ? (x.t || x.title) + ':' : '', clip(x.pc || x.principle || x.pr || x.premise, 160), x.ex || x.experience ? '| Erlebnis: ' + clip(x.ex || x.experience, 90) : '',
    '| ' + [((x.m || x.mechanics) || []).join('/'), x.n || x.narrative].filter(Boolean).join(', '), x.v || x.visualShort ? '| Inszenierung: ' + clip(x.v || x.visualShort, 90) : '',
    x.pt || x.pattern ? '| Muster: ' + clip(x.pt || x.pattern, 50) : '', '[' + status + ']'].filter(Boolean).join(' ');
  // Ältere Indexeinträge (vor der Überarbeitung) haben noch keine Merkmale: aus den vollen Details ergänzen, sonst aus dem Text ableiten
  function enrich(x, full) {
    if (x.f) return x;
    const c = full.get(x.id), I = c && ideaOf(c);
    if (I) return { ...x, principle: I.principle || null, experience: clip(I.whyWatch, 120), visualShort: clip(I.visual, 120), pattern: I.pattern || null, f: motifsOf(I),
      alts: (c.ideas || []).filter(i => i.key !== I.key).map(i => ({ k: i.key, t: i.title, pc: i.principle || null, pr: clip(i.premise, 140), ex: clip(i.whyWatch, 80), m: i.mechanics || [], n: i.narrative || null, x: i.expression || null, v: clip(i.visual, 80), pt: i.pattern || null, f: motifsOf(i) })) };
    return { ...x, f: motifsOf({ premise: x.premise, filmic: (x.filmic || []).map(d => ({ device: d })) }), alts: (x.alts || []).map(a => a.f ? a : { ...a, f: motifsOf({ premise: a.pr }) }) };
  }
  function memoryOf(state, seq) {
    const full = new Map((state.labConcepts || []).map(c => [c.id, c]));
    const idx = (state.labConceptIndex || []).map(x => enrich(x, full)).sort((a, b) => String(b.created).localeCompare(String(a.created)));
    const st = (x) => x.editorial === 'verworfen' ? 'von Oliver verworfen' : x.editorial === 'gespeichert' ? 'von Oliver gespeichert' : x.pickBy === 'nutzer' ? 'von Oliver gewählt' : 'angezeigt';
    const all = (x) => (x.premise ? [memLine(x, st(x))] : []).concat((x.alts || []).map(a => memLine(a, 'frühere Alternative, nicht verworfen')));
    const memory = idx.filter(x => x.premise && x.seq !== seq).slice(0, 12).flatMap(x => [memLine(x, st(x))]);
    const sameSeq = seq ? idx.filter(x => x.seq === seq).flatMap(all) : [];
    // Wiederkehrende Muster über alle Sequenzen (letzte 30 Läufe, alle Ideen)
    const cnt = {}; idx.slice(0, 30).forEach(x => [x.f || []].concat((x.alts || []).map(a => a.f || [])).forEach(fs => fs.forEach(f => { cnt[f] = (cnt[f] || 0) + 1; })));
    const patterns = Object.entries(cnt).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([f, n]) => f + ' (' + n + '× in den letzten Läufen)');
    const pieces = (state.content || []).filter(c => c && (c.title || c.hook)).slice(-30).reverse().map(c => clip([c.title, c.hook && c.hook !== c.title ? '„' + c.hook + '“' : ''].filter(Boolean).join(' – '), 140));
    const ideas = idx.flatMap(x => [{ id: x.id, title: x.title, premise: x.premise, principle: x.principle, m: x.mechanics, n: x.narrative, pt: x.pattern, f: x.f || [] }]
      .concat((x.alts || []).map(a => ({ id: x.id, title: a.t, premise: a.pr, principle: a.pc, m: a.m, n: a.n, pt: a.pt, f: a.f || [] }))));
    return { memory, sameSeq, patterns, pieces, hooks: idx.flatMap(x => [x.textHook].concat(x.keyTexts || [])).filter(Boolean).concat((state.content || []).map(c => c && c.hook).filter(Boolean)), ideas };
  }
  function buildContext(p, state) {
    const pf = profileOf(state), snap = p.start === 'bewegung' ? snapFor(state, p.runId) : null;
    const mem = memoryOf(state, snap ? snap.seq : null);
    const params = { start: p.start, format: p.format, text: p.text, hard: p.hard, soft: p.soft, impulse: p.impulse, wish: p.wish, videoHard: p.videoHard, profile: profileText(pf),
      memory: mem.memory, sameSeq: mem.sameSeq, patterns: mem.patterns, pieces: mem.pieces };
    if (snap) Object.assign(params, { level: ['', 'einfach', 'mittel', 'advanced'][snap.level] || '–', sequence: describe(snap), trainLabel: fmtSec(snap.trainSec), fullVideoLabel: fmtSec(snap.videoSec), moveIdea: snap.moveIdea, moveDescription: snap.description });
    return { params, snap, mem, summary: { memory: mem.memory.length, sameSeq: mem.sameSeq.length, patterns: mem.patterns, pieces: mem.pieces.length, profile: pf.source + (state.labProfile ? ' (bearbeitet)' : ''), hard: p.hard, soft: p.soft, impulse: p.impulse } };
  }

  // ---------- Bewegungsanforderung (Weg B) einordnen ----------
  // Status je harter Anforderung: offen (noch kein Movement-Lauf) | technisch bestätigt | fachliche Bestätigung erforderlich |
  // praktische Prüfung erforderlich | nicht erfüllt. Die Prüfbarkeit folgt aus dem, was das System tatsächlich modelliert, nicht aus dem KI-Typ allein:
  // Ein Ausschluss ist nur technisch prüfbar, wenn er einen Bibliotheksschlüssel hat UND keine weitere, nicht modellierte Bedingung enthält.
  // Zusätzliche Absicherung: Begriffe wie Hände/Halten/Requisite/Verschütten machen eine Anforderung nie technisch prüfbar.
  const CHECK = { ausschluss: 'technisch prüfbar', equipment: 'technisch prüfbar', raum: 'technisch prüfbar', ebene: 'nachträglich technisch prüfbar', position: 'nachträglich technisch prüfbar', requisite: 'nur fachlich bestätigbar', charakter: 'nur fachlich bestätigbar', sonstiges: 'nur fachlich bestätigbar', praktisch: 'erst praktisch überprüfbar' };
  const HOLD = /\b(hält|halten|gehalten|hand|hände|tragen|trägt|requisit|glas|gegenstand|verschütt|fällt|herunter|balancier)/i;
  const PURE_EXCL = { hand: /^(kein(e)?|ohne)\s+(hand-?stütz|stütz auf den händen|handstütz)/i };
  function classifyNeed(need, format) {
    if (!need) return null;
    const props = (need.props || []).map(x => String(x).toLowerCase());
    const hard = [];
    (need.hard || []).forEach(h => {
      const t = String(h.text || ''); let check = CHECK[h.type] || 'nur fachlich bestätigbar', note = null;
      const mentionsProp = props.some(p => p && t.toLowerCase().includes(p));
      const extra = HOLD.test(t) && !(h.type === 'ausschluss' && h.excl && PURE_EXCL[h.excl] && PURE_EXCL[h.excl].test(t.trim()) && !/glas|requisit|halten|hält|trag/i.test(t));
      if (check.startsWith('technisch') || check.startsWith('nachträglich')) {
        if (h.type === 'ausschluss' && !h.excl) { check = 'nur fachlich bestätigbar'; note = 'Ausschluss ohne Bibliotheksschlüssel'; }
        else if (extra || mentionsProp) {
          // zusammengesetzt: technischer Teil bleibt technisch prüfbar, der nicht modellierte Teil wird eigene Bedingung
          if (h.type === 'ausschluss' && h.excl) hard.push({ text: EXCL[h.excl] || h.text, type: 'ausschluss', excl: h.excl, check: 'technisch prüfbar', status: 'offen', derived: true, from: t });
          hard.push({ text: t, type: h.type === 'ausschluss' ? 'requisite' : h.type, excl: null, check: 'nur fachlich bestätigbar', status: 'fachliche Bestätigung erforderlich', note: 'Zusammengesetzte Anforderung: enthält eine nicht modellierte Bedingung (Hände, Halten oder Requisite)', split: true });
          return;
        }
      }
      const status = check === 'nur fachlich bestätigbar' ? 'fachliche Bestätigung erforderlich' : check === 'erst praktisch überprüfbar' ? 'praktische Prüfung erforderlich' : 'offen';
      hard.push({ ...h, check, status, ...(note ? { note } : {}) });
    });
    const excl = [...new Set(hard.map(h => h.excl).filter(k => EXCL[k]))];
    let pool = null;
    if (excl.length && format) { try { pool = LAB.MOVES.filter(m => (m.fmt || []).includes(format) && LAB.excluded(m, { excl }).length === 0).length; } catch (e) { pool = null; } }
    const tooSmall = pool != null && pool < 8;
    if (tooSmall) hard.forEach(h => { if (h.excl) h.status = 'nicht erfüllt'; });
    return { ...need, hard, excl, pool, poolNote: pool == null ? null : 'Nach den Ausschlüssen bleiben ' + pool + ' Bewegungen im Katalog für ' + FORMATS[format] + (tooSmall ? ' – zu wenige für eine Sequenz' : '') + '. Übergabe der Ausschlüsse an die Movement Engine folgt mit PR 1b.' };
  }

  // ---------- Zeitangaben semantisch einordnen ----------
  // Spannen bleiben Spannen; Art aus dem Umfeld: Trainingsdauer, Videodauer oder dramaturgischer Abschnitt.
  const TIME = /(\d+(?:[.,]\d+)?)(?:\s*(?:–|-|bis)\s*(\d+(?:[.,]\d+)?))?\s*(Sekunden|Sek\.?|Minuten|Min\.?)(?![a-zäöüß])/gi;
  // Art einer Zeitangabe: das nächstliegende Signalwort im selben Satz entscheidet (Nachtest 10.12.: „Das hier waren 40 Sekunden.
  // Die Routine dauert 8,5 Minuten.“ wurde als Trainingsdauer gelesen). Ohne Signal im Satz zählt das nähere Umfeld.
  const KIND_SIG = [['training', /routine|training|trainier|insgesamt|dauert|mitmach|komplett|ganze[ns]? (übung|sequenz)|echte[ns]?|runden?\b|wiederholung|täglich|pro tag/g],
    ['video', /video|clip|reel|im film|das hier waren|hier siehst|siehst du hier|was du siehst/g],
    ['abschnitt', /gekürzt|kürz|ausschnitt|je phase|pro phase|pro übung|je übung|\bje\b|einstellung|sequenzteil|abschnitt/g]];
  function nearestKind(seg, at) {
    let best = null;
    KIND_SIG.forEach(([k, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(seg))) { const d = Math.abs(m.index - at); if (!best || d < best.d) best = { k, d }; } });
    return best ? best.k : null;
  }
  function timeClaims(text) {
    const s = String(text || ''), low = s.toLowerCase(), out = []; let m; TIME.lastIndex = 0;
    while ((m = TIME.exec(s))) {
      const f = /^min/i.test(m[3]) ? 60 : 1, a = parseFloat(m[1].replace(',', '.')) * f, b = m[2] ? parseFloat(m[2].replace(',', '.')) * f : a;
      // Satzgrenzen: Punkt, Ausrufe- oder Fragezeichen, Semikolon, Zeilenumbruch, Schrägstrich (nicht Dezimalkomma, nicht „Min.“/„Sek.“)
      const bound = /(?<!\b(?:min|sek|ca|z\.b|u\.a|bzw))[.!?;\n/](?!\d)/g;
      let st = 0, en = s.length, x; bound.lastIndex = 0;
      while ((x = bound.exec(low))) { if (x.index < m.index) st = x.index + 1; else if (x.index >= m.index + m[0].length) { en = x.index; break; } }
      const kind = nearestKind(low.slice(st, en), m.index - st)
        || nearestKind(low.slice(Math.max(0, m.index - 60), m.index + m[0].length + 25), Math.min(60, m.index)) || 'abschnitt';
      out.push({ raw: m[0], lo: Math.min(a, b), hi: Math.max(a, b), kind });
    }
    return out;
  }
  const fits = (v, c) => v != null && v >= c.lo - Math.max(5, c.lo * 0.1) && v <= c.hi + Math.max(5, c.hi * 0.1);

  // ---------- Produktion: Profil und Inszenierung ----------
  const normGear = (s) => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[\s\-–_.]/g, '');
  // Schreibweisen-tolerant (PR 2): „NEEWER 80W Bi-Color COB“ = „NEEWER 80 W LED Bi-Color COB Videolicht“. Gleich, wenn der eine Name den anderen
  // enthält oder die Wortbestandteile des kürzeren Namens weitgehend (≥ 2 und ≥ 60 %) im längeren vorkommen.
  const gearTokens = (s) => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/(\d)\s+(w|wh|cm|mm|m|g|kg)\b/g, '$1$2').split(/[^a-zäöüß0-9]+/).filter(x => x.length >= 2);
  const gearMatch = (a, b) => { const na = normGear(a), nb = normGear(b); if (!na || !nb) return false; if (na.includes(nb) || nb.includes(na)) return true;
    const ta = gearTokens(a), tb = new Set(gearTokens(b)); const small = ta.length <= tb.size ? ta : [...tb], big = ta.length <= tb.size ? tb : new Set(ta);
    const hit = small.filter(x => big.has(x)).length; return hit >= 2 && hit / small.length >= 0.6; };
  const GEAR = [['Drehteller', /drehteller/i], ['Slider', /\bslider/i], ['Drohne', /drohne/i], ['Kran', /\bkran(fahrt)?\b/i], ['Galgen oder Deckenhalterung', /galgen|deckenhalter|überkopf-?(stativ|halterung)|overhead-?(stativ|arm)/i],
    ['Teleprompter', /teleprompter/i], ['Projektor', /projektor/i], ['Greenscreen', /greenscreen/i], ['Nebelmaschine', /nebelmaschine|\bnebel\b/i], ['zweite Kamera', /zweite kamera|zwei kameras|zweiter kamerablickwinkel gleichzeitig/i]];
  function productionHints(I, pf) {
    const h = [], need = ((I.production || {}).needs || []);
    const has = (n) => need.includes(n);
    (I.equipment || []).forEach(x => { const it = (pf.items || []).find(y => gearMatch(x, y.name) || (y.alias && normGear(x).includes(normGear(y.alias))));
      if (!it) { if (!has('zusätzliches Equipment')) h.push('Equipment „' + x + '“ nicht im Produktionsprofil'); } else if (!it.ok) h.push('Equipment „' + x + '“ ist unbestätigt'); });
    const staging = [I.visual, I.dramaturgy, I.movementUse, (I.filmic || []).map(f => f.device + ' ' + f.function).join(' '), (I.production || {}).note].join(' ');
    const inProfile = (re) => (pf.items || []).some(y => y.ok !== false && y.status !== 'unbestätigt' && re.test(y.name + ' ' + (y.alias || '')));
    GEAR.forEach(([n, re]) => { if (re.test(staging) && !inProfile(re) && !has('zusätzliches Equipment')) h.push('Inszenierung braucht ' + n + ' (nicht im Profil, nicht als zusätzliches Equipment ausgewiesen)'); });
    const m = motifsOf(I);
    if (m.includes('Draufsicht') && !has('zusätzliches Equipment') && !has('praktische Prüfung')) h.push('Draufsicht: Halterung nicht im Profil, nicht als Voraussetzung ausgewiesen');
    if (m.includes('Kamera bewegt sich um die Person') && !has('zusätzliche Person') && !has('zusätzliches Equipment')) h.push('Bewegte Kamera um die Person bei Solo-Dreh: zusätzliche Person oder Technik nicht ausgewiesen');
    return h;
  }

  // ---------- Aussagen über die Sequenz gegen den Bewegungs-Snapshot ----------
  // Strukturierte Aussagen (sequenceClaims) werden exakt geprüft. Fließtext wird nur auf ein enges Muster
  // (behauptete ungleiche Seiten) abgesucht; eine vollständige semantische Prüfung findet nicht statt.
  const normName = (s) => String(s || '').toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
  const sideOf = (x) => x.side === 'R' || /\brechts\b/.test(x.d || '') ? 'rechts' : x.side === 'L' || /\blinks\b/.test(x.d || '') ? 'links' : null;
  const doseCore = (x) => String(x.d || '').replace(/\b(rechts|links)\b/g, '').trim();
  const secsOf = (s) => { const t = timeClaims(s)[0]; return t ? [t.lo, t.hi] : null; };
  const repsOf = (s) => { const m = String(s || '').match(/(\d+)\s*(x|×|mal|wiederholung)/i); return m ? +m[1] : (/^\s*\d+\s*$/.test(String(s)) ? +s : null); };
  function itemsFor(snap, c) {
    if (c.step != null && snap.items[c.step - 1]) return [{ x: snap.items[c.step - 1], i: c.step - 1 }];
    if (!c.move) return [];
    const n = normName(c.move);
    return snap.items.map((x, i) => ({ x, i })).filter(o => normName(o.x.n).includes(n) || (n.length > 3 && n.includes(normName(o.x.n))));
  }
  // Korrekturauftrag PR 2: Trainingsdauer, volle Länge, Videodauer, Clipdauer, Bewegungsdauer, Haltezeit und Wiederholungen sind getrennte Größen.
  // Eine als Trainingsdauer etikettierte Angabe, die erkennbar die Video- oder volle Länge meint, wird nicht als falsche Trainingsdauer gewertet,
  // sondern als „falsch klassifiziert“ ausgewiesen und gegen die passende Größe geprüft (Abnahme T6).
  const VIDEO_WORD = /video|volle[rn]? länge|in voller länge|clip|im film|schnitt/i;
  function checkSeqClaims(claims, snap, opt) {
    const o = opt || {};
    return (claims || []).map(c0 => {
      let c = c0, reclass = null;
      if (c.kind === 'Trainingsdauer' && VIDEO_WORD.test(c.value + ' ' + (c.move || ''))) { reclass = /voll|länge/i.test(c.value) ? 'Volle Länge' : 'Videodauer'; c = { ...c0, kind: reclass }; }
      const R = (status, note) => ({ ...c0, ...(reclass ? { reclassified: reclass } : {}), status: reclass && status !== 'Widerspruch' ? 'falsch klassifiziert' : status, note: reclass ? 'als Trainingsdauer etikettiert, gemeint ist ' + reclass + (note ? ' – ' + note : '') : note });
      if (!snap) return R('Zielwert', 'Es gibt noch keine Sequenz');
      if (c.kind === 'Volle Länge') { const t = timeClaims(c.value)[0]; if (!t || snap.videoSec == null) return R('nicht prüfbar', 'Wert nicht lesbar');
        return fits(snap.videoSec, t) ? R('stimmt') : R('Widerspruch', 'Sequenz in voller Länge: ' + fmtSec(snap.videoSec)); }
      if (c.kind === 'Videodauer') { const t = timeClaims(c.value)[0]; if (!t || !o.videoSec) return R('nicht prüfbar', 'Wert nicht lesbar');
        return fits(o.videoSec, t) ? R('stimmt') : R('Widerspruch', 'Videodauer: ' + o.videoSec + ' Sek.'); }
      if (c.kind === 'Clipdauer') return R('nicht prüfbar', 'Clipdauer ist eine Schnittentscheidung');
      if (c.kind === 'Bewegungsdauer') c = { ...c, kind: 'Haltezeit' };
      if (c.kind === 'Trainingsdauer') { const t = timeClaims(c.value)[0]; if (!t) return R('nicht prüfbar', 'Wert nicht lesbar');
        return fits(snap.trainSec, t) ? R('stimmt') : R('Widerspruch', 'Sequenz: ' + fmtSec(snap.trainSec)); }
      if (c.kind === 'Bewegungsname') { // Name steht je nach Ausarbeitung in move oder value; Dosierungsangaben („8 Sek.“, „1x rechts“) sind kein Name
        const named = (t) => { const n = normName(t); return n && snap.items.some(x => normName(x.n).includes(n) || (n.length > 3 && n.includes(normName(x.n)))); };
        const cands = [c.move, c.value].filter(t => t && normName(t) && !secsOf(t) && repsOf(t) == null && !/^\s*(\d+\s*x\s*)?(rechts|links|beide seiten|je seite)\s*$/i.test(t));
        if (!cands.length) return R('nicht prüfbar', 'Kein Bewegungsname angegeben');
        return cands.some(named) ? R('stimmt') : R('Widerspruch', 'Keine Bewegung „' + cands[0] + '“ in der Sequenz'); }
      const hits = itemsFor(snap, c);
      if (!hits.length) return R('nicht prüfbar', 'Schritt oder Bewegung nicht zuordenbar');
      if (c.kind === 'Haltezeit') { const v = secsOf(c.value); if (!v) return R('nicht prüfbar', 'Wert nicht lesbar');
        const ok = hits.some(o => { const s = secsOf(o.x.d); return s && v[1] >= s[0] - Math.max(1, s[0] * 0.1) && v[0] <= s[1] + Math.max(1, s[1] * 0.1); });
        return ok ? R('stimmt') : R('Widerspruch', 'Sequenz: ' + hits.map(o => (o.i + 1) + '. ' + o.x.n + ' – ' + o.x.d).join('; ')); }
      if (c.kind === 'Wiederholungen') { const v = repsOf(c.value); if (v == null) return R('nicht prüfbar', 'Wert nicht lesbar');
        return hits.some(o => repsOf(o.x.d) === v) ? R('stimmt') : R('Widerspruch', 'Sequenz: ' + hits.map(o => (o.i + 1) + '. ' + o.x.n + ' – ' + o.x.d).join('; ')); }
      if (c.kind === 'Seite') { const v = /rechts/i.test(c.value) ? 'rechts' : /links/i.test(c.value) ? 'links' : /beid/i.test(c.value) ? 'beide' : null; if (!v) return R('nicht prüfbar', 'Wert nicht lesbar');
        const sides = hits.map(o => sideOf(o.x)).filter(Boolean);
        const ok = v === 'beide' ? new Set(sides).size === 2 || hits.some(o => /je seite|beid/i.test(o.x.d)) : sides.includes(v);
        return ok ? R('stimmt') : R('Widerspruch', 'Sequenz: ' + hits.map(o => (o.i + 1) + '. ' + o.x.n + ' – ' + o.x.d).join('; ')); }
      if (c.kind === 'Reihenfolge') { const later = itemsFor(snap, { move: c.value }); if (!later.length) return R('nicht prüfbar', 'Spätere Bewegung nicht zuordenbar');
        return Math.min(...hits.map(o => o.i)) < Math.max(...later.map(o => o.i)) ? R('stimmt') : R('Widerspruch', c.move + ' kommt nicht vor ' + c.value); }
      if (c.kind === 'Seitenvergleich') { const r = hits.filter(o => sideOf(o.x) === 'rechts'), l = hits.filter(o => sideOf(o.x) === 'links');
        if (!r.length || !l.length) return R('nicht prüfbar', 'Keine Seitenpaare gefunden');
        const same = r.every(a => l.some(b => b.x.id === a.x.id && doseCore(b.x) === doseCore(a.x)));
        const claimSame = !/ungleich|nicht gleich|anders|unterschied/i.test(c.value);
        return same === claimSame ? R('stimmt') : R('Widerspruch', same ? 'Beide Seiten sind gleich dosiert' : 'Die Seiten sind unterschiedlich dosiert'); }
      return R('nicht prüfbar');
    });
  }
  // Enges Fließtext-Muster: behauptete Ungleichheit der Seiten, obwohl die Sequenz beide Seiten gleich dosiert
  const UNEQUAL = /(rechts[^.]{0,40}links|links[^.]{0,40}rechts)[^.]{0,40}(nicht identisch|nicht gleich|ungleich|unterschiedlich|anders lang)|(nicht identisch|ungleich|unterschiedlich lang)[^.]{0,40}(rechts|links)/i;
  function symmetric(snap) {
    const r = snap.items.filter(x => sideOf(x) === 'rechts'), l = snap.items.filter(x => sideOf(x) === 'links');
    return r.length > 0 && r.length === l.length && r.every(a => l.some(b => b.id === a.id && doseCore(b) === doseCore(a)));
  }
  // Tragende Texte: persönlich unbestätigt (KI-Kennzeichnung oder enges Muster), Messwerte unbestätigt
  const PERSONAL = /\bich\b[^.!?]{0,40}\b(früher|damals|jahrelang|seit jahren|immer schon|als kind|zum ersten mal|nie wieder)\b|\b(früher|damals)\b[^.!?]{0,25}\bich\b|\bich (war|hatte) (mal|früher|damals|jahrelang)\b|\bmein(e|en|em)? (arzt|ärztin|physio|therapeut\w*|bandscheibe|verletzung|op)\b/i;
  const MEASURE = /\b\d+(?:[.,]\d+)?\s*(cm|mm|meter|m|grad|°|kg|prozent|%|bpm|km)(?![a-zäöü])/i;
  const MEASURED = /gemessen|messen\b|misst|messung|maßband|zollstock|winkelmesser|pulsuhr|waage/i;
  function textStatus(I) {
    const real = MEASURED.test([I.premise, I.dramaturgy, I.movementUse, (I.production || {}).note].join(' ')) && !/geschätzt|schätzen|plausibel berechnet/i.test((I.production || {}).note || '');
    return (I.keyTexts || []).map(k => k.personal || PERSONAL.test(k.text || '') ? 'persönlich, unbestätigt' : MEASURE.test(k.text || '') ? (real ? 'Messung im Dreh erforderlich' : 'Messwert, unbestätigt') : null);
  }

  // ---------- Deterministische Prüfung der Ideen (Stufe 6a, Ideenebene) ----------
  const PLACEHOLDER = /\[[^\]]*\]|\.\.\.|…|\bXY\b|\bTODO\b|\btbd\b/i;
  const IN_VIDEO = ['Sprache', 'Overlay', 'End-Card', 'Bild'];
  function checkIdeas(json, p, ctx) {
    const ideas = (json.ideas || []), out = {}, global = [];
    const keys = ideas.map(i => i.key);
    if (new Set(keys).size !== keys.length) global.push({ level: 'fehler', text: 'Doppelte Ideenschlüssel' });
    if (ideas.length !== 4) global.push({ level: 'hinweis', text: ideas.length + ' statt 4 Grundideen' });
    if (!keys.includes((json.selection || {}).key)) global.push({ level: 'fehler', text: 'Auswahl verweist auf keine vorhandene Idee' });
    const pf = profileOf(ctx.state || {}), snap = ctx.snap;
    ideas.forEach(I => {
      const e = [], h = []; const E = (t) => e.push(t), H = (t) => h.push(t);
      const kt = I.keyTexts || [], ktText = kt.map(k => k.text).join(' \n ');
      // Format und Bewegungsbezug
      if (p.start === 'bewegung') { if (I.format !== snap.format) E('Format ' + I.format + ' passt nicht zur Sequenz (' + snap.format + ')'); if (I.movementNeed) H('Bewegungsanforderung trotz vorhandener Sequenz (wird ignoriert)'); }
      else if (!I.movementNeed) E('Bewegungsanforderung fehlt');
      if (p.format && I.format !== p.format) E('Format weicht von der Vorgabe ab');
      const vr = VIDEO_RANGE[I.format]; if (vr && (I.videoSec < vr[0] || I.videoSec > vr[1])) E('Videodauer ' + I.videoSec + ' Sek. außerhalb des Formatrahmens ' + vr[0] + '–' + vr[1] + ' Sek.');
      // Mini Flow in Echtzeit: Video länger als die Sequenz nur mit gedehnter Wiedergabe (Slow Motion, Loop, Wiederholung) erklärbar
      const stretched = /slow ?motion|zeitlupe|loop|zweimal|wiederhol|freeze/i.test([I.dramaturgy, I.movementUse, (I.filmic || []).map(f => f.device).join(' ')].join(' '));
      if (snap && snap.format === 'F' && I.videoSec > snap.videoSec + 15 && !stretched) H('Videodauer ' + I.videoSec + ' Sek. länger als der Flow in Echtzeit (' + Math.round(snap.videoSec) + ' Sek.), ohne gedehnte Wiedergabe');
      // Erzählebenen: jede bewusst entschieden
      const L = I.layers || []; const missing = LAYERS.filter(x => !L.some(y => y.layer === x));
      if (missing.length) E('Erzählebenen nicht entschieden: ' + missing.join(', '));
      if (L.length !== new Set(L.map(x => x.layer)).size) E('Erzählebene doppelt');
      const use = (x) => (L.find(y => y.layer === x) || {}).use === 'verwendet';
      if (!use('Bewegung')) E('Bewegung als Erzählebene abgewählt – für Bewegungsformate nicht möglich');
      const verbal = use('Gesprochene Sprache') || use('Text-Overlay');
      // Tragende Texte: ausformuliert, ohne Platzhalter, passend zu den Ebenen
      if (['sprachlich', 'Text'].includes((I.opening || {}).kind) && !kt.some(k => k.role === 'Einstieg')) E('Sprachlicher Einstieg ohne Wortlaut');
      if (verbal && !kt.length) E('Sprache oder Text-Overlay verwendet, aber kein tragender Text ausformuliert');
      if (verbal && /satz|pointe|monolog|voiceover|einblendung|sagt|spricht/i.test([I.premise, I.dramaturgy].join(' ')) && !kt.some(k => ['Pointe', 'Schlusssatz', 'Voiceover', 'Dialog', 'Overlay', 'End-Card', 'Einstieg'].includes(k.role))) E('Wirkung hängt von einem Satz ab, der nicht ausformuliert ist');
      if (kt.length && !verbal) E('Tragender Text, obwohl Sprache und Text-Overlay bewusst nicht verwendet werden');
      kt.forEach(k => { if (!String(k.text || '').trim() || PLACEHOLDER.test(k.text)) E('Text „' + clip(k.text, 40) + '“ (' + k.role + ') nicht ausformuliert'); });
      if (EMOJI.test(ktText)) E('Emoji in einem tragenden Text');
      if (/#\w/.test(ktText)) E('Hashtag in einem tragenden Text');
      // Persönliche Angaben: nichts erfinden
      const allTxt = [ktText, I.premise, I.dramaturgy, I.promise].join(' ');
      if (/\b19[2-9]\d\b|baujahr|jahrgang|geboren/i.test(ktText)) E('Unbestätigte persönliche Angabe (Jahreszahl oder Herkunft) in einem tragenden Text');
      else if (/\b19[2-9]\d\b|baujahr|jahrgang/i.test(allTxt)) H('Mögliche unbestätigte persönliche Angabe (Jahreszahl)');
      if (/\b[2-9]\d\s*jahre?\b|\bmit [4-7]\d\b/i.test(allTxt)) H('Altersangabe: nur bestätigt und nur, wenn die Idee sie braucht');
      // Vollständigkeit der Pflichtangaben
      ['title', 'principle', 'premise', 'whyWatch', 'integration', 'movementUse', 'promise', 'dramaturgy', 'visual', 'relevance'].forEach(k => { if (!String(I[k] || '').trim()) E('Leeres Feld: ' + k); });
      // Mitmachen: Dosis und Trainingsdauer im Video
      // DO: Mitmach-Anleitung (doInstruction) von allgemeinem Bewegungsimpuls unterscheiden. Hauptziel DO verlangt eine Anleitung;
      // bei Zweitziel DO entscheidet die ausdrückliche Angabe. Mit Anleitung gilt die Dosierungsregel (Feld oder tragender Text).
      const hardDO = (p.prefs || {}).goal && p.prefs.goal.hard && p.prefs.goal.v === 'DO';
      const instr = I.doInstruction === true ? true : I.doInstruction === false ? false : null;
      const doseInTexts = kt.some(k => ['Overlay', 'End-Card', 'Schlusssatz', 'Dialog', 'Voiceover', 'Einstieg', 'Pointe'].includes(k.role) && timeClaims(k.text).some(c => c.kind === 'training'));
      const doseOk = IN_VIDEO.includes(I.doseChannel) && !!(String(I.doseCommunication || '').trim() || doseInTexts);
      if (I.goal === 'DO' && instr === false) E((hardDO ? 'Verbindliches Ziel DO' : 'Hauptziel DO') + ' ohne Mitmach-Anleitung');
      if (I.goal2 === 'DO' && instr === null) H('DO als Zweitziel: Angabe fehlt, ob das Konzept eine konkrete Bewegung zum Nachmachen vermittelt');
      if (I.goal2 === 'DO' && I.goal !== 'DO' && instr === false) H('DO als Zweitziel ohne Mitmach-Anleitung: eher Bewegungsimpuls innerhalb ' + I.goal + '; Zielklassifizierung prüfen');
      const needsDose = I.goal === 'DO' ? instr !== false : I.goal2 === 'DO' && instr === true;
      if (needsDose && !doseOk) E('Mitmach-Anleitung vermittelt Dosierung und Trainingsdauer nicht im Video');
      if (instr === true && I.goal !== 'DO' && I.goal2 !== 'DO') H('Mitmach-Anleitung angegeben, aber DO ist kein Ziel');
      if (instr === false && I.goal !== 'DO' && String(I.doseCommunication || '').trim() && I.doseChannel !== 'keiner') H('Dosierung angegeben, aber keine Mitmach-Anleitung erklärt');
      // Aussagen über die Sequenz (strukturiert) und enges Fließtext-Muster
      const sc = checkSeqClaims(I.sequenceClaims, snap);
      sc.filter(x => x.status === 'Widerspruch').forEach(x => E('Aussage über die Sequenz widerspricht den Bewegungsdaten: ' + x.kind + ' „' + x.value + '“' + (x.move ? ' (' + x.move + ')' : x.step ? ' (Schritt ' + x.step + ')' : '') + ' – ' + x.note));
      if (snap && symmetric(snap) && [I.premise, I.principle, ktText, I.dramaturgy, I.promise].some(t => UNEQUAL.test(t || '')) && !sc.some(x => x.kind === 'Seitenvergleich' && x.status === 'Widerspruch'))
        H('Mögliche Falschaussage: Der Text behauptet ungleiche Seiten, die Sequenz dosiert beide Seiten gleich');
      // Persönliche Aussagen und Messwerte in tragenden Texten
      const ts = textStatus(I);
      const nPers = ts.filter(x => x === 'persönlich, unbestätigt').length, nMeas = ts.filter(x => x === 'Messwert, unbestätigt').length;
      if (nPers) H(nPers + ' tragende' + (nPers > 1 ? ' Texte' : 'r Text') + ' persönlich, unbestätigt: vor einer Produktionsfreigabe bestätigen, ändern oder entfernen');
      if (nMeas) H(nMeas + ' tragende' + (nMeas > 1 ? ' Texte enthalten' : 'r Text enthält') + ' Messwerte ohne Grundlage in den Daten (unbestätigt)');
      if (!nMeas && MEASURE.test([I.premise, I.principle].join(' ')) && !MEASURED.test([I.premise, I.dramaturgy, (I.production || {}).note].join(' '))) H('Messwert in der Grundidee ohne Messung im Dreh (unbestätigt)');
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
      // Zeitangaben semantisch: Trainingsdauer gegen die Sequenz, Videodauer gegen das Video, Abschnitte nur gegen die Videodauer
      const fields = [['keyTexts', ktText, true], ['doseCommunication', I.doseCommunication, true], ['premise', I.premise, false], ['promise', I.promise, false], ['dramaturgy', I.dramaturgy, false], ['movementUse', I.movementUse, false]];
      fields.forEach(([k, t, strict]) => timeClaims(t).forEach(c => {
        const F = strict ? E : H;
        if (c.kind === 'training') { if (!snap) H('Trainingszeit „' + c.raw + '“ (' + k + ') ist ein Zielwert: die Sequenz existiert noch nicht');
          else if (!fits(snap.trainSec, c)) F('Trainingsdauer „' + c.raw + '“ (' + k + ') passt nicht zur Sequenz (' + fmtSec(snap.trainSec) + ')'); }
        else if (c.kind === 'video') { if (!fits(I.videoSec, c)) F('Videodauer „' + c.raw + '“ (' + k + ') passt nicht zur Idee (' + I.videoSec + ' Sek.)'); }
        else if (c.lo > (I.videoSec || 0) + 5 && !(snap && fits(snap.trainSec, c))) H('Abschnitt „' + c.raw + '“ (' + k + ') länger als das Video (' + I.videoSec + ' Sek.)');
      }));
      // Produktion: Profil und beschriebene Inszenierung
      productionHints(I, pf).forEach(H);
      // Gedächtnis: gleicher tragender Gedanke oder gleiche Merkmalskombination (Hinweise, keine Sperre)
      const mem = ctx.mem || { ideas: [], hooks: [] }, mine = motifsOf(I);
      const near = mem.ideas.map(m => { let s = 0; const why = [];
        const sp = Math.max(similar(I.principle || I.premise, m.principle || m.premise), similar(I.premise, m.premise)); if (sp >= SIM) { s += 2; why.push('ähnlicher tragender Gedanke'); }
        const mf = (m.f || []).filter(f => mine.includes(f)); if (mf.length) { s += mf.length; why.push('gleiches Muster: ' + mf.join(', ')); }
        if ((m.m || [])[0] && (I.mechanics || [])[0] === (m.m || [])[0] && m.n && I.narrative === m.n) { s += 1; why.push('gleiche Mechanik und Erzählweise'); }
        return { m, s, why }; }).filter(x => x.s >= 2).sort((a, b) => b.s - a.s)[0];
      if (near) H('Ähnlich zu früherer Idee „' + (near.m.title || near.m.id) + '“: ' + near.why.join('; '));
      if (kt.some(k => mem.hooks.some(x => normHook(x) === normHook(k.text)))) H('Identischer Text wurde schon verwendet');
      out[I.key] = { errors: e, hints: h, status: e.length ? 'ungültig' : h.length ? 'gültig mit Hinweisen' : 'gültig', need: classifyNeed(I.movementNeed, I.format), motifs: mine, seqClaims: sc, textStatus: ts };
      if (out[I.key].need && out[I.key].need.hard.some(x => x.status === 'nicht erfüllt')) { out[I.key].errors.push('Bewegungsanforderung im Katalog nicht erfüllbar'); out[I.key].status = 'ungültig'; }
      if (out[I.key].need && out[I.key].need.hard.some(x => x.split)) out[I.key].hints.push('Zusammengesetzte Bewegungsanforderung wurde in einzeln prüfbare Bedingungen zerlegt');
      if (out[I.key].status === 'gültig' && out[I.key].hints.length) out[I.key].status = 'gültig mit Hinweisen';
    });
    // Unterscheidbarkeit der Ideen untereinander (deterministischer Hinweis)
    for (let i = 0; i < ideas.length; i++) for (let j = i + 1; j < ideas.length; j++) {
      const a = ideas[i], b = ideas[j], ma = out[a.key].motifs, mb = out[b.key].motifs;
      const shared = ma.filter(x => mb.includes(x));
      if (similar(a.principle || a.premise, b.principle || b.premise) >= SIM || (shared.length && (a.mechanics || [])[0] === (b.mechanics || [])[0])) global.push({ level: 'hinweis', text: 'Ideen ' + a.key + ' und ' + b.key + ' sind sich ähnlich' + (shared.length ? ' (' + shared.join(', ') + ')' : '') });
    }
    // Auswahl: vergleichende Beurteilung aller Ideen; Begründung, wenn die gewählte Idee ein zuletzt häufiges Muster nutzt
    const sel = json.selection || {};
    if (ideas.length && sel.key) {
      const cmp = (sel.comparison || []).map(x => x.key);
      const missing = keys.filter(k => !cmp.includes(k));
      if (missing.length) global.push({ level: 'hinweis', text: 'Vergleichende Beurteilung fehlt für ' + missing.join(', ') });
      const freq = ((ctx.mem || {}).patterns || []).map(x => String(x).replace(/\s*\(.*$/, ''));
      const used = ((out[sel.key] || {}).motifs || []).filter(f => freq.includes(f));
      if (used.length && !String(sel.patternNote || '').trim()) global.push({ level: 'hinweis', text: 'Gewählte Idee nutzt das zuletzt häufige Muster „' + used.join('“, „') + '“ ohne Begründung gegenüber den Alternativen' });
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
      params: { mode: p.mode, start: p.start, runId: p.runId || null, text: p.text, format: p.format, prefs: p.prefs, hard: p.hard, soft: p.soft, impulse: p.impulse, wish: p.wish, videoHard: p.videoHard, ...(p.surpriseChoice ? { surpriseChoice: p.surpriseChoice } : {}) },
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
  // PR 2: Konzepte mit einer nicht verworfenen Ausarbeitung (bezahlte Entwicklung) oder einem laufenden Auftrag bleiben immer vollständig.
  const devKept = (c) => (c.devs || []).some(d => ((d.editorial || {}).status || 'entwurf') !== 'verworfen' || (d.ops || []).some(o => o.status === 'läuft'));
  const kept = (c) => ['gespeichert', 'ausgewählt'].includes(((c.quality || {}).editorial || {}).status) || (c.protected || []).length > 0 || (c.pieceIds && Object.keys(c.pieceIds).length > 0) || c.status === 'läuft' || devKept(c);

  // ---------- Index (dauerhaft, ohne Obergrenze) ----------
  const ideaOf = (rec, key) => (rec.ideas || []).find(i => i.key === (key || (rec.pick || {}).key)) || null;
  function indexEntry(rec) {
    const I = ideaOf(rec) || {}, tech = (rec.quality || {}).tech || {};
    const kt = (I.keyTexts || []), hook = (kt.find(k => k.role === 'Einstieg') || {}).text || I.textHook || null;
    return { id: rec.id, created: rec.created, finishedAt: rec.finishedAt || null, ...(rec.env ? { env: rec.env } : {}), ce: (rec.versions || {}).ce, movement: (rec.versions || {}).movement,
      start: rec.params.start, mode: rec.params.mode, runId: (rec.moveRef || {}).runId || null, seq: (rec.moveRef || {}).seq || null, snap: (rec.moveRef || {}).snap || null,
      ...(rec.params.surpriseChoice ? { surprise: rec.params.surpriseChoice.direction } : {}),
      status: rec.status, error: rec.error || null, pick: (rec.pick || {}).key || null, pickBy: (rec.pick || {}).by || null,
      format: I.format || rec.params.format || null, title: I.title || null, principle: clip(I.principle, 200) || null, premise: clip(I.premise, 300), experience: clip(I.whyWatch, 120) || null,
      goal: I.goal || null, mechanics: I.mechanics || [], narrative: I.narrative || null, tone: I.tone || null, expression: I.expression || null, visualShort: clip(I.visual, 120) || null,
      pattern: clip(I.pattern, 60) || null, filmic: (I.filmic || []).map(f => f.device), f: I.title ? motifsOf(I) : [], textHook: hook, keyTexts: kt.slice(0, 3).map(k => clip(k.text, 120)),
      effort: I.effort || null, videoSec: I.videoSec || null,
      tech: tech.status || null, editorial: ((rec.quality || {}).editorial || {}).status || 'offen', ideas: (rec.ideas || []).length,
      alts: (rec.ideas || []).filter(i => i.key !== I.key).map(i => ({ k: i.key, t: i.title, pc: clip(i.principle, 120) || null, pr: clip(i.premise, 140), ex: clip(i.whyWatch, 80) || null, m: i.mechanics || [], n: i.narrative || null,
        x: i.expression || null, v: clip(i.visual, 80) || null, pt: clip(i.pattern, 50) || null, f: motifsOf(i) })),
      cost: rec.totalCost != null ? rec.totalCost : null, ms: rec.totalMs != null ? rec.totalMs : null, bytes: rec.bytes || null, resumed: rec.resumed || 0,
      ...((rec.devs || []).length ? { dev: devSummary(rec) } : {}) };
  }
  // Kompakte Zusammenfassung der Ausarbeitungen für den dauerhaften Index (PR 2)
  const devSummary = (rec) => ({ n: rec.devs.length, cost: rec.devs.reduce((t, d) => t + (d.ops || []).reduce((a, o) => a + (o.cost || 0), 0), 0),
    items: rec.devs.map(d => { const v = (d.versions || []).find(x => x.n === d.selected) || {}; const cv = v.areas && v.areas.concept;
      return { id: d.id, kind: d.kind, idea: d.ideaKey, family: d.family || null, title: d.title || (cv && cv.title) || null, version: d.selected || null, versions: (d.versions || []).length, variant: d.variant || 'MINIMAL', editorial: (d.editorial || {}).status || 'entwurf', tech: (v.tech || {}).status || null, creative: v.review ? v.review.verdict : null }; }) });
  const upsertIndex = (index, rec) => rec.status === 'läuft' ? (index || []) : [indexEntry(rec), ...(index || []).filter(x => x.id !== rec.id)];

  // Speichern: Konzept, Index und Snapshot in einem Schritt. Volle Details nicht gespeicherter Läufe: die neuesten 100 (S1);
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
  const storage = (s) => ({ devs: (s.labConcepts || []).reduce((n, c) => n + (c.devs || []).length, 0), versions: (s.labConcepts || []).reduce((n, c) => n + (c.devs || []).reduce((m, d) => m + (d.versions || []).length, 0), 0), devBytes: (s.labConcepts || []).reduce((n, c) => n + ((c.devs || []).length ? bytes(c.devs) : 0), 0), concepts: (s.labConcepts || []).length, conceptBytes: bytes(s.labConcepts || []), index: (s.labConceptIndex || []).length, indexBytes: bytes(s.labConceptIndex || []), snaps: Object.keys(s.labMoveSnaps || {}).length, snapBytes: bytes(s.labMoveSnaps || {}), indexOnly: indexOnly(s) });

  return { WRONG_GEAR, BUILD, VERSION, MODEL, FORMATS, VIDEO_RANGE, GOALS, MECHANICS, NARRATIVES, TONES, FILMIC, EXPRESSIONS, EFFORT, LAYERS, EXCL, PREFS, FULL_UNSAVED, PROFILE_DEFAULT, EDITORIAL, STAGES,
    profileOf, profileText, gearMatch, reqOfSnap, EFFORT_MIN, PF_STATUS, clip, EMOJI, PLACEHOLDER, MEASURE, PERSONAL, fits, bytes, similar, validRun, runsOf, snapOf, snapFor, ensureSnap, describe, fmtSec, resolve, memoryOf, motifsOf, timeClaims, productionHints, checkSeqClaims, textStatus, buildContext, classifyNeed, checkIdeas, choose,
    newRecord, run, resume, setPick, setEditorial, kept, ideaOf, indexEntry, upsertIndex, store, indexOnly, storage, enrichIndex: enrich };
})();
