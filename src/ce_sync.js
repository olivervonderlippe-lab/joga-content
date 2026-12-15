/* Speicherarchitektur S1: Konzept-Objekte der Content Engine im Browser.
   - Im Objektmodus (Dokument: ceStore.mode = 'objects') liegen volle Konzeptläufe NICHT im Zustandsdokument und NICHT in der lokalen
     Kopie (localStorage), sondern je Konzept als Objekt auf dem Server (/api/ce). Im Arbeitsspeicher hält state.labConcepts nur die
     geladenen Konzepte (Cache). Übersicht, Kreativgedächtnis, INSIGHTS und Kosten lesen den kompakten Index (labConceptIndex).
   - Jede Konzeptänderung wird zuerst dauerhaft lokal gesichert (IndexedDB, je Umgebung getrennt), dann bedingt auf den bekannten
     Objektstand geschrieben (ETag + Schreib-ID), dann im Index des Dokuments verwiesen (Revision, Prüfsumme). Die lokale Sicherung wird
     erst entfernt, wenn der Server das Dokument mit genau diesem Verweis bestätigt hat.
   - Zustände je Konzept: gespeichert · lokal gesichert · Synchronisation ausstehend (Objekt gespeichert, Index noch nicht bestätigt) ·
     Konflikt · Fehler. Nichts Neueres wird still überschrieben; Konflikte werden nur ausdrücklich gelöst.
   Keine Änderung der kreativen Logik: Konzeptinhalte werden unverändert (JSON) gespeichert. */
// Verbindung App ↔ Content-Ansicht: aktueller Konzeptspeicher und Statuszusammenfassung (Abonnement für die Anzeige)
const ceBus = { sum: null, subs: new Set(), mgr: null, deps: null };
const CS = (() => {
  const isObjects = (st) => !!(st && st.ceStore && st.ceStore.mode === 'objects');
  // Was ins Zustandsdokument und in die lokale Kopie gehört: im Objektmodus ohne den Cache der vollen Konzeptläufe
  const persistView = (st) => { if (!isObjects(st)) return st; const o = { ...st }; delete o.labConcepts; return o; };
  const refsOf = (st) => (st && st.labConceptRefs) || {};
  const hex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  const sha256 = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const bytesOf = (text) => new TextEncoder().encode(text).length;
  const KEEP_UNSAVED = 100; // die neuesten 100 nicht gespeicherten Läufe ohne Ausarbeitung bleiben vollständig
  const REPAIR_GRACE_MS = 90 * 1000; // frisch geschriebene Objekte: anderem Tab Zeit lassen, seinen Index zu speichern
  const LOG_KEEP = 30;

  // ---------- Lokale Zwischenablage (IndexedDB), je Umgebung eine eigene Datenbank ----------
  function idb(env) {
    const name = 'joga-ce-pending-' + (env || 'unbekannt'); let dbp = null, lastError = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('pending')) db.createObjectStore('pending', { keyPath: 'key' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('pending', mode), s = t.objectStore('pending'); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Abgebrochen')); }); };
    const guard = async (fn) => { try { const r = await fn(); lastError = null; return r; } catch (e) { lastError = String((e && (e.name + ': ' + e.message)) || e); throw e; } };
    return { name, env, error: () => lastError,
      all: () => guard(() => tx('readonly', s => s.getAll())).then(l => (l || []).filter(x => x.env === env)),
      put: (e) => guard(() => tx('readwrite', s => s.put({ ...e, env }))),
      del: (key) => guard(() => tx('readwrite', s => s.delete(key))) };
  }
  // Ersatz im Arbeitsspeicher (Tests; oder wenn IndexedDB nicht verfügbar ist – dann sichtbar gemeldet)
  function memPending(env, opts = {}) { const m = new Map(); let lastError = null;
    const chk = () => { if (opts.fail && opts.fail()) { lastError = 'QuotaExceededError: Speicher voll (Test)'; throw new Error(lastError); } lastError = null; };
    return { name: 'mem', env, memory: true, map: m, error: () => lastError, all: async () => [...m.values()].filter(x => x.env === env).map(x => JSON.parse(JSON.stringify(x))),
      put: async (e) => { chk(); m.set(e.key, JSON.parse(JSON.stringify({ ...e, env }))); }, del: async (k) => { m.delete(k); } }; }

  // ---------- Konzeptspeicher ----------
  // deps: { api(method, query, { body, headers }) → { status, data, headers }, pending, getState, update (Dokument ändern), setCache (nur Cache),
  //         notify(summary), now(), uid(), tab, client, env }
  function manager(deps) {
    const known = new Map();     // id → { etag, rev, sha } des Serverobjekts, soweit bekannt
    const lastRaw = new Map(), lastRef = new Map(); // zuletzt gesehener Inhalt je Konzept im Cache (Änderungserkennung)
    const queue = new Map(), running = new Map(), timers = new Map(), retryN = new Map();
    const entries = new Map();   // Spiegel der eigenen lokalen Sicherungen: id → Eintrag
    let localError = null, log = [], disposed = false;
    const keyOf = (id) => id + '|' + deps.tab;
    const summary = () => { const it = [...entries.values()];
      const by = (p) => it.filter(e => e.phase === p).map(e => ({ id: e.id, at: e.at, error: e.error || null, server: e.server || null }));
      const s = { lokal: by('lokal'), ausstehend: by('objekt'), konflikt: by('konflikt'), fehler: by('fehler'), localError, log: log.slice(0, 10) };
      s.allSaved = !it.length; s.status = s.konflikt.length ? 'Konflikt' : s.fehler.length ? 'Fehler' : s.lokal.length ? 'lokal gesichert' : s.ausstehend.length ? 'Synchronisation ausstehend' : 'gespeichert'; return s; };
    const notify = () => { if (!disposed && deps.notify) deps.notify(summary()); };
    const note = (t) => { log.unshift({ at: deps.now(), t }); log = log.slice(0, LOG_KEEP); };
    const putEntry = async (e) => { entries.set(e.id, e); try { await deps.pending.put(e); localError = null; } catch (x) { localError = 'Lokale Sicherung im Browser fehlgeschlagen (' + (deps.pending.error() || x.message) + '). Die Änderung liegt nur im Arbeitsspeicher dieses Tabs; bitte nicht schließen, bis „gespeichert“ erscheint, oder den Arbeitsstand herunterladen.'; } };
    const delEntry = async (e) => { if (entries.get(e.id) === e) entries.delete(e.id); try { await deps.pending.del(e.key); } catch (x) { localError = 'Lokale Sicherung konnte nicht bereinigt werden (' + x.message + ').'; } };
    // Gesehen: Cache-Inhalt gilt als bekannt (keine Schreibaufforderung)
    // origin: Prüfsumme des Serverstands, aus dem der Cache-Inhalt stammt. Nur gegen genau diesen Stand darf ein Schreibvorgang ohne
    // bekannten ETag nachträglich aufsetzen (z. B. direkt nach der Umstellung); jeder andere Serverstand ist ein Konflikt.
    const origin = new Map();
    const seen = (c, raw) => { const r = raw || JSON.stringify(c); lastRaw.set(c.id, r); lastRef.set(c.id, c); return sha256(r).then(h => { origin.set(c.id, h); return h; }); };

    // Änderungserkennung im Cache: nur tatsächlich geänderte Konzepte werden geschrieben
    function observe(state) {
      if (!isObjects(state) || disposed) return;
      (state.labConcepts || []).forEach(c => { if (!c || !c.id || lastRef.get(c.id) === c) return; const raw = JSON.stringify(c); lastRef.set(c.id, c);
        if (raw === lastRaw.get(c.id)) return; lastRaw.set(c.id, raw); queue.set(c.id, raw); run(c.id); });
    }
    async function run(id) {
      if (running.get(id)) return; running.set(id, true);
      try { while (queue.has(id)) { const raw = queue.get(id); queue.delete(id); await persist(id, raw); } } finally { running.delete(id); }
    }
    async function persist(id, raw) {
      const sha = await sha256(raw), e0 = entries.get(id), k = known.get(id);
      if (!e0 && k && k.sha === sha) return; // entspricht dem Serverstand
      let rec = null; try { rec = JSON.parse(raw); } catch (x) { rec = null; }
      const base = e0 ? (e0.phase === 'objekt' ? e0.objMeta.etag : e0.base) : (k ? k.etag : 'none');
      // Prüfsumme des Serverstands, auf dem diese Änderung aufbaut (bleibt auch über Neuladen in der Zwischenablage erhalten)
      const baseSha = e0 ? (e0.phase === 'objekt' ? e0.sha : e0.baseSha || null) : (k ? k.sha : origin.get(id) || null);
      const e = { key: keyOf(id), id, tab: deps.tab, raw, sha, base, baseSha, wid: 'w' + deps.uid() + deps.uid(), prevWids: (e0 ? (e0.prevWids || []).concat([e0.wid]) : []).slice(-10), at: deps.now(),
        phase: e0 && e0.phase === 'konflikt' ? 'konflikt' : 'lokal', server: e0 && e0.phase === 'konflikt' ? e0.server : null, created: rec && rec.created || null, kept: !!(rec && CE.kept(rec)), devs: rec ? (rec.devs || []).length : 0, status: rec ? rec.status || null : null };
      await putEntry(e); notify();
      if (e.phase === 'lokal') await send(id);
    }
    async function send(id) {
      const e = entries.get(id); if (!e || e.phase !== 'lokal' || disposed) return;
      clearTimeout(timers.get(id));
      let r; try { r = await deps.api('PUT', 'id=' + encodeURIComponent(id), { body: e.raw, headers: { 'x-joga-base-etag': e.base || 'none', 'x-joga-wid': e.wid, 'x-joga-client': deps.client || '' } }); }
      catch (x) { r = { status: 0, data: { error: 'Keine Verbindung' } }; }
      const cur = entries.get(id); if (cur !== e) return; // inzwischen ersetzt (neuere Änderung): deren Ablauf übernimmt
      const d = r.data || {};
      if (r.status === 200 && d.ok) {
        const m = d.meta; known.set(id, { etag: m.etag, rev: m.rev, sha: m.sha }); origin.set(id, m.sha); retryN.delete(id);
        const next = { ...e, phase: 'objekt', objMeta: m, error: null }; await putEntry(next);
        note((d.idempotent ? 'bestätigt (Wiederholung erkannt): ' : 'Objekt gespeichert: ') + id + ' r' + m.rev);
        deps.update(s => ({ ...s, labConceptRefs: { ...refsOf(s), [id]: { rev: m.rev, sha: m.sha, bytes: m.bytes, at: m.savedAt, created: e.created, kept: e.kept, devs: e.devs, status: e.status || null } } }));
        notify(); return;
      }
      if (r.status === 409 && d.code === 'conflict' && d.server && e.base === 'none' && e.baseSha && e.baseSha === d.server.sha && d.server.state === 'active') {
        // Cache stammt nachweislich aus genau diesem Serverstand (nur der ETag war unbekannt): darauf aufsetzen
        known.set(id, { etag: d.server.etag, rev: d.server.rev, sha: d.server.sha }); const next = { ...e, base: d.server.etag }; await putEntry(next); note('Basisstand ergänzt: ' + id); return send(id);
      }
      if (r.status === 409 && d.code === 'conflict' && d.server && (e.prevWids || []).includes(d.server.wid)) {
        // Der Server trägt bereits einen eigenen früheren Schreibvorgang dieses Konzepts (Antwort ging verloren): darauf aufbauen
        const next = { ...e, base: d.server.etag }; await putEntry(next); note('eigener früherer Schreibvorgang erkannt: ' + id); return send(id);
      }
      if (r.status === 409 || r.status === 404) { await putEntry({ ...e, phase: 'konflikt', server: d.server || null, error: d.error || 'Konflikt' }); note('Konflikt: ' + id); notify(); return; }
      if ([400, 413, 428].includes(r.status) || (r.status === 403 && d.code === 'live-disabled')) { await putEntry({ ...e, phase: 'fehler', error: d.error || ('Fehler ' + r.status) }); notify(); return; }
      // Verbindung, Server, Sperre (423): später erneut, lokal bleibt alles gesichert
      const n = (retryN.get(id) || 0); retryN.set(id, n + 1); const delay = Math.min(60000, 1500 * Math.pow(2, n));
      await putEntry({ ...e, error: (r.status === 423 ? 'Wiederherstellung läuft – Speichern pausiert' : d.error || 'Server nicht erreichbar') + '; neuer Versuch in ' + Math.round(delay / 1000) + ' Sek.' });
      timers.set(id, setTimeout(() => send(id), delay)); notify();
    }
    // Das Dokument wurde vom Server bestätigt (genau dieser Stand): lokale Sicherungen, deren Verweis darin steht, sind vollständig gespeichert
    async function onDocSaved(saved) {
      const refs = refsOf(saved);
      for (const e of [...entries.values()]) if (e.phase === 'objekt' && refs[e.id] && refs[e.id].sha === e.sha) { await delEntry(e); note('vollständig gespeichert: ' + e.id); }
      notify();
    }
    // Start: eigene und verwaiste lokale Sicherungen dieser Umgebung übernehmen (Neuladen, Absturz, geschlossener Tab)
    async function init(state, opts = {}) {
      let list = []; try { list = await deps.pending.all(); localError = null; } catch (x) { localError = 'Lokale Sicherung nicht lesbar (' + x.message + ').'; }
      const now = Date.parse(deps.now()), byId = new Map();
      // Sicherungen anderer, vermutlich noch offener Tabs (jünger als 2 Minuten) übernimmt dieser Tab nicht; der andere Tab speichert sie selbst
      list.forEach(e => { if (e.tab !== deps.tab && !opts.adoptAll && now - Date.parse(e.at || 0) < 120000) return;
        // Regelmäßige Nachprüfung: nur fremde, verwaiste Sicherungen; Konzepte, die dieser Tab gerade selbst speichert, erst danach
        if (opts.othersOnly && (e.tab === deps.tab || entries.has(e.id) || queue.has(e.id) || running.get(e.id))) return;
        (byId.get(e.id) || byId.set(e.id, []).get(e.id)).push(e); });
      const restored = [];
      for (const [id, es] of byId) {
        es.sort((a, b) => String(b.at).localeCompare(String(a.at)));
        const [newest, ...older] = es;
        const mine = { ...newest, key: keyOf(id), tab: deps.tab, note: newest.tab !== deps.tab ? 'aus früherer Sitzung übernommen' : newest.note };
        for (const o of es) if (o.key !== mine.key) { try { await deps.pending.del(o.key); } catch (x) { /* bleibt liegen, wird erneut übernommen */ } }
        if (older.some(o => o.sha !== newest.sha)) { mine.phase = mine.phase === 'objekt' ? 'objekt' : 'konflikt'; mine.error = 'Mehrere ungespeicherte Fassungen gefunden; die neueste ist geladen'; mine.alternatives = older.map(o => ({ at: o.at, sha: o.sha, raw: o.raw })); }
        await putEntry(mine); restored.push(mine);
        const refs = refsOf(state);
        if (mine.phase === 'objekt' && refs[id] && refs[id].sha === mine.sha) { await delEntry(mine); continue; } // Index war schon bestätigt
        // Ungespeicherten Inhalt in den Cache holen, damit er sichtbar ist (ohne neuen Schreibauftrag)
        try { const c = JSON.parse(mine.raw); deps.setCache(s => ({ ...s, labConcepts: [c, ...(s.labConcepts || []).filter(x => x.id !== id)] })); lastRaw.set(id, mine.raw); } catch (x) { /* Inhalt unlesbar: bleibt als Fehler sichtbar */ }
        if (mine.phase === 'objekt') { known.set(id, { etag: mine.objMeta.etag, rev: mine.objMeta.rev, sha: mine.sha }); deps.update(s => ({ ...s, labConceptRefs: { ...refsOf(s), [id]: { rev: mine.objMeta.rev, sha: mine.sha, bytes: mine.objMeta.bytes, at: mine.objMeta.savedAt, created: mine.created, kept: mine.kept, devs: mine.devs, status: mine.status || null } } })); }
        else if (mine.phase === 'lokal') send(id);
      }
      if (restored.length) note(restored.length + ' lokale Sicherung(en) übernommen');
      notify(); return restored;
    }
    // Konzept bei Bedarf laden (Übersicht lädt nichts). Lokal ungespeicherte Fassung hat Vorrang und bleibt markiert.
    async function load(id) {
      const e = entries.get(id); if (e) return { ok: true, local: true };
      const r = await deps.api('GET', 'id=' + encodeURIComponent(id));
      if (r.status !== 200) return { ok: false, error: (r.data && r.data.error) || 'Laden fehlgeschlagen (' + r.status + ')', missing: r.status === 404 };
      const raw = r.text, h = r.headers || {}, sha = await sha256(raw), ref = refsOf(deps.getState())[id];
      if (h.sha && h.sha !== sha) return { ok: false, error: 'Konzept-Objekt beschädigt (Prüfsumme stimmt nicht)', corrupt: true };
      if (h.state && h.state !== 'active') return { ok: false, error: 'Konzept-Objekt ist ' + (h.state === 'excluded' ? 'ausgeschlossen' : 'entfernt'), inactive: h.state };
      const c = JSON.parse(raw); known.set(id, { etag: h.etag, rev: +h.rev || 0, sha }); seen(c, raw);
      deps.setCache(s => ({ ...s, labConcepts: [c, ...(s.labConcepts || []).filter(x => x.id !== id)] }));
      return { ok: true, mismatch: !!(ref && ref.sha && ref.sha !== sha), sha, rev: +h.rev || 0 };
    }
    // Konflikt lösen – nur ausdrücklich
    async function takeServer(id) {
      const e = entries.get(id); const r = await deps.api('GET', 'id=' + encodeURIComponent(id)); if (r.status !== 200) return { ok: false, error: 'Serverfassung nicht ladbar' };
      if (r.headers.state && r.headers.state !== 'active') return { ok: false, error: 'Die Serverfassung ist ' + (r.headers.state === 'excluded' ? 'bei einer Wiederherstellung ausgeschlossen' : 'entfernt') + '. Bitte deine Fassung herunterladen.' };
      if (e) await delEntry(e); queue.delete(id);
      const c = JSON.parse(r.text), sha = await sha256(r.text); known.set(id, { etag: r.headers.etag, rev: +r.headers.rev || 0, sha }); seen(c, r.text);
      deps.setCache(s => ({ ...s, labConcepts: [c, ...(s.labConcepts || []).filter(x => x.id !== id)] }));
      deps.update(s => ({ ...s, labConceptRefs: { ...refsOf(s), [id]: { ...(refsOf(s)[id] || {}), rev: +r.headers.rev || 0, sha, bytes: bytesOf(r.text), at: deps.now() } }, labConceptIndex: CE.upsertIndex(s.labConceptIndex, c) }));
      note('Serverfassung übernommen: ' + id); notify(); return { ok: true };
    }
    async function keepMine(id) {
      const e = entries.get(id); if (!e) return { ok: false, error: 'Keine lokale Fassung' };
      const r = await deps.api('GET', 'action=list'); const it = r.status === 200 ? (r.data.items || []).find(x => x.id === id) : null;
      const next = { ...e, phase: 'lokal', base: it ? it.etag : 'none', wid: 'w' + deps.uid() + deps.uid(), prevWids: (e.prevWids || []).concat([e.wid]).slice(-10), error: null, server: null };
      await putEntry(next); note('eigene Fassung bewusst gespeichert: ' + id); await send(id); return { ok: true };
    }
    // Warten, bis alle Konzeptänderungen vollständig gespeichert sind (vor kostenpflichtigen Aufträgen)
    async function ensure(ms = 20000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { const s = summary(); if (s.konflikt.length) return 'Konzept-Konflikt'; if (s.fehler.length) return 'Konzept-Speicherfehler'; if (s.allSaved && !queue.size && !running.size) return 'ok'; await new Promise(r => setTimeout(r, 150)); }
      return 'Konzepte nach ' + Math.round(ms / 1000) + ' Sek. nicht vollständig gespeichert';
    }
    const dispose = () => { disposed = true; timers.forEach(t => clearTimeout(t)); };
    return { observe, init, load, send, onDocSaved, takeServer, keepMine, ensure, summary, dispose, seen, known, origin, entries, note, log: () => log, lastRaw };
  }

  // ---------- Index-Prüfung und -Reparatur (wiederholbar, nachvollziehbar, über das bedingte Speichern des Dokuments geschützt) ----------
  // Vergleich Verweise ↔ Objekt-Metadaten. Repariert werden nur eindeutige Fälle: Objekt weiter als sein Verweis (Index-Aktualisierung
  // fehlgeschlagen) und aktive Objekte ohne Verweis (neues Konzept, Index nie bestätigt). Ausgeschlossene/entfernte Objekte werden nie
  // reaktiviert, fehlende oder beschädigte nur gemeldet. Nichts wird gelöscht.
  function plan(state, items, opts = {}) {
    const refs = refsOf(state), byId = new Map(items.map(x => [x.id, x])), now = Date.parse(opts.now || new Date().toISOString()), mine = opts.pendingIds || new Set();
    const out = { adopt: [], update: [], missing: [], inactive: [], orphanInactive: [], fresh: [], ok: 0 };
    Object.entries(refs).forEach(([id, ref]) => { const o = byId.get(id);
      if (!o) { out.missing.push(id); return; }
      if (o.state !== 'active') { out.inactive.push({ id, state: o.state, reason: o.reason }); return; }
      if (o.sha === ref.sha) { out.ok++; return; }
      if (mine.has(id)) return;
      if (now - Date.parse(o.savedAt || 0) < REPAIR_GRACE_MS) { out.fresh.push(id); return; }
      if (o.rev > (ref.rev || 0)) out.update.push(id); else out.missing.push(id + ' (Revision ' + o.rev + ' älter als Verweis ' + ref.rev + ')'); });
    items.forEach(o => { if (refs[o.id]) return; if (o.state !== 'active') { out.orphanInactive.push({ id: o.id, state: o.state, reason: o.reason }); return; }
      if (mine.has(o.id)) return; if (now - Date.parse(o.savedAt || 0) < REPAIR_GRACE_MS) { out.fresh.push(o.id); return; } out.adopt.push(o.id); });
    return out;
  }
  // Ausführung: Objekte laden und prüfen, Index und Verweise im Dokument ergänzen (normales bedingtes Speichern), Protokoll im Dokument
  async function repair(deps, mgr, state, opts = {}) {
    const r = await deps.api('GET', 'action=list'); if (r.status !== 200) return { ok: false, error: 'Objektliste nicht abrufbar' };
    // Nur mit stark konsistenter Liste prüfen; sonst kein Protokolleintrag und keine Reparatur (veraltete Liste meldet sonst fälschlich „fehlend“)
    if (!r.data || r.data.consistency !== 'strong') return { ok: false, error: 'Objektliste nicht stark konsistent – Index-Prüfung ausgesetzt' };
    if (r.data.complete === false) return { ok: false, error: 'Objektliste unvollständig (' + (r.data.unreadable || '?') + ' ohne Metadaten) – Index-Prüfung ausgesetzt' };
    const p = plan(state, r.data.items || [], { now: deps.now(), pendingIds: new Set([...mgr.entries.keys()]) });
    const done = [], failed = [];
    for (const id of p.update.concat(p.adopt)) {
      const g = await deps.api('GET', 'id=' + encodeURIComponent(id)); if (g.status !== 200) { failed.push(id); continue; }
      const sha = await sha256(g.text); if (g.headers.sha && g.headers.sha !== sha) { failed.push(id + ' (beschädigt)'); continue; }
      let c; try { c = JSON.parse(g.text); } catch (x) { failed.push(id + ' (unlesbar)'); continue; }
      mgr.known.set(id, { etag: g.headers.etag, rev: +g.headers.rev || 0, sha }); mgr.seen(c, g.text);
      deps.setCache(s => ({ ...s, labConcepts: [c, ...(s.labConcepts || []).filter(x => x.id !== id)] }));
      deps.update(s => ({ ...s, labConceptRefs: { ...refsOf(s), [id]: { rev: +g.headers.rev || 0, sha, bytes: bytesOf(g.text), at: deps.now(), created: c.created || null, kept: !!CE.kept(c), devs: (c.devs || []).length, status: c.status || null, repaired: true } },
        labConceptIndex: CE.upsertIndex(s.labConceptIndex, c) }));
      done.push(id);
    }
    const entry = { at: deps.now(), trigger: opts.trigger || 'manuell', updated: p.update.filter(x => done.includes(x)), adopted: p.adopt.filter(x => done.includes(x)), failed, missing: p.missing, inactive: p.inactive.length, orphanInactive: p.orphanInactive.length, fresh: p.fresh.length, ok: p.ok, consistency: 'strong' };
    // Frühere Einträge ohne stark konsistente Liste (vor der Korrektur), die „fehlend“ meldeten: nicht löschen, sondern als nachweislich
    // falsch kennzeichnen, wenn alle damals gemeldeten Objekte jetzt (stark konsistent gelistet) aktiv vorhanden sind.
    const present = new Set((r.data.items || []).filter(o => o.state === 'active').map(o => o.id));
    const stale = (((state.ceStore || {}).repairs) || []).filter(x => !x.consistency && !x.invalid && (x.missing || []).length && x.missing.every(id => present.has(id)));
    const note = 'Nachweislich falscher Befund: Die Objektliste war damals nicht stark konsistent (Netlify-Zwischenspeicher, bis zu 60 s alt). Alle gemeldeten Objekte waren vorhanden; bestätigt durch stark konsistente Prüfung am ' + deps.now() + '.';
    const changed = done.length || failed.length || p.missing.length || stale.length;
    if (changed || opts.trigger === 'manuell') deps.update(s => ({ ...s, ceStore: { ...(s.ceStore || {}), repairs: [entry, ...(((s.ceStore || {}).repairs) || []).map(x => stale.some(y => y.at === x.at) ? { ...x, invalid: true, note } : x)].slice(0, 20) } }));
    return { ok: !failed.length && !p.missing.length, plan: p, entry };
  }

  // ---------- Aufbewahrung im Objektmodus: die neuesten 100 nicht gespeicherten Läufe ohne Ausarbeitung bleiben vollständig ----------
  // Ältere ungeschützte Läufe ohne Ausarbeitung: Objekt als „entfernt“ markieren (kein physisches Löschen), Verweis entfernen, Index bleibt.
  function retentionPlan(state, max = KEEP_UNSAVED) {
    const refs = refsOf(state); const cand = Object.entries(refs).filter(([id, r]) => !r.kept && !(r.devs > 0)).sort((a, b) => String(b[1].created || '').localeCompare(String(a[1].created || '')));
    return cand.slice(max).map(([id]) => id);
  }
  async function retention(deps, mgr, state, opts = {}) {
    const ids = retentionPlan(state, opts.max).filter(id => !mgr.entries.has(id)).slice(0, opts.limit || 10), done = [];
    const skipped = [];
    for (const id of ids) {
      // Vor dem Markieren den tatsächlichen Inhalt prüfen: Prüfsumme passt zum Verweis, nicht geschützt, keine Ausarbeitung, kein laufender Auftrag
      const g = await deps.api('GET', 'id=' + encodeURIComponent(id)); const ref = refsOf(state)[id] || {};
      if (g.status !== 200) { skipped.push(id + ' (nicht ladbar)'); continue; }
      const sha = await sha256(g.text); let c = null; try { c = JSON.parse(g.text); } catch (x) { c = null; }
      if (sha !== ref.sha || g.headers.sha !== sha) { skipped.push(id + ' (Prüfsumme weicht ab)'); continue; }
      if (!c || CE.kept(c) || (c.devs || []).length || c.status === 'läuft' || (c.jobId && c.status !== 'fertig' && c.status !== 'Fehler')) { skipped.push(id + ' (geschützt)'); continue; }
      const r = await deps.api('POST', 'action=mark&id=' + encodeURIComponent(id), { body: JSON.stringify({ state: 'removed', reason: 'verdichtet: älter als die neuesten ' + (opts.max || KEEP_UNSAVED) + ' nicht gespeicherten Läufe' }), headers: { 'x-joga-base-etag': g.headers.etag, 'x-joga-wid': 'prune:' + id + ':' + (+g.headers.rev || 0), 'x-joga-client': deps.client || '' } });
      if (r.status === 200) done.push(id); else skipped.push(id + ' (' + ((r.data && r.data.error) || r.status) + ')'); }
    if (done.length) deps.update(s => { const refs = { ...refsOf(s) }; done.forEach(id => delete refs[id]);
      return { ...s, labConceptRefs: refs, labConceptIndex: (s.labConceptIndex || []).map(x => done.includes(x.id) ? { ...x, detailsRemoved: deps.now() } : x), labConcepts: (s.labConcepts || []).filter(c => !done.includes(c.id)),
        ceStore: { ...(s.ceStore || {}), retention: [{ at: deps.now(), removed: done, skipped }, ...(((s.ceStore || {}).retention) || [])].slice(0, 20) } }; });
    return { removed: done, skipped };
  }

  // ---------- Umstellung (Migration), Rückweg, vollständiger Export ----------
  // Ausdrücklich ausgelöst, wiederholbar: jedes Konzept als Objekt schreiben (gleiche ID, unveränderter Inhalt), zurücklesen und per
  // Prüfsumme bestätigen; erst nach vollständiger Bestätigung das Dokument umstellen. Index-Einträge werden für das Kreativgedächtnis
  // vorab angereichert (sonst wären ältere Einträge ohne vollen Lauf ärmer).
  async function migrate(deps, state, opts = {}) {
    if (isObjects(state)) return { ok: false, error: 'Bereits auf Konzept-Objekte umgestellt' };
    const concepts = (state.labConcepts || []).filter(c => c && c.id), report = [], t0 = Date.now();
    for (const c of concepts) {
      const raw = JSON.stringify(c), sha = await sha256(raw), wid = 'mig:' + c.id + ':' + sha.slice(0, 16);
      let r = await deps.api('PUT', 'id=' + encodeURIComponent(c.id), { body: raw, headers: { 'x-joga-base-etag': 'none', 'x-joga-wid': wid, 'x-joga-client': 'Umstellung' } });
      if (r.status === 409 && r.data && r.data.server) {
        if (r.data.server.sha === sha) r = { status: 200, data: { ok: true, meta: r.data.server, existed: true } };
        else if (opts.overwriteStale) r = await deps.api('PUT', 'id=' + encodeURIComponent(c.id), { body: raw, headers: { 'x-joga-base-etag': r.data.server.etag, 'x-joga-wid': wid + ':o', 'x-joga-client': 'Umstellung (veraltete Kopie ersetzt)' } });
        else return { ok: false, error: 'Auf dem Server liegt bereits ein abweichendes Objekt für ' + c.id + ' (aus einer früheren Umstellung). Nichts umgestellt.', report, code: 'stale-object', id: c.id };
      }
      if (r.status !== 200 || !(r.data && r.data.ok)) return { ok: false, error: 'Objekt ' + c.id + ' nicht gespeichert: ' + ((r.data && r.data.error) || r.status), report };
      report.push({ id: c.id, bytes: bytesOf(raw), sha, rev: r.data.meta.rev, devs: (c.devs || []).length, versions: (c.devs || []).reduce((n, d) => n + (d.versions || []).length, 0), reviews: (c.devs || []).reduce((n, d) => n + (d.versions || []).filter(v => v.review).length, 0) });
    }
    // Verifikation: jedes Objekt zurücklesen, Prüfsumme und Inhalt byte-genau
    for (const x of report) { const g = await deps.api('GET', 'id=' + encodeURIComponent(x.id)); const sha = g.status === 200 ? await sha256(g.text) : null;
      if (sha !== x.sha) return { ok: false, error: 'Verifikation fehlgeschlagen für ' + x.id + ': Dokument unverändert, nichts umgestellt', report }; x.verified = true; }
    const full = new Map(concepts.map(c => [c.id, c]));
    const refs = Object.fromEntries(report.map(x => { const c = full.get(x.id); return [x.id, { rev: x.rev, sha: x.sha, bytes: x.bytes, at: deps.now(), created: c.created || null, kept: !!CE.kept(c), devs: x.devs, status: c.status || null }]; }));
    const mig = { at: deps.now(), concepts: report.length, bytes: report.reduce((n, x) => n + x.bytes, 0), ms: Date.now() - t0, backup: opts.backupKey || null, objects: report.map(x => ({ id: x.id, sha: x.sha, bytes: x.bytes, devs: x.devs, versions: x.versions, reviews: x.reviews })) };
    deps.update(s => ({ ...s, labConceptIndex: (s.labConceptIndex || []).map(x => x.f ? x : CE.enrichIndex(x, full)), labConceptRefs: refs,
      ceStore: { mode: 'objects', since: deps.now(), migrations: [mig, ...(((s.ceStore || {}).migrations) || [])].slice(0, 10), repairs: ((s.ceStore || {}).repairs) || [] } }));
    return { ok: true, report, migration: mig };
  }
  // Rückweg: alle aktiven verwiesenen Objekte laden und prüfen, dann wieder eingebettet speichern. Objekte bleiben auf dem Server (kein Löschen).
  async function unmigrate(deps, state, opts = {}) {
    if (!isObjects(state)) return { ok: false, error: 'Nicht im Objektmodus' };
    const refs = refsOf(state), list = [];
    for (const [id, ref] of Object.entries(refs)) { const g = await deps.api('GET', 'id=' + encodeURIComponent(id)); if (g.status !== 200) return { ok: false, error: 'Objekt ' + id + ' nicht ladbar: nichts zurückgestellt' };
      const sha = await sha256(g.text); if (ref.sha && sha !== ref.sha && !opts.acceptAhead) return { ok: false, error: 'Objekt ' + id + ' weicht vom Verweis ab (erst Index prüfen): nichts zurückgestellt' };
      list.push(JSON.parse(g.text)); }
    list.sort((a, b) => String(b.created).localeCompare(String(a.created)));
    deps.update(s => { const o = { ...s, labConcepts: list, ceStore: { ...(s.ceStore || {}), mode: 'embedded', rolledBackAt: deps.now() } }; delete o.labConceptRefs; return o; });
    return { ok: true, concepts: list.length };
  }
  // Vollständiger Export: Dokument + alle aktiven Konzept-Objekte (+ lokal ungespeicherte Fassungen gekennzeichnet)
  async function exportFull(deps, mgr, state) {
    const objects = {}, problems = [];
    if (isObjects(state)) for (const [id, ref] of Object.entries(refsOf(state))) { const g = await deps.api('GET', 'id=' + encodeURIComponent(id));
      if (g.status !== 200) { problems.push(id + ': nicht ladbar'); continue; } const sha = await sha256(g.text); objects[id] = { raw: g.text, sha256: sha, rev: +g.headers.rev || 0, refSha: ref.sha || null }; }
    const local = mgr ? [...mgr.entries.values()].map(e => ({ id: e.id, phase: e.phase, at: e.at, sha256: e.sha, raw: e.raw })) : [];
    return { format: 'joga-export', v: 1, env: deps.env, at: deps.now(), mode: isObjects(state) ? 'objects' : 'embedded', doc: persistView(state), objects, localPending: local, problems,
      note: 'Vollständiger Export: Zustandsdokument und alle aktiven Konzept-Objekte. Lokal ungespeicherte Konzeptfassungen gesondert unter localPending. Nicht enthalten: KI-Auftragsdaten und Rohantworten.' };
  }
  // Import des Exports als eingebetteter Stand (Rückweg ohne Server-Objekte): Konzepte aus den Objekten wieder ins Dokument
  const docFromExport = (ex) => { const doc = { ...ex.doc }; if (ex.mode === 'objects') { doc.labConcepts = Object.values(ex.objects || {}).map(o => JSON.parse(o.raw)); delete doc.labConceptRefs; doc.ceStore = { ...(doc.ceStore || {}), mode: 'embedded', fromExport: ex.at }; } return doc; };

  return { isObjects, persistView, refsOf, sha256, bytesOf, idb, memPending, manager, plan, repair, retentionPlan, retention, migrate, unmigrate, exportFull, docFromExport, KEEP_UNSAVED, REPAIR_GRACE_MS };
})();
