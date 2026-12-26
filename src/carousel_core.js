/* ---- Carousel (Phase 2): gemeinsame Regeln für Browser und Server – Entwurfsprüfung, Schätzung der Videoverarbeitung,
   Caption-Vorschlag, Dateinamen. Keine Abhängigkeiten. ---- */
const CAROUSEL_CORE = (() => {
  const FORMATS = ['4:5', '3:4', '1:1', '9:16'];
  const MAX_SLIDES = 10;                    // inklusive End-Slide
  const DRAFT_DAYS = 7;
  const POS = ['top', 'middle', 'bottom'], SIZE = ['S', 'M', 'L'], BOX = ['dark', 'light'];
  const id12 = () => Array.from({ length: 12 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
  // Neue Slide mit den abgenommenen Voreinstellungen (Video-Hinweis aus)
  function newSlide(media, i) {
    return { id: id12(), mediaId: media.id, kind: i === 0 ? 'cover' : 'content', text: '', textPos: 'bottom', size: 'M', box: 'dark', showText: true, showNumber: true, showBar: true, showVideoHint: false,
      image: { mode: 'cover', focusX: 0.5, focusY: 0.5, zoom: 1, bg: 'dark' }, trim: media.type === 'video' ? { start: 0, end: Math.min(media.duration || 0, 60) } : null };
  }
  function newDraft(format) {
    return { v: 1, format: FORMATS.includes(format) ? format : '4:5', title: '', slides: [], media: {}, end: { on: true, theme: 'light', showHandle: true }, caption: { text: '', hashtags: '' }, maxFps: 30, createdAt: null, updatedAt: null };
  }
  const clamp = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  // Bereinigt einen vom Browser gesendeten Entwurf; unbekannte Felder fallen weg
  function sanitize(d, prev) {
    const out = newDraft(d && d.format);
    out.title = String((d && d.title) || '').slice(0, 120);
    out.media = (prev && prev.media) || {};       // Medien verwaltet nur der Server
    out.createdAt = (prev && prev.createdAt) || null;
    out.maxFps = d && d.maxFps === null ? null : 30;
    out.end = { on: !(d && d.end && d.end.on === false), theme: d && d.end && d.end.theme === 'dark' ? 'dark' : 'light', showHandle: !(d && d.end && d.end.showHandle === false) };
    out.caption = { text: String((d && d.caption && d.caption.text) || '').slice(0, 2200), hashtags: String((d && d.caption && d.caption.hashtags) || '').slice(0, 500) };
    for (const s of ((d && d.slides) || []).slice(0, MAX_SLIDES)) {
      if (!s || !out.media[s.mediaId]) continue;
      const m = out.media[s.mediaId];
      out.slides.push({ id: /^[a-f0-9]{12}$/.test(s.id) ? s.id : id12(), mediaId: s.mediaId, kind: out.slides.length === 0 && s.kind === 'cover' ? 'cover' : 'content',
        text: String(s.text || '').slice(0, 300), textPos: POS.includes(s.textPos) ? s.textPos : 'bottom', size: SIZE.includes(s.size) ? s.size : 'M', box: BOX.includes(s.box) ? s.box : 'dark',
        showText: s.showText !== false, showNumber: s.showNumber !== false, showBar: s.showBar !== false, showVideoHint: s.showVideoHint === true,
        image: { mode: s.image && s.image.mode === 'contain' ? 'contain' : 'cover', focusX: clamp(s.image && s.image.focusX, 0, 1, 0.5), focusY: clamp(s.image && s.image.focusY, 0, 1, 0.5), zoom: clamp(s.image && s.image.zoom, 1, 2, 1), bg: s.image && s.image.bg === 'light' ? 'light' : 'dark' },
        trim: m.type === 'video' ? (() => { const dur = m.duration || 0, st = clamp(s.trim && s.trim.start, 0, dur, 0), en = clamp(s.trim && s.trim.end, 0, dur, dur); return { start: +st.toFixed(3), end: +Math.max(st + 0.5, en).toFixed(3) }; })() : null });
    }
    return out;
  }
  // Rechenzeit je Videosekunde auf performance-2x (gemessen im Spike, ohne Text-Ebene) + 10 % für die Ebene.
  // performance-4x: gemessen 4K60 3,6 statt 7,1 (Faktor 0,51); vorsichtig mit 0,6 angesetzt.
  const FACTOR = { small: 1.2, big30: 3.3, big60: 7.1 }, FASTER_4X = 0.6;
  function estimate(draft, { machine = 'performance-2x', startS = 30, reserve = 1.37, overlay = 1.1, limitS = 600, rateUsdPerHour = { 'performance-2x': 0.10582, 'performance-4x': 0.21153 }, maxCostUsd = 0.05 } = {}) {
    const vids = draft.slides.filter(s => draft.media[s.mediaId] && draft.media[s.mediaId].type === 'video');
    let work = 0;
    for (const s of vids) {
      const m = draft.media[s.mediaId], len = Math.max(0, (s.trim ? s.trim.end - s.trim.start : m.duration) || 0);
      const big = Math.max(m.width || 0, m.height || 0) > 2500;
      let f = big ? (draft.maxFps === 30 ? FACTOR.big30 : FACTOR.big60) : FACTOR.small;
      if (machine === 'performance-4x') f *= FASTER_4X;
      work += len * f * overlay;
    }
    const seconds = vids.length ? startS + work * reserve : 0;
    const usd = seconds / 3600 * (rateUsdPerHour[machine] || 0);
    return { videos: vids.length, seconds: Math.round(seconds), usd: +usd.toFixed(4), ok: seconds <= limitS && usd <= maxCostUsd, limitS, maxCostUsd };
  }
  // Caption-Vorschlag aus den eigenen Texten – nur ein Vorschlag, frei editierbar, Hashtags optional
  function suggestCaption(draft) {
    const texts = draft.slides.map(s => String(s.text || '').trim()).filter(Boolean);
    const hook = (draft.slides[0] && draft.slides[0].kind === 'cover' && texts[0]) || draft.title || '';
    const rest = texts.slice(hook && texts[0] === hook ? 1 : 0);
    const parts = []; if (hook) parts.push(hook);
    if (rest.length) parts.push(rest.map(t => '– ' + t.replace(/\s*\n\s*/g, ' ')).join('\n'));
    parts.push('JOGA. Bewegende Momente.');
    return parts.join('\n\n');
  }
  function captionText(draft) {
    const tags = String(draft.caption.hashtags || '').split(/[\s,]+/).filter(Boolean).map(t => t.startsWith('#') ? t : '#' + t);
    return [String(draft.caption.text || '').trim(), tags.join(' ')].filter(Boolean).join('\n\n');
  }
  const slug = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  function fileNames(draft, date) {
    const base = 'JOGA_' + date + (slug(draft.title) ? '_' + slug(draft.title) : '');
    const items = draft.slides.map((s, i) => ({ n: i + 1, ext: draft.media[s.mediaId].type === 'video' ? 'mp4' : 'jpg', kind: s.kind }));
    if (draft.end.on) items.push({ n: items.length + 1, ext: 'jpg', kind: 'end' });
    return { base, items: items.map(it => ({ ...it, name: `${base}_${String(it.n).padStart(2, '0')}${it.kind === 'cover' ? '_cover' : it.kind === 'end' ? '_ende' : ''}.${it.ext}` })), caption: base + '_caption.txt', zip: base + '.zip' };
  }
  // Layout-Beschreibung für eine Slide (für CAROUSEL_LAYOUT.layout)
  function specFor(draft, i) {
    const total = draft.slides.length + (draft.end.on ? 1 : 0);
    if (i >= draft.slides.length) return { kind: 'end', format: draft.format, theme: draft.end.theme, showHandle: draft.end.showHandle };
    const s = draft.slides[i], m = draft.media[s.mediaId] || {};
    return { kind: s.kind, format: draft.format, text: s.text, textPos: s.textPos, size: s.size, box: s.box, showText: s.showText, showNumber: s.showNumber, showBar: s.showBar,
      showVideoHint: s.showVideoHint && m.type === 'video', videoLabel: m.type === 'video' && s.trim ? Math.round(s.trim.end - s.trim.start) + ' s' : '', number: { n: i + 1, of: total },
      image: { ...s.image, width: m.width, height: m.height } };
  }
  return { FORMATS, MAX_SLIDES, DRAFT_DAYS, newSlide, newDraft, sanitize, estimate, suggestCaption, captionText, fileNames, specFor, slug };
})();
if (typeof module !== 'undefined') module.exports = CAROUSEL_CORE;
