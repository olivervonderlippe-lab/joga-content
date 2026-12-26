// Carousel (Phase 2): serverseitiges Rendering auf Netlify. Eigene Funktion, damit sharp/resvg die Video-Steuerung nicht belasten.
// Gleiche Sperren wie /api/export: EXPORT_ENABLED, Umgebung aus den Variablen, Anfrage muss zur Umgebung passen, APP_PIN.
// Diese Fassung enthält den praktischen Nachweis (POST /proof): echte Standbilder, alle Bausteine, Messwerte.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { storeFactory } from '../lib/backup.mjs';
import { exportEnvOf, EXPORT_CONFIG, EXPORT_ENVS } from '../lib/export-config.mjs';
import { r2FromEnv } from '../lib/export-r2.mjs';
import { flyFromEnv } from '../lib/export-fly.mjs';
import { renderSlide, FONT_PATH } from '../lib/carousel-render.mjs';
import { CORE, ck, DRAFT_RE, MEDIA_RE, JOB_RE, hex, sha, hist, updateJson, signedHeaders, pubJob } from '../lib/carousel-jobs.mjs';

const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
let warm = false;                       // erster Aufruf dieser Instanz = Kaltstart
const MB = (n) => Math.round(n / 1048576);
// Netlify Credit-Plan: Funktionen 10 Credits je GB-Stunde bei 1 GB Speicher; Credit-Preis Personal-Zukauf 5 $ je 500 Credits
export const COST = { gb: 1, creditsPerGbHour: 10, usdPerCredit: 5 / 500 };
export const costOf = (ms) => { const gbh = ms / 3600e3 * COST.gb; const credits = gbh * COST.creditsPerGbHour; return { gbSeconds: +(gbh * 3600).toFixed(3), credits: +credits.toFixed(5), usd: +(credits * COST.usdPerCredit).toFixed(6) }; };

// Prüfsatz: dieselben Bausteine wie im abgenommenen Entwurf
export const PROOF_SET = (fmt) => [
  { still: '12', spec: { kind: 'cover', format: fmt, text: 'Titel des Carousels in zwei Zeilen', box: 'dark', image: { focusY: 0.45 } } },
  { still: '05', spec: { kind: 'content', format: fmt, text: 'Slide-Text: kurz, konkret, höchstens drei Zeilen lang', textPos: 'bottom', size: 'M', number: { n: 2, of: 6 } } },
  { still: '14', spec: { kind: 'content', format: fmt, text: 'Text oben, auf Offwhite', textPos: 'top', box: 'light', number: { n: 3, of: 6 }, image: { focusY: 0.55 } } },
  { still: '14', spec: { kind: 'content', format: fmt, text: 'Ganzer Körper im Bild', textPos: 'top', size: 'S', box: 'light', number: { n: 4, of: 6 }, image: { mode: 'contain' } } },
  { still: '06', spec: { kind: 'content', format: fmt, text: 'Mitte, Größe L – Umlaute ÄÖÜ ß „Zitat“', textPos: 'middle', size: 'L', number: { n: 5, of: 6 }, image: { zoom: 1.4, focusX: 0.6 } } },
  { still: null, spec: { kind: 'end', format: fmt, theme: 'light' } },
];

export function makeCarouselHandler(deps = {}) {
  const envv = deps.env || process.env;
  const envName = exportEnvOf(envv);
  const getStore = deps.getStore || storeFactory(blobStore);
  const fetchStill = deps.fetchStill || (async (origin, n) => { const r = await fetch(`${origin}/stills/still-${n}.jpg`); if (!r.ok) throw new Error('Standbild ' + n + ': HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); });
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-joga-data': envName || 'none' } });
  const r2 = deps.r2 || (() => { let c; return () => (c = c || r2FromEnv(envv)); })();
  const R = typeof r2 === 'function' ? r2 : () => r2;
  let flyc = null; const fly = () => flyc || (flyc = deps.fly || flyFromEnv(envv));
  // Technik-Auskunft: Ausführungsversuche (Maschinenstarts) getrennt von Kostenposten; Maschinenstatus live bei Fly abgefragt (nur lesend)
  async function techOf(j) {
    const m = j.machine || null; let status = 'nie gestartet';
    if (m && m.id) { try { const g = await fly().get(m.id); status = g ? 'vorhanden (' + g.state + ')' : 'gelöscht'; } catch (e) { status = 'unbekannt (' + String(e.message).slice(0, 80) + ')'; } }
    else if (m) status = 'angefordert, keine Maschine erstellt';
    const costs = (j.costs || []).map(c => ({ source: c.size === 'netlify-1gb' ? 'netlify' : 'fly', attempt: c.attempt ?? null, size: c.size || null, usd: c.usd || 0, runtimeSeconds: c.runtimeSeconds ?? null, reported: c.reported !== false, note: c.note || null }));
    return { attempts: { used: j.attempt || 0, max: j.maxAttempts || 0 }, machine: m ? { id: m.id || null, size: m.size || null, region: m.region || null, requestedAt: m.requestedAt || null, startedAt: m.startedAt || null, runningAt: j.runningAt || null, status } : { status }, costs, costTotalUsd: +costs.reduce((n, c) => n + c.usd, 0).toFixed(5), budgetUsd: j.budgetUsd ?? null, history: j.history || [] };
  }
  const cfg = { ...EXPORT_CONFIG, ...(envName ? EXPORT_ENVS[envName] : {}), ...(deps.config || {}) };
  const iso = () => new Date().toISOString();
  const bad = (msg, code, http = 400) => Object.assign(new Error(msg), { code, http });
  // Entwurf laden und Medien-URLs (Lesen, 1 h) anhängen
  async function draftOut(id) {
    const g = await R().getJson(ck.draft(id)); if (!g) throw bad('Entwurf nicht gefunden', 'missing', 404);
    const d = g.data, urls = {};
    for (const [mid, m] of Object.entries(d.media || {})) if (m.ready) urls[mid] = await R().presign('GET', m.key, 3600);
    return { draft: d, etag: g.etag, mediaUrls: urls, estimate: CORE.estimate(d) };
  }
  // Fällige Entwürfe (7 Tage ohne Bearbeitung) werden beim Auflisten mit entfernt; der Aufräum-Worker übernimmt das später auch zeitgesteuert
  async function removeDraft(id) { for (const o of await R().list(`drafts/${id}/`)) await R().del(o.key); }
  async function listDrafts() {
    const out = [];
    // Entwürfe mit laufendem Auftrag nie löschen: die Video-Maschine liest ihre Medien noch
    const busy = new Set((await listCarouselJobs()).filter(j => !['done', 'failed', 'aborted'].includes(j.state)).map(j => j.draftId));
    for (const o of (await R().list('drafts/', 1000)).filter(o => /^drafts\/[a-f0-9]{24}\/draft\.json$/.test(o.key))) {
      const g = await R().getJson(o.key); if (!g) continue; const d = g.data;
      if (Date.now() - Date.parse(d.updatedAt) > CORE.DRAFT_DAYS * 864e5 && !busy.has(d.id)) { await removeDraft(d.id); continue; }
      out.push({ id: d.id, title: d.title, format: d.format, slides: d.slides.length, updatedAt: d.updatedAt, expiresAt: new Date(Date.parse(d.updatedAt) + CORE.DRAFT_DAYS * 864e5).toISOString(), thumb: null });
    }
    return out.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }
  async function listCarouselJobs() {
    const out = [];
    for (const o of (await R().list('jobs/', 300)).filter(o => /^jobs\/[a-f0-9]{32}\.json$/.test(o.key))) { const g = await R().getJson(o.key); if (g && g.data.kind === 'carousel.render') out.push(g.data); }
    return out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  // Hängende Aufträge (Hintergrundfunktion länger als 16 min ohne Fortschritt) beim Abruf beenden
  async function settleStale(j) {
    if (!['rendering', 'finalizing'].includes(j.state) || Date.now() - Date.parse(j.updatedAt) < 16 * 60e3) return j;
    return updateJson(R(), ck.job(j.id), (x) => { if (!['rendering', 'finalizing'].includes(x.state)) return null; x.state = 'failed'; x.failedAt = iso(); x.error = { code: 'render-timeout', message: 'Server-Rendering ohne Rückmeldung abgebrochen', at: iso() }; hist(x, 'failed', { code: 'render-timeout' }); return x; });
  }
  const triggerBackground = async (origin, jobId) => {
    const raw = JSON.stringify({ jobId }), path = '/.netlify/functions/carousel-render-background';
    const r = await fetch(origin + path, { method: 'POST', headers: signedHeaders(envv.EXPORT_CALLBACK_SECRET || '', path, raw), body: raw });
    return r.status;
  };

  return async (req, context) => {
    if (!flagOn(envv.EXPORT_ENABLED)) return json({ error: 'Export nicht freigeschaltet' }, 404);
    if (!envName) return json({ error: 'Konfiguration uneinheitlich', code: 'config-guard' }, 500);
    const reqEnv = dataEnv(req, context);
    if (reqEnv !== envName) return json({ error: `Anfrage gehört zu ${reqEnv.toUpperCase()}, dieser Deploy ist für ${envName.toUpperCase()} eingerichtet`, code: 'env-mismatch' }, 403);
    const denied = await checkAuth(req, context, getStore, {}); if (denied) return denied;
    const path = new URL(req.url).pathname.replace(/^\/api\/carousel/, '') || '/';
    try {
      if (req.method === 'POST' && path === '/proof') {
        const b = await req.json().catch(() => ({}));
        const fmt = ['4:5', '3:4', '1:1', '9:16'].includes(b.format) ? b.format : '4:5';
        const cold = !warm; warm = true;
        const origin = new URL(req.url).origin, t0 = performance.now();
        let rssMax = process.memoryUsage().rss; const slides = [];
        for (const item of PROOF_SET(fmt)) {
          const photo = item.still ? await fetchStill(origin, item.still) : null;
          const r = await renderSlide(item.spec, photo);
          rssMax = Math.max(rssMax, process.memoryUsage().rss);
          slides.push({ kind: item.spec.kind, bytes: r.jpeg.length, timings: r.timings, warnings: r.layout.warnings, width: r.layout.W, height: r.layout.H, dataUrl: b.images === false ? null : 'data:image/jpeg;base64,' + r.jpeg.toString('base64') });
        }
        const totalMs = +(performance.now() - t0).toFixed(1);
        return json({ ok: true, env: envName, format: fmt, coldStart: cold, font: FONT_PATH ? FONT_PATH.split('/').slice(-3).join('/') : null, node: process.version, memoryLimitMB: Number(process.env.AWS_LAMBDA_FUNCTION_MEMORY_SIZE) || null,
          rssMaxMB: MB(rssMax), heapMB: MB(process.memoryUsage().heapUsed), totalMs, perSlideMs: +(totalMs / slides.length).toFixed(1), cost: costOf(totalMs), slides });
      }
      const b = req.method === 'GET' ? {} : await req.json().catch(() => ({}));
      const origin = new URL(req.url).origin;
      let m;
      // --- Entwürfe ---
      if (req.method === 'GET' && path === '/drafts') return json({ drafts: await listDrafts(), days: CORE.DRAFT_DAYS });
      if (req.method === 'POST' && path === '/drafts') {
        const id = hex(12), d = { ...CORE.newDraft(b.format), id, createdAt: iso(), updatedAt: iso() };
        const w = await R().putJson(ck.draft(id), d, { ifNoneMatch: '*' }); if (!w.ok) throw bad('Entwurf konnte nicht angelegt werden', 'conflict', 409);
        return json({ draft: d, etag: w.etag, mediaUrls: {}, estimate: CORE.estimate(d) }, 201);
      }
      if ((m = /^\/drafts\/([a-f0-9]{24})$/.exec(path))) {
        const id = m[1];
        if (req.method === 'GET') return json(await draftOut(id));
        if (req.method === 'DELETE') { await removeDraft(id); return json({ ok: true }); }
        if (req.method === 'PUT') {
          // Speichern mit Vergleich-und-Setzen: die Version des Browsers muss aktuell sein, sonst 409 mit aktuellem Stand
          const g = await R().getJson(ck.draft(id)); if (!g) throw bad('Entwurf nicht gefunden', 'missing', 404);
          if (b.etag && b.etag !== g.etag) return json({ error: 'Entwurf wurde inzwischen geändert', code: 'stale', ...(await draftOut(id)) }, 409);
          const next = { ...CORE.sanitize(b.draft || {}, g.data), id, createdAt: g.data.createdAt, updatedAt: iso() };
          const w = await R().putJson(ck.draft(id), next, { ifMatch: g.etag }); if (!w.ok) return json({ error: 'Gleichzeitige Änderung', code: 'stale', ...(await draftOut(id)) }, 409);
          return json({ draft: next, etag: w.etag, estimate: CORE.estimate(next) });
        }
      }
      // --- Medien: Foto einteilig, Video mehrteilig (8 MiB) ---
      if (req.method === 'POST' && (m = /^\/drafts\/([a-f0-9]{24})\/media$/.exec(path))) {
        const id = m[1], type = b.type === 'video' ? 'video' : 'photo';
        const size = Number(b.size), w = Number(b.width), h = Number(b.height), dur = Number(b.duration) || 0;
        if (!(size > 0) || size > (type === 'video' ? cfg.maxSourceBytes : 30e6)) throw bad(type === 'video' ? 'Video größer als 4 GB' : 'Foto größer als 30 MB', 'size');
        if (!(w > 0 && h > 0)) throw bad('Bildmaße fehlen', 'dims');
        if (type === 'video' && !(dur > 0 && dur <= cfg.maxSourceSeconds)) throw bad('Video länger als 300 s oder Dauer unbekannt', 'duration');
        const mid = hex(6), ext = type === 'video' ? (/quicktime/.test(b.contentType) ? 'mov' : 'mp4') : 'jpg', key = ck.media(id, mid, ext);
        const ct = type === 'video' ? (b.contentType || 'video/mp4') : 'image/jpeg';
        let upload;
        if (type === 'video') { const uploadId = await R().createMultipart(key, ct); upload = { mode: 'multipart', uploadId, partSize: cfg.partSize, totalParts: Math.ceil(size / cfg.partSize) }; }
        else upload = { mode: 'single', url: await R().presign('PUT', key, 900) };
        await updateJson(R(), ck.draft(id), (d) => { if (Object.keys(d.media).length >= 30) throw bad('Höchstens 30 Medien je Entwurf', 'media-limit'); d.media[mid] = { id: mid, type, key, name: String(b.name || '').slice(0, 120), size, width: w, height: h, duration: dur || null, contentType: ct, ready: false, uploadId: upload.uploadId || null, createdAt: iso() }; return d; });
        return json({ mediaId: mid, ...upload }, 201);
      }
      if (req.method === 'POST' && (m = /^\/drafts\/([a-f0-9]{24})\/media\/([a-f0-9]{12})\/(parts|complete)$/.exec(path))) {
        const [, id, mid, act] = m, g = await R().getJson(ck.draft(id)); const md = g && g.data.media[mid]; if (!md) throw bad('Medium nicht gefunden', 'missing', 404);
        if (act === 'parts') {
          if (!md.uploadId) throw bad('Kein mehrteiliger Upload', 'state', 409);
          const parts = (Array.isArray(b.parts) ? b.parts : []).map(Number).filter(n => n >= 1 && n <= 10000).slice(0, 20);
          const urls = []; for (const n of parts) urls.push({ n, url: await R().presign('PUT', md.key, 900, { partNumber: String(n), uploadId: md.uploadId }) });
          return json({ urls });
        }
        if (md.uploadId) { const parts = await R().listParts(md.key, md.uploadId); if (!parts || !parts.length) throw bad('Keine Teile hochgeladen', 'no-parts', 409); await R().completeMultipart(md.key, md.uploadId, parts); }
        const head = await R().head(md.key); if (!head || head.size !== md.size) throw bad('Upload unvollständig', 'incomplete', 409);
        const d = await updateJson(R(), ck.draft(id), (d) => { if (!d.media[mid]) return null; d.media[mid].ready = true; d.media[mid].uploadId = null; return d; });
        return json({ ok: true, media: d.media[mid], url: await R().presign('GET', md.key, 3600) });
      }
      if (req.method === 'GET' && (m = /^\/drafts\/([a-f0-9]{24})\/media\/([a-f0-9]{12})\/uploaded$/.exec(path))) {
        const [, id, mid] = m, g = await R().getJson(ck.draft(id)); const md = g && g.data.media[mid]; if (!md) throw bad('Medium nicht gefunden', 'missing', 404);
        return json({ ready: md.ready, parts: md.uploadId ? ((await R().listParts(md.key, md.uploadId)) || []).map(p => ({ n: p.n })) : [], partSize: cfg.partSize, totalParts: Math.ceil(md.size / cfg.partSize) });
      }
      // --- Export-Auftrag ---
      if (req.method === 'POST' && (m = /^\/drafts\/([a-f0-9]{24})\/render$/.exec(path))) {
        const id = m[1], g = await R().getJson(ck.draft(id)); if (!g) throw bad('Entwurf nicht gefunden', 'missing', 404);
        const d = g.data;
        if (!/^[a-f0-9]{64}$/.test(String(b.clientKey || ''))) throw bad('Schlüssel fehlt', 'client-key-required');
        if (!d.slides.length) throw bad('Keine Slides', 'empty');
        if (d.slides.some(s => !d.media[s.mediaId] || !d.media[s.mediaId].ready)) throw bad('Noch nicht alle Medien hochgeladen', 'media-pending', 409);
        const size = cfg.allowedSizes.includes(b.machineSize) ? b.machineSize : cfg.defaultSize;
        const est = CORE.estimate(d, { machine: size, limitS: cfg.projectionLimitS, maxCostUsd: cfg.maxCostUsd, rateUsdPerHour: cfg.ratesUsdPerHour });
        if (!est.ok) throw Object.assign(bad(`Videos zu rechenintensiv: geschätzt ${est.seconds} s und ${est.usd} $ (Grenzen ${est.limitS} s, ${est.maxCostUsd} $). Bitte kürzen oder performance-4x wählen.`, 'estimate'), { data: est });
        // Idempotenz: gleicher Schlüssel → gleicher Auftrag
        const jobId = sha('carousel.' + b.clientKey).slice(0, 32);
        const today = await listCarouselJobs();
        const ex = today.find(j => j.id === jobId); if (ex) return json({ ...pubJob(ex), reused: true });
        if (today.filter(j => Date.now() - Date.parse(j.createdAt) < 864e5).length >= cfg.dailyLimit) throw bad('Tageslimit erreicht', 'daily-limit', 429);
        const date = new Date().toISOString().slice(0, 10), names = CORE.fileNames(d, date);
        const job = { v: 1, id: jobId, env: envName, kind: 'carousel.render', state: 'rendering', draftId: id, draft: d, names, size, videos: est.videos, estimate: est, budgetUsd: cfg.maxCostUsd, costs: [], attempt: 0, maxAttempts: 2,
          createdAt: iso(), updatedAt: iso(), history: [{ at: iso(), ev: 'created' }] };
        const w = await R().putJson(ck.job(jobId), job, { ifNoneMatch: '*' });
        if (!w.ok) { const again = await R().getJson(ck.job(jobId)); return json({ ...pubJob(again.data), reused: true }); }
        const st = await triggerBackground(origin, jobId).catch(e => 'error ' + e.message);
        if (st !== 202 && st !== 200) await updateJson(R(), ck.job(jobId), (x) => { x.state = 'failed'; x.failedAt = iso(); x.error = { code: 'background-start', message: 'Hintergrundfunktion nicht gestartet: ' + st, at: iso() }; hist(x, 'failed', { code: 'background-start' }); return x; });
        return json(pubJob((await R().getJson(ck.job(jobId))).data), 201);
      }
      if (req.method === 'GET' && path === '/jobs') return json({ jobs: await Promise.all((await listCarouselJobs()).slice(0, 30).map(async j => pubJob(await settleStale(j)))) });
      if (req.method === 'GET' && (m = /^\/jobs\/([a-f0-9]{32})$/.exec(path))) {
        const g = await R().getJson(ck.job(m[1])); if (!g || g.data.kind !== 'carousel.render') throw bad('Auftrag nicht gefunden', 'missing', 404);
        const j = await settleStale(g.data), out = pubJob(j);
        if (new URL(req.url).searchParams.get('tech') === '1') out.tech = await techOf(j);
        if (j.state === 'done' && j.result) {
          const dl = (key, name) => R().presign('GET', key, cfg.downloadTtlS, { 'response-content-disposition': `attachment; filename="${name}"` });
          out.downloads = await Promise.all(j.result.items.map(async it => ({ ...it, url: await dl(it.key, it.name) })));
          out.zip = j.result.zip ? { ...j.result.zip, url: await dl(j.result.zip.key, j.result.zip.name) } : null;
          out.caption = j.result.caption ? { ...j.result.caption, url: await dl(j.result.caption.key, j.result.caption.name), text: j.result.caption.text } : null;
          out.summary = j.result.summary || null;
        }
        return json(out);
      }
      return json({ error: 'Unbekannte Route' }, 404);
    } catch (e) { return json({ error: e.message, code: e.code || 'error', ...(e.data ? { data: e.data } : {}) }, e.http || 500); }
  };
}
export default makeCarouselHandler();
export const config = { path: ['/api/carousel', '/api/carousel/*'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
