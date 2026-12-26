// Tests Export Phase 1 (Oberflächenlogik): Schnittarten, Prüfungen, Eingabe der Schnittmarken
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/export_core.js', 'utf8') + ';this.E=EXPORT;', ctx);
const E = ctx.E; let pass = 0; const t = (n, f) => { f(); pass++; console.log('ok ', n); };
const plain = (x) => JSON.parse(JSON.stringify(x));
t('gleich große Teile: 3 × 20 s, Ende exakt', () => assert.deepEqual(plain(E.equal(60, 3).segments), [{ start: 0, end: 20 }, { start: 20, end: 40 }, { start: 40, end: 60 }]));
t('gleich große Teile: krumme Dauer, lückenlos', () => { const r = E.equal(95.37, 7); assert.ok(r.ok); assert.equal(r.segments.length, 7); assert.equal(r.segments[6].end, 95.37); r.segments.slice(1).forEach((s, i) => assert.equal(s.start, r.segments[i].end)); });
t('gleich große Teile: nur 2 bis 10', () => { assert.equal(E.equal(60, 1).ok, false); assert.equal(E.equal(60, 11).ok, false); });
t('Intervall: Rest als letzter Teil', () => { const r = E.interval(95, 30); assert.deepEqual(plain(r.segments), [{ start: 0, end: 30 }, { start: 30, end: 60 }, { start: 60, end: 90 }, { start: 90, end: 95 }]); assert.ok(/Rest/.test(r.note)); });
t('Intervall: Rest unter 0,5 s wird angehängt', () => { const r = E.interval(60.3, 30); assert.deepEqual(plain(r.segments), [{ start: 0, end: 30 }, { start: 30, end: 60.3 }]); assert.ok(/angehängt/.test(r.note)); });
t('Intervall: mehr als 10 Teile abgelehnt', () => { const r = E.interval(100, 10); assert.equal(r.ok, true); assert.equal(r.segments.length, 10); assert.equal(E.interval(101, 10).ok, false); });
t('Intervall: Dauer genau Vielfaches → kein Resthinweis', () => { const r = E.interval(90, 30); assert.equal(r.segments.length, 3); assert.equal(r.note, null); });
t('Marken: sortiert, doppelt entfernt, Anfang/Ende ergänzt', () => assert.deepEqual(plain(E.marks(20, [12, 5, 12]).segments), [{ start: 0, end: 5 }, { start: 5, end: 12 }, { start: 12, end: 20 }]));
t('Marken: zu nah beieinander, außerhalb, keine', () => { assert.ok(/kürzer/.test(E.marks(20, [5, 5.2]).error)); assert.equal(E.marks(20, [25]).ok, false); assert.equal(E.marks(20, []).ok, false); assert.equal(E.marks(20, [0]).ok, false); });
t('Eingabe der Marken: Komma, m:ss, Trenner', () => { const r = E.parseMarks('12,5 31;1:05\n 2'); assert.deepEqual(plain(r.values), [12.5, 31, 65, 2]); assert.deepEqual(plain(E.parseMarks('5 abc').bad), ['abc']); });
t('Quelle: Dauer und Größe begrenzt', () => { assert.ok(/300 s/.test(E.equal(301, 2).error)); assert.ok(/nicht lesbar/.test(E.equal(NaN, 2).error)); assert.ok(/4 GB/.test(E.fileCheck({ size: 5e9, type: 'video/mp4' }, 10))); assert.equal(E.fileCheck({ size: 1e6, type: 'video/quicktime' }, 10), null); assert.ok(/Keine Videodatei/.test(E.fileCheck({ size: 1e6, type: 'image/jpeg' }, 10))); });
t('Anzeige deutsch', () => { assert.equal(E.fmtDur(95.5), '1:35,5 min'); assert.equal(E.fmtDur(6), '6,0 s'); assert.equal(E.fmtBytes(446.8e6), '446,8 MB'); assert.equal(E.fmtUsd(0.0099), '0,0099 $'); });
// Gebrochene Laufzeiten (iPhone 29,97/59,94 fps, Luna, Metadaten mit vielen Nachkommastellen): Ende nie hinter dem Video, keine Fehlermeldung
const FRAC = [30.033333, 15.015, 59.966667, 29.97, 12.3456, 7.0005, 45.0335, 95.37, 120.120120, 299.9995, 3.0009, 61.06166666666667];
const okGrenzen = (r, dur, label) => { assert.ok(r.ok, label + ': ' + r.error); const g = r.segments; assert.equal(g[0].start, 0, label); assert.ok(g[g.length - 1].end <= dur + 1e-9, label + ' Ende ' + g[g.length - 1].end + ' > ' + dur); assert.ok(dur - g[g.length - 1].end < 0.001, label + ' Ende zu früh'); g.slice(1).forEach((x, k) => assert.equal(x.start, g[k].end, label + ' Lücke')); };
t('gebrochene Laufzeiten: gleich große Teile 2–10', () => { for (const d of FRAC) for (let n = 2; n <= 10; n++) if (d / n >= 0.5) okGrenzen(E.equal(d, n), d, `equal ${d}/${n}`); });
t('gebrochene Laufzeiten: Intervall', () => { for (const d of FRAC) for (const sec of [1, 2.5, 5, 10, 15, 30, 60]) { const r = E.interval(d, sec); if (r.ok || !/Höchstens/.test(r.error)) okGrenzen(r, d, `interval ${d}/${sec}`); } });
t('gebrochene Laufzeiten: Schnittmarken', () => { for (const d of FRAC) { const m = [d / 3, d / 2].map(x => Math.round(x * 10) / 10).filter(x => x > 0.5 && x < d - 0.5); if (m.length) okGrenzen(E.marks(d, m), d, `marks ${d}`); } });
t('zufällige Laufzeiten (5.000 Fälle): nie außerhalb des Videos', () => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 5000; k++) { const d = 1 + rnd() * 299 + rnd() * 1e-4; const n = 2 + Math.floor(rnd() * 9); if (d / n >= 0.5) okGrenzen(E.equal(d, n), d, 'equal ' + d); const r = E.interval(d, 15); if (r.ok) okGrenzen(r, d, 'interval ' + d); }
});
t('Marken: mehrere Marken mit Leerzeichen, Komma und m:ss', () => { assert.deepEqual(plain(E.parseMarks('12,5 31 1:05  7;8').values), [12.5, 31, 65, 7, 8]); okGrenzen(E.marks(70.0333, E.parseMarks('12,5 31 1:05').values), 70.0333, 'marks parse'); });
console.log(`\n${pass} Tests bestanden (Export-Oberflächenlogik)`);
