// Export-Modul (Architektur C, Phase 1): Steuerung für Video-Split über Cloudflare R2 und kurzlebige Fly-Worker.
// Nur aktiv mit EXPORT_ENABLED=1. TEST und LIVE strikt getrennt: Ein Deploy bedient genau die Umgebung seiner Variablen,
// und jede Anfrage muss laut dataEnv zu dieser Umgebung gehören. Keine Videodaten laufen durch Netlify.
// Zugriff: Browser mit APP_PIN; Worker mit auftragsbezogenem HMAC; Aufräum-Worker mit EXPORT_CALLBACK_SECRET.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { storeFactory } from '../lib/backup.mjs';
import { r2FromEnv } from '../lib/export-r2.mjs';
import { flyFromEnv } from '../lib/export-fly.mjs';
import { EXPORT_CONFIG, EXPORT_ENVS, exportEnvOf } from '../lib/export-config.mjs';

export const ID_RE = /^[a-f0-9]{32}$/;
const TERMINAL = new Set(['done', 'failed', 'aborted']);
const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
const sha = (s) => createHash('sha256').update(s).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const jsonFor = (envName) => (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-joga-data': envName || 'none' } });
export const keys = { job: (id) => `jobs/${id}.json`, src: (id) => `in/${id}/source`, out: (id, n) => `out/${id}/clip-${n}.mp4`, zip: (id) => `out/${id}/clips.zip`, report: (id) => `out/${id}/report.json`, lock: 'locks/runner.json' };
// Dateiname für Downloads: Name der Quelle ohne Endung, nur sichere Zeichen
export const baseNameOf = (name) => 'JOGA_' + (String(name || 'video').replace(/\.[^.]*$/, '').normalize('NFKD').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50) || 'video');
// Auftragsschlüssel: aus Server-Geheimnis, Auftrags-ID, Versuch und Zufallssalz abgeleitet – nirgends gespeichert
export const jobToken = (secret, id, attempt, salt) => createHmac('sha256', secret).update(`job.${id}.${attempt}.${salt}`).digest('hex');
export const signBody = (key, parts) => createHmac('sha256', key).update(parts.join('.')).digest('hex');

export function makeExportHandler(deps = {}) {
  const envv = deps.env || process.env;
  const envName = exportEnvOf(envv);
  const cfg = { ...EXPORT_CONFIG, ...(envName ? EXPORT_ENVS[envName] : {}), ...(deps.config || {}), envName };
  const json = jsonFor(envName);
  const getStore = deps.getStore || storeFactory(blobStore);
  const clock = deps.now || (() => new Date());
  const fetchImpl = deps.fetchImpl || fetch;
  let r2c = null, flyc = null;
  const r2 = () => r2c || (r2c = deps.r2 || r2FromEnv(envv));
  const fly = () => flyc || (flyc = deps.fly || flyFromEnv(envv, fetchImpl));
  const iso = () => clock().toISOString();
  const hist = (j, ev, extra) => { j.history = (j.history || []).concat({ at: iso(), ev, ...(extra || {}) }).slice(-40); };

  // ---------- Speicher-Helfer ----------
  async function update(id, fn, tries = 10) {
    for (let i = 0; i < tries; i++) {
      const got = await r2().getJson(keys.job(id)); if (!got) { const e = new Error('Auftrag nicht gefunden'); e.http = 404; e.code = 'missing'; throw e; }
      const next = await fn(structuredClone(got.data));
      if (!next) return got.data;
      next.updatedAt = iso();
      const w = await r2().putJson(keys.job(id), next, { ifMatch: got.etag });
      if (w.ok) return next;
    }
    const e = new Error('Gleichzeitige Änderung – bitte erneut versuchen'); e.http = 409; e.code = 'conflict'; throw e;
  }
  async function listJobs(limit = 200) {
    const objs = (await r2().list('jobs/', limit)).filter(o => /^jobs\/[a-f0-9]{32}\.json$/.test(o.key));
    const out = [];
    for (const o of objs) { const g = await r2().getJson(o.key); if (g) out.push(g.data); }
    return out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  const pub = (j) => ({ id: j.id, state: j.state, kind: j.kind, name: j.upload && j.upload.name, size: j.upload && j.upload.size, createdAt: j.createdAt, updatedAt: j.updatedAt, queuedAt: j.queuedAt || null, finishedAt: j.finishedAt || null, failedAt: j.failedAt || null, attempt: j.attempt, maxAttempts: j.maxAttempts, machineSize: j.size, machine: j.machine ? { id: j.machine.id || null, size: j.machine.size, startedAt: j.machine.startedAt || null } : null, progress: j.progress || null, error: j.error || null, result: j.result ? { clips: j.result.clips, runtimeSeconds: j.result.runtimeSeconds, costUsd: j.result.costUsd } : null, upsized: !!j.upsized, idempotent: j.idempotent === true, budgetUsd: j.budgetUsd ?? cfg.maxCostUsd, costTotalUsd: spentOf(j), costs: j.costs || [], history: j.history || [], uploadLog: (j.upload && j.upload.log) || [], env: j.env, params: j.params ? { segments: j.params.segments, maxFps: j.params.maxFps ?? null, mode: j.params.mode || null } : null, zip: j.result && j.result.zip ? { bytes: j.result.zip.bytes } : null });

  // ---------- Kostenbudget pro Auftrag (alle Versuche zusammen) ----------
  const rateOf = (size) => cfg.ratesUsdPerHour[size] || 0;
  const worstAttemptUsd = (size) => ((cfg.hardLimitMs / 1000) + cfg.costReserveS) / 3600 * rateOf(size) + cfg.egressReserveUsd;
  // Abgerechnete Kosten eines Versuchs: gemeldete Prozesskosten + gemessener Start (Anlage → läuft) + 5 s Beendigung
  function attemptCost(j, rep) {
    const rate = rateOf(j.machine && j.machine.size);
    const boot = j.machine && j.machine.startedAt && j.runningAt ? Math.max(0, (Date.parse(j.runningAt) - Date.parse(j.machine.startedAt)) / 1000) : cfg.costReserveS;
    return +((Number(rep && rep.costUsd) || 0) + (boot + 5) / 3600 * rate).toFixed(5);
  }
  const spentOf = (j) => +((j.costs || []).reduce((n, c) => n + c.usd, 0)).toFixed(5);
  // Versuche ohne Kostenmeldung (z. B. Maschine verloren) werden mit dem ungünstigsten Fall angesetzt
  function settleUnreported(j) {
    j.costs = j.costs || [];
    for (let a = 1; a <= (j.attempt || 0); a++) if (!j.costs.some(c => c.attempt === a)) j.costs.push({ attempt: a, size: (j.machine && j.machine.size) || cfg.defaultSize, usd: +worstAttemptUsd((j.machine && j.machine.size) || cfg.defaultSize).toFixed(5), reported: false });
  }

  async function releaseLock(jobId) {
    for (let i = 0; i < 5; i++) {
      const lk = await r2().getJson(keys.lock);
      if (!lk || lk.data.jobId !== jobId) return false;
      const w = await r2().putJson(keys.lock, { jobId: null, at: iso(), released: jobId }, { ifMatch: lk.etag });
      if (w.ok) return true;
    }
    return false;
  }

  // ---------- Warteschlange: höchstens eine Maschine ----------
  async function kick(origin) {
    if (!cfg.workerImage || !/@sha256:[a-f0-9]{64}$/.test(cfg.workerImage)) return { started: false, reason: 'image-not-pinned' };
    if (!String(cfg.workerImage).startsWith('registry.fly.io/joga-media-worker-' + cfg.envName + '@')) return { started: false, reason: 'image-wrong-env' };   // nie ein Image der anderen Umgebung starten
    let lk = await r2().getJson(keys.lock);
    if (lk && lk.data.jobId) {
      const j = await r2().getJson(keys.job(lk.data.jobId));
      const fresh = clock() - Date.parse(lk.data.at) < cfg.lockStaleMs;
      if (j && ['starting', 'running'].includes(j.data.state) && fresh) return { started: false, reason: 'busy', jobId: lk.data.jobId };
      const rel = await r2().putJson(keys.lock, { jobId: null, at: iso(), released: lk.data.jobId }, { ifMatch: lk.etag });
      if (!rel.ok) return { started: false, reason: 'lock-race' };
      lk = { data: { jobId: null }, etag: rel.etag };
    }
    const active = fly().active(await fly().list());
    if (active.length >= cfg.maxConcurrent) return { started: false, reason: 'machine-active', machines: active.length };
    const queued = (await listJobs()).filter(j => j.state === 'queued').sort((a, b) => String(a.queuedAt).localeCompare(String(b.queuedAt)));
    if (!queued.length) return { started: false, reason: 'empty' };
    const q = queued[0];
    const take = await r2().putJson(keys.lock, { jobId: q.id, at: iso() }, lk ? { ifMatch: lk.etag } : { ifNoneMatch: '*' });
    if (!take.ok) return { started: false, reason: 'lock-race' };
    let job;
    try {
      job = await update(q.id, (j) => {
        if (j.state !== 'queued') { const e = new Error('state'); e.code = 'state'; throw e; }
        settleUnreported(j);
        const remaining = +(((j.budgetUsd ?? cfg.maxCostUsd)) - spentOf(j)).toFixed(5);
        if (remaining < cfg.minAttemptBudgetUsd) { j.state = 'failed'; j.failedAt = iso(); j.error = { code: 'budget-exhausted', message: `Kostenbudget des Auftrags ausgeschöpft (verbraucht ${spentOf(j)} $ von ${j.budgetUsd ?? cfg.maxCostUsd} $)`, at: iso() }; hist(j, 'failed', { code: 'budget-exhausted' }); return j; }
        j.remainingUsd = remaining;
        j.attempt = (j.attempt || 0) + 1; j.salt = randomBytes(16).toString('hex'); j.state = 'starting'; j.nonces = [];
        j.machine = { size: j.size || cfg.defaultSize, region: cfg.region, image: cfg.workerImage, requestedAt: iso(), hardLimitMs: cfg.hardLimitMs };
        hist(j, 'starting', { attempt: j.attempt, size: j.machine.size }); return j;
      });
    } catch (e) { await releaseLock(q.id); return { started: false, reason: 'state-changed' }; }
    if (job.state === 'failed') { await releaseLock(q.id); return { started: false, reason: 'budget-exhausted', jobId: q.id }; }
    const secret = envv.EXPORT_CALLBACK_SECRET;
    const size = job.machine.size;
    try {
      const m = await fly().start({
        image: cfg.workerImage, size, region: cfg.region, name: `job-${job.id.slice(0, 12)}-a${job.attempt}`,
        metadata: { joga_job: job.id, joga_env: cfg.envName, joga_attempt: String(job.attempt) },
        env: { JOB_ID: job.id, JOB_ATTEMPT: String(job.attempt), JOB_TOKEN: jobToken(secret, job.id, job.attempt, job.salt), API_BASE: origin,
          HARD_LIMIT_MS: String(cfg.hardLimitMs), PROJECTION_LIMIT_S: String(cfg.projectionLimitS), MIN_DISK_BYTES: String(cfg.minDiskBytes), MAX_SOURCE_SECONDS: String(cfg.maxSourceSeconds),
          RATE_USD_PER_HOUR: String(cfg.ratesUsdPerHour[size] || 0), EGRESS_USD_PER_GB: String(cfg.egressUsdPerGb), MAX_COST_USD: String(job.remainingUsd), COST_RESERVE_SECONDS: String(cfg.costReserveS), MACHINE_SIZE: size, WORKER_VERSION: cfg.workerImage.split('@')[1].slice(0, 19), WORK_DIR: '/work' },
      });
      await update(job.id, (j) => { if (j.attempt !== job.attempt) return null; j.machine.id = m.id; j.machine.startedAt = iso(); hist(j, 'machine-created', { machine: m.id }); return j; });
      return { started: true, jobId: job.id, machineId: m.id, attempt: job.attempt };
    } catch (e) {
      // Startfehler = Infrastrukturausfall: höchstens eine Wiederholung
      await update(job.id, (j) => {
        if (j.attempt !== job.attempt || j.state !== 'starting') return null;
        j.costs = (j.costs || []).concat({ attempt: j.attempt, size: j.machine && j.machine.size, usd: 0, reported: true, note: 'Start abgelehnt – keine Maschine' });
        if (j.attempt < j.maxAttempts) { j.state = 'queued'; j.queuedAt = iso(); hist(j, 'requeued', { reason: 'start-failed', error: String(e.message).slice(0, 200) }); }
        else { j.state = 'failed'; j.failedAt = iso(); j.error = { code: 'start-failed', message: String(e.message).slice(0, 300), at: iso() }; hist(j, 'failed', { code: 'start-failed' }); }
        return j;
      });
      await releaseLock(job.id);
      return { started: false, reason: 'start-failed', error: String(e.message).slice(0, 200) };
    }
  }

  // ---------- Signaturen ----------
  async function verifySecret(req, raw, path) {
    const secret = envv.EXPORT_CALLBACK_SECRET; if (!secret) return false;
    const h = req.headers, ts = +h.get('x-joga-ts'), nonce = h.get('x-joga-nonce') || '', sig = h.get('x-joga-sig') || '';
    if (!ts || Math.abs(clock() / 1000 - ts) > cfg.sigWindowS || !/^[a-f0-9]{16,64}$/.test(nonce)) return false;
    return safeEq(sig, signBody(secret, [String(ts), nonce, path, sha(raw)]));
  }
  async function verifyWorker(req, raw) {
    const h = req.headers, id = h.get('x-job-id') || '', att = +h.get('x-job-attempt'), ts = +h.get('x-job-ts'), nonce = h.get('x-job-nonce') || '', sig = h.get('x-job-sig') || '';
    if (!ID_RE.test(id) || !/^[a-f0-9]{24}$/.test(nonce) || !att) return { error: 'format' };
    if (!ts || Math.abs(clock() / 1000 - ts) > cfg.sigWindowS) return { error: 'stale' };
    const got = await r2().getJson(keys.job(id)); if (!got) return { error: 'missing' };
    const j = got.data;
    if (j.attempt !== att || !j.salt) return { error: 'attempt' };
    const tok = jobToken(envv.EXPORT_CALLBACK_SECRET || '', id, att, j.salt);
    if (!safeEq(sig, signBody(tok, [String(ts), id, String(att), nonce, sha(raw)]))) return { error: 'sig' };
    if ((j.nonces || []).includes(nonce)) return { error: 'replay' };
    return { id, attempt: att, nonce };
  }
  const withNonce = (j, nonce) => { j.nonces = (j.nonces || []).concat(nonce).slice(-200); return j; };

  // ---------- Handler ----------
  return async (req, context) => {
    if (!flagOn(envv.EXPORT_ENABLED)) return json({ error: 'Export ist nicht aktiviert', code: 'disabled' }, 404);
    if (!cfg.envName) return json({ error: 'Konfiguration uneinheitlich: Bucket und Fly-App gehören nicht zur selben Umgebung', code: 'config-guard' }, 500);
    const reqEnv = dataEnv(req, context);
    if (reqEnv !== cfg.envName) return json({ error: `Anfrage gehört zu ${reqEnv.toUpperCase()}, dieser Deploy ist für ${cfg.envName.toUpperCase()} eingerichtet`, code: 'env-mismatch' }, 403);
    const u = new URL(req.url), path = u.pathname.replace(/^\/api\/export/, '') || '/', origin = u.origin;
    const raw = req.method === 'GET' || req.method === 'HEAD' ? '' : await req.text();
    let body = {}; if (raw) { try { body = JSON.parse(raw); } catch (e) { return json({ error: 'Ungültiges JSON', code: 'json' }, 400); } }
    try {
      // --- Worker (Auftrags-HMAC) ---
      if (path === '/worker/manifest' || path === '/worker/event') {
        if (req.method !== 'POST') return json({ error: 'Methode nicht erlaubt' }, 405);
        const v = await verifyWorker(req, raw); if (v.error) return json({ error: 'Signatur ungültig', code: v.error }, 401);
        if (path === '/worker/manifest') {
          let manifestFor = null;
          await update(v.id, (j) => {
            if (j.attempt !== v.attempt || (j.nonces || []).includes(v.nonce)) { const e = new Error('replay'); e.http = 401; e.code = 'replay'; throw e; }
            if (!['starting', 'running'].includes(j.state)) { const e = new Error('Auftrag nicht aktiv'); e.http = 409; e.code = 'not-active'; throw e; }
            withNonce(j, v.nonce);
            if (j.state === 'starting') { j.state = 'running'; j.runningAt = iso(); j.machine.id = j.machine.id || body.machineId || null; j.machine.freeDisk = body.freeDisk || null; hist(j, 'running'); }
            manifestFor = j; return j;
          });
          const ttl = cfg.workerUrlTtlS;
          if (manifestFor.kind === 'carousel.render') {
            // Carousel: je Video-Slide Quelle, Text-Ebene und Ziel; dazu fertige Fotos und Caption für das ZIP
            const j = manifestFor, p = j.params, get = (k) => r2().presign('GET', k, ttl), put = (k) => r2().presign('PUT', k, ttl);
            return json({ kind: 'carousel', report: { url: await put(keys.report(j.id)) }, zip: { url: await put(`out/${j.id}/${p.zipName}`), name: p.zipName },
              slides: await Promise.all(p.slides.map(async v => ({ n: v.n, name: v.name, input: { url: await get(v.sourceKey) }, overlay: { url: await get(v.overlayKey) }, output: { url: await put(v.outKey) }, trim: v.trim, place: v.place, area: v.area, W: v.W, H: v.H, bg: v.bg }))),
              photos: await Promise.all(p.photos.map(async f => ({ n: f.n, name: f.name, url: await get(f.key) }))), caption: { name: p.caption.name, url: await get(p.caption.key) },
              params: { ...cfg.encode, maxFps: p.maxFps ?? null } });
          }
          const j = manifestFor, n = j.params.segments.length;
          const outputs = []; for (let i = 1; i <= n; i++) outputs.push({ key: keys.out(j.id, i), url: await r2().presign('PUT', keys.out(j.id, i), ttl) });
          return json({ input: { url: await r2().presign('GET', keys.src(j.id), ttl) }, outputs: outputs.map(o => ({ url: o.url })), report: { url: await r2().presign('PUT', keys.report(j.id), ttl) }, ...(cfg.zip ? { zip: { url: await r2().presign('PUT', keys.zip(j.id), ttl) } } : {}), params: { ...cfg.encode, ...j.params, mode: undefined } });
        }
        // Ereignis
        const type = body.type; let after = null;
        const res = await update(v.id, (j) => {
          if (j.attempt !== v.attempt || (j.nonces || []).includes(v.nonce)) { const e = new Error('replay'); e.http = 401; e.code = 'replay'; throw e; }
          if (TERMINAL.has(j.state)) return null; // idempotent: späte/doppelte Meldungen ändern nichts
          withNonce(j, v.nonce);
          if (type === 'progress') { j.progress = { clip: body.clip, of: body.of, at: iso() }; return j; }
          const rep = body.report || {};
          if (type === 'done' || type === 'failed') { j.costs = (j.costs || []).filter(c => c.attempt !== j.attempt).concat({ attempt: j.attempt, size: j.machine && j.machine.size, usd: attemptCost(j, rep), runtimeSeconds: rep.runtimeSeconds ?? null, reported: true }); j.costTotalUsd = spentOf(j); }
          if (type === 'done' && j.kind === 'carousel.render') {
            j.state = 'done'; j.finishedAt = iso(); after = 'terminal';
            const byN = new Map((rep.clips || []).map(c => [c.n, c]));
            const items = (j.items || []).map(it => it.type === 'video' ? { ...it, bytes: byN.get(it.n) ? byN.get(it.n).bytes : null } : it);
            j.result = { items, zip: rep.zip ? { key: `out/${j.id}/${j.params.zipName}`, name: j.params.zipName, bytes: rep.zip.bytes } : null, caption: { key: j.params.caption.key, name: j.params.caption.name, text: j.captionText || '' }, report: keys.report(j.id), runtimeSeconds: rep.runtimeSeconds, costUsd: rep.costUsd,
              summary: { output: rep.output, speedFactor: rep.speedFactor, resources: rep.resources, clips: rep.clips, zip: rep.zip || null, projection: rep.projection } };
            hist(j, 'done'); return j;
          }
          if (type === 'done') {
            j.state = 'done'; j.finishedAt = iso(); after = 'terminal';
            j.result = { outputs: (rep.clips || []).map(c => ({ key: keys.out(j.id, c.n), bytes: c.bytes })), zip: rep.zip ? { key: keys.zip(j.id), bytes: rep.zip.bytes } : null, report: keys.report(j.id), clips: (rep.clips || []).length, runtimeSeconds: rep.runtimeSeconds, costUsd: rep.costUsd, summary: { source: rep.source, output: rep.output, encoder: rep.encoder, speedFactor: rep.speedFactor, disk: rep.disk, resources: rep.resources, limits: rep.limits, projection: rep.projection, clips: rep.clips, zip: rep.zip || null } };
            hist(j, 'done'); return j;
          }
          if (type === 'failed') {
            after = 'terminal';
            const infra = body.code === 'stopped';
            if (infra && j.attempt < j.maxAttempts) { j.state = 'queued'; j.queuedAt = iso(); hist(j, 'requeued', { reason: 'infra:' + body.code }); }
            else { j.state = 'failed'; j.failedAt = iso(); j.error = { code: String(body.code || 'error'), message: String(body.message || '').slice(0, 500), at: iso() }; j.result = { report: null, runtimeSeconds: rep.runtimeSeconds, costUsd: rep.costUsd, summary: rep }; hist(j, 'failed', { code: j.error.code }); }
            return j;
          }
          const e = new Error('Unbekanntes Ereignis'); e.http = 400; e.code = 'event'; throw e;
        });
        let next = null;
        if (after === 'terminal') { await releaseLock(v.id); next = await kick(origin).catch(e => ({ started: false, reason: 'kick-error', error: e.message })); }
        return json({ ok: true, state: res.state, next });
      }
      // --- Aufräum-Worker (gemeinsames Geheimnis) ---
      if (path === '/kick') {
        if (req.method !== 'POST') return json({ error: 'Methode nicht erlaubt' }, 405);
        if (!(await verifySecret(req, raw, '/kick'))) return json({ error: 'Signatur ungültig', code: 'sig' }, 401);
        // Probeanstoß des Aufräum-Workers: Signatur ist geprüft, es wird nichts angestoßen (kein Auftrag, keine Maschine)
        let kb = {}; try { kb = JSON.parse(raw || '{}'); } catch (e) {}
        if (kb && kb.probe === true) return json({ ok: true, probe: true, env: cfg.envName });
        return json(await kick(origin));
      }
      // --- Browser (APP_PIN) ---
      const denied = await checkAuth(req, context, getStore, {}); if (denied) return denied;
      if (req.method === 'GET' && path === '/status') return json({ enabled: true, env: cfg.envName, workerPinned: /@sha256:[a-f0-9]{64}$/.test(cfg.workerImage || ''), limits: limitsOut() });
      if (req.method === 'GET' && path === '/selftest') return json(await selftest());
      if (req.method === 'GET' && path === '/machines') { const list = await fly().list(); return json({ app: fly().appName, machines: list, active: fly().active(list).length, at: iso() }); }
      if (req.method === 'GET' && path === '/jobs') return json({ env: cfg.envName, jobs: (await listJobs()).filter(j => !j.kind || j.kind === 'video.split').map(pub), limits: limitsOut() });
      if (req.method === 'POST' && path === '/jobs') return json(await createJob(body), 201);
      if (req.method === 'POST' && path === '/cleanup') return json(await runCleanup(body));
      if (req.method === 'POST' && path === '/kick-now') return json(await kick(origin));
      if (req.method === 'POST' && path === '/probe') return json(await probe(body));
      const m = /^\/jobs\/([a-f0-9]{32})(?:\/([a-z-]+))?$/.exec(path);
      if (!m) return json({ error: 'Unbekannter Pfad', code: 'path' }, 404);
      const id = m[1], act = m[2] || '';
      if (req.method === 'GET' && !act) return json(await jobStatus(id));
      if (req.method === 'GET' && act === 'uploaded') { const g = await r2().getJson(keys.job(id)); if (!g) return json({ error: 'Auftrag nicht gefunden', code: 'missing' }, 404); const parts = g.data.state === 'uploading' ? await r2().listParts(keys.src(id), g.data.upload.uploadId) : null;
        if (parts) await update(id, (j) => { if (j.state !== 'uploading') return null; j.upload.log = (j.upload.log || []).concat({ at: iso(), ev: 'resume-check', present: parts.length, bytes: parts.reduce((n, p) => n + p.size, 0) }).slice(-300); return j; }).catch(() => {});
        return json({ state: g.data.state, parts: parts || [], partSize: g.data.upload.partSize, totalParts: g.data.upload.totalParts }); }
      if (req.method === 'POST' && act === 'parts') return json(await partUrls(id, body));
      if (req.method === 'POST' && act === 'complete') return json(await complete(id, body, origin));
      if (req.method === 'POST' && act === 'abort') return json(await abortJob(id, origin));
      if (req.method === 'POST' && act === 'retry-large') return json(await retryLarge(id, origin, body));
      return json({ error: 'Unbekannte Aktion', code: 'path' }, 404);
    } catch (e) {
      const status = e.http || (e.code && /^(r2|fly)-/.test(e.code) ? 502 : 500);
      return json({ error: String(e.message || e).slice(0, 400), code: e.code || 'error', ...(e.need != null ? { remaining: e.remaining, need: e.need, spent: e.spent } : {}), ...(e.id ? { id: e.id } : {}) }, status);
    }
  };

  function limitsOut() { return { dailyLimit: cfg.dailyLimit, maxSourceBytes: cfg.maxSourceBytes, maxSourceSeconds: cfg.maxSourceSeconds, maxSegments: cfg.maxSegments, partSize: cfg.partSize, allowedSizes: cfg.allowedSizes, defaultSize: cfg.defaultSize, allowedMaxFps: cfg.allowedMaxFps, maxCostUsd: cfg.maxCostUsd, projectionLimitS: cfg.projectionLimitS }; }

  // ---------- Aktionen ----------
  async function createJob(b) {
    const size = Number(b.size), name = String(b.name || 'video').replace(/[^\w.\- ()äöüÄÖÜß]/g, '_').slice(0, 120);
    if (!(size > 0) || size > cfg.maxSourceBytes) throw Object.assign(new Error(`Datei zu groß oder leer (max. ${(cfg.maxSourceBytes / 1e9).toFixed(0)} GB)`), { http: 400, code: 'size' });
    const segs = Array.isArray(b.segments) ? b.segments.map(s => ({ start: +s.start, end: +s.end })) : [];
    if (!segs.length || segs.length > cfg.maxSegments || segs.some(s => !(s.start >= 0) || !(s.end > s.start) || s.end > cfg.maxSourceSeconds)) throw Object.assign(new Error('Segmente ungültig'), { http: 400, code: 'segments' });
    if (segs.some(s => s.end - s.start < 0.5)) throw Object.assign(new Error('Ein Teil ist kürzer als 0,5 s'), { http: 400, code: 'segments-short' });
    if (segs.some((s, i) => i && s.start < segs[i - 1].start)) throw Object.assign(new Error('Teile müssen in zeitlicher Reihenfolge liegen'), { http: 400, code: 'segments-order' });
    // Bildratengrenze: nur die erlaubten Werte, sonst Originalrate (null)
    const maxFps = b.maxFps == null || b.maxFps === '' ? null : Number(b.maxFps);
    if (maxFps !== null && !cfg.allowedMaxFps.includes(maxFps)) throw Object.assign(new Error('Bildratengrenze nicht erlaubt'), { http: 400, code: 'max-fps' });
    const mode = ['equal', 'interval', 'marks'].includes(b.mode) ? b.mode : 'marks';
    const today = iso().slice(0, 10);
    const jobs = await listJobs();
    const limitHit = jobs.filter(j => String(j.createdAt).slice(0, 10) === today).length >= cfg.dailyLimit;
    // Idempotenz: Schlüssel pro Dateiauswahl (vom Browser, 256 Bit zufällig) → feste Auftrags-ID; doppeltes Anlegen liefert denselben Auftrag
    const clientKey = /^[a-f0-9]{64}$/.test(String(b.clientKey || '')) ? b.clientKey : null;
    // Maschinengröße: nur manuell gewählt (keine Automatik); erster Versuch muss im ungünstigsten Fall ins Auftragsbudget passen
    const machineSize = b.machineSize == null ? cfg.defaultSize : String(b.machineSize);
    if (!cfg.allowedSizes.includes(machineSize)) throw Object.assign(new Error('Maschinengröße nicht erlaubt'), { http: 400, code: 'size-not-allowed' });
    if (worstAttemptUsd(machineSize) > cfg.maxCostUsd) throw Object.assign(new Error('Ungünstigster Fall übersteigt das Auftragsbudget'), { http: 400, code: 'budget' });
    // Ohne Schlüssel kein Auftrag (veraltete Seiten scheitern sichtbar statt doppelt anzulegen)
    if (!clientKey && !cfg.allowWithoutClientKey) throw Object.assign(new Error('Veraltete Testseite – bitte Seite neu laden'), { http: 400, code: 'client-key-required' });
    const id = clientKey ? sha('job.' + clientKey).slice(0, 32) : randomBytes(16).toString('hex');
    const reuse = async () => {
      const g = await r2().getJson(keys.job(id)); if (!g) return null;
      if (g.data.state !== 'uploading') throw Object.assign(new Error('Dieser Auftrag wurde bereits übermittelt (' + g.data.state + ')'), { http: 409, code: 'already-submitted', id });
      return { id, partSize: g.data.upload.partSize, totalParts: g.data.upload.totalParts, reused: true };
    };
    if (clientKey) { const r = await reuse(); if (r) return r; }
    if (limitHit) throw Object.assign(new Error(`Tageslimit erreicht (${cfg.dailyLimit} Aufträge)`), { http: 429, code: 'daily-limit' });
    // Zweite Sperre, atomar und unabhängig vom Browser: eine Sperrdatei pro Fingerabdruck (Name, Größe, Segmente), angelegt mit „nur neu“
    const fpKey = 'locks/dedupe-' + sha('fp.' + name + '|' + size + '|' + JSON.stringify(segs) + '|' + maxFps) + '.json';
    const dupErr = (jid, st) => Object.assign(new Error('Für diese Datei und diese Segmente läuft bereits ein Auftrag (' + String(jid).slice(0, 8) + (st ? ', ' + st : '') + ')'), { http: 409, code: 'duplicate', id: jid });
    const take = await r2().putJson(fpKey, { jobId: id, at: iso() }, { ifNoneMatch: '*' });
    if (!take.ok) {
      const cur = await r2().getJson(fpKey);
      if (cur && cur.data.jobId !== id) {
        const other = await r2().getJson(keys.job(cur.data.jobId));
        if (other && !TERMINAL.has(other.data.state)) throw dupErr(cur.data.jobId, other.data.state);
        if (!other && clock() - Date.parse(cur.data.at) < 120e3) throw dupErr(cur.data.jobId, 'wird angelegt');
        const re = await r2().putJson(fpKey, { jobId: id, at: iso() }, { ifMatch: cur.etag });
        if (!re.ok) throw dupErr(cur.data.jobId, null);
      }
    }

    const ct = /^video\/[\w.+-]+$/.test(b.contentType || '') ? b.contentType : 'video/mp4';
    const uploadId = await r2().createMultipart(keys.src(id), ct);
    const totalParts = Math.max(1, Math.ceil(size / cfg.partSize));
    const job = { v: 1, id, env: cfg.envName, kind: 'video.split', state: 'uploading', createdAt: iso(), updatedAt: iso(), attempt: 0, maxAttempts: cfg.maxAttempts, size: machineSize, idempotent: !!clientKey,
      upload: { key: keys.src(id), uploadId, size, name, contentType: ct, partSize: cfg.partSize, totalParts, lastActivityAt: iso() }, params: { segments: segs, maxFps, mode, baseName: baseNameOf(name) }, history: [{ at: iso(), ev: 'created' }] };
    const w = await r2().putJson(keys.job(id), job, { ifNoneMatch: '*' });
    if (!w.ok) {
      await r2().abortMultipart(keys.src(id), uploadId);
      if (clientKey) { const r = await reuse(); if (r) return r; }
      throw Object.assign(new Error('Auftrag existiert bereits'), { http: 409, code: 'exists' });
    }
    return { id, partSize: cfg.partSize, totalParts };
  }
  async function partUrls(id, b) {
    const nums = (Array.isArray(b.parts) ? b.parts : []).map(Number);
    let job = null;
    await update(id, (j) => {
      if (j.state !== 'uploading') throw Object.assign(new Error('Upload ist nicht offen'), { http: 409, code: 'not-uploading' });
      if (!nums.length || nums.length > 16 || nums.some(n => !Number.isInteger(n) || n < 1 || n > j.upload.totalParts)) throw Object.assign(new Error('Teilnummern ungültig'), { http: 400, code: 'parts' });
      j.upload.lastActivityAt = iso(); j.upload.log = (j.upload.log || []).concat({ at: iso(), ev: 'part-urls', parts: nums }).slice(-300); job = j; return j;
    });
    const urls = [];
    for (const n of nums) urls.push({ n, url: await r2().presign('PUT', keys.src(id), cfg.partUrlTtlS, { partNumber: String(n), uploadId: job.upload.uploadId }) });
    return { urls, expiresInS: cfg.partUrlTtlS };
  }
  async function complete(id, b, origin) {
    const g = await r2().getJson(keys.job(id)); if (!g) throw Object.assign(new Error('Auftrag nicht gefunden'), { http: 404, code: 'missing' });
    const j0 = g.data;
    if (j0.state !== 'uploading') return { id, state: j0.state, already: true };
    const parts = await r2().listParts(keys.src(id), j0.upload.uploadId) || [];
    if (parts.length !== j0.upload.totalParts) throw Object.assign(new Error(`Upload unvollständig: ${parts.length}/${j0.upload.totalParts} Teile`), { http: 409, code: 'incomplete' });
    const bytes = parts.reduce((n, p) => n + p.size, 0);
    if (bytes !== j0.upload.size) throw Object.assign(new Error('Upload-Größe stimmt nicht'), { http: 409, code: 'size-mismatch' });
    await r2().completeMultipart(keys.src(id), j0.upload.uploadId, parts);
    const j = await update(id, (x) => { if (x.state !== 'uploading') return null; x.state = 'queued'; x.queuedAt = iso(); x.upload.completedAt = iso(); x.upload.log = (x.upload.log || []).concat({ at: iso(), ev: 'complete', parts: parts.length, bytes }).slice(-300); hist(x, 'queued'); return x; });
    const next = await kick(origin);
    return { id, state: j.state, next };
  }
  async function abortJob(id, origin) {
    let mid = null, upl = null;
    const j = await update(id, (x) => {
      if (TERMINAL.has(x.state)) return null;
      if (x.state === 'uploading') upl = x.upload.uploadId;
      if (['starting', 'running'].includes(x.state)) mid = x.machine && x.machine.id;
      x.state = 'aborted'; x.failedAt = iso(); x.error = { code: 'aborted', message: 'Vom Nutzer abgebrochen', at: iso() }; hist(x, 'aborted'); return x;
    });
    if (upl) await r2().abortMultipart(keys.src(id), upl);
    if (mid) await fly().stop(mid);
    await releaseLock(id);
    const next = await kick(origin);
    return { id, state: j.state, machineStopped: !!mid, next };
  }
  async function retryLarge(id, origin, b = {}) {
    const j = await update(id, (x) => {
      if (x.state !== 'failed' || !x.error || x.error.code !== 'cpu-bound' || x.upsized) throw Object.assign(new Error('Nur nach „CPU-gebunden“ und nur einmal möglich'), { http: 409, code: 'not-allowed' });
      settleUnreported(x);
      const budget = x.budgetUsd ?? cfg.maxCostUsd, need = +worstAttemptUsd(cfg.upsizeTo).toFixed(5), remaining = +(budget - spentOf(x)).toFixed(5);
      if (remaining < need) {
        const approved = Number(b.approveBudgetUsd);
        if (!(approved > budget) || approved > cfg.maxApprovedBudgetUsd) throw Object.assign(new Error(`Restbudget ${remaining} $ reicht nicht für den ungünstigsten Fall mit ${cfg.upsizeTo} (${need} $). Höhere Gesamtgrenze ausdrücklich freigeben (approveBudgetUsd, max. ${cfg.maxApprovedBudgetUsd} $).`), { http: 402, code: 'budget-approval-required', remaining, need, spent: spentOf(x) });
        x.budgetUsd = approved; x.budgetApprovedAt = iso(); hist(x, 'budget-approved', { usd: approved });
      }
      x.upsized = true; x.size = cfg.upsizeTo; x.maxAttempts = x.attempt + 1; x.state = 'queued'; x.queuedAt = iso(); x.previousError = x.error; x.error = null; x.failedAt = null; hist(x, 'retry-large', { size: cfg.upsizeTo }); return x;
    });
    return { id, state: j.state, size: j.size, next: await kick(origin) };
  }
  async function jobStatus(id) {
    const g = await r2().getJson(keys.job(id)); if (!g) throw Object.assign(new Error('Auftrag nicht gefunden'), { http: 404, code: 'missing' });
    const j = g.data, out = pub(j);
    if (j.state === 'done' && j.result) {
      out.downloads = [];
      const base = (j.params && j.params.baseName) || baseNameOf(j.upload && j.upload.name);
      for (const o of j.result.outputs) { const n = +/clip-(\d+)/.exec(o.key)[1]; const fname = `${base}_${String(n).padStart(2, '0')}.mp4`; out.downloads.push({ n, bytes: o.bytes, name: fname, url: await r2().presign('GET', o.key, cfg.downloadTtlS, { 'response-content-disposition': `attachment; filename="${fname}"` }) }); }
      if (j.result.zip) out.zip = { bytes: j.result.zip.bytes, name: `${base}.zip`, url: await r2().presign('GET', j.result.zip.key, cfg.downloadTtlS, { 'response-content-disposition': `attachment; filename="${base}.zip"` }) };
      out.reportUrl = await r2().presign('GET', j.result.report, cfg.downloadTtlS);
      out.summary = j.result.summary;
    }
    if (j.state === 'failed' && j.result) out.summary = j.result.summary;
    return out;
  }
  async function runCleanup(b) {
    if (!cfg.cleanupUrl) throw Object.assign(new Error('Aufräum-Worker ist noch nicht eingetragen'), { http: 503, code: 'cleanup-not-configured' });
    const payload = JSON.stringify({ dryRun: b.dryRun !== false, ttlMinutes: b.ttlMinutes == null ? null : Math.max(1, Math.min(1440, Number(b.ttlMinutes) || 1440)) });
    return await signedCall(cfg.cleanupUrl + '/run', '/run', payload);
  }
  async function signedCall(url, path, payload) {
    const ts = String(Math.floor(clock() / 1000)), nonce = randomBytes(16).toString('hex');
    const r = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-joga-ts': ts, 'x-joga-nonce': nonce, 'x-joga-sig': signBody(envv.EXPORT_CALLBACK_SECRET, [ts, nonce, path, sha(payload)]) }, body: payload });
    const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch (e) { d = { raw: t.slice(0, 200) }; }
    if (!r.ok) throw Object.assign(new Error('Aufräum-Worker: HTTP ' + r.status + ' ' + ((d && d.error) || '')), { http: 502, code: 'cleanup-' + r.status });
    return d;
  }
  // Startprobe ohne Start: Fly prüft Region, Maschinengröße und Image; die Maschine wird nie gestartet und sofort gelöscht
  async function probe(b = {}) {
    const size = cfg.allowedSizes.includes(b.size) ? b.size : cfg.defaultSize;
    const checks = []; const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail == null ? null : detail });
    const before = fly().active(await fly().list());
    add('Vorher keine aktive Maschine', before.length === 0, before.length + ' aktiv');
    if (before.length) return { ok: false, checks };
    let id = null;
    try {
      const m = await fly().probe({ image: cfg.workerImage, size, region: cfg.region });
      id = m.id; add(`Anlage ohne Start (${size}, ${cfg.region}, gepinntes Image)`, true, `Maschine ${m.id}, Zustand ${m.state}`);
    } catch (e) { add(`Anlage ohne Start (${size}, ${cfg.region})`, false, e.message); }
    if (id) { try { await fly().stop(id); add('Probemaschine gelöscht', true, id); } catch (e) { add('Probemaschine gelöscht', false, e.message); } }
    await new Promise(r => setTimeout(r, 2000));
    const after = fly().active(await fly().list());
    add('Danach keine aktive Maschine', after.length === 0, after.length + ' aktiv');
    add(`Ungünstigster Fall ${size} (harte Grenze + Reserve + Datenverkehr) ≤ Auftragsbudget`, worstAttemptUsd(size) <= cfg.maxCostUsd, worstAttemptUsd(size).toFixed(4) + ' $ ≤ ' + cfg.maxCostUsd + ' $');
    return { at: iso(), ok: checks.every(c => c.ok), region: cfg.region, size, checks };
  }
  // Lesender Selbsttest (plus Test bedingter Schreibvorgänge auf einem eigenen Prüfschlüssel, der danach gelöscht wird)
  async function selftest() {
    const checks = []; const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail == null ? null : detail });
    add('EXPORT_ENABLED', flagOn(envv.EXPORT_ENABLED));
    for (const k of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_JURISDICTION', 'FLY_APP', 'FLY_API_TOKEN', 'EXPORT_CALLBACK_SECRET']) add('Variable ' + k, !!envv[k], envv[k] ? 'vorhanden' : 'fehlt');
    add('Umgebung eindeutig (Bucket und Fly-App)', !!cfg.envName, cfg.envName ? cfg.envName.toUpperCase() : 'uneinheitlich');
    add('Bucket gehört zur Umgebung', String(envv.R2_BUCKET).endsWith('-' + cfg.envName), envv.R2_BUCKET);
    add('Jurisdiktion EU', envv.R2_JURISDICTION === 'eu', envv.R2_JURISDICTION);
    add('Fly-App gehört zur Umgebung', String(envv.FLY_APP).endsWith('-' + cfg.envName), envv.FLY_APP);
    add('Worker-Image aus der Registry dieser Umgebung', String(cfg.workerImage || '').includes('joga-media-worker-' + cfg.envName + '@'), cfg.workerImage || 'nicht eingetragen');
    add('Worker-Image per Digest gepinnt', /@sha256:[a-f0-9]{64}$/.test(cfg.workerImage), cfg.workerImage || 'nicht eingetragen');
    add('Aufräum-Worker eingetragen', !!cfg.cleanupUrl, cfg.cleanupUrl || 'nicht eingetragen');
    try { const h = await r2().headBucket(); add('R2 Bucket erreichbar', h.ok, 'HTTP ' + h.status); } catch (e) { add('R2 Bucket erreichbar', false, e.message); }
    const key = 'selftest/' + randomBytes(8).toString('hex') + '.json';
    try {
      const a = await r2().putJson(key, { n: 1 }, { ifNoneMatch: '*' });
      const b = await r2().putJson(key, { n: 2 }, { ifNoneMatch: '*' });
      add('R2 bedingt: nur-neu greift', a.ok && !b.ok, `erstes ${a.ok ? 'ok' : 'abgelehnt'}, zweites ${b.ok ? 'ok (FEHLER)' : 'abgelehnt (' + b.status + ')'}`);
      const c = await r2().putJson(key, { n: 3 }, { ifMatch: '0000000000000000000000000000000' });
      add('R2 bedingt: falscher ETag wird abgelehnt', !c.ok, c.ok ? 'angenommen (FEHLER)' : 'abgelehnt (' + c.status + ')');
      const cur = await r2().getJson(key);
      const par = await Promise.all([r2().putJson(key, { n: 4 }, { ifMatch: cur.etag }), r2().putJson(key, { n: 5 }, { ifMatch: cur.etag })]);
      const wins = par.filter(x => x.ok).length;
      add('R2 bedingt: paralleler Zugriff – genau einer gewinnt', wins === 1, `${wins} von 2 Schreibvorgängen angenommen`);
      const url = await r2().presign('GET', key, 60); const gr = await fetchImpl(url);
      add('R2 signierte URL (GET)', gr.ok, 'HTTP ' + gr.status);
    } catch (e) { add('R2 bedingte Schreibvorgänge', false, e.message); }
    finally { try { await r2().del(key); } catch (e) {} }
    try { const a = await fly().app(); add('Fly-App erreichbar', true, a.name + (a.status ? ' · ' + a.status : '')); } catch (e) { add('Fly-App erreichbar', false, e.message); }
    try { const l = await fly().list(); const act = fly().active(l); add('Keine aktive Fly-Maschine', act.length === 0, `${l.length} Maschinen gesamt, ${act.length} aktiv`); } catch (e) { add('Fly-Maschinenliste', false, e.message); }
    if (cfg.cleanupUrl) { try { const h = await signedCall(cfg.cleanupUrl + '/health', '/health', '{}'); add('Aufräum-Worker erreichbar', h && h.ok, h && h.bucket ? h.bucket + ' · ' + h.app : null);
      const runs = (h && h.heartbeat) || []; const last = runs[0] ? Date.parse(runs[0].at) : 0;
      const gaps = runs.slice(0, -1).map((r, i) => Math.round((Date.parse(r.at) - Date.parse(runs[i + 1].at)) / 1000));
      const ageMin = last ? Math.round((clock() - last) / 60e3) : null, beating = last && clock() - last < 180e3;
      add('Zeitplan läuft (letzter Lauf < 3 min)', beating, !runs.length ? 'WARNUNG: noch kein Lauf – Aufräum-Worker prüfen' : beating ? `${runs.length} Läufe, letzter ${runs[0].at}, Abstände ${gaps.join('/')} s` : `WARNUNG: letzter Lauf vor ${ageMin} min – Aufräum-Worker ausgefallen? Bis zur Behebung wird nichts aufgeräumt.`);
      // Warnungen aus den Aufräumläufen: Fehler (z. B. beschädigte Entwürfe) und unbekannte Dateien
      const errs = [...new Set(runs.flatMap(r => r.errors || []))], drafts = errs.filter(e => /^Entwurf /.test(e));
      add('Aufräumläufe ohne Fehler (letzte ' + runs.length + ')', errs.length === 0, errs.length === 0 ? 'keine' : `WARNUNG: ${errs.length} Fehler${drafts.length ? `, davon ${drafts.length} beschädigte Entwürfe (bleiben erhalten, nicht gelöscht)` : ''}: ${errs.slice(0, 3).join(' | ')}`);
      // Signierter Anstoß Aufräum-Worker → App (Probe, startet nichts)
      try { const p = await signedCall(cfg.cleanupUrl + '/kick-probe', '/kick-probe', '{}'); const ok = p && p.ok && p.status === 200 && p.body && p.body.probe === true;
        add('Anstoß vom Aufräum-Worker kommt signiert an (Probe, startet nichts)', ok, ok ? `${p.target} · HTTP 200` : `WARNUNG: ${p ? (p.error || ('HTTP ' + p.status + (p.body && p.body.code ? ' ' + p.body.code : ''))) : 'keine Antwort'} – Geheimnis oder Adresse prüfen`); }
      catch (e) { add('Anstoß vom Aufräum-Worker kommt signiert an (Probe, startet nichts)', false, 'WARNUNG: ' + e.message); }
      const fr = runs[0] && runs[0].foreign;
      if (fr != null) add('Keine unbekannten Dateien im Bucket', fr === 0, fr === 0 ? `0 · Entwürfe ${runs[0].drafts ?? '–'}` : `WARNUNG: ${fr} Dateien, die keinem Auftrag oder Entwurf zuzuordnen sind – werden nicht angefasst`);
    } catch (e) { add('Aufräum-Worker erreichbar', false, e.message); } }
    return { at: iso(), ok: checks.every(c => c.ok), checks };
  }
}

export default makeExportHandler();
export const config = { path: ['/api/export', '/api/export/*'], rateLimit: { windowLimit: 600, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
