// Carousel (Phase 2): serverseitiges Rendering auf Netlify. Eigene Funktion, damit sharp/resvg die Video-Steuerung nicht belasten.
// Gleiche Sperren wie /api/export: EXPORT_ENABLED, Umgebung aus den Variablen, Anfrage muss zur Umgebung passen, APP_PIN.
// Diese Fassung enthält den praktischen Nachweis (POST /proof): echte Standbilder, alle Bausteine, Messwerte.
import { getStore as blobStore } from '@netlify/blobs';
import { dataEnv } from '../lib/env.mjs';
import { checkAuth } from '../lib/auth.mjs';
import { storeFactory } from '../lib/backup.mjs';
import { exportEnvOf } from '../lib/export-config.mjs';
import { renderSlide, FONT_PATH } from '../lib/carousel-render.mjs';

const flagOn = (v) => /^(1|true|on|ja|yes)$/i.test(String(v || '').trim());
let warm = false;                       // erster Aufruf dieser Instanz = Kaltstart
const MB = (n) => Math.round(n / 1048576);
// Netlify Credit-Plan: Funktionen 10 Credits je GB-Stunde bei 1 GB Speicher; Credit-Preis als Referenz 10 $ je 1.500 Credits
export const COST = { gb: 1, creditsPerGbHour: 10, usdPerCredit: 10 / 1500 };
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
      return json({ error: 'Unbekannte Route' }, 404);
    } catch (e) { return json({ error: e.message, code: e.code || 'error' }, e.http || 500); }
  };
}
export default makeCarouselHandler();
export const config = { path: ['/api/carousel', '/api/carousel/*'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
