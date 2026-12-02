// Automatisierte Tests für den LAB-Kern (node tests/lab_core.test.js). Deckt die Fehlerbilder aus Live-Test 01 ab.
const fs = require('fs'), path = require('path'), assert = require('assert');
eval(fs.readFileSync(path.join(__dirname, '../src/lab_lib.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../src/lab_core.js'), 'utf8') + ';global.LAB=LAB;global.LAB_LIB=LAB_LIB;');
const L = global.LAB; let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const rv = {}; const e = id => L.eff(id, rv);

t('Overlay übernimmt die Dosis aus dem Datenfeld, Zahlen im Overlay-Text werden entfernt', () => {
  const m = e('r001-1');
  assert.strictEqual(L.overlayText({ label: 'Arsch hoch. 20x', dose: 30 }, m, 'M'), 'Arsch hoch. 30x');
  assert.strictEqual(L.overlayText({ label: 'Drehen 30 Sek. je Seite', dose: 60 }, e('r001-5'), 'S'), 'Drehen. 1 Min. je Seite');
  assert.strictEqual(L.overlayText({ label: 'Rücken durchbewegen 8x', dose: 10 }, e('al3'), 'M'), 'Rücken durchbewegen. 10x');
  assert.strictEqual(L.overlayText({ label: 'Kurz liegenbleiben. 45 Sekunden', dose: 60 }, e('ya2'), 'S'), 'Kurz liegenbleiben. 1 Min.');
});
t('Manuelle Dosisänderung ändert Overlay und Übungsdauer', () => {
  const items = [{ id: 'r001-1', dose: 20, label: 'Arsch hoch' }];
  const a = L.validate(items, { format: 'M' }, rv).exerciseSec, b = L.validate([{ ...items[0], dose: 30 }], { format: 'M' }, rv).exerciseSec;
  assert.ok(b > a); assert.strictEqual(L.overlayText({ ...items[0], dose: 30 }, e('r001-1'), 'M'), 'Arsch hoch. 30x');
});
t('Fehlende Dosis = Mitte des Bereichs, nicht Maximum', () => {
  const m = e('ya2'); const d = L.doseFor(m, 'S'); assert.strictEqual(L.resolvedDose(m, 'S', {}, null), Math.round((d.min + d.max) / 2));
});
t('Daily Moves 5 Minuten: Anpassung trifft die Zieldauer (±15 %)', () => {
  const items = ['r001-1', 'r001-2', 'kr10', 'al3', 'af5', 'st3'].map(id => ({ id, dose: null }));
  const before = L.validate(items, { format: 'M' }, rv).exerciseSec;
  const f = L.fitToTarget(items, { format: 'M', targetSec: 300 }, rv);
  const after = L.validate(f.items, { format: 'M' }, rv).exerciseSec;
  console.log('   vorher', before, 'nachher', after, f.notes);
  assert.ok(Math.abs(after - 300) <= 45);
});
t('Daily Stretch 3 Minuten mit vielen Haltungen: Bewegungen werden entfernt statt 7,6 Min. auszugeben', () => {
  const items = ['r001-3', 'r001-4', 'r001-5', 'r001-6', 'ya2', 'st2', 'st9', 'al6'].map(id => ({ id, dose: null }));
  const f = L.fitToTarget(items, { format: 'S', targetSec: 180 }, rv);
  const after = L.validate(f.items, { format: 'S' }, rv).exerciseSec;
  console.log('   ', items.length, '→', f.items.length, 'Bewegungen,', after, 'Sek.', f.notes);
  assert.ok(after <= 180 * 1.15); assert.ok(f.items.length >= 3);
});
t('Mini Flow 60 Sek. Echtzeit: Übung = Video ≈ 60 Sek.', () => {
  const items = ['ya3', 'ya4', 'ya5', 'ya25', 'ya12'].map(id => ({ id, dose: null }));
  const f = L.fitToTarget(items, { format: 'F', targetSec: 60, realtime: true }, rv);
  const v = L.validate(f.items, { format: 'F', realtime: true, targetSec: 60, videoTarget: 60 }, rv);
  console.log('   Übung', v.exerciseSec, 'Video', v.videoSec, f.notes);
  assert.strictEqual(v.exerciseSec, v.videoSec); assert.ok(Math.abs(v.exerciseSec - 60) <= 15);
});
t('Videolänge: Clips + Einstieg, direkt gesprochenes Statement zählt, Voiceover nicht doppelt', () => {
  const items = [{ id: 'r001-1', clip: 10 }, { id: 'r001-2', clip: 10 }];
  assert.strictEqual(L.validate(items, { format: 'S' }, rv).videoSec, 22);
  assert.strictEqual(L.validate(items, { format: 'S', statementPlan: { mode: 'direkt', at: 'Anfang', sec: 6 } }, rv).videoSec, 28);
  assert.strictEqual(L.validate(items, { format: 'S', statementPlan: { mode: 'voiceover', at: 'über der Bewegung', sec: 6 } }, rv).videoSec, 22);
});
t('Zeitangabe in Hook/Caption gegen Berechnung', () => {
  const c = L.checkClaims({ hook: '5 Minuten. Mehr nicht.', caption: 'Drei Minuten für deinen Rücken' }, { exerciseSec: 450, videoSec: 30 });
  assert.strictEqual(c.length, 2); assert.ok(/5 Minuten/.test(c[0].text)); assert.ok(/Drei Minuten/.test(c[1].text)); // Zahlwörter werden seit P1-a erkannt
  assert.strictEqual(L.checkClaims({ hook: '5 Minuten' }, { exerciseSec: 290, videoSec: 30 }).length, 0);
});
t('Gruppierung nach Lage bei Daily Stretch', () => {
  const g = L.groupByPosition(['r001-1', 'al3', 'r001-3', 'ya2', 'r001-4'].map(id => ({ id })), rv);
  assert.deepStrictEqual(g.items.map(x => x.id), ['r001-1', 'r001-3', 'r001-4', 'al3', 'ya2']); assert.ok(g.changed);
});
t('Übergang Vierfüßler → tiefe Hocke beschreibt die Fußbewegung', () => {
  const tr = L.transition(e('al3'), e('st6'), { format: 'S' });
  assert.ok(/Füße/.test(tr.text.join(' ')), tr.text.join(' '));
});
t('Übergänge in beide Richtungen unterschiedlich beschrieben', () => {
  const a = L.transition(e('yin-hrf'), e('ya9'), {}).text.join(' '), b = L.transition(e('ya9'), e('yin-hrf'), {}).text.join(' ');
  assert.ok(!/Langsam ablegen/.test(a)); assert.notStrictEqual(a, b);
});
t('Prüfkategorien: fehlende Freigabe beeinflusst das technische Ergebnis nicht', () => {
  const items = ['r001-1', 'r001-2'].map(id => ({ id }));
  const v = L.validate(items, { format: 'M' }, rv);
  assert.strictEqual(v.label, 'PLAUSIBEL'); assert.strictEqual(v.unapproved, 2);
  assert.ok(v.issues.every(x => x.cat));
});
t('Dosis außerhalb des Bereichs wird als Dosierung markiert', () => {
  const v = L.validate([{ id: 'r001-1', dose: 300 }], { format: 'M' }, rv);
  assert.ok(v.issues.some(x => x.cat === 'dosierung'));
});
t('Unbekannte ID ist nicht zulässig', () => { assert.strictEqual(L.validate([{ id: 'erfunden' }, { id: 'r001-1' }], { format: 'S' }, rv).label, 'UNGEEIGNET'); });
t('Wortbudget: 15 Sek. ≈ 27 Wörter', () => { assert.strictEqual(L.wordBudget(15), 27); });

// ---------- P1-a: Zeitmodell und natürliche Dosierung ----------
const FLOW = ['lab-highplank', 'ya1', 'af5', 'ya4', 'ya5', 'st6'].map(id => ({ id }));
const optF = { format: 'F', realtime: true, targetSec: 60, videoTarget: 60, level: 3 };
t('Zeitaufschlüsselung: jede Sekunde genau einmal, Summe = Übungsdauer', () => {
  const v = L.validate(FLOW, optF, rv);
  const tl = v.timeline; assert.strictEqual(tl.length, FLOW.length);
  tl.forEach(x => assert.strictEqual(x.total, x.move + x.side + x.trans));
  assert.strictEqual(v.exerciseSec, tl.reduce((s, x) => s + x.total, 0));
  assert.strictEqual(v.exerciseSec, v.moveSec + v.sideSec + v.transSec);
  assert.strictEqual(tl[0].trans, 0, 'erste Bewegung hat keinen Übergang davor');
});
t('Übergang: Summe der Dauer je Übergangsschritt (Standard nach Qualität 3/4/6 Sek.), 2 Sek. ohne Positionswechsel', () => {
  const v = L.validate(FLOW, optF, rv);
  v.trans.forEach((tr, i) => { const exp = tr.free ? 0 : tr.steps.length ? tr.steps.reduce((s, x) => s + ({ 1: 3, 2: 4, 3: 6 })[x.q], 0) : 2; assert.strictEqual(v.timeline[i + 1].trans + (tr.sideSwitch ? 0 : 0), tr.sideSwitch ? 0 : exp); });
});
t('Echtzeit: Video = Übung, ohne Statement', () => { const v = L.validate(FLOW, optF, rv); assert.strictEqual(v.videoSec, v.exerciseSec); });
t('Echtzeit mit direktem Statement am Anfang: Video = Übung + Statement', () => {
  const v = L.validate(FLOW, { ...optF, statementPlan: { mode: 'direkt', at: 'Anfang', sec: 6 } }, rv); assert.strictEqual(v.videoSec, v.exerciseSec + 6);
});
t('Ausschnitt-Video: Clips + Einstieg, unabhängig von der Übungsdauer', () => {
  const items = ['r001-1', 'r001-3', 'al3'].map(id => ({ id, clip: 8 }));
  const v = L.validate(items, { format: 'S', targetSec: 180, videoTarget: 26 }, rv);
  assert.strictEqual(v.videoSec, 24 + 2); assert.ok(v.exerciseSec > 60);
});
t('Natürliche Dosierung: nur Werte aus der Stufenliste', () => {
  assert.strictEqual(L.naturalDose({ t: 'w', min: 5, max: 30 }, 17), 15);
  assert.strictEqual(L.naturalDose({ t: 'w', min: 5, max: 30 }, 11), 10);
  assert.strictEqual(L.naturalDose({ t: 's', min: 20, max: 60 }, 35), 30);
  assert.strictEqual(L.naturalDose({ t: 'w', min: 6, max: 9 }, 7), 6);
  assert.strictEqual(L.naturalDose({ t: 'w', min: 7, max: 7 }, 9), 7, 'Bereich ohne Stufenwert: Bereichsgrenze');
});
t('Zielanpassung erzeugt nur natürliche Werte im erlaubten Bereich', () => {
  ['S', 'M'].forEach(fmt => {
    const c = L.MOVES.filter(m => m.fmt.includes(fmt) && L.doseFor(m, fmt)).slice(0, 6).map(m => ({ id: m.id, dose: 17 }));
    const f = L.fitToTarget(c, { format: fmt, targetSec: 300 }, rv);
    f.items.forEach(it => { const d = L.doseFor(L.BY_ID[it.id], fmt); assert.ok(L.ladder(d).includes(it.dose), fmt + ' ' + it.id + ' ' + it.dose); });
  });
});
t('Zielanpassung Daily Stretch 3 Min.: im Korridor oder mit Hinweis', () => {
  const c = ['r001-2', 'r001-3', 'st9', 'al3', 'ya2'].map(id => ({ id }));
  const f = L.fitToTarget(c, { format: 'S', targetSec: 180 }, rv);
  const ex = L.validate(f.items, { format: 'S', targetSec: 180 }, rv).exerciseSec; const [lo, hi] = L.corridor(180, false);
  assert.ok((ex >= lo && ex <= hi) || f.notes.length, ex + ' ' + f.notes);
});
t('Mini Flow 60 Sek. Echtzeit: Übergänge zählen bei der Anpassung mit', () => {
  const f = L.fitToTarget(FLOW, optF, rv); const v = L.validate(f.items, optF, rv); const [lo, hi] = L.corridor(60, true);
  assert.ok((v.exerciseSec >= lo && v.exerciseSec <= hi) || f.notes.length, v.exerciseSec + ' ' + f.notes);
  assert.ok(v.transSec > 0);
});
t('Zeitangaben als Zahlwort werden erkannt', () => {
  assert.deepStrictEqual(L.timeClaims('Drei Minuten. Eine halbe Minute. zwanzig Sekunden. Seit Minuten').map(x => x.sec), [180, 30, 20]);
});

// ---------- P1-b/c: Seitenlogik, Blöcke, Übergangsgraph ----------
const oF = { format: 'F', realtime: true, level: 3 };
t('Down Dog → Beast: direkt über Knie beugen, nicht über die Hocke', () => {
  const tr = L.transition(e('ya1'), e('af5'), oF); assert.deepStrictEqual(tr.route, ['DD', 'BE']); assert.ok(/Knie beugen/.test(tr.steps[0].text));
});
t('Beast → Warrior II: über den Ausfallschritt, nicht über Hocke und Stand', () => {
  const tr = L.transition(e('af5'), e('ya4'), oF); assert.ok(!tr.route.includes('HO') && !tr.route.includes('ST'), tr.route.join('>')); assert.ok(tr.route.includes('LU') || tr.route.includes('DD'), tr.route.join('>')); // seit V3 auch Beast → Down Dog → Step-through in Warrior II
});
t('Seitenblock: Warrior II rechts → Triangle rechts ohne Seitenwechsel', () => {
  const tr = L.transition(e('ya4'), e('ya5'), oF, 'R', 'R'); assert.strictEqual(tr.steps.length, 1); assert.ok(!tr.sideSwitch);
});
t('Seitenwechsel zwischen zwei Positionen mit führendem Bein läuft über eine neutrale Position', () => {
  const tr = L.transition(e('ya5'), e('ya4'), oF, 'R', 'L'); assert.ok(tr.sideSwitch);
  assert.ok(tr.route.slice(1, -1).some(p => !L.LEAD.includes(p)), tr.route.join('>'));
});
t('Einseitige Schritte: halbe Zeit, kein Seitenwechsel in der Bewegung', () => {
  const m = e('ya4'); assert.strictEqual(L.moveSec(m, 'F', {}, 5, 'R'), 5); assert.strictEqual(L.moveSec(m, 'F', {}, 5), 10);
  assert.strictEqual(L.sideSec(m, 'R'), 0); assert.strictEqual(L.sideSec(m), 3);
});
t('Fehlende Gegenseite und ungleiche Dosis werden gemeldet', () => {
  let v = L.validate([{ id: 'ya4', side: 'R' }, { id: 'ya5', side: 'R' }, { id: 'ya4', side: 'L' }], oF, rv);
  assert.ok(v.issues.some(x => x.cat === 'seite' && /Triangle: links fehlt/.test(x.text)));
  v = L.validate([{ id: 'ya4', side: 'R', dose: 5 }, { id: 'ya4', side: 'L', dose: 8 }], oF, rv);
  assert.ok(v.issues.some(x => x.cat === 'seite' && /rechts 5, links 8/.test(x.text)));
  v = L.validate([{ id: 'ya1', side: 'R' }], oF, rv); assert.ok(v.issues.some(x => x.cat === 'seite' && /beidseitig/.test(x.text)));
});
t('Vollständiger gespiegelter Block: keine Seitenfehler, Dosis rechts = links nach Anpassung', () => {
  const items = [{ id: 'ya1' }, { id: 'ya4', side: 'R' }, { id: 'ya5', side: 'R' }, { id: 'ya4', side: 'L' }, { id: 'ya5', side: 'L' }];
  const f = L.fitToTarget(items, { ...oF, targetSec: 60 }, rv); const v = L.validate(f.items, { ...oF, targetSec: 60 }, rv);
  assert.ok(!v.issues.some(x => x.cat === 'seite'), JSON.stringify(v.issues.filter(x => x.cat === 'seite')));
});
t('Übergang ohne Freigabe: als Daten-Hinweis, ändert das technische Label nicht', () => {
  const items = [{ id: 'ya1' }, { id: 'af5' }];
  const v = L.validate(items, oF, rv); assert.ok(v.unapprovedTrans >= 1); assert.notStrictEqual(v.label, 'UNGEEIGNET');
  const v2 = L.validate(items, oF, { __edges: { 'DD>BE': { status: 'frei' } } }); assert.strictEqual(v2.unapprovedTrans, 0); assert.strictEqual(v2.label, v.label);
});
t('Abgelehnter Übergang wird nicht mehr verwendet', () => {
  const tr = L.transition(e('ya1'), e('af5'), { ...oF, edgeReview: { 'DD>BE': { status: 'abgelehnt' } } });
  assert.notDeepStrictEqual(tr.route, ['DD', 'BE']);
});
t('Korrigierter Übergangstext aus der Prüfung wird angezeigt', () => {
  const tr = L.transition(e('ya1'), e('af5'), { ...oF, edgeReview: { 'DD>BE': { status: 'frei', text: 'Knie beugen, Gesäß zurück' } } });
  assert.strictEqual(tr.steps[0].text, 'Knie beugen, Gesäß zurück');
});
t('Alte gespeicherte Ideen ohne Seitenangabe rechnen wie bisher (beide Seiten je Schritt)', () => {
  const v = L.validate([{ id: 'ya4', dose: 5 }], { format: 'F', realtime: true }, rv); assert.strictEqual(v.timeline[0].move, 10); assert.strictEqual(v.timeline[0].side, 3);
});
t('Overlay bei einseitigem Schritt nennt die Seite statt „je Seite“', () => {
  assert.strictEqual(L.overlayText({ label: 'Öffnen', dose: 5, side: 'R' }, e('ya4'), 'F'), 'Öffnen. 5 Sek. rechts');
});

// ---------- Bibliothek V3 ----------
const L0 = (() => { eval(fs.readFileSync(path.join(__dirname, '../src/lab_core.js'), 'utf8').replace('const LIB = typeof LAB_LIB', 'const LIB = null && typeof LAB_LIB') + ';global.__L0=LAB;'); return global.__L0; })();
t('V3 rückwärtskompatibel: alle bisherigen Bewegungen unverändert (Ausführung, Version v, Positionen, Dosis, Belastung)', () => {
  assert.strictEqual(L0.MOVES.length, 235);
  L0.MOVES.forEach(a => { const b = L.BY_ID[a.id]; assert.ok(b, a.id); ['v', 'name', 'pos', 'inp', 'out', 'art', 'side', 'count', 'lvl', 'prio', 'fmt'].forEach(k => assert.deepStrictEqual(b[k], a[k], a.id + '.' + k)); assert.deepStrictEqual(b.doses, a.doses, a.id); assert.deepStrictEqual(b.load, a.load, a.id); });
});
t('V3 rückwärtskompatibel: Prüfstände bleiben gültig (Freigabe mit v bleibt frei, Alias setzt nichts zurück)', () => {
  const review = { ya1: { status: 'frei', v: L0.BY_ID.ya1.v }, 'lab-highplank': { status: 'frei', v: L0.BY_ID['lab-highplank'].v } };
  assert.strictEqual(L.eff('ya1', review).review, 'frei'); assert.strictEqual(L.eff('ya1', review).jogaName, 'Inverted V');
  assert.strictEqual(L.eff('lab-highplank', review).review, 'frei');
});
t('V3 rückwärtskompatibel: alle bisherigen Übergangs-IDs bestehen mit gleichem Text; Prüfstand aus labEdgeReview gilt weiter', () => {
  Object.keys(L0.EDGE_DIR).forEach(k => { assert.ok(L.EDGE_DIR[k], k); assert.strictEqual(L.EDGE_DIR[k].text, L0.EDGE_DIR[k].text, k); });
  assert.strictEqual(L.edgeEff('DD>BE', { 'DD>BE': { status: 'frei', text: 'Knie beugen' } }).review, 'frei');
  assert.strictEqual(L.edgeEff('DD>BE', { 'DD>BE': { status: 'frei', text: 'Knie beugen' } }).text, 'Knie beugen');
});
t('V3 rückwärtskompatibel: gespeicherte Idee (alte Schrittform) lässt sich weiter prüfen', () => {
  const old = [{ id: 'r001-1', dose: 20, clip: 6, label: 'Arsch hoch' }, { id: 'r001-3', dose: 15, clip: 6 }, { id: 'ya4', side: 'R' }, { id: 'ya4', side: 'L' }];
  const v = L.validate(old, { format: 'M', targetSec: 120, videoTarget: 30 }, {}); assert.ok(v.timeline.length === 4 && v.exerciseSec > 0);
});
t('Ebene C: Kantenrichtungen sind Verbindungselemente mit Art und Dauer; Dauer aus der Prüfung gilt', () => {
  const e = L.EDGE_DIR['DD>BE']; assert.strictEqual(e.layer, 'C'); assert.ok(['organisch', 'funktionell'].includes(e.kind)); assert.ok(e.sec >= 2);
  const tr = L.transition(e2('ya1'), e2('af5'), { edgeReview: { 'DD>BE': { status: 'frei', sec: 2 } } }); assert.strictEqual(L.validate([{ id: 'ya1' }, { id: 'af5' }], { format: 'F', realtime: true, edgeReview: { 'DD>BE': { status: 'frei', sec: 2 } } }, {}).timeline[1].trans, 2); assert.strictEqual(tr.steps[0].sec, 2);
});
function e2(id) { return L.eff(id, {}); }
t('Verbindungselement: kompatible Position → keine zusätzliche Übergangszeit; Positionswechsel nötig → zählt weiter', () => {
  let v = L.validate([{ id: 'lab-highplank' }, { id: 'v3-chaturanga', variant: 'knie' }, { id: 'v3-cobra' }], { format: 'F', realtime: true }, {});
  assert.strictEqual(v.timeline[1].trans, 0); assert.strictEqual(v.timeline[2].trans, 0);
  v = L.validate([{ id: 'ya1' }, { id: 'v3-chaturanga', variant: 'knie' }], { format: 'F', realtime: true }, {});
  assert.ok(v.timeline[1].trans > 0, 'Down Dog → Plank muss gezählt werden');
});
t('Seitenwechsel getrennt ausgewiesen, nicht doppelt als Übergang', () => {
  const v = L.validate([{ id: 'ya4', side: 'R' }, { id: 'ya5', side: 'R' }, { id: 'ya4', side: 'L' }, { id: 'ya5', side: 'L' }], { format: 'F', realtime: true }, {});
  const z = v.timeline[2]; assert.strictEqual(z.trans, 0); assert.ok(z.side > 0);
  assert.strictEqual(v.exerciseSec, v.moveSec + v.sideSec + v.transSec); assert.ok(v.sideSec > 0);
});
t('Varianten: eigene Position/Level/Belastung, eigener Prüfstand; Pflicht-Variante ohne Wahl ist prüfbedürftig', () => {
  const k = L.effItem({ id: 'v3-deeplunge', variant: 'knie' }, {}), h = L.effItem({ id: 'v3-deeplunge', variant: 'hoch' }, {});
  assert.strictEqual(k.pos, 'LL'); assert.strictEqual(h.pos, 'LU'); assert.ok(h.lvl > k.lvl); assert.strictEqual(h.name, 'Deep Lunge – Knie angehoben');
  assert.strictEqual(L.effItem({ id: 'v3-deeplunge', variant: 'knie' }, { 'v3-deeplunge#knie': { status: 'frei' } }).variantReview, 'frei');
  const v = L.validate([{ id: 'v3-deeplunge', side: 'R' }, { id: 'v3-deeplunge', side: 'L' }], { format: 'F', realtime: true }, {});
  assert.ok(v.issues.some(x => /Variante nicht festgelegt/.test(x.text))); assert.notStrictEqual(v.label, 'UNGEEIGNET');
});
t('Belastung: einmal je Strecke, nach Dauer und Intensität (kurzer Sonnengruß ohne Handgelenk-Warnung)', () => {
  const sa = L.validateCombo('k-sun-a', {}, {}); assert.ok(!sa.issues.some(x => /Handgelenke/.test(x.text)), JSON.stringify(sa.issues.map(x => x.text)));
  const long = [{ id: 'lab-highplank', dose: 60 }, { id: 'kr3', dose: 60 }].map(x => x);
  const v = L.validate(long, { format: 'M' }, {}); const w = v.issues.filter(x => /am Stück/.test(x.text)); const areas = w.map(x => x.text.split(':')[0]);
  assert.strictEqual(new Set(areas).size, areas.length, 'je Bereich nur eine Meldung');
});
t('Gleiche Hinweise werden zusammengefasst', () => {
  const v = L.validateCombo('k-sun-b', {}, {}); const texts = v.issues.map(x => x.status + x.text); assert.strictEqual(new Set(texts).size, texts.length);
});
t('Kombinationen: Sonnengruß A Stand → Stand, Flow Link als Verbindungselement Plank → Down Dog, Sonnengruß B mit offenen Punkten', () => {
  const a = L.validateCombo('k-sun-a', {}, {}); assert.strictEqual(a.start, 'ST'); assert.strictEqual(a.end, 'ST'); assert.notStrictEqual(a.label, 'UNGEEIGNET');
  const fl = L.BY_COMBO['k-flowlink']; assert.ok(fl.roles.includes('C')); const f = L.validateCombo('k-flowlink', {}, {}); assert.strictEqual(f.start, 'PL'); assert.strictEqual(f.end, 'DD');
  const b = L.validateCombo('k-sun-b', {}, {}); assert.ok(b.issues.some(x => /Variante nicht festgelegt/.test(x.text))); assert.ok(L.BY_COMBO['k-sun-b'].openNotes.length >= 2);
  assert.strictEqual(L.validateCombo('k-sun-a', {}, { 'combo:k-sun-a': { status: 'frei' } }).comboReview, 'frei');
});
t('Neue V3-Datensätze: offen, mit Herkunft und Paket; keine automatische Freigabe', () => {
  L.MOVES.filter(m => m.lib === 3).forEach(m => { assert.strictEqual(L.eff(m.id, {}).review, 'offen'); assert.ok(m.source && m.source.length, m.id); assert.ok(m.pkg, m.id); });
  L.COMBOS.forEach(c => { assert.strictEqual(L.validateCombo(c.id, {}, {}).comboReview, 'offen'); assert.ok(c.source && c.source.length); });
});

// ---------- Rückmeldung zu PR #27 ----------
t('Atemzüge: Atemzyklus 4/6/8 Sek. (Standard 6), App-Einstellung hat Vorrang', () => {
  assert.deepStrictEqual([L.breathSec('dynamisch'), L.breathSec('normal'), L.breathSec('ruhig'), L.breathSec()], [4, 6, 8, 6]);
  const a = L.validateCombo('k-sun-a', {}, {}); const dd = a.items.findIndex(x => x.breaths); assert.strictEqual(a.timeline[dd].move, 30);
  const b = L.validateCombo('k-sun-a', { __breath: { normal: 8 } }, {}); assert.strictEqual(b.timeline[dd].move, 40);
});
t('Sonnengruß B: Ground und Flight eindeutig verschieden (Variante, Cobra/Upward Dog, Level, Belastung); Original bleibt gekennzeichnet', () => {
  const g = L.validateCombo('k-sun-b-ground', {}, {}), f = L.validateCombo('k-sun-b-flight', {}, {});
  const ids = (v) => v.items.map(x => x.id + (x.variant ? '#' + x.variant : ''));
  assert.ok(ids(g).includes('v3-chaturanga#knie') && ids(g).includes('v3-cobra') && !ids(g).includes('r001-8'));
  assert.ok(ids(f).includes('v3-chaturanga#voll') && ids(f).includes('r001-8') && !ids(f).includes('v3-cobra'));
  assert.ok(f.lvl > g.lvl);
  assert.ok(L.BY_COMBO['k-sun-b-ground'].derivedFrom && L.BY_COMBO['k-sun-b'].openNotes.some(x => /Originalquelle/.test(x)));
});
t('Kombination: Freigabe gilt nur für die freigegebene Version', () => {
  const c = L.BY_COMBO['k-sun-a']; const old = c.v; c.v = 2;
  assert.strictEqual(L.validateCombo('k-sun-a', {}, { 'combo:k-sun-a': { status: 'frei', v: 1 } }).comboReview, 'offen');
  assert.strictEqual(L.validateCombo('k-sun-a', {}, { 'combo:k-sun-a': { status: 'frei', v: 2 } }).comboReview, 'frei'); c.v = old;
});
t('Vorgemerktes Pendel: unvollständig, fehlende Bausteine nicht ausführbar', () => {
  const v = L.validateCombo('k-pendel', {}, {}); assert.strictEqual(v.label, 'UNVOLLSTÄNDIG'); assert.ok(v.open.length >= 3); assert.ok(L.BY_COMBO['k-pendel'].candidate);
  assert.ok(L.LIB.principles.HUB);
});
console.log(n, 'Tests bestanden');
