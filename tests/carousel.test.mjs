// Tests Carousel Phase 2: Layout-Engine (Formate, Positionen, Grenzen) und serverseitiges Rendering (Schrift, Maße, Freigaben)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const L = require('../src/carousel_layout.js');
process.env.APP_PIN = '1234';
const { renderSlide, renderOverlayPng, FONT_PATH } = await import('../netlify/lib/carousel-render.mjs');
const { makeCarouselHandler, PROOF_SET, costOf } = await import('../netlify/functions/carousel.mjs');
let pass = 0; const t = async (n, f) => { await f(); pass++; console.log('ok ', n); };
const FMTS = ['4:5', '3:4', '1:1', '9:16'];
const img = { width: 1080, height: 1920 };

await t('Formate: Größen 1080 breit', () => { for (const f of FMTS) { const l = L.layout({ kind: 'content', format: f, text: 'x' }); assert.equal(l.W, 1080); } assert.deepEqual([...FMTS].map(f => L.layout({ kind: 'content', format: f }).H), [1350, 1440, 1080, 1920]); });
await t('Prüfsatz ohne Warnungen in allen Formaten', () => { for (const f of FMTS) for (const it of PROOF_SET(f)) assert.deepEqual(L.layout({ ...it.spec, image: it.still ? img : null }).warnings, [], f + ' ' + it.spec.kind); });
await t('Text bleibt im Textbereich: oben, Mitte, unten; über der Markenleiste', () => {
  for (const f of FMTS) for (const pos of ['top', 'middle', 'bottom']) for (const size of ['S', 'M', 'L']) {
    const l = L.layout({ kind: 'content', format: f, text: 'Drei Zeilen Text zum Prüfen der Positionen im Layout', textPos: pos, size, number: { n: 2, of: 7 }, image: img });
    const m = f === '1:1' ? 56 : 64, bar = f === '9:16' ? 0 : (f === '1:1' ? 96 : 112);
    assert.ok(l.text.x >= m && l.text.x + l.text.w <= 1080 - m + 0.5, 'seitlich ' + f + pos);
    assert.ok(l.text.y >= (f === '9:16' ? 220 : m) - 0.5, 'oben ' + f + pos + size);
    assert.ok(l.text.y + l.text.h <= (f === '9:16' ? 1920 - 420 : l.H - bar - m) + 0.5, 'unten ' + f + pos + size);
  }
});
await t('Text oben teilt sich die Zeile mit der Nummer, ohne sie zu überdecken', () => { const l = L.layout({ kind: 'content', format: '4:5', text: 'Ein langer Text oben neben der Nummer rechts', textPos: 'top', number: { n: 3, of: 7 }, image: img }); assert.ok(l.text.x + l.text.w <= 1080 - 64 - 100); });
await t('Nummer 02/07 rechts oben; abschaltbar', () => { assert.ok(L.layout({ kind: 'content', format: '4:5', number: { n: 2, of: 7 } }).overlay.includes('>02/07<')); assert.ok(!L.layout({ kind: 'content', format: '4:5', number: { n: 2, of: 7 }, showNumber: false }).overlay.includes('02/07')); });
await t('Elemente einzeln abschaltbar: Text, Markenleiste; Video-Hinweis standardmäßig aus', () => {
  const on = L.layout({ kind: 'content', format: '4:5', text: 'Hallo', image: img });
  assert.ok(on.overlay.includes('Hallo') && on.overlay.includes('#F2F0EB') && !on.overlay.includes('VIDEO'));
  assert.ok(!L.layout({ kind: 'content', format: '4:5', text: 'Hallo', showText: false }).overlay.includes('Hallo'));
  const nb = L.layout({ kind: 'content', format: '4:5', showBar: false, image: img }); assert.equal(nb.area.h, 1350);
  assert.ok(L.layout({ kind: 'content', format: '4:5', showVideoHint: true, videoLabel: '0:24' }).overlay.includes('VIDEO · 0:24'));
});
await t('Orange nur als quadratischer Punkt (Cover) und in der Wortmarke', () => {
  const ov = L.layout({ kind: 'cover', format: '4:5', text: 'Titel', image: img }).overlay;
  const rects = [...ov.matchAll(/<rect[^>]*fill="#FF681F"[^>]*>/g)].map(m => m[0]); assert.equal(rects.length, 1);
  const w = +/width="([\d.]+)"/.exec(rects[0])[1], h = +/height="([\d.]+)"/.exec(rects[0])[1]; assert.equal(w, h);
  assert.ok(!L.layout({ kind: 'content', format: '4:5', text: 'x', number: { n: 1, of: 2 } }).overlay.replace(/<svg x=[\s\S]*?<\/svg>/g, '').includes('#FF681F'));
  assert.ok(!/gradient|filter|shadow/i.test(ov));
});
await t('Einpassen zeigt das ganze Bild, Zuschneiden füllt die Fläche', () => {
  const c = L.placeImage(1080, 1920, { x: 0, y: 0, w: 1080, h: 1238 }, { mode: 'contain' }); assert.ok(c.w <= 1080 + 0.01 && c.h <= 1238 + 0.01 && c.x >= 0);
  const v = L.placeImage(1080, 1920, { x: 0, y: 0, w: 1080, h: 1238 }, { mode: 'cover' }); assert.ok(v.w >= 1080 - 0.01 && v.h >= 1238 - 0.01);
  const z = L.placeImage(1080, 1920, { x: 0, y: 0, w: 1080, h: 1238 }, { zoom: 3 }); assert.ok(Math.abs(z.scale - 2 * v.scale) < 1e-9, 'Zoom auf 200 % begrenzt');
});
await t('End-Slide: Claim, Handle optional, Wortmarke', () => { const a = L.layout({ kind: 'end', format: '4:5' }).overlay; assert.ok(a.includes('Bewegende') && a.includes('@joganichtyoga')); assert.ok(!L.layout({ kind: 'end', format: '4:5', showHandle: false }).overlay.includes('@joganichtyoga')); });
await t('Schrift im Paket ist Archivo ExtraBold und wird von resvg wirklich benutzt (Breite = Maß)', async () => {
  assert.ok(FONT_PATH && FONT_PATH.endsWith('Archivo-ExtraBold.ttf'));
  const l = { W: 1000, H: 200, overlay: '<text x="10" y="150" font-family="Archivo" font-weight="800" font-size="120" fill="#000">Carousels</text>' };
  const { data, info } = await sharp(renderOverlayPng(l)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = 1e9, maxX = -1; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 128) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  const ink = maxX - minX, want = L.measure('Carousels', 120);
  assert.ok(Math.abs(ink - want) / want < 0.05, `Tintenbreite ${ink} statt etwa ${want.toFixed(0)} – falsche Schrift?`);
});
await t('Rendering: JPEG in Formatgröße, sRGB, ohne Metadaten', async () => {
  const photo = readFileSync('stills/still-05.jpg');
  for (const f of FMTS) { const r = await renderSlide({ kind: 'content', format: f, text: 'Test', number: { n: 1, of: 3 } }, photo); const m = await sharp(r.jpeg).metadata(); assert.equal(m.format, 'jpeg'); assert.equal(m.width, 1080); assert.equal(m.height, L.FORMATS[f].h); assert.ok(!m.exif); }
});
await t('Kostenrechnung: 1 GB, 10 Credits je GB-Stunde', () => { const c = costOf(3600e3); assert.equal(c.credits, 10); assert.equal(c.gbSeconds, 3600); });
// Freigaben wie beim Export
const ENV = { EXPORT_ENABLED: '1', APP_PIN: '1234', R2_BUCKET: 'joga-media-test', FLY_APP: 'joga-media-worker-test' };
function authStore() { const m = new Map(); return () => ({ get: async (k) => m.get(k) ?? null, getWithMetadata: async (k) => m.has(k) ? { data: m.get(k), etag: 'e' } : null, set: async (k, v) => { m.set(k, v); return { modified: true }; } }); }
const call = async (env, body, { pin = '1234', prod = false } = {}) => {
  const h = makeCarouselHandler({ env, getStore: authStore(), fetchStill: async (o, n) => readFileSync(`stills/still-${n}.jpg`) });
  const base = prod ? 'https://joga-content.netlify.app' : 'https://deploy-preview-58--joga-content.netlify.app';
  const res = await h(new Request(base + '/api/carousel/proof', { method: 'POST', headers: { 'content-type': 'application/json', ...(pin ? { 'x-joga-pin': pin } : {}) }, body: JSON.stringify(body) }), { deploy: { context: prod ? 'production' : 'deploy-preview', published: prod }, ip: '10.1.1.' + Math.floor(Math.random() * 200) });
  return { status: res.status, body: await res.json() };
};
await t('Freigaben: ohne Schalter 404, falsche Umgebung 403, ohne PIN abgelehnt', async () => {
  assert.equal((await call({ ...ENV, EXPORT_ENABLED: '' }, {})).status, 404);
  assert.equal((await call(ENV, {}, { prod: true })).body.code, 'env-mismatch');
  assert.equal((await call({ ...ENV, FLY_APP: 'joga-media-worker-live' }, {})).body.code, 'config-guard');
  assert.equal((await call(ENV, {}, { pin: '' })).status, 401);
});
await t('Nachweis-Route: 6 Slides mit Messwerten und Kosten', async () => {
  const r = await call(ENV, { format: '9:16' }); assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  assert.equal(r.body.slides.length, 6); assert.ok(r.body.slides.every(s => s.height === 1920 && s.bytes > 1000 && s.dataUrl.startsWith('data:image/jpeg;base64,')));
  assert.ok(r.body.totalMs > 0 && r.body.rssMaxMB > 0 && r.body.cost.credits >= 0 && r.body.font.endsWith('Archivo-ExtraBold.ttf'));
});
await t('Cover: abschließender Punkt wird durch den CI-Punkt ersetzt, kein Doppelpunkt; Auslassungspunkte bleiben', () => {
  const txt = (t) => [...L.overlaySvg(L.layout({ kind: 'cover', format: '4:5', text: t, image: img })).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]).join(' ');
  const dots = (t) => (L.overlaySvg(L.layout({ kind: 'cover', format: '4:5', text: t, image: img })).match(/fill="#F[0-9A-F]{5}"\/>/gi) || []).length;
  assert.ok(!/\.$/.test(txt('Nicht Yoga.')), txt('Nicht Yoga.')); assert.ok(txt('Nicht Yoga.').endsWith('Yoga'));
  assert.equal(txt('Nicht Yoga. '), txt('Nicht Yoga'));
  assert.ok(txt('Warte...').endsWith('...'));
  assert.equal(L.overlaySvg(L.layout({ kind: 'cover', format: '4:5', text: 'Nicht Yoga.', image: img })), L.overlaySvg(L.layout({ kind: 'cover', format: '4:5', text: 'Nicht Yoga', image: img })));
  const c = L.layout({ kind: 'content', format: '4:5', text: 'Inhalt.', number: { n: 2, of: 4 }, image: img }); assert.ok(L.overlaySvg(c).includes('Inhalt.'));
});
await t('Technik: Versuche getrennt von Kostenposten, Maschinenstatus von Fly (gelöscht/vorhanden/nie gestartet)', async () => {
  const id = 'a'.repeat(32), now = new Date().toISOString();
  const job = (over) => ({ id, kind: 'carousel.render', state: 'done', updatedAt: now, createdAt: now, attempt: 1, maxAttempts: 2, budgetUsd: 0.05, names: { items: [1, 2, 3, 4] }, videos: 1,
    machine: { id: 'm123', size: 'performance-2x', region: 'fra', startedAt: now }, runningAt: now,
    costs: [{ attempt: 0, size: 'netlify-1gb', usd: 0.0003, runtimeSeconds: 5.1, reported: true, note: 'Netlify-Rendering' }, { attempt: 1, size: 'performance-2x', usd: 0.0019, runtimeSeconds: 17.4, reported: true }],
    history: [{ at: now, ev: 'queued' }, { at: now, ev: 'starting', attempt: 1 }, { at: now, ev: 'machine-created', machine: 'm123' }, { at: now, ev: 'done' }], ...over });
  const get = async (j, flyGet) => {
    const r2 = { getJson: async () => ({ data: j, etag: 'e' }), presign: async () => 'https://x' };
    const h = makeCarouselHandler({ env: ENV, getStore: authStore(), r2, fly: { get: flyGet } });
    const res = await h(new Request(`https://deploy-preview-58--joga-content.netlify.app/api/carousel/jobs/${id}?tech=1`, { headers: { 'x-joga-pin': '1234' } }), { deploy: { context: 'deploy-preview' } });
    return (await res.json()).tech;
  };
  let x = await get(job({}), async () => null);
  assert.deepEqual(x.attempts, { used: 1, max: 2 }); assert.equal(x.costs.length, 2); assert.deepEqual(x.costs.map(c => c.source), ['netlify', 'fly']);
  assert.equal(x.machine.status, 'gelöscht'); assert.equal(x.costTotalUsd, 0.0022); assert.equal(x.history.length, 4);
  x = await get(job({}), async () => ({ id: 'm123', state: 'stopped' })); assert.equal(x.machine.status, 'vorhanden (stopped)');
  x = await get(job({ attempt: 0, machine: undefined, videos: 0, costs: [{ attempt: 0, size: 'netlify-1gb', usd: 0.0003, reported: true }] }), async () => { throw new Error('darf nicht aufgerufen werden'); });
  assert.deepEqual(x.attempts, { used: 0, max: 2 }); assert.equal(x.machine.status, 'nie gestartet'); assert.equal(x.costs.length, 1);
});
await t('Entwurfsliste: abgelaufener Entwurf wird gelöscht, außer ein Auftrag daraus läuft noch', async () => {
  const old = new Date(Date.now() - 8 * 864e5).toISOString(), now = new Date().toISOString();
  const A = 'a'.repeat(24), B = 'b'.repeat(24), JB = '1'.repeat(32);
  const objs = new Map([[`drafts/${A}/draft.json`, { id: A, title: 'alt', format: '4:5', slides: [], updatedAt: old }], [`drafts/${A}/m-${'c'.repeat(12)}.jpg`, null],
    [`drafts/${B}/draft.json`, { id: B, title: 'alt, Auftrag läuft', format: '4:5', slides: [], updatedAt: old }], [`drafts/${B}/m-${'d'.repeat(12)}.mov`, null],
    [`jobs/${JB}.json`, { id: JB, kind: 'carousel.render', state: 'running', draftId: B, updatedAt: now, createdAt: now }]]);
  const r2 = { list: async (p) => [...objs.keys()].filter(k => k.startsWith(p)).map(key => ({ key })), getJson: async (k) => objs.has(k) && objs.get(k) ? { data: objs.get(k), etag: 'e' } : null, del: async (k) => { objs.delete(k); }, presign: async () => 'https://x' };
  const h = makeCarouselHandler({ env: ENV, getStore: authStore(), r2, fly: { get: async () => null } });
  const res = await h(new Request('https://deploy-preview-58--joga-content.netlify.app/api/carousel/drafts', { headers: { 'x-joga-pin': '1234' } }), { deploy: { context: 'deploy-preview' } });
  const body = await res.json(); assert.equal(res.status, 200, JSON.stringify(body));
  assert.ok(!objs.has(`drafts/${A}/draft.json`) && !objs.has(`drafts/${A}/m-${'c'.repeat(12)}.jpg`), 'abgelaufener Entwurf ohne Auftrag gelöscht');
  assert.ok(objs.has(`drafts/${B}/draft.json`) && objs.has(`drafts/${B}/m-${'d'.repeat(12)}.mov`), 'Entwurf mit laufendem Auftrag bleibt samt Video');
  assert.deepEqual(body.drafts.map(d => d.id), [B]);
});
await t('Export: Schätzung über den Grenzen wird vor jedem Start abgelehnt, nichts angelegt', async () => {
  const D = 'e'.repeat(24), M = 'f'.repeat(12), now = new Date().toISOString();
  const draft = { v: 1, id: D, title: 'lang', format: '4:5', maxFps: null, updatedAt: now, end: { on: false }, caption: { text: '', hashtags: '' },
    media: { [M]: { id: M, type: 'video', ready: true, width: 3840, height: 2160, duration: 300, key: `drafts/${D}/m-${M}.mov` } },
    slides: [{ id: 's1', mediaId: M, kind: 'cover', text: 'x', trim: { start: 0, end: 300 }, image: { mode: 'cover', focusX: 0.5, focusY: 0.5, zoom: 1, bg: 'dark' } }] };
  const writes = [];
  const r2 = { getJson: async (k) => k === `drafts/${D}/draft.json` ? { data: draft, etag: 'e' } : null, list: async () => [], putJson: async (k) => { writes.push(k); return { etag: 'n' }; }, putObject: async (k) => { writes.push(k); }, presign: async () => 'https://x' };
  const h = makeCarouselHandler({ env: ENV, getStore: authStore(), r2, fly: { get: async () => null } });
  const res = await h(new Request(`https://deploy-preview-58--joga-content.netlify.app/api/carousel/drafts/${D}/render`, { method: 'POST', headers: { 'x-joga-pin': '1234', 'content-type': 'application/json' }, body: JSON.stringify({ clientKey: 'a'.repeat(64), machineSize: 'performance-4x' }) }), { deploy: { context: 'deploy-preview' } });
  const body = await res.json(); assert.equal(body.code, 'estimate', JSON.stringify(body)); assert.ok(res.status >= 400 && res.status < 500);
  assert.equal(writes.length, 0, 'kein Auftrag angelegt');
});
console.log(`\n${pass} Tests bestanden (Carousel Phase 2)`);
