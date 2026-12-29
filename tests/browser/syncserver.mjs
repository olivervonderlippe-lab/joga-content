// Testserver: echte data.mjs-Function, Blob-Speicher im Arbeitsspeicher mit ETag/CAS, Fehlerinjektion.
import http from 'node:http'; import fs from 'node:fs';
const REPO = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
process.env.APP_PIN = '4711'; process.env.ADMIN_PIN = 'adm-geheim';
const { makeHandler } = await import(REPO + '/netlify/functions/data.mjs');
const { makeBackupHandler } = await import(REPO + '/netlify/functions/backup.mjs');
const { makeCeHandler } = await import(REPO + '/netlify/functions/ce.mjs');
const { claimJob, reprocessJob } = await import(REPO + '/netlify/lib/jobs.mjs');
let bkFail = false, liveMode = false;
// Live-Simulation: Anfragen laufen über die Hauptadresse mit Production-Kontext, wie auf Netlify
const reqUrl = (req) => (liveMode ? 'https://joga-content.netlify.app' : 'http://localhost') + req.url;
const ctxOf = (req) => ({ ip: req.headers['x-test-ip'] || '127.0.0.1', ...(liveMode ? { deploy: { context: 'production', published: true, id: 'dep-test' } } : {}) });
const data = {}, meta = {}; let n = 0, fail = null, delay = 0;
const getStore = (name) => { data[name] = data[name] || {}; meta[name] = meta[name] || {};
  const put = (k, v, o = {}) => { if (bkFail && name.startsWith('joga-backups')) throw new Error('Backup-Speicher nicht erreichbar (Test)'); const has = k in data[name];
    if (o.onlyIfNew && has) return { modified: false };
    if (o.onlyIfMatch && (!has || meta[name][k].etag !== o.onlyIfMatch)) return { modified: false };
    data[name][k] = v; meta[name][k] = { etag: '"e' + (++n) + '"', metadata: o.metadata || {} }; return { modified: true, etag: meta[name][k].etag }; };
  return { get: async k => data[name][k] ?? null, getWithMetadata: async k => k in data[name] ? { data: data[name][k], ...meta[name][k] } : null,
    getMetadata: async k => { if (bkFail && name.startsWith('joga-backups')) throw new Error('Backup-Speicher nicht erreichbar (Test)'); return k in data[name] ? { ...meta[name][k] } : null; },
    list: async ({ prefix = '' } = {}) => ({ blobs: Object.keys(data[name]).filter(k => k.startsWith(prefix)).map(k => ({ key: k, etag: meta[name][k].etag })), directories: [] }),
    delete: async k => { delete data[name][k]; delete meta[name][k]; },
    set: async (k, v, o) => put(k, v, o), setJSON: async (k, v, o) => put(k, JSON.stringify(v), o) }; };
let ceMode = 'ok', ceDelay = 300, ceStarted = 0, ceDup = 0, ceErrType = null; const ceJobs = {}, ceByType = {}, ceLast = {}; let labStarted = 0; const labLast = {};
// PR 2: Ausarbeitung und Review aus Fixtures; Regenerierung liefert die Zielbereiche (überarbeitet) und zusätzlich einen geänderten Titel (muss ignoriert werden)
const devStub = JSON.parse(fs.readFileSync(REPO + '/tests/fixtures/ce_develop_stub.json', 'utf8')), revStub = JSON.parse(fs.readFileSync(REPO + '/tests/fixtures/ce_review_stub.json', 'utf8'));
const mark = (x) => { const o = JSON.parse(JSON.stringify(x)); ['text', 'staging', 'lead', 'principle', 'why'].forEach(k => { if (typeof o[k] === 'string') o[k] += ' (überarbeitet)'; }); return o; };
const devDone = (p) => { const j = JSON.parse(JSON.stringify(devStub)); const v = p.format === 'F' ? 60 : 30; j.concept.videoSec = v; j.dramaturgy.flow[1].to = v; j.minimal.shots[0].to = v; j.enhanced.shots[1].to = v;
  if (['regen', 'apply', 'revision'].includes(p.mode)) { const o = { claims: [], followUps: [{ area: 'sound', why: 'Test' }], changeNote: 'Überarbeitet: ' + (p.targets || []).join(', '), concept: { ...p.concept.concept, title: 'Eigenmächtig geänderter Titel' } };
    (p.targets || []).forEach(k => { o[k] = mark(p.concept[k]); }); return o; }
  if (p.mode === 'alternative') { j.concept.title = 'Alternative: Der laute Test'; j.concept.expression = 'PLAYFUL'; j.changeNote = 'Kreative Alternative'; }
  if (p.mode === 'family') { j.concept.title = 'Familie: Der erklärte Test'; j.sharedFootage = { shared: ['Einstellung 1'], extraShots: ['Detail Becken'], extraEffort: '5 Min.', worth: 'ja' }; j.changeNote = 'Familienmitglied'; }
  return j; };
const ceStub = JSON.parse(fs.readFileSync(REPO + '/tests/fixtures/ce_explore_stub.json', 'utf8'));
const ceDone = (p) => { const j = JSON.parse(JSON.stringify(ceStub)); const f = p.format || 'M';
  j.ideas.forEach(i => { i.format = f; i.videoSec = f === 'F' ? 60 : 30; i.movementNeed = p.start === 'bewegung' ? null : { character: 'kontrolliert', start: 'Stand', end: 'Stand', regions: [], space: null, props: ['Glas'], hard: [{ text: 'kein Handstütz', type: 'ausschluss', excl: 'hand' }, { text: 'Beide Hände halten ein Glas', type: 'requisite', excl: null }], soft: ['Höhenwechsel'] }; });
  return { status: 'done', json: j, usage: { input_tokens: 6000, output_tokens: 4500, cache_read_input_tokens: 0, cache_creation_input_tokens: 3000 }, usageParts: [{ note: '', usage: { input_tokens: 6000, output_tokens: 4500, cache_read_input_tokens: 0, cache_creation_input_tokens: 3000 } }], ms: 300 }; };
const handler = makeHandler(getStore); const bkHandler = makeBackupHandler(getStore); const ceHandler = makeCeHandler(getStore);
let ceFail = null; // S1: /__cefail?m=down|lose|423 – Konzept-Objekte: Verbindung weg, Antwort verloren (gespeichert, aber 502), Sperre
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/__env') { const p = u.searchParams.get('pin'), a = u.searchParams.get('admin'); if (p === 'off') delete process.env.APP_PIN; if (p === 'on') process.env.APP_PIN = '4711'; if (a === 'off') delete process.env.ADMIN_PIN; if (a === 'on') process.env.ADMIN_PIN = 'adm-geheim'; res.end('ok'); return; }
  if (u.pathname === '/__mode') { liveMode = u.searchParams.get('live') === '1'; res.end('ok'); return; }
  if (u.pathname === '/__liveflag') { const v = u.searchParams.get('v'); if (v == null) delete process.env.LIVE_RESTORE_ENABLED; else process.env.LIVE_RESTORE_ENABLED = v; res.end('ok'); return; }
  if (u.pathname === '/__ldoc') { const st = data['joga-content'] || {}; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ meta: (meta['joga-content'] || {})['state.json'] || null, titles: st['state.json'] ? JSON.parse(st['state.json']).content.map(c => c.title) : [], backups: Object.keys(data['joga-backups'] || {}), test: Object.keys(data['joga-content-test'] || {}).length })); return; }
  if (u.pathname === '/__live') { let b = ''; for await (const c of req) b += c; data['joga-content'] = { 'state.json': b }; meta['joga-content'] = { 'state.json': { etag: '"live' + (++n) + '"', metadata: {} } }; res.end('ok'); return; }
  if (u.pathname === '/__corrupt') { const st = data['joga-backups-test']; const k = Object.keys(st).filter(x => x.startsWith('backups/manual/')).sort().pop(); const f = JSON.parse(st[k]); f.data = f.data.replace('Stand', 'Xtand'); st[k] = JSON.stringify(f); res.end(k); return; }
  if (u.pathname === '/__bkfail') { bkFail = u.searchParams.get('on') === '1'; res.end('ok'); return; }
  if (u.pathname === '/__bk') { res.setHeader('content-type','application/json'); res.end(JSON.stringify(Object.keys(data['joga-backups-test'] || {}))); return; }
  if (u.pathname === '/__fail') { fail = u.searchParams.get('m') || null; res.end('ok'); return; }
  if (u.pathname === '/__delay') { delay = +u.searchParams.get('ms') || 0; res.end('ok'); return; }
  if (u.pathname === '/__seed') { // Legacy-Dokument ohne Metadaten
    let b = ''; for await (const c of req) b += c; data['joga-content-test'] = { 'state.json': b }; meta['joga-content-test'] = { 'state.json': { etag: '"legacy' + (++n) + '"', metadata: {} } }; res.end('ok'); return; }
  if (u.pathname === '/__bump') { // anderes Gerät speichert: Wert ändern, neue Revision
    const d = JSON.parse(data['joga-content-test']['state.json']); d.__other = (d.__other || 0) + 1; const m = meta['joga-content-test']['state.json'];
    data['joga-content-test']['state.json'] = JSON.stringify(d); meta['joga-content-test']['state.json'] = { etag: '"e' + (++n) + '"', metadata: { ...m.metadata, rev: (m.metadata.rev || 0) + 1, savedAt: new Date().toISOString(), client: 'Anderes Gerät' } }; res.end('ok'); return; }
  if (u.pathname === '/__doc') { const m = meta['joga-content-test'] && meta['joga-content-test']['state.json']; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ meta: m || null, size: (data['joga-content-test'] || {})['state.json'] ? data['joga-content-test']['state.json'].length : 0, other: (data['joga-content-test'] || {})['state.json'] ? JSON.parse(data['joga-content-test']['state.json']).__other || 0 : 0, mark: (data['joga-content-test'] || {})['state.json'] ? (JSON.parse(data['joga-content-test']['state.json']).__mark || null) : null })); return; }
  if (u.pathname === '/api/data') {
    if (delay) await new Promise(r => setTimeout(r, delay));
    if (fail === '500' && req.method === 'PUT') { res.statusCode = 502; res.end('{}'); return; }
    if (fail === 'all') { res.statusCode = 502; res.end('{}'); return; }
    let b = ''; for await (const c of req) b += c;
    const r = await handler(new Request(reqUrl(req), { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : b }), ctxOf(req));
    res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); res.end(await r.text()); return; }
  if (u.pathname === '/__cefail') { ceFail = u.searchParams.get('m') || null; res.end('ok'); return; }
  if (u.pathname === '/__ceobj') { const st = data['joga-content-test'] || {}, mt = meta['joga-content-test'] || {}; res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(Object.fromEntries(Object.keys(st).filter(k => k.startsWith('ce/') || k === 'lock.json' || k === 'restore-journal.json').map(k => [k, { meta: mt[k], bytes: Buffer.byteLength(st[k]), raw: u.searchParams.get('raw') ? st[k] : undefined }])))); return; }
  if (u.pathname === '/__ceset') { let b = ''; for await (const c of req) b += c; const k = u.searchParams.get('key'), st = u.searchParams.get('state'); const mt = meta['joga-content-test'][k];
    if (st) mt.metadata = { ...mt.metadata, state: st }; if (b) data['joga-content-test'][k] = b; mt.etag = '"x' + (++n) + '"'; res.end('ok'); return; }
  if (u.pathname === '/__celock') { // unterbrochene Wiederherstellung simulieren: Sperre abgelaufen, Protokoll offen (committing)
    const pre = u.searchParams.get('pre') || null, at = new Date(Date.now() - 30 * 60000).toISOString(), id = 'rtest' + (++n); data['joga-content-test'] = data['joga-content-test'] || {}; meta['joga-content-test'] = meta['joga-content-test'] || {};
    data['joga-content-test']['lock.json'] = JSON.stringify({ id, kind: 'restore', at, until: new Date(Date.now() - 15 * 60000).toISOString() }); meta['joga-content-test']['lock.json'] = { etag: '"l' + (++n) + '"', metadata: {} };
    data['joga-content-test']['restore-journal.json'] = JSON.stringify({ id, state: 'committing', at, env: 'test', source: 'Test', preRestore: pre, objects: [], before: { docEtag: 'x', objects: {} } }); meta['joga-content-test']['restore-journal.json'] = { etag: '"j' + (++n) + '"', metadata: {} };
    res.end('ok'); return; }
  if (u.pathname === '/__olddeploy') { // älteren Deploy (vor S1) simulieren: schreibt state.json direkt, mit eingebettetem Lauf, ohne Schreiberkennung
    const st = data['joga-content-test'], mt = meta['joga-content-test']; const doc = JSON.parse(st['state.json']); const c = JSON.parse(st[Object.keys(st).find(k => k.startsWith('ce/'))]);
    const alt = { ...c, id: 'ce-altdeploy1', created: new Date().toISOString() }; doc.labConcepts = [alt];
    st['state.json'] = JSON.stringify(doc); mt['state.json'] = { etag: '"alt' + (++n) + '"', metadata: { rev: (mt['state.json'].metadata.rev || 0) + 1, savedAt: new Date().toISOString(), client: 'alter Deploy' } };
    res.end('ok'); return; }
  if (u.pathname === '/api/ce') { let b = ''; for await (const c of req) b += c;
    if (ceFail === 'down') { res.statusCode = 502; res.end('{"error":"Testserver: nicht erreichbar"}'); return; }
    if (ceFail === '423' && req.method !== 'GET') { res.statusCode = 423; res.setHeader('content-type', 'application/json'); res.end('{"error":"Wiederherstellung läuft (Test)","code":"locked-restore"}'); return; }
    const r = await ceHandler(new Request(reqUrl(req), { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'DELETE'].includes(req.method) ? undefined : b }), ctxOf(req));
    if (ceFail === 'lose' && req.method === 'PUT') { ceFail = null; res.statusCode = 502; res.end('{"error":"Antwort verloren (Test)"}'); return; }
    res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); res.end(Buffer.from(await r.arrayBuffer())); return; }
  if (u.pathname === '/api/backup') { let b = ''; for await (const c of req) b += c;
    const r = await bkHandler(new Request(reqUrl(req), { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'DELETE'].includes(req.method) ? undefined : b }), ctxOf(req));
    res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); res.end(Buffer.from(await r.arrayBuffer())); return; }
  // Lokaler KI-Ersatz für die Content Engine (feste Antwort aus tests/fixtures, an Ausgangspunkt und Format angepasst).
  // /__cestub?mode=ok|hold|error&delay=ms steuert das Verhalten; /__cestub/count liefert die Zahl gestarteter Aufträge.
  if (u.pathname === '/__cestub') { ceMode = u.searchParams.get('mode') || 'ok'; ceDelay = +(u.searchParams.get('delay') || 300); ceErrType = u.searchParams.get('type') || null;
    if (ceMode === 'ok') Object.keys(ceJobs).forEach(k => { const j = ceJobs[k]; if (j.status === 'running') { const u2 = { input_tokens: 4000, output_tokens: 3000 }; ceJobs[k] = j.type === 'ceDevelop' ? { status: 'done', json: devDone(j.params), usage: u2, ms: 200 } : j.type === 'ceReview' ? { status: 'done', json: JSON.parse(JSON.stringify(revStub)), usage: u2, ms: 100 } : ceDone(j.params); } }); res.end('ok'); return; }
  // Doppelstart derselben Auftrags-ID direkt an die Hintergrundfunktion (Test der serverseitigen Absicherung)
  if (u.pathname === '/__labstub/last') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ started: labStarted, last: labLast })); return; }
  if (u.pathname === '/__cestub/count') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ started: ceStarted, jobs: Object.keys(ceJobs).length, dup: ceDup, byType: ceByType })); return; }
  if (u.pathname === '/__cestub/last') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(ceLast)); return; }
  if (u.pathname === '/.netlify/functions/lab-background' && req.method === 'POST') { let b = ''; for await (const c of req) b += c; const { jobId, type, params } = JSON.parse(b || '{}');
    // Lokaler KI-Ersatz für die Movement Engine (PR 1b): Leitidee und Sequenz aus dem Menü, Review als Fehler (Entwurf bleibt); Parameter werden mitgeschrieben
    if (String(type).startsWith('lab')) { labLast[type] = params; labStarted++;
      const codes = [...String((params || {}).menu || '').matchAll(/^(M\d+)\s*\|/gm)].map(m => m[1]).slice(0, 4);
      ceJobs[jobId] = type === 'labLeitidee' ? { status: 'done', json: { title: 'Stub-Leitidee', idea: 'Testidee', principle: 'Test', motifMovement: 'Test', anchors: [], families: [], planes: [], structure: '', dynamics: '', character: '' }, usage: { input_tokens: 100, output_tokens: 50 }, ms: 10 }
        : type === 'labChoreo' ? { status: 'done', json: { steps: codes.map(code => ({ code, function: 'Bewegung' })), justify: {}, realization: 'Stub' }, usage: { input_tokens: 100, output_tokens: 50 }, ms: 10 }
        : { status: 'error', stage: 'api', error: 'Review im Test ausgelassen', usage: { input_tokens: 10, output_tokens: 0 } };
      res.statusCode = 202; res.end(''); return; }
    if (!String(type).startsWith('ce')) { res.statusCode = 404; res.end('{}'); return; }
    // Einmalige Ausführung wie in lab-background (netlify/lib/jobs.mjs): eine vorhandene Auftrags-ID startet nichts Neues
    if (!(await claimJob(getStore('joga-lab-test'), jobId, type))) { ceDup++; res.statusCode = 202; res.end(''); return; }
    ceStarted++; ceByType[type] = (ceByType[type] || 0) + 1; ceLast[type] = params; ceJobs[jobId] = { status: 'running', params, type };
    const done = (p) => { const u = { input_tokens: 4000, output_tokens: 3000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
      return type === 'ceDevelop' ? { status: 'done', json: devDone(p), usage: u, usageParts: [{ note: '', usage: u }], ms: 200 } : type === 'ceReview' ? { status: 'done', json: JSON.parse(JSON.stringify(revStub)), usage: u, usageParts: [{ note: '', usage: u }], ms: 100 } : ceDone(p); };
    if (ceMode === 'schema' && type === 'ceDevelop') { setTimeout(() => { ceJobs[jobId] = { status: 'error', stage: 'schema', type, error: 'Antwort passt nicht zum Schema: ergebnis.enhanced.staging: erwartet string (Test)', usage: { input_tokens: 4000, output_tokens: 3000 }, input: devDone(params) }; }, ceDelay); res.statusCode = 202; res.end(''); return; }
    const fails = ceMode === 'error' && (!ceErrType || ceErrType === type);
    if (ceMode === 'ok' || (ceMode === 'error' && !fails)) setTimeout(() => { ceJobs[jobId] = done(params); }, ceDelay);
    if (fails) setTimeout(() => { ceJobs[jobId] = { status: 'error', stage: 'api', error: 'Testfehler', usage: { input_tokens: 100, output_tokens: 0 } }; }, ceDelay);
    res.statusCode = 202; res.end(''); return; }
  // Kostenfreie Neuverarbeitung einer gespeicherten Rohantwort (echte Logik aus netlify/lib/jobs.mjs, Auftragsdaten im Arbeitsspeicher)
  if (u.pathname === '/api/lab-job' && req.method === 'POST' && u.searchParams.get('reprocess') === '1') { const id = u.searchParams.get('id');
    const st = { get: async (k) => ceJobs[k.slice(4)] ? JSON.parse(JSON.stringify(ceJobs[k.slice(4)])) : null, setJSON: async (k, v) => { ceJobs[k.slice(4)] = v; } };
    res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(await reprocessJob(st, id))); return; }
  if (u.pathname === '/api/lab-job') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(ceJobs[u.searchParams.get('id')] || { status: 'pending' })); return; }
  if (u.pathname === '/api/joga') { res.statusCode = 404; res.end('{}'); return; }
  // Statische Markendateien wie auf Netlify (publish = Repository-Wurzel)
  if (u.pathname.startsWith('/stills/') && /^[\w./-]+$/.test(u.pathname) && !u.pathname.includes('..') && fs.existsSync(REPO + u.pathname)) { res.setHeader('content-type', 'image/jpeg'); res.end(fs.readFileSync(REPO + u.pathname)); return; }
  if (u.pathname.startsWith('/brand/') && /^[\w./-]+$/.test(u.pathname) && !u.pathname.includes('..') && fs.existsSync(REPO + u.pathname)) { res.setHeader('content-type', u.pathname.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream'); res.end(fs.readFileSync(REPO + u.pathname)); return; }
  // ?alt=1 liefert eine andere App-Version (z. B. den Stand vor dem Deploy), Pfad über ALT_HTML
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(fs.readFileSync(u.searchParams.get('alt') && process.env.ALT_HTML ? process.env.ALT_HTML : REPO + '/index.html'));
}).listen(8770, () => console.log('sync 8770'));
