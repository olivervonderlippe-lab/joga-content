/* ---- Carousel (Phase 2): gemeinsame Layout-Engine. Aus einer Slide-Beschreibung entstehen Bildplatzierung und eine SVG-Ebene
   (Textboxen, Nummer, Markenleiste, End-Slide). Dieselbe Datei läuft im Browser (Vorschau) und auf dem Server (Export),
   damit Umbruch und Positionen identisch sind. Maße nach dem abgenommenen Designentwurf (22.12.2026). ---- */
const CAROUSEL_LAYOUT = (() => {
  const A = (typeof CAROUSEL_ASSETS !== 'undefined') ? CAROUSEL_ASSETS : require('./carousel_assets.js');
  const C = { dark: '#242424', light: '#F2F0EB', orange: '#FF681F' };
  const FORMATS = { '4:5': { w: 1080, h: 1350 }, '3:4': { w: 1080, h: 1440 }, '1:1': { w: 1080, h: 1080 }, '9:16': { w: 1080, h: 1920 } };
  const SIZES = { S: 44, M: 56, L: 72 };
  const M = A.metrics, WID = new Map([...M.chars].map((c, i) => [c, M.w[i]]));
  const ASC = M.asc / M.upm, DESC = -M.desc / M.upm, CONTENT = ASC + DESC;   // 0,878 + 0,210
  const FALLBACK = WID.get('n') || 600;

  // Breite in px: Zeichenbreiten der Schrift plus Laufweite (wie CSS letter-spacing, auch nach dem letzten Zeichen)
  function measure(text, fs, ls = 0) {
    let u = 0; for (const ch of String(text)) u += WID.has(ch) ? WID.get(ch) : FALLBACK;
    return u / M.upm * fs + [...String(text)].length * ls * fs;
  }
  // Umbruch an Leerzeichen; „\n“ erzwingt eine neue Zeile. tail: zusätzliche Breite am Ende der letzten Zeile (orangener Punkt)
  function wrap(text, fs, maxW, ls = 0, tail = 0) {
    const out = [];
    for (const para of String(text || '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (const w of words) { const t = line ? line + ' ' + w : w; if (!line || measure(t, fs, ls) <= maxW) line = t; else { out.push(line); line = w; } }
      out.push(line);
    }
    // Punkt am Ende: passt er nicht mehr, wandert das letzte Wort mit ihm in eine neue Zeile
    if (tail && out.length) { const last = out[out.length - 1]; if (measure(last, fs, ls) + tail > maxW && last.includes(' ')) { const i = last.lastIndexOf(' '); out[out.length - 1] = last.slice(0, i); out.push(last.slice(i + 1)); } }
    return out;
  }
  // Zeichen, die Archivo nicht enthält (würden als Kästchen erscheinen)
  function missingGlyphs(text) { return [...new Set([...String(text || '')].filter(ch => !/\s/.test(ch) && !WID.has(ch)))]; }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const r = (n) => Math.round(n * 100) / 100;

  // Textbox: Hintergrundfläche, Zeilen mit Grundlinie wie CSS (Zeilenhöhe lh, halber Durchschuss oben)
  // Cover: ein abschließender Punkt wird durch den orangefarbenen CI-Punkt ersetzt (keine Doppelung); Auslassungspunkte bleiben
  function coverText(t) { return String(t || '').replace(/\s+$/, '').replace(/([^.])\.$/, '$1'); }
  function textBox({ text, x, y, fs, lh, px, pt, pb, maxW, bg, fg, ls = 0, dot = false, anchorBottom = false }) {
    const tail = dot ? 0.28 * fs : 0;
    const lines = wrap(text, fs, maxW - 2 * px, ls, tail);
    const widths = lines.map((l, i) => measure(l, fs, ls) + (i === lines.length - 1 ? tail : 0));
    const w = Math.min(maxW, Math.max(...widths, 0) + 2 * px), h = pt + pb + lines.length * lh * fs;
    const top = anchorBottom ? y - h : y;
    const base0 = top + pt + (lh - CONTENT) / 2 * fs + ASC * fs;
    let svg = `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(h)}" fill="${bg}"/>`;
    lines.forEach((l, i) => { svg += `<text x="${r(x + px)}" y="${r(base0 + i * lh * fs)}" font-family="Archivo" font-weight="800" font-size="${fs}"${ls ? ` letter-spacing="${r(ls * fs)}"` : ''} fill="${fg}" xml:space="preserve">${esc(l)}</text>`; });
    if (dot && lines.length) { const s = 0.2 * fs, bx = x + px + measure(lines[lines.length - 1], fs, ls) + 0.08 * fs, by = base0 + (lines.length - 1) * lh * fs - s; svg += `<rect x="${r(bx)}" y="${r(by)}" width="${r(s)}" height="${r(s)}" fill="${C.orange}"/>`; }
    return { svg, x, y: top, w, h, lines, overflow: widths.some(v => v > maxW - 2 * px + 0.5) };
  }
  // Nummer „02/07“
  function numberBox(n, of, right, top, fs) {
    const t = String(n).padStart(2, '0') + '/' + String(of).padStart(2, '0'), px = Math.round(fs * 0.59), py = Math.round(fs * 0.47);
    const w = measure(t, fs) + 2 * px, h = fs + 2 * py, x = right - w;
    const base = top + py + (1 - CONTENT) / 2 * fs + ASC * fs;
    return { svg: `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(h)}" fill="${C.dark}"/><text x="${r(x + px)}" y="${r(base)}" font-family="Archivo" font-weight="800" font-size="${fs}" fill="${C.light}">${t}</text>`, x, y: top, w, h };
  }
  const [, , VBW, VBH] = A.wordmark.viewBox.split(/\s+/).map(Number);
  function wordmark(x, y, h, onDark) {
    const w = h * VBW / VBH;
    return { svg: `<svg x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" viewBox="${A.wordmark.viewBox}" overflow="visible">${onDark ? A.wordmark.onDark : A.wordmark.onLight}</svg>`, w, h };
  }

  // Bildplatzierung: Zuschneiden (cover) oder Einpassen (contain); Fokus 0–1, Zoom 1–2. Liefert Rechteck in Slide-Koordinaten.
  function placeImage(iw, ih, area, img = {}) {
    const mode = img.mode === 'contain' ? 'contain' : 'cover';
    const zoom = Math.min(2, Math.max(1, Number(img.zoom) || 1));
    const fx = Math.min(1, Math.max(0, img.focusX ?? 0.5)), fy = Math.min(1, Math.max(0, img.focusY ?? 0.5));
    const base = mode === 'cover' ? Math.max(area.w / iw, area.h / ih) : Math.min(area.w / iw, area.h / ih);
    const s = base * zoom, w = iw * s, h = ih * s;
    return { x: area.x + (area.w - w) * fx, y: area.y + (area.h - h) * fy, w, h, scale: s, mode, bg: img.bg === 'light' ? C.light : C.dark };
  }

  // Hauptfunktion. spec: { format, kind: 'cover'|'content'|'end', text, textPos, size, box, showText, showNumber, showBar,
  //   showVideoHint, videoLabel, number: {n, of}, image: {width, height, mode, focusX, focusY, zoom, bg}, theme, showHandle, handle }
  function layout(spec) {
    const f = FORMATS[spec.format] || FORMATS['4:5'], W = f.w, H = f.h;
    const sq = spec.format === '1:1', tall = spec.format === '9:16';
    const m = sq ? 56 : 64, barH = tall ? 0 : (sq ? 96 : 112);
    const warnings = []; let svg = '';
    if (spec.kind === 'end') {
      const dark = spec.theme === 'dark', bg = dark ? C.dark : C.light, fg = dark ? C.light : C.dark;
      const left = 120, wmH = 640 * VBH / VBW, gap = 56, claimFs = 64, handleFs = 34;
      const claim = wrap('JOGA. Bewegende Momente.', claimFs, W - 2 * left);
      const handleOn = spec.showHandle !== false && spec.handle !== '';
      const total = wmH + gap + claim.length * 1.1 * claimFs + (handleOn ? gap + 1.2 * handleFs : 0);
      let y = (H - total) / 2;
      svg += `<rect width="${W}" height="${H}" fill="${bg}"/>` + wordmark(left, y, wmH, dark).svg;
      y += wmH + gap;
      claim.forEach((l, i) => { svg += `<text x="${left}" y="${r(y + (1.1 - CONTENT) / 2 * claimFs + ASC * claimFs + i * 1.1 * claimFs)}" font-family="Archivo" font-weight="800" font-size="${claimFs}" fill="${fg}">${esc(l)}</text>`; });
      y += claim.length * 1.1 * claimFs;
      if (handleOn) { y += gap; svg += `<text x="${left}" y="${r(y + (1.2 - CONTENT) / 2 * handleFs + ASC * handleFs)}" font-family="Archivo" font-weight="800" font-size="${handleFs}" fill="${fg}">${esc(spec.handle || '@joganichtyoga')}</text>`; }
      return { W, H, photo: null, overlay: svg, opaque: true, warnings };
    }
    const showBar = spec.showBar !== false, bar = showBar ? barH : 0;
    const area = { x: 0, y: 0, w: W, h: H - (tall ? 0 : bar) };
    const photo = spec.image && spec.image.width ? placeImage(spec.image.width, spec.image.height, area, spec.image) : null;
    // Nummer
    const nFs = sq ? 30 : 34, nTop = tall ? 220 : m;
    const num = spec.kind !== 'cover' && spec.showNumber !== false && spec.number ? numberBox(spec.number.n, spec.number.of, W - m, nTop, nFs) : null;
    // Markenleiste bzw. 9:16-Logobox
    let logoBox = null;
    if (showBar && !tall) { svg += `<rect x="0" y="${H - bar}" width="${W}" height="${bar}" fill="${C.light}"/>` + wordmark(m, H - bar + (bar - (sq ? 34 : 40)) / 2, sq ? 34 : 40, false).svg; }
    // Text
    const cover = spec.kind === 'cover';
    const fs = cover ? 96 : (SIZES[spec.size] || SIZES.M);
    const light = spec.box === 'light', bg = light ? C.light : C.dark, fg = light ? C.dark : C.light;
    const pad = cover ? { px: 36, pt: 28, pb: 34 } : { px: Math.round(fs * 0.536), pt: Math.round(fs * 0.393), pb: Math.round(fs * 0.464) };
    const lh = cover ? 1.04 : 1.1, ls = cover ? -0.015 : -0.01;
    const pos = cover ? (spec.textPos || 'bottom') : (spec.textPos || 'bottom');
    const lowLimit = tall ? H - 420 : H - bar - m;               // Unterkante des Textbereichs
    const highLimit = tall ? 220 : m;                             // Oberkante
    if (tall && showBar) { // 9:16: kleine Logobox über der Instagram-Bedienleiste, Text darüber
      const lh2 = 36, py = 16, pxl = 22, wm = wordmark(0, 0, lh2, false);
      logoBox = { x: m, y: lowLimit - (lh2 + 2 * py), w: wm.w + 2 * pxl, h: lh2 + 2 * py };
      svg += `<rect x="${m}" y="${logoBox.y}" width="${r(logoBox.w)}" height="${logoBox.h}" fill="${C.light}"/>` + wordmark(m + pxl, logoBox.y + py, lh2, false).svg;
    }
    let textInfo = null;
    if (spec.showText !== false && String(spec.text || '').trim()) {
      const fullW = Math.min(W - 2 * m, cover ? W - 2 * m : (sq ? 820 : 860) + 2 * pad.px);
      const sideBySide = num && pos === 'top';
      const maxW = sideBySide ? Math.min(fullW, W - 2 * m - num.w - 24) : fullW;
      const bottomY = logoBox ? logoBox.y - 20 : lowLimit;
      const topY = pos === 'top' ? highLimit : (num ? num.y + num.h + 24 : highLimit);
      const args = { text: cover ? coverText(spec.text) : spec.text, x: m, fs, lh, px: pad.px, pt: pad.pt, pb: pad.pb, maxW, bg, fg, ls, dot: cover };
      if (pos === 'top') textInfo = textBox({ ...args, y: topY });
      else if (pos === 'middle') { const probe = textBox({ ...args, y: 0 }); textInfo = textBox({ ...args, y: topY + (bottomY - topY - probe.h) / 2 }); }
      else textInfo = textBox({ ...args, y: bottomY, anchorBottom: true });
      if (textInfo.lines.length > (cover ? 4 : 3)) warnings.push(`Text hat ${textInfo.lines.length} Zeilen (empfohlen höchstens ${cover ? 4 : 3})`);
      if (textInfo.y < topY - 0.5 || textInfo.y + textInfo.h > bottomY + 0.5) warnings.push('Text ragt über den Textbereich hinaus');
      if (textInfo.overflow) warnings.push('Ein Wort ist breiter als die Textbox');
      const miss = missingGlyphs(spec.text); if (miss.length) warnings.push('Zeichen nicht in der Schrift: ' + miss.join(' '));
      svg += textInfo.svg;
    }
    if (num) svg += num.svg;
    // Video-Hinweis (standardmäßig aus): gegenüber dem Text
    if (spec.showVideoHint) {
      const t = 'VIDEO' + (spec.videoLabel ? ' · ' + spec.videoLabel : ''), hfs = 28, w = 18 + 12 + measure(t, hfs) + 36, h = hfs + 28;
      const y = pos === 'bottom' ? highLimit : lowLimit - h, x = m;
      svg += `<rect x="${x}" y="${y}" width="${r(w)}" height="${h}" fill="${C.dark}"/><path d="M${x + 18} ${y + 18}l18 10l-18 10z" fill="${C.light}"/><text x="${x + 48}" y="${r(y + 14 + (1 - CONTENT) / 2 * hfs + ASC * hfs)}" font-family="Archivo" font-weight="800" font-size="${hfs}" fill="${C.light}">${esc(t)}</text>`;
    }
    return { W, H, photo, area, overlay: svg, opaque: false, warnings, text: textInfo ? { x: textInfo.x, y: textInfo.y, w: textInfo.w, h: textInfo.h, lines: textInfo.lines } : null };
  }
  // Nur die Ebene (für Server und Video-Overlay): transparentes SVG in Slide-Größe
  function overlaySvg(l) { return `<svg xmlns="http://www.w3.org/2000/svg" width="${l.W}" height="${l.H}" viewBox="0 0 ${l.W} ${l.H}">${l.overlay}</svg>`; }
  // Vorschau im Browser: Foto plus Ebene in einem SVG (Foto als Blob-URL)
  function previewSvg(l, href) {
    const p = l.photo;
    const img = p && href ? `<rect width="${l.area.w}" height="${l.area.h}" fill="${p.bg}"/><svg x="0" y="0" width="${l.area.w}" height="${l.area.h}" overflow="hidden"><image href="${esc(href)}" x="${r(p.x)}" y="${r(p.y)}" width="${r(p.w)}" height="${r(p.h)}" preserveAspectRatio="none"/></svg>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.W} ${l.H}" width="100%">${l.opaque ? '' : `<rect width="${l.W}" height="${l.H}" fill="${C.dark}"/>`}${img}${l.overlay}</svg>`;
  }
  return { FORMATS, SIZES, COLORS: C, measure, wrap, layout, overlaySvg, previewSvg, placeImage, missingGlyphs };
})();
if (typeof module !== 'undefined') module.exports = CAROUSEL_LAYOUT;
