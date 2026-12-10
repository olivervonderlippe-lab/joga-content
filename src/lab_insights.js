/* JOGA LAB – Feedback, Evaluation & INSIGHTS (reine Funktionen, ohne UI und ohne KI-Aufrufe).
   Datenmodell:
   - state.labRunIndex: kompakte Zusammenfassung JEDES abgeschlossenen Laufs der neuen Pipeline (bleibt erhalten, wenn
     state.labEngineRuns mit den vollen Details auf 40 Läufe begrenzt ist). Enthält Kosten und Laufzeit je Lauf.
   - state.labFeedback: { [runId]: [Ereignis, …] } – EINZIGE Ablage für Bewertungen. Nur anhängen, nie überschreiben:
     der jeweils letzte Eintrag einer Ebene und Sequenzversion gilt, alle früheren bilden die Historie.
     Ebenen: creative, practical, status (verworfen/aktiv). Jede Bewertung trägt die Kennung der bewerteten Sequenz (seq)
     und ihre Art (seqKind: original = generierte finale Sequenz, alternativ = andere generierte Fassung, angepasst = von Oliver geändert).
   - Ideen (state.labIdeas) und Content-Pieces (state.content) bleiben unverändert in ihren Strukturen. Verknüpfung:
     idea.runId → Lauf; piece.src = 'lab:<ideaId>' (bestand schon) und piece.labRunId → Lauf. Status wird abgeleitet, nicht doppelt gepflegt. */
const LABI = (() => {
  // Versionskennung: Phase + Prüfsumme der engine-relevanten Quelldateien (Bibliothek, Kern, Engine, Pipeline, KI-Prompts),
  // beim Build berechnet (build.js → LAB_ENGINE_BUILD). Jede Änderung an diesen Dateien ergibt automatisch eine neue Version.
  const BUILD = typeof LAB_ENGINE_BUILD !== 'undefined' ? LAB_ENGINE_BUILD : { phase: 'P1-d', hash: 'dev', commit: '' };
  const ENGINE_VERSION = BUILD.phase + '+' + BUILD.hash;
  // Technisch gleichwertige Kennungen: gleiche Generierungslogik, Kennung nur durch Infrastruktur verschoben.
  // P1-d+fe52401f entstand mit PR #41 (Herkunftsmarkierung im engine-relevanten Teil), korrigiert mit PR #44.
  // Gespeicherte Läufe behalten ihre ursprüngliche Kennung; INSIGHTS zeigt die Gleichwertigkeit nur an.
  const ENGINE_EQUIV = { 'P1-d+fe52401f': 'P1-d+876be5ec' };
  const engineLabel = (v) => ENGINE_EQUIV[v] ? v + ' (technisch gleich ' + ENGINE_EQUIV[v] + ')' : v;
  const UNKNOWN = 'unbekannt';
  // Herkunft: Läufe und Bewertungen aus der Testumgebung tragen env: 'test'. Live-INSIGHTS enthält nie Testdaten
  // (Testdaten gelangen nicht nach Live); in der Testumgebung blendet der Filter „nur Live-Läufe“ sie aus.
  const envNow = () => (typeof api !== 'undefined' && api && api.env) || null;
  const testMark = () => envNow() === 'test' ? { env: 'test' } : {};
  const isTest = (x) => !!(x && x.env === 'test');
  // Keine Obergrenze: der Laufindex wird nie automatisch gekürzt (ca. 1 KB je Lauf). Ab dieser Größe nur ein Hinweis auf den Export.
  const INDEX_WARN_BYTES = 3 * 1024 * 1024;
  const CREATIVE = [['ueberzeugend', 'Überzeugend – möchte ich produzieren'], ['gut', 'Gut – mit kleinen Anpassungen'], ['bausteine', 'Einzelne Bausteine interessant'], ['unbrauchbar', 'Nicht brauchbar']];
  const CRITIQUE = [['gewoehnlich', 'Zu gewöhnlich'], ['uebergaenge', 'Unnatürliche Übergänge'], ['dosierung', 'Unpassende Dosierung'], ['komplex', 'Zu komplex'], ['einfach', 'Zu einfach'], ['briefing', 'Briefing nicht getroffen'], ['wiederholungen', 'Zu viele Wiederholungen'], ['stil', 'Nicht mein JOGA-Stil']];
  const PRACTICAL = [['offen', 'Noch nicht ausprobiert'], ['sehr_gut', 'Funktioniert sehr gut'], ['anpassungen', 'Funktioniert mit Anpassungen'], ['nicht', 'Funktioniert praktisch nicht']];
  const STATUS = ['Generiert', 'Als Idee gespeichert', 'Zur Produktion ausgewählt', 'Produziert', 'Veröffentlicht', 'Verworfen'];
  const SEQ_KIND = { original: 'generierte Sequenz', alternativ: 'andere generierte Fassung', angepasst: 'praktisch angepasste Fassung' };
  const MODES = { gezielt: 'Gezielt', vorgaben: 'Überraschen innerhalb der Vorgaben', komplett: 'Vollständig überraschen' };
  const FORMATS = { F: 'Mini Flow', M: 'Daily Moves', S: 'Daily Stretch', MS: 'Mini Statement' };
  const label = (list, k) => (list.find(x => x[0] === k) || [k, k])[1];
  // Formatspezifische Kriterien: Bewegungsbezogenes entfällt bei reinen Statements (spätere Formate)
  const MOVEMENT_ONLY = ['uebergaenge', 'dosierung', 'wiederholungen'];
  const critiqueFor = (format) => format === 'MS' ? CRITIQUE.filter(c => !MOVEMENT_ONLY.includes(c[0])) : CRITIQUE;
  const practicalFieldsFor = (format) => format === 'MS' ? ['actualSec', 'note'] : ['actualSec', 'changedMoves', 'changedDoses', 'transitionIssues', 'note'];

  // Sequenzkennung: gleiche Bewegungen, Varianten, Seiten, Dosen und Runden ergeben dieselbe Kennung
  const seqString = (items) => (items || []).map(x => [x.id, x.variant || '', x.side || '', x.dose == null ? '' : x.dose, x.rounds > 1 ? x.rounds : ''].join(':')).join('|');
  const seqKey = (items) => { const s = seqString(items); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 's' + (items || []).length + '-' + h.toString(36); };
  const compactItems = (items) => (items || []).map(x => { const o = { id: x.id }; if (x.variant) o.variant = x.variant; if (x.side) o.side = x.side; if (x.dose != null) o.dose = x.dose; if (x.rounds > 1) o.rounds = x.rounds; return o; });

  const finished = (r) => r && r.status && r.status !== 'läuft';
  // Kompakte Zusammenfassung eines Laufs. Defensiv: ältere Läufe haben nicht alle Felder.
  function summarize(r) {
    const p = r.params || {}, res = r.result || null, q = (res && res.quality) || {};
    const second = (r.stages || []).some(s => /2\. Versuch/.test(s.name || ''));
    const stagesWithUsage = (r.stages || []).filter(s => s.ki);
    const costKnown = stagesWithUsage.length > 0 && stagesWithUsage.every(s => (s.usage || []).length > 0);
    const s1 = (r.review || {}).score, s2 = (r.review2 || {}).score;
    const other = r.revision ? ((r.selection || {}).pick === 'revision' ? r.draft : r.revision) : null;
    return {
      id: r.id, created: r.created || null, finishedAt: r.finishedAt || null, ...(r.env ? { env: r.env } : {}),
      engineVersion: r.engineVersion || UNKNOWN,
      format: p.format || null, mode: p.mode || (p.surprise ? 'komplett' : 'gezielt'), theme: p.theme || null, level: p.level || null,
      target: p.format === 'F' ? p.videoSec : p.exerciseSec,
      title: ((r.finalReview || {}).name) || ((r.leit || {}).title) || null,
      status: r.status, aborted: r.status === 'abgebrochen', error: r.error || null,
      valid: !!(res && res.valid), timeMissed: r.status === 'gültig, Zeitvorgabe verfehlt' || !!(res && (res.violations || []).some(v => /Zeitkorridor/.test(v))),
      hard: res ? (res.hard || []).map(h => h.rule + ': ' + h.text) : [],
      flags: res ? (res.flags || []).filter(f => !f.justified).map(f => f.metric || 'hinweis') : [],
      repairs: res ? (res.repairs || []).length : 0, doseChanges: res ? (res.doseChanges || []).length : 0,
      exerciseSec: res ? (q.trainSec != null ? q.trainSec : res.exerciseSec) : null, devPct: q.dev != null ? Math.round(q.dev * 1000) / 10 : null,
      totalMs: r.totalMs != null ? r.totalMs : null, totalCost: r.totalCost != null ? r.totalCost : null, costKnown,
      secondTry: second, reviewDone: !!r.review, reviewError: r.reviewError || null,
      revision: !!r.revision, revisionPicked: (r.selection || {}).pick === 'revision', revisionGain: s1 != null && s2 != null ? Math.round((s2 - s1) * 10) / 10 : null,
      aiScore: (r.finalReview || {}).score != null ? r.finalReview.score : null, readiness: (r.readiness || {}).level || null,
      seq: res ? seqKey(res.items) : null, items: res ? compactItems(res.items) : [],
      altSeq: other ? seqKey(other.items) : null, altKind: other ? ((r.selection || {}).pick === 'revision' ? 'Ursprünglicher Entwurf' : 'Revision (nicht gewählt)') : null,
      // Bewegungseinschränkungen (PR 1b): nur bei Läufen mit aktiven Einschränkungen, damit sie in INSIGHTS unterscheidbar bleiben
      ...(p.req ? { req: p.req, reqStatus: ((res || {}).requirements || []).map(x => x.key + ':' + x.status) } : {}),
    };
  }
  // Index mit den vollen Läufen abgleichen. Gibt null zurück, wenn nichts zu ergänzen ist (keine unnötigen Speichervorgänge).
  function syncIndex(index, runs) {
    const idx = index || [], have = new Set(idx.map(x => x.id));
    const add = (runs || []).filter(r => finished(r) && !have.has(r.id)).map(summarize);
    const upd = idx.map(x => { const r = (runs || []).find(y => y.id === x.id && finished(y)); if (!r) return x; const s = summarize(r); if (x.env && !s.env) s.env = x.env; return JSON.stringify(s) === JSON.stringify(x) ? x : s; });
    const changed = add.length > 0 || upd.some((x, i) => x !== idx[i]);
    if (!changed) return null;
    return add.concat(upd).sort((a, b) => String(b.created).localeCompare(String(a.created)));
  }
  const upsert = (index, rec) => { if (!finished(rec)) return index || []; const s = summarize(rec); return [s, ...(index || []).filter(x => x.id !== s.id)]; };
  const storage = (state) => { const b = (k) => { try { return JSON.stringify(state[k] || '').length; } catch (e) { return 0; } }; const idx = b('labRunIndex'), fb = b('labFeedback'), full = b('labEngineRuns');
    return { runs: (state.labRunIndex || []).length, indexBytes: idx, feedbackBytes: fb, fullRunsBytes: full, warn: idx + fb > INDEX_WARN_BYTES }; };
  const allRuns = (state) => syncIndex(state.labRunIndex, state.labEngineRuns) || state.labRunIndex || [];

  // Feedback: nur anhängen
  const events = (state, runId, liveOnly) => { const e = ((state.labFeedback || {})[runId]) || []; return liveOnly ? e.filter(x => !isTest(x)) : e; };
  const addEvent = (fb, runId, ev) => ({ ...(fb || {}), [runId]: [...((fb || {})[runId] || []), { ...testMark(), ...ev }] });
  // Gibt es Testläufe oder Testbewertungen? Dann bietet INSIGHTS den Herkunftsfilter an.
  const hasTest = (state) => (state.labRunIndex || []).some(isTest) || (state.labEngineRuns || []).some(isTest) || Object.values(state.labFeedback || {}).some(a => (a || []).some(isTest));
  const latest = (evs, level, pred) => { for (let i = evs.length - 1; i >= 0; i--) { const e = evs[i]; if (e.level === level && (!pred || pred(e))) return e; } return null; };
  // Kreative Bewertung der generierten Sequenz (nicht einer angepassten Fassung)
  const creativeOf = (evs, seq) => latest(evs, 'creative', e => e.seqKind === 'original' && (!seq || e.seq === seq));
  const practicalOf = (evs) => latest(evs, 'practical', e => e.value !== 'offen') || latest(evs, 'practical');
  const discarded = (evs) => { const e = latest(evs, 'status'); return !!(e && e.value === 'verworfen'); };

  // Abgeleiteter Produktionsstatus. Mehrere Pieces und Varianten zählen EINMAL je Lauf (höchster Stand).
  function linkOf(state, runId) {
    const idea = (state.labIdeas || []).find(i => i.runId === runId) || null;
    const content = state.content || [];
    const direct = content.filter(c => c.labRunId === runId || (idea && (c.src === 'lab:' + idea.id || c.id === idea.pieceId)));
    const ids = new Set(direct.map(c => c.id));
    const variants = content.filter(c => c.variantOf && ids.has(c.variantOf) && !ids.has(c.id));
    return { idea, pieces: direct.concat(variants) };
  }
  const PIECE_RANK = { 'Idee': 1, 'Skript fertig': 1, 'Drehbereit': 1, 'Gedreht': 2, 'Geschnitten': 2, 'Gepostet': 3 };
  function statusOf(state, runId, liveOnly) {
    const evs = events(state, runId, liveOnly); const { idea, pieces } = linkOf(state, runId);
    const rank = pieces.reduce((m, c) => Math.max(m, PIECE_RANK[c.status] || 1), 0);
    const base = rank === 3 ? 'Veröffentlicht' : rank === 2 ? 'Produziert' : rank === 1 ? 'Zur Produktion ausgewählt' : idea ? 'Als Idee gespeichert' : 'Generiert';
    return { status: discarded(evs) ? 'Verworfen' : base, reached: base, idea, pieces };
  }

  // Zeitraum
  const DAY = 86400000;
  function range(kind, now, from, to) {
    const n = now || Date.now();
    if (kind === '7') return { from: new Date(n - 7 * DAY).toISOString(), to: new Date(n + DAY).toISOString(), label: 'Letzte 7 Tage' };
    if (kind === '30') return { from: new Date(n - 30 * DAY).toISOString(), to: new Date(n + DAY).toISOString(), label: 'Letzte 30 Tage' };
    if (kind === 'custom') return { from: from ? from + 'T00:00:00.000Z' : '0000', to: to ? to + 'T23:59:59.999Z' : '9999', label: (from || 'Anfang') + ' bis ' + (to || 'heute') };
    return { from: '0000', to: '9999', label: 'Gesamt' };
  }
  const inRange = (x, rg) => { const c = String(x.created || ''); return c >= rg.from && c <= rg.to; };

  // Zeilen für INSIGHTS: Lauf + Bewertungen + Status
  function rows(state, rg, filters, now) {
    const f = filters || {}, liveOnly = f.src === 'live';
    return allRuns(state).filter(x => (!rg || inRange(x, rg)) && (!liveOnly || !isTest(x))).map(x => {
      const evs = events(state, x.id, liveOnly), cr = creativeOf(evs, x.seq), pr = practicalOf(evs), st = statusOf(state, x.id, liveOnly);
      return { run: x, creative: cr, practical: pr, status: st.status, reached: st.reached, idea: st.idea, pieces: st.pieces, events: evs, ageDays: ((now || Date.now()) - Date.parse(x.created || 0)) / DAY };
    }).filter(r => (!f.format || r.run.format === f.format) && (!f.engine || r.run.engineVersion === f.engine) && (!f.mode || r.run.mode === f.mode)
      && (!f.rating || (f.rating === 'unbewertet' ? !r.creative : r.creative && r.creative.value === f.rating)) && (!f.status || r.status === f.status));
  }

  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const avg = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  // Quote immer mit Zähler und Bezugsgröße
  const rate = (n, base, baseLabel) => ({ n, base, pct: base ? Math.round(n / base * 1000) / 10 : null, baseLabel });
  const SMALL = 5;
  const STATUS_ORDER = { 'Generiert': 0, 'Als Idee gespeichert': 1, 'Zur Produktion ausgewählt': 2, 'Produziert': 3, 'Veröffentlicht': 4, 'Verworfen': -1 };
  const reachedAtLeast = (r, s) => STATUS_ORDER[r.reached] >= STATUS_ORDER[s];

  function metrics(rs) {
    const n = rs.length, runs = rs.map(r => r.run);
    const done = runs.filter(x => !x.aborted);
    const valid = runs.filter(x => x.valid), validInTime = valid.filter(x => !x.timeMissed);
    const ms = runs.map(x => x.totalMs).filter(x => x != null), cost = runs.map(x => x.totalCost).filter(x => x != null);
    const rated = rs.filter(r => r.creative), usable = rated.filter(r => ['ueberzeugend', 'gut'].includes(r.creative.value));
    const tried = rs.filter(r => r.practical && r.practical.value !== 'offen');
    const triedOrig = tried.filter(r => r.practical.seqKind !== 'angepasst'), triedAdapt = tried.filter(r => r.practical.seqKind === 'angepasst');
    const works = (l) => l.filter(r => ['sehr_gut', 'anpassungen'].includes(r.practical.value)).length;
    const revs = runs.filter(x => x.revision), picked = revs.filter(x => x.revisionPicked), gains = picked.map(x => x.revisionGain).filter(x => x != null);
    // Reife Basis: Auswahl ab 3 Tagen, Produktion und Veröffentlichung ab 14 Tagen Abstand zur Generierung
    const mature = (d) => rs.filter(r => r.ageDays >= d);
    const crit = {}; rated.forEach(r => (r.creative.critique || []).forEach(c => { crit[c] = (crit[c] || 0) + 1; }));
    const dist = {}; CREATIVE.forEach(([k]) => { dist[k] = rated.filter(r => r.creative.value === k).length; });
    const pdist = {}; PRACTICAL.forEach(([k]) => { pdist[k] = rs.filter(r => r.practical && r.practical.value === k).length; });
    return {
      n, small: n < SMALL,
      technical: rate(valid.length, n, 'alle Läufe'), aborted: rate(runs.filter(x => x.aborted).length, n, 'alle Läufe'),
      validTimeMissed: rate(valid.filter(x => x.timeMissed).length, valid.length, 'technisch gültige Läufe'),
      inTime: rate(validInTime.length, valid.length, 'technisch gültige Läufe'),
      runtime: { avg: avg(ms), median: median(ms), n: ms.length },
      cost: { total: cost.reduce((s, x) => s + x, 0), perRun: avg(cost), n: cost.length, unknown: runs.filter(x => !x.costKnown).length },
      reviewErrors: rate(runs.filter(x => x.reviewError).length, done.length, 'nicht abgebrochene Läufe'),
      secondTry: rate(runs.filter(x => x.secondTry).length, n, 'alle Läufe'),
      revision: rate(revs.length, done.length, 'nicht abgebrochene Läufe'),
      revisionPicked: rate(picked.length, revs.length, 'Läufe mit Revision'),
      revisionGain: { avg: avg(gains), n: gains.length },
      ratedCreative: rate(rated.length, n, 'alle Läufe'), unrated: n - rated.length,
      creativeUsable: rate(usable.length, rated.length, 'kreativ bewertete Läufe'), creativeDist: dist,
      practicalTried: rate(tried.length, n, 'alle Läufe'),
      practicalWorks: rate(works(tried), tried.length, 'ausprobierte Läufe'),
      practicalWorksOriginal: rate(works(triedOrig), triedOrig.length, 'unverändert ausprobiert'),
      practicalWorksAdapted: rate(works(triedAdapt), triedAdapt.length, 'mit angepasster Fassung ausprobiert'), practicalDist: pdist,
      saved: rate(rs.filter(r => reachedAtLeast(r, 'Als Idee gespeichert')).length, n, 'alle Läufe'),
      selected: rate(rs.filter(r => reachedAtLeast(r, 'Zur Produktion ausgewählt')).length, n, 'alle Läufe'),
      produced: rate(rs.filter(r => reachedAtLeast(r, 'Produziert')).length, n, 'alle Läufe'),
      published: rate(rs.filter(r => reachedAtLeast(r, 'Veröffentlicht')).length, n, 'alle Läufe'),
      selectedMature: rate(mature(3).filter(r => reachedAtLeast(r, 'Zur Produktion ausgewählt')).length, mature(3).length, 'Läufe älter als 3 Tage'),
      producedMature: rate(mature(14).filter(r => reachedAtLeast(r, 'Produziert')).length, mature(14).length, 'Läufe älter als 14 Tage'),
      publishedMature: rate(mature(14).filter(r => reachedAtLeast(r, 'Veröffentlicht')).length, mature(14).length, 'Läufe älter als 14 Tage'),
      discarded: rate(rs.filter(r => r.status === 'Verworfen').length, n, 'alle Läufe'),
      critique: Object.entries(crit).sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ key: k, label: label(CRITIQUE, k), n: c, recurring: c >= 3 })),
    };
  }
  // Entwicklung über die Zeit: je Kalenderwoche (Montag)
  const weekStart = (iso) => { const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z'); const wd = (d.getUTCDay() + 6) % 7; return new Date(d - wd * DAY).toISOString().slice(0, 10); };
  function timeline(rs) {
    const by = {}; rs.forEach(r => { const w = weekStart(r.run.created); (by[w] = by[w] || []).push(r); });
    return Object.keys(by).sort().map(w => { const m = metrics(by[w]); return { week: w, n: m.n, technical: m.technical, creativeUsable: m.creativeUsable, costPerRun: m.cost.perRun, runtimeMedian: m.runtime.median, small: m.small }; });
  }
  const options = (state) => { const runs = allRuns(state); const u = (k) => [...new Set(runs.map(x => x[k]).filter(Boolean))]; return { formats: u('format'), engines: u('engineVersion'), modes: u('mode') }; };

  // Wochenansicht: Daten zu den sechs Fragen. Keine Empfehlungen, keine KI.
  function weekly(state, now, f) {
    const n = now || Date.now(), rg = { from: new Date(n - 7 * DAY).toISOString(), to: new Date(n + DAY).toISOString() }, prevRg = { from: new Date(n - 14 * DAY).toISOString(), to: rg.from };
    const rs = rows(state, rg, f || {}, n), prev = rows(state, prevRg, f || {}, n), m = metrics(rs), mp = metrics(prev);
    const byFormat = {}; rs.forEach(r => { (byFormat[r.run.format || '?'] = byFormat[r.run.format || '?'] || []).push(r); });
    const formats = Object.keys(byFormat).map(f => { const x = metrics(byFormat[f]); return { format: f, name: FORMATS[f] || f, n: x.n, rated: x.ratedCreative.n, usable: x.creativeUsable, practical: x.practicalWorks }; }).sort((a, b) => (b.usable.pct || 0) - (a.usable.pct || 0));
    const tech = []; rs.forEach(r => { const x = r.run, d = (x.created || '').slice(0, 10) + ' · ' + (FORMATS[x.format] || x.format);
      if (x.aborted) tech.push(d + ': abgebrochen' + (x.error ? ' – ' + x.error : ''));
      else if (!x.valid) tech.push(d + ': technisch ungültig – ' + (x.hard.join('; ') || 'ohne Angabe'));
      if (x.reviewError) tech.push(d + ': Review/Revision abgebrochen – ' + x.reviewError);
      if (x.timeMissed) tech.push(d + ': gültig, Zielzeit verfehlt' + (x.devPct != null ? ' (' + x.devPct + ' %)' : '')); });
    const needs = [];
    m.critique.filter(c => c.recurring).forEach(c => needs.push('Kritikpunkt „' + c.label + '“ ' + c.n + '× in ' + m.ratedCreative.n + ' Bewertungen'));
    if (tech.length) needs.push(tech.length + ' technische Auffälligkeiten (siehe Punkt 4)');
    if (m.practicalDist.nicht) needs.push(m.practicalDist.nicht + '× „funktioniert praktisch nicht“');
    return { range: rg, n: m.n, small: m.small, metrics: m, prev: mp, formats,
      tried: rs.filter(r => r.practical && r.practical.value !== 'offen').map(r => ({ id: r.run.id, title: r.run.title, format: r.run.format, value: r.practical.value, seqKind: r.practical.seqKind })),
      produced: rs.filter(r => reachedAtLeast(r, 'Zur Produktion ausgewählt')).map(r => ({ id: r.run.id, title: r.run.title, status: r.status, pieces: r.pieces.length })),
      critique: m.critique, technical: tech, needs };
  }

  // Export: alle Läufe im Zeitraum, inkl. nicht gespeicherter und verworfener, mit vollständiger Historie
  function exportData(state, rg, now) {
    const rs = rows(state, rg, {}, now), full = {}; (state.labEngineRuns || []).forEach(r => { full[r.id] = r; });
    return { kind: 'joga-lab-insights-export', version: 1, engineVersionCurrent: ENGINE_VERSION, exportedAt: new Date(now || Date.now()).toISOString(), range: rg || { label: 'Gesamt' }, count: rs.length,
      notes: ['Läufe ohne Nutzerbewertung sind unbewertet, nicht negativ.', 'engineVersion „unbekannt“: Version nicht zuverlässig bekannt (Läufe vor Einführung der Versionskennung).', 'Volle Laufdetails nur für die letzten 40 Läufe (fullRun); ältere Läufe als Zusammenfassung.'],
      runs: rs.map(r => ({ summary: r.run, status: r.status, statusReached: r.reached, feedback: r.events, creativeCurrent: r.creative, practicalCurrent: r.practical,
        idea: r.idea ? { id: r.idea.id, created: r.idea.created, title: (r.idea.result || {}).title, moves: compactItems((r.idea.result || {}).moves), seq: seqKey((r.idea.result || {}).moves), adapted: seqKey((r.idea.result || {}).moves) !== r.run.seq, practicalLegacy: r.idea.practical } : null,
        pieces: r.pieces.map(c => ({ id: c.id, title: c.title, status: c.status, variantOf: c.variantOf || '', publishDate: c.publishDate || '', updated: c.updated || '', perf: c.perf || [] })),
        fullRun: full[r.run.id] || null })) };
  }
  const pctTxt = (r) => r.base ? r.pct.toString().replace('.', ',') + ' % (' + r.n + ' von ' + r.base + ')' : '– (0 Fälle)';
  function weeklyText(w) {
    const L = [], m = w.metrics;
    L.push('JOGA LAB · Wochenzusammenfassung ' + w.range.from.slice(0, 10) + ' bis ' + w.range.to.slice(0, 10) + ' (' + w.n + ' Läufe' + (w.small ? ', kleine Fallzahl, keine Trendaussage' : '') + ')');
    L.push('1. Formate: ' + (w.formats.map(f => f.name + ' ' + f.n + ' Läufe, kreativ brauchbar ' + pctTxt(f.usable)).join(' · ') || '–'));
    L.push('2. Ausprobiert: ' + (w.tried.map(t => (t.title || t.id) + ' (' + label(PRACTICAL, t.value) + (t.seqKind === 'angepasst' ? ', angepasst' : '') + ')').join(' · ') || '–') + ' | In Produktion: ' + (w.produced.map(t => (t.title || t.id) + ' (' + t.status + ')').join(' · ') || '–'));
    L.push('3. Kritikpunkte: ' + (w.critique.map(c => c.label + ' ' + c.n + '×' + (c.recurring ? ' (wiederkehrend)' : '')).join(' · ') || '–'));
    L.push('4. Technik: ' + (w.technical.join(' | ') || 'keine Auffälligkeiten'));
    L.push('5. Entwicklung: technisch gültig ' + pctTxt(m.technical) + ' (Vorwoche ' + pctTxt(w.prev.technical) + '), kreativ brauchbar ' + pctTxt(m.creativeUsable) + ' (Vorwoche ' + pctTxt(w.prev.creativeUsable) + '), Kosten je Lauf ' + (m.cost.perRun != null ? (m.cost.perRun * 100).toFixed(1).replace('.', ',') + ' Ct.' : '–') + ', Laufzeit Median ' + (m.runtime.median != null ? Math.round(m.runtime.median / 1000) + ' Sek.' : '–'));
    L.push('6. Hinweise aus den Daten: ' + (w.needs.join(' · ') || '–'));
    L.push('Unbewertet: ' + m.unrated + ' von ' + m.n + ' Läufen.');
    return L.join('\n');
  }

  return { BUILD, ENGINE_VERSION, ENGINE_EQUIV, engineLabel, UNKNOWN, storage, CREATIVE, CRITIQUE, PRACTICAL, STATUS, SEQ_KIND, MODES, FORMATS, label, critiqueFor, practicalFieldsFor,
    seqKey, compactItems, summarize, isTest, hasTest, testMark, syncIndex, upsert, allRuns, events, addEvent, latest, creativeOf, practicalOf, discarded, linkOf, statusOf,
    range, rows, metrics, timeline, options, weekly, exportData, weeklyText, pctTxt, weekStart, SMALL };
})();
