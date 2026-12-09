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
