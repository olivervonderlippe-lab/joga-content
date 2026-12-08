/* Speicherabsicherung (Schritt A): reine Hilfsfunktionen ohne UI.
   - Lokale Kopie im Browser als Umschlag { format, env, base, rev, pending, at, state } unter 'joga_state_v2'.
     pending = es gibt Änderungen, die der Server noch nicht bestätigt hat. base = ETag des Serverstands, auf dem sie aufbauen.
   - Lokales Speichern ist nie gleich Serverspeicherung: nur eine Serverantwort mit neuem ETag setzt pending zurück.
   - Fehler beim lokalen Speichern (z. B. Speicher voll) werden abgefangen und gemeldet, nie geworfen.
   - Keine Daten werden verkleinert oder verworfen. */
const SYNC = (() => {
  const KEY = 'joga_state_v2', LEGACY = 'joga_state', FORMAT = 'joga-local', VERSION = 1;
  // Mehrere Tabs teilen sich die lokale Kopie. META_KEY ist eine kleine Kennung der zuletzt geschriebenen Kopie:
  // Stempel (Zeit + Tab), Basisstand (Server-ETag), ungespeichert ja/nein. Damit erkennt ein Tab, dass ein anderer Tab
  // inzwischen einen anderen Stand geschrieben hat, und überschreibt ihn nicht mit seinem veralteten Stand.
  const META_KEY = 'joga_state_v2_meta';
  // Inhaltskennung der lokalen Kopie (FNV-1a über den Zustandstext + Länge): gleicher Inhalt in zwei Tabs ist kein Widerspruch
  const hashOf = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + str.length; };
  let stampN = 0; // Stempel eindeutig, auch bei zwei Schreibvorgängen in derselben Millisekunde
  const newStamp = (tab) => new Date().toISOString() + '#' + (tab || '') + '#' + (++stampN) + Math.random().toString(36).slice(2, 7);
  // Grenzen: Übertragung = 6 MB je Anfrage und Antwort (synchrone Netlify Functions). Browser-Speicher: ca. 5 MiB je Website (MDN),
  // gezählt in Zeichen (UTF-16). Schwellen mit Abstand zur Grenze, damit Zeit zum Handeln bleibt.
  const LIMITS = {
    transfer: { max: 6 * 1024 * 1024, hard: 6 * 1024 * 1024 - 64 * 1024, warn: 4 * 1024 * 1024, critical: 5 * 1024 * 1024, unit: 'Bytes (UTF-8)' },
    local: { max: 5 * 1024 * 1024, warn: 3.5 * 1024 * 1024, critical: 4.5 * 1024 * 1024, unit: 'Zeichen' },
  };
  const utf8 = (str) => { let b = 0; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); if (c < 0x80) b += 1; else if (c < 0x800) b += 2; else if (c >= 0xd800 && c <= 0xdbff) { b += 4; i++; } else b += 3; } return b; };
  const level = (n, L) => n >= (L.hard || L.max) ? 'blockiert' : n >= L.critical ? 'kritisch' : n >= L.warn ? 'warnung' : 'ok';
  const mb = (n) => (n / 1024 / 1024).toFixed(2).replace('.', ',') + ' MB';
  // Größe je Datenbereich (oberste Ebene des Dokuments), absteigend
  function sizeReport(state) {
    const parts = Object.keys(state || {}).map(k => { let s = ''; try { s = JSON.stringify(state[k]) || ''; } catch (e) { s = ''; } return { key: k, bytes: utf8(s), chars: s.length }; }).sort((a, b) => b.bytes - a.bytes);
    const body = JSON.stringify(state || {}); const bytes = utf8(body);
    return { bytes, chars: body.length, parts, transfer: level(bytes, LIMITS.transfer) };
  }
  // Lokale Kopie lesen: neuer Umschlag oder Altbestand (unbekannt, ob ungespeichert → wie bisher als gespeichert behandelt)
  function readLocal(storage) {
    try {
      const raw = storage.getItem(KEY);
      if (raw) { const e = JSON.parse(raw); if (e && e.format === FORMAT && e.state) return { ...e, stamp: e.stamp || null, hash: e.hash || hashOf(JSON.stringify(e.state)), chars: raw.length, legacy: false }; }
      const old = storage.getItem(LEGACY);
      if (old) return { format: FORMAT, env: null, base: null, rev: 0, pending: false, at: null, state: JSON.parse(old), chars: old.length, legacy: true, raw: old };
    } catch (e) { return { error: String(e && e.message || e) }; }
    return null;
  }
  // Lokale Kopie schreiben. Bei vollem Speicher wird der Altbestand entfernt (nur eine Doppelkopie desselben Zustands) und einmal erneut versucht.
  function writeMeta(storage, m) { try { storage.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* Kennung ist klein; scheitert sie, greift die Rückfallprüfung über die Kopie selbst */ } }
  // Kennung der aktuell gespeicherten lokalen Kopie (klein; Rückfall: aus der Kopie selbst)
  function peekLocal(storage) {
    // Die Kennung gilt nur, wenn die Kopie sie auch trägt. Eine ältere App-Version (offener Tab vor dem Deploy) schreibt die Kopie ohne Kennung.
    try { const raw = storage.getItem(KEY); if (!raw) return null;
      try { const m = JSON.parse(storage.getItem(META_KEY) || 'null'); if (m && m.stamp && raw.indexOf('"stamp":"' + m.stamp + '"') >= 0) return m; } catch (e) { /* weiter */ }
      const e = JSON.parse(raw); return { stamp: e.stamp || null, writer: e.writer || null, base: e.base || null, pending: !!e.pending, env: e.env || null, hash: e.hash || null }; } catch (e) { return null; }
  }
  // Darf dieser Tab die lokale Kopie überschreiben? Nur wenn er den zuletzt geschriebenen Stand kennt (gelesen oder selbst
  // geschrieben), oder wenn die vorhandene Kopie keine ungespeicherten Änderungen enthält und auf demselben Serverstand beruht.
  function mayWrite(existing, me) {
    if (!existing) return true;
    if (existing.writer && existing.writer === me.tab) return true;
    if (existing.stamp && existing.stamp === me.lastSeen) return true;
    if (existing.hash && existing.hash === me.lastHash && (existing.base || null) === (me.base || null)) return true; // gleicher Inhalt, gleicher Basisstand
    if (!existing.stamp && !me.lastSeen) return true; // Kopie aus älterer App-Version ohne Kennung, beim Laden gelesen
    if (!existing.pending && (existing.base || null) === (me.base || null)) return true;
    return false;
  }
  function writeLocal(storage, env, state, meta, pending, opts = {}) {
    let raw = '', hash = ''; const stamp = newStamp(opts.tab);
    try { const st = JSON.stringify(state); hash = hashOf(st); raw = JSON.stringify({ format: FORMAT, v: VERSION, env, base: meta.etag || null, rev: meta.rev || 0, pending: !!pending, at: new Date().toISOString(), stamp, writer: opts.tab || null, hash, state }); }
    catch (e) { return { ok: false, error: 'Zustand nicht serialisierbar: ' + e.message, chars: 0 }; }
    try { storage.setItem(KEY, raw); }
    catch (e) {
      try { if (storage.getItem(LEGACY) != null) { storage.removeItem(LEGACY); storage.setItem(KEY, raw); writeMeta(storage, { stamp, writer: opts.tab || null, base: meta.etag || null, pending: !!pending, env, hash }); return { ok: true, stamp, hash, chars: raw.length, freedLegacy: true, level: level(raw.length, LIMITS.local) }; } } catch (e2) { /* weiter unten melden */ }
      return { ok: false, quota: /quota/i.test(String(e && (e.name || e.message))), error: String(e && (e.name || e.message) || e), chars: raw.length };
    }
    writeMeta(storage, { stamp, writer: opts.tab || null, base: meta.etag || null, pending: !!pending, env, hash });
    try { if (storage.getItem(LEGACY) != null) storage.removeItem(LEGACY); } catch (e) { /* Altbestand bleibt, schadet nicht */ }
    return { ok: true, stamp, hash, chars: raw.length, level: level(raw.length, LIMITS.local) };
  }
  // Nur Markierung „ungespeichert“ entfernen (z. B. nach ausdrücklicher Übernahme des Serverstands)
  function clearPending(storage, tab) { try { const raw = storage.getItem(KEY); if (!raw) return null; const e = JSON.parse(raw); e.pending = false; e.stamp = newStamp(tab); e.writer = tab || null; storage.setItem(KEY, JSON.stringify(e)); writeMeta(storage, { stamp: e.stamp, writer: e.writer, base: e.base || null, pending: false, env: e.env || null, hash: e.hash || null }); return e.stamp; } catch (e) { return null; } }
  // Entscheidung beim Laden: Server, lokale Änderungen fortsetzen oder Konflikt. Nie still verwerfen.
  function decideOnLoad(local, server) {
    // Altbestand der bisherigen App-Version: Ob er ungespeichert war, ist unbekannt. Weicht er vom Serverstand ab, nicht still verwerfen.
    if (local && local.legacy && local.raw && server.raw != null && local.raw !== server.raw && server.raw !== 'null')
      return { use: 'conflict', why: 'Die lokale Kopie aus der bisherigen App-Version weicht vom Serverstand ab. Vielleicht enthält sie ungespeicherte Änderungen, vielleicht wurde inzwischen auf einem anderen Gerät gespeichert.' };
    // Leerer Server, aber lokale Daten vorhanden: lokale Daten übernehmen und speichern (nichts auf dem Server, was verloren ginge)
    if (local && !local.error && local.state && server.raw === 'null' && (!local.env || !server.env || local.env === server.env)) return { use: 'local', why: 'Auf dem Server liegt noch kein Dokument. Die lokale Kopie wird übernommen und gespeichert.' };
    if (!local || local.error || !local.pending) return { use: 'server' };
    if (local.env && server.env && local.env !== server.env) return { use: 'server', note: 'Lokale Kopie aus anderer Umgebung (' + local.env + ') wird nicht verwendet.' };
    if (local.base && local.base === server.etag) return { use: 'local', why: 'Ungespeicherte Änderungen auf aktuellem Serverstand: werden jetzt gespeichert.' };
    return { use: 'conflict', why: 'Ungespeicherte Änderungen auf einem älteren Serverstand. Der Server wurde inzwischen geändert.' };
  }
  // Wiederholung nach Fehlern: 5 s, 15 s, 30 s, 60 s, danach alle 2 Minuten
  const retryDelay = (n) => [5000, 15000, 30000, 60000][n] || 120000;
  // Arbeitsstand als Datei (Notsicherung, nicht das spätere Backup-Format)
  const workFile = (state, env, meta, pending) => ({ format: 'joga-arbeitsstand', v: 1, env, exportedAt: new Date().toISOString(), base: meta.etag || null, rev: meta.rev || 0, pending: !!pending, state });
  const clientLabel = (ua) => /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Browser';
  // Gegenüberstellung vor einer bewussten Überschreibung: was liegt auf dem Server, das verloren ginge?
  // Listen mit id: nur auf dem Server, nur hier, auf beiden verschieden. Objekte: Einträge. Sonst: Wert geändert.
  function diffStates(local, server) {
    const keys = [...new Set([...Object.keys(local || {}), ...Object.keys(server || {})])], out = [];
    const name = (x) => x && typeof x === 'object' ? String(x.title || x.name || x.label || x.id) : String(x);
    for (const k of keys) {
      const a = local ? local[k] : undefined, b = server ? server[k] : undefined;
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      if (Array.isArray(a) && Array.isArray(b) && a.concat(b).every(x => x && typeof x === 'object' && x.id != null)) {
        const ma = new Map(a.map(x => [x.id, x])), mb = new Map(b.map(x => [x.id, x]));
        const onlyServer = b.filter(x => !ma.has(x.id)), onlyLocal = a.filter(x => !mb.has(x.id)), changed = b.filter(x => ma.has(x.id) && JSON.stringify(ma.get(x.id)) !== JSON.stringify(x));
        out.push({ key: k, kind: 'liste', onlyServer: onlyServer.length, onlyLocal: onlyLocal.length, changed: changed.length, lostExamples: onlyServer.concat(changed).slice(0, 5).map(name), localExamples: onlyLocal.slice(0, 3).map(name) });
      } else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        const ks = [...new Set([...Object.keys(a), ...Object.keys(b)])];
        const onlyServer = ks.filter(x => !(x in a)), onlyLocal = ks.filter(x => !(x in b)), changed = ks.filter(x => x in a && x in b && JSON.stringify(a[x]) !== JSON.stringify(b[x]));
        out.push({ key: k, kind: 'eintraege', onlyServer: onlyServer.length, onlyLocal: onlyLocal.length, changed: changed.length, lostExamples: onlyServer.concat(changed).slice(0, 5), localExamples: onlyLocal.slice(0, 3) });
      } else out.push({ key: k, kind: 'wert', onlyServer: a === undefined ? 1 : 0, onlyLocal: b === undefined ? 1 : 0, changed: a !== undefined && b !== undefined ? 1 : 0, lostExamples: [], localExamples: [] });
    }
    return out.sort((x, y) => (y.onlyServer + y.changed) - (x.onlyServer + x.changed));
  }
  const CONFIRM_WORD = 'ÜBERSCHREIBEN';
  return { KEY, META_KEY, peekLocal, mayWrite, hashOf, LEGACY, FORMAT, LIMITS, utf8, level, mb, sizeReport, readLocal, writeLocal, clearPending, decideOnLoad, retryDelay, workFile, clientLabel, diffStates, CONFIRM_WORD };
})();
