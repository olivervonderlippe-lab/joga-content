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
    v.items.forEach(it => { const t = tierOf(it, review); if (t.tier === 'C') C.push(((t.m || {}).name || it.id) + ': ' + t.reasons[0]); });
    if (C.length) return { tier: 'C', reasons: C, v };
    if (v.comboReview === 'frei') return { tier: 'A', reasons: ['Ablauf fachlich freigegeben'], v };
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
        const v = L.validate(sub, { format: opt.format || 'F', realtime: true, level: 3, oneSide: sides.size === 1 }, review);
        if (v.issues.some(x => x.status === 'nicht zulässig')) return;
        const first = L.effItem(sub[0], review), last = L.effItem(sub[sub.length - 1], review);
        out.push({ kind: 'seq', key: c.id + (a === 0 && b === n ? '' : '[' + (a + 1) + '–' + b + ']'), combo: c.id, name: c.name + (a === 0 && b === n ? '' : ' (Schritte ' + (a + 1) + '–' + b + ')'),
          tier: ct.tier, items: sub, entry: { pos: first.pos, state: first.state || first.pos }, exit: { pos: L.endPos(last), state: last.endState || last.state || last.pos },
          sec: v.exerciseSec, dynamic: true, sided: sides.size > 0, mirrorable: sides.size === 1, motifs: c.principles || [], family: c.family, whole: a === 0 && b === n });
      });
    });
    return out;
  }
  function blocks(opt, review, libReview) {
    const k = JSON.stringify([opt.format, opt.level, opt.excl || null]);
    if (!review && !libReview && BCACHE.has(k)) return BCACHE.get(k);
    const r = { moves: moveBlocks(opt, review), seqs: seqBlocks(opt, review, libReview) };
    if (!review && !libReview) BCACHE.set(k, r);
    return r;
  }

  // ---------- Anschluss ----------
  // Prüft den Übergang vom Ende eines Bausteins zum Anfang des nächsten mit der Validierung des Kerns.
  function compat(aItems, bItems, opt, review) {
    const a = aItems[aItems.length - 1], b = bItems[0];
    const v = L.validate([a, b], { format: opt.format || 'F', realtime: true, level: 3, oneSide: true }, review);
    const t = v.trans[0] || {};
    const qs = (t.steps || []).map(s => s.q || 2);
    const awkward = qs.some(q => q === 3);
    const blocked = !t.route || v.issues.some(x => x.i === 1 && x.status === 'nicht zulässig' && x.cat === 'uebergang' && !/Belastung/.test(x.text));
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
      const a = compat(fromItems, [{ id }], opt, review), b = compat([{ id }], toItems, opt, review); if (!a.ok || !b.ok) return;
      const seq = [fromItems[fromItems.length - 1], { id }, toItems[0]];
      const v = L.validate(seq, { format: opt.format || 'F', realtime: true, level: 3, oneSide: true }, review);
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

  // ---------- Bewertung einer Folge ----------
  // hard: verletzt eine harte Regel → Folge ist nicht gültig. flags: Abweichung von einem Richtwert, begründbar über ctx.justify[metric].
  function evaluate(items, opt, review, ctx = {}) {
    const fmt = opt.format || 'F', R = RULES[fmt] || RULES.F;
    const v = L.validate(items, { realtime: fmt === 'F', level: 3, ...opt, format: fmt }, review);
    const hard = []; const H = (rule, i, text) => hard.push({ rule, i, text });
    const ms = items.map(it => L.effItem(it, review));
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
    const rest = fmt === 'M' ? (opt.restSec || 0) * Math.max(0, items.length - 1) : 0;
    const trainSec = v.exerciseSec + rest;
    const target = opt.targetSec || null; const dev = target ? (trainSec - target) / target : null;
    const orig = originality(items);
    const quality = { dynShare: dynSec / total, holds, passages: kinds.filter(k => k === 'passage').length, kinds, maxHoldRun, motifs: [...motifs], motifDensity: motifs.size / Math.max(1, total / 30), families: fams.size, posChanges, posChangesPerMin: posChanges / (total / 60),
      rhythm, planes, trainSec, videoSec: v.videoSec, restSec: rest, target, dev, originality: orig };
    const flags = []; const F = (metric, text) => flags.push({ metric, text, justified: ctx.justify && ctx.justify[metric] ? ctx.justify[metric] : null });
    if (R.dynShare && quality.dynShare < R.dynShare) F('dynShare', 'Dynamischer Zeitanteil ' + Math.round(quality.dynShare * 100) + ' % inkl. Übergänge und verbindende Durchgangspositionen (Richtwert ≥ ' + R.dynShare * 100 + ' %)');
    if (R.maxDynShare && quality.dynShare > R.maxDynShare) F('dynShare', 'Viel Dynamik für Daily Stretch (' + Math.round(quality.dynShare * 100) + ' %): keine künstliche Dynamisierung');
    if (R.maxHoldRun && maxHoldRun > R.maxHoldRun) F('holds', maxHoldRun + ' statische Haltungen hintereinander (Richtwert ≤ ' + R.maxHoldRun + ')');
    if (target && Math.abs(dev) > R.corridor) F('zeit', 'Dauer ' + Math.round(trainSec) + ' Sek., Ziel ' + target + ' Sek. (' + (dev > 0 ? '+' : '') + Math.round(dev * 100) + ' %, Korridor ±' + R.corridor * 100 + ' %)');
    if (!ctx.referenceVariation && (orig.share > 0.5 || orig.run >= 5)) F('eigenstaendigkeit', 'Nahe an „' + orig.name + '“: ' + Math.round(orig.share * 100) + ' % gemeinsame Folge, längste gleiche Strecke ' + orig.run + ' Schritte – nicht als Neuentwicklung ausgeben');
    if (fmt === 'F' && !motifs.size) F('motiv', 'Kein erkennbares Bewegungsmotiv in den Daten (Leitidee prüfen)');
    return { valid: hard.length === 0, hard, flags, quality, v, tiers: items.map(it => tierOf(it, review).tier) };
  }

  // Übersicht der Stufen für die Prüfansicht
  function tierSummary(review) {
    const out = { A: [], B: [], C: [] };
    L.MOVES.forEach(m => {
      const its = (m.variants || []).length ? m.variants.map(v => ({ id: m.id, variant: v.key })).concat(m.variantRequired ? [] : [{ id: m.id }]) : [{ id: m.id }];
      its.forEach(it => { const t = tierOf(it, review); out[t.tier].push({ key: it.variant ? it.id + '#' + it.variant : it.id, name: t.m ? t.m.name : it.id, reasons: t.reasons, flags: t.flags }); });
    });
    return out;
  }
  return { sideImpact, tierOf, comboTier, blocks, compat, next, mirror, switchOptions, HUBS, RULES, evaluate, originality, tierSummary, isDynamic, plane, hasAppSource };
})();
if (typeof module !== 'undefined') module.exports = LABE;
