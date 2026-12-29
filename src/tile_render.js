/* Kachel- und Spruch-Renderer im JOGA-Corporate-Design (Archivo ExtraBold, Anthrazit, Offwhite, Orange nur als Punkt/Quadrat).
   Folie 1: Foto mit Textboxen und Markenleiste. Folie 2: Fakten auf Anthrazit oder Offwhite. Spruch: Foto mit Textboxen. Canvas 1080 x 1350 (Story 1080 x 1920). */
(function () {
  var STORY_TOP = 250, STORY_BOTTOM = 340, W = 1080, H = 1350, PAD = 60, DK = '#242424', LT = '#F2F0EB', OR = '#FF681F', BAR = 120;
  // YouTube Shorts 9:16 (1080 x 1920): Sicherheitsabstände nach Googles Vorgabe für vertikale Videos
  var YT = { H: 1920, top: 288, bottom: 672, left: 48, right: 192 };
  var RX = W - PAD; // rechte Textkante, im YouTube-Format 888
  var CONTENT = 1.088, ASC = 0.878; // Archivo: Ascender + Descender (wie in der Carousel-Layout-Engine)
  var AR = function (s, w) { return (w || 800) + ' ' + s + 'px Archivo'; };

  // Versalien, aber µ bleibt µ (Großbuchstabe wäre griechisches My und fehlt in der Schrift)
  function up(s) { return String(s || '').split('').map(function (c) { return c === 'µ' ? c : c.toUpperCase(); }).join(''); }
  // Abschließender Punkt wird zum Orange-Quadrat (keine Doppelung); Auslassungspunkte bleiben
  function dotOf(s) { s = String(s || '').replace(/\s+$/, ''); return /[^.]\.$/.test(s) ? { text: s.slice(0, -1), dot: true } : { text: s, dot: false }; }

  function wrap(ctx, text, maxW) {
    var words = String(text).split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      var c = cur ? cur + ' ' + w : w;
      if (ctx.measureText(c).width <= maxW || !cur) cur = c; else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }
  // Gleichmäßiger Umbruch: gleiche Zeilenzahl wie der normale Umbruch, aber ohne einsame Wörter in der letzten Zeile.
  function balWrap(ctx, text, maxW) {
    var base = wrap(ctx, text, maxW);
    if (base.length < 2) return base;
    var lo = 0; String(text).split(/\s+/).forEach(function (w) { lo = Math.max(lo, ctx.measureText(w).width); });
    var hi = maxW, n = base.length;
    for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (wrap(ctx, text, mid).length <= n) hi = mid; else lo = mid; }
    var r = wrap(ctx, text, hi + 0.5); return r.length === n ? r : base;
  }
  function maxLineW(ctx, lines) { var m = 0; lines.forEach(function (l) { m = Math.max(m, ctx.measureText(l).width); }); return m; }
  function range(a, b, step) { var o = []; for (var v = a; v >= b; v -= step) o.push(v); return o; }

  // Größte Schriftgröße finden, bei der der Text in maxLines Zeilen und maxH Höhe passt.
  function fit(ctx, text, fontFn, sizes, maxW, maxLines, maxH, lh) {
    var last = null;
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i]; ctx.font = fontFn(s);
      var lines = balWrap(ctx, text, maxW);
      last = { size: s, lines: lines, lh: lh, h: lines.length * s * lh, over: false };
      if (lines.length <= maxLines && last.h <= maxH && maxLineW(ctx, lines) <= maxW + 0.5) return last;
    }
    last.over = true; return last;
  }

  function drawLines(ctx, lines, x, y, size, lh, color, align) {
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + size * 0.86 + i * size * lh); });
  }
  function square(ctx, x, y, s) { ctx.fillStyle = OR; ctx.fillRect(Math.round(x), Math.round(y), Math.round(s), Math.round(s)); }

  // Textbox: Fläche, Zeilen mit Grundlinie wie in der Carousel-Layout-Engine, optional Orange-Quadrat am Ende der letzten Zeile
  function boxPad(fs) { return { px: Math.round(fs * 0.3), pt: Math.round(fs * 0.14), pb: Math.round(fs * 0.14) }; }
  function boxHeight(fs, n, lh) { var p = boxPad(fs); return p.pt + p.pb + n * lh * fs; }
  function drawBox(ctx, lines, x, y, fs, lh, bg, fg, dot, right, wt) {
    var p = boxPad(fs); ctx.font = AR(fs, wt);
    var tail = dot ? 0.28 * fs : 0, widths = lines.map(function (l, i) { return ctx.measureText(l).width + (i === lines.length - 1 ? tail : 0); });
    var w = Math.max.apply(null, widths) + 2 * p.px, h = boxHeight(fs, lines.length, lh);
    if (right) x = RX - w;
    ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    var base0 = y + p.pt + (lh - CONTENT) / 2 * fs + ASC * fs;
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    lines.forEach(function (l, i) { ctx.fillText(l, x + p.px, base0 + i * lh * fs); });
    if (dot && lines.length) {
      var s = 0.2 * fs, last = lines.length - 1;
      square(ctx, x + p.px + ctx.measureText(lines[last]).width + 0.08 * fs, base0 + last * lh * fs - s, s);
    }
    return { w: w, h: h };
  }
  // Text in Box einpassen: größte Schrift, bei der Zeilen- und Höhenlimit eingehalten sind
  function fitBox(ctx, text, sizes, maxLines, maxH, lh, boxW, dot, wt) {
    var last = null;
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i], p = boxPad(s), maxTextW = boxW - 2 * p.px - (dot ? 0.28 * s : 0);
      ctx.font = AR(s, wt);
      var lines = balWrap(ctx, text, maxTextW), h = boxHeight(s, lines.length, lh);
      last = { size: s, lines: lines, h: h, over: false };
      if (lines.length <= maxLines && h <= maxH && maxLineW(ctx, lines) <= maxTextW + 0.5) return last;
    }
    last.over = true; return last;
  }

  /* ---------- Wortmarke (aus dem Carousel-Asset, als Bild) ---------- */
  var wm = null; // { dark: Image, light: Image, ratio }
  function loadWordmark(a) {
    if (wm || !a) return Promise.resolve();
    var vb = String(a.viewBox).split(/\s+/).map(Number), ratio = vb[2] / vb[3];
    function img(inner) {
      return new Promise(function (res) {
        var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + a.viewBox + '" width="' + Math.round(ratio * 200) + '" height="200">' + inner + '</svg>');
      });
    }
    return Promise.all([img(a.onDark), img(a.onLight)]).then(function (r) { wm = { dark: r[0], light: r[1], ratio: ratio }; });
  }
  function drawWordmark(ctx, x, y, h, onDark) {
    var im = wm && (onDark ? wm.dark : wm.light);
    if (im) { ctx.drawImage(im, x, y, h * wm.ratio, h); return; }
    ctx.font = AR(Math.round(h * 0.9)); ctx.fillStyle = onDark ? LT : DK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('JOGA', x, y + h * 0.85);
  }
  // Markenleiste unten: Anthrazit, Wortmarke links, optional „WEITER →“ rechts
  function brandBar(ctx, y, withNext, toBottom) {
    ctx.fillStyle = DK; ctx.fillRect(0, y, W, toBottom || BAR);
    drawWordmark(ctx, PAD, y + (BAR - 44) / 2, 44, true);
    if (withNext) {
      ctx.font = AR(30, 800); ctx.fillStyle = LT; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillText('WEITER', W - PAD - 70, y + BAR / 2 + 11);
      ctx.strokeStyle = LT; ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.beginPath();
      ctx.moveTo(W - PAD - 55, y + BAR / 2); ctx.lineTo(W - PAD, y + BAR / 2); ctx.moveTo(W - PAD - 18, y + BAR / 2 - 15); ctx.lineTo(W - PAD, y + BAR / 2); ctx.lineTo(W - PAD - 18, y + BAR / 2 + 15); ctx.stroke();
    }
  }

  /* ---------- Folie 1 ---------- */
  // Textgröße in den Kästen: Faktor 0,5 bis 1 auf die größte erlaubte Schrift (Standard 0,8)
  // Gestaltungsoptionen: vpos 0 = oben, 1 = unten; side links/rechts; order 'lt' = Offwhite zuerst; bw = Schwarz-Weiß-Foto
  function opts(t, defV) {
    t = t || {};
    var v = t.vpos != null ? +t.vpos : defV;
    return { k: ksc(t), v: Math.max(0, Math.min(1, isNaN(v) ? defV : v)), right: t.side === 'rechts', c: t.order === 'lt' ? [LT, DK] : [DK, LT], bw: !!t.bw };
  }
  function gray(ctx, w, h) {
    var d = ctx.getImageData(0, 0, w, h), a = d.data;
    for (var i = 0; i < a.length; i += 4) { var l = Math.round(0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]); a[i] = a[i + 1] = a[i + 2] = l; }
    ctx.putImageData(d, 0, 0);
  }
  function ksc(t) { var k = t && t.tscale != null ? +t.tscale : 0.8; return Math.max(0.5, Math.min(1, k || 0.8)); }
  function sizeK(t, key) { var v = t && t[key] != null ? +t[key] : (t && t.tscale != null ? +t.tscale : 0.8); return Math.max(0.5, Math.min(1, v || 0.8)); }
  function srange(max, min, step, k) { var m = Math.round(max * k); return range(m, Math.min(min, m), step); }
  function cover(ctx, t, img, off, yt) {
    var o = opts(t, 1), res = { overflow: false }, HH = yt ? YT.H : H;
    // Hook und Kernsatz haben eigene Größenregler (Rückfall: gemeinsame tscale, sonst 0,8)
    var kH = sizeK(t, 'hscale'), kK = sizeK(t, 'kscale'), joined = t.link === 'gemeinsam';
    ctx.fillStyle = DK; ctx.fillRect(0, 0, W, HH);
    if (img && img.naturalWidth) {
      var ih = img.naturalHeight * (W / img.naturalWidth), iw = W, ix = 0;
      if (yt) { var sc = Math.max(W / img.naturalWidth, HH / img.naturalHeight); iw = img.naturalWidth * sc; ih = img.naturalHeight * sc; ix = -(iw - W) / 2; }
      var y = -(ih - HH) * Math.max(0, Math.min(1, off == null ? 0.2 : off));
      ctx.drawImage(img, ix, y, iw, ih);
      if (o.bw) gray(ctx, W, HH);
    }
    var parts = String(t.hook || '').split('|'), p1 = up(parts[0] || '').replace(/\s+$/, ''), p2 = up(parts.slice(1).join(' ') || '').replace(/\s+$/, '');
    var boxW = RX - PAD, chosen = null, sizes = srange(104, 48, 4, kH);
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i], pp = boxPad(s), mw = boxW - 2 * pp.px; ctx.font = AR(s);
      var a = balWrap(ctx, p1, mw), c = p2 ? balWrap(ctx, p2, mw) : [], n = a.length + c.length;
      var h = boxHeight(s, a.length, 1.1) + (c.length ? boxHeight(s, c.length, 1.1) : 0);
      chosen = { s: s, a: a, c: c, h: h, over: !(n <= 4 && h <= 560 && maxLineW(ctx, a.concat(c)) <= mw + .5) };
      if (!chosen.over) break;
    }
    if (chosen.over) res.overflow = true;
    // Kernsatz: deutlich kleiner und leichter als der Hook (Hierarchie), Orange-Quadrat statt Schlusspunkt
    var kd = dotOf(t.kern || ''), kf = fitBox(ctx, kd.text, srange(44, 28, 2, kK), 4, 300, 1.2, boxW, kd.dot, 500);
    if (kf.over) res.overflow = true;
    var barY = yt ? HH - YT.bottom - BAR : H - BAR, topY = yt ? YT.top : PAD, limit = barY - 36, b1, b2 = { h: 0 };
    function at(h, v) { var hi = limit - h; if (hi < topY) { res.overflow = true; hi = topY; } return Math.round(topY + (hi - topY) * v); }
    var hookTop, kernTop, GAP = 22;
    if (joined) { // gemeinsam: eine Gruppe, eine Position
      var gh = chosen.h + (kd.text ? GAP + kf.h : 0); hookTop = at(gh, o.v); kernTop = hookTop + chosen.h + GAP;
    } else { // getrennt (Standard): Hook oben, Kernsatz unten, beide frei verschiebbar
      var hv = t.hvpos != null ? +t.hvpos : 0, kv = t.kvpos != null ? +t.kvpos : 1;
      hookTop = at(chosen.h, Math.max(0, Math.min(1, hv))); kernTop = at(kf.h, Math.max(0, Math.min(1, kv)));
      if (kd.text && kernTop < hookTop + chosen.h + 8 && hookTop < kernTop + kf.h + 8) res.overflow = true; // Kästen überlappen
    }
    b1 = drawBox(ctx, chosen.a, PAD, hookTop, chosen.s, 1.1, o.c[0], o.c[1], false, o.right);
    if (chosen.c.length) b2 = drawBox(ctx, chosen.c, PAD, hookTop + b1.h, chosen.s, 1.1, o.c[1], o.c[0], false, o.right);
    if (kd.text) drawBox(ctx, kf.lines, PAD, kernTop, kf.size, 1.2, o.c[0], o.c[1], kd.dot, o.right, 500);
    brandBar(ctx, barY, !yt);
    return res;
  }

  /* ---------- Folie 2 ---------- */
  function facts(ctx, t, ev, yt) {
    var res = { overflow: false }, HH = yt ? YT.H : H, T0 = yt ? YT.top : 56, DY = yt ? YT.H - YT.bottom - 40 - 1262 : 0;
    var hell = t.theme === 'hell';
    var bg = hell ? LT : DK, ink = hell ? DK : LT, muted = hell ? '#6d6b66' : '#a9a69f', rule = hell ? '#c9c6bd' : '#4a4a48';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, HH);
    var maxW = RX - PAD;

    // Titel in Versalien, abschließender Punkt als Orange-Quadrat
    var hd0 = dotOf(up(String(t.head2 || '').split('|').join(' '))), htxt = hd0.text;
    var hd = fit(ctx, htxt, function (s) { return AR(s); }, range(88, 44, 4), maxW, 3, 330, 1.06); if (hd.over) res.overflow = true;
    ctx.font = AR(hd.size);
    drawLines(ctx, hd.lines, PAD, T0, hd.size, hd.lh, ink);
    if (hd.lines.length) {
      var sq = 0.2 * hd.size, lb = T0 + hd.size * 0.86 + (hd.lines.length - 1) * hd.size * hd.lh;
      square(ctx, PAD + ctx.measureText(hd.lines[hd.lines.length - 1]).width + 0.08 * hd.size, lb - sq, sq);
    }
    var yTop = T0 + hd.h + 34;

    // Untertitel
    if (t.sub) {
      var sb = fit(ctx, t.sub, function (s) { return AR(s, 500); }, range(34, 26, 2), maxW, 2, 100, 1.25);
      ctx.font = AR(sb.size, 500); drawLines(ctx, sb.lines, PAD, yTop - 6, sb.size, 1.25, muted); yTop += sb.h + 8;
    }

    // Einordnung + Quelle unten (autoskaliert)
    var blk = { h: 0 }, ein = ev && ev.einordnung ? ev.einordnung : '', qu = ev && ev.quelle ? ev.quelle : '';
    if (ein || qu) {
      var scales = [1, 0.92, 0.85, 0.78, 0.72];
      for (var i = 0; i < scales.length; i++) {
        var sc = scales[i], eS = Math.round(36 * sc), qS = Math.round(27 * sc), lS = Math.round(34 * sc);
        ctx.font = AR(eS, 500); var el = ein ? wrap(ctx, ein, maxW) : [];
        ctx.font = AR(qS, 400); var ql = qu ? wrap(ctx, 'Quelle: ' + qu, maxW) : [];
        var hh = (ein ? lS * 1.3 + el.length * eS * 1.32 + 18 : 0) + (qu ? ql.length * qS * 1.34 : 0);
        blk = { h: hh, eS: eS, qS: qS, lS: lS, el: el, ql: ql };
        if (hh <= (yt ? 380 : 420)) break;
        if (i === scales.length - 1) res.overflow = true;
      }
    }
    var blockTop = 1226 + DY - blk.h;
    var areaTop = yTop, areaBot = (ein || qu) ? blockTop - 44 : 1210 + DY;

    // Körper
    var rows = t.rows || [], fa = (t.facts || []).filter(Boolean), n;
    if (t.mode === 'bars' && rows.length) {
      n = rows.length; var rowH = Math.min(100, (areaBot - areaTop) / n);
      if (rowH < (yt ? 48 : 70)) res.overflow = true;
      var ls = 36; ctx.font = AR(ls, 700); var lw = 0; rows.forEach(function (r) { lw = Math.max(lw, ctx.measureText(up(r[0])).width); });
      while (lw > 400 && ls > 26) { ls -= 2; ctx.font = AR(ls, 700); lw = 0; rows.forEach(function (r) { lw = Math.max(lw, ctx.measureText(up(r[0])).width); }); }
      var bx = PAD + lw + 28, maxV = 0; rows.forEach(function (r) { maxV = Math.max(maxV, r[1]); });
      var vs = Math.min(52, Math.round(rowH * 0.54)); ctx.font = AR(vs);
      var vw = 0; rows.forEach(function (r) { vw = Math.max(vw, ctx.measureText(up(r[2] || String(r[1]))).width); });
      var barMax = RX - vw - 16 - bx;
      rows.forEach(function (r, i) {
        var y = areaTop + i * rowH, bh = Math.round(rowH * 0.6);
        ctx.font = AR(ls, 700); drawLines(ctx, [up(r[0])], PAD, y + (rowH - ls) / 2 - 4, ls, 1, ink);
        var bw = Math.max(8, Math.round(barMax * r[1] / maxV));
        ctx.fillStyle = ink; ctx.fillRect(bx, y + (rowH - bh) / 2, bw, bh);
        ctx.font = AR(vs); drawLines(ctx, [up(r[2] || String(r[1]))], bx + bw + 16, y + (rowH - vs) / 2 - 2, vs, 1, ink);
      });
    } else if (t.mode === 'items' && rows.length) {
      n = rows.length; var rH = Math.min(200, (areaBot - areaTop) / n);
      var bigS = Math.min(64, Math.round(rH * 0.38)), smS = Math.min(38, Math.round(rH * 0.23));
      if (rH < (yt ? 72 : 90)) res.overflow = true;
      rows.forEach(function (r, i) {
        var y = areaTop + i * rH;
        ctx.font = AR(bigS); drawLines(ctx, [up(r[0])], PAD, y + 6, bigS, 1, ink);
        ctx.font = AR(smS, 500); var sl = wrap(ctx, r[1], maxW); drawLines(ctx, sl.slice(0, 1), PAD, y + 6 + bigS * 1.1, smS, 1.2, muted);
        if (sl.length > 1) res.overflow = true;
        if (i < n - 1) { ctx.fillStyle = rule; ctx.fillRect(PAD, y + rH - 8, maxW, 2); }
      });
    } else if (fa.length) {
      var best = null, sizes = range(48, 26, 2);
      for (var q = 0; q < sizes.length; q++) {
        var s = sizes[q]; ctx.font = AR(s, 500); var tot = 0, ls2 = [];
        fa.forEach(function (f) { var l = wrap(ctx, f, maxW - 46); ls2.push(l); tot += l.length * s * 1.3; });
        tot += (fa.length - 1) * s * 0.6;
        best = { s: s, ls: ls2, tot: tot };
        if (tot <= areaBot - areaTop) break;
        if (q === sizes.length - 1) res.overflow = true;
      }
      var yy = areaTop;
      best.ls.forEach(function (l) {
        square(ctx, PAD, yy + best.s * 0.42, 20);
        ctx.font = AR(best.s, 500); drawLines(ctx, l, PAD + 46, yy, best.s, 1.3, ink);
        yy += l.length * best.s * 1.3 + best.s * 0.6;
      });
    }

    // Einordnung / Quelle
    if (ein || qu) {
      ctx.fillStyle = rule; ctx.fillRect(PAD, blockTop - 26, maxW, 2);
      var y2 = blockTop;
      if (ein) {
        square(ctx, PAD, y2 + blk.lS * 0.22, Math.round(blk.lS * 0.5));
        ctx.font = AR(blk.lS); drawLines(ctx, ['EINORDNUNG'], PAD + Math.round(blk.lS * 0.5) + 14, y2, blk.lS, 1, ink); y2 += blk.lS * 1.3;
        ctx.font = AR(blk.eS, 500); drawLines(ctx, blk.el, PAD, y2, blk.eS, 1.32, ink); y2 += blk.el.length * blk.eS * 1.32 + 18;
      }
      if (qu) { ctx.font = AR(blk.qS, 400); drawLines(ctx, blk.ql, PAD, y2, blk.qS, 1.34, muted); }
    }
    drawWordmark(ctx, PAD, 1262 + DY, 40, !hell);
    return res;
  }

  /* ---------- Spruch-Bild (Feed 1080 x 1350 oder Story 1080 x 1920) ---------- */
  function spruch(ctx, t, img, off, fmt) {
    var o = opts(t, t && t.pos === 'oben' ? 0 : 1), k = o.k, story = fmt === 'story' || fmt === 'yt', yt = fmt === 'yt', HH = story ? 1920 : H, res = { overflow: false };
    ctx.fillStyle = DK; ctx.fillRect(0, 0, W, HH);
    if (img && img.naturalWidth) {
      var sc = Math.max(W / img.naturalWidth, HH / img.naturalHeight), iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
      var x = -(iw - W) / 2, y = -(ih - HH) * Math.max(0, Math.min(1, off == null ? 0.2 : off));
      ctx.drawImage(img, x, y, iw, ih);
      if (o.bw) gray(ctx, W, HH);
    }
    var boxW = RX - PAD;
    // Story: Foto vollflächig, kompakte Leiste innerhalb der unteren Safe Zone (340 px frei), das Foto läuft darunter weiter
    var barY = yt ? HH - YT.bottom - BAR : story ? HH - STORY_BOTTOM - BAR : HH - BAR, safeTop = yt ? YT.top : story ? STORY_TOP : PAD;
    var d = dotOf(up(t.text || t.hook || '')), text = d.text;
    var sent = text.split(/(?<=[.!?])\s+/).filter(Boolean), ink = sent.length > 1 ? sent.slice(0, -1).join(' ') : text, acc = sent.length > 1 ? sent[sent.length - 1] : '';
    var maxH = yt ? 780 : story ? 900 : 640, chosen = null, sizes = srange(96, 44, 4, k);
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i], pp = boxPad(s), mw = boxW - 2 * pp.px - (acc ? 0 : (d.dot ? 0.28 * s : 0)); ctx.font = AR(s);
      var a = balWrap(ctx, ink, mw), c = acc ? balWrap(ctx, acc, boxW - 2 * pp.px - (d.dot ? 0.28 * s : 0)) : [], n = a.length + c.length;
      var h = boxHeight(s, a.length, 1.1) + (c.length ? boxHeight(s, c.length, 1.1) : 0);
      chosen = { s: s, a: a, c: c, h: h, over: !(n <= 8 && h <= maxH && maxLineW(ctx, a) <= mw + .5) };
      if (!chosen.over) break;
    }
    if (chosen.over) res.overflow = true;
    var lo = safeTop, hi = barY - 36 - chosen.h;
    if (hi < lo) { res.overflow = true; hi = lo; }
    var top = Math.round(lo + (hi - lo) * o.v);
    var b1 = drawBox(ctx, chosen.a, PAD, top, chosen.s, 1.1, o.c[0], o.c[1], !acc && d.dot, o.right);
    if (chosen.c.length) drawBox(ctx, chosen.c, PAD, top + b1.h, chosen.s, 1.1, o.c[1], o.c[0], d.dot, o.right);
    brandBar(ctx, barY, false, 0);
    return res;
  }

  // Prüfung vor dem Export: Platzhalter blockieren, fehlende oder unvollständige Quelle melden
  var PLATZ = /\[[^\]]*\]|\b(tbd|todo|xxx+|platzhalter|lorem|quelle folgt|hier fehlt)\b/i; // Auslassungspunkte und ?? sind erlaubte Stilmittel
  var PLATZ_QUELLE = /beispiel|muster|dummy|platzhalter|test(studie|quelle)/i;
  function check(t, ev) {
    var block = [], warn = [], hasFacts2 = t && ((t.facts || []).filter(Boolean).length || (t.rows || []).length);
    var fields = { 'Hook': t.hook, 'Kernsatz': t.kern, 'Titel Folie 2': t.head2, 'Untertitel': t.sub, 'Einordnung': ev && ev.einordnung, 'Quelle': ev && ev.quelle };
    Object.keys(fields).forEach(function (n) { if (fields[n] && PLATZ.test(fields[n])) block.push(n + ' enthält einen Platzhalter'); });
    (t.facts || []).forEach(function (f, i) { if (f && PLATZ.test(f)) block.push('Fakt ' + (i + 1) + ' enthält einen Platzhalter'); });
    if (ev && ev.quelle && PLATZ_QUELLE.test(ev.quelle)) block.push('Quelle ist ein Platzhalter (' + ev.quelle + ')');
    if (hasFacts2) {
      if (!ev || !ev.quelle) block.push('Folie 2 hat keine Quelle');
      else if (!/(19|20)\d\d/.test(ev.quelle)) warn.push('Quelle ohne Jahr: ' + ev.quelle);
      if (!ev || !ev.einordnung) warn.push('Folie 2 hat keine Einordnung');
    }
    return { block: block, warn: warn };
  }

  function parseEvidence(s) {
    var o = { einordnung: '', quelle: '' };
    String(s || '').split(/\n+/).forEach(function (l) {
      var m = l.match(/^\s*Einordnung:\s*(.*)$/i); if (m) { o.einordnung = m[1].trim(); return; }
      m = l.match(/^\s*Quelle:\s*(.*)$/i); if (m) { o.quelle = m[1].trim(); }
    });
    return o;
  }

  var fontPromise = null;
  function ready(wordmark) {
    if (!fontPromise) {
      var d = document.fonts; if (!d || !d.load) { fontPromise = Promise.resolve(); }
      else fontPromise = Promise.all([d.load('800 100px Archivo', 'AÄ0'), d.load('500 40px Archivo', 'aä0'), d.load('700 40px Archivo', 'aä0'), d.load('400 40px Archivo', 'aä0')]).then(function () { return d.ready; });
    }
    return Promise.all([fontPromise, loadWordmark(wordmark)]);
  }

  window.JogaTile = {
    W: W, H: H, YT: YT, up: up, check: check, parseEvidence: parseEvidence, ready: ready,
    render: function (canvas, slide, tile, img, off, ev, fmt) {
      var yt = fmt === 'yt', ch = yt || (slide === 'spruch' && fmt === 'story') ? 1920 : H;
      canvas.width = W; canvas.height = ch; var ctx = canvas.getContext('2d');
      RX = yt ? W - YT.right : W - PAD;
      if (slide === 'spruch') return spruch(ctx, tile, img, off, fmt);
      return slide === 1 ? cover(ctx, tile, img, off, yt) : facts(ctx, tile, ev, yt);
    },
    toBlob: function (canvas) { return new Promise(function (res) { canvas.toBlob(res, 'image/png'); }); }
  };
})();
