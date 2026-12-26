// Carousel (Phase 2): Hintergrundfunktion (bis 15 min). Läuft unabhängig vom Browser.
// Rendert Foto-Slides und End-Slide als JPEG, für Video-Slides die Text-Ebene als PNG. Ohne Videos: ZIP + Caption, fertig.
// Mit Videos: Auftrag in die gemeinsame Warteschlange (höchstens eine Fly-Maschine), Worker übernimmt Videos und ZIP.
// Aufruf nur mit HMAC (EXPORT_CALLBACK_SECRET); gleiche Umgebungssperren wie die übrigen Funktionen.
import { exportEnvOf } from '../lib/export-config.mjs';
import { r2FromEnv } from '../lib/export-r2.mjs';
import { renderSlide, renderOverlayPng, LAYOUT } from '../lib/carousel-render.mjs';
import { zipStored } from '../lib/zip-mem.mjs';
import { CORE, ck, JOB_RE, hist, updateJson, verifySigned, signedHeaders } from '../lib/carousel-jobs.mjs';

const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
const iso = () => new Date().toISOString();
const CREDIT_USD = 5 / 500, CREDITS_PER_GBH = 10;            // Netlify Personal: Zukauf 5 $ je 500 Credits; 1 GB Funktionsspeicher

export async function runRender(jobId, { r2, origin, secret, now = () => Date.now() }) {
  const t0 = now();
  const got = await r2.getJson(ck.job(jobId)); if (!got) return { error: 'missing' };
  const j = got.data; if (j.kind !== 'carousel.render' || j.state !== 'rendering') return { skipped: j.state };
  const d = j.draft, total = d.slides.length + (d.end.on ? 1 : 0);
  const items = [], videoSlides = [];
  try {
    for (let i = 0; i < total; i++) {
      const name = j.names.items[i].name, spec = CORE.specFor(d, i);
      const s = d.slides[i], media = s ? d.media[s.mediaId] : null;
      if (media && media.type === 'video') {
        // Text-Ebene für das Video: Layout mit den Maßen des Videos
        const l = LAYOUT.layout(spec), png = renderOverlayPng(l), key = ck.out(jobId, `overlay-${String(i + 1).padStart(2, '0')}.png`);
        await r2.putObject(key, png, 'image/png');
        videoSlides.push({ n: i + 1, name, sourceKey: media.key, overlayKey: key, outKey: ck.out(jobId, name), trim: s.trim, place: s.image, area: l.area, W: l.W, H: l.H, bg: l.photo ? l.photo.bg : LAYOUT.COLORS.dark, width: media.width, height: media.height });
        items.push({ n: i + 1, name, key: ck.out(jobId, name), type: 'video', bytes: null });
      } else {
        const photo = media ? await r2.getBuffer(media.key) : null;
        if (media && !photo) throw Object.assign(new Error('Foto fehlt im Speicher: ' + media.name), { code: 'media-missing' });
        const r = await renderSlide(spec, photo), key = ck.out(jobId, name);
        await r2.putObject(key, r.jpeg, 'image/jpeg');
        items.push({ n: i + 1, name, key, type: 'photo', bytes: r.jpeg.length, ms: r.timings.totalMs });
      }
      await updateJson(r2, ck.job(jobId), (x) => { if (x.state !== 'rendering') return null; x.progress = { step: 'fotos', clip: i + 1, of: total, at: iso() }; return x; });
    }
    const caption = CORE.captionText(d), capKey = ck.out(jobId, j.names.caption);
    await r2.putObject(capKey, Buffer.from(caption + '\n', 'utf8'), 'text/plain; charset=utf-8');
    const ms = now() - t0, netlify = { attempt: 0, size: 'netlify-1gb', usd: +(ms / 3600e3 * CREDITS_PER_GBH * CREDIT_USD).toFixed(6), runtimeSeconds: +(ms / 1000).toFixed(2), reported: true, note: 'Netlify-Rendering' };
    if (!videoSlides.length) {
      // Nur Fotos: ZIP im Speicher (wenige MB), fertig – keine Fly-Maschine
      const files = []; for (const it of items) files.push({ name: it.name, data: await r2.getBuffer(it.key) });
      files.push({ name: j.names.caption, data: Buffer.from(caption + '\n', 'utf8') });
      const zip = zipStored(files), zipKey = ck.out(jobId, j.names.zip);
      await r2.putObject(zipKey, zip, 'application/zip');
      const ms2 = now() - t0; netlify.usd = +(ms2 / 3600e3 * CREDITS_PER_GBH * CREDIT_USD).toFixed(6); netlify.runtimeSeconds = +(ms2 / 1000).toFixed(2);
      await updateJson(r2, ck.job(jobId), (x) => {
        if (x.state !== 'rendering') return null;
        x.state = 'done'; x.finishedAt = iso(); x.costs = (x.costs || []).concat(netlify); x.costTotalUsd = netlify.usd;
        x.result = { items, zip: { key: zipKey, name: j.names.zip, bytes: zip.length }, caption: { key: capKey, name: j.names.caption, text: caption }, summary: { renderSeconds: netlify.runtimeSeconds, photos: items.length } };
        hist(x, 'done', { by: 'netlify' }); return x;
      });
      return { done: true, items: items.length };
    }
    // Mit Videos: Parameter für den Worker, in die Warteschlange, Anstoß
    await updateJson(r2, ck.job(jobId), (x) => {
      if (x.state !== 'rendering') return null;
      x.costs = (x.costs || []).concat(netlify);
      x.params = { kind: 'carousel', maxFps: d.maxFps, slides: videoSlides, photos: items.filter(it => it.type === 'photo').map(it => ({ n: it.n, name: it.name, key: it.key })), caption: { key: capKey, name: j.names.caption }, zipName: j.names.zip };
      x.items = items; x.captionText = caption; x.state = 'queued'; x.queuedAt = iso(); hist(x, 'queued', { videos: videoSlides.length }); return x;
    });
    const raw = '{}', path = '/kick';
    const k = await fetch(origin + '/api/export/kick', { method: 'POST', headers: signedHeaders(secret, path, raw), body: raw }).then(r => r.json()).catch(e => ({ error: e.message }));
    return { queued: true, kick: k };
  } catch (e) {
    await updateJson(r2, ck.job(jobId), (x) => { if (x.state !== 'rendering') return null; x.state = 'failed'; x.failedAt = iso(); x.error = { code: e.code || 'render-failed', message: String(e.message).slice(0, 300), at: iso() }; hist(x, 'failed', { code: x.error.code }); return x; }).catch(() => {});
    return { error: e.message };
  }
}

export default async (req, context) => {
  const env = process.env;
  if (!flagOn(env.EXPORT_ENABLED) || !exportEnvOf(env)) return new Response('', { status: 404 });
  const raw = await req.text(), path = '/.netlify/functions/carousel-render-background';
  if (!verifySigned(req, raw, path, env.EXPORT_CALLBACK_SECRET)) return new Response('', { status: 401 });
  let body = {}; try { body = JSON.parse(raw); } catch { return new Response('', { status: 400 }); }
  if (!JOB_RE.test(String(body.jobId || ''))) return new Response('', { status: 400 });
  await runRender(body.jobId, { r2: r2FromEnv(env), origin: new URL(req.url).origin, secret: env.EXPORT_CALLBACK_SECRET });
  return new Response('', { status: 202 });
};
