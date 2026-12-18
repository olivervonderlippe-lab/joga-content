// Mini-Routinen (Bibliothek): Datenintegrität der zehn Routinen und Einbindung in Build und Bibliothek
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/mini_routines.js', 'utf8') + ';this.MINI=MINI;', ctx);
const M = JSON.parse(JSON.stringify(ctx.MINI));
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
t('zehn Routinen, fortlaufend nummeriert, eindeutige IDs und Namen', () => {
  assert.strictEqual(M.ROUTINES.length, 10);
  M.ROUTINES.forEach((r, i) => assert.strictEqual(r.nr, i + 1));
  assert.strictEqual(new Set(M.ROUTINES.map(r => r.id)).size, 10);
  assert.strictEqual(new Set(M.ROUTINES.map(r => r.name)).size, 10);
});
t('jede Routine hat fünf Bewegungen mit Titel und Anleitung, Dauer 5 bis 10 Minuten', () => {
  M.ROUTINES.forEach(r => {
    assert.strictEqual(r.moves.length, 5, r.name);
    r.moves.forEach((m, i) => { assert.strictEqual(m.n, i + 1); assert.ok(m.title && m.text, r.name + ' ' + (i + 1)); });
    assert.ok(r.minMin === 5 && r.maxMin >= 5 && r.maxMin <= 10, r.name);
    assert.ok(r.focus && r.goal && r.dur, r.name);
  });
});
t('keine Bildquellen-Titel, Platzhalter oder Metatext in den Daten', () => {
  const all = JSON.stringify(M);
  ['Postural Yoga', 'WW Australia', 'Bellicu', 'Get Fit Anywhere', 'Mein nächster Entwicklungsschritt', 'Ich habe bewusst', 'TODO', 'undefined'].forEach(x => assert.ok(!all.includes(x), x));
});
t('Prinzipien: stehend, ohne Geräte, ohne Sprünge', () => {
  const p = M.PRINCIPLES.join(' ');
  ['Im Stehen', 'Keine Geräte', 'Keine Sprünge'].forEach(x => assert.ok(p.toLowerCase().includes(x.toLowerCase()), x));
});
t('Build und Bibliothek binden die Mini-Routinen ein; Engines und Speicher bleiben unberührt', () => {
  const b = fs.readFileSync('build.js', 'utf8'), a = fs.readFileSync('src/app.jsx', 'utf8');
  assert.ok(b.indexOf("'src/mini_routines.js'") > -1 && b.indexOf("'src/mini_routines.js'") < b.indexOf("'src/app.jsx'"));
  assert.ok(b.indexOf("'src/mini_view.jsx'") < b.indexOf("'src/app.jsx'"));
  assert.ok(a.includes("setSub('mini')") && a.includes('<MiniRoutinen />'));
  const V = require('../scripts/versions.js');
  [...V.MOVEMENT_FILES, ...V.CONTENT_FILES].forEach(f => assert.ok(!/mini_/.test(f), f));
});
console.log(n + ' Mini-Routinen-Tests bestanden');
