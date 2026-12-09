'use strict';

/**
 * Server-side drawing parts built on SlateKit: fieldstone, 6/6 sash windows, copper
 * gutters and downspouts, slate bands. Every colour comes from the brief's tokens.
 * Each SVG passes its own id prefix so filters and clip paths never collide.
 */
const K = require('./slatekit');

const { f } = K;

/** Colours used by the drawings, read from tokens.brand and tokens.color. */
function palette(brief) {
  const b = brief.tokens.brand;
  const c = brief.tokens.color;
  return {
    blue: b.slateBlue, plum: b.slatePlum, green: b.slateGreen,
    copper: b.copper, copperDark: b.copperDark, patina: b.patina, felt: b.felt, shadow: b.shadow, batten: b.batten,
    stone: [b.stoneLight, b.stoneMid, b.stoneWarm, b.stoneDark], stoneLight: b.stoneLight,
    mortar: b.mortar, trim: b.trim, glass: b.glass, wood: b.wood, woodDark: b.woodDark,
    siding: b.siding, sidingLine: b.sidingLine, asphalt: b.asphalt, asphaltLight: b.asphaltLight, door: b.door,
    ink: c.ink, inkMuted: c.inkMuted, bg: c.bg, surface: c.surface, line: c.line, paper: b.paper,
  };
}

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${extra}/>`;
const poly = (pts, fill, extra = '') => `<path d="M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z" fill="${fill}"${extra}/>`;

/** Shared defs: SlateKit filters plus the eave shadow gradient. */
function defs(prefix, col, seed, scale) {
  return K.defs(prefix, col.shadow, seed, scale).replace('</defs>',
    `<linearGradient id="${prefix}-eave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col.shadow}" stop-opacity="0.34"/><stop offset="1" stop-color="${col.shadow}" stop-opacity="0"/></linearGradient></defs>`);
}

/** Random fieldstone laid in rough courses, clipped to its box. */
function stoneWall(o, col) {
  const r = K.rng(o.seed);
  const out = [rect(o.x, o.y, o.w, o.h, col.mortar)];
  const scale = o.scale || 1;
  let y = o.y - r() * 6;
  while (y < o.y + o.h) {
    const ch = (13 + r() * 13) * scale;
    let x = o.x - r() * 30 * scale;
    while (x < o.x + o.w) {
      const sw = ch * (1.2 + r() * 1.9);
      const g = 1.7 * scale;
      const x1 = x + g;
      const x2 = x + sw - g;
      const y1 = y + g + (r() - 0.5) * 2;
      const y2 = y + ch - g + (r() - 0.5) * 2;
      const pts = [
        [x1 + r() * 4 * scale, y1], [x2 - r() * 4 * scale, y1 + (r() - 0.5) * 2],
        [x2, (y1 + y2) / 2 + (r() - 0.5) * 4], [x2 - r() * 4 * scale, y2],
        [x1 + r() * 4 * scale, y2 + (r() - 0.5) * 2], [x1, (y1 + y2) / 2 + (r() - 0.5) * 4],
      ];
      out.push(poly(pts, K.vary(col.stone[Math.floor(r() * col.stone.length)], r, 0.2)));
      x += sw;
    }
    y += ch;
  }
  return `<clipPath id="${o.id}"><rect x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}"/></clipPath><g clip-path="url(#${o.id})">${out.join('')}</g>`;
}

/** Dressed corner stones (quoins), alternating long and short. */
function quoins(o, col) {
  const r = K.rng(o.seed);
  const out = [];
  let y = o.y;
  let long = true;
  while (y < o.y + o.h - 4) {
    const h = Math.min(o.course, o.y + o.h - y);
    const w = long ? o.long : o.short;
    const x = o.side === 'left' ? o.x : o.x - w;
    out.push(rect(x + 1, y + 1, w - 2, h - 2, K.vary(col.stoneLight, r, 0.12)));
    y += h;
    long = !long;
  }
  return out.join('');
}

/** A 6/6 double-hung sash window with stone lintel and sill. */
function sash(x, y, w, h, col, o = {}) {
  const fw = w * 0.1;
  const gx = x + fw;
  const gy = y + fw;
  const gw = w - fw * 2;
  const gh = h - fw * 2;
  const m = Math.max(1.4, fw * 0.36);
  const out = [];
  if (o.shutters) {
    const sw = w * 0.42;
    [x - sw - 3, x + w + 3].forEach((sx) => {
      out.push(rect(sx, y, sw, h, col.door));
      out.push(rect(sx + sw * 0.18, y + h * 0.06, sw * 0.64, h * 0.4, K.mix(col.door, '#000000', 0.25)));
      out.push(rect(sx + sw * 0.18, y + h * 0.54, sw * 0.64, h * 0.4, K.mix(col.door, '#000000', 0.25)));
    });
  }
  out.push(rect(x - w * 0.12, y - h * 0.13, w * 1.24, h * 0.13, K.mix(col.stoneLight, '#000000', 0.08)));
  out.push(rect(x, y, w, h, col.trim));
  out.push(rect(gx, gy, gw, gh, col.glass));
  out.push(poly([[gx, gy + gh * 0.5], [gx + gw * 0.55, gy], [gx + gw * 0.8, gy], [gx, gy + gh * 0.8]], '#ffffff', ' opacity="0.07"'));
  [1, 2].forEach((k) => out.push(rect(gx + (gw * k) / 3 - m / 2, gy, m, gh, col.trim)));
  [0.25, 0.75].forEach((k) => out.push(rect(gx, gy + gh * k - m / 2, gw, m, col.trim)));
  out.push(rect(gx, gy + gh / 2 - m, gw, m * 2, col.trim));
  out.push(rect(x - w * 0.1, y + h, w * 1.2, h * 0.07, col.stoneLight));
  out.push(rect(x - w * 0.1, y + h + h * 0.07, w * 1.2, h * 0.025, col.shadow, ' opacity="0.25"'));
  return out.join('');
}

/** Front view of a half-round copper gutter with hangers and end caps. */
function gutter(o, col) {
  const { x1, x2, y, d } = o;
  const w = x2 - x1;
  const out = [
    rect(x1, y, w, d, o.fill || col.copper),
    rect(x1, y + d * 0.2, w, d * 0.24, K.mix(o.fill || col.copper, '#ffffff', 0.26)),
    rect(x1, y + d * 0.62, w, d * 0.38, o.dark || col.copperDark, ' opacity="0.5"'),
    rect(x1, y, w, d * 0.16, K.mix(o.fill || col.copper, '#ffffff', 0.42)),
    rect(x1 - 1.5, y, 3, d, o.dark || col.copperDark),
    rect(x2 - 1.5, y, 3, d, o.dark || col.copperDark),
  ];
  const step = o.step || 60;
  for (let x = x1 + step * 0.5; x < x2 - 4; x += step) {
    out.push(rect(x, y - d * 0.4, Math.max(2, d * 0.16), d * 0.86, o.dark || col.copperDark));
  }
  if (o.patina) {
    const r = K.rng(o.seed || 3);
    for (let i = 0; i < w / 90; i += 1) {
      const px = x1 + r() * w;
      out.push(rect(px, y + d * 0.55, 2 + r() * 3, d * (0.4 + r() * 1.4), col.patina, ' opacity="0.55"'));
    }
  }
  return out.join('');
}

/** A downspout with an outlet, straps and an elbow at the foot. */
function downspout(o, col) {
  const { x, y1, y2, w } = o;
  const out = [
    rect(x - w * 0.15, y1 - w * 0.2, w * 1.3, w * 0.5, col.copperDark),
    rect(x, y1, w, y2 - y1, col.copper),
    rect(x + w * 0.14, y1, w * 0.22, y2 - y1, K.mix(col.copper, '#ffffff', 0.28)),
    rect(x + w * 0.72, y1, w * 0.28, y2 - y1, col.copperDark, ' opacity="0.5"'),
  ];
  for (let y = y1 + (o.strap || 110) * 0.6; y < y2 - w; y += o.strap || 110) {
    out.push(rect(x - w * 0.2, y, w * 1.4, w * 0.3, col.copperDark));
  }
  if (o.elbow) {
    const dir = o.elbow;
    const dx = dir * w * 0.9;
    out.push(poly([[x, y2], [x + w, y2], [x + w + dx, y2 + w * 0.9], [x + dx, y2 + w * 0.9]], col.copper));
    out.push(rect(x + dx - w * 0.1, y2 + w * 0.9, w * 1.2, w * 0.25, col.copperDark));
  }
  return out.join('');
}

/**
 * A band of slate courses for wide decorative strips (contact, footer, report fallbacks).
 * o: { prefix, width, height, h, seed, y0, skip(s), extra(s), thick, scale }
 */
function slateBand(o, col) {
  const rows = K.layout({ x0: o.x0 || 0, y0: o.y0, width: o.width, height: o.height, h: o.h, seed: o.seed, colors: col });
  return { rows, svg: K.courses(o.mapRows ? o.mapRows(rows) : rows, { prefix: o.prefix, thick: o.thick || 3, skip: o.skip, extra: o.extra }) };
}

module.exports = { K, f, palette, rect, poly, defs, stoneWall, quoins, sash, gutter, downspout, slateBand };
