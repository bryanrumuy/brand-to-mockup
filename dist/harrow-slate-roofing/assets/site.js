/* Shared behaviour: mobile menu, demo forms, reveal on scroll, disclosure rows. No network calls. */
(function () {
  'use strict';

  // Mobile menu
  document.querySelectorAll('[data-menu-toggle]').forEach(function (button) {
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;
    var labelOpen = button.getAttribute('data-label-open');
    var labelClose = button.getAttribute('data-label-close');
    var text = button.querySelector('[data-menu-label]');

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      panel.toggleAttribute('data-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      if (text) text.textContent = open ? labelClose : labelOpen;
      if (open) {
        var first = panel.querySelector('a, button');
        if (first) first.focus();
      }
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });
    panel.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (mq) {
      if (mq.matches) setOpen(false);
    });
  });

  // Demo forms: never submit, always explain.
  document.querySelectorAll('form[data-demo-form]').forEach(function (form) {
    var result = form.querySelector('[data-form-result]');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (result) {
        result.hidden = false;
        result.focus();
      }
    });
  });

  // Reveal on scroll
  var items = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }
})();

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

/* hero/slate-field — draws the slate roof around the hero copy and runs the cracked slate. Needs SlateKit. */
(function () {
  'use strict';

  var hero = document.querySelector('.hero-sf');
  if (!hero || !window.SlateKit) return;
  var K = window.SlateKit;
  var f = K.f;

  var roof = hero.querySelector('.hero-sf__roof');
  var content = hero.querySelector('[data-hole]');
  var slateBtn = hero.querySelector('.hero-sf__slate');
  var note = hero.querySelector('.hero-sf__note');
  var hint = hero.querySelector('.hero-sf__hint');
  var closeBtn = note.querySelector('.hero-sf__note-close');
  var seed = Number(hero.getAttribute('data-seed')) || 7;
  var MIN_HIT = 44;
  var copper = null;
  var copy = null;

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function overlaps(a, b) { return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1; }
  function gap(a, b) {
    return Math.max(Math.max(b.x1 - a.x2, a.x1 - b.x2, 0), Math.max(b.y1 - a.y2, a.y1 - b.y2, 0));
  }

  function build() {
    closeNote(false);
    var W = hero.clientWidth;
    var H = hero.clientHeight;
    var mobile = W < 760;
    var h = mobile ? 40 : Math.max(48, Math.min(60, W / 24));
    var avgW = h * 0.72;
    var thick = mobile ? 2.4 : 3.2;
    var colors = {
      blue: token('--brand-slate-blue'),
      plum: token('--brand-slate-plum'),
      green: token('--brand-slate-green'),
      copper: token('--brand-copper'),
      copperDark: token('--brand-copper-dark'),
      patina: token('--brand-patina'),
      felt: token('--brand-felt'),
      shadow: token('--brand-shadow'),
      batten: token('--brand-batten'),
    };

    // The gap follows the copy box; the hint must be visible before measuring.
    hint.hidden = false;
    var hr = hero.getBoundingClientRect();
    var cr = content.getBoundingClientRect();
    copy = { x1: cr.left - hr.left, x2: cr.right - hr.left, y1: cr.top - hr.top, y2: cr.bottom - hr.top };
    var hole = { x1: copy.x1 - avgW * 0.5, x2: copy.x2 + avgW * 0.5, y1: copy.y1 - h * 0.55, y2: copy.y2 + h * 0.55 };

    var rows = K.layout({ width: W, height: H, h: h, seed: seed, colors: colors });
    var r = K.rng(seed + 101);
    rows.forEach(function (row) {
      var edge = {
        x1: hole.x1 - r() * avgW * (mobile ? 0.5 : 0.9),
        x2: hole.x2 + r() * avgW * (mobile ? 0.5 : 2.2),
        y1: hole.y1,
        y2: hole.y2,
      };
      row.forEach(function (s) {
        s.box = { x1: s.x, x2: s.x + s.w, y1: s.y + h * 0.15, y2: s.y + h * 0.85 };
        s.missing = overlaps(s.box, edge);
        if (!s.missing && gap(s.box, edge) < avgW * 0.8 && r() < 0.16) s.missing = true;
      });
    });
    var all = [].concat.apply([], rows);
    var at = function (i, x1, x2) {
      return (rows[i] || []).filter(function (o) { return o.x < x2 && o.x + o.w > x1; });
    };

    // Two slates above the gap have slipped down into it.
    all.filter(function (s) {
      var cx = s.x + s.w / 2;
      var below = at(s.row + 1, s.x + 3, s.x + s.w - 3);
      return !s.missing && s.box.y2 < hole.y1 + h * 0.3 && s.box.y2 > hole.y1 - h * 1.4 &&
        cx > copy.x1 + (copy.x2 - copy.x1) * 0.35 && cx < hole.x2 - avgW &&
        below.length && below.every(function (o) { return o.missing; });
    }).filter(function (s, i) { return i % 3 === 1; }).slice(0, 2).forEach(function (s, i) {
      s.slipped = i ? -7 : 9;
    });

    // The cracked slate sits in the open roof, clear of the gap, with intact courses around it.
    var target = mobile ? { x: W * 0.66, y: Math.min(H - h * 1.8, hole.y2 + h * 1.05) } : { x: W * 0.84, y: H * 0.5 };
    var best = null;
    all.forEach(function (s) {
      if (s.missing || s.slipped || s.row < 2 || s.box.y2 > H - h * 0.6) return;
      if (s.x < avgW || s.x + s.w > W - avgW) return;
      if (gap(s.box, hole) < avgW * (mobile ? 0.5 : 2)) return;
      var around = at(s.row - 1, s.x - 2, s.x + s.w + 2).concat(at(s.row + 1, s.x - 2, s.x + s.w + 2));
      if (around.some(function (o) { return o.missing || o.slipped; })) return;
      var d = Math.hypot(s.x + s.w / 2 - target.x, s.y + h / 2 - target.y);
      if (!best || d < best.d) best = { s: s, d: d };
    });
    copper = best ? best.s : null;

    // Battens show only near the slates at the rim of the gap, never behind the copy.
    var keepClear = { x1: copy.x1 - avgW * 0.2, x2: copy.x2 + avgW * 0.2, y1: copy.y1 - h * 0.15, y2: copy.y2 + h * 0.15 };
    var battens = [];
    rows.forEach(function (row) {
      var by = row[0].y + h * 0.2;
      var bh = mobile ? 2.5 : 3.5;
      row.forEach(function (s) {
        if (!s.missing) return;
        var seg = { x1: s.x - 1, x2: s.x + s.w + 1, y1: by, y2: by + bh };
        if (overlaps(seg, keepClear)) return;
        battens.push('<rect x="' + f(seg.x1) + '" y="' + f(by) + '" width="' + f(s.w + 2) + '" height="' + bh + '" fill="' + colors.batten + '"/>');
      });
    });

    var svg = '<svg class="sf-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" focusable="false">' +
      K.defs('sf', colors.shadow, seed, mobile ? 0.8 : 1) +
      '<g>' + battens.join('') + '</g>' +
      K.courses(rows, {
        prefix: 'sf',
        thick: thick,
        skip: function (s) { return s.missing; },
        extra: function (s) {
          if (s === copper) {
            // Socket under the cracked slate: dark felt and a corroded hook, seen when it lifts.
            var hx = s.x + s.w / 2;
            return '<path d="M' + f(s.x + 1) + ' ' + f(s.y + thick) + 'H' + f(s.x + s.w - 1) + 'V' + f(s.y + s.h) + 'H' + f(s.x + 1) + 'Z" fill="' + colors.felt + '"/>' +
              '<path d="M' + f(hx) + ' ' + f(s.y + s.h * 0.2) + 'V' + f(s.y + s.h - 6) + 'q0 4 4 4" fill="none" stroke="' + colors.patina + '" stroke-width="2.4" stroke-linecap="round"/>';
          }
          if (s.slipped && !s.missing) {
            var ox = s.x + (s.slipped > 0 ? 0 : s.w);
            return '<g transform="translate(0 ' + f(h * 0.4) + ') rotate(' + s.slipped + ' ' + f(ox) + ' ' + f(s.y) + ')">' + K.slate(s, { thick: thick, prefix: 'sf' }) + '</g>';
          }
          return null;
        },
      }) +
      (copper ? '<g class="sf-copper" filter="url(#sf-shadow)"><g class="sf-rattle">' + K.copperSlate(copper, colors, { tuck: thick + 2, thick: thick }) + '</g></g>' : '') +
      '</svg>';
    roof.innerHTML = svg;

    if (copper) {
      var bw = Math.max(MIN_HIT, copper.w);
      var bh2 = Math.max(MIN_HIT, copper.h);
      slateBtn.style.left = f(copper.x + copper.w / 2 - bw / 2) + 'px';
      slateBtn.style.top = f(copper.y + copper.h / 2 - bh2 / 2) + 'px';
      slateBtn.style.width = f(bw) + 'px';
      slateBtn.style.height = f(bh2) + 'px';
      slateBtn.hidden = false;
    } else {
      slateBtn.hidden = true;
      hint.hidden = true;
    }
    hero.removeAttribute('data-building');
  }

  // ---------- cracked slate + inspection note ----------
  function placeNote() {
    if (!copper) return;
    var W = hero.clientWidth;
    var H = hero.clientHeight;
    var m = 16;
    var nw = note.offsetWidth;
    var nh = note.offsetHeight;
    var left;
    var top;
    if (W < 760) {
      // Cover the copy block cleanly instead of cutting through the headline.
      left = (W - nw) / 2;
      top = Math.min(copper.y - nh - 18, copy.y1);
    } else {
      // Beside the slate: right if it fits, otherwise left. Never over the lifted slate.
      left = copper.x + copper.w + 28;
      if (left + nw > W - m) left = copper.x - nw - 28;
      top = copper.y + copper.h / 2 - nh / 2;
    }
    note.style.left = f(Math.max(m, left)) + 'px';
    note.style.top = f(Math.max(m, Math.min(top, H - nh - m))) + 'px';
  }

  function openNote() {
    hero.classList.add('is-open');
    slateBtn.setAttribute('aria-expanded', 'true');
    note.hidden = false;
    placeNote();
    note.focus();
  }

  function closeNote(returnFocus) {
    if (note.hidden) return;
    hero.classList.remove('is-open');
    slateBtn.setAttribute('aria-expanded', 'false');
    note.hidden = true;
    if (returnFocus) slateBtn.focus();
  }

  slateBtn.addEventListener('click', function () {
    if (note.hidden) openNote();
    else closeNote(true);
  });
  closeBtn.addEventListener('click', function () { closeNote(true); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !note.hidden) closeNote(true);
  });

  // ---------- lifecycle ----------
  var lastWidth = 0;
  var timer = null;
  function rebuildIfNeeded() {
    if (hero.clientWidth === lastWidth && roof.firstChild) return;
    lastWidth = hero.clientWidth;
    build();
  }
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    rebuildIfNeeded();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(rebuildIfNeeded, 120);
      }).observe(hero);
    }
  });
})();

/* services/house-section — keeps a point on the drawing and its entry in the list in step. */
(function () {
  'use strict';

  var root = document.querySelector('.svc-hs');
  if (!root) return;
  var els = root.querySelectorAll('[data-spot]');

  function setActive(spot) {
    els.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-spot') === spot); });
  }

  els.forEach(function (el) {
    var spot = el.getAttribute('data-spot');
    el.addEventListener('mouseenter', function () { setActive(spot); });
    el.addEventListener('focusin', function () { setActive(spot); });
  });

  // Desktop: the drawing stays put while the list scrolls, so follow the entry in view.
  var wide = window.matchMedia('(min-width: 1024px)');
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    if (!wide.matches) return;
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setActive(entry.target.getAttribute('data-spot'));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  root.querySelectorAll('.svc-hs__item').forEach(function (item) { io.observe(item); });
})();

/* proof/sample-report — lights up the step in the rail for the part of the report in view. */
(function () {
  'use strict';

  var root = document.querySelector('.proof-sr');
  if (!root || !('IntersectionObserver' in window)) return;
  var steps = root.querySelectorAll('[data-step]');
  var stages = root.querySelectorAll('[data-stage]');
  var wide = window.matchMedia('(min-width: 1024px)');

  function setActive(index) {
    steps.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-step') === index); });
    stages.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-stage') === index); });
  }

  // The part of the report crossing a line just above the middle of the screen is "current".
  var io = new IntersectionObserver(function (entries) {
    if (!wide.matches) return;
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setActive(entry.target.getAttribute('data-stage'));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  stages.forEach(function (stage) { io.observe(stage); });
  wide.addEventListener('change', function (mq) { if (!mq.matches) setActive(null); });
})();
