/* ---- Export (Phase 1): reine Logik ohne Oberfläche – Schnittarten, Prüfungen, Anzeige. Getestet in tests/export_core.test.js ---- */
const EXPORT = (() => {
  const MIN_PART = 0.5, MAX_PARTS = 10, MAX_SECONDS = 300, MAX_BYTES = 4e9;
  const r3 = (n) => Math.round(n * 1000) / 1000;
  // Videoende auf ganze Millisekunden ABrunden: ein aufgerundetes Ende läge hinter dem echten Videoende (Fehler „außerhalb des Videos“)
  const end3 = (dur) => Math.floor(dur * 1000 + 1e-6) / 1000;
  const fail = (msg) => ({ ok: false, error: msg, segments: [] });
  const okSegs = (segments, note) => ({ ok: true, error: null, segments, note: note || null });
  // Gemeinsame Prüfung: Anzahl, Mindestlänge, Reihenfolge, Grenzen
  function check(segs, dur) {
    if (!segs.length) return fail('Keine Teile');
    if (segs.length > MAX_PARTS) return fail(`Höchstens ${MAX_PARTS} Teile (jetzt ${segs.length})`);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (!(s.end - s.start >= MIN_PART - 1e-9)) return fail(`Teil ${i + 1} ist kürzer als 0,5 s`);
      if (s.start < 0 || s.end > dur + 1e-6) return fail(`Teil ${i + 1} liegt außerhalb des Videos`);
      if (i && s.start < segs[i - 1].end - 1e-6) return fail('Teile überschneiden sich');
    }
    return null;
  }
  function validDuration(dur) {
    if (!(dur > 0)) return 'Videodauer nicht lesbar';
    if (dur > MAX_SECONDS + 0.5) return `Video ist ${fmtDur(dur)} lang, erlaubt sind höchstens ${MAX_SECONDS} s`;
    return null;
  }
  // Gleich große Teile: Anzahl 2–10
  function equal(dur, n) {
    const e = validDuration(dur); if (e) return fail(e);
    n = Math.floor(Number(n)); if (!(n >= 2 && n <= MAX_PARTS)) return fail('Anzahl 2 bis 10');
    const D = end3(dur), segs = []; for (let i = 0; i < n; i++) segs.push({ start: r3(D * i / n), end: i === n - 1 ? D : r3(D * (i + 1) / n) });
    return check(segs, dur) || okSegs(segs);
  }
  // Zeitintervall: alle x Sekunden, Rest als letzter Teil; ein Rest unter 0,5 s wird dem vorletzten Teil angehängt
  function interval(dur, sec) {
    const e = validDuration(dur); if (e) return fail(e);
    sec = Number(sec); if (!(sec >= 1)) return fail('Intervall mindestens 1 s');
    const D = end3(dur), segs = []; for (let i = 0; i * sec < D - 1e-6; i++) segs.push({ start: r3(i * sec), end: Math.min(D, r3((i + 1) * sec)) });
    let note = null;
    const last = segs[segs.length - 1];
    if (segs.length > 1 && last.end - last.start < MIN_PART) { segs.pop(); segs[segs.length - 1].end = D; note = 'Rest unter 0,5 s an den vorletzten Teil angehängt'; }
    else if (segs.length > 1 && Math.abs((last.end - last.start) - sec) > 1e-3) note = `Letzter Teil ${fmtDur(last.end - last.start)} (Rest)`;
    return check(segs, dur) || okSegs(segs, note);
  }
  // Schnittmarken: Zeitpunkte, an denen geschnitten wird (Anfang und Ende kommen automatisch dazu)
  function marks(dur, list) {
    const e = validDuration(dur); if (e) return fail(e);
    const pts = [...new Set((list || []).map(Number).filter(x => Number.isFinite(x)).map(r3))].sort((a, b) => a - b);
    if (pts.some(x => x <= 0 || x >= end3(dur))) return fail('Marken müssen zwischen Anfang und Ende liegen');
    const cuts = [0, ...pts, end3(dur)], segs = [];
    for (let i = 0; i < cuts.length - 1; i++) segs.push({ start: cuts[i], end: cuts[i + 1] });
    if (segs.length < 2) return fail('Mindestens eine Schnittmarke setzen');
    return check(segs, dur) || okSegs(segs);
  }
  // Eingabe „12,5 31 1:05“ → Sekunden. Trennung durch Leerzeichen, Semikolon oder Zeilenumbruch; Komma = Dezimalzeichen; m:ss erlaubt
  function parseMarks(text) {
    const out = [], bad = [];
    for (const raw of String(text || '').split(/[;\s]+/)) {
      const t = raw.trim(); if (!t) continue;
      const m = /^(?:(\d+):)?(\d+(?:[.,]\d+)?)$/.exec(t);
      if (!m) { bad.push(t); continue; }
      out.push((m[1] ? Number(m[1]) * 60 : 0) + Number(m[2].replace(',', '.')));
    }
    return { values: out, bad };
  }
  function fileCheck(f, dur) {
    if (!f) return 'Keine Datei gewählt';
    if (!(f.size > 0)) return 'Datei ist leer';
    if (f.size > MAX_BYTES) return `Datei ist ${fmtBytes(f.size)} groß, erlaubt sind höchstens 4 GB`;
    if (f.type && !/^video\//.test(f.type)) return 'Keine Videodatei';
    return validDuration(dur);
  }
  function fmtDur(s) { if (!(s >= 0)) return '–'; const m = Math.floor(s / 60), x = s - m * 60; return m ? `${m}:${x.toFixed(1).padStart(4, '0').replace('.', ',')} min` : `${x.toFixed(1).replace('.', ',')} s`; }
  function fmtBytes(n) { if (n == null) return '–'; return n >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB'; }
  function fmtUsd(n) { return n == null ? '–' : n.toFixed(4).replace('.', ',') + ' $'; }
  const STATE = { uploading: 'Upload offen', queued: 'Wartet', starting: 'Startet', running: 'Läuft', done: 'Fertig', failed: 'Fehlgeschlagen', aborted: 'Abgebrochen' };
  const ERROR = { 'cpu-bound': 'Hochrechnung über 10 min – zu rechenintensiv für diese Maschine', 'cost-limit': 'Kostengrenze erreicht', timeout: 'Zeitlimit erreicht', 'budget-exhausted': 'Kostenbudget ausgeschöpft', 'machine-lost': 'Maschine verloren', 'start-failed': 'Maschine konnte nicht starten', 'timeout-reaper': 'Maschine zu lange aktiv – beendet', 'queue-timeout': 'Wartete länger als 24 h', aborted: 'Abgebrochen', 'source-too-long': 'Quelle länger als 300 s', 'no-video': 'Keine Videospur', 'upload-failed': 'Ergebnis konnte nicht gespeichert werden' };
  const active = (s) => ['queued', 'starting', 'running'].includes(s);
  const terminal = (s) => ['done', 'failed', 'aborted'].includes(s);
  return { MIN_PART, MAX_PARTS, MAX_SECONDS, MAX_BYTES, equal, interval, marks, parseMarks, fileCheck, fmtDur, fmtBytes, fmtUsd, STATE, ERROR, active, terminal };
})();
