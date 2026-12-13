/* JOGA LAB – Content Engine PR 2: Creative Development.
   Aus einer ausgewählten Creative-Core-Idee entsteht eine Ausarbeitung mit acht Bereichen und zwei Produktionsvarianten
   (MINIMAL, ENHANCED), versioniert im bestehenden Konzeptsatz (labConcepts[].devs). Ohne Oberfläche und ohne Netzwerkzugriff:
   KI-Aufrufe, Speichern, Serverbestätigung und Uhr kommen als Abhängigkeiten (deps) herein.
   Generierungs- und prüfungsrelevant: Teil der Content-Version CE2-a (scripts/versions.js). Die Movement Engine wird nur gelesen. */
const CD = (() => {
  // ---------- Bereiche, Varianten, Abhängigkeiten ----------
  // Acht fachliche Bereiche: sechs gemeinsame Bereiche einmal, produktionsabhängige Teile (Regie und Kamera, Licht,
  // Produktionsplan) kompakt je Variante. Speicher- und Bearbeitungseinheiten sind diese acht Schlüssel.
  const AREAS = ['concept', 'dramaturgy', 'visual', 'language', 'sound', 'caption', 'minimal', 'enhanced'];
  const SHARED = AREAS.slice(0, 6);
  const AREA_NAME = { concept: 'Kreativkonzept', dramaturgy: 'Dramaturgie', visual: 'Visuelle Gestaltung', language: 'Sprache und Overlays', sound: 'Sound und Musik', caption: 'Caption und Veröffentlichung',
    minimal: 'MINIMAL · Regie, Kamera, Produktionsplan', enhanced: 'ENHANCED · Regie, Kamera, Produktionsplan' };
  const VARIANT_KEY = { MINIMAL: 'minimal', ENHANCED: 'enhanced' };
  // Mögliche Folgeänderungen (Briefing Abschnitt 31); Videodauer, Ziel und Stufe sind Einstellungen im Kreativkonzept bzw. in den Varianten
  const DEPS = { concept: ['dramaturgy', 'visual', 'language', 'sound', 'caption', 'minimal', 'enhanced'], dramaturgy: ['language', 'sound', 'minimal', 'enhanced'], visual: ['minimal', 'enhanced'],
    language: ['sound', 'minimal', 'enhanced'], sound: ['language'], caption: [], minimal: [], enhanced: [] };
  const DEP_NOTE = { concept: 'gemeinsame kreative Aussage betrifft beide Varianten', dramaturgy: 'Verlauf bestimmt Texte, Ton und Einstellungen', visual: 'Licht und Bild betreffen die Varianten', language: 'Voiceover und Texte betreffen Timing, Originalton und Musik', sound: 'Ton betrifft das Sprach-Timing', caption: 'Keywords, Hashtags und CTA liegen in der Caption selbst', minimal: 'nur MINIMAL und ihr Produktionsplan', enhanced: 'nur ENHANCED und ihr Produktionsplan' };
  const EDITORIAL = ['entwurf', 'ausgewählt', 'zurückgestellt', 'freigegeben', 'verworfen'];
  const OP_TYPE = { develop: 'ceDevelop', regen: 'ceDevelop', apply: 'ceDevelop', revision: 'ceDevelop', alternative: 'ceDevelop', family: 'ceDevelop', review: 'ceReview', review2: 'ceReview' };
  const OP_NAME = { develop: 'Ausarbeitung', regen: 'Gezielte Regenerierung', apply: 'Review-Empfehlungen umsetzen', revision: 'Automatische Revision', alternative: 'Kreative Alternative', family: 'Content-Familie', review: 'Creative Review', review2: 'Erneutes Creative Review' };
  const POLLABLE = ['zeit', 'netz', 'start', 'unbekannt'];
  const MAX_VERSIONS = 12; // darüber werden nicht geschützte Zwischenstände verdichtet (geschützte bleiben exakt rekonstruierbar)
  const DEV_PHASE = 'Creative Development';

  // ---------- Hilfen ----------
  const clone = (x) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const stable = (x) => x === undefined ? 'u' : x === null || typeof x !== 'object' ? JSON.stringify(x) : Array.isArray(x) ? '[' + x.map(stable).join(',') + ']' : '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  const hash = (x) => { const s = stable(x); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
  const txt = (x) => x == null ? '' : typeof x === 'string' ? x : typeof x !== 'object' ? String(x) : Array.isArray(x) ? x.map(txt).join(' \n ') : Object.values(x).map(txt).join(' \n ');
  const norm = (s) => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-zäöüß0-9]/g, '');
  const devOf = (rec, devId) => (rec.devs || []).find(d => d.id === devId) || null;
  const verOf = (dev, n) => (dev.versions || []).find(v => v.n === n) || null;
  const isVariant = (v) => v && typeof v === 'object' && !v.skip && Array.isArray(v.shots);

  // ---------- Versionen: nur geänderte Bereiche gespeichert, jede Version exakt rekonstruierbar ----------
  // Jede Version trägt den Prüfwert aller acht Bereiche. full() setzt die Kette zusammen und prüft gegen diese Werte.
  function chainOf(dev, n) { const out = []; let v = verOf(dev, n), guard = 0; while (v && guard++ < 500) { out.unshift(v); v = v.base == null ? null : verOf(dev, v.base); } return out; }
  function full(dev, n) {
    const chain = chainOf(dev, n), tgt = verOf(dev, n);
    if (!tgt) return { ok: false, areas: null, bad: ['Version ' + n + ' fehlt'] };
    if (chain[0].base != null) return { ok: false, areas: null, bad: ['Vorgängerversion ' + chain[0].base + ' fehlt'] };
    const areas = {}; chain.forEach(v => Object.keys(v.areas || {}).forEach(k => { areas[k] = clone(v.areas[k]); }));
    const bad = AREAS.filter(k => (tgt.hashes || {})[k] !== undefined && hash(areas[k]) !== tgt.hashes[k]);
    return { ok: bad.length === 0, areas, bad };
  }
  const versionHash = (v) => hash(AREAS.map(k => (v.hashes || {})[k] || ''));
  // Neue Version aus vollständigen Bereichen: gespeichert wird nur, was sich gegenüber der Basis unterscheidet
  function makeVersion(dev, base, areas, info) {
    const n = Math.max(0, ...(dev.versions || []).map(v => v.n)) + 1;
    const prev = base != null ? full(dev, base).areas || {} : {};
    const hashes = {}; AREAS.forEach(k => { hashes[k] = hash(areas[k]); });
    const changed = AREAS.filter(k => base == null || hash(prev[k]) !== hashes[k]);
    const stored = {}; changed.forEach(k => { stored[k] = clone(areas[k]); });
    return { n, base: base == null ? null : base, created: info.now, by: info.by, op: info.op || null, why: info.why || '', changed, kept: base == null ? [] : AREAS.filter(k => !changed.includes(k)),
      ...(base != null ? { diff: diffSummary(prev, areas, changed) } : {}),
      variants: changed.filter(k => k === 'minimal' || k === 'enhanced').map(k => k.toUpperCase()), areas: stored, hashes, meta: info.meta || {}, tech: null, review: null };
  }
  // Tatsächliche Änderungen, automatisch ermittelt (Abgleich mit der Änderungsnotiz der KI; Korrekturauftrag Abschnitt 12)
  function diffSummary(prev, areas, changed) {
    const out = [];
    changed.forEach(k => { const a = prev[k] || {}, b = areas[k] || {};
      if (k === 'language') { const la = a.lines || [], lb = b.lines || [];
        for (let i = 0; i < Math.max(la.length, lb.length); i++) { const x = la[i], y = lb[i];
          if (x && y && x.text !== y.text) out.push('Sprache, Zeile ' + (i + 1) + ': „' + CE.clip(x.text, 80) + '“ → „' + CE.clip(y.text, 80) + '“');
          else if (!x && y) out.push('Sprache, neue Zeile ' + (i + 1) + ': „' + CE.clip(y.text, 80) + '“'); else if (x && !y) out.push('Sprache, Zeile ' + (i + 1) + ' entfernt: „' + CE.clip(x.text, 80) + '“'); }
        if (hash(a.doseInfo) !== hash(b.doseInfo) || hash(a.doseItems) !== hash(b.doseItems)) out.push('Sprache: Dosierung im Video geändert');
        if (a.mode !== b.mode) out.push('Sprache: Modus ' + (a.mode || '–') + ' → ' + (b.mode || '–'));
        return; }
      if (k === 'caption') { if (a.text !== b.text) out.push('Caption-Text geändert'); if (hash(a.hashtags) !== hash(b.hashtags)) out.push('Hashtags geändert'); if ((a.cta || null) !== (b.cta || null)) out.push('CTA: „' + (a.cta || '–') + '“ → „' + (b.cta || '–') + '“'); return; }
      const keys = [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(x => hash(a[x]) !== hash(b[x]));
      out.push(AREA_NAME[k] + ' geändert' + (keys.length ? ' (' + keys.slice(0, 6).join(', ') + ')' : '')); });
    return out;
  }
  // Grobe Prüfung der Änderungsnotiz: nennt sie Bereiche, die gar nicht geändert wurden?
  const NOTE_AREA = { caption: /caption/i, language: /sprach|zeile|overlay|voiceover|satz\b|schlusssatz/i, dramaturgy: /dramaturg/i, sound: /musik|sound|originalton/i, visual: /licht(stimmung)?|bildgestalt|visuell/i, minimal: /\bminimal\b/i, enhanced: /\benhanced\b/i };
  const noteMismatch = (note, changed) => Object.keys(NOTE_AREA).filter(k => !changed.includes(k) && NOTE_AREA[k].test(note || '') && !new RegExp(NOTE_AREA[k].source + '[^.]{0,40}(unverändert|bleibt|bleiben)', 'i').test(note || ''));
  // Geschützt: erste Ausarbeitung, gewählte, freigegebene, geprüfte, manuell bearbeitete und neueste Version
  function protectedSet(dev) {
    const s = new Set(); const vs = dev.versions || []; if (!vs.length) return s;
    s.add(vs[0].n); s.add(vs[vs.length - 1].n); if (dev.selected != null) s.add(dev.selected);
    const ed = dev.editorial || {}; if (ed.version != null) s.add(ed.version); (ed.history || []).forEach(h => { if (h.version != null && h.status === 'freigegeben') s.add(h.version); });
    vs.forEach(v => { if (v.review || v.by === 'manuell') s.add(v.n); });
    return s;
  }
  // Verdichtung nicht geschützter Zwischenstände. Erst werden alle geschützten Versionen vollständig rekonstruiert, dann neu
  // verkettet und erneut geprüft; schlägt die Prüfung fehl, bleibt alles unverändert (keine beschädigten Referenzketten).
  function prune(dev, force) {
    const vs = dev.versions || [];
    if (!force && vs.length <= MAX_VERSIONS) return { dev, removed: [] };
    const keep = protectedSet(dev), kept = vs.filter(v => keep.has(v.n));
    const fulls = {}; for (const v of kept) { const f = full(dev, v.n); if (!f.ok) return { dev, removed: [], error: 'Version ' + v.n + ' nicht exakt rekonstruierbar: ' + f.bad.join(', ') }; fulls[v.n] = f.areas; }
    let prev = null; const rebuilt = kept.map(v => { const areas = {}; AREAS.forEach(k => { if (!prev || hash(fulls[prev.n][k]) !== v.hashes[k]) areas[k] = clone(fulls[v.n][k]); });
      const nv = { ...clone(v), base: prev ? prev.n : null, areas }; prev = v; return nv; });
    const next = { ...dev, versions: rebuilt };
    for (const v of rebuilt) { const f = full(next, v.n); if (!f.ok) return { dev, removed: [], error: 'Prüfung nach Verdichtung fehlgeschlagen (Version ' + v.n + ')' }; }
    const removed = vs.filter(v => !keep.has(v.n)).map(v => v.n);
    next.pruned = (dev.pruned || []).concat(removed.length ? [{ removed, kept: rebuilt.map(v => v.n) }] : []);
    return { dev: next, removed };
  }

  // ---------- Ausgangsidee übernehmen (SELECT) ----------
  const IDEA_FIELDS = ['key', 'format', 'title', 'principle', 'premise', 'whyWatch', 'goal', 'goal2', 'mechanics', 'narrative', 'tone', 'expression', 'integration', 'movementUse', 'promise', 'dramaturgy', 'visual', 'pattern', 'videoSec', 'effort', 'doInstruction', 'relevance', 'risks'];
  function ideaRef(rec, key) {
    const I = CE.ideaOf(rec, key) || {}; const o = {}; IDEA_FIELDS.forEach(k => { if (I[k] !== undefined) o[k] = clone(I[k]); });
    o.filmic = (I.filmic || []).map(f => f.device + ': ' + f.function); o.opening = I.opening ? I.opening.kind + ': ' + I.opening.description : null;
    o.keyTexts = (I.keyTexts || []).map(k => k.role + ': ' + k.text); return o;
  }
  // Nur Konzepte mit Bewegungssequenz (Weg A) lassen sich in PR 2 ausarbeiten; Weg B folgt mit PR 3
  function canDevelop(rec, state) {
    if (!rec || rec.status !== 'fertig' || !CE.ideaOf(rec)) return { ok: false, why: 'Kein fertiger Konzeptlauf mit ausgewählter Idee' };
    if (!rec.moveRef) return { ok: false, why: 'Die Ausarbeitung braucht eine vorhandene Bewegungssequenz. Ideen ohne Sequenz (Content → Bewegung) folgen mit PR 3.' };
    if (!snapOf(rec, state)) return { ok: false, why: 'Bewegungsreferenz nicht auflösbar' };
    return { ok: true };
  }
  const snapOf = (rec, state) => rec.moveRef ? ((state.labMoveSnaps || {})[rec.moveRef.snap] || CE.snapFor(state, rec.moveRef.runId)) : null;

  // ---------- Technische Prüfung (deterministisch) ----------
  const PREREQ = ['Mechanische Kompatibilität bestätigen', 'Räumliche Eignung bestätigen', 'Sicherheitsbedingungen bestätigen', 'Konkrete Anwendung praktisch bestätigen', 'Zusätzliches Equipment erforderlich', 'Zusätzliche Person erforderlich', 'Drehort oder Drehgenehmigung bestätigen', 'Requisite bestätigen'];
  // Zusätzliche kreative Handlungen, die eine Ausschlussregel berühren könnten (keine technische Bestätigung möglich → fachlich)
  const EXCL_RE = { hand: /hände? (auf|am|zum) (den |dem )?boden|handstütz|stützt? sich (auf|mit)|liegestütz|\bplank\b|vierfüßler|handstand/i, knie: /\bknie(t|n|end|stand)\b|auf (die|den) knie|kniend/i,
    spruenge: /\bspr(u|i)ng|hüpf|\bhops/i, umkehr: /kopfstand|handstand|schulterstand|umkehr/i, rueckbeuge: /\bbrücke\b|rückbeuge|\brad\b/i, balance: /einbein|auf einem bein|balanc/i };
  const EXCL_LABEL = { hand: 'ohne Handstütz', knie: 'ohne kniende Position', spruenge: 'ohne Sprünge', umkehr: 'ohne Umkehrhaltung', rueckbeuge: 'ohne intensive Rückbeuge', balance: 'ohne Balanceübung' };
  const HEALTH = /\bheilt\b|\bheilen\b|\bentgiftet\b|garantiert schmerzfrei|nie wieder (rücken)?schmerz|löst (alle |deine )?(verspannungen|blockaden|faszien)|faszien lösen|fett ?verbrennung garantiert/i;
  const SECOND_PERSON = /zweite person|helfer(in)?|assistent(in)?|jemand (hält|filmt|bedient|führt)|kamerafrau|kameramann (folgt|führt)/i;
  const AT_HOME = /wohnzimmer|esszimmer|wohnung|zu hause|zuhause|altbau|doppelflügeltür|flügeltür|matte/i;
  const LEVELS = ['QUICK', 'CREATIVE', 'SIGNATURE'];
  const DO_RE = /\bDO\b|dosier|anleitung|mitmach|wiederholung|haltezeit|seitenwechsel|je seite|trainingsdauer|routinedauer/i;
  const PROD_RE = /solo|kamera|schwenk|einstellung|aufbau|umbau|equipment|licht|stativ|slider|pico|go ultra|drohne|aufwand|minuten|drehort|mikro/i;
  // Kamera von Hand während der Aufnahme (Schwenk, Drehen, Nachführen) – nur relevant, wenn nichts automatisch läuft
  const SOLO_RE = /manuelle?[rn]? (pan|schwenk|kamerafahrt|nachführ)|kamera (manuell|von hand|händisch)|(schwenkt|dreht|bewegt|führt) (oliver )?(die )?kamera|oliver (schwenkt|dreht|führt|bewegt) (die )?kamera|von hand (geschwenkt|nachgeführt)/i;
  const LINK_RE = /link in (der |meiner )?bio|in der bio|bio-?link|link (unten|im profil|in den kommentaren)|im profil verlinkt|full routine|komplette routine (findest|gibt'?s|unter)|zum (kurs|programm|download|shop)|newsletter|rabatt|gutschein(code)?|\brabattcode\b|jetzt (buchen|kaufen|anmelden)/i;
  const confirmKey = (t) => hash(String(t || '').trim().toLowerCase());
  // Zahlwörter für die Dauerprüfung („Fünf Minuten.“ im gesprochenen Text, Abnahme E1); nur hier, die Sequenzprüfung bleibt unverändert
  const NUMW = { eine: 1, einer: 1, ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, fünfzehn: 15, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, neunzig: 90 };
  const NUMW_RE = Object.keys(NUMW).sort((a, b) => b.length - a.length).join('|');
  const durClaims = (t) => CE.timeClaims(String(t || '')
    .replace(new RegExp('\\b(' + NUMW_RE + ')einhalb(?=\\s*min)', 'gi'), (m, w) => NUMW[w.toLowerCase()] + ',5')
    .replace(/\b(\d+)\s*einhalb(?=\s*min)/gi, (m, a) => a + ',5')
    .replace(new RegExp('\\b(' + NUMW_RE + ')(?=\\s*(sekunde|sek\\b|minute|min\\b))', 'gi'), (m) => String(NUMW[m.toLowerCase()]))
    .replace(/\b(Minute|Sekunde)\b/gi, (m) => m + 'n'));
  // Texte im Bild (sichtbar) und gesprochene Texte; ein Element ohne sichtbare Dauer im Video vermittelt nichts (Abnahme E1: Endcard 55–55 Sek.)
  const SPOKEN_KIND = /gesprochen|voiceover|dialog/i;
  const winOk = (x, vs) => x && x.from != null && x.to != null && +x.to > +x.from && +x.from < vs;
  // Hashtags: #yoga ist in JOGA-Captions nicht zulässig (eigenständiger Hashtag, Groß-/Kleinschreibung egal; Yoga-Terminologie bleibt erlaubt)
  const tagsOf = (cap) => [...new Set((cap.hashtags || []).map(h => '#' + String(h || '').trim().replace(/^#+/, '')).concat(String(cap.text || '').match(/#[\wäöüß]+/gi) || []).map(h => h.toLowerCase()))].filter(h => h.length > 1);
  const BANNED_TAG = /^#yoga$/i;
  // Richtwert für den Mindestaufwand einer Solo-Produktion aus Bausteinen (bewusst grob und eher niedrig; kein präziser Zeitwert):
  // Vorbereitung, je Kameraposition, je Licht, Ton, Testaufnahme, Aufnahme (vollständige Routine oder je Ausschnitt), Schnitt je Clip, Overlays, Export
  const LIGHT_RE = /licht|\bled\b|\bcob\b|softbox|chillbeam|leuchte|lampe/i, MIC_RE = /mikro|\bmic\b|lavalier|rode|dji mic/i;
  function effortFloor(v, ctx2) {
    const shots = v.shots || [], eq = (v.equipment || []).map(g => g.item || '');
    const positions = new Set(shots.map(s => norm(s.camera) + '|' + norm(String(s.position || '').slice(0, 60)))).size || 1;
    const lights = eq.filter(x => LIGHT_RE.test(x)).length, mic = eq.some(x => MIC_RE.test(x)) ? 1 : 0;
    const full = /vollständig/i.test(String(v.recording || '')), steps = ctx2.steps || 0;
    const clips = full ? shots.length : Math.max(steps, ctx2.doseItems || 0) + Math.max(0, shots.length - 1);
    const rec = full ? ((ctx2.trainSec || 60) + 60) / 60 : clips * 0.75;
    const parts = [['Vorbereitung', 2], ['Kamera (' + positions + ' Position' + (positions > 1 ? 'en' : '') + ')', 2 * positions], ['Licht (' + lights + ')', 2 * lights], ['Ton', mic], ['Testaufnahme', 1],
      [full ? 'Aufnahme vollständige Routine' : 'Aufnahme (' + clips + ' Clips)', rec], ['Schnitt', 2 + 0.25 * (shots.length + (full ? 0 : clips))], ['Overlays (' + (ctx2.overlays || 0) + ')', 0.25 * (ctx2.overlays || 0)], ['Export', 1]].filter(p => p[1] > 0);
    const sum = parts.reduce((t, p) => t + p[1], 0);
    return { sum, min: Math.max(5, Math.round(sum / 5) * 5), parts: parts.map(p => p[0]) };
  }
  function pfFind(pf, name) { const n = norm(name); if (!n) return null;
    return (pf.items || []).find(y => CE.gearMatch(name, y.name)) || (pf.items || []).find(y => { const na = norm(y.alias); return na && n.includes(na); }) || null; }
  const usesCover = (it, use) => { const u = norm(use); return (it.uses || []).some(x => { const nx = norm(x); return nx && u && (nx.includes(u) || u.includes(nx) || (/statisch/.test(nx) && /statisch|stativ|fest/.test(u) && !/fahrt|bewegt|motor/.test(u))); }); };
  function check(areas, ctx) {
    const E = [], HS = [], C = [], nonComp = []; const H = (t) => HS.push(t);
    const err = (t, nc) => { E.push(t); if (nc) nonComp.push(t); };
    const conf = (text, kind, scope) => { const k = confirmKey(text); if (!C.some(x => x.key === k)) C.push({ key: k, text, kind, scope: scope || 'beide', open: !((ctx.confirmed || {})[k]) }); };
    const snap = ctx.snap, pf = ctx.pf || CE.profileOf({}), st = ctx.settings || {}, cp = areas.concept || {};
    // Struktur
    if (!snap) err('Bewegungsreferenz nicht auflösbar', true);
    SHARED.forEach(k => { if (!areas[k] || typeof areas[k] !== 'object') err('Bereich fehlt: ' + AREA_NAME[k]); });
    ['title', 'lead', 'effect', 'movementFunction'].forEach(k => { if (!String(cp[k] || '').trim()) err('Kreativkonzept: ' + { title: 'Titel', lead: 'Leitidee', effect: 'Zuschauerwirkung', movementFunction: 'Bewegungsfunktion' }[k] + ' fehlt'); });
    const format = (snap && snap.format) || ctx.format, vs = +cp.videoSec || 0, vr = CE.VIDEO_RANGE[format];
    if (!vs) err('Videodauer fehlt'); else if (vr && (vs < vr[0] || vs > vr[1])) err('Videodauer ' + vs + ' Sek. außerhalb des Formatrahmens ' + vr[0] + '–' + vr[1] + ' Sek.');
    if (cp.ideaStrength === 'schwach') H('Die Ausarbeitung stuft die Ausgangsidee selbst als schwach ein' + (cp.strengthNote ? ': ' + cp.strengthNote : ''));
    if (String(cp.leadChange || '').trim()) H('Leitidee verändert: ' + cp.leadChange + ' (bewusste redaktionelle Entscheidung nötig)');
    (ctx.schemaNotes || []).forEach(x => H('Antwort wich vom Schema ab (übernommen, deterministisch geprüft): ' + x));
    // Bewegungsschutz: strukturierte Aussagen exakt, Trainingszeiten in Texten gegen die Sequenz
    const claims = ctx.claims || [];
    const sc = CE.checkSeqClaims(claims, snap, { videoSec: +cp.videoSec || null });
    sc.filter(x => x.status === 'Widerspruch').forEach(x => err('Aussage über die Sequenz widerspricht den Bewegungsdaten: ' + (x.reclassified || x.kind) + ' „' + x.value + '“ – ' + x.note, true));
    sc.filter(x => x.status === 'falsch klassifiziert').forEach(x => H('Sequenzaussage falsch klassifiziert (Wert stimmt): „' + x.value + '“ – ' + x.note));
    const lang = areas.language || {}, lines = lang.lines || [], cap = areas.caption || {};
    const texts = lines.map(l => l.text).concat([cap.text, lang.doseInfo && lang.doseInfo.text]);
    // Eine Zeit, die genau der Dosierung eines Schritts entspricht („Unterarmstütz 1 Min.“), ist eine Haltezeit, keine Gesamtdauer (Abnahme T2): nur Hinweis
    const stepOf = (c) => (snap.items || []).findIndex(x => { const d = CE.timeClaims(x.d)[0]; return d && c.lo <= d.hi + 1 && c.hi >= d.lo - 1; });
    if (snap) texts.forEach(t => CE.timeClaims(t).forEach(c => { if (c.kind !== 'training' || CE.fits(snap.trainSec, c)) return; const i = stepOf(c);
      if (i >= 0) H('Zeitangabe „' + c.raw + '“ entspricht Schritt ' + (i + 1) + ' (' + snap.items[i].n + '); als Gesamtdauer wäre sie falsch (Sequenz ' + CE.fmtSec(snap.trainSec) + ')');
      else err('Trainingsdauer „' + c.raw + '“ passt nicht zur Sequenz (' + CE.fmtSec(snap.trainSec) + '): verfälschte Dosierung', true); }));
    // Zeiten im Video
    const inVideo = (a, b) => a != null && b != null && a >= 0 && b >= a && b <= vs + 1;
    lines.forEach((l, i) => { if ((l.from != null || l.to != null) && !inVideo(+l.from, +l.to)) err('Zeit von Text ' + (i + 1) + ' (' + l.from + '–' + l.to + ' Sek.) liegt nicht im Video (' + vs + ' Sek.)');
      // Zeitlich eindeutig: ein Element, das erst zum Videoende beginnt oder keine Dauer hat, ist im Video nicht wahrnehmbar (Korrekturrunde Abschnitt 6)
      else if (vs && l.from != null && l.to != null && inVideo(+l.from, +l.to) && !winOk(l, vs)) {
        const t = 'Text ' + (i + 1) + ' (' + (l.kind || 'Text') + ', ' + l.from + '–' + l.to + ' Sek.) hat im Video keine sichtbare bzw. hörbare Dauer' + (+l.from >= vs ? ' (beginnt erst am Videoende, ' + vs + ' Sek.)' : '');
        if (SPOKEN_KIND.test(l.kind || '')) H(t); else err(t); } });
    const flow = (areas.dramaturgy || {}).flow || [];
    flow.forEach((f, i) => { if (!inVideo(+f.from, +f.to)) err('Dramaturgie-Abschnitt ' + (i + 1) + ' (' + f.from + '–' + f.to + ' Sek.) liegt nicht im Video'); });
    // Zeitliche Konsistenz der Dramaturgie: Ende gegen Videodauer, Lücken/Überschneidungen, genannte Sekunden außerhalb des eigenen Abschnitts (Abnahme E3)
    if (vs && flow.length) {
      const fs = flow.map((f, i) => ({ i, a: +f.from, b: +f.to, what: String(f.what || '') })).filter(x => isFinite(x.a) && isFinite(x.b)).sort((x, y) => x.a - y.a);
      const end = Math.max(...fs.map(x => x.b));
      if (fs.length && end < vs - 1) H('Dramaturgie endet bei ' + end + ' Sek., das Video dauert ' + vs + ' Sek.');
      fs.slice(1).forEach((x, k) => { const p = fs[k]; if (x.a > p.b + 1) H('Dramaturgie: Lücke zwischen ' + p.b + ' und ' + x.a + ' Sek.'); else if (x.a < p.b - 0.5) H('Dramaturgie: Abschnitte ' + (p.i + 1) + ' und ' + (x.i + 1) + ' überschneiden sich (' + p.a + '–' + p.b + ' / ' + x.a + '–' + x.b + ' Sek.)'); });
      fs.forEach(x => { const re = /(?:\bsek(?:unde)?\.?|\bsekunde)\s*(\d+(?:[.,]\d+)?)(?:\s*(?:–|-|bis)\s*(\d+(?:[.,]\d+)?))?/gi; let m; const out = [];
        while ((m = re.exec(x.what))) { const lo = parseFloat(m[1].replace(',', '.')), hi = m[2] ? parseFloat(m[2].replace(',', '.')) : lo; if (lo < x.a - 1 || hi > x.b + 1) out.push(m[0].trim()); }
        if (out.length) H('Dramaturgie-Abschnitt ' + (x.i + 1) + ' (' + x.a + '–' + x.b + ' Sek.) nennt Zeitpunkte außerhalb des Abschnitts: ' + out.join(', ')); });
    }
    // Sprache und Texte
    const mode = lang.mode || 'keine';
    if (mode !== 'keine' && !lines.length) err('Sprache oder Text vorgesehen, aber keine Formulierung geliefert');
    if (mode === 'keine' && lines.length) err('Texte geliefert, obwohl das Konzept ohne Sprache und Text vorgesehen ist');
    lines.forEach((l, i) => { if (!String(l.text || '').trim() || CE.PLACEHOLDER.test(l.text)) err('Text ' + (i + 1) + ' (' + l.kind + ') nicht ausformuliert'); });
    // Caption-Regeln
    const ctext = String(cap.text || ''), tagList = tagsOf(cap), tags = tagList.length;
    if (!ctext.trim()) err('Caption fehlt'); if (CE.EMOJI.test(ctext)) err('Emoji in der Caption'); if (tags > 5) err(tags + ' Hashtags (höchstens fünf)');
    if (tagList.some(h => BANNED_TAG.test(h))) err('Hashtag #yoga ist in JOGA-Captions nicht zulässig (Yoga-Begriffe im Text bleiben erlaubt)');
    if (CE.PLACEHOLDER.test(ctext)) err('Caption enthält Platzhalter');
    if (CE.EMOJI.test(lines.map(l => l.text).join(' '))) err('Emoji in einem Text im Video');
    // Persönliche Aussagen, Messwerte, Gesundheitsversprechen
    const SELF = /\b(ich|mir|mich|mein\w*|wir|uns|unser\w*)\b/i;
    lines.forEach(l => { if ((l.personal && SELF.test(l.text || '')) || CE.PERSONAL.test(l.text || '')) conf('Persönliche Aussage unbestätigt: „' + CE.clip(l.text, 90) + '“', 'persönlich'); if (CE.MEASURE.test(l.text || '')) conf('Messwert unbestätigt: „' + CE.clip(l.text, 90) + '“', 'messwert'); });
    if (CE.PERSONAL.test(ctext)) conf('Persönliche Aussage in der Caption unbestätigt', 'persönlich');
    [ctext].concat(lines.map(l => l.text)).forEach(t => { if (HEALTH.test(t || '')) conf('Gesundheitsversprechen prüfen: „' + CE.clip(t, 90) + '“', 'gesundheit'); });
    // Verweise auf Links, Angebote oder Material, die es nicht nachweislich gibt (Abnahme T3: „Full Routine in der Bio“)
    [ctext, cap.cta].concat(lines.map(l => l.text)).forEach(t => { if (t && LINK_RE.test(t)) conf('Verweis auf Link, Angebot oder Material bestätigen (existiert das tatsächlich?): „' + CE.clip(t, 90) + '“', 'verweis'); });
    // Ziel: nie eigenständig ändern (Korrekturauftrag Abschnitt 3); Konflikt zwischen DO und Inszenierung sichtbar machen
    const idea = ctx.idea || null, goalsOf = (x) => [x.goal, x.goal2].filter(Boolean).sort().join('+');
    if (idea && idea.goal && goalsOf(idea) !== goalsOf(cp)) err('Ziel eigenständig geändert: Idee ' + goalsOf(idea) + ', Ausarbeitung ' + (goalsOf(cp) || '–'), true);
    if (String(cp.goalConflict || '').trim()) H('Konflikt zwischen Ziel und Inszenierung (Ziel bleibt): ' + cp.goalConflict);
    // DO (primär oder sekundär): das Video enthält eine tatsächlich nutzbare Anleitung – je Übung, Seiten, Wiederholungen, Trainingsdauer, getrennt von der Videodauer
    const needDo = cp.goal === 'DO' || cp.goal2 === 'DO' || cp.doPromise === true;
    // Nachweise nur aus Elementen, die im Video tatsächlich wahrnehmbar sind (Zeitfenster mit Dauer innerhalb der Videodauer, falls angegeben)
    const doseIt = (lang.doseItems || []).filter(x => x && !/caption/i.test(x.channel || '') && ((x.from == null && x.to == null) || !vs || winOk(x, vs)));
    if (needDo) {
      const di = lang.doseInfo || {};
      if (!String(di.text || '').trim()) err('DO: Dosierung und tatsächliche Routinedauer werden im Video nicht vermittelt', true);
      else if (/caption/i.test(di.channel || '')) err('DO: Dosierung nur in der Caption – die Caption darf ergänzen, aber nicht ersetzen', true);
      if (snap) {
        const steps = (snap.items || []).map((x, i) => ({ i, x }));
        const covers1 = (d, o) => d.step != null ? +d.step === o.i + 1 : !!(d.move && norm(d.move) && (norm(o.x.n).includes(norm(d.move)) || norm(d.move).includes(norm(o.x.n))));
        // „45 Sek. je Seite“ deckt die Gegenseite derselben Übung ab, wenn die Zuordnung eindeutig ist (gleiche Übung, andere Seite, gleiche Dosierung) – keine künstlich doppelten Overlays
        const sideOf = (x) => x.side === 'R' || /\brechts\b/i.test(x.d || '') ? 'R' : x.side === 'L' || /\blinks\b/i.test(x.d || '') ? 'L' : null;
        const pairOf = (o) => steps.find(q => q.i !== o.i && norm(q.x.n) === norm(o.x.n) && sideOf(q.x) && sideOf(o.x) && sideOf(q.x) !== sideOf(o.x) && Math.abs(q.i - o.i) <= 3 && hash(CE.timeClaims(q.x.d).map(c => c.lo)) === hash(CE.timeClaims(o.x.d).map(c => c.lo)));
        const covered = (o) => doseIt.some(d => covers1(d, o)) || (() => { const p = pairOf(o); return !!(p && doseIt.some(d => covers1(d, p) && /je seite|pro seite|beide seiten|jede seite|rechts und links|links und rechts/i.test(String(d.dose || '') + ' ' + String(d.move || '')))); })();
        const miss = steps.filter(o => !covered(o));
        if (miss.length) err('DO: Dosierung im Video fehlt für ' + miss.map(o => 'Schritt ' + (o.i + 1) + ' (' + o.x.n + ' – ' + o.x.d + ')').join(', '), true);
        doseIt.forEach(d => { const o = steps.find(q => +d.step === q.i + 1); if (!o) return; const a = CE.timeClaims(d.dose)[0], b = CE.timeClaims(o.x.d)[0];
          const ra = (String(d.dose || '').match(/(\d+)\s*(x|×|mal)/i) || [])[1], rb = (String(o.x.d || '').match(/(\d+)\s*(x|×|mal)/i) || [])[1];
          if ((a && b && (a.hi < b.lo - Math.max(1, b.lo * 0.1) || a.lo > b.hi + Math.max(1, b.hi * 0.1))) || (ra && rb && ra !== rb)) err('DO: Dosierung für Schritt ' + (o.i + 1) + ' weicht ab („' + d.dose + '“, Sequenz: ' + o.x.d + ')', true); });
        if ((snap.items || []).some(x => x.side === 'R' || x.side === 'L' || /je seite|rechts|links/i.test(x.d || '')) && !doseIt.concat(lines).some(d => /seite|rechts|links|wechsel/i.test((d.dose || '') + ' ' + (d.text || ''))))
          err('DO: Seitenwechsel bzw. „je Seite“ wird im Video nicht vermittelt', true);
        // Trainingsdauer: muss ausdrücklich im fertigen Video stehen (Sprache, Voiceover, Overlay, Endcard mit sichtbarer Dauer). Caption, strukturierte
        // Angaben (doseInfo.trainingSec) und eine nur aus Haltezeiten ableitbare Dauer genügen nicht (Korrekturrunde Abschnitt 2).
        const durEl = lines.map((l, i) => ({ l, i })).filter(({ l }) => !/caption/i.test(l.kind || '') && (!vs || l.from == null || winOk(l, vs)))
          .find(({ l }) => durClaims(l.text).some(c => CE.fits(snap.trainSec, c) && (c.kind === 'training' || (snap.items || []).length < 2 || stepOf(c) < 0)));
        if (!durEl) err('DO: tatsächliche Trainingsdauer (' + CE.fmtSec(snap.trainSec) + ') wird im Video nicht ausdrücklich vermittelt – Caption, interne Angaben und rechnerisch ableitbare Haltezeiten genügen nicht', true);
        if (di.trainingSec != null && !CE.fits(snap.trainSec, { lo: +di.trainingSec, hi: +di.trainingSec })) err('DO: genannte Trainingsdauer ' + CE.fmtSec(+di.trainingSec) + ' passt nicht zur Routine (' + CE.fmtSec(snap.trainSec) + ')', true);
        if (vs && snap.trainSec && Math.abs(vs - snap.trainSec) > Math.max(5, snap.trainSec * 0.1) && !String(di.videoVsTraining || '').trim()) err('DO: Video- und Trainingsdauer werden nicht eindeutig unterschieden', true);
      }
      doseIt.forEach((d, i) => { if ((d.from != null || d.to != null) && !inVideo(+d.from, +d.to)) err('Dosierungsangabe ' + (i + 1) + ' liegt nicht im Video'); });
    }
    // Movement Requirements: Status werden übernommen, nie aufgewertet; zusätzliche Handlungen nur fachlich bestätigbar
    const req = CE.reqOfSnap(snap);
    if (req.state === 'nicht erfasst') H('Movement Requirements dieser Sequenz nicht erfasst (Lauf vor PR 1b)');
    const reqHit = (t, scope) => (req.excl || []).forEach(k => { const re = EXCL_RE[k]; if (re && re.test(t || '')) conf('Zusätzliche Inszenierung berührt „' + EXCL_LABEL[k] + '“: fachlich bestätigen', 'anforderung', scope); });
    if (req.state === 'erfasst') { reqHit([cp.lead, cp.special, txt((areas.dramaturgy || {}).flow), txt((areas.visual || {}).props)].join(' '), 'beide'); }
    (req.status || []).filter(x => x.status === 'nicht erfüllt').forEach(x => err('Movement Requirement nicht erfüllt: ' + x.label, true));
    // Varianten
    const per = {};
    const chosen = st.effort || 'QUICK';
    [['MINIMAL', areas.minimal], ['ENHANCED', areas.enhanced]].forEach(([name, v]) => {
      const e = [], h = [], pre = [], block = [], todo = [];
      const P = (text0, kind, src) => { const t0 = String(text0 || ''), text = t0.toLowerCase().startsWith(kind.toLowerCase() + ':') ? t0.slice(kind.length + 1).trim() : t0; const k = confirmKey(name + '|' + t0);
        if (!pre.some(x => x.key === k)) pre.push({ key: k, text, kind, src: src || 'erkannt', open: !((ctx.confirmed || {})[k]) }); };
      if (name === 'ENHANCED' && (!v || v.skip)) { per[name] = { offered: false, skip: (v && v.skip) || null, errors: (v && String(v.skip || '').trim()) ? [] : ['ENHANCED fehlt ohne Begründung'], hints: [], prereq: [], block: [] };
        per[name].status = per[name].errors.length ? 'ungültig' : 'entfällt'; return; }
      if (!isVariant(v)) { per[name] = { offered: name === 'MINIMAL', errors: [name + ' fehlt oder ist unvollständig'], hints: [], prereq: [], block: [], status: 'ungültig' }; return; }
      if (name === 'ENHANCED' && !String(v.addedValue || '').trim()) e.push('ENHANCED ohne konkreten kreativen Mehrwert');
      if (!LEVELS.includes(v.level)) e.push('Produktionsstufe fehlt');
      else if (LEVELS.indexOf(v.level) > LEVELS.indexOf(chosen)) { if (name === 'MINIMAL') e.push('MINIMAL überschreitet die gewählte Stufe ' + chosen + ' (' + v.level + ')'); else if (!v.deviation) e.push('ENHANCED ist ' + v.level + ' bei gewähltem ' + chosen + ', aber nicht als Abweichung gekennzeichnet'); else h.push('Abweichung: ' + v.level + ' statt ' + chosen + ' (nicht automatisch ausgewählt)'); }
      // Aufwand: vollständige Schätzung; Überschreitung des Korridors transparent (kein technischer Fehler); fehlende Schätzung vor Produktionsfreigabe ergänzen
      const mm = (v.minutes || []).map(Number).filter(x => isFinite(x)), cor = CE.EFFORT_MIN[v.level], corC = CE.EFFORT_MIN[chosen];
      if (mm.length !== 2) todo.push('Aufwandsschätzung fehlt – vor der Produktionsfreigabe ergänzen');
      else {
        if (cor && mm[1] > cor[1]) h.push('Geschätzter Aufwand ' + mm[0] + '–' + mm[1] + ' Min. überschreitet den Korridor ' + v.level + ' (' + cor[0] + '–' + cor[1] + ' Min.)');
        else if (cor && mm[1] < cor[0]) h.push('Geschätzter Aufwand ' + mm[0] + '–' + mm[1] + ' Min. liegt unter dem Korridor ' + v.level + ' (' + cor[0] + '–' + cor[1] + ' Min.) – realistisch?');
        // Gewählte Stufe nur gesondert melden, wenn sie sich von der Stufe der Variante unterscheidet (sonst doppelte Meldung, Abnahme E4)
        if (name === 'MINIMAL' && corC && v.level !== chosen && mm[1] > corC[1]) h.push('MINIMAL überschreitet den Zeitkorridor der gewählten Stufe ' + chosen + ' (' + corC[0] + '–' + corC[1] + ' Min.)');
        const rec = String(v.recording || '');
        if (snap && /vollständig/i.test(rec) && mm[0] * 60 < snap.trainSec + 120) h.push('Schätzung (ab ' + mm[0] + ' Min.) liegt unter der tatsächlichen Aufnahmedauer: vollständige Routine ' + CE.fmtSec(snap.trainSec) + ' plus Aufbau und mindestens ein Durchlauf');
        if (!rec) h.push('Aufnahmeumfang nicht angegeben (vollständige Routine oder Ausschnitte)');
        // Plausibilität der gesamten Solo-Produktion (Vorbereitung bis Export), auch für Ausschnitt-Drehs mit mehreren Aufbauten und vielen Clips (Abnahme E2).
        // Nur Hinweis, keine Sperre; der Richtwert ist grob und bewusst niedrig angesetzt.
        const fl = effortFloor(v, { steps: snap ? (snap.items || []).length : 0, trainSec: snap ? snap.trainSec : null, doseItems: (lang.doseItems || []).filter(x => x && x.step != null).length,
          overlays: lines.filter(l => /overlay|endcard|anweisung|cta/i.test(l.kind || '')).length });
        if (mm[1] < fl.sum * 0.8) h.push('Geschätzter Aufwand ' + mm[0] + '–' + mm[1] + ' Min. wirkt unrealistisch niedrig: Richtwert für die Solo-Produktion mindestens ca. ' + fl.min + ' Min. (' + fl.parts.join(', ') + ')');
      }
      if (String(v.hookChange || '').trim()) h.push('Visueller Einstieg weicht ab: ' + v.hookChange);
      // Einstellungen
      let last = -1; (v.shots || []).forEach((s, i) => { if (!inVideo(+s.from, +s.to)) e.push('Einstellung ' + (i + 1) + ' (' + s.from + '–' + s.to + ' Sek.) liegt nicht im Video'); else if (+s.from < last - 0.5 && !/parallel|gleichzeitig|zweite kamera|zusatzkamera/i.test(s.camera + ' ' + s.cut)) h.push('Einstellung ' + (i + 1) + ' überlappt zeitlich (parallele Kamera?)'); last = Math.max(last, +s.to); });
      if (!(v.shots || []).length) e.push('Keine Einstellung geplant');
      else if (vs) { const end = Math.max(...v.shots.map(s => +s.to).filter(x => isFinite(x))); if (isFinite(end) && end < vs - 1) h.push('Einstellungen decken das Video nur bis ' + end + ' Sek. ab (Video ' + vs + ' Sek.)'); }
      if (needDo && !v.doseVisible) e.push('DO: Dosierung in dieser Variante nicht sichtbar');
      else if (needDo && !String(v.doseHow || '').trim()) e.push('DO: nicht beschrieben, wie diese Variante die Dosierung im Video vermittelt');
      // Solo-Produzierbarkeit: Oliver kann nicht gleichzeitig im Bild üben und eine Kamera bedienen (Abnahme T1)
      (v.shots || []).forEach((s, i) => { const op = String(s.operator || ''), t = (s.movement || '') + ' ' + (s.action || '') + ' ' + (s.cut || '');
        const auto = s.motorized || /automatisch|motoris|programmier|timer|fernauslös|per app/i.test(op + ' ' + (s.movement || ''));
        const manual = /während der aufnahme/i.test(op) || (!op && !auto && SOLO_RE.test(t));
        if (manual && s.oliverInFrame !== false && String(s.action || '').trim()) block.push('Solo-Konflikt in Einstellung ' + (i + 1) + ': Oliver soll während der Aufnahme die Kamera bedienen und zugleich im Bild sein – keine bestätigte Solo-Produktion'); });
      // Veraltetes Equipment (nicht mehr im Produktionsprofil)
      (v.equipment || []).map(g => g.item).concat((v.shots || []).map(s => s.camera)).forEach(g => { if (g && CE.WRONG_GEAR.test(g)) e.push('Veraltetes Equipment: „' + g + '“ ist nicht (mehr) im Produktionsprofil'); });
      // Equipment und Anwendungen gegen das Profil
      const gear = (v.equipment || []).slice(); (v.shots || []).forEach(s => { if (s.camera && !gear.some(g => norm(g.item) === norm(s.camera))) gear.push({ item: s.camera, use: (s.motorized ? 'motorisierte ' : 'statische ') + 'Aufnahme ' + (s.movement || '') }); });
      let slider = false, stand = false, drone = false;
      gear.forEach(g => { const it = pfFind(pf, g.item);
        if (!it) P('Zusätzliches Equipment erforderlich: ' + g.item, 'Zusätzliches Equipment erforderlich');
        else if (it.status === 'unbestätigt' || it.ok === false) P('Im Profil unbestätigt: ' + it.name, 'Zusätzliches Equipment erforderlich');
        else { if (/slider/i.test(it.name + ' ' + (it.alias || ''))) slider = true; if (it.kind === 'Stativ') stand = true; if (it.safety) drone = true;
          if (!usesCover(it, g.use)) P(it.name + ' – ' + (g.use || 'Einsatz'), 'Konkrete Anwendung praktisch bestätigen'); } });
      if (slider) P('Mechanische Kompatibilität und Stabilität bestätigen: Slider, Kamera' + (stand ? ', Stativ' : '') + ' und Zubehör', 'Mechanische Kompatibilität bestätigen');
      if (drone) { P('Sicherheitsbedingungen bestätigen (Drohne): Abstand, Raum, Hinderniserkennung', 'Sicherheitsbedingungen bestätigen');
        const during = (v.shots || []).some(s => /drohne|neo/i.test(s.camera || '') && String(s.action || '').trim() && !/testflug|ohne person|leer|vor der bewegung|nach der bewegung/i.test(s.action + ' ' + s.movement));
        const it = (pf.items || []).find(x => x.safety); if (during && !(it && (it.uses || []).length)) block.push('Ungeklärte sicherheitsrelevante Anwendung: Drohne während der Bewegungsausführung, Einsatz praktisch nicht bestätigt'); }
      if ((v.shots || []).some(s => s.motorized) && !slider && !drone) e.push('Motorisierte Einstellung ohne Slider oder Drohne im Equipment');
      const vt = [v.staging, v.setup, txt(v.shots), txt(v.steps)].join(' ');
      if (SECOND_PERSON.test(vt)) P('Zusätzliche Person erforderlich', 'Zusätzliche Person erforderlich');
      if (String(v.location || '').trim() && !AT_HOME.test(v.location)) P('Drehort oder Drehgenehmigung bestätigen: ' + v.location, 'Drehort oder Drehgenehmigung bestätigen');
      (v.prerequisites || []).forEach(x => P(x.text, PREREQ.includes(x.kind) ? x.kind : 'Konkrete Anwendung praktisch bestätigen', 'ki'));
      if (req.state === 'erfasst') (req.excl || []).forEach(k => { const re = EXCL_RE[k]; if (re && re.test(txt((v.shots || []).map(s => s.action)) + ' ' + v.staging)) P('Inszenierung berührt „' + EXCL_LABEL[k] + '“: fachlich bestätigen', 'Konkrete Anwendung praktisch bestätigen'); });
      per[name] = { offered: true, errors: [...new Set(e)], hints: h, prereq: pre, block, todo };
    });
    // Requisiten aus der visuellen Gestaltung
    ((areas.visual || {}).props || []).forEach(p => { const it = pfFind(pf, p); if (!it || it.status === 'unbestätigt') conf('Requisite bestätigen: ' + p, 'requisite'); });
    // Status: gemeinsam und je Variante
    const openC = C.filter(x => x.open);
    Object.keys(per).forEach(k => { const x = per[k]; if (x.status) return;
      x.status = E.length || x.errors.length ? 'ungültig' : x.block.length ? 'blockiert' : (openC.length || x.prereq.some(p => p.open) || (x.todo || []).length) ? 'Voraussetzungen offen' : 'technisch bereit'; });
    const blocking = openC.filter(x => ['persönlich', 'gesundheit'].includes(x.kind));
    blocking.forEach(x => nonComp.push(x.text));
    const status = E.length ? 'ungültig' : (openC.length || Object.values(per).some(x => x.offered && (x.prereq.some(p => p.open) || x.block.length || x.errors.length || (x.todo || []).length))) ? 'Bestätigung erforderlich' : 'technisch gültig';
    return { status, errors: E, hints: HS, confirmations: C, nonComp, perVariant: per, req, engine: CE.VERSION };
  }

  // ---------- Status ----------
  const creativeOf = (dev, n) => { const v = verOf(dev, n); if (!v) return { status: 'nicht geprüft' };
    if (v.review) return { status: v.review.verdict, review: v.review };
    const prior = chainOf(dev, n).slice(0, -1).reverse().find(x => x.review);
    return prior ? { status: 'veraltet nach relevanter Änderung', review: prior.review, of: prior.n } : { status: 'nicht geprüft' }; };
  // Produktionsbereit nur mit technischer Bereitschaft der Variante UND redaktioneller Freigabe genau dieser Version und Variante
  function readiness(dev, n, variant) {
    const v = verOf(dev, n); const t = v && v.tech; if (!t) return { status: 'nicht geprüft' };
    const pv = t.perVariant[variant] || {}; const ed = dev.editorial || {};
    const approved = ed.status === 'freigegeben' && ed.version === n && ed.variant === variant;
    if (pv.status === 'entfällt') return { status: 'entfällt' };
    if (pv.status !== 'technisch bereit') return { status: pv.status || 'nicht geprüft', approved };
    return { status: approved ? 'produktionsbereit' : 'technisch bereit, redaktionell nicht freigegeben', approved };
  }

  // ---------- Datensatz-Operationen (rein, auf Kopien) ----------
  function newDev(rec, { ideaKey, kind, settings, parentDev, family, now, uid }) {
    return { id: 'cd-' + uid(), created: now, kind: kind || 'ausarbeitung', ideaKey: ideaKey || (rec.pick || {}).key, idea: ideaRef(rec, ideaKey || (rec.pick || {}).key),
      moveRef: rec.moveRef ? clone(rec.moveRef) : null, parentDev: parentDev || null, family: family || null, title: null,
      settings: { effort: 'QUICK', autoRevision: false, wish: '', ...(settings || {}) }, versions: [], selected: null, variant: 'MINIMAL',
      editorial: { status: 'entwurf', version: null, variant: null, history: [] }, confirmed: {}, ops: [], chain: null, ce: CE.VERSION };
  }
  // Technische Prüfung einer Version. Wechselt der Prüferstand (oder wird ausdrücklich neu geprüft), bleibt der bisherige Befund mit Stand und
  // Datum in techHistory erhalten; die Version selbst (Bereiche, Prüfwerte, Review) bleibt unverändert (Korrekturauftrag Abschnitt 13).
  const techSum = (t) => ({ at: t.at || null, engine: t.engine || 'vor Korrekturstand (unbekannt)', status: t.status, errors: (t.errors || []).slice(), hints: (t.hints || []).slice(),
    variants: Object.fromEntries(Object.entries(t.perVariant || {}).map(([k, x]) => [k, { status: x.status, errors: (x.errors || []).slice(), block: (x.block || []).slice() }])) });
  const allErrors = (t) => t ? (t.errors || []).concat(...Object.entries(t.perVariant || t.variants || {}).map(([k, x]) => (x.errors || []).concat(x.block || []).map(e => k + ': ' + e))) : [];
  const recheck = (dev, n, ctx, opt) => { const v = verOf(dev, n); if (!v) return; const f = full(dev, n);
    const nt = f.ok ? check(f.areas, { ...ctx, idea: dev.idea, settings: dev.settings, claims: (v.meta || {}).claims || [], schemaNotes: (v.meta || {}).schemaNotes || [], confirmed: dev.confirmed }) : { status: 'ungültig', errors: ['Version nicht exakt rekonstruierbar: ' + f.bad.join(', ')], hints: [], confirmations: [], nonComp: [], perVariant: {}, engine: CE.VERSION };
    nt.at = (ctx && ctx.now) || (v.tech && v.tech.at) || v.created || null;
    const old = v.tech;
    if (old && (old.engine !== nt.engine || (opt && opt.explicit && hash(allErrors(old)) !== hash(allErrors(nt))))) v.techHistory = (v.techHistory || []).concat([techSum(old)]);
    v.tech = nt; };
  // Kostenfreie erneute Prüfung aller Versionen mit dem aktuellen Prüfer (kein KI-Aufruf, keine Änderung an Bereichen oder Reviews)
  function recheckAll(dev0, ctx, now) { const dev = clone(dev0); (dev.versions || []).forEach(v => recheck(dev, v.n, { ...ctx, now }, { explicit: true })); dev.recheckedAt = now; dev.recheckEngine = CE.VERSION; return dev; }
  // ---------- Befunde mit stabiler Art (Korrekturrunde Abschnitt 3) ----------
  // Ein Befund wird über Art, Bereich bzw. Variante und gegebenenfalls Schritt/Text/Einstellung identifiziert, nicht über den Wortlaut.
  // So erscheint ein umformulierter, weiter bestehender Mangel („DO-Versprechen: …“ → „DO: …“) nie als korrigiert.
  const FKIND = [
    ['do.variant_visible', /dosierung in dieser variante nicht sichtbar/], ['do.variant_how', /nicht beschrieben, wie diese variante/],
    ['do.caption_only', /dosierung nur in der caption/], ['do.dose_missing', /dosierung und tatsächliche routinedauer werden im video nicht vermittelt|dosierung wird im video nicht vermittelt/],
    ['do.sides', /seitenwechsel bzw\.|seitenwechsel .*nicht vermittelt/], ['do.training_missing', /trainingsdauer.*(nicht angegeben|nicht ausdrücklich vermittelt|nicht vermittelt|fehlt)/],
    ['do.training_wrong', /genannte trainingsdauer .* passt nicht/], ['do.video_vs_training', /video- und trainingsdauer/], ['do.dose_wrong', /dosierung für schritt (\d+) weicht ab/, 1],
    ['do.dose_window', /dosierungsangabe (\d+) liegt nicht im video/, 1], ['text.unwritten', /text (\d+) .*nicht ausformuliert/, 1], ['text.window', /zeit von text (\d+)/, 1],
    ['text.no_duration', /text (\d+) .*keine sichtbare/, 1], ['flow.window', /dramaturgie-abschnitt (\d+) \(.*liegt nicht im video/, 1], ['flow.refs', /dramaturgie-abschnitt (\d+) .*außerhalb des abschnitts/, 1],
    ['flow.end', /dramaturgie endet bei/], ['flow.gap', /dramaturgie: lücke/], ['flow.overlap', /dramaturgie: abschnitte (\d+) und (\d+)/, 1],
    ['shot.window', /einstellung (\d+) .*liegt nicht im video/, 1], ['shot.overlap', /einstellung (\d+) überlappt/, 1], ['shot.cover', /einstellungen decken das video nur/], ['shot.none', /keine einstellung geplant/],
    ['solo', /solo-konflikt in einstellung (\d+)/, 1], ['drone', /drohne während der bewegungsausführung/], ['goal.changed', /ziel eigenständig geändert/],
    ['seq.claim', /aussage über die sequenz widerspricht[^„]*„([^“]*)“/, 1], ['seq.training', /trainingsdauer „([^“]*)“ passt nicht zur sequenz/, 1], ['seq.reclass', /sequenzaussage falsch klassifiziert[^„]*„([^“]*)“/, 1],
    ['caption.missing', /^caption fehlt/], ['caption.emoji', /emoji in der caption/], ['caption.count', /hashtags \(höchstens fünf\)/], ['caption.yoga', /#yoga/], ['caption.placeholder', /caption enthält platzhalter/],
    ['text.emoji', /emoji in einem text/], ['gear.old', /veraltetes equipment: „([^“]*)“/, 1], ['motor', /motorisierte einstellung/], ['level.missing', /produktionsstufe fehlt/],
    ['level.minimal', /minimal überschreitet die gewählte stufe/], ['level.deviation', /ist (creative|signature) bei gewähltem .* nicht als abweichung/], ['enh.value', /enhanced ohne konkreten/], ['enh.skip', /enhanced fehlt ohne begründung/],
    ['variant.incomplete', /(minimal|enhanced) fehlt oder ist unvollständig/], ['effort.missing', /aufwandsschätzung fehlt/], ['effort.low', /wirkt unrealistisch niedrig/], ['effort.recording', /liegt unter der tatsächlichen aufnahmedauer/],
    ['effort.over', /überschreitet den korridor/], ['effort.under', /liegt unter dem korridor/], ['effort.chosen', /überschreitet den zeitkorridor der gewählten stufe/], ['effort.recording_missing', /aufnahmeumfang nicht angegeben/],
    ['video.missing', /^videodauer fehlt/], ['video.range', /videodauer .* außerhalb des formatrahmens/], ['area.missing', /^bereich fehlt: (.*)/, 1], ['req.missing', /movement requirement nicht erfüllt: (.*)/, 1],
    ['req.none', /movement requirements dieser sequenz nicht erfasst/], ['move.ref', /bewegungsreferenz nicht auflösbar/], ['lang.mode', /texte geliefert, obwohl|sprache oder text vorgesehen, aber/], ['schema', /antwort wich vom schema ab/],
    ['lead.changed', /leitidee verändert/], ['idea.weak', /stuft die ausgangsidee selbst als schwach ein/], ['goal.conflict', /konflikt zwischen ziel und inszenierung/], ['hook.change', /visueller einstieg weicht ab/]];
  const stripPre = (s) => String(s || '').replace(/^(do-versprechen|do):\s*/i, 'DO: ');
  function fkeys(scope, sev, text) {
    const t = stripPre(text), low = t.toLowerCase();
    // „Dosierung im Video fehlt für Schritt 2 (…), Schritt 6 (…)“ → je Schritt ein eigener Befund
    if (/dosierung im video fehlt für/.test(low)) { const parts = t.split(/,\s*(?=Schritt \d+)/).map(p => p.replace(/^.*?(Schritt \d+)/, '$1')); return parts.map(p => ({ key: scope + '|do.step#' + ((p.match(/Schritt (\d+)/) || [])[1] || '?'), scope, sev, text: p.trim(), raw: String(text).replace(/:.*$/, '') + ': ' + p.trim() })); }
    for (const [kind, re, g] of FKIND) { const m = low.match(re); if (m) return [{ key: scope + '|' + kind + (g ? '#' + norm(m[g]) : ''), scope, sev, text: t, raw: String(text) }]; }
    return [{ key: scope + '|x#' + norm(t), scope, sev, text: t, raw: String(text) }];
  }
  // Alle Befunde eines Prüfstands (aktuell oder historisch) als Liste mit stabilen Schlüsseln
  function findingsOf(t) {
    if (!t) return [];
    const out = []; (t.errors || []).forEach(e => out.push(...fkeys('gemeinsam', 'Fehler', e))); (t.hints || []).forEach(e => out.push(...fkeys('gemeinsam', 'Hinweis', e)));
    Object.entries(t.perVariant || t.variants || {}).forEach(([k, x]) => { (x.errors || []).forEach(e => out.push(...fkeys(k, 'Fehler', e))); (x.block || []).forEach(e => out.push(...fkeys(k, 'Blockade', e)));
      (x.hints || []).forEach(e => out.push(...fkeys(k, 'Hinweis', e))); (x.todo || []).forEach(e => out.push(...fkeys(k, 'offen', e))); });
    const seen = new Set(); return out.filter(f => !seen.has(f.key) && seen.add(f.key));
  }
  const RELEVANT = ['Fehler', 'Blockade', 'offen'];
  // Vergleich zweier Prüfstände: unverändert, umformuliert, entfallen, neu, geänderte Bewertung
  function compareFindings(a, b, opt) {
    const only = (opt && opt.all) ? null : RELEVANT, A = findingsOf(a), B = findingsOf(b), bm = new Map(B.map(f => [f.key, f])), am = new Map(A.map(f => [f.key, f]));
    const keep = (f) => !only || only.includes(f.sev);
    const r = { unchanged: [], reworded: [], gone: [], added: [], changed: [] };
    A.forEach(f => { const g = bm.get(f.key); if (!g) { if (keep(f)) r.gone.push(f); return; }
      if (f.sev !== g.sev && (keep(f) || keep(g))) r.changed.push({ ...g, before: f.sev, beforeText: f.text });
      else if (!keep(g)) return; else if (f.raw === g.raw) r.unchanged.push(g); else r.reworded.push({ ...g, beforeText: f.raw }); });
    B.forEach(g => { if (!am.has(g.key) && keep(g)) r.added.push(g); });
    return r;
  }
  // Beruht ein Review auf Prüfbefunden, die der aktuelle Prüfer anders sieht? (Review bleibt unverändert; nur Kennzeichnung)
  // corrected = tatsächlich entfallene Befunde. Umformulierte, weiter bestehende Mängel gelten nie als korrigiert.
  function reviewBasis(v) {
    if (!v || !v.review || !v.tech) return null;
    const seen = v.review.techSeen || ((v.techHistory || [])[0]) || null; if (!seen) return null;
    const c = compareFindings(seen, v.tech);
    if (!c.gone.length && !c.added.length && !c.changed.length && !c.reworded.length) return null;
    return { corrected: c.gone.map(f => f.text), gone: c.gone, added: c.added, changed: c.changed, reworded: c.reworded, unchanged: c.unchanged, seenEngine: seen.engine, nowEngine: v.tech.engine };
  }
  // Review gegen aktuelle Befunde: ein Review darf einen bestehenden DO-Mangel nicht als erfüllt ausweisen (Anzeige; das Review bleibt unverändert)
  function reviewConflicts(v) {
    if (!v || !v.review || !v.tech) return [];
    const doF = findingsOf(v.tech).filter(f => RELEVANT.includes(f.sev) && /\|do\./.test(f.key));
    return v.review.doCheck && v.review.doCheck.fulfilled === 'erfüllt' && doF.length ? [{ kind: 'do', text: 'Das Review bewertet das DO-Ziel als erfüllt, die technische Prüfung meldet weiterhin: ' + doF.map(f => (f.scope !== 'gemeinsam' ? f.scope + ': ' : '') + f.text).join(' · ') + '. Das DO-Ziel gilt deshalb nicht als vollständig erfüllt.' }] : [];
  }
  // Stand einer Revision gegenüber ihrer Basis, live mit dem aktuellen Prüfer (beide Versionen gleich geprüft), plus Review-Status der neuen Version
  function revisionStatus(dev, n) {
    const v = verOf(dev, n); if (!v || v.base == null) return null; const b = verOf(dev, v.base); if (!b) return null;
    const c = compareFindings(b.tech, v.tech), cr = creativeOf(dev, n), sameEngine = !!(b.tech && v.tech && b.tech.engine === v.tech.engine);
    // Zum Zeitpunkt der Revision behobene Befunde, die der aktuelle Prüfer auch in der Basis nicht mehr meldet (geänderte Regel, z. B. „je Seite“)
    const at = (v.meta || {}).revisionCheck || null, baseKeys = new Set(findingsOf(b.tech).map(f => f.key));
    const ruleChanged = at ? (at.fixed || []).filter(tx => { const m = String(tx).match(/^(MINIMAL|ENHANCED): (.*)$/); return fkeys(m ? m[1] : 'gemeinsam', 'Fehler', m ? m[2] : tx).every(f => !baseKeys.has(f.key)); }) : [];
    return { version: n, base: v.base, by: v.by, techDone: !!v.tech, engine: (v.tech || {}).engine || null, sameEngine, fixed: c.gone, remaining: c.unchanged.concat(c.reworded), added: c.added, changed: c.changed,
      atRevision: at, ruleChanged, reviewOwn: !!v.review, reviewPending: !v.review, reviewOf: cr.of || null, verdict: v.review ? v.review.verdict : null };
  }
  // Abgleich der KI-Versionsnotiz mit den tatsächlichen Daten (Korrekturrunde Abschnitt 4). Verbindlich ist das automatisch ermittelte
  // Änderungsprotokoll; die Notiz ist redaktionelle Beschreibung. Geprüft wird nur Deterministisches: genannte Bereiche gegen den Feldvergleich,
  // „unverändert/bleibt“-Aussagen, Zeitangaben gegen bekannte Zeiten, genannte Geräte gegen das Equipment. Alles andere bleibt ausdrücklich ungeprüft.
  const NOTE_UNCHANGED = { concept: /leitidee|kreativkonzept/i, dramaturgy: /dramaturgie/i, visual: /visuell|licht|bildgestaltung/i, language: /sprache|overlay|schlusssatz|eröffnungssatz|hook/i, sound: /sound|musik|originalton/i, caption: /caption/i, minimal: /\bminimal\b/i, enhanced: /\benhanced\b/i };
  function noteCheck(dev, n, snap, pf) {
    const v = verOf(dev, n); if (!v) return null; const note = String(v.why || ''); if (!note.trim()) return { status: 'keine Notiz', findings: [], unchecked: false };
    const fNow = full(dev, n), A = fNow.ok ? fNow.areas : {}, prev = v.base != null ? (full(dev, v.base).areas || {}) : null, findings = [];
    if (prev) {
      noteMismatch(note, v.changed || []).forEach(k => findings.push('nennt „' + AREA_NAME[k] + '“ als geändert, der Feldvergleich zeigt keine Änderung'));
      note.split(/(?<=[.;])\s+/).forEach(s => { if (!/unverändert|bleibt|bleiben|beibehalten|nicht angefasst/i.test(s)) return;
        Object.keys(NOTE_UNCHANGED).forEach(k => { if (!NOTE_UNCHANGED[k].test(s) || !(v.changed || []).includes(k)) return;
          if (k === 'concept' && /leitidee/i.test(s) && !/kreativkonzept/i.test(s) && hash(((prev.concept || {}).lead)) === hash(((A.concept || {}).lead))) return;
          findings.push('nennt „' + AREA_NAME[k] + '“ als unverändert, der Feldvergleich zeigt eine Änderung'); }); });
    }
    // Zeitangaben der Notiz gegen Zeiten, die in dieser Version oder der Sequenz tatsächlich vorkommen
    const known = new Set(); const addT = (x) => { if (x != null && isFinite(+x)) known.add(Math.round(+x)); };
    const cpA = A.concept || {}; addT(cpA.videoSec); addT((dev.idea || {}).videoSec); if (prev) addT((prev.concept || {}).videoSec);
    if (snap) { addT(snap.trainSec); addT(snap.videoSec); (snap.items || []).forEach(x => CE.timeClaims(x.d).forEach(c => { addT(c.lo); addT(c.hi); })); }
    [A, prev || {}].forEach(X => { ((X.dramaturgy || {}).flow || []).forEach(f => { addT(f.from); addT(f.to); addT(+f.to - +f.from); CE.timeClaims(f.what).forEach(c => { addT(c.lo); addT(c.hi); }); CE.timeClaims((X.dramaturgy || {}).note).forEach(c => { addT(c.lo); addT(c.hi); }); });
      ((X.language || {}).lines || []).forEach(l => { addT(l.from); addT(l.to); }); ['minimal', 'enhanced'].forEach(k => { const vv = X[k]; if (isVariant(vv)) { (vv.shots || []).forEach(s => { addT(s.from); addT(s.to); addT(+s.to - +s.from); }); (vv.minutes || []).forEach(m => addT(+m * 60)); } }); });
    const near = (x) => [...known].some(k => Math.abs(k - x) <= Math.max(1, x * 0.03));
    CE.timeClaims(note).forEach(c => { if (!near(c.lo) || !near(c.hi)) findings.push('Zeitangabe „' + c.raw + '“ kommt im Konzept nicht vor'); });
    // Geräte, die die Notiz nennt, müssen im Equipment oder in einer Einstellung vorkommen
    const gearAll = ['minimal', 'enhanced'].flatMap(k => isVariant(A[k]) ? (A[k].equipment || []).map(g => g.item).concat((A[k].shots || []).map(s => s.camera)) : []).filter(Boolean);
    ((pf || {}).items || []).forEach(it => { const names = [it.name, it.alias].filter(Boolean); if (!names.some(nm => norm(nm).length > 3 && norm(note).includes(norm(nm)))) return;
      if (!gearAll.some(g => CE.gearMatch(g, it.name) || (norm(it.alias) && norm(g).includes(norm(it.alias))))) findings.push('nennt „' + it.name + '“, das in keiner Variante eingeplant ist'); });
    const unchecked = true; // inhaltliche Freitext-Aussagen (z. B. „Das Bild beginnt mit …“) sind ohne KI nicht zuverlässig prüfbar
    return { status: findings.length ? 'Widerspruch' : 'keine deterministischen Widersprüche', findings: [...new Set(findings)], unchecked, note };
  }
  // Manuelle Bearbeitung: neue Version, kein KI-Aufruf; Review der Vorgängerversion gilt als veraltet
  function manualEdit(dev0, area, value, { now, why }, ctx) {
    const dev = clone(dev0); const base = dev.selected; const f = full(dev, base); if (!f.ok) return { dev: dev0, error: 'Basisversion nicht rekonstruierbar' };
    const areas = { ...f.areas, [area]: clone(value) };
    if (hash(areas[area]) === hash(f.areas[area])) return { dev: dev0, unchanged: true };
    const v = makeVersion(dev, base, areas, { now, by: 'manuell', why: why || 'Manuelle Änderung: ' + AREA_NAME[area], meta: { claims: ((verOf(dev, base) || {}).meta || {}).claims || [] } });
    dev.versions.push(v); recheck(dev, v.n, ctx); dev.selected = v.n; if (area === 'concept' && value && value.title) dev.title = value.title;
    if ((dev.editorial || {}).status === 'freigegeben') dev.editorial = { ...dev.editorial, status: 'ausgewählt', history: (dev.editorial.history || []).concat([{ at: now, status: 'ausgewählt', note: 'Freigabe galt Version ' + dev.editorial.version + '; neue Version ' + v.n }]) };
    return { dev: prune(dev).dev, version: v.n };
  }
  function setEditorial(dev0, status, now, note) {
    if (!EDITORIAL.includes(status)) return dev0; const dev = clone(dev0);
    dev.editorial = { status, version: status === 'freigegeben' ? dev.selected : (dev.editorial || {}).version, variant: status === 'freigegeben' ? dev.variant : (dev.editorial || {}).variant,
      history: ((dev0.editorial || {}).history || []).concat([{ at: now, status, version: dev.selected, variant: dev.variant, ...(note ? { note } : {}) }]) };
    if (status !== 'freigegeben' && dev0.editorial && dev0.editorial.status === 'freigegeben') { dev.editorial.version = null; dev.editorial.variant = null; }
    return dev;
  }
  const setVariant = (dev0, variant, now) => { const dev = clone(dev0); dev.variant = variant; dev.variantHistory = (dev.variantHistory || []).concat([{ at: now, variant, version: dev.selected }]); return dev; };
  const setVersion = (dev0, n, now) => { const dev = clone(dev0); if (verOf(dev, n)) { dev.selected = n; dev.selHistory = (dev.selHistory || []).concat([{ at: now, version: n, by: 'nutzer' }]); } return dev; };
  function confirm(dev0, key, now, ctx) { const dev = clone(dev0); dev.confirmed = { ...(dev.confirmed || {}), [key]: { at: now, by: 'Oliver' } }; (dev.versions || []).forEach(v => recheck(dev, v.n, ctx)); return dev; }
  // Vergleich zweier Versionen: geänderte Bereiche, Herkunft, Begründung, Prüfungen
  function compare(dev, a, b) {
    const A = full(dev, a), B = full(dev, b); if (!A.ok || !B.ok) return { error: 'Version nicht rekonstruierbar' };
    const changed = AREAS.filter(k => hash(A.areas[k]) !== hash(B.areas[k]));
    const vb = verOf(dev, b);
    return { a, b, changed, kept: AREAS.filter(k => !changed.includes(k)), variants: changed.filter(k => k === 'minimal' || k === 'enhanced').map(k => k.toUpperCase()),
      by: vb.by, why: vb.why, tech: [((verOf(dev, a) || {}).tech || {}).status, (vb.tech || {}).status], creative: [creativeOf(dev, a).status, creativeOf(dev, b).status],
      texts: changed.map(k => ({ area: k, before: CE.clip(txt(A.areas[k]), 400), after: CE.clip(txt(B.areas[k]), 400) })) };
  }
  // Abhängigkeiten einer gewünschten Änderung (ohne die Ziele selbst)
  const dependents = (targets) => [...new Set((targets || []).flatMap(t => DEPS[t] || []))].filter(x => !(targets || []).includes(x));

  // ---------- Parameter für die KI-Aufträge ----------
  function paramsFor(rec, dev, op, state) {
    const snap = snapOf(rec, state), pf = CE.profileOf(state), req = CE.reqOfSnap(snap);
    const base = { mode: op.kind, format: snap ? snap.format : null, idea: dev.idea, hard: rec.params.hard || [], soft: rec.params.soft || [], wish: rec.params.wish || null,
      settings: { effort: dev.settings.effort, autoRevision: !!dev.settings.autoRevision, wish: dev.settings.wish || '' },
      sequence: snap ? CE.describe(snap) : '', trainLabel: snap ? CE.fmtSec(snap.trainSec) : '–', fullVideoLabel: snap ? CE.fmtSec(snap.videoSec) : '–', rest: snap && snap.rest != null ? snap.rest : null,
      requirements: req.state === 'erfasst' ? { excl: (req.excl || []).map(k => EXCL_LABEL[k] || k), equip: req.equip || [], space: req.space, status: (req.status || []).map(x => x.label + ': ' + x.status) } : { state: req.state },
      profile: CE.profileText(pf) };
    const cur = dev.selected != null ? full(dev, dev.selected) : null;
    if (op.kind === 'review' || op.kind === 'review2') {
      const v = verOf(dev, op.forVersion), f = full(dev, op.forVersion), t = (v && v.tech) || {};
      // Kreative Alternative: das Review erhält die Vorlage und bewertet den tatsächlichen Unterschied; Familie: das Ausgangskonzept (eigenständig verständlich?)
      const src = (dev.kind === 'alternative' || dev.kind === 'familie') ? devOf(rec, dev.parentDev) : null, sf = src && src.selected != null ? full(src, src.selected) : null;
      const srcSum = sf && sf.ok ? { title: sf.areas.concept.title, lead: sf.areas.concept.lead, effect: sf.areas.concept.effect, expression: sf.areas.concept.expression, principle: (sf.areas.dramaturgy || {}).principle,
        flow: ((sf.areas.dramaturgy || {}).flow || []).map(x => x.from + '–' + x.to + ': ' + x.what), language: (sf.areas.language || {}).mode + ': ' + ((sf.areas.language || {}).lines || []).map(l => l.text).join(' / '),
        staging: (sf.areas.minimal || {}).staging, shots: ((sf.areas.minimal || {}).shots || []).map(x => x.n + '. ' + x.camera + ', ' + x.framing + ', ' + x.movement + ': ' + x.action) } : null;
      return { ...base, devKind: dev.kind, source: srcSum, familyInstruction: dev.kind === 'familie' ? ((dev.chain || {}).instruction || '') : null, concept: f.areas, tech: { status: t.status, errors: t.errors, hints: t.hints, confirmations: (t.confirmations || []).filter(x => x.open).map(x => x.text),
        variants: Object.fromEntries(Object.entries(t.perVariant || {}).map(([k, x]) => [k, { status: x.status, errors: x.errors, prereq: (x.prereq || []).filter(p => p.open).map(p => p.text), block: x.block, todo: x.todo || [] }])) } };
    }
    if (['regen', 'apply', 'revision'].includes(op.kind)) {
      const f = full(dev, op.forVersion);
      return { ...base, concept: f.areas, targets: op.targets, protectedAreas: AREAS.filter(k => !op.targets.includes(k)), excluded: op.excluded || [], incomplete: op.incomplete || [], suggestions: op.suggestions || [], instruction: op.instruction || '' };
    }
    if (op.kind === 'alternative') { const src = devOf(rec, dev.parentDev), sf = src && src.selected != null ? full(src, src.selected).areas : null;
      return { ...base, instruction: op.instruction || '', previous: sf ? { title: (sf.concept || {}).title, lead: (sf.concept || {}).lead, expression: (sf.concept || {}).expression, effect: (sf.concept || {}).effect, staging: (sf.minimal || {}).staging } : null }; }
    if (op.kind === 'family') { const src = devOf(rec, dev.parentDev), sf = src && src.selected != null ? full(src, src.selected).areas : null;
      return { ...base, instruction: op.instruction || '', source: sf ? { title: (sf.concept || {}).title, lead: (sf.concept || {}).lead, effect: (sf.concept || {}).effect, variant: src.variant, shots: ((sf[VARIANT_KEY[src.variant]] || sf.minimal || {}).shots || []).map(s => s.n + '. ' + s.from + '–' + s.to + ' Sek. ' + s.camera + ', ' + s.framing + ', ' + s.movement + ': ' + s.action) } : null }; }
    return { ...base, current: cur && cur.ok ? cur.areas : null };
  }

  // ---------- Ergebnisse übernehmen ----------
  const FULL_MODES = ['develop', 'alternative', 'family'];
  function applyResult(rec, dev, op, json, ctx, now) {
    if (op.kind === 'review' || op.kind === 'review2') {
      const v = verOf(dev, op.forVersion); if (!v) return { error: 'Geprüfte Version fehlt' };
      v.review = { op: op.id, at: now, forHash: versionHash(v), techSeen: v.tech ? techSum(v.tech) : null, ...clone(json) }; return { version: v.n };
    }
    const meta = { claims: json.claims || [], followUps: json.followUps || [], changeNote: json.changeNote || '', selfAssessment: json.selfAssessment || '', footage: json.footage || null, ...(json.sharedFootage ? { sharedFootage: json.sharedFootage } : {}), ...((json.schemaNotes || []).length ? { schemaNotes: json.schemaNotes } : {}) };
    if (FULL_MODES.includes(op.kind)) {
      const missing = AREAS.filter(k => json[k] === undefined || json[k] === null);
      if (missing.length) return { error: 'Ausarbeitung unvollständig: ' + missing.map(k => AREA_NAME[k]).join(', ') };
      const areas = {}; AREAS.forEach(k => { areas[k] = clone(json[k]); });
      const v = makeVersion(dev, null, areas, { now, by: op.kind === 'develop' ? 'ki' : op.kind, op: op.id, why: json.changeNote || OP_NAME[op.kind], meta });
      dev.versions.push(v); recheck(dev, v.n, ctx); dev.selected = v.n; dev.title = (areas.concept || {}).title || null; return { version: v.n };
    }
    // Selektive Änderung: nur Zielbereiche aus der Antwort, alle anderen Bereiche unverändert aus der Basis (Schutz durch Konstruktion)
    const f = full(dev, op.forVersion); if (!f.ok) return { error: 'Basisversion nicht rekonstruierbar' };
    const missing = op.targets.filter(k => json[k] === undefined);
    if (missing.length) return { error: 'Antwort ohne Zielbereich: ' + missing.map(k => AREA_NAME[k]).join(', ') };
    const ignored = AREAS.filter(k => !op.targets.includes(k) && json[k] !== undefined && hash(json[k]) !== hash(f.areas[k]));
    const areas = { ...f.areas }; op.targets.forEach(k => { areas[k] = clone(json[k]); });
    if (op.targets.includes('enhanced') && json.enhanced === null) areas.enhanced = { skip: 'Bei der Überarbeitung entfallen' };
    // Keine inhaltliche Änderung: keine neue Version (kein leerer Versionsstand), der Auftrag bleibt mit Hinweis protokolliert
    if (op.targets.every(k => hash(areas[k]) === hash(f.areas[k]))) { op.note = 'Keine inhaltliche Änderung in ' + op.targets.map(k => AREA_NAME[k]).join(', '); return { version: op.forVersion, unchanged: true, ignored }; }
    const v = makeVersion(dev, op.forVersion, areas, { now, by: op.kind === 'regen' ? 'regeneration' : op.kind === 'apply' ? 'review-umsetzung' : 'revision', op: op.id, why: json.changeNote || OP_NAME[op.kind],
      meta: { ...meta, claims: (json.claims || []).length ? json.claims : (((verOf(dev, op.forVersion) || {}).meta || {}).claims || []), ignored } });
    dev.versions.push(v); recheck(dev, v.n, ctx);
    // Nachprüfung: ist der ursprüngliche technische Mangel tatsächlich behoben? (kreative Wirkung prüft erst ein neues Review)
    // Basis mit demselben Prüfer neu bewerten, damit „behoben“ nicht aus einem Prüferwechsel entsteht; Vergleich über stabile Befundarten
    const bv = verOf(dev, op.forVersion); if (bv && bv.tech && bv.tech.engine !== CE.VERSION) recheck(dev, op.forVersion, ctx);
    const cmpF = compareFindings((bv || {}).tech, v.tech);
    v.meta.revisionCheck = { fixed: cmpF.gone.map(f => f.text), remaining: cmpF.unchanged.concat(cmpF.reworded).map(f => f.text), added: cmpF.added.map(f => f.text), suggestions: op.suggestionIds || [], engine: CE.VERSION };
    const mm = noteMismatch(json.changeNote, v.changed); if (mm.length) v.meta.noteMismatch = mm.map(k => AREA_NAME[k]);
    if (op.kind === 'apply' && (op.suggestions || []).some(t => DO_RE.test(t)) && v.meta.revisionCheck.remaining.concat(v.meta.revisionCheck.added).some(e => /DO:/.test(e))) op.note = 'DO-Mangel nach der Umsetzung nicht vollständig behoben';
    // Auswahl: Eine ungültige neue Fassung verdrängt nie eine gültige. Bei der automatischen Revision entscheidet erst das erneute Review.
    const prevBad = ((verOf(dev, op.forVersion) || {}).tech || {}).status === 'ungültig';
    if (op.kind !== 'revision' && (v.tech.status !== 'ungültig' || prevBad)) dev.selected = v.n;
    if (areas.concept && areas.concept.title) dev.title = areas.concept.title;
    return { version: v.n, ignored };
  }

  // ---------- Ablauf mit Aufträgen, Serverbestätigung und Wiederaufnahme ----------
  // deps: { get(recId) → aktueller Konzeptsatz, patch(recId, fn(rec) → rec), state() → App-Zustand, ki(type, params, jobId), poll(jobId, type),
  //         ensureSaved(pred(state)) → 'ok' | Grund, uid(), now(), usage(type, d, phase, run), cost(entries) }
  const opOf = (dev, opId) => (dev.ops || []).find(o => o.id === opId) || null;
  const failedCost = (o) => (o.failed || []).reduce((n, f) => n + (f.cost || 0), 0);
  function patchDev(deps, recId, devId, fn) { return deps.patch(recId, (r) => { const d = devOf(r, devId); if (d) fn(d, r); return r; }); }
  function addOp(deps, recId, devId, kind, extra) {
    const op = { id: 'op-' + deps.uid(), kind, type: OP_TYPE[kind], status: 'offen', created: deps.now(), ...(extra || {}) };
    patchDev(deps, recId, devId, d => { d.ops = (d.ops || []).concat([op]); }); return op.id;
  }
  async function runOp(recId, devId, opId, deps) {
    const rec0 = deps.get(recId), dev0 = devOf(rec0, devId), op0 = dev0 && opOf(dev0, opId);
    if (!op0) return { error: 'Auftrag nicht gefunden' };
    if (op0.status === 'fertig') return { ok: true };
    const P = (fn) => patchDev(deps, recId, devId, (d, r) => { const o = opOf(d, opId); if (o) fn(o, d, r); });
    const pollable = op0.jobId && (op0.status === 'läuft' || (op0.status === 'Fehler' && op0.error && POLLABLE.includes(op0.error.stage)));
    let d;
    try {
      if (pollable) { P(o => { o.status = 'läuft'; delete o.error; o.resumed = (o.resumed || 0) + 1; }); d = await deps.poll(op0.jobId, op0.type, { resume: true }); }
      else {
        const params = paramsFor(rec0, dev0, op0, deps.state());
        const jobId = 'cd-' + Date.now().toString(36) + '-' + deps.uid();
        P(o => { o.jobId = jobId; o.status = 'läuft'; o.startedAt = deps.now(); delete o.error; });
        // Der Auftrag startet erst, wenn der Server die Auftragsreferenz bestätigt hat (Wiederaufnahme auch auf einem anderen Gerät)
        const ok = await deps.ensureSaved(st => { const r = (st.labConcepts || []).find(x => x.id === recId), dv = r && devOf(r, devId), o = dv && opOf(dv, opId); return !!(o && o.jobId === jobId); });
        if (ok !== 'ok') { P(o => { o.status = 'nicht gestartet'; o.error = { stage: 'sync', error: 'Auftragsreferenz nicht vom Server bestätigt (' + ok + '). Kein KI-Auftrag gestartet, keine Kosten.' }; o.finishedAt = deps.now(); }); return { error: 'nicht gestartet' }; }
        d = await deps.ki(op0.type, params, jobId);
      }
    } catch (e) {
      const er = e.rec ? { stage: e.rec.stage, error: e.rec.error } : { stage: 'intern', error: e.message };
      P(o => { o.status = 'Fehler'; o.error = er; o.finishedAt = deps.now();
        if (!POLLABLE.includes(er.stage)) { const u = e.rec ? deps.usage(o.type, e.rec, DEV_PHASE + ' · ' + OP_NAME[o.kind] + ' · Fehler', recId) : []; o.failed = (o.failed || []).concat([{ jobId: o.jobId, error: er, usage: u, cost: deps.cost(u) }]); }
        o.cost = failedCost(o); });
      return { error: er.error, stage: er.stage };
    }
    const now = deps.now(); let res = {};
    deps.patch(recId, (r) => { const dv = devOf(r, devId), o = dv && opOf(dv, opId); if (!o || o.status === 'fertig') return r;
      o.usage = deps.usage(o.type, d, DEV_PHASE + ' · ' + OP_NAME[o.kind], recId); o.cost = deps.cost(o.usage) + failedCost(o); o.aiMs = d.ms || null; o.truncRetry = !!d.truncRetry;
      o.finishedAt = now; o.ms = Date.parse(now) - Date.parse(o.startedAt || now);
      res = applyResult(r, dv, o, d.json, { snap: snapOf(r, deps.state()), pf: CE.profileOf(deps.state()), format: (r.moveRef || {}).format }, now);
      if (res.error) { o.status = 'ungültig'; o.error = { stage: 'ergebnis', error: res.error }; } else { o.status = 'fertig'; o.resultVersion = res.version; }
      const pr = prune(dv); if (pr.removed.length) Object.assign(dv, pr.dev);
      return r; });
    return res.error ? { error: res.error } : { ok: true, version: res.version };
  }
  // Automatische Revision nur bei konkretem, behebbarem Bedarf, ohne Eingriff in Bewegung, Anforderungen oder Leitidee
  const REVISE_STOP = ['Kreative Leitidee grundsätzlich hinterfragen', 'Zur ursprünglichen Ideenauswahl zurückkehren', 'Konzept beibehalten'];
  function revisionPlan(review) {
    if (!review || review.verdict === 'überzeugend' || REVISE_STOP.includes(review.recommendation)) return null;
    const s = (review.suggestions || []).filter(x => x.severity === 'hoch' && x.correctable && (x.areas || []).length && !(x.areas || []).includes('concept'));
    if (!s.length) return null;
    return { targets: [...new Set(s.flatMap(x => x.areas))].filter(k => AREAS.includes(k)), suggestions: s.map(x => x.text) };
  }
  const RANK = { 'überzeugend': 2, 'Verbesserungsbedarf': 1, 'nicht überzeugend': 0 };
  // Standardablauf: Ausarbeitung → technische Prüfung → unabhängiges Review → (nur mit Automatik) höchstens eine Revision → Prüfung → bei Bedarf erneutes Review
  async function proceed(recId, devId, deps) {
    for (let guard = 0; guard < 8; guard++) {
      const rec = deps.get(recId), dev = rec && devOf(rec, devId); if (!dev || !dev.chain || dev.chain.done) return;
      const ops = dev.ops || [], ofKind = (k) => ops.filter(o => o.kind === k).pop();
      const running = ops.find(o => o.status === 'läuft' || (o.status === 'Fehler' && o.error && POLLABLE.includes(o.error.stage) && o.jobId));
      if (running) { const r = await runOp(recId, devId, running.id, deps); if (r.error) return r; continue; }
      const first = ofKind(dev.chain.first);
      if (!first) { const id = addOp(deps, recId, devId, dev.chain.first, { instruction: dev.chain.instruction || '' }); const r = await runOp(recId, devId, id, deps); if (r.error) return r; continue; }
      if (first.status !== 'fertig') return { error: 'Ausarbeitung nicht abgeschlossen' };
      const v1 = first.resultVersion, rv = ops.find(o => o.kind === 'review' && o.forVersion === v1);
      if (!rv) { const id = addOp(deps, recId, devId, 'review', { forVersion: v1 }); const r = await runOp(recId, devId, id, deps); if (r.error) { finishChain(deps, recId, devId, 'Review fehlgeschlagen; die Ausarbeitung bleibt erhalten'); return r; } continue; }
      if (rv.status !== 'fertig') { finishChain(deps, recId, devId, 'Review nicht abgeschlossen'); return; }
      const plan = dev.settings.autoRevision ? revisionPlan((verOf(dev, v1) || {}).review) : null;
      const rev = ofKind('revision');
      if (plan && !rev) { const id = addOp(deps, recId, devId, 'revision', { forVersion: v1, targets: plan.targets, suggestions: plan.suggestions, instruction: 'Automatische Revision nach dem Creative Review' }); await runOp(recId, devId, id, deps); continue; }
      if (rev && rev.status === 'fertig') {
        const v2 = rev.resultVersion, t2 = (verOf(dev, v2) || {}).tech || {};
        if (t2.status === 'ungültig') { finishChain(deps, recId, devId, 'Revision technisch ungültig; die geprüfte Fassung ' + v1 + ' bleibt ausgewählt', v1); return; }
        const r2 = ops.find(o => o.kind === 'review2' && o.forVersion === v2);
        if (!r2) { const id = addOp(deps, recId, devId, 'review2', { forVersion: v2 }); await runOp(recId, devId, id, deps); continue; }
        const a = RANK[((verOf(dev, v1) || {}).review || {}).verdict], b = RANK[((verOf(dev, v2) || {}).review || {}).verdict];
        if (r2.status === 'fertig' && b != null && a != null && b >= a) { finishChain(deps, recId, devId, 'Revision gewählt: technisch gültig und im erneuten Review nicht schwächer (' + ((verOf(dev, v2) || {}).review || {}).verdict + ')', v2); return; }
        finishChain(deps, recId, devId, r2.status === 'fertig' ? 'Ursprüngliche Fassung bleibt: Revision im erneuten Review schwächer' : 'Erneutes Review fehlgeschlagen; geprüfte Fassung ' + v1 + ' bleibt ausgewählt', v1); return;
      }
      finishChain(deps, recId, devId, plan === null && dev.settings.autoRevision ? 'Keine automatische Revision: kein konkret behebbarer schwerer Mangel' : null); return;
    }
  }
  function finishChain(deps, recId, devId, note, select) { patchDev(deps, recId, devId, d => { d.chain = { ...d.chain, done: true, note: note || null, at: deps.now() }; if (select != null && verOf(d, select)) d.selected = select; }); }

  // Öffentliche Abläufe
  async function develop(recId, { ideaKey, settings, kind, parentDev, family, instruction }, deps) {
    const rec = deps.get(recId); const st = deps.state(); const can = canDevelop(rec, st); if (!can.ok) return { error: can.why };
    const dev = newDev(rec, { ideaKey, kind: kind || 'ausarbeitung', settings, parentDev, family: kind === 'familie' ? (family || 'fam-' + deps.uid()) : null, now: deps.now(), uid: deps.uid });
    dev.chain = { first: kind === 'alternative' ? 'alternative' : kind === 'familie' ? 'family' : 'develop', instruction: instruction || '', started: deps.now() };
    if (kind === 'familie' && parentDev) deps.patch(recId, r => { const src = devOf(r, parentDev); if (src && !src.family) src.family = dev.family; return r; });
    deps.patch(recId, r => { r.devs = (r.devs || []).concat([dev]); return r; });
    const out = await proceed(recId, dev.id, deps); return { devId: dev.id, ...(out || {}) };
  }
  // Fortsetzen: laufende oder unklare Aufträge werden nur abgefragt; danach läuft die Kette weiter
  async function resume(recId, devId, deps) { const rec = deps.get(recId), dev = devOf(rec, devId); if (!dev) return { error: 'Ausarbeitung nicht gefunden' };
    if (dev.chain && !dev.chain.done) return proceed(recId, devId, deps);
    const o = (dev.ops || []).find(x => x.status === 'läuft' || (x.status === 'Fehler' && x.error && POLLABLE.includes(x.error.stage) && x.jobId)); if (o) return runOp(recId, devId, o.id, deps); return { ok: true }; }
  // Einzelaufträge der schrittweisen Arbeitsweise
  async function single(recId, devId, kind, extra, deps) {
    const dev = devOf(deps.get(recId), devId); if (!dev || dev.selected == null) return { error: 'Keine Version vorhanden' };
    if ((dev.ops || []).some(o => o.status === 'läuft')) return { error: 'Es läuft bereits ein Auftrag' };
    const id = addOp(deps, recId, devId, kind, { forVersion: dev.selected, ...(extra || {}) }); return runOp(recId, devId, id, deps);
  }
  const regenerate = (recId, devId, targets, instruction, deps) => targets && targets.length ? single(recId, devId, 'regen', { targets: targets.filter(k => AREAS.includes(k)), instruction: instruction || '' }, deps) : Promise.resolve({ error: 'Kein Bereich gewählt' });
  // Umfang einer Review-Umsetzung vor dem kostenpflichtigen Aufruf: Bereiche aus den Empfehlungen, notwendige Abhängigkeiten (mit Grund),
  // mögliche Folgeänderungen; von Oliver ausgeschlossene Bereiche bleiben unverändert, nicht vollständig umsetzbare Empfehlungen werden benannt.
  function applyPlan(dev, picked, exclude) {
    const rv = creativeOf(dev, dev.selected).review; if (!rv) return { error: 'Kein Review zur aktuellen Fassung' };
    const s = (rv.suggestions || []).filter((x, i) => (picked || []).includes(x.id || String(i)));
    const f = full(dev, dev.selected), enhOn = f.ok && isVariant(f.areas.enhanced);
    const fromS = [...new Set(s.flatMap(x => x.areas || []))].filter(k => AREAS.includes(k) && (k !== 'enhanced' || enhOn));
    const req = [];
    const add = (a, why, sid) => { if (!AREAS.includes(a) || fromS.includes(a) || (a === 'enhanced' && !enhOn)) return; const r = req.find(x => x.area === a);
      if (r) { if (!r.why.includes(why)) r.why.push(why); if (!r.sids.includes(sid)) r.sids.push(sid); } else req.push({ area: a, why: [why], sids: [sid] }); };
    s.forEach(x => { const sid = x.id;
      if (DO_RE.test(x.text)) ['dramaturgy', 'language', 'minimal', 'enhanced'].forEach(a => add(a, 'DO und Dosierung betreffen Dramaturgie, Sprache/Overlays, Regie und beide Varianten', sid));
      if (PROD_RE.test(x.text)) (x.variant === 'MINIMAL' ? ['minimal'] : x.variant === 'ENHANCED' ? ['enhanced'] : x.variant === 'beide' ? ['minimal', 'enhanced'] : []).forEach(a => add(a, 'Produktionsthema der Empfehlung betrifft ' + a.toUpperCase(), sid)); });
    const base = fromS.concat(req.map(r => r.area)), ex = new Set((exclude || []).filter(k => AREAS.includes(k)));
    const optional = dependents(base).filter(k => k !== 'enhanced' || enhOn).map(k => ({ area: k, why: base.filter(x => (DEPS[x] || []).includes(k)).map(x => DEP_NOTE[x]) }));
    const targets = base.filter(k => !ex.has(k));
    const incomplete = s.map(x => ({ id: x.id, missing: (x.areas || []).concat(req.filter(r => r.sids.includes(x.id)).map(r => r.area)).filter(a => ex.has(a)) })).filter(x => x.missing.length);
    return { suggestions: s, fromSuggestions: fromS, required: req, optional, excluded: [...ex], targets, incomplete };
  }
  function applySuggestions(recId, devId, picked, extraTargets, deps, opt) {
    const dev = devOf(deps.get(recId), devId); if (!dev) return Promise.resolve({ error: 'Ausarbeitung nicht gefunden' });
    const pl = applyPlan(dev, picked, (opt || {}).exclude); if (pl.error) return Promise.resolve(pl);
    const ex = new Set(pl.excluded), targets = [...new Set(pl.targets.concat(extraTargets || []))].filter(k => AREAS.includes(k) && !ex.has(k));
    if (!targets.length) return Promise.resolve({ error: 'Keine Empfehlung mit Zielbereich gewählt' });
    const nIncomplete = pl.incomplete.map(x => x.id + ' (ohne ' + x.missing.map(a => AREA_NAME[a]).join(', ') + ')');
    return single(recId, devId, 'apply', { targets, suggestions: pl.suggestions.map(x => x.text), suggestionIds: pl.suggestions.map(x => x.id), excluded: pl.excluded, required: pl.required, incomplete: nIncomplete }, deps);
  }
  const review = (recId, devId, deps) => single(recId, devId, 'review', {}, deps);
  const retryOp = (recId, devId, opId, deps) => { deps.patch(recId, r => { const d = devOf(r, devId), o = d && opOf(d, opId); if (o) { o.retries = (o.retries || 0) + 1; o.failed = (o.failed || []).concat(o.jobId && o.status !== 'nicht gestartet' ? [{ jobId: o.jobId, error: o.error, usage: [], cost: 0, abandoned: true }] : []); o.jobId = null; o.status = 'offen'; delete o.error; } if (d && d.chain) d.chain.done = false; return r; });
    const dev = devOf(deps.get(recId), devId); return dev && dev.chain ? proceed(recId, devId, deps) : runOp(recId, devId, opId, deps); };

  // Rohantwort eines fehlgeschlagenen Auftrags ohne neuen KI-Aufruf erneut verarbeiten (Korrekturauftrag Abschnitt 15). Die Kosten des
  // ursprünglichen Aufrufs bleiben einmal gebucht; ein Review startet danach nicht automatisch.
  const REPROCESSABLE = ['schema', 'abgeschnitten', 'format', 'ergebnis'];
  async function reprocessOp(recId, devId, opId, deps) {
    const dev = devOf(deps.get(recId), devId), o0 = dev && opOf(dev, opId);
    if (!o0 || !o0.jobId && !(o0.failed || []).length) return { error: 'Auftrag ohne gespeicherte Rohantwort' };
    if (!deps.reprocess) return { error: 'Neuverarbeitung nicht verfügbar' };
    const jobId = o0.jobId || (o0.failed || []).slice(-1)[0].jobId;
    let d; try { d = await deps.reprocess(jobId, o0.type); } catch (e) { d = { status: 'error', error: e.message }; }
    const now = deps.now();
    if (!d || d.status !== 'done') { patchDev(deps, recId, devId, dv => { const o = opOf(dv, opId); if (o) o.reprocess = (o.reprocess || []).concat([{ at: now, ok: false, error: (d && d.error) || 'unbekannt', engine: CE.VERSION }]); }); return { error: 'Rohantwort weiterhin nicht verarbeitbar: ' + ((d && d.error) || 'unbekannt') }; }
    let res = {};
    deps.patch(recId, (r) => { const dv = devOf(r, devId), o = dv && opOf(dv, opId); if (!o) return r;
      const fe = (o.failed || []).filter(x => x.jobId === jobId).pop(); if (fe) fe.recovered = now;
      o.usage = (fe && fe.usage) || o.usage || []; o.cost = failedCost(o); o.reprocess = (o.reprocess || []).concat([{ at: now, ok: true, engine: CE.VERSION }]); o.finishedAt = now;
      res = applyResult(r, dv, o, d.json, { snap: snapOf(r, deps.state()), pf: CE.profileOf(deps.state()), format: (r.moveRef || {}).format }, now);
      if (res.error) { o.status = 'ungültig'; o.error = { stage: 'ergebnis', error: res.error }; } else { o.status = 'fertig'; delete o.error; o.resultVersion = res.version; o.note = 'Rohantwort ohne neuen KI-Aufruf verarbeitet'; }
      if (dv.chain && !dv.chain.done) dv.chain = { ...dv.chain, done: true, at: now, note: 'Rohantwort ohne KI erneut verarbeitet. Das Creative Review startet nicht automatisch (1 KI-Aufruf, nur auf Wunsch).' };
      return r; });
    return res.error ? { error: res.error } : { ok: true, version: res.version };
  }

  // ---------- Kennzahlen ----------
  const devCost = (dev) => (dev.ops || []).reduce((t, o) => t + (o.cost || 0), 0);
  const devMs = (dev) => (dev.ops || []).reduce((t, o) => t + (o.ms || 0), 0);
  const sizes = (dev) => ({ total: CE.bytes(dev), versions: (dev.versions || []).map(v => ({ n: v.n, bytes: CE.bytes(v), review: v.review ? CE.bytes(v.review) : 0, enhanced: v.areas && v.areas.enhanced ? CE.bytes(v.areas.enhanced) : 0 })) });

  return { AREAS, SHARED, AREA_NAME, VARIANT_KEY, DEPS, DEP_NOTE, EDITORIAL, OP_NAME, OP_TYPE, POLLABLE, PREREQ, MAX_VERSIONS, hash, stable, full, makeVersion, versionHash, protectedSet, prune, chainOf,
    ideaRef, canDevelop, snapOf, check, creativeOf, readiness, newDev, manualEdit, setEditorial, setVariant, setVersion, confirm, compare, dependents, paramsFor, applyResult, revisionPlan,
    runOp, develop, resume, regenerate, applySuggestions, applyPlan, review, retryOp, reprocessOp, REPROCESSABLE, devOf, verOf, devCost, devMs, sizes, recheck, recheckAll, reviewBasis, allErrors, isVariant, diffSummary,
    findingsOf, compareFindings, reviewConflicts, revisionStatus, noteCheck, durClaims, effortFloor, tagsOf };
})();
