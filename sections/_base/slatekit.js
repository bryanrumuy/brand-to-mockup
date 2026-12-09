/*
 * SlateKit — draws natural slate courses as SVG strings.
 * Shared by the server (Node `require`) and the browser (`window.SlateKit`), so every
 * slate on the page — hero, house illustration, contact, footer — is the same material.
 * Slates are taller than wide, lap over the course below, have a visible butt thickness,
 * a cast shadow, uneven butts, the odd chipped corner and a fine stone texture.
 */
(function (root) {
  'use strict';

  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function toRgb(hex) {
    var h = String(hex).trim().replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  }

  function mix(hex, target, t) {
    var a = toRgb(hex);
    var b = toRgb(target);
    return '#' + a.map(function (v, i) {
      var c = Math.round(v + (b[i] - v) * t);
      return (c < 16 ? '0' : '') + c.toString(16);
    }).join('');
  }

  function vary(hex, r, spread) {
    var t = (r() - 0.5) * spread;
    return t > 0 ? mix(hex, '#ffffff', t) : mix(hex, '#000000', -t);
  }

  function f(n) { return Math.round(n * 10) / 10; }

  /**
   * Lay out courses of random-width slates.
   * o: { x0, y0, width, height, h, ratio:[min,max], seed, colors:{blue,plum,green}, weights:[a,b], spread }
   */
  function layout(o) {
    var r = rng(o.seed || 1);
    var ratio = o.ratio || [0.62, 0.82];
    var weights = o.weights || [0.64, 0.85];
    var x0 = o.x0 || 0;
    var y0 = o.y0 == null ? -o.h * 0.35 : o.y0;
    var rows = [];
    var count = Math.ceil((o.height - y0) / o.h) + 1;
    for (var i = 0; i < count; i += 1) {
      var y = y0 + i * o.h + (r() - 0.5) * 1.2;
      var x = x0 - r() * o.h * ratio[1];
      var row = [];
      while (x < x0 + o.width) {
        var w = o.h * (ratio[0] + r() * (ratio[1] - ratio[0]));
        var tone = r();
        var family = tone < weights[0] ? 'blue' : tone < weights[1] ? 'plum' : 'green';
        row.push({
          x: x, y: y, w: w, h: o.h, row: i,
          color: vary(o.colors[family], r, o.spread == null ? 0.2 : o.spread),
          rot: (r() - 0.5) * 1.4,
          seed: Math.floor(r() * 1e9),
        });
        x += w;
      }
      rows.push(row);
    }
    return rows;
  }

  /** Outline: hidden head under the course above, uneven butt, the odd chipped corner. */
  function slatePath(s, headroom, inset) {
    var r = rng(s.seed);
    var top = s.y - headroom;
    var l = s.x + inset;
    var rt = s.x + s.w - inset;
    var b = s.y + s.h;
    var chipL = r() < 0.12 ? 2 + r() * (s.w * 0.12) : 0;
    var chipR = r() < 0.12 ? 2 + r() * (s.w * 0.12) : 0;
    var pts = [[l, top], [rt, top], [rt, b - chipR]];
    if (chipR) pts.push([rt - chipR * 0.8, b + (r() - 0.5)]);
    pts.push([l + (rt - l) * 0.66 + (r() - 0.5) * 2, b + (r() - 0.5) * 2.4]);
    pts.push([l + (rt - l) * 0.33 + (r() - 0.5) * 2, b + (r() - 0.5) * 2.4]);
    if (chipL) pts.push([l + chipL * 0.8, b + (r() - 0.5)]);
    pts.push([l, b - chipL]);
    return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + 'Z';
  }

  /** One slate: dark butt/edge (also fills the joints) under the face. */
  function slate(s, o) {
    var thick = o.thick || 3;
    var face = slatePath(s, o.headroom == null ? s.h * 0.6 : o.headroom, 1);
    var edge = slatePath({ x: s.x - 1, y: s.y, w: s.w + 2, h: s.h, seed: s.seed }, o.headroom == null ? s.h * 0.6 : o.headroom, 0);
    var cx = f(s.x + s.w / 2);
    var rot = s.rot ? ' transform="rotate(' + f(s.rot) + ' ' + cx + ' ' + f(s.y) + ')"' : '';
    // The lap shade: the course above throws a soft shadow over the head of this slate.
    var lap = o.prefix ? '<path d="' + face + '" fill="url(#' + o.prefix + '-lap)"/>' : '';
    return '<g' + rot + '><path d="' + edge + '" transform="translate(0 ' + thick + ')" fill="' + mix(s.color, '#000000', 0.5) + '"/>' +
      '<path d="' + face + '" fill="' + s.color + '"/>' + lap + '</g>';
  }

  /**
   * Filters for one SVG. Ids are prefixed so several SVGs can share a page.
   * shadow: hex for cast shadows. seed: texture seed.
   */
  function defs(p, shadow, seed, scale) {
    var k = scale || 1;
    return '<defs>' +
      '<linearGradient id="' + p + '-lap" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0.37" stop-color="' + shadow + '" stop-opacity="0.42"/>' +
      '<stop offset="0.6" stop-color="' + shadow + '" stop-opacity="0"/>' +
      '<stop offset="0.93" stop-color="#ffffff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#ffffff" stop-opacity="0.1"/></linearGradient>' +
      '<filter id="' + p + '-shadow" x="-5%" y="-30%" width="110%" height="180%">' +
      '<feDropShadow dx="0" dy="' + f(3 * k) + '" stdDeviation="' + f(2.2 * k) + '" flood-color="' + shadow + '" flood-opacity="0.5"/></filter>' +
      '<filter id="' + p + '-lift" x="-50%" y="-50%" width="200%" height="220%">' +
      '<feDropShadow dx="2" dy="10" stdDeviation="7" flood-color="' + shadow + '" flood-opacity="0.45"/></filter>' +
      '<filter id="' + p + '-stone" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + f(0.6 / k * 100) / 100 + '" numOctaves="3" seed="' + seed + '" result="n"/>' +
      '<feDiffuseLighting in="n" surfaceScale="1.6" lighting-color="#ffffff" result="lit"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>' +
      '<feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="0" k2="1" k3="0.14" k4="-0.09" result="tex"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="2" seed="' + (seed + 9) + '" result="w"/>' +
      '<feColorMatrix in="w" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.8 0 0 0 -0.3" result="weather"/>' +
      '<feMerge result="m"><feMergeNode in="tex"/><feMergeNode in="weather"/></feMerge>' +
      '<feComposite in="m" in2="SourceAlpha" operator="in"/></filter>' +
      '</defs>';
  }

  /**
   * Render courses bottom-up so each course laps over the one below.
   * o: { prefix, thick, skip(s) -> bool, extra(s) -> string|null (custom drawing for a slate) }
   */
  function courses(rows, o) {
    var out = ['<g filter="url(#' + o.prefix + '-stone)">'];
    for (var i = rows.length - 1; i >= 0; i -= 1) {
      out.push('<g filter="url(#' + o.prefix + '-shadow)">');
      for (var j = 0; j < rows[i].length; j += 1) {
        var s = rows[i][j];
        var custom = o.extra ? o.extra(s) : null;
        if (custom !== null && custom !== undefined) { out.push(custom); continue; }
        if (o.skip && o.skip(s)) continue;
        out.push(slate(s, o));
      }
      out.push('</g>');
    }
    out.push('</g>');
    return out.join('');
  }

  /** A cracked copper slate (the brand's repair marker). */
  function copperSlate(s, colors, o) {
    var tuck = (o && o.tuck) || 0;
    var body = { x: s.x, y: s.y + tuck, w: s.w, h: s.h - tuck, seed: s.seed };
    var face = slatePath(body, 0, 1);
    var cx = s.x + s.w * 0.34;
    var y = s.y + tuck;
    var hh = s.h - tuck;
    var crack = 'M' + f(cx) + ' ' + f(y + 2) + 'L' + f(cx + s.w * 0.16) + ' ' + f(y + hh * 0.3) +
      'L' + f(cx + s.w * 0.05) + ' ' + f(y + hh * 0.5) + 'L' + f(cx + s.w * 0.26) + ' ' + f(y + hh * 0.76) +
      'L' + f(cx + s.w * 0.2) + ' ' + f(y + hh + 1);
    return '<path d="' + face + '" transform="translate(0 ' + ((o && o.thick) || 3) + ')" fill="' + colors.copperDark + '"/>' +
      '<path d="' + face + '" fill="' + colors.copper + '"/>' +
      '<rect x="' + f(s.x + 1) + '" y="' + f(y) + '" width="' + f(s.w - 2) + '" height="' + f(hh * 0.1) + '" fill="' + colors.shadow + '" opacity="0.3"/>' +
      '<path d="' + crack + '" fill="none" stroke="' + colors.copperDark + '" stroke-width="' + f(Math.max(1.2, s.w / 26)) + '" stroke-linejoin="bevel"/>';
  }

  var SlateKit = { rng: rng, mix: mix, vary: vary, f: f, layout: layout, slatePath: slatePath, slate: slate, defs: defs, courses: courses, copperSlate: copperSlate };
  if (typeof module !== 'undefined' && module.exports) module.exports = SlateKit;
  else root.SlateKit = SlateKit;
})(typeof window !== 'undefined' ? window : this);
