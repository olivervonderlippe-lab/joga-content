// Carousel (Phase 2): serverseitiges Rendering eines Foto-Slides.
// Layout aus src/carousel_layout.js (dieselbe Engine wie die Vorschau), Text/Elemente mit resvg (Archivo ExtraBold als TTF),
// Foto mit sharp (EXIF-Drehung, Skalierung, Ausschnitt), Ausgabe JPEG sRGB ohne Metadaten.
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import LAYOUT_MOD from '../../src/carousel_layout.js';   // dieselbe Datei wie im Browser-Bundle (esbuild bündelt sie mit)

export const LAYOUT = LAYOUT_MOD;

// Schriftdatei: im Bundle über included_files, lokal relativ zum Repo
const FONT_CANDIDATES = [
  resolve(process.cwd(), 'netlify/assets/Archivo-ExtraBold.ttf'),
  process.env.LAMBDA_TASK_ROOT ? resolve(process.env.LAMBDA_TASK_ROOT, 'netlify/assets/Archivo-ExtraBold.ttf') : null,
  (() => { try { return resolve(dirname(fileURLToPath(import.meta.url)), '../assets/Archivo-ExtraBold.ttf'); } catch { return null; } })(),
].filter(Boolean);
export const FONT_PATH = FONT_CANDIDATES.find(p => existsSync(p)) || null;

sharp.cache(false);       // kein Bildcache zwischen Aufrufen: Speicher bleibt vorhersagbar
sharp.concurrency(2);

export function renderOverlayPng(l) {
  if (!FONT_PATH) throw Object.assign(new Error('Schriftdatei fehlt im Funktionspaket'), { code: 'font-missing' });
  // Wichtig: resvg-js 2.6 ignoriert fontBuffers still und fällt auf Systemschriften zurück – deshalb Dateipfad (geprüft in tests/carousel.test.mjs)
  const r = new Resvg(LAYOUT.overlaySvg(l), { font: { fontFiles: [FONT_PATH], loadSystemFonts: false, defaultFontFamily: 'Archivo' }, fitTo: { mode: 'original' }, background: 'rgba(0,0,0,0)' });
  return r.render().asPng();
}

// spec wie CAROUSEL_LAYOUT.layout; photo: Buffer (JPEG/PNG/WebP; HEIC wandelt der Browser vorher)
export async function renderSlide(spec, photo, { quality = 90 } = {}) {
  const t0 = performance.now();
  let img = null, iw = 0, ih = 0;
  if (photo && spec.kind !== 'end') {
    img = sharp(photo, { failOn: 'error', limitInputPixels: 80e6 }).rotate();
    const meta = await sharp(photo).metadata();
    const swap = (meta.orientation || 1) >= 5;
    iw = swap ? meta.height : meta.width; ih = swap ? meta.width : meta.height;
  }
  const l = LAYOUT.layout({ ...spec, image: img ? { ...(spec.image || {}), width: iw, height: ih } : null });
  const t1 = performance.now();
  const layers = [];
  let bgColor = LAYOUT.COLORS.dark;
  if (l.photo) {
    const p = l.photo, a = l.area; bgColor = p.bg;
    const w = Math.max(1, Math.round(p.w)), h = Math.max(1, Math.round(p.h)), x = Math.round(p.x), y = Math.round(p.y);
    // sichtbarer Teil innerhalb der Bildfläche
    const left = Math.max(0, a.x - x), top = Math.max(0, a.y - y);
    const vw = Math.min(w - left, a.x + a.w - Math.max(x, a.x)), vh = Math.min(h - top, a.y + a.h - Math.max(y, a.y));
    if (vw > 0 && vh > 0) {
      const buf = await img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).extract({ left, top, width: vw, height: vh }).toColourspace('srgb').toBuffer();
      layers.push({ input: buf, left: Math.max(x, a.x), top: Math.max(y, a.y) });
    }
    // Bereich unter der Bildfläche (Markenleiste liegt in der Ebene; Rest bleibt Anthrazit)
  }
  const t2 = performance.now();
  const png = renderOverlayPng(l);
  const t3 = performance.now();
  layers.push({ input: png, left: 0, top: 0 });
  const hex = (c) => ({ r: parseInt(c.slice(1, 3), 16), g: parseInt(c.slice(3, 5), 16), b: parseInt(c.slice(5, 7), 16) });
  const out = await sharp({ create: { width: l.W, height: l.H, channels: 3, background: hex(bgColor) } })
    .composite(layers).jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
  const t4 = performance.now();
  return { jpeg: out, layout: l, timings: { layoutMs: +(t1 - t0).toFixed(1), photoMs: +(t2 - t1).toFixed(1), textMs: +(t3 - t2).toFixed(1), composeMs: +(t4 - t3).toFixed(1), totalMs: +(t4 - t0).toFixed(1) } };
}
