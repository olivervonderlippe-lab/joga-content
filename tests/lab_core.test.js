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
t('V3 rückwärtskompatibel: alle bisherigen Bewegungen unverändert, außer den ausdrücklich korrigierten (02.12.) – diese mit höherer Version', () => {
  assert.strictEqual(L0.MOVES.length, 235);
  const patched = L.LIB.patches.map(p => p.id);
  patched.forEach(id => assert.ok(L.BY_ID[id].v > L0.BY_ID[id].v, id + ': Version erhöht'));
  L0.MOVES.filter(a => !patched.includes(a.id)).forEach(a => { const b = L.BY_ID[a.id]; assert.ok(b, a.id); ['v', 'name', 'pos', 'inp', 'out', 'art', 'side', 'count', 'lvl', 'prio', 'fmt'].forEach(k => assert.deepStrictEqual(b[k], a[k], a.id + '.' + k)); assert.deepStrictEqual(b.doses, a.doses, a.id); assert.deepStrictEqual(b.load, a.load, a.id); });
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
  let v = L.validate([{ id: 'lab-highplank' }, { id: 'v3-chaturanga', variant: 'voll' }, { id: 'r001-8' }], { format: 'F', realtime: true }, {});
  assert.strictEqual(v.timeline[1].trans, 0, 'Plank → Chaturanga voll: gleiche Position, Verbindungselement');
  assert.strictEqual(v.trans[1].steps.length, 1, 'Chaturanga voll → Upward Dog direkt, ein Schritt, kein Umweg über die Bauchlage');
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
  assert.strictEqual(L.validateCombo('k-sun-a', {}, { 'combo:k-sun-a': { status: 'frei', v: 2 } }).comboReview, 'frei');
});
t('Neue V3-Datensätze: offen, mit Herkunft und Paket; frei nur mit ausdrücklicher schriftlicher Freigabe', () => {
  const ok = new Set(L.LIB.approvals.map(a => a.key));
  L.MOVES.filter(m => m.lib === 3).forEach(m => { assert.strictEqual(L.eff(m.id, {}).review, ok.has(m.id) ? 'frei' : 'offen', m.id); assert.ok(m.source && m.source.length, m.id); assert.ok(m.pkg, m.id); });
  L.COMBOS.forEach(c => { assert.strictEqual(L.validateCombo(c.id, {}, {}).comboReview, ok.has('combo:' + c.id) ? 'frei' : 'offen', c.id); assert.ok(c.source && c.source.length); });
});

// ---------- Rückmeldung zu PR #27 ----------
t('Atemzüge: Atemzyklus 4/5/8 Sek. (Standard 5 seit 02.12.), App-Einstellung hat Vorrang', () => {
  assert.deepStrictEqual([L.breathSec('dynamisch'), L.breathSec('normal'), L.breathSec('ruhig'), L.breathSec()], [4, 5, 8, 5]);
  const a = L.validateCombo('k-sun-a', {}, {}); const dd = a.items.findIndex(x => x.breaths); assert.strictEqual(a.timeline[dd].move, 25);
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

// ---------- Fachliche Prüfung 02.12. ----------
t('Technische Körperzustände: unterscheidbar innerhalb derselben Positionsfamilie', () => {
  const pairs = [['af2', 'BE-L'], ['v3-fold', 'v3-halflift'], ['ya15', 'v3-chair'], ['ya4', 'v3-reverse'], ['ya4', 'v3-sideangle'], ['v3-reverse', 'v3-sideangle'], ['lab-babykobra', 'v3-cobra'], ['r001-3', 'ya7'], ['st1', 'st4']];
  pairs.forEach(([a, b]) => { const sa = L.BY_ID[a].state, sb = L.BY_ID[b] ? L.BY_ID[b].state : b; assert.notStrictEqual(sa, sb, a + ' / ' + b); assert.strictEqual(L.statePos(sa), L.statePos(sb), a + ' / ' + b + ' gleiche Familie'); });
  assert.notStrictEqual(L.STATES.BE.weight, L.STATES['BE-L'].weight, 'Beast / Loaded Beast: Gewichtsverteilung verschieden');
  assert.notStrictEqual(L.BY_ID.af3.pos, L.BY_ID['lab-reverse-table'].pos, 'Crab und Reverse Tabletop bereits eigene Positionen');
  assert.strictEqual(L.BY_ID.st4.state, 'LL-C'); assert.strictEqual(L.BY_ID.af5.endState, 'BE-L');
  assert.strictEqual(L.libCheck().filter(x => x.rule === 'zustand').length, 0);
});
t('Variantenabhängige Ein- und Ausstiege: Chaturanga, Deep Lunge, Side Angle', () => {
  const k = L.effItem({ id: 'v3-chaturanga', variant: 'knie' }, {}), f = L.effItem({ id: 'v3-chaturanga', variant: 'voll' }, {});
  assert.strictEqual(k.pos, 'KP'); assert.strictEqual(k.endState, 'KP-T'); assert.strictEqual(f.endState, 'PL-T'); assert.ok(!/Brust und Kinn/.test(k.desc));
  assert.strictEqual(L.endPos(f), 'PL', 'Chaturanga voll endet im tiefen Stütz, nicht in Bauchlage');
  const tk = L.transition(L.eff('lab-highplank', {}), k, {}); assert.deepStrictEqual(tk.route, ['PL', 'KP']);
  const tc = L.transition(k, L.eff('v3-cobra', {}), {}); assert.deepStrictEqual(tc.route, ['KP', 'BA']);
  const kbk = L.eff('v3-kbk', {}); assert.strictEqual(L.endPos(kbk), 'BA'); assert.notStrictEqual(kbk.id, 'v3-chaturanga');
  assert.strictEqual(L.effItem({ id: 'v3-deeplunge', variant: 'knie' }, {}).state, 'LL'); assert.strictEqual(L.effItem({ id: 'v3-deeplunge', variant: 'hoch' }, {}).state, 'LU');
});
t('Liegende Rotation gestreckt: Varianten A (ein Bein) und B (beide Beine) mit eigenem Seitenbezug, Werten und Prüfstand', () => {
  const m = L.BY_ID['r001-6']; assert.ok(m.variantRequired); const [a, b] = ['einbein', 'beidbein'].map(k => L.effItem({ id: 'r001-6', variant: k }, {}));
  assert.strictEqual(a.sideRef, 'bewegtes Bein'); assert.strictEqual(b.sideRef, 'Bewegungsrichtung');
  assert.notDeepStrictEqual(a.load, b.load); assert.notStrictEqual(a.lvl, b.lvl); assert.ok(m.openQ);
  assert.strictEqual(L.effItem({ id: 'r001-6', variant: 'einbein' }, { 'r001-6#einbein': { status: 'frei' } }).variantReview, 'frei');
  assert.strictEqual(L.effItem({ id: 'r001-6', variant: 'beidbein' }, { 'r001-6#einbein': { status: 'frei' } }).variantReview, 'offen', 'Freigabe einer Variante gibt die andere nicht frei');
});
t('Side Angle: beide Varianten eigenständig, eigene Zustände; Handposition erfasst', () => {
  const u = L.effItem({ id: 'v3-sideangle', variant: 'unterarm' }, {}), h = L.effItem({ id: 'v3-sideangle', variant: 'hand' }, {});
  assert.strictEqual(u.state, 'W2-SA'); assert.strictEqual(h.state, 'W2-SAH'); assert.ok(h.lvl > u.lvl); assert.ok(L.BY_ID['v3-sideangle'].variants.find(v => v.key === 'hand').handPos.innen);
});
t('Deep Lunge: beide Varianten erhalten, keine als Standard (Pflichtwahl)', () => {
  const m = L.BY_ID['v3-deeplunge']; assert.ok(m.variantRequired); assert.deepStrictEqual(m.variants.map(v => v.key), ['knie', 'hoch']);
});
t('Atemzeit: 5 Sek. je Zyklus, Ein-/Ausatmung = 2,5 Sek.; 1/3/5/10 Atemzüge = 5/15/25/50 Sek.', () => {
  [1, 3, 5, 10].forEach(n => assert.strictEqual(L.timeline([{ id: 'ya1', breaths: n }], { format: 'F' }, {})[0].move, n * 5));
  const a = L.validateCombo('k-sun-a', {}, {}); const ph = a.timeline.filter((z, i) => a.items[i].phase);
  assert.ok(ph.length >= 8); ph.forEach(z => assert.strictEqual(z.move, 2.5));
  const b = L.validateCombo('k-sun-a', { __breath: { normal: 6 } }, {}); assert.strictEqual(b.timeline.find((z, i) => b.items[i].phase).move, 3);
});
t('Keine doppelte Zeit: Atemphase enthält den Positionsschritt, Verbindungselement ohne Extra-Übergang, Summe stimmt', () => {
  ['k-sun-a', 'k-sun-a-plus', 'k-flowlink', 'k-flowlink-flight', 'k-sun-b-ground', 'k-sun-b-flight'].forEach(id => {
    const v = L.validateCombo(id, {}, {}); assert.strictEqual(v.exerciseSec, v.moveSec + v.sideSec + v.transSec, id);
    v.items.forEach((it, i) => { if (it.phase && i > 0 && v.trans[i - 1] && v.trans[i - 1].steps.length <= 1 && !v.trans[i - 1].sideSwitch) assert.strictEqual(v.timeline[i].trans, 0, id + ' Schritt ' + (i + 1)); });
  });
  const f = L.validateCombo('k-flowlink-flight', {}, {}); assert.strictEqual(f.timeline[1].trans, 0);
});
t('Statisch/dynamisch: 90/90-Sitz ohne Wiederholungen, Hip Switches eigene dynamische Bewegung; Bibliothek ohne statische Wiederholungsdosis', () => {
  const s8 = L.BY_ID.st8, hs = L.BY_ID['v3-hipswitch']; assert.strictEqual(s8.doses.M, null); assert.strictEqual(s8.dynVariant, 'v3-hipswitch'); assert.strictEqual(hs.staticOf, 'st8');
  assert.strictEqual(hs.art, 'dyn'); assert.strictEqual(hs.count, 'je Seite'); assert.ok(hs.cycle);
  assert.strictEqual(L.libCheck().filter(x => x.rule === 'statisch-wdh').length, 0);
  const v = L.validate([{ id: 'st8', dose: 8 }], { format: 'M' }, {}); assert.ok(v.issues.some(x => /Hip Switches/.test(x.text)));
  const c = L.validate([{ id: 'v3-chaturanga', variant: 'voll' }], { format: 'F' }, {}); assert.ok(!c.issues.some(x => x.cat === 'dosierung'));
  assert.strictEqual(L.BY_ID['v3-chaturanga'].doses.M, null, 'Chaturanga ohne Rückbewegung: keine Wiederholungsdosis');
  const j = L.validate([{ id: 'jf1', dose: 3 }], { format: 'F' }, {}); assert.ok(j.issues.some(x => /keine Rückbewegung/.test(x.text)));
});
t('Seiten- und Zählweisen eindeutig: Zählweise im Text, Seitenbezug je Variante, ungeklärte Fälle gemeldet', () => {
  assert.match(L.doseText(L.BY_ID['r001-2'], 'M', 10), /Zyklen \(hin und zurück = 1\)/);
  assert.match(L.doseText(L.BY_ID['v3-hipswitch'], 'M', 8), /je Seite/);
  assert.match(L.doseText(L.BY_ID.al2, 'M', 10), /insgesamt/);
  const chk = L.libCheck(); assert.ok(!chk.some(x => x.rule === 'zaehlweise')); assert.ok(chk.some(x => x.rule === 'seitenbezug'));
  assert.ok(L.MOVES.filter(m => m.side === 'alt').every(m => !m.sideRef));
  assert.ok(chk.filter(x => x.rule === 'seitenbezug').every(x => L.BY_ID[x.id.split('#')[0]].side === 'js'));
});
t('Ausschluss nicht freigegebener Varianten und Korrekturbedarf', () => {
  const v = L.validate([{ id: 'v3-sideangle', variant: 'hand', side: 'R' }], { format: 'F' }, { 'v3-sideangle': { status: 'frei', v: L.BY_ID['v3-sideangle'].v } });
  assert.ok(v.issues.some(x => x.key === 'var:v3-sideangle#hand'), 'Freigabe der Bewegung gibt die Variante nicht frei');
  const k = L.eff('ya1', { ya1: { status: 'korrektur', note: 'Fersen' } }); assert.strictEqual(k.review, 'korrektur');
  assert.ok(L.validate([{ id: 'ya1' }], { format: 'F' }, { ya1: { status: 'korrektur' } }).issues.some(x => x.cat === 'daten'));
});
t('Bestehende Freigaben bleiben; nur korrigierte Datensätze liegen erneut vor', () => {
  const rv = { ya1: { status: 'frei', v: L0.BY_ID.ya1.v }, st8: { status: 'frei', v: L0.BY_ID.st8.v }, 'combo:k-flowlink-flight': { status: 'frei', v: 2 } };
  assert.strictEqual(L.eff('ya1', rv).review, 'frei'); assert.strictEqual(L.eff('st8', rv).review, 'offen'); assert.ok(L.eff('st8', rv).changed);
  assert.strictEqual(L.validateCombo('k-flowlink-flight', {}, rv).comboReview, 'frei', 'unveränderte Kombination bleibt frei');
  assert.strictEqual(L.validateCombo('k-sun-a', {}, { 'combo:k-sun-a': { status: 'frei', v: 1 } }).comboReview, 'offen', 'geänderter Ablauf liegt erneut vor');
});
t('Rückwärtskompatibel: ältere Ideen (Chaturanga ohne Variante, 90/90 in Daily Moves, Rotation ohne Variante) prüfbar ohne Absturz', () => {
  const old = [{ id: 'st8', dose: 8 }, { id: 'r001-6', dose: 30 }, { id: 'v3-chaturanga', dose: 3 }, { id: 'ya1', breaths: 5, rhythm: 'normal' }];
  ['M', 'F', 'S'].forEach(f => { const v = L.validate(old, { format: f }, {}); assert.strictEqual(v.timeline.length, 4); assert.ok(Number.isFinite(v.exerciseSec)); });
});
t('Sonnengruß B: Original nicht ausführbar, offene Entscheidungen sichtbar, Ground kein Standard; Kombinationen verweisen auf konkrete Bewegungen und Varianten', () => {
  const b = L.validateCombo('k-sun-b', {}, {}); assert.strictEqual(b.label, 'UNVOLLSTÄNDIG'); assert.ok(b.open.every(x => /Flow Link|Chaturanga: Variante/.test(x)) && b.open.some(x => /Chaturanga/.test(x)));
  assert.ok(!L.BY_COMBO['k-flowlink'].aliases.includes('Vinyasa')); assert.ok(/kein bestätigter Standard/.test(L.BY_COMBO['k-flowlink'].derivedFrom));
  ['k-sun-a', 'k-sun-a-plus', 'k-sun-b-ground', 'k-sun-b-flight', 'k-flowlink', 'k-flowlink-flight'].forEach(id => L.validateCombo(id, {}, {}).items.forEach(it => { const m = L.BY_ID[it.id]; assert.ok(m, id + ' ' + it.id); if (m.variantRequired) assert.ok(it.variant, id + ' ' + it.id + ' braucht Variante'); }));
  assert.strictEqual(L.libCheck().filter(x => x.rule === 'kombination' && x.level === 'fehler').length, 0);
});
t('Wave Unload: weder Bewegung noch ausführbarer Schritt', () => {
  assert.ok(!L.MOVES.some(m => /wave\s*unload/i.test(m.name))); assert.strictEqual(L.libCheck().filter(x => x.rule === 'wave-unload').length, 0);
});
t('Einzelkorrekturen: Baby-Kobra Mini Flow 3–5 Sek., Upward Dog Alternative, Upward Salute Rückbewegung, Rollen 4–8 Sek., Power Squat tief', () => {
  assert.deepStrictEqual(L.BY_ID['lab-babykobra'].doses.F, { t: 's', min: 3, max: 5 }); assert.ok(L.BY_ID['lab-babykobra'].fmt.includes('F'));
  assert.ok(/Baby-Kobra/.test(L.BY_ID['r001-8'].alt) && /Sphinx/.test(L.BY_ID['r001-8'].alt) && !/^Cobra$/.test(L.BY_ID['r001-8'].alt));
  assert.ok(L.BY_ID['v3-upsalute'].cycle.back); assert.strictEqual(L.BY_ID['v3-upsalute'].endState, 'ST-A');
  assert.deepStrictEqual(L.BY_ID.bt3.doses.F, { t: 's', min: 4, max: 8 });
  assert.ok(/nicht nur auf den Fersen/.test(L.BY_ID['v3-chair'].variants[0].desc));
});

// ---------- Abschluss PR #27 (03.12.) ----------
t('Entscheidungen 03.12.: Ground mit Cobra + leichte Variante, Atemvariante Sonnengruß A, Beast getrennt, Rollen beidseitig', () => {
  const g = L.validateCombo('k-sun-b-ground', {}, {}), gl = L.validateCombo('k-sun-b-ground-leicht', {}, {});
  assert.ok(g.items.some(x => x.id === 'v3-cobra')); assert.ok(gl.items.some(x => x.id === 'lab-babykobra') && !L.BY_COMBO['k-sun-b-ground-leicht'].steps.some(x => x.ref === 'v3-cobra')); assert.notStrictEqual(gl.label, 'UNGEEIGNET');
  const a = L.validateCombo('k-sun-a', {}, {}), av = L.validateCombo('k-sun-a-atem', {}, {});
  assert.strictEqual(L.BY_COMBO['k-sun-a'].steps[4].phase, 'aus', 'Quelle unverändert'); assert.strictEqual(a.exerciseSec, 56.5);
  const pi = av.items.findIndex(x => Array.isArray(x.phase)); assert.strictEqual(av.timeline[pi].move, 5); assert.strictEqual(av.items[pi].phaseSrc, 'abgeleitet'); assert.strictEqual(av.exerciseSec, a.exerciseSec + 2.5);
  assert.notStrictEqual(L.BY_ID.af2.jogaName, 'Beast Hover'); assert.ok(L.ALIAS.af2.held);
  assert.strictEqual(L.BY_ID.bt3.side, 'js'); assert.strictEqual(L.BY_ID.bt3.sideRef, 'Bewegungsrichtung');
});
t('Side Angle Hand: innen/außen je Schritt wählbar, ohne Wahl prüfbedürftig', () => {
  const i = L.effItem({ id: 'v3-sideangle', variant: 'hand', hand: 'innen' }, {}); assert.match(i.name, /Hand innen/);
  const v = L.validate([{ id: 'v3-sideangle', variant: 'hand', side: 'R' }], { format: 'F' }, {}); assert.ok(v.issues.some(x => /Handposition/.test(x.text)));
  const w = L.validate([{ id: 'v3-sideangle', variant: 'hand', hand: 'außen', side: 'R' }], { format: 'F' }, {}); assert.ok(!w.issues.some(x => /Handposition/.test(x.text)));
});
t('Wiederholungen ohne definierte Rückbewegung gesperrt; Nordic Curl mit Rückweg aus der Quelle', () => {
  ['af9', 'jf1', 'jf10', 'jf11'].forEach(id => { const m = L.BY_ID[id]; assert.ok(m.repLock, id); Object.values(m.doses).filter(Boolean).forEach(d => assert.strictEqual(d.max, 1, id)); });
  assert.ok(/zurückdrücken/.test(L.BY_ID.kr8.cycle.src)); assert.strictEqual(L.libCheck().filter(x => x.rule === 'einweg-wdh').length, 0);
  const v = L.validate([{ id: 'jf1', dose: 3 }], { format: 'F' }, {}); assert.ok(v.issues.some(x => x.cat === 'dosierung'));
});
t('Zählweisen 03.12.: Side Kick Through und Front Step je Seite mit Rückkehr in Beast; Under Switch Zyklus, gesperrt bis Rückweg bestätigt', () => {
  ['af7', 'af10'].forEach(id => { const m = L.BY_ID[id]; assert.strictEqual(m.count, 'je Seite'); assert.ok(m.cycle && m.countDef); assert.ok(!m.genLock); });
  assert.match(L.doseText(L.BY_ID.af10, 'M', 6), /je Seite/);
  assert.deepStrictEqual([L.BY_ID.af7.doses.F.min, L.BY_ID.af7.doses.F.max, L.BY_ID.af7.doses.M.min, L.BY_ID.af7.doses.M.max], [1, 3, 5, 8]); assert.ok(L.BY_ID.af7.fmt.includes('M'));
  assert.match(L.BY_ID.af9.cycleProposal, /umgekehrter Richtung/);
  const u = L.BY_ID.af9; assert.strictEqual(u.count, 'Zyklen'); assert.ok(u.genLock && u.repLock && u.cycleProposal); assert.ok(!u.cycle, 'Rückweg nicht als bestätigt eingetragen');
  assert.strictEqual(L.validate([{ id: 'af9' }], { format: 'F' }, {}).label, 'UNGEEIGNET');
  assert.strictEqual(L.libCheck().filter(x => x.rule === 'zaehlweise').length, 0);
});
t('Export enthält Feldkorrekturen, Notizen, Variantenfreigaben und Übergangskorrekturen; Import überträgt sie vollständig', () => {
  const test = { labReview: { ya4: { fields: { lvl: 2, pos: 'W2' } }, ya5: { status: 'korrektur', note: 'Arm höher', fields: { desc: 'X' } }, 'v3-sideangle#hand': { status: 'frei', v: 1 }, 'r001-6#einbein': { status: 'korrektur', note: 'Bein' } },
    labEdgeReview: { 'DD>BE': { status: 'offen', text: 'Knie sinken', sec: 3 } }, labLibReview: { 'alias:ya3': { status: 'abgelehnt' } } };
  const f = L.exportReview(test, {}); assert.deepStrictEqual(f.records.map(r => r.key).sort(), ['DD>BE', 'alias:ya3', 'r001-6#einbein', 'v3-sideangle#hand', 'ya4', 'ya5']);
  const r = L.applyImport(L.planImport(f, {}), {}, []); assert.deepStrictEqual(r.state.labReview.ya4.fields, { lvl: 2, pos: 'W2' }); assert.strictEqual(r.state.labReview.ya5.note, 'Arm höher');
  assert.strictEqual(r.state.labReview['v3-sideangle#hand'].status, 'frei'); assert.strictEqual(r.state.labEdgeReview['DD>BE'].sec, 3); assert.strictEqual(r.state.labLibReview['alias:ya3'].status, 'abgelehnt');
  assert.strictEqual(L.eff('ya4', r.state.labReview).lvl, 2, 'Feldkorrektur wirkt nach Import');
});
t('Freigaben-Export: nur Prüfstände, mit Version und Fingerabdruck; keine Ideen/Produktionen', () => {
  const st = { labIdeas: [{ id: 'x' }], content: [{ id: 'c' }], labReview: { ya1: { status: 'frei', v: L.BY_ID.ya1.v }, ya4: { status: 'offen' }, 'v3-sideangle#hand': { status: 'korrektur', note: 'Hand' } }, labLibReview: { 'combo:k-sun-a': { status: 'frei', v: 2 }, 'alias:ya3': { status: 'frei' } }, labEdgeReview: { 'DD>BE': { status: 'frei', sec: 2 } }, labSettings: { breath: { normal: 5 } } };
  const f = L.exportReview(st, { env: 'test' }); const keys = f.records.map(r => r.key).sort();
  assert.deepStrictEqual(keys, ['DD>BE', 'alias:ya3', 'combo:k-sun-a', 'setting:breath', 'v3-sideangle#hand', 'ya1']);
  assert.ok(f.records.every(r => r.kind === 'setting' || (r.v && r.fp))); assert.ok(!JSON.stringify(f).includes('labIdeas'));
});
t('Freigaben-Import: neu/gleich/Konflikt/veraltet/unbekannt; Konflikte nur auf Wunsch; Live-Daten bleiben; Protokoll', () => {
  const test = { labReview: { ya1: { status: 'frei', v: L.BY_ID.ya1.v }, ya4: { status: 'frei', v: L.BY_ID.ya4.v }, ya5: { status: 'korrektur', note: 'Arm' }, st8: { status: 'frei', v: L.BY_ID.st8.v } }, labLibReview: { 'combo:k-sun-a': { status: 'frei', v: 2 } }, labEdgeReview: {} };
  const f = L.exportReview(test, { env: 'test' });
  // simulierte Veränderungen: st8 inzwischen fachlich geändert, unbekannte ID
  f.records.find(r => r.key === 'st8').fp = 'alt'; f.records.push({ key: 'gibtsnicht', kind: 'move', v: 1, fp: 'x', entry: { status: 'frei' } });
  const live = { labIdeas: [{ id: 'L' }], labReview: { ya4: { status: 'frei', v: L.BY_ID.ya4.v, at: '2026-11-01' }, ya5: { status: 'frei', v: L.BY_ID.ya5.v }, ya9: { status: 'frei', v: 1 } } };
  const p = L.planImport(f, live); const act = Object.fromEntries(p.items.map(x => [x.key, x.action]));
  assert.deepStrictEqual(act, { ya1: 'neu', ya4: 'gleich', ya5: 'konflikt', st8: 'veraltet', 'combo:k-sun-a': 'neu', gibtsnicht: 'unbekannt' });
  let r = L.applyImport(p, live, []); assert.strictEqual(r.state.labReview.ya5.status, 'frei', 'Konflikt ohne Wahl: Live bleibt'); assert.strictEqual(r.state.labReview.ya1.status, 'frei'); assert.ok(!r.state.labReview.st8, 'geänderter Datensatz nicht freigegeben');
  assert.strictEqual(r.state.labReview.ya9.status, 'frei'); assert.deepStrictEqual(r.state.labIdeas, [{ id: 'L' }]); assert.strictEqual(r.state.labLibReview['combo:k-sun-a'].v, 2);
  assert.deepStrictEqual([r.log.applied.length, r.log.conflictsKept, r.log.stale, r.log.unknown, r.log.same], [2, ['ya5'], ['st8'], ['gibtsnicht'], 1]);
  r = L.applyImport(p, live, ['ya5']); assert.strictEqual(r.state.labReview.ya5.status, 'korrektur'); assert.deepStrictEqual(r.log.conflictsTaken, ['ya5']);
  assert.strictEqual(live.labReview.ya5.status, 'frei', 'Eingabe unverändert (Sicherung möglich)');
  const old = L.exportReview({ labReview: { st8: { status: 'frei', v: 2 } } }, {}); assert.strictEqual(L.planImport(old, {}).items[0].action, 'veraltet', 'Freigabe einer alten Version wird nicht übernommen');
  assert.ok(L.planImport({ type: 'x' }, {}).error);
});

// ---------- Bündel A – Verbindungen und Wellen ----------
const A_MOVES = L.MOVES.filter(m => m.pkg === 'A'), A_COMBOS = L.COMBOS.filter(c => c.pkg === 'A');
t('Bündel A: neue Datensätze offen, mit Quelle; keine Konsistenzfehler; abgeleitete Ausführungen gesperrt', () => {
  assert.ok(A_MOVES.length >= 15 && A_COMBOS.length >= 7);
  A_MOVES.forEach(m => { assert.ok(m.source.length, m.id); assert.strictEqual(m.lib, 3); });
  assert.strictEqual(L.libCheck().filter(x => x.level === 'fehler').length, 0);
  ['a-pivot', 'a-ruvf'].forEach(id => { assert.ok(L.BY_ID[id].practical && !L.BY_ID[id].genLock, id); });
  assert.ok(L.BY_ID['a-rockgetup'].repLock && L.BY_ID['a-rockgetup'].cycleDerived && !L.BY_ID['a-rockgetup'].cycle); assert.strictEqual(L.BY_ID['a-rockgetup'].doses.M.max, 1);
  assert.match(L.BY_ID['a-rockgetup'].cycleDerived.back, /nicht auf die Halswirbelsäule/i); assert.strictEqual(L.BY_ID['a-rockgetup'].variants.length, 3);
  A_MOVES.filter(m => Object.values(m.doses).some(d => d && d.t === 'w' && d.max > 1)).forEach(m => assert.ok(m.cycle, m.id + ': Wiederholungen brauchen Rückweg'));
});
t('Bündel A: Welle Ground über Knie-Stütz und Vierfüßler wie in der Quelle; Flight direkt Chaturanga → Upward Dog', () => {
  const g = L.validateCombo('k-a-welle-ground', {}, {}); const r = (i) => g.trans[i - 1].route.join('>');
  assert.strictEqual(r(3), 'PL>KP>BA'); assert.strictEqual(r(4), 'BA>VF>DD'); assert.strictEqual(g.startState, 'VB'); assert.strictEqual(g.exerciseSec, g.moveSec + g.sideSec + g.transSec);
  const f = L.validateCombo('k-a-welle-flight', {}, {}); assert.strictEqual(f.timeline[3].trans, 0); assert.strictEqual(f.trans[3].steps.length, 1);
});
t('Bündel A: Erste Verbindung Stand → Stand über Knie-Plank, Verbindungselemente ohne Doppelzeit', () => {
  const v = L.validateCombo('k-a-verbindung', {}, {}); assert.strictEqual(v.start, 'ST'); assert.strictEqual(v.end, 'ST');
  assert.deepStrictEqual(v.trans.map(t => t.route.join('>')), ['KP>BA', 'BA>KP', 'VB']); assert.strictEqual(v.timeline[3].trans, 0);
});
t('Bündel A: Pivot wechselt die Seite ohne zusätzlichen Seitenwechsel; Pendel mit Horse Stance, offen bis Kniehaltung geklärt', () => {
  const p = L.validateCombo('k-a-pivot', {}, {}); assert.ok(p.timeline.every(z => z.side === 0)); assert.notStrictEqual(p.label, 'UNGEEIGNET');
  assert.match(L.BY_ID['a-pivot'].desc, /breiten neutralen Stand/); assert.ok(!/180/.test(L.BY_ID['a-pivot'].desc));
  const d = L.validateCombo('k-pendel', {}, {}); assert.strictEqual(d.label, 'UNVOLLSTÄNDIG'); assert.ok(d.open.every(x => /Deep Lunge: Variante/.test(x)));
  assert.strictEqual(L.BY_ID['a-horse'].state, 'STB-H'); assert.strictEqual(L.statePos('STB-H'), 'STB');
});
t('Bündel A: Zählweisen eindeutig (Sekunden, wo die Quelle keine Zählweise nennt)', () => {
  assert.strictEqual(L.BY_ID['a-walkingdog'].doses.M.t, 's'); assert.strictEqual(L.BY_ID['a-horseshift'].doses.M.t, 's');
  assert.match(L.doseText(L.BY_ID['a-crossgetup'], 'M', 3), /je Seite/); assert.ok(L.BY_ID['a-bodycircles'].countDef);
});

t('Bündel A Rückmeldung 03.12.: Pendel-Varianten, Horse-Wechsel, Body-Wave-Varianten, Freigabepaket', () => {
  const dyn = L.validateCombo('k-pendel-dyn', {}, {}), gr = L.validateCombo('k-pendel-ground', {}, {});
  assert.ok(dyn.items.filter(x => x.id === 'v3-deeplunge').every(x => x.variant === 'hoch')); assert.ok(gr.items.filter(x => x.id === 'v3-deeplunge').every(x => x.variant === 'knie'));
  assert.notStrictEqual(dyn.label, 'UNVOLLSTÄNDIG'); assert.ok(gr.transSec > dyn.transSec, 'Ground: Knie anheben/ablegen als zusätzliche Übergänge');
  assert.ok(/keine bestätigte Rekonstruktion/.test(L.BY_COMBO['k-pendel-dyn'].derivedFrom)); assert.strictEqual(L.validateCombo('k-pendel', {}, {}).label, 'UNVOLLSTÄNDIG', 'Videoreferenz bleibt offen');
  const h = L.validateCombo('k-a-horsewechsel', {}, {}); assert.deepStrictEqual(h.trans.map(t => t.route.join('>')), ['W2>STB', 'STB>W2']); assert.ok(h.timeline.every(z => z.side === 0));
  const bw = L.BY_ID['a-bodywave']; assert.ok(bw.variantRequired); assert.deepStrictEqual(bw.variants.map(v => v.src), ['Journeys', 'Werkstatt']);
  assert.deepStrictEqual(L.COMBOS.filter(c => c.pack === 'A1').map(c => c.id).sort(), ['k-a-ignite', 'k-a-verbindung', 'k-a-vfdd', 'k-a-welle-flight', 'k-a-welle-ground']);
  assert.strictEqual(L.BY_ID['a-ruvf'].side, 'js'); assert.match(L.BY_ID['a-ruvf'].desc, /Gewicht kontrolliert/);
  assert.strictEqual(L.libCheck().filter(x => x.level === 'fehler').length, 0);
});

t('Schriftliche Freigaben 03.12. in den Daten: wirksam ohne App-Eintrag, nur bestätigte Felder, App-Prüfstände haben Vorrang', () => {
  const h = L.eff('a-horse', {}); assert.strictEqual(h.review, 'frei'); assert.match(h.reviewVia, /03\.12\./);
  assert.strictEqual(h.prov.doses, 'bestätigt'); assert.strictEqual(h.prov.load, 'abgeleitet', 'Belastung nicht pauschal bestätigt'); assert.strictEqual(h.prov.pos, 'abgeleitet');
  assert.strictEqual(L.effItem({ id: 'a-rockgetup', variant: 'hocke' }, {}).variantReview, 'frei');
  ['k-a-welle-ground', 'k-a-welle-flight', 'k-a-verbindung', 'k-a-vfdd', 'k-a-ignite'].forEach(id => assert.strictEqual(L.validateCombo(id, {}, {}).comboReview, 'frei', id));
  ['k-pendel-dyn', 'k-pendel-ground', 'k-a-pivot', 'k-a-horsewechsel', 'k-pendel'].forEach(id => assert.notStrictEqual(L.validateCombo(id, {}, {}).comboReview, 'frei', id));
  assert.strictEqual(L.eff('a-horse', { 'a-horse': { status: 'korrektur', note: 'x' } }).review, 'korrektur'); assert.strictEqual(L.eff('a-horse', { 'a-horse': { status: 'offen' } }).review, 'offen');
  assert.strictEqual(L.eff('a-horse', { 'a-horse': { fields: { lvl: 3 } } }).review, 'offen', 'Feldkorrektur verlangt neue Freigabe');
  assert.ok(L.BY_ID['a-rockgetup'].repLock); assert.strictEqual(L.eff('a-pivot', {}).review, 'frei'); assert.ok(!L.eff('a-pivot', {}).practicalOk); assert.ok(L.eff('a-pivot', { 'a-pivot': { practicalOk: true } }).practicalOk);
  assert.strictEqual(L.eff('a-pivot', { 'a-pivot': { practicalOk: true } }).review, 'frei');
  const d = L.BY_ID['a-horse'].doses; L.BY_ID['a-horse'].doses = { ...d, M: { t: 's', min: 10, max: 20 } };
  assert.strictEqual(L.eff('a-horse', {}).review, 'offen', 'geänderter Datensatz: schriftliche Freigabe gilt nicht mehr'); L.BY_ID['a-horse'].doses = d;
  assert.strictEqual(L.exportReview({}, {}).records.length, 0, 'Datenfreigaben brauchen keinen Export');
  assert.strictEqual(L.eff('ya1', {}).review, 'offen', 'andere Bewegungen unberührt');
});

// ---------- Bündel B – Stehende Flows ----------
t('Bündel B: neue Datensätze mit Quelle, offen, keine Konsistenzfehler; Wiederholungen nur mit Rückweg; keine Duplikate bestehender Haltungen', () => {
  const B = L.MOVES.filter(m => m.pkg === 'B'); assert.ok(B.length >= 14);
  B.forEach(m => { assert.ok(m.source.length, m.id); assert.strictEqual(L.eff(m.id, {}).review, 'frei', m.id); });
  B.filter(m => !m.openQ && Object.values(m.doses).some(d => d && d.t === 'w' && d.max > 1)).forEach(m => assert.ok(m.cycle, m.id));
  assert.strictEqual(L.libCheck().filter(x => x.level === 'fehler').length, 0);
  ['Warrior I', 'Warrior II', 'High Lunge', 'Chair', 'Side Angle', 'Reverse Warrior', 'Triangle'].forEach(n => assert.strictEqual(L.MOVES.filter(m => m.name === n).length, 1, n));
  const sq = L.BY_ID['b-squatwaves']; assert.deepStrictEqual(sq.variants.map(v => v.key), ['pulse', 'wave']); assert.ok(sq.variantRequired && /keine bestätigte Rekonstruktion/.test(sq.derivedText));
});
t('Bündel B: Warrior Flow nutzt bestehende Bewegungen, beide Seiten, Ende Kindshaltung; Fold ↔ Low Lunge direkt', () => {
  const w = L.validateCombo('k-b-warrior', {}, {}); assert.strictEqual(w.label, 'PLAUSIBEL'); assert.strictEqual(w.end, 'FS'); assert.ok(w.items.every(it => !/^b-/.test(it.id)));
  assert.deepStrictEqual(w.trans.slice(0, 3).map(t => t.route.join('>')), ['DD>LU', 'LU>W1', 'W1>W2']);
  const sp = L.validateCombo('k-b-spiral', {}, {}); assert.strictEqual(sp.trans[2].route.join('>'), 'VB>LL'); assert.strictEqual(sp.exerciseSec, sp.moveSec + sp.sideSec + sp.transSec);
});
t('Bündel B: Twist-Kette dreht rechts/links über die Mitte; Traveling Lunge Wave offen bis Kniehaltung geklärt; einseitige Kombinationen ohne Seitenfehler', () => {
  const k = L.validateCombo('k-b-twistkette', {}, {}); assert.deepStrictEqual(k.items.map(x => x.side || '-'), ['-', 'R', '-', 'L', '-']); assert.strictEqual(k.label, 'PLAUSIBEL');
  assert.strictEqual(L.validateCombo('k-b-traveling', {}, {}).label, 'UNVOLLSTÄNDIG');
  ['k-b-spiral', 'k-b-dragon'].forEach(id => assert.ok(!L.validateCombo(id, {}, {}).issues.some(x => x.cat === 'seite' && /fehlt/.test(x.text)), id));
  assert.ok(L.BY_ID['b-halfsplit'].variants.some(v => v.key === 'fold'), 'Hamstring Fold als Variante, kein Duplikat');
});

t('Bündel B Abschluss: Traveling Float/Ground, vollständig gespiegelte Linie, Freigaben 03.12.', () => {
  const f = L.validateCombo('k-b-traveling-float', {}, {}), g = L.validateCombo('k-b-traveling-ground', {}, {});
  assert.ok(f.items.filter(x => x.id === 'b-llrock').every(x => x.variant === 'hoch')); assert.ok(g.items.filter(x => x.id === 'b-llrock').every(x => x.variant === 'knie'));
  assert.deepStrictEqual(f.trans.slice(0, 2).map(t => t.route.join('>')), ['VB>LU', 'LU>VB']); assert.deepStrictEqual(g.trans.slice(0, 2).map(t => t.route.join('>')), ['VB>LL', 'LL>VB']);
  assert.notDeepStrictEqual(L.effItem({ id: 'b-llrock', variant: 'hoch' }, {}).load, L.effItem({ id: 'b-llrock', variant: 'knie' }, {}).load);
  assert.strictEqual(L.validateCombo('k-b-traveling', {}, {}).label, 'UNVOLLSTÄNDIG', 'Quellenvariante offen');
  const li = L.validateCombo('k-b-linie', {}, {}); const sides = li.items.map(x => (x.side || '-'));
  assert.deepStrictEqual(sides, ['-', 'R', 'R', 'R', 'R', 'L', '-', 'L', 'L', 'L', 'L', 'R']); assert.ok(!li.issues.some(x => x.cat === 'seite' && /fehlt/.test(x.text)));
  assert.ok(L.BY_COMBO['k-b-linie'].sideLogicText && !L.BY_COMBO['k-b-linie'].candidate);
  ['k-b-warrior', 'k-b-twistkette', 'k-b-spiral', 'k-b-dragon'].forEach(id => assert.strictEqual(L.validateCombo(id, {}, {}).comboReview, 'frei', id));
  ['k-b-traveling', 'k-b-traveling-float-auf'].forEach(id => assert.notStrictEqual(L.validateCombo(id, {}, {}).comboReview, 'frei', id));
  assert.strictEqual(L.effItem({ id: 'b-cossacksquat', variant: 'l2' }, {}).variantReview, 'frei'); assert.strictEqual(L.effItem({ id: 'b-squatwaves', variant: 'pulse' }, {}).variantReview, 'frei');
  assert.ok(!/90-Grad-Position;/.test(L.BY_ID['b-hlpulse'].desc) && /keine Pflicht/.test(L.BY_ID['b-hlpulse'].desc));
  assert.ok(L.LIB.approvals.every(a => { const d = L.dataApproval(a.key); return d && !d.stale; }), 'alle Freigaben gültig');
});

t('Finale Freigabe Bündel B 04.12.: Float Hände am Boden vs. aufgerichtet getrennt, Übergangsfreigaben, Linie frei', () => {
  ['k-b-traveling-float', 'k-b-traveling-ground', 'k-b-linie'].forEach(id => assert.strictEqual(L.validateCombo(id, {}, {}).comboReview, 'frei', id));
  assert.strictEqual(L.effItem({ id: 'b-llrock', variant: 'hoch' }, {}).state, 'LU-H'); assert.strictEqual(L.effItem({ id: 'b-llrock', variant: 'hoch-auf' }, {}).state, 'LU');
  assert.strictEqual(L.effItem({ id: 'b-llrock', variant: 'hoch-auf' }, {}).variantReview, 'offen', 'neue Variante nicht freigegeben');
  ['VB>LU', 'VB>LL', 'LL>VB'].forEach(k => assert.strictEqual(L.edgeEff(k, {}).review, 'frei', k)); assert.strictEqual(L.edgeEff('LU>VB', {}).review, 'offen');
  assert.strictEqual(L.edgeEff('VB>LU', { 'VB>LU': { status: 'abgelehnt' } }).review, 'abgelehnt', 'eigener Prüfstand hat Vorrang');
  assert.ok(/zurückgestellt/.test(L.BY_COMBO['k-b-linie'].openNotes.join(' ')));
});
console.log(n, 'Tests bestanden');
