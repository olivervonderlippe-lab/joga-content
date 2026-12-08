// Speicherabsicherung (Schritt A): lokale Kopie, Größenmessung, Ladeentscheidung
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/store_sync.js', 'utf8') + ';this.SYNC=SYNC;', ctx);
const S = ctx.SYNC;
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok ', name); } catch (e) { console.error('FEHLER:', name); throw e; } };
// Browser-Speicher mit Kapazitätsgrenze in Zeichen, wirft wie Browser einen QuotaExceededError
const mem = (cap = Infinity) => { const d = {}; const used = () => Object.entries(d).reduce((t, [k, v]) => t + k.length + v.length, 0);
  return { d, getItem: k => (k in d ? d[k] : null), removeItem: k => { delete d[k]; },
    setItem: (k, v) => { const prev = d[k]; delete d[k]; if (used() + k.length + v.length > cap) { if (prev != null) d[k] = prev; const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; } d[k] = String(v); } }; };
const ST = { content: [{ id: 'c1', title: 'Grüße' }], labRunIndex: [{ id: 'r1' }], werkstatt: { a: 'ü'.repeat(100) } };

t('UTF-8-Länge wie Node/Server', () => { ['abc', 'Grüße', '😀 ok', JSON.stringify(ST)].forEach(x => assert.strictEqual(S.utf8(x), Buffer.byteLength(x, 'utf8'))); });
t('Grenzen und Schwellen', () => {
  const T = S.LIMITS.transfer; assert.strictEqual(T.max, 6291456); assert.ok(T.warn < T.critical && T.critical < T.hard && T.hard < T.max);
  assert.strictEqual(S.level(1e6, T), 'ok'); assert.strictEqual(S.level(4.2e6, T), 'warnung'); assert.strictEqual(S.level(5.3e6, T), 'kritisch'); assert.strictEqual(S.level(6.25e6, T), 'blockiert');
});
t('Größe je Datenbereich, absteigend, Summe passt', () => {
  const r = S.sizeReport(ST); assert.strictEqual(r.bytes, Buffer.byteLength(JSON.stringify(ST))); assert.strictEqual(r.parts[0].key, 'werkstatt'); assert.strictEqual(r.parts.length, 3); assert.strictEqual(r.transfer, 'ok');
});
t('Lokal schreiben und lesen: Umschlag mit Basis, Revision, Umgebung, ungespeichert', () => {
  const m = mem(); const w = S.writeLocal(m, 'test', ST, { etag: '"e1"', rev: 3 }, true); assert.ok(w.ok);
  const r = S.readLocal(m); assert.deepStrictEqual(JSON.parse(JSON.stringify(r.state)), ST); assert.strictEqual(r.base, '"e1"'); assert.strictEqual(r.rev, 3); assert.strictEqual(r.pending, true); assert.strictEqual(r.env, 'test');
  S.clearPending(m); assert.strictEqual(S.readLocal(m).pending, false); assert.deepStrictEqual(JSON.parse(JSON.stringify(S.readLocal(m).state)), ST, 'Daten bleiben');
});
t('Altbestand (joga_state) wird gelesen und nach erfolgreichem Schreiben entfernt', () => {
  const m = mem(); m.setItem('joga_state', JSON.stringify(ST)); const r = S.readLocal(m);
  assert.ok(r.legacy && !r.pending); assert.deepStrictEqual(JSON.parse(JSON.stringify(r.state)), ST);
  S.writeLocal(m, 'live', ST, { etag: '"x"', rev: 0 }, false); assert.strictEqual(m.getItem('joga_state'), null); assert.ok(m.getItem('joga_state_v2'));
});
t('Speicher voll: Fehler wird zurückgegeben, nie geworfen; Altbestand macht Platz', () => {
  const probe = mem(); const pr = S.writeLocal(probe, 'test', ST, { etag: '"e"', rev: 1 }, true); const raw = pr.chars; const metaLen = 'joga_state_v2_meta'.length + probe.getItem('joga_state_v2_meta').length;
  const m = mem(raw + 'joga_state_v2'.length + metaLen + 40); m.d['joga_state'] = 'x'.repeat(raw - 30);
  const w = S.writeLocal(m, 'test', ST, { etag: '"e"', rev: 1 }, true); assert.ok(w.ok && w.freedLegacy, 'Doppelkopie entfernt, dann gespeichert');
  const full = mem(100); const w2 = S.writeLocal(full, 'test', ST, { etag: '"e"', rev: 1 }, true);
  assert.strictEqual(w2.ok, false); assert.strictEqual(w2.quota, true); assert.ok(w2.chars > 100);
});
t('Ladeentscheidung: nie still verwerfen', () => {
  assert.strictEqual(S.decideOnLoad(null, { etag: '"a"' }).use, 'server');
  assert.strictEqual(S.decideOnLoad({ pending: false, base: '"old"', state: {} }, { etag: '"a"' }).use, 'server', 'nichts Ungespeichertes: Serverstand');
  assert.strictEqual(S.decideOnLoad({ pending: true, base: '"a"', env: 'test', state: {} }, { etag: '"a"', env: 'test' }).use, 'local', 'Änderungen auf aktuellem Stand fortsetzen');
  assert.strictEqual(S.decideOnLoad({ pending: true, base: '"old"', env: 'test', state: {} }, { etag: '"a"', env: 'test' }).use, 'conflict', 'veralteter Stand: Konflikt');
  assert.strictEqual(S.decideOnLoad({ pending: true, base: null, legacy: false, env: 'test', state: {} }, { etag: '"a"', env: 'test' }).use, 'conflict');
  assert.strictEqual(S.decideOnLoad({ pending: true, base: '"a"', env: 'live', state: {} }, { etag: '"a"', env: 'test' }).use, 'server', 'Kopie aus anderer Umgebung nie verwenden');
  assert.strictEqual(S.decideOnLoad({ error: 'kaputt' }, { etag: '"a"' }).use, 'server');
  // Altbestand der bisherigen App: gleich wie Server → Server; abweichend → Konflikt statt still verwerfen
  assert.strictEqual(S.decideOnLoad({ legacy: true, pending: false, raw: '{"a":1}', state: {} }, { etag: '"a"', raw: '{"a":1}' }).use, 'server');
  assert.strictEqual(S.decideOnLoad({ legacy: true, pending: false, raw: '{"a":2}', state: {} }, { etag: '"a"', raw: '{"a":1}' }).use, 'conflict');
  assert.strictEqual(S.decideOnLoad({ legacy: true, pending: false, raw: '{"a":2}', state: {} }, { etag: 'none', raw: 'null' }).use, 'local', 'leerer Server: lokale Daten übernehmen statt verlieren');
});
t('Wiederholungsabstände steigen und bleiben begrenzt', () => { assert.deepStrictEqual([0, 1, 2, 3, 4, 9].map(S.retryDelay), [5000, 15000, 30000, 60000, 120000, 120000]); });
t('Arbeitsstand-Datei enthält vollständigen Zustand und Bezug', () => { const f = S.workFile(ST, 'live', { etag: '"e"', rev: 7 }, true); assert.strictEqual(f.format, 'joga-arbeitsstand'); assert.strictEqual(f.rev, 7); assert.deepStrictEqual(JSON.parse(JSON.stringify(f.state)), ST); });
t('App nutzt keine Nebenwirkung im Zustands-Updater und speichert nur mit Basisstand', () => {
  const app = fs.readFileSync('src/app.jsx', 'utf8');
  assert.ok(!/setState\(s => \{[^}]*localStorage\.setItem/.test(app), 'kein localStorage im Updater');
  assert.ok(/'x-joga-base-etag': base \|\| 'none'/.test(app)); assert.ok(!/localStorage\.setItem\('joga_state',/.test(app), 'kein ungeschütztes Schreiben der Altkopie');
});
t('Gegenüberstellung: was auf dem Server verloren ginge, was nur hier ist', () => {
  const local = { content: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B lokal' }, { id: 'n', title: 'Neu hier' }], labReview: { x: 1, y: 2 }, flag: true, same: [1] };
  const server = { content: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B Server' }, { id: 's', title: 'Nur Server' }], labReview: { x: 1, y: 3, z: 4 }, same: [1], neu: 5 };
  const d = S.diffStates(local, server); const by = (k) => d.find(x => x.key === k);
  assert.deepStrictEqual([by('content').onlyServer, by('content').changed, by('content').onlyLocal], [1, 1, 1]);
  assert.deepStrictEqual(Array.from(by('content').lostExamples), ['Nur Server', 'B Server']); assert.deepStrictEqual(Array.from(by('content').localExamples), ['Neu hier']);
  assert.deepStrictEqual([by('labReview').onlyServer, by('labReview').changed], [1, 1]); assert.ok(!by('same'));
  assert.strictEqual(by('neu').onlyServer, 1); assert.strictEqual(by('flag').onlyLocal, 1);
  assert.strictEqual(S.diffStates(local, JSON.parse(JSON.stringify(local))).length, 0);
});
t('Mehrere Tabs: ein Tab überschreibt die lokale Kopie nur, wenn er deren letzten Stand kennt', () => {
  const m = mem();
  const a = S.writeLocal(m, 'live', ST, { etag: '"e1"', rev: 0 }, true, { tab: 'A' }); assert.ok(a.ok && a.stamp && a.hash);
  const ex = S.peekLocal(m); assert.strictEqual(ex.writer, 'A'); assert.strictEqual(ex.stamp, a.stamp); assert.strictEqual(ex.pending, true);
  assert.ok(S.mayWrite(ex, { tab: 'A', lastSeen: a.stamp, base: '"e1"' }), 'eigener Stand');
  assert.ok(!S.mayWrite(ex, { tab: 'B', lastSeen: null, base: '"e1"' }), 'fremder ungespeicherter Stand wird nicht überschrieben');
  assert.ok(S.mayWrite(ex, { tab: 'B', lastSeen: a.stamp, base: '"e1"' }), 'Tab B hat diesen Stand gelesen');
  // „Serverstand laden“ in Tab A: neuer Stempel, nicht mehr ungespeichert, Basis = Server
  const st2 = S.writeLocal(m, 'live', { ...ST, srv: 1 }, { etag: '"e2"', rev: 0 }, false, { tab: 'A' }); const ex2 = S.peekLocal(m);
  assert.ok(!S.mayWrite(ex2, { tab: 'B', lastSeen: a.stamp, base: null }), 'veralteter Tab (Basis leer, alter Stempel) darf nicht zurückschreiben');
  assert.ok(S.mayWrite(ex2, { tab: 'C', lastSeen: null, base: '"e2"' }), 'gleicher Serverstand ohne Ungespeichertes: erlaubt');
  assert.ok(S.mayWrite(ex2, { tab: 'D', lastSeen: 'x', lastHash: st2.hash, base: '"e2"' }), 'gleicher Inhalt, gleiche Basis: erlaubt');
  const cp = S.clearPending(m, 'A'); assert.ok(cp && S.peekLocal(m).stamp === cp && S.peekLocal(m).pending === false);
  // Kopie aus älterer App-Version ohne Kennung bleibt beschreibbar (Übergang)
  const old = mem(); old.setItem('joga_state_v2', JSON.stringify({ format: 'joga-local', env: 'live', base: '"e1"', pending: false, state: ST }));
  assert.ok(S.mayWrite(S.peekLocal(old), { tab: 'A', lastSeen: null, base: '"e1"' }));
  // Ältere App-Version (Tab vor dem Deploy) schreibt die Kopie ohne Kennung: die alte Kennung darf nicht mehr gelten
  const m2 = mem(); S.writeLocal(m2, 'live', ST, { etag: '"e1"', rev: 0 }, false, { tab: 'N' });
  m2.setItem('joga_state_v2', JSON.stringify({ format: 'joga-local', env: 'live', base: null, pending: true, state: { ...ST, alt: 1 } }));
  const ex3 = S.peekLocal(m2); assert.strictEqual(ex3.stamp, null); assert.strictEqual(ex3.pending, true);
  assert.ok(!S.mayWrite(ex3, { tab: 'N', lastSeen: 'irgendwas', base: '"e1"' }), 'Tab mit neuem Code überschreibt den ungespeicherten Stand des alten Tabs nicht');
  assert.ok(S.mayWrite(ex3, { tab: 'N3', lastSeen: null, base: null }), 'neu geladener Tab hat diese Kopie gelesen');
  assert.strictEqual(S.hashOf('abc'), S.hashOf('abc')); assert.notStrictEqual(S.hashOf('abc'), S.hashOf('abd'));
});
console.log(n + ' Tests bestanden');
