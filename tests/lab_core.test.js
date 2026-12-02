// Automatisierte Tests für den LAB-Kern (node tests/lab_core.test.js). Deckt die Fehlerbilder aus Live-Test 01 ab.
const fs = require('fs'), path = require('path'), assert = require('assert');
eval(fs.readFileSync(path.join(__dirname, '../src/lab_core.js'), 'utf8') + ';global.LAB=LAB;');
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
  assert.strictEqual(c.length, 1); assert.ok(/5 Minuten/.test(c[0].text));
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
console.log(n, 'Tests bestanden');
