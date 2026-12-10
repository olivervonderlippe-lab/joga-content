/* JOGA LAB – Choreografie-Engine, Kern (P1-d, PR 1).
   Deterministisch, ohne KI. Stellt für die späteren Stufen bereit:
   – Verwendungsstufen A/B/C je Bewegung, Variante und Kombination
   – Bausteine (Einzelbewegungen und Teilsequenzen aus Kombinationen) mit exaktem Ein- und Ausstiegszustand
   – Anschlussprüfung zwischen Bausteinen, Seitenstrategien (Spiegeln, neutrale Mitte, Pivot)
   – Bewertung einer Folge: harte Regeln (blockieren) getrennt von Qualitätsrichtwerten (begründbar, blockieren nie)
   Der bestehende Generator nutzt dieses Modul in PR 1 noch nicht. */
const LABE = (() => {
  const L = LAB;
  // Quellen aus vorhandenen Apps, Stunden oder Referenzen
  const APP_SRC = /Journeys|Werkstatt|Strength|Flow Builder|Referenz|Bestand|Pilates|JIN|Glossar/i;
  const hasAppSource = (m) => m.lib !== 3 || (m.source || []).some(s => APP_SRC.test(s.ref || ''));
  let CHK = null;
  const checks = () => {
    if (CHK) return CHK; CHK = {};
    L.libCheck().forEach(x => { (CHK[x.id] = CHK[x.id] || []).push(x); });
    return CHK;
  };

  // Beeinflusst die Seitenzuordnung Ablauf, Belastung, Spiegelung oder Anschluss? Dann darf eine neutrale Formulierung sie nicht kaschieren.
  const SIDED_STATE = /-(R|L)$|W2|LU|LL|RU-B|STB-S/;
  function sideImpact(m) {
    const r = [];
    if (L.travels(m) || L.endPos(m) !== m.pos) r.push('Ausstieg in anderer Position');
    if ((m.endState && m.endState !== m.state) || SIDED_STATE.test(m.state || '') || SIDED_STATE.test(m.endState || '')) r.push('seitenabhängiger Zustand');
    if (m.cycle || m.side === 'alt') r.push('Bewegungszyklus mit Seitenwechsel');
    if (m.load && m.loadSide) r.push('seitenungleiche Belastung');
    if ((m.out || []).some(p => p !== m.pos)) r.push('Anschluss in andere Position');
    return r;
  }

  // ---------- Verwendungsstufen ----------
  // A fachlich bestätigt · B quellenbasiert und technisch konsistent (ohne individuelle Freigabe zulässig) · C offen oder gesperrt (nicht generieren)
  function tierOf(it, review) {
    const m = typeof it === 'string' ? L.eff(it, review) : L.effItem(it, review);
    if (!m) return { tier: 'C', reasons: ['unbekannte Bewegung'], flags: [] };
    const C = [], flags = [];
    const key = m.variantKey ? m.id + '#' + m.variantKey : m.id;
    if (m.review === 'abgelehnt') C.push('abgelehnt');
    if (m.review === 'korrektur') C.push('Korrekturbedarf eingetragen');
    if (m.variantKey && (m.variantReview === 'abgelehnt' || m.variantReview === 'korrektur')) C.push('Variante ' + m.variantReview);
    if (m.genLock) C.push('gesperrt: ' + m.genLock);
    if (m.practical && !m.practicalOk) C.push('praktische Prüfung ausstehend');
    if (m.openQ) C.push('fachlich offen: ' + m.openQ);
    if (m.count === 'offen') C.push('Zählweise offen');
    if (L.isOpen(m)) { const of = Object.keys(m.prov).filter(k => m.prov[k] === 'offen' && k !== 'count');
      if (of.includes('pos') || of.includes('inp')) C.push('notwendige Zustände fehlen (Position, Ein-/Ausstieg nicht erfasst)'); else if (of.length) C.push('offene Felder: ' + of.join(', ')); }
    if (m.variantRequired && !m.variantKey) C.push('Variante muss gewählt werden');
    // Ausdrücklich nicht freigegebene oder rein abgeleitete Ausführungen: Vorrang vor der allgemeinen B-Einstufung
    const vdef = m.variantKey ? ((L.BY_ID[m.id] || {}).variants || []).find(v => v.key === m.variantKey) || {} : {};
    const notReleased = /nicht freigegeben|nicht zur Generierung/i;
    if (notReleased.test(vdef.derivedText || '') || notReleased.test(m.derivedText || '')) C.push('ausdrücklich nicht freigegeben');
    else if (m.variantKey && vdef.derivedText && m.variantReview !== 'frei') C.push('abgeleitete Variante ohne fachliche Bestätigung (die Quelle der Bewegung gilt nicht für die abgeleitete Variante)');
    (checks()[key] || []).forEach(x => { if (x.level === 'fehler') C.push('Konsistenz: ' + x.text);
      else if (x.rule === 'seitenbezug') { const imp = sideImpact(m);
        if (imp.length) C.push('Seitenzuordnung ungeklärt und technisch wirksam (' + imp.join(', ') + ')');
        else flags.push('Seitenbezeichnung sprachlich unklar, Ablauf technisch eindeutig (gleiche Ein- und Ausstiegsposition, kein seitenabhängiger Zustand) – Seite im Text konkret benennen'); } });
    const A = m.review === 'frei' && (!m.variantKey || m.variantReview === 'frei');
    if (C.length) return { tier: 'C', reasons: C, flags, m };
    if (A) return { tier: 'A', reasons: [m.reviewVia || 'fachlich freigegeben'], flags, m };
    if (!hasAppSource(m)) return { tier: 'C', reasons: ['keine Quelle aus vorhandenen Apps und nicht fachlich bestätigt'], flags, m };
    return { tier: 'B', reasons: ['quellenbasiert (' + (m.lib === 3 ? (m.source[0] || {}).ref : 'Bestand ' + (m.src || '')) + '), ohne individuelle Freigabe'], flags, m };
  }
  function comboTier(id, review, libReview) {
    const c = L.BY_COMBO[id]; if (!c) return { tier: 'C', reasons: ['unbekannt'] };
    const v = L.validateCombo(id, review, libReview);
    const C = [];
    if (v.open.length) C.push('unvollständig: ' + v.open.join('; '));
    if (c.candidate) C.push('Kandidat, noch nicht bestätigt');
    if (/nicht freigegeben|nicht zur Generierung/i.test(c.derivedFrom || '')) C.push('ausdrücklich nicht freigegeben');
    v.items.forEach(it => { const t = tierOf(it, review); if (t.tier === 'C') C.push(((t.m || {}).name || it.id) + ': ' + t.reasons[0]); });
    if (C.length) return { tier: 'C', reasons: C, v };
    if (v.comboReview === 'frei') return { tier: 'A', reasons: ['Ablauf fachlich freigegeben'], v };
    if (c.derivedFrom) return { tier: 'C', reasons: ['abgeleitete Ausführung ohne fachliche Bestätigung: ' + c.derivedFrom.slice(0, 80)], v };
    if (!(c.source || []).some(s => APP_SRC.test(s.ref || ''))) return { tier: 'C', reasons: ['abgeleiteter Ablauf ohne Quelle, nicht bestätigt'], v };
    return { tier: 'B', reasons: ['quellenbasierter Ablauf ohne individuelle Freigabe'], v };
  }

  // ---------- Bewegungscharakter ----------
  const isDynamic = (m, it) => !!(it && it.phase) || m.art === 'dyn' || m.art === 'flow' || (m.roles || []).includes('C');
  const plane = (pos) => ({ ST: 'Stand', STB: 'Stand', W1: 'Stand', W2: 'Stand', TRI: 'Stand', LU: 'Stand', EB: 'Stand', VB: 'Stand', HO: 'Hocke', LL: 'Knie', KN: 'Knie', VF: 'Knie', KP: 'Stütz', PL: 'Stütz', DD: 'Stütz', BE: 'Stütz', UD: 'Boden', BA: 'Boden', RU: 'Boden', SI: 'Boden', S9: 'Boden', FS: 'Knie', KR: 'Stütz', RT: 'Stütz' }[pos] || 'andere');

  // ---------- Bausteine ----------
  const BCACHE = new Map();
  function moveBlocks(opt, review) {
    const out = [];
    L.MOVES.forEach(m0 => {
      const its = m0.variantRequired || (m0.variants || []).length ? (m0.variants || []).map(v => ({ id: m0.id, variant: v.key })).concat(m0.variantRequired ? [] : [{ id: m0.id }]) : [{ id: m0.id }];
      its.forEach(it => {
        const t = tierOf(it, review); if (t.tier === 'C') return;
        const m = t.m;
        if (opt.format && !(m.fmt || []).includes(opt.format)) return;
        if (opt.format && !L.doseFor(m, opt.format, opt)) return;
        if (opt.level && m.lvl > opt.level) return;
        if (L.excluded(m, opt).length) return;
        out.push({ kind: 'move', key: it.variant ? it.id + '#' + it.variant : it.id, name: m.name, tier: t.tier, flags: t.flags, items: [it],
          entry: { pos: m.pos, state: m.state || m.pos }, exit: { pos: L.endPos(m), state: m.endState || m.state || m.pos }, inp: m.inp, out: m.out,
          dynamic: isDynamic(m), sided: m.side !== 'bi', motifs: m.principles || [], family: m.family || m.fam, lvl: m.lvl });
      });
    });
    return out;
  }
  // Teilsequenzen: zusammenhängend, mindestens 2 Schritte, keine offenen/gesperrten Schritte, technisch gültig.
  // Bei einseitigen Ausschnitten gespiegelter Kombinationen: spiegelbar (die Engine ergänzt die Gegenseite).
  // Aktive Bewegungseinschränkungen (PR 1b) für interne Prüfungen; ohne Einschränkungen leer (bisheriges Verhalten)
  const rq = (opt) => { const o = {}; if (opt && opt.excl && opt.excl.length) o.excl = opt.excl; if (opt && opt.equip && opt.equip.length) o.equip = opt.equip; if (opt && opt.space) o.space = opt.space; return o; };
  function seqBlocks(opt, review, libReview) {
    const out = [];
    L.COMBOS.forEach(c => {
      const ct = comboTier(c.id, review, libReview); if (ct.tier === 'C') return;
      if (opt.format && !(c.formats || []).includes(opt.format)) return;
      const items = ct.v.items; const n = items.length;
      const ranges = [[0, n]]; if (c.excerptable) for (let a = 0; a < n; a++) for (let b = a + 2; b <= Math.min(n, a + 5); b++) if (!(a === 0 && b === n)) ranges.push([a, b]);
      ranges.forEach(([a, b]) => {
        const sub = items.slice(a, b);
        const sides = new Set(sub.map(x => x.side).filter(Boolean));
        const v = L.validate(sub, { format: opt.format || 'F', realtime: true, level: 3, oneSide: sides.size === 1, ...rq(opt) }, review);
        if (v.issues.some(x => x.status === 'nicht zulässig')) return;
        const first = L.effItem(sub[0], review), last = L.effItem(sub[sub.length - 1], review);
        out.push({ kind: 'seq', key: c.id + (a === 0 && b === n ? '' : '[' + (a + 1) + '–' + b + ']'), combo: c.id, name: c.name + (a === 0 && b === n ? '' : ' (Schritte ' + (a + 1) + '–' + b + ')'),
          tier: ct.tier, items: sub, entry: { pos: first.pos, state: first.state || first.pos }, exit: { pos: L.endPos(last), state: last.endState || last.state || last.pos },
          sec: v.exerciseSec, transSec: v.transSec + v.sideSec, dynamic: true, sided: sides.size > 0, mirrorable: sides.size === 1, motifs: c.principles || [], family: c.family, whole: a === 0 && b === n });
      });
    });
    return out;
  }
  function blocks(opt, review, libReview) {
    const k = JSON.stringify([opt.format, opt.level, L.reqKey(opt)]);
    if (!review && !libReview && BCACHE.has(k)) return BCACHE.get(k);
    const r = { moves: moveBlocks(opt, review), seqs: seqBlocks(opt, review, libReview) };
    if (!review && !libReview) BCACHE.set(k, r);
    return r;
  }

  // ---------- Anschluss ----------
  // Prüft den Übergang vom Ende eines Bausteins zum Anfang des nächsten mit der Validierung des Kerns.
  function compat(aItems, bItems, opt, review) {
    const a = aItems[aItems.length - 1], b = bItems[0];
    const v = L.validate([a, b], { format: opt.format || 'F', realtime: true, level: 3, oneSide: true, keepPlane: (opt.format || 'F') !== 'F', noLeadDetour: true, ...rq(opt) }, review);
    const t = v.trans[0] || {};
    const qs = (t.steps || []).map(s => s.q || 2);
    const awkward = qs.some(q => q === 3);
    const blocked = !t.route || v.issues.some(x => x.i === 1 && x.status === 'nicht zulässig' && x.cat === 'uebergang' && !/Belastung/.test(x.text))
      || (L.normReq(opt) && v.issues.some(x => x.i === 1 && x.cat === 'ausschluss' && !/nicht für/.test(x.text)));
    const hardF = (opt.format || 'F') === 'F' && awkward;
    return { ok: !blocked && !hardF, route: t.route || null, steps: t.steps || [], free: !!t.free, sideSwitch: !!t.sideSwitch, sec: v.timeline[1] ? v.timeline[1].trans + v.timeline[1].side : null, awkward, reason: blocked ? 'kein ausführbarer Weg' : hardF ? 'umständlicher Übergang im Mini Flow' : '' };
  }
  function next(fromItems, opt, review, libReview) {
    const B = blocks(opt, review, libReview);
    return B.moves.concat(B.seqs).map(b => ({ b, c: compat(fromItems, b.items, opt, review) })).filter(x => x.c.ok)
      .sort((x, y) => (x.b.tier > y.b.tier) - (x.b.tier < y.b.tier) || x.c.steps.length - y.c.steps.length);
  }

  // ---------- Seitenstrategien ----------
  const mirror = (items) => items.map(it => it.side ? { ...it, side: it.side === 'R' ? 'L' : 'R' } : { ...it });
  // Neutrale Mitten (Option, kein Standard): Horse Stance, Fold, Down Dog, Beast, Stand
  const HUBS = ['a-horse', 'v3-fold', 'ya1', 'af2', 'ya15'];
  function switchOptions(fromItems, toItems, opt, review) {
    const res = [];
    const direct = compat(fromItems, toItems, opt, review);
    if (direct.ok) res.push({ type: 'fluss', text: 'Seitenwechsel im Fluss', insert: [], c: direct });
    // Mitte/Pivot nur, wenn die Gesamtfolge (letzter Schritt, Mitte, erster Schritt) mit Zuständen, Seiten und Format gültig ist
    const via = (id, type, text) => {
      const tt = tierOf({ id }, review); if (tt.tier === 'C') return;
      if (opt.format && (!(tt.m.fmt || []).includes(opt.format))) return;
      if (L.normReq(opt) && L.excluded(tt.m, { ...rq(opt) }).length) return;
      const a = compat(fromItems, [{ id }], opt, review), b = compat([{ id }], toItems, opt, review); if (!a.ok || !b.ok) return;
      const seq = [fromItems[fromItems.length - 1], { id }, toItems[0]];
      const v = L.validate(seq, { format: opt.format || 'F', realtime: true, level: 3, oneSide: true, ...rq(opt) }, review);
      if (v.issues.some(x => x.status === 'nicht zulässig') || v.trans.some(t => !t.route)) return;
      res.push({ type, text: text + tt.m.name, insert: [{ id }], c: { steps: a.steps.concat(b.steps), states: [a.route, b.route] } });
    };
    HUBS.forEach(id => via(id, 'mitte', 'über '));
    via('a-pivot', 'pivot', '');
    return res;
  }

  // ---------- Formatregeln (Richtwerte) ----------
  const RULES = {
    F: { name: 'Mini Flow', dynShare: 0.6, maxHoldRun: 2, corridor: 0.08, awkwardHard: true },
    M: { name: 'Daily Moves', dynShare: null, maxHoldRun: null, corridor: 0.15, awkwardHard: false },
    S: { name: 'Daily Stretch', dynShare: null, maxDynShare: 0.4, maxHoldRun: null, corridor: 0.15, awkwardHard: false },
  };

  // ---------- Eigenständigkeit gegenüber Referenzsequenzen ----------
  const sig = (it) => it.id + (it.variant ? '#' + it.variant : '');
  function originality(items) {
    const s = items.map(sig); let best = { share: 0, run: 0, combo: null };
    L.COMBOS.forEach(c => {
      const r = L.comboItems(c).items.map(sig); if (r.length < 2) return;
      // längste gemeinsame zusammenhängende Strecke und Anteil gemeinsamer Teilfolge (LCS)
      let run = 0; const dp = Array.from({ length: s.length + 1 }, () => new Array(r.length + 1).fill(0)), lc = Array.from({ length: s.length + 1 }, () => new Array(r.length + 1).fill(0));
      for (let i = 1; i <= s.length; i++) for (let j = 1; j <= r.length; j++) {
        if (s[i - 1] === r[j - 1]) { dp[i][j] = dp[i - 1][j - 1] + 1; run = Math.max(run, dp[i][j]); lc[i][j] = lc[i - 1][j - 1] + 1; } else lc[i][j] = Math.max(lc[i - 1][j], lc[i][j - 1]);
      }
      const share = lc[s.length][r.length] / s.length;
      if (share > best.share || (share === best.share && run > best.run)) best = { share, run, combo: c.id, name: c.name };
    });
    return best;
  }

  // ---------- Einheitliches Zeitmodell ----------
  // Trainingsdauer = Übungszeit inkl. Übergänge und Seitenwechsel (Kern) + optionale kurze Erholung (nur Daily Moves).
  // Erholung: Sekunden je Pause zwischen zwei Übungen, 0–20; eine rechts/links-Folge derselben Übung zählt als eine Übung.
  const REST_MAX = 20;
  const clampRest = (x) => Math.max(0, Math.min(REST_MAX, Math.round(+x || 0)));
  function exerciseGroups(items) { let n = 0; items.forEach((it, i) => { const p = items[i - 1]; if (!(p && p.id === it.id && p.variant === it.variant && p.side && it.side && p.side !== it.side)) n++; }); return n; }
  // Pausen nur dort, wo sie ausdrücklich gesetzt sind (restAfter), nicht automatisch nach jeder Übung
  function timing(items, opt, v) {
    const fmt = opt.format || 'F'; v = v || L.validate(items, { realtime: fmt === 'F', level: 3, ...opt, format: fmt });
    const exercises = exerciseGroups(items), restPer = fmt === 'M' ? clampRest(opt.restSec) : 0, pauses = restPer ? items.slice(0, -1).filter(it => it.restAfter).length : 0;
    return { exerciseSec: v.exerciseSec, restPer, pauses, restSec: restPer * pauses, trainSec: v.exerciseSec + restPer * pauses, videoSec: v.videoSec, exercises };
  }
  // Videoplanung für Daily Moves/Stretch: Clip-Länge je Übung aus der gewünschten Videodauer (die Übungen werden nicht verlängert)
  function planVideo(items, opt) {
    if (opt.format === 'F' || !opt.videoTarget) return { items, note: null };
    // Clips 3–8 Sek. je Übung: brauchbar für den Schnitt; die Zielzeit wird nicht künstlich erzwungen
    const n = Math.max(1, exerciseGroups(items)), intro = 2, ideal = (opt.videoTarget - intro) / n, per = Math.max(3, Math.min(8, Math.round(ideal)));
    let seen = 0; const out = items.map((it, i) => { const p = items[i - 1]; const same = p && p.id === it.id && p.variant === it.variant && p.side !== it.side; if (!same) seen++; return { ...it, clip: same ? 0 : per }; });
    const total = intro + n * per, gap = total - opt.videoTarget;
    return { items: out, note: 'Videoplanung: ' + n + ' Übungen × ca. ' + per + ' Sek. Clip = ca. ' + total + ' Sek. (Wunsch ' + opt.videoTarget + ' Sek.)' + (Math.abs(gap) > Math.max(5, opt.videoTarget * 0.2) ? (gap < 0 ? ' – für mehr Länge im Schnitt Echtzeitabschnitte einplanen' : ' – im Schnitt Übungen kürzen oder zusammenfassen') : '') + '; Trainingsdauer bleibt unverändert' };
  }

  // ---------- Bewertung einer Folge ----------
  // hard: verletzt eine harte Regel → Folge ist nicht gültig. flags: Abweichung von einem Richtwert, begründbar über ctx.justify[metric].
  function evaluate(items, opt, review, ctx = {}) {
    const fmt = opt.format || 'F', R = RULES[fmt] || RULES.F;
    const v = L.validate(items, { realtime: fmt === 'F', level: 3, keepPlane: fmt !== 'F', noLeadDetour: true, ...opt, format: fmt }, review);
    const hard = []; const H = (rule, i, text) => hard.push({ rule, i, text });
    const ms = items.map(it => L.effItem(it, review));
    if (items.length < 2) H('format', 0, items.length ? 'Nur ein Schritt – keine Sequenz' : 'Leere Sequenz (keine gültigen Bausteine)');
    items.forEach((it, i) => {
      const t = tierOf(it, review);
      if (t.tier === 'C') H('gesperrt-offen', i, (ms[i] ? ms[i].name : it.id) + ': ' + t.reasons.join('; '));
    });
    v.issues.forEach(x => {
      const txt = x.text || '';
      if (x.status === 'nicht zulässig' && /Belastung/.test(txt)) H('belastung', x.i, txt);
      else if (x.status === 'nicht zulässig' && x.cat === 'uebergang') H('zustand', x.i, txt);
      else if (x.status === 'nicht zulässig' && ['format', 'ausschluss', 'gesperrt'].includes(x.cat)) H('format', x.i, txt);
      if (x.cat === 'dosierung' && /Rückbewegung|ohne definierte dynamische/.test(txt)) H('rueckweg', x.i, txt);
      if (x.cat === 'variante' && /nicht festgelegt|Variante/.test(txt) && !/Handposition/.test(txt)) H('variante', x.i, txt);
      if (x.cat === 'seite' && !ctx.oneSided) H('seite', x.i, txt);
    });
    v.trans.forEach((t, k) => { if (!t.route) H('zustand', k + 1, 'kein ausführbarer Weg'); if (R.awkwardHard && (t.steps || []).some(s => s.q === 3)) H('uebergang-umstaendlich', k + 1, (t.steps.find(s => s.q === 3) || {}).text || 'umständlicher Übergang'); });
    // Qualitätswerte
    const tl = v.timeline || []; const total = tl.reduce((s, z) => s + z.total, 0) || 1;
    // Funktion in der Choreografie statt Dauer allein:
    // dyn = tatsächliche Bewegung (dynamische Bewegung, Fluss-Bewegung oder atemgeführte Phase)
    // passage = einzelne kurze Position, die zwei Bewegungselemente verbindet (mind. ein Nachbar dynamisch, keine Kette)
    // hold = bewusst gehaltene Position; ebenso jede Kette kurzer statischer Positionen ohne Bewegung dazwischen
    const cyc = L.breathSec(null, opt, review);
    const dynAt = items.map((it, i) => !!ms[i] && isDynamic(ms[i], it));
    const shortAt = items.map((it, i) => !dynAt[i] && !!ms[i] && !(it.breaths >= 2) && !!tl[i] && tl[i].move <= cyc);
    const kinds = items.map((_, i) => {
      if (dynAt[i]) return 'dyn';
      if (!shortAt[i]) return 'hold';
      const chain = shortAt[i - 1] || shortAt[i + 1];
      return !chain && (dynAt[i - 1] || dynAt[i + 1]) ? 'passage' : 'hold';
    });
    const dynSec = tl.reduce((s, z, i) => s + (kinds[i] !== 'hold' ? z.move : 0), 0) + tl.reduce((s, z) => s + z.trans + z.side, 0);
    let run = 0, maxHoldRun = 0, holds = 0; kinds.forEach(k => { if (k === 'hold') { holds++; run++; maxHoldRun = Math.max(maxHoldRun, run); } else run = 0; });
    const motifs = new Set(); ms.forEach(m => (m && m.principles || []).forEach(p => motifs.add(p)));
    const fams = new Set(ms.filter(Boolean).map(m => m.family || m.fam));
    const posChanges = v.trans.reduce((s, t) => s + (t.steps || []).length, 0);
    const durs = tl.map(z => z.move).filter(x => x > 0); const mean = durs.reduce((a, b) => a + b, 0) / (durs.length || 1);
    const rhythm = durs.length > 1 ? Math.sqrt(durs.reduce((s, d) => s + (d - mean) ** 2, 0) / durs.length) / mean : 0;
    const planes = []; ms.forEach(m => { if (m) { const p = plane(m.pos); if (planes[planes.length - 1] !== p) planes.push(p); } });
    const tm = timing(items, opt, v);
    const rest = tm.restSec, trainSec = tm.trainSec;
    const target = opt.targetSec || null; const dev = target ? (trainSec - target) / target : null;
    const orig = originality(items);
    const quality = { dynShare: dynSec / total, holds, passages: kinds.filter(k => k === 'passage').length, kinds, maxHoldRun, motifs: [...motifs], motifDensity: motifs.size / Math.max(1, total / 30), families: fams.size, posChanges, posChangesPerMin: posChanges / (total / 60),
      rhythm, planes, trainSec, exerciseSec: v.exerciseSec, videoSec: v.videoSec, restSec: rest, restPer: tm.restPer, pauses: tm.pauses, exercises: tm.exercises, target, dev, originality: orig };
    const flags = []; const F = (metric, text) => flags.push({ metric, text, justified: ctx.justify && ctx.justify[metric] ? ctx.justify[metric] : null });
    if (R.dynShare && quality.dynShare < R.dynShare) F('dynShare', 'Dynamischer Zeitanteil ' + Math.round(quality.dynShare * 100) + ' % inkl. Übergänge und verbindende Durchgangspositionen (Richtwert ≥ ' + R.dynShare * 100 + ' %)');
    if (R.maxDynShare && quality.dynShare > R.maxDynShare) F('dynShare', 'Viel Dynamik für Daily Stretch (' + Math.round(quality.dynShare * 100) + ' %): keine künstliche Dynamisierung');
    if (R.maxHoldRun && maxHoldRun > R.maxHoldRun) F('holds', maxHoldRun + ' statische Haltungen hintereinander (Richtwert ≤ ' + R.maxHoldRun + ')');
    if (target && Math.abs(dev) > R.corridor) F('zeit', 'Dauer ' + Math.round(trainSec) + ' Sek., Ziel ' + target + ' Sek. (' + (dev > 0 ? '+' : '') + Math.round(dev * 100) + ' %, Korridor ±' + R.corridor * 100 + ' %)');
    if (!ctx.referenceVariation && (orig.share > 0.5 || orig.run >= 5)) F('eigenstaendigkeit', 'Nahe an „' + orig.name + '“: ' + Math.round(orig.share * 100) + ' % gemeinsame Folge, längste gleiche Strecke ' + orig.run + ' Schritte – nicht als Neuentwicklung ausgeben');
    items.forEach((it, i) => {
      if (i === 0) return; const t = v.trans[i - 1] || {}; const m = ms[i]; if (!m) return;
      // Mini Flow: lange Verbindungsketten sind kritisch, wenn sie nicht Teil eines choreografischen Bausteins sind
      const sameSeq = it.seq && items[i - 1].seq === it.seq;
      if (fmt === 'F' && !sameSeq && (t.steps || []).length >= 3) F('uebergang', 'Verbindungskette vor ' + m.name + ': ' + t.steps.length + ' Positionsschritte (' + t.steps.map(x => x.text).join(', dann ') + ') – nur sinnvoll, wenn sie selbst Teil der Idee ist');
      if (!it.fn) return;
      if ((it.fn === 'Verbindung' || it.fn === 'Durchgang') && (t.steps || []).length) F('funktion', m.name + ' ist als ' + it.fn + ' angegeben, die App setzt davor aber bereits einen Positionswechsel ein (' + t.steps.map(x => x.text).join(', dann ') + ')');
      if (it.fn === 'Verbindung' && typeof it.dose === 'number' && (L.doseFor(m, fmt, opt) || {}).t === 'w' && it.dose > 1) F('funktion', m.name + ' ist als Verbindung angegeben, wird aber ' + it.dose + '× wiederholt');
    });
    if (fmt !== 'F' && opt.focus) { const cov = coverage(items, opt.focus, review);
      if (cov.missing.length) F('abdeckung', 'Briefing ' + opt.focus + ': nicht abgedeckt ' + cov.missing.join(', ') + ' (provisorische Zuordnung aus Bewegungsnamen)');
      if (cov.hints.length) F('hinweis', 'Hinweis (kontextabhängig): keine aufrechte Oberkörpermobilisierung, obwohl die Sequenz Teile im Stand enthält'); }
    if (fmt === 'F' && !motifs.size) F('motiv', 'Kein erkennbares Bewegungsmotiv in den Daten (Leitidee prüfen)');
    return { valid: hard.length === 0, hard, flags, quality, v, tiers: items.map(it => tierOf(it, review).tier) };
  }

  // =====================================================================
  // P1-d PR 2: Materialüberblick, kontextbezogene Menüs, Expansion, Reparatur
  // =====================================================================
  const famsOf = (m) => [m.family].concat(m.families || []).filter(Boolean);
  const PLANES = ['Stand', 'Hocke', 'Knie', 'Stütz', 'Boden'];
  // Überblick über das verfügbare Material für die Leitidee (keine Bausteinliste, nur der Möglichkeitsraum)
  function space(opt, review, libReview) {
    const B = blocks(opt, review, libReview);
    const fam = {}, pl = {}, mot = {};
    B.moves.forEach(b => { const m = L.effItem(b.items[0], review); famsOf(m).forEach(f => { fam[f] = fam[f] || { n: 0, dyn: 0, ex: [] }; fam[f].n++; if (b.dynamic) fam[f].dyn++; if (fam[f].ex.length < 4 && !fam[f].ex.includes(m.name)) fam[f].ex.push(m.name); });
      const p = plane(m.pos); pl[p] = (pl[p] || 0) + 1; (m.principles || []).forEach(x => mot[x] = (mot[x] || 0) + 1); });
    const combos = [...new Set(B.seqs.map(x => x.combo))].map(id => L.BY_COMBO[id].name);
    return { families: fam, planes: pl, motifs: mot, principles: L.LIB.principles || {}, combos, nMoves: B.moves.length, nSeqs: B.seqs.length };
  }
  function spaceText(sp) {
    return 'Familien (Anzahl, davon dynamisch, Beispiele):\n' + Object.entries(sp.families).sort((a, b) => b[1].n - a[1].n).map(([f, x]) => '- ' + f + ': ' + x.n + ' (' + x.dyn + ' dyn.) z. B. ' + x.ex.join(', ')).join('\n')
      + '\nEbenen: ' + Object.entries(sp.planes).map(([p, n]) => p + ' ' + n).join(', ')
      + '\nBekannte Prinzipien (Anregung, kein Katalog, eigene Ideen erwünscht): ' + Object.entries(sp.principles).map(([k, v]) => k + ' = ' + v).join('; ')
      + '\nVorhandene Referenzabläufe (Teilsequenzen nutzbar, nicht kopieren): ' + sp.combos.join(', ');
  }
  // ---------- Bewegungskatalog als kreativer Ausgangspunkt der Leitidee ----------
  // 14–18 konkrete Bausteine (Mini Flow mit 4–6 Teilsequenzen), vielfältig nach Familie, Ebene, Richtung und Bewegungsqualität.
  // Inspiration, keine abschließende Auswahl: Herkunft und Stufe werden nicht bevorzugt, häufig genutzte Bewegungen leicht zurückgestellt.
  // ---------- Körperbereiche (abgeleitet aus Name, Beschreibung und Familie; Richtwert, keine fachlich bestätigte Zuordnung) ----------
  const REGIONS = {
    'Beine': /bein|hocke|squat|lunge|ausfall|krieger|warrior|wade|hamstring|treppe|aufsteh|step|kniebeuge|stuhl|chair|fu(ß|ss)|füß|füss|knöchel|knie/i,
    'Hüfte': /hüft|becken|taube|90\/90|lunge|schmetterling|frosch|happy|figur 4|figure|eidechse|hocke|ape|hip/i,
    'Wirbelsäule': /wirbel|rotation|twist|dreh|katze|cat|welle|wave|open book|sphinx|kobra|cobra|vorbeuge|fold|brücke|roll ?(down|up)|rumpfbeuge|seitbeuge|spiral/i,
    'Schultern': /schulter|arme?\b|arm-|brust|down dog|delfin|plank|stütz|thread|puppy|heart|salute|überkopf|walkout|liegestütz|reach|reichen/i,
    'Core': /core|plank|stütz|hollow|dead bug|beast|bär|krabbe|crab|rumpf/i,
  };
  // Nur Name, JOGA-Name und Familie: Beschreibungstexte erwähnen oft Nebenbereiche und würden die Abdeckung überschätzen
  const textOf = (m) => [m.name, m.jogaName, m.family].filter(Boolean).join(' ');
  const regionsOf = (m) => Object.keys(REGIONS).filter(k => REGIONS[k].test(textOf(m)));
  const UPRIGHT_POS = new Set(['ST', 'STB', 'W1', 'W2', 'TRI', 'LU', 'EB', 'KN', 'SI', 'S9']);
  const STANDING_POS = new Set(['ST', 'STB', 'W1', 'W2', 'TRI', 'LU', 'EB', 'KN']);
  // Abdeckung (provisorisch, aus Namen abgeleitet; nie eine Ausschlussregel). Die aufrechte Oberkörpermobilisierung ist nur ein
  // kontextabhängiger Hinweis: Eine Ganzkörperroutine ausschließlich am Boden kann bewusst gewollt sein.
  function coverage(items, focus, review) {
    const ms = items.map(it => L.effItem(it, review)).filter(Boolean), have = new Set(); ms.forEach(m => regionsOf(m).forEach(r => have.add(r)));
    const need = !focus || focus === 'Ganzkörper' ? ['Beine', 'Hüfte', 'Wirbelsäule', 'Schultern'] : REGIONS[focus] ? [focus] : [];
    const missing = need.filter(r => !have.has(r)), hints = [];
    const hasUpright = ms.some(m => STANDING_POS.has(m.pos)); // Teile im Stand oder aufrechten Kniestand; Sitz zählt als Bodenroutine
    const uprightUpper = ms.some(m => UPRIGHT_POS.has(m.pos) && regionsOf(m).some(r => r === 'Wirbelsäule' || r === 'Schultern'));
    if ((!focus || ['Ganzkörper', 'Wirbelsäule', 'Schultern'].includes(focus)) && hasUpright && !uprightUpper) hints.push('aufrechte Oberkörpermobilisierung');
    return { have: [...have], need, missing, hints, floorOnly: !hasUpright, provisional: true };
  }
  // Zeitbedarf eines Einzelbausteins bei mittlerer natürlicher Dosis (für das Zeitbudget im Menü)
  function blockSec(b, fmt, review) {
    if (b.kind === 'seq') return Math.round(b.sec || 0);
    const m = L.effItem(b.items[0], review), d = L.doseFor(m, fmt) || {}; if (!d.t) return null;
    const dose = L.naturalDose(d, Math.round((d.min + d.max) / 2));
    const v = L.validate([{ ...b.items[0], dose, ...(m.side === 'js' ? { side: 'R' } : {}) }], { format: fmt, realtime: fmt === 'F', level: 3, oneSide: true });
    return Math.round(v.exerciseSec * (m.side === 'js' ? 2 : 1));
  }
  // Zielzeit für Daily Moves/Stretch: erst Dosen im zulässigen Bereich (fitDoses), dann gezielt passende Bewegungen ergänzen
  // (fehlende Körperbereiche zuerst), höchstens 3; keine überhöhten Dosen. Mini Flow wird nicht automatisch verlängert oder gekürzt.
  // Zielzeit deutlich verfehlt? (gleiche Berechnung wie Bewertung; Begründungen ersetzen die Vorgabe nicht)
  function timeMiss(ev, fmt) { const q = ev.quality, R = RULES[fmt] || RULES.F; return q.target && Math.abs(q.dev) > R.corridor ? { trainSec: Math.round(q.trainSec), target: q.target, delta: Math.round(q.trainSec - q.target), text: 'Trainingsdauer ' + Math.round(q.trainSec) + ' Sek. statt Ziel ' + q.target + ' Sek. (' + (q.dev > 0 ? 'um ca. ' + Math.round(q.trainSec - q.target) + ' Sek. kürzen' : 'um ca. ' + Math.round(q.target - q.trainSec) + ' Sek. verlängern') + ', Korridor ±' + Math.round(R.corridor * 100) + ' %)' } : null; }
  // Ergänzungen werden an der passendsten Stelle eingefügt (geringster Mehraufwand an Positionswechseln, Ebenenreihenfolge bleibt),
  // die Gesamtsequenz wird danach neu bewertet. Nur sinnvolle Ergänzungen: fehlender Körperbereich, Fokus des Briefings oder
  // Fortsetzung des vorhandenen Ablaufs (gleiche Familie und Ebene) – keine bloßen Zeitfüller.
  function timeFit(items, opt, review, mn, ctx = {}) {
    const fmt = opt.format || 'F', R = RULES[fmt] || RULES.F, log = [];
    let list = items.map(x => ({ ...x }));
    const dev = () => { const t = timing(list, opt).trainSec; return { t, d: opt.targetSec ? (t - opt.targetSec) / opt.targetSec : 0 }; };
    if (fmt === 'F' || !opt.targetSec || !mn) return { items: list, log };
    const used = new Set(list.map(x => x.id));
    // erlaubte Einfügestellen: nicht innerhalb eines Rechts/Links-Paars und nicht innerhalb einer Teilsequenz
    const gaps = (L0) => { const g = []; for (let i = 0; i <= L0.length; i++) { const a = L0[i - 1], b = L0[i];
      if (a && b && a.id === b.id && a.variant === b.variant && a.side && b.side && a.side !== b.side) continue; if (a && b && a.seq && a.seq === b.seq) continue; g.push(i); } return g; };
    const posSteps = (L0) => { const v = L.validate(L0, { format: fmt, realtime: false, level: 3, keepPlane: true, noLeadDetour: true, ...opt }, review); return { v, steps: v.trans.reduce((a, t) => a + (t.steps || []).length, 0) }; };
    for (let k = 0; k < 3 && dev().d < -R.corridor; k++) {
      const cov = coverage(list, ctx.focus, review), base = posSteps(list);
      const fams = new Set(list.map(it => (L.effItem(it, review) || {}).family)), planes = new Set(list.map(it => plane((L.effItem(it, review) || {}).pos)));
      const cands = mn.entries.filter(e => e.kind === 'move' && !used.has(e.items[0].id) && tierOf(e.items[0], review).tier !== 'C').map(e => {
        const m = L.effItem(e.items[0], review), regs = regionsOf(m);
        const upperMob = UPRIGHT_POS.has(m.pos) && (regs.includes('Schultern') || /rotation|dreh|twist|seitbeuge|kreis/i.test(m.name || ''));
        const fills = cov.missing.filter(x => regs.includes(x)).concat(cov.hints.filter(() => upperMob));
        const focusHit = ctx.focus && ctx.focus !== 'Ganzkörper' && regs.includes(ctx.focus);
        const continues = fams.has(m.family) && planes.has(plane(m.pos));
        const why = fills.length ? 'deckt ' + fills.join(', ') + ' ab' : focusHit ? 'passt zum Fokus ' + ctx.focus : continues ? 'setzt den Ablauf fort (' + (m.family || '') + ', ' + plane(m.pos) + ')' : null;
        return { e, m, fills, why, sc: fills.length * 3 + (focusHit ? 2 : 0) + (continues ? 1 : 0) };
      }).filter(x => x.why).sort((a, b) => b.sc - a.sc).slice(0, 8);
      let best = null;
      cands.forEach(c => { const d = L.doseFor(c.m, fmt) || {}; if (!d.t) return;
        const add = { ...c.e.items[0], dose: L.naturalDose(d, Math.round((d.min + d.max) / 2)), fn: 'Bewegung', added: true };
        const block = c.m.side === 'js' ? [{ ...add, side: 'R' }, { ...add, side: 'L' }] : [add];
        gaps(list).forEach(g => { const L1 = list.slice(0, g).concat(block, list.slice(g));
          const ev = evaluate(L1, opt, review, { oneSided: false }); if (!ev.valid) return;
          const extra = posSteps(L1).steps - base.steps, cost = extra * 2 - c.sc;
          if (!best || cost < best.cost) best = { c, L1, g, extra, cost }; }); });
      if (!best) { log.push({ type: 'zeit', text: 'Zielzeit nicht erreichbar: keine sinnvolle, technisch gültige Ergänzung im Menü' }); break; }
      list = fitDoses(best.L1, opt, review).items; used.add(best.c.e.items[0].id);
      const prev = list[best.g - 1], next = list[best.g + (best.c.m.side === 'js' ? 2 : 1)];
      const pn = (it) => it ? (L.effItem(it, review) || {}).name : null;
      log.push({ type: 'ergaenzt', text: best.c.m.name + ' ergänzt ' + (prev ? 'nach ' + pn(prev) : 'am Anfang') + (next ? ' und vor ' + pn(next) : ' am Ende') + ' (Zielzeit ' + opt.targetSec + ' Sek. unterschritten; ' + best.c.why + '; ' + (best.extra > 0 ? '+' + best.extra + ' Positionsschritt(e)' : 'ohne zusätzlichen Positionswechsel') + ')' });
    }
    const f = dev(); if (f.d < -R.corridor) log.push({ type: 'zeit', text: 'Zielzeit weiterhin unterschritten: ' + Math.round(f.t) + ' statt ' + opt.targetSec + ' Sek. – Abweichung gekennzeichnet' });
    return { items: list, log, evaluation: evaluate(list, opt, review, { oneSided: false }) };
  }

  const QUAL = (b, m) => b.kind === 'seq' ? 'Ablauf' : b.dynamic ? (L.travels(m) ? 'fortbewegend' : 'dynamisch') : 'gehalten';
  function catalog(opt, review, libReview, seed, usage) {
    const fmt = opt.format || 'F', r = rng('kat-' + (seed || 'x')), B = blocks(opt, review, libReview), u = usage || {};
    const nMoves = fmt === 'F' ? 12 : 15, nSeqs = fmt === 'F' ? 5 : 2;
    const used = { fam: {}, plane: {}, qual: {}, motif: {}, id: {} };
    const novelty = (b, m) => {
      let sc = r() * 2;
      sc -= (used.fam[m.family] || 0) * 1.2 + (used.plane[plane(m.pos)] || 0) * 0.8 + (used.qual[QUAL(b, m)] || 0) * 0.6;
      (m.principles || []).forEach(p => { sc += used.motif[p] ? -0.4 : 0.5; });
      if (plane(m.pos) !== plane(L.endPos(m))) sc += 0.6; // Ebenenwechsel ist kreativ ergiebig
      if (fmt === 'F' && b.dynamic) sc += 0.8; if (fmt === 'S' && !b.dynamic) sc += 0.8; if (fmt === 'M' && (L.doseFor(m, 'M', opt) || {}).t === 'w') sc += 0.6;
      sc -= Math.min(1.2, 0.3 * (u[b.items[0].id] || 0));
      return sc; };
    const take = (b, m) => { used.fam[m.family] = (used.fam[m.family] || 0) + 1; used.plane[plane(m.pos)] = (used.plane[plane(m.pos)] || 0) + 1; used.qual[QUAL(b, m)] = (used.qual[QUAL(b, m)] || 0) + 1; (m.principles || []).forEach(p => { used.motif[p] = 1; }); used.id[b.items[0].id] = 1; };
    const out = [];
    for (let k = 0; k < nMoves; k++) {
      let best = null, bs = -Infinity;
      B.moves.forEach(b => { if (used.id[b.items[0].id]) return; const m = L.effItem(b.items[0], review); const sc = novelty(b, m); if (sc > bs) { bs = sc; best = b; } });
      if (!best) break; take(best, L.effItem(best.items[0], review)); out.push(best);
    }
    // Teilsequenzen: charakteristische Ausschnitte verschiedener Referenzabläufe, bevorzugt wiederholbare und mittellange
    const seqs = []; const combos = {};
    B.seqs.map(b => ({ b, sc: r() * 2 + (repeatable(b, { format: fmt }, review).ok ? 1 : 0) - Math.abs(b.items.length - 4) * 0.3 + (b.whole ? 0.3 : 0) }))
      .sort((x, y) => y.sc - x.sc).forEach(({ b }) => { if (seqs.length >= nSeqs || combos[b.combo]) return; const fam = (L.BY_COMBO[b.combo] || {}).family; if (seqs.filter(x => (L.BY_COMBO[x.combo] || {}).family === fam).length >= 2) return; combos[b.combo] = 1; seqs.push(b); });
    return out.concat(seqs).map((b, i) => ({ ...b, code: 'K' + (i + 1) }));
  }
  function catalogText(cat, fmt, review) {
    return cat.map(e => {
      if (e.kind === 'seq') { const c = L.BY_COMBO[e.combo]; const rp = repeatable(e, { format: fmt }, review);
        return e.code + ' | Teilsequenz ' + e.name + ' | ' + e.items.map(it => L.effItem(it, review).name + (it.side ? ' ' + it.side : '')).join(' → ') + ' | ' + POSN(e.entry.pos) + ' → ' + POSN(e.exit.pos) + ' | Motiv ' + ((c.principles || []).join('/') || '–') + ' | ' + (rp.ok ? 'wiederholbar' : 'einmalig') + ' | ca. ' + Math.round(e.sec || 0) + ' Sek.'; }
      const m = L.effItem(e.items[0], review);
      const lv = plane(m.pos) === plane(L.endPos(m)) ? plane(m.pos) : plane(m.pos) + ' → ' + plane(L.endPos(m));
      return e.code + ' | ' + m.name + (e.items[0].variant ? ' (' + e.items[0].variant + ')' : '') + ' | ' + QUAL(e, m) + ' | Ebene ' + lv + ' | ' + POSN(e.entry.pos) + ' → ' + POSN(e.exit.pos) + ' | ' + (m.side === 'bi' ? 'beidseitig' : m.side === 'alt' ? 'abwechselnd' : 'je Seite') + ' | Motiv ' + ((m.principles || []).join('/') || '–') + ' | Familie ' + (m.family || m.fam);
    }).join('\n');
  }

  // Pseudozufall mit Seed: gleiche Eingabe → gleiches Menü (nachvollziehbar), neuer Seed → andere Auswahl
  const rng = (seed) => { let a = 0; String(seed).split('').forEach(c => { a = (a * 31 + c.charCodeAt(0)) | 0; }); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const SIZE = { F: { moves: 34, seqs: 12, perCombo: 2, perFamily: 9, wild: 5 }, M: { moves: 30, seqs: 4, perCombo: 1, perFamily: 7, wild: 4 }, S: { moves: 30, seqs: 3, perCombo: 1, perFamily: 7, wild: 4 } };
  // Ähnlichkeit zweier Teilsequenzen (Signaturen): Jaccard der Schritte und gleiche Ein-/Ausstiege
  const jac = (a, b) => { const x = new Set(a), y = new Set(b); let n = 0; x.forEach(v => { if (y.has(v)) n++; }); return n / (x.size + y.size - n || 1); };
  // Kontextbezogenes Menü aus der Leitidee: Relevanz (Familien, Ebenen, Motive, Format), Vielfalt (Obergrenze je Familie),
  // keine redundanten Teilsequenzen, einige Bausteine außerhalb der Wunschfamilien als kreative Öffnung.
  function menu(leit, opt, review, libReview, seed) {
    const fmt = opt.format || 'F', Z = SIZE[fmt] || SIZE.F, r = rng(seed || 'x');
    const B = blocks(opt, review, libReview);
    // Katalog und tragende Bausteine (Anker) der Leitidee sind immer Teil des Menüs, damit Motiv und spätere Motivänderung umsetzbar bleiben
    const catKeys = new Set((opt.catalog || []).map(e => e.key)), anchorKeys = new Set(leit.anchorKeys || []);
    const anchorBlocks = (opt.catalog || []).filter(e => anchorKeys.has(e.key));
    const wantF = new Set(leit.families || []), wantP = new Set(leit.planes || []);
    const words = ((leit.principle || '') + ' ' + (leit.motif || '') + ' ' + (leit.structure || '')).toUpperCase();
    const motifHit = (ps) => (ps || []).filter(p => words.includes(p.split(' ')[0])).length;
    const log = { dupSeqs: 0, famCap: 0, extraVariants: [], originAdjust: 0, usageKept: [] };
    const usage = opt.usage || {}; // Häufigkeit in den letzten Läufen (weicher Ausgleich bisheriger Übergewichtung)
    const scoreMove = (b) => { const m = L.effItem(b.items[0], review); let sc = 0;
      if (famsOf(m).some(f => wantF.has(f))) sc += 3; if (wantP.has(plane(m.pos))) sc += 2; sc += motifHit(m.principles);
      if (fmt === 'F' && b.dynamic) sc += 1.5; if (fmt === 'S' && !b.dynamic) sc += 1.5; if (fmt === 'M' && (L.doseFor(m, 'M', opt) || {}).t === 'w') sc += 1.5;
      if (b.tier === 'A') sc += 0.15; // B ist vollwertige Grundlage, A nur leicht bevorzugt
      // Anschluss an tragende Bausteine: Bewegungen, die direkt vor oder nach einem Anker passen, helfen das Motiv zu entwickeln
      if (anchorBlocks.some(a => a.exit.pos === b.entry.pos || a.entry.pos === b.exit.pos)) sc += 1;
      // Häufig genutzte Bewegungen leicht zurückstufen – nicht, wenn sie für die Leitidee besonders geeignet sind (Familie und Ebene oder Familie und Motiv)
      const fit = famsOf(m).some(f => wantF.has(f)) && (wantP.has(plane(m.pos)) || motifHit(m.principles) > 0);
      if (usage[b.items[0].id]) { if (fit) log.usageKept.push(b.key); else sc -= Math.min(1.5, 0.4 * usage[b.items[0].id]); }
      return sc + r() * 1.5; };
    const scored = B.moves.map(b => ({ b, sc: scoreMove(b) })).sort((x, y) => y.sc - x.sc);
    const famCount = {}, picked = [], wild = [];
    const famKey = (b) => (L.effItem(b.items[0], review).family || 'andere');
    // Herkunft weich ausgleichen: neue Bewegungen (Bibliothek V3, Bündel) und Bestand im Verhältnis des Pools – keine Quote, nur ein Abzug bei Übergewicht
    const originOf = (b) => (L.BY_ID[b.items[0].id] || {}).lib === 3 ? 'neu' : 'Bestand';
    const poolShare = {}; B.moves.forEach(b => { const o = originOf(b); poolShare[o] = (poolShare[o] || 0) + 1 / B.moves.length; });
    const originPenalty = (b) => { if (picked.length < 4) return 0; const o = originOf(b); const share = picked.filter(x => originOf(x) === o).length / picked.length; return Math.max(0, share - poolShare[o]) * 6; };
    // Eine Variante je Bewegung; weitere nur mit konkretem Mehrwert für die Leitidee (andere Ebene oder anderer Anschluss, den die Idee nutzt)
    const variation = /variation|variiert|progression|steiger|wiederholung mit|entwickl|verwandl|kontrast/i.test((leit.principle || '') + ' ' + (leit.structure || '') + ' ' + (leit.idea || ''));
    const extraValue = (b, prev) => { const m = L.effItem(b.items[0], review), pm = L.effItem(prev.items[0], review);
      const otherPlane = plane(m.pos) !== plane(pm.pos) && wantP.has(plane(m.pos)), otherLink = b.entry.pos !== prev.entry.pos || b.exit.pos !== prev.exit.pos;
      if (otherPlane) return 'andere Ebene (' + plane(m.pos) + '), die die Leitidee nutzt';
      if (variation && otherLink) return 'Leitidee arbeitet mit Variation, Variante bietet anderen Anschluss (' + POSN(b.entry.pos) + ' → ' + POSN(b.exit.pos) + ')';
      if (variation && m.lvl !== pm.lvl) return 'Leitidee arbeitet mit Steigerung, Variante auf anderem Level';
      return null; };
    // Gierige Auswahl mit Neubewertung (Herkunftsausgleich hängt von der bisherigen Auswahl ab)
    const cand = scored.slice();
    while (picked.length < Z.moves - Z.wild && cand.length) {
      let bi = 0, bv = -Infinity;
      for (let i = 0; i < Math.min(cand.length, 60); i++) { const v = cand[i].sc - originPenalty(cand[i].b); if (v > bv) { bv = v; bi = i; } }
      const { b, sc } = cand.splice(bi, 1)[0]; if (sc - bv > 0.01) log.originAdjust++;
      const f = famKey(b); if ((famCount[f] || 0) >= Z.perFamily) { log.famCap++; continue; }
      const prev = picked.find(x => x.items[0].id === b.items[0].id);
      if (prev) { if (picked.filter(x => x.items[0].id === b.items[0].id).length >= 2) continue; const why = extraValue(b, prev); if (!why) continue; b.extra = why; log.extraVariants.push(b.key + ': ' + why); }
      famCount[f] = (famCount[f] || 0) + 1; picked.push(b);
    }
    // Öffnung: zufällig aus Familien, die noch nicht vertreten sind
    const rest = B.moves.filter(b => !picked.includes(b) && !famCount[famKey(b)] && !picked.some(x => x.items[0].id === b.items[0].id));
    while (wild.length < Z.wild && rest.length) { const i = Math.floor(r() * rest.length); const b = rest.splice(i, 1)[0]; if (!wild.some(w => famKey(w) === famKey(b))) wild.push(b); }
    // Teilsequenzen: Relevanz, je Kombination begrenzt, Duplikate (gleiche Schritte oder fast gleich) entfernt
    const seqScore = (b) => { const c = L.BY_COMBO[b.combo]; let sc = 0; if (wantF.has(c.family)) sc += 3; sc += motifHit(c.principles) * 1.5;
      const ms = b.items.map(it => L.effItem(it, review)); if (ms.some(m => wantP.has(plane(m.pos)))) sc += 1;
      sc += b.whole ? 0.5 : 0; sc -= Math.abs(b.items.length - 4) * 0.3; return sc + r() * 2; };
    const seqs = [], perCombo = {};
    B.seqs.map(b => ({ b, sc: seqScore(b) })).sort((x, y) => y.sc - x.sc).forEach(({ b }) => {
      if (seqs.length >= Z.seqs) return; if ((perCombo[b.combo] || 0) >= Z.perCombo) return;
      const sig2 = b.items.map(sig);
      if (seqs.some(x => { const s2 = x.items.map(sig); return jac(s2, sig2) >= 0.6 || (x.entry.state === b.entry.state && x.exit.state === b.exit.state && jac(s2, sig2) >= 0.4); })) { log.dupSeqs++; return; }
      perCombo[b.combo] = (perCombo[b.combo] || 0) + 1; seqs.push(b);
    });
    const entries = [];
    // Katalogbausteine zuerst (Anker markiert), dann die Auswahl ohne Dopplungen
    const catMoves = (opt.catalog || []).filter(e => e.kind === 'move'), catSeqs = (opt.catalog || []).filter(e => e.kind === 'seq');
    const rest2 = picked.concat(wild).filter(b => !catKeys.has(b.key));
    catMoves.concat(rest2).forEach((b, i) => { entries.push({ ...b, code: 'M' + (i + 1), wild: wild.includes(b), anchor: anchorKeys.has(b.key), fromCatalog: catKeys.has(b.key), cat: catKeys.has(b.key) ? b.code : undefined }); });
    const seqKeys = new Set(catSeqs.map(b => b.key));
    seqs.splice(0, seqs.length, ...catSeqs, ...seqs.filter(b => !seqKeys.has(b.key)).slice(0, Math.max(0, Z.seqs - catSeqs.length)));
    picked.forEach(b => { delete b.extra; }); // Bausteine sind gecacht: Markierung nur im Menüeintrag
    seqs.forEach((b, i) => entries.push({ ...b, code: 'T' + (i + 1), anchor: anchorKeys.has(b.key), fromCatalog: catKeys.has(b.key), cat: catKeys.has(b.key) ? b.code : undefined }));
    const fams = new Set(picked.concat(wild).map(famKey));
    return { entries, seed: seed || 'x', format: fmt, log: { ...log, families: fams.size, moves: picked.length + wild.length, wild: wild.length, seqs: seqs.length, poolMoves: B.moves.length, poolSeqs: B.seqs.length } };
  }
  const POSN = (p) => (L.POS[p] || p);
  function menuText(mn, opt, review) {
    const fmt = opt.format || 'F';
    return mn.entries.map(e => {
      if (e.kind === 'seq') return (e.anchor ? '★ ' : '') + seqText(e, fmt, review);
      const m = L.effItem(e.items[0], review), d = L.doseFor(m, fmt, opt) || {}, bs = blockSec(e, fmt, review);
      return (e.anchor ? '★ ' : '') + [e.code, m.name + (e.items[0].variant ? ' (' + e.items[0].variant + ')' : ''), 'Stufe ' + e.tier, POSN(e.entry.pos) + ' → ' + POSN(e.exit.pos), e.dynamic ? 'dynamisch' : 'gehalten',
        m.side === 'bi' ? 'beidseitig (kein side)' : m.side === 'alt' ? 'abwechselnd (kein side, Dosis je Seite)' : 'je Seite (side R/L, Dosis für diese Seite' + (m.sideRef ? '; ' + m.sideRef : '') + ')',
        d.t ? d.min + '–' + d.max + (d.t === 'w' ? ' Wdh.' : ' Sek.') : '–', bs ? 'ca. ' + bs + ' Sek. bei mittlerer Dosis' + (m.side === 'js' ? ' (beide Seiten)' : '') : '', 'Familie ' + (m.family || m.fam), 'Bereich ' + (regionsOf(m).join('/') || '–'), (m.principles || []).join('/') || '', e.wild ? 'außerhalb der Wunschfamilien' : ''].filter(Boolean).join(' | ');
    }).join('\n');
  }
  // Wiederholung eines ganzen Blocks: nur wenn Ausstieg und Einstieg technisch direkt anschließen (höchstens ein organischer Positionsschritt,
  // kein umständlicher Übergang) und fachlich sinnvoll ist (keine gesperrten Wiederholungen, kein Block, der bereits beide Seiten durchläuft,
  // keine reinen Haltekette ohne Bewegung).
  function repeatable(e, opt, review) {
    const its = e.items, first = its[0], last = its[its.length - 1];
    const ms = its.map(it => L.effItem(it, review));
    if (ms.some(m => m && m.repLock)) return { ok: false, why: 'enthält Bewegung ohne bestätigten Rückweg' };
    const cnt = { R: 0, L: 0 }; its.forEach(x => { if (x.side) cnt[x.side]++; });
    if (cnt.R && cnt.L && cnt.R !== cnt.L) return { ok: false, why: 'Block enthält beide Seiten ungleich oft' };
    if (!ms.some((m, i) => m && isDynamic(m, its[i]))) { // nur gehaltene Positionen: wiederholbar, wenn sie im Fluss durchlaufen werden (je höchstens ein Atemzug)
      const fmt = (opt || {}).format || 'F', v = L.validate(its, { format: fmt, realtime: true, level: 3, oneSide: true, ...rq(opt) }, review), cyc = L.breathSec(null, { format: fmt }, review);
      if (v.timeline.some(z => z.move > cyc)) return { ok: false, why: 'Kette gehaltener Positionen, Wiederholung ohne Bewegungsgewinn' }; }
    const c = compat([last], [first], { format: (opt || {}).format || 'F', ...rq(opt) }, review);
    if (!c.ok) return { ok: false, why: 'Ausstieg passt nicht zum Einstieg (' + (c.reason || 'kein Weg') + ')' };
    if (c.steps.length > 1 || c.awkward) return { ok: false, why: 'Rückweg zum Einstieg zu lang (' + c.steps.length + ' Positionsschritte)' };
    return { ok: true, why: c.steps.length ? 'ein Positionsschritt zurück zum Einstieg (' + c.steps[0].text + ')' : 'Ausstieg = Einstieg' };
  }
  // Kompakte, für die KI verständliche Beschreibung einer Teilsequenz:
  // Bewegungen mit Zustand, Dosis und Ausführungshinweis, Ein-/Aus-/Zwischenzustände, Seitenlogik, Motiv, Besonderheit, Dosierspielraum, Zeit inkl. Übergängen
  const stName = (st, pos) => (L.stateName && st && st !== pos ? L.stateName(st) : null) || POSN(pos);
  function stepDose(it, m, fmt) {
    if (it.phase) return [].concat(it.phase).map(p => p === 'ein' ? 'einatmen' : 'ausatmen').join('/');
    if (it.breaths) return it.breaths + ' Atemzüge';
    const d = L.doseFor(m, fmt) || {}; if (it.dose != null) return it.dose + (d.t === 'w' ? ' Wdh.' : ' Sek.');
    return d.t ? d.min + '–' + d.max + (d.t === 'w' ? ' Wdh.' : ' Sek.') : 'kurz';
  }
  function seqText(e, fmt, review) {
    const c = L.BY_COMBO[e.combo];
    const ms = e.items.map(it => L.effItem(it, review));
    const steps = e.items.map((it, i) => { const m = ms[i]; return (i + 1) + '. ' + m.name + (it.side ? ' ' + it.side : '') + ' [' + stName(m.endState || m.state, L.endPos(m)) + '] ' + stepDose(it, m, fmt) + (it.note ? ' – ' + it.note : ''); }).join('; ');
    const mid = ms.slice(0, -1).map(m => stName(m.endState || m.state, L.endPos(m)));
    const sides = new Set(e.items.map(x => x.side).filter(Boolean));
    const sideTxt = !sides.size ? 'beidseitig, kein Seitenbezug' : sides.size === 1 ? 'einseitig ' + ([...sides][0] === 'R' ? 'rechts' : 'links') + ', als Block spiegelbar (side R/L); Gegenseite separat einplanen' : 'enthält beide Seiten (Seitenwechsel im Block)';
    const rp = repeatable(e, { format: fmt }, review);
    const flex = (e.items.some(it => it.phase) ? 'Atemführung fest' : 'Schrittdosen wie angegeben') + '; ' + (rp.ok ? 'ganzer Block wiederholbar (rounds 1–3): ' + rp.why : 'nicht wiederholbar: ' + rp.why);
    const loop = '';
    return [e.code, e.name, 'Stufe ' + e.tier, 'Ablauf: ' + steps,
      'Einstieg ' + stName(ms[0].state, ms[0].pos) + ' → Ausstieg ' + stName(ms[ms.length - 1].endState || ms[ms.length - 1].state, e.exit.pos) + loop,
      mid.length > 1 ? 'Zwischenzustände ' + mid.slice(0, -1).join(' → ') : '', 'Seiten: ' + sideTxt, 'Motiv ' + ((c.principles || []).join('/') || '–'),
      'Besonderheit: ' + [c.jogaName, c.note, (c.roles || []).includes('C') ? 'Verbindungselement' : ''].filter(Boolean).join(', '),
      'Dosierung: ' + flex, 'Zeit ca. ' + Math.round(e.sec || 0) + ' Sek. inkl. ' + Math.round(e.transSec || 0) + ' Sek. Übergänge', 'Familie ' + (c.family || '–')].filter(Boolean).join(' | ');
  }
  // Strukturelle Prüfung der KI-Schritte vor der Verarbeitung.
  // dose gilt nur für Einzelbewegungen (M…), rounds nur für Teilsequenzen (T…), side nur für je-Seite-Bewegungen.
  // Eindeutige Feldfehler werden transparent korrigiert, mehrdeutige Angaben verworfen und gemeldet (nie still übernommen).
  function normalizeSteps(steps, mn, review) {
    const by = {}; mn.entries.forEach(e => { by[e.code] = e; });
    const fixes = [], out = [];
    (steps || []).forEach((st0, k) => {
      const st = { ...st0 }, e = by[(st.code || '').trim()], n = k + 1;
      const num = (x) => x == null || x === '' ? null : (typeof x === 'number' ? x : (/^\d+(\.\d+)?$/.test(String(x).trim()) ? +x : NaN));
      ['dose', 'rounds', 'breaths'].forEach(f => { const v = num(st[f]); if (Number.isNaN(v)) { fixes.push({ step: n, kind: 'mehrdeutig', text: f + ' „' + st[f] + '“ ist keine Zahl, verworfen' }); st[f] = null; } else st[f] = v; });
      if (!e) { out.push(st); return; }
      if (e.kind === 'move') {
        const m = L.effItem(e.items[0], review), d = L.doseFor(m, mn.format || 'F') || {};
        if (st.rounds != null && st.rounds !== 1) {
          if (st.dose == null && d.t === 'w') { fixes.push({ step: n, kind: 'korrigiert', text: m.name + ': rounds ' + st.rounds + ' als Wiederholungen (dose) übernommen – rounds gilt nur für Teilsequenzen' }); st.dose = st.rounds; }
          else if (st.dose == null) fixes.push({ step: n, kind: 'mehrdeutig', text: m.name + ': rounds ' + st.rounds + ' bei einer Haltebewegung (Sekunden) nicht eindeutig, verworfen – Standarddosis' });
          else fixes.push({ step: n, kind: 'korrigiert', text: m.name + ': rounds ' + st.rounds + ' neben dose ' + st.dose + ' verworfen – rounds gilt nur für Teilsequenzen' });
          st.rounds = null;
        }
        if (st.side && m.side === 'bi') { fixes.push({ step: n, kind: 'korrigiert', text: m.name + ': side ' + st.side + ' entfernt – beidseitige Bewegung' }); st.side = null; }
        if (st.side && m.side === 'alt') { fixes.push({ step: n, kind: 'korrigiert', text: m.name + ': side ' + st.side + ' entfernt – Seiten im Wechsel, Dosis gilt je Seite' }); st.side = null; }
        if (st.restAfter && mn.format !== 'M') { fixes.push({ step: n, kind: 'korrigiert', text: m.name + ': Pause entfernt – Erholung nur bei Daily Moves' }); st.restAfter = false; }
        if (st.side && !['R', 'L'].includes(st.side)) { fixes.push({ step: n, kind: 'mehrdeutig', text: m.name + ': side „' + st.side + '“ unbekannt, verworfen' }); st.side = null; }
      } else {
        if (st.dose != null) { fixes.push({ step: n, kind: st.rounds == null && st.dose >= 1 && st.dose <= 3 && Number.isInteger(st.dose) ? 'mehrdeutig' : 'korrigiert', text: e.name + ': dose ' + st.dose + ' bei Teilsequenz verworfen – Schrittdosen sind festgelegt, Wiederholung nur über rounds' }); st.dose = null; }
        if (st.rounds != null && (st.rounds < 1 || st.rounds > 3 || !Number.isInteger(st.rounds))) { fixes.push({ step: n, kind: 'korrigiert', text: e.name + ': rounds ' + st.rounds + ' auf ' + Math.max(1, Math.min(3, Math.round(st.rounds))) + ' begrenzt (1–3)' }); st.rounds = Math.max(1, Math.min(3, Math.round(st.rounds))); }
        if (st.side && !e.mirrorable) { fixes.push({ step: n, kind: 'korrigiert', text: e.name + ': side entfernt – Teilsequenz nicht spiegelbar' }); st.side = null; }
      }
      out.push(st);
    });
    return { steps: out, fixes };
  }
  // KI-Schritte → Bewegungsschritte. Teilsequenzen werden aufgelöst, bei side L gespiegelt.
  function expand(steps, mn, review) {
    const by = {}; mn.entries.forEach(e => { by[e.code] = e; });
    const items = [], log = [], origin = [];
    (steps || []).forEach((st, k) => {
      const e = by[(st.code || '').trim()];
      if (!e) { log.push({ type: 'entfernt', step: k + 1, text: 'Code „' + st.code + '“ nicht im Menü, Schritt entfernt' }); return; }
      if (e.kind === 'seq') {
        const own = (e.items.find(x => x.side) || {}).side;
        const its = e.mirrorable && (st.side === 'R' || st.side === 'L') && own && own !== st.side ? mirror(e.items) : e.items.map(x => ({ ...x }));
        let rounds = Math.max(1, Math.min(3, Math.round(st.rounds || 1)));
        if (rounds > 1) { const rp = repeatable(e, { format: mn.format }, review); if (!rp.ok) { log.push({ type: 'wiederholung', step: k + 1, text: e.code + ' ' + rounds + '× angefordert, nur 1× übernommen: ' + rp.why }); rounds = 1; } }
        for (let rr = 0; rr < rounds; rr++) its.forEach((x, j) => { items.push({ ...x, seq: e.code + (rounds > 1 ? '/' + (rr + 1) : ''), ...(j === 0 && rr === 0 && st.fn ? { fn: st.fn } : {}), ...(st.restAfter && rr === rounds - 1 && j === its.length - 1 ? { restAfter: true } : {}) }); origin.push({ code: e.code, step: k + 1, part: j + 1, round: rr + 1 }); });
        return;
      }
      const it = { ...e.items[0] };
      const m = L.effItem(it, review);
      if (m.side !== 'bi') { if (st.side === 'R' || st.side === 'L') it.side = st.side; }
      if (typeof st.dose === 'number') it.dose = st.dose; if (st.breaths) it.breaths = st.breaths; if (st.phase) it.phase = st.phase; if (st.fn) it.fn = st.fn; if (st.restAfter) it.restAfter = true;
      items.push(it); origin.push({ code: e.code, step: k + 1 });
    });
    return { items, log, origin };
  }
  // Seitenbilanz: Schritte je Seite zählen (je Bewegung)
  function sideBalance(items) { const c = {}; items.forEach(it => { if (!it.side) return; const k = sig(it); c[k] = c[k] || { R: 0, L: 0 }; c[k][it.side]++; }); return Object.entries(c).filter(([, x]) => x.R !== x.L).map(([k, x]) => ({ key: k, ...x })); }
  // Technische Reparatur, die die Leitidee erhält: nur Einfügen eines Verbindungsglieds oder Spiegeln eines Seitenblocks.
  // Höchstens maxRepairs Eingriffe; mehr braucht eine Überarbeitung durch die KI (dokumentiert, nicht still).
  function repair(items, opt, review, mn, ctx = {}) {
    const max = ctx.maxRepairs || 2, log = [];
    let list = items.map(x => ({ ...x }));
    const bridges = (mn ? mn.entries.filter(e => e.kind === 'move' && e.entry.pos === e.exit.pos) : []).map(e => e.items[0]).concat(HUBS.map(id => ({ id })));
    for (let guard = 0; guard < 6 && log.length < max; guard++) {
      const ev = evaluate(list, opt, review, ctx);
      const tr = ev.hard.find(h => ['zustand', 'uebergang-umstaendlich'].includes(h.rule));
      if (!tr) break;
      const i = tr.i; if (i < 1) break;
      const a = list.slice(0, i), b = list.slice(i);
      let done = false;
      for (const br of bridges) {
        if (tierOf(br, review).tier === 'C') continue;
        const brm = L.effItem(br, review); if (opt.format && !(brm.fmt || []).includes(opt.format)) continue;
        if (L.normReq(opt) && L.excluded(brm, { ...rq(opt) }).length) continue;
        const c1 = compat(a, [br], opt, review), c2 = compat([br], b, opt, review);
        if (c1.ok && c2.ok) { const prev = L.effItem(a[a.length - 1], review), next = L.effItem(b[0], review);
          list = a.concat([{ ...br, fn: 'Verbindung', repair: true }], b);
          log.push({ type: 'verbindung', step: i, text: brm.name + ' zwischen ' + prev.name + ' und ' + next.name + ' eingefügt (' + tr.text + ')' }); done = true; break; }
      }
      if (!done) { log.push({ type: 'offen', step: i, text: 'Keine ideeerhaltende Verbindung gefunden: ' + tr.text }); break; }
    }
    if (!ctx.oneSided && log.length < max) {
      const bal = sideBalance(list);
      if (bal.length) {
        // zusammenhängenden einseitigen Block am Ende spiegeln, wenn die Gegenseite fehlt
        let j = list.length; while (j > 0 && list[j - 1].side) j--;
        const block = list.slice(j);
        if (block.length && block.every(x => x.side === block[0].side)) {
          const mir = mirror(block).map(x => ({ ...x, repair: true }));
          const c = compat(block, mir, opt, review);
          const sw = c.ok ? [] : switchOptions(block, mir, opt, review).filter(x => x.type === 'mitte').slice(0, 1);
          if (c.ok || sw.length) { list = list.concat(sw.length ? sw[0].insert.map(x => ({ ...x, fn: 'Verbindung', repair: true })) : [], mir);
            log.push({ type: 'spiegelung', step: j + 1, text: 'Seitenblock (' + block.length + ' Schritte) für die Gegenseite gespiegelt' + (sw.length ? ', Wechsel ' + sw[0].text : ' im Fluss') }); }
          else log.push({ type: 'offen', step: j + 1, text: 'Gegenseite fehlt, Spiegelung nicht anschlussfähig' });
        } else log.push({ type: 'offen', step: null, text: 'Seiten unausgeglichen: ' + bal.map(x => x.key + ' R' + x.R + '/L' + x.L).join(', ') });
      }
    }
    return { items: list, log, evaluation: evaluate(list, opt, review, ctx) };
  }
  // Dosis an die Trainingsdauer anpassen, ohne Bewegungen zu entfernen (Leitidee bleibt)
  // Jede Dosisänderung wird mit Ausgangswert, Endwert, Einheit und Grund dokumentiert.
  function fitDoses(items, opt, review) {
    const fmt = opt.format || 'S', changes = [];
    const unit = (d) => d && d.t === 'w' ? 'Wdh.' : 'Sek.';
    const pre = items.map((it, i) => {
      const m = L.effItem(it, review); if (!m || it.breaths) return it;
      const d = L.doseFor(m, fmt, opt); if (!d) return it;
      if (m.repLock) { // Wiederholungen ohne bestätigten Rückweg gesperrt: genau eine Ausführung
        if (d.t === 'w' && it.dose !== 1) { changes.push({ step: i + 1, name: m.name, from: it.dose, to: 1, unit: 'Wdh.', reason: 'Wiederholungen gesperrt (Rückweg nicht bestätigt): eine Ausführung' }); return { ...it, dose: 1, once: true }; }
        return { ...it, once: true };
      }
      return it;
    });
    const nat = pre.map((it, i) => { const m = L.effItem(it, review); const d = m && !it.breaths && L.doseFor(m, fmt, opt); if (!d || it.dose == null || it.once && d.t === 'w') return it;
      const n = L.naturalDose(d, it.dose); if (n !== it.dose) changes.push({ step: i + 1, name: m.name, from: it.dose, to: n, unit: unit(d), reason: it.dose < d.min || it.dose > d.max ? 'außerhalb des Dosisbereichs ' + d.min + '–' + d.max + ' ' + unit(d) : 'auf natürliche Stufe gerundet' });
      return { ...it, dose: n }; });
    const tm0 = timing(nat, opt);
    const f = L.fitToTarget(nat, { ...opt, minMoves: nat.length, targetSec: opt.targetSec ? Math.max(10, opt.targetSec - tm0.restSec) : opt.targetSec }, review);
    const out = f.items.map((x, i) => ({ ...nat[i], ...x }));
    out.forEach((it, i) => { const before = nat[i]; if (it.dose !== before.dose && !(before.dose == null && it.dose != null && false)) { const m = L.effItem(it, review); const d = L.doseFor(m, fmt, opt);
      changes.push({ step: i + 1, name: m.name + (it.side ? ' (' + (it.side === 'R' ? 'rechts' : 'links') + ')' : ''), from: before.dose, to: it.dose, unit: unit(d), reason: before.dose == null ? 'keine Dosis angegeben, Standardwert' : 'an die Zieldauer angepasst (' + (opt.targetSec || '–') + ' Sek.' + (tm0.restSec ? ', davon ' + tm0.restSec + ' Sek. Erholung' : '') + ')' }); } });
    return { items: out, notes: f.notes, changes };
  }
  // Widersprüche zwischen Wunschtext und gewählten Vorgaben erkennen (wird angezeigt, nicht still ignoriert)
  const TIME_WORDS = { morgen: /morgen|aufsteh|nach der nacht|der nacht\b|wach werden/i, abend: /abend|feierabend|vor dem schlafen|nach acht stunden|nach der arbeit|schreibtisch|büro/i };
  function briefConflicts(p) {
    const w = (p.wish || '').trim(); const out = []; if (!w) return out;
    const sit = (p.situation || '').toLowerCase();
    const sitTime = TIME_WORDS.morgen.test(sit) ? 'morgen' : TIME_WORDS.abend.test(sit) ? 'abend' : null;
    const wishTime = TIME_WORDS.morgen.test(w) && !TIME_WORDS.abend.test(w) ? 'morgen' : TIME_WORDS.abend.test(w) && !TIME_WORDS.morgen.test(w) ? 'abend' : null;
    if (sitTime && wishTime && sitTime !== wishTime) out.push('Wunsch spricht von ' + (wishTime === 'morgen' ? 'Morgen/Aufstehen' : 'Abend/Arbeitstag') + ', gewählte Situation ist „' + p.situation + '“');
    const fmtWords = { F: /mini ?flow/i, M: /daily moves|eigenständige übungen/i, S: /daily stretch|dehn/i };
    Object.entries(fmtWords).forEach(([f, re]) => { if (f !== p.format && re.test(w)) out.push('Wunsch beschreibt ein anderes Format (' + ({ F: 'Mini Flow', M: 'Daily Moves', S: 'Daily Stretch' })[f] + ') als gewählt'); });
    if (p.format === 'S' && /dynamisch|schwung|power/i.test(w)) out.push('Wunsch verlangt Dynamik, Daily Stretch ist ruhig (keine künstliche Dynamik)');
    if (p.format === 'F' && /eigenständige übungen|einzelne übungen/i.test(w)) out.push('Wunsch verlangt eigenständige Übungen, Mini Flow ist ein durchgehender Fluss');
    const dm = w.match(/(\d+)\s*(min|minuten|sek|sekunden)/i);
    if (dm) { const sec = +dm[1] * (/min/i.test(dm[2]) ? 60 : 1); const tgt = p.format === 'F' ? p.videoSec : p.exerciseSec; if (tgt && Math.abs(sec - tgt) / tgt > 0.2) out.push('Wunsch nennt ' + dm[0] + ', gewählt sind ' + tgt + ' Sek.'); }
    return out;
  }
  // Formatbereiche (Trainingsdauer) und Videodauer für Daily Moves/Stretch
  const RANGE = { F: [30, 120], M: [120, 600], S: [180, 900], video: [15, 60] };
  const clampDur = (fmt, sec) => { const [lo, hi] = RANGE[fmt]; return Math.max(lo, Math.min(hi, Math.round(+sec || lo))); };
  // ---------- PR 3: Review der tatsächlichen Sequenz, Sprache, Auswahl ----------
  const CRITERIA = {
    F: ['Tragende Bausteine und Bewegungsmotiv in der Sequenz erkennbar', 'Sichtbares choreografisches Motiv', 'Organische Bewegungsverbindungen', 'Entwicklung der Leitidee in der tatsächlichen Bewegung', 'Kreative Eigenständigkeit', 'Sinnvolle Wiederholung und Variation', 'Bewegungsqualität unabhängig vom Text', 'Realistische Ausführung in der Dauer'],
    M: ['Ordnungsprinzip nachvollziehbar', 'Konkreter Alltagsnutzen', 'Auswahl und Reihenfolge der Übungen', 'Angemessene Dosierung', 'Praktikable Positionswechsel', 'Keine unnötige Redundanz', 'Verständliche, kontrollierte Ausführung'],
    S: ['Ordnungsprinzip nachvollziehbar', 'Passung zu Situation und Körperbereich', 'Verteilung der Haltezeiten', 'Nachvollziehbare Reihenfolge', 'Angemessene Belastung', 'Unkomplizierte Positionswechsel', 'Keine erzwungene Choreografie'],
  };
  // Sprachprüfung mit Kontext:
  // – Ausführung: „unkontrolliert“, „wackelig“, „Chaos“ nur, wenn der Satz eine Bewegungsausführung beschreibt (nicht metaphorisch, nicht verneint)
  // – Wirkung: unbelegte physiologische Wirkungen und Heilversprechen, außer verneint
  const EXEC_RE = /unkontrolliert|wackel\w*|chaotisch|chaos/gi;
  const CLAIM_RE = /dekompri\w*|entgift\w*|faszien (lösen|löst|gelöst)|schlacken|heilt\b|heilung|heilsam|lymph\w*/gi;
  const MOVE_CTX = /beweg|ausführ|übung|squat|knie|hüfte|becken|arm|bein|schritt|wiederhol|schüttel|pendel|welle|wirbel|rotation|drehung|stand|hocke|boden|lunge|dog|plank|dosis|tempo|rhythm|impuls|form\b|greifen/i;
  const NEG = /\b(nicht|kein\w*|ohne|nie|statt)\s+(\S+\s+){0,2}$/i;
  function languageCheck(texts) {
    const found = [];
    (texts || []).forEach(([where, t]) => { if (!t) return;
      String(t).split(/(?<=[.!?;:–])\s+/).forEach(sent => {
        const hits = [];
        const scan = (re, needCtx) => { let m; re.lastIndex = 0; while ((m = re.exec(sent))) { if (NEG.test(sent.slice(Math.max(0, m.index - 30), m.index))) continue; if (needCtx && !MOVE_CTX.test(sent)) continue; hits.push(m[0].toLowerCase()); } };
        scan(EXEC_RE, true); scan(CLAIM_RE, false);
        if (hits.length) found.push(where + ': ' + [...new Set(hits)].join(', ') + ' – „' + sent.trim().slice(0, 140) + '“');
      }); });
    return found;
  }
  // Dosis in Worten (mit Einheit, einmalige Ausführung, Atemphase)
  function doseWords(it, m, fmt) {
    if (it.phase) return [].concat(it.phase).map(p => p === 'ein' ? 'Einatmen' : 'Ausatmen').join(', ');
    if (it.breaths) return it.breaths + ' Atemzüge';
    const d = L.doseFor(m, fmt) || {};
    if (it.once) return '1× (eine Ausführung' + (d.t === 's' && it.dose ? ', ca. ' + it.dose + ' Sek.' : '') + ')';
    if (!d.t) return '–';
    const val = it.dose != null ? it.dose : null, u = d.t === 'w' ? ' Wdh.' : ' Sek.';
    const per = it.side ? (it.side === 'R' ? ' rechts' : ' links') : m.side === 'alt' ? ' je Seite (im Wechsel, beide Seiten in diesem Schritt)' : m.side === 'js' ? ' je Seite (beide Seiten in diesem Schritt)' : m.count === 'Zyklen' ? ' Zyklen (hin und zurück = 1)' : m.count === 'gesamt' && d.t === 'w' ? ' insgesamt' : '';
    return (val != null ? val : d.min + '–' + d.max) + u + per;
  }
  // Faktische Darstellung der tatsächlichen Sequenz für das Review
  function reviewText(items, ev, opt, review) {
    const fmt = opt.format || 'F', v = ev.v, q = ev.quality;
    const lines = [];
    items.forEach((it, i) => { const m = L.effItem(it, review); if (!m) return;
      if (i > 0) { const t = v.trans[i - 1] || {}; if ((t.steps || []).length || t.sideSwitch) lines.push('   ↳ ' + (t.sideSwitch ? 'Seitenwechsel; ' : '') + ((t.steps || []).map(x => x.text).join(', dann ') || 'direkt')); }
      const k = q.kinds[i] === 'dyn' ? 'Bewegung' : q.kinds[i] === 'passage' ? 'Durchgang' : 'gehalten';
      lines.push((i + 1) + '. ' + m.name + (it.side ? ' (' + (it.side === 'R' ? 'rechts' : 'links') + ')' : '') + ' – ' + doseWords(it, m, fmt) + ' – ' + k + ' – danach ' + stName(m.endState || m.state, L.endPos(m)) + (it.note ? ' – Hinweis: ' + it.note : '') + (it.repair ? ' – von der App eingefügt' : '')); });
    const time = 'Trainingsdauer ' + Math.round(q.trainSec) + ' Sek. (Übungszeit ' + Math.round(q.exerciseSec) + (q.restSec ? ' + Erholung ' + q.restSec : '') + '; Ziel ' + (opt.targetSec || '–') + ', Korridor ±' + Math.round((RULES[fmt] || RULES.F).corridor * 100) + ' %)';
    const metrics = fmt === 'F'
      ? time + ', dynamischer Anteil ' + Math.round(q.dynShare * 100) + ' %, gehalten ' + q.holds + ' (max. ' + q.maxHoldRun + ' am Stück), Familien ' + q.families + ', Motive ' + (q.motifs.join(', ') || '–') + ', Ebenen ' + q.planes.join(' → ') + ', Positionsschritte ' + q.posChanges + ', Nähe zur Referenz ' + Math.round(q.originality.share * 100) + ' %'
      : time + ', Übungen ' + q.exercises + ' (rechts/links derselben Übung zählt als eine), Ebenen ' + q.planes.join(' → ') + ', Positionsschritte ' + q.posChanges;
    // Nur Hinweise, die für das Format gelten (keine Dynamik-Richtwerte für Daily Moves/Stretch)
    const notes = ev.hard.map(h => 'harte Regel: ' + h.text).concat(ev.flags.filter(f => fmt === 'F' || !['dynShare', 'holds', 'motiv', 'eigenstaendigkeit'].includes(f.metric)).map(f => 'Richtwert: ' + f.text)).join('; ');
    return { sequence: lines.join('\n'), metrics, notes, criteria: CRITERIA[fmt].join('; ') };
  }
  // Vorgabenverletzungen (objektiv): Zeitkorridor, Seitenbilanz, Format (aus der Bewertung)
  function violations(ev) {
    const v = [];
    ev.flags.filter(f => f.metric === 'zeit').forEach(f => v.push('Zeitkorridor: ' + f.text));
    ev.hard.forEach(h => v.push('harte Regel: ' + h.text));
    return v;
  }
  // Note aus den Kriterien (Mittelwert, eine Nachkommastelle) – stabiler als eine einzelne Gesamtnote
  const reviewScore = (rv) => { const c = ((rv || {}).criteria || []).map(x => +x.score).filter(x => x >= 1 && x <= 5); return c.length ? Math.round(c.reduce((a, b) => a + b, 0) / c.length * 10) / 10 : (rv && rv.overall) || 0; };
  // Einstufung des Ergebnisses: technisch gültig heißt nicht veröffentlichungsreif
  function readiness(valid, viol, rv) {
    if (!valid) return { level: 'ungültig', text: 'Technisch ungültig' };
    const sc = reviewScore(rv), high = ((rv || {}).weaknesses || []).filter(w => w.severity === 'hoch' && !w.dropped).length;
    if (viol.length) return { level: 'vorgaben', text: 'Technisch gültig, verletzt Vorgaben: ' + viol.join('; ') };
    if (!rv) return { level: 'ungeprüft', text: 'Technisch gültig, ohne Review' };
    if (sc >= 4 && !high) return { level: 'überzeugend', text: 'Überzeugend (' + sc + ')' };
    if (sc >= 3 && !high) return { level: 'brauchbar', text: 'Brauchbar mit Schwächen (' + sc + ')' };
    return { level: 'schwach', text: 'Erhebliche Schwächen (' + sc + ') – nicht veröffentlichungsreif' };
  }
  // Auswahl Original vs. Revision, getrennt nach (1) technischer Gültigkeit, (2) Einhaltung der Vorgaben, (3) kreativer Qualität.
  // Eine ungültige Revision ersetzt nie ein gültiges Original; eine Revision mit neuer Vorgabenverletzung ersetzt kein passendes Original;
  // eine bessere Note zählt nur ab einem deutlichen Abstand (≥ 0,5).
  const MARGIN = 0.5;
  function pickBetter(orig, rev) {
    if (!rev) return { pick: 'original', why: 'keine Revision' };
    if (orig.valid && !rev.valid) return { pick: 'original', why: 'Revision technisch ungültig, gültiges Original bleibt' };
    if (!orig.valid && rev.valid) return { pick: 'revision', why: 'Original technisch ungültig, Revision gültig' };
    if (!orig.valid && !rev.valid) return rev.hard < orig.hard ? { pick: 'revision', why: 'beide ungültig, Revision mit weniger harten Verstößen' } : { pick: 'original', why: 'beide ungültig, Original nicht schlechter' };
    const vo = (orig.violations || []).length, vr = (rev.violations || []).length;
    if (vr > vo) return { pick: 'original', why: 'Revision verletzt Vorgaben, die das Original einhält (' + rev.violations.join('; ') + ')' };
    if (vr < vo) return { pick: 'revision', why: 'Revision hält Vorgaben ein, die das Original verletzt (' + orig.violations.join('; ') + ')' };
    const so = orig.score || 0, sr = rev.score || 0;
    if (rev.score == null) return { pick: 'original', why: 'Revision ohne Review' };
    if (orig.motifUnchanged) return { pick: 'original', why: 'Leitidee war ungeeignet, Revision ändert das Bewegungsmotiv nicht' };
    if (sr >= so + MARGIN) return { pick: 'revision', why: 'Revision deutlich besser bewertet (' + sr + ' statt ' + so + ')' };
    // objektiv nachweisbar besser (weniger offene Richtwerte, weniger schwere Schwächen, näher an der Zielzeit) ohne Nachteil und ohne schlechtere Note
    const ob = ['flags', 'high', 'dev'].map(k => [k, (orig[k] || 0), (rev[k] || 0)]);
    const better = ob.filter(([, o, r]) => r < o - 1e-9), worse = ob.filter(([, o, r]) => r > o + 1e-9);
    if (sr >= so && better.length && !worse.length) return { pick: 'revision', why: 'Revision objektiv besser (' + better.map(([k, o, r]) => ({ flags: 'offene Richtwerte', high: 'schwere Schwächen', dev: 'Abweichung von der Zielzeit' })[k] + ' ' + (k === 'dev' ? Math.round(o * 100) + ' → ' + Math.round(r * 100) + ' %' : o + ' → ' + r)).join(', ') + ') ohne Nachteil, Note ' + sr + ' statt ' + so };
    return { pick: 'original', why: sr > so ? 'Revision nur geringfügig besser (' + sr + ' statt ' + so + '), Original bleibt' : 'Original gleich gut oder besser bewertet (' + so + ' gegenüber ' + sr + ')' };
  }
  // Review-Kritik, die der Formatlogik widerspricht, wird verworfen (dokumentiert), statt eine Revision auszulösen
  const OFF_FORMAT = { S: /(mehr|zu wenig|fehlende|geringe[rn]?) dynami|dynamischer anteil|zu viele (halte|gehalten)|gehaltene einheiten|zu viele statische|choreograf/i, M: /choreograf|motiv (fehlt|nicht sichtbar)|kein (fluss|flow)|flow fehlt/i, F: null };
  // Erfundene Grenzwerte („Format-Maximum von 10“, „maximal zulässig“) gibt es in keinem Format
  const INVENTED = /format-?(maximum|minimum|grenze)|maximum von \d|minimum von \d|maximal zulässig|mindestens \d+ ?% dynami/i;
  function screenWeaknesses(rv, fmt) {
    const re = OFF_FORMAT[fmt];
    (rv.weaknesses || []).forEach(w => { const t = (w.issue || '') + ' ' + (w.fix || '');
      if (INVENTED.test(t)) w.dropped = 'beruht auf einer erfundenen Formatregel';
      else if (re && re.test(t)) w.dropped = 'widerspricht der Formatlogik ' + ({ M: 'Daily Moves', S: 'Daily Stretch' })[fmt]; });
    return rv;
  }
  // Erholung (nur Daily Moves): nur mit markierten Pausen; restSec ohne Pause ist mehrdeutig (z. B. Gesamtzeit) und wird nicht eingerechnet
  function restDecision(restAsked, items, fmt) {
    const fixes = []; let restSec = clampRest(restAsked);
    if (fmt !== 'M') return { restSec: 0, fixes: restAsked ? [{ step: null, kind: 'korrigiert', text: 'restSec entfernt – Erholung nur bei Daily Moves' }] : [] };
    if (restAsked != null && +restAsked > 0 && !items.some(x => x.restAfter)) { fixes.push({ step: null, kind: 'mehrdeutig', text: 'restSec ' + restAsked + ' ohne markierte Pause (restAfter) – nicht eindeutig (Gesamt- oder Einzelpause?), keine Erholung eingerechnet' }); restSec = 0; }
    else if (restAsked != null && +restAsked !== restSec) fixes.push({ step: null, kind: 'korrigiert', text: 'restSec ' + restAsked + ' auf ' + restSec + ' Sek. je Pause begrenzt (0–20, keine Gesamtzeit)' });
    return { restSec, fixes };
  }
  // Revision nur, wenn sie sinnvoll ist: Entwurf nicht tragfähig UND eine konkret korrigierbare schwere Schwäche, oder Leitidee/Sequenz grundsätzlich ungeeignet
  function revisionNeed(rv) {
    const ws = (rv.weaknesses || []).filter(w => !w.dropped);
    if (rv.assessment === 'ungeeignet') return rv.motifChangeable === false ? { revise: false, why: 'Leitidee ungeeignet, aber kein alternatives Bewegungsmaterial für ein neues Motiv' } : { revise: true, newMotif: true, why: 'Leitidee oder Sequenz grundsätzlich ungeeignet – Revision mit neuem Bewegungsmotiv' };
    if (rv.assessment === 'tragfähig') return { revise: false, why: 'Entwurf tragfähig' };
    const fix = ws.filter(w => w.severity === 'hoch' && w.correctable !== false);
    if (fix.length) return { revise: true, why: fix.length + ' konkret korrigierbare schwere Schwäche(n)' };
    return { revise: false, why: ws.length ? 'nur mittlere oder geringe Kritik' : 'keine verbleibende Kritik' };
  }
  // Häufigkeit der Bewegungen in den letzten Läufen (für den weichen Ausgleich im Menü)
  function usageFrom(runs, n) { const u = {}; (runs || []).slice(0, n || 10).forEach(r => ((r.result || {}).items || []).forEach(it => { u[it.id] = (u[it.id] || 0) + 1; })); return u; }
  // Übersicht der Stufen für die Prüfansicht
  function tierSummary(review) {
    const out = { A: [], B: [], C: [] };
    L.MOVES.forEach(m => {
      const its = (m.variants || []).length ? m.variants.map(v => ({ id: m.id, variant: v.key })).concat(m.variantRequired ? [] : [{ id: m.id }]) : [{ id: m.id }];
      its.forEach(it => { const t = tierOf(it, review); out[t.tier].push({ key: it.variant ? it.id + '#' + it.variant : it.id, name: t.m ? t.m.name : it.id, reasons: t.reasons, flags: t.flags }); });
    });
    return out;
  }
  return { timeMiss, REGIONS, regionsOf, coverage, blockSec, timeFit, restDecision, catalog, catalogText, QUAL, timing, planVideo, clampRest, exerciseGroups, normalizeSteps, violations, reviewScore, readiness, screenWeaknesses, revisionNeed, repeatable, CRITERIA, languageCheck, doseWords, reviewText, pickBetter, usageFrom, seqText, briefConflicts, RANGE, clampDur, space, spaceText, menu, menuText, expand, repair, fitDoses, sideBalance, PLANES, sideImpact, tierOf, comboTier, blocks, compat, next, mirror, switchOptions, HUBS, RULES, evaluate, originality, tierSummary, isDynamic, plane, hasAppSource };
})();
if (typeof module !== 'undefined') module.exports = LABE;
