'use strict';

/**
 * services/house-section — a front elevation of a Pennsylvania fieldstone house with a
 * slate roof, cut open at one corner to show felt, sheathing and rafters. Five numbered
 * points on the drawing link to the five services listed beside it (below it on mobile).
 * The drawing is built here on the server with the same slate material as the hero.
 */
const R = require('../_base/roofparts');

const { K, f, rect, poly } = R;

// Full drawing is 1200 x 820; the viewBox crops to the drawn area.
const VB = { x: 36, y: 86, w: 1114, h: 704 };
const ROOF = { x1: 160, x2: 920, y1: 205, y2: 436 };
const WALL = { x1: 200, x2: 880, y1: 436, y2: 760 };
const GROUND = 760;
const SLATE_H = 30;
const RAFTER_BAND = 92;
const FELT_BAND = 44;

/** Slate roof with the cutaway; returns the svg plus where the copper slate and the leak are. */
function drawRoof(col) {
  const rows = K.layout({ x0: ROOF.x1, y0: ROOF.y1, width: ROOF.x2 - ROOF.x1, height: ROOF.y2, h: SLATE_H, seed: 23, colors: col });
  const r = K.rng(41);
  const cuts = [];
  rows.forEach((row, i) => {
    if (i < 1 || i > 6) return;
    const edge = 252 + (i - 1) * 24 + (r() - 0.5) * 12;
    const first = row.find((s) => s.x + s.w / 2 >= edge);
    row.forEach((s) => { if (s.x + s.w / 2 < edge) s.cut = true; });
    cuts.push({ i, y: row[0].y, e: first.x });
  });

  // The cracked copper slate: intact neighbours, mid-roof, clear of the chimney.
  let copper = null;
  rows.slice(3, 6).flat().forEach((s) => {
    if (s.cut || s.x < 470 || s.x > 640) return;
    const d = Math.hypot(s.x + s.w / 2 - 548, s.y - 290);
    if (!copper || d < copper.d) copper = { s, d };
  });
  copper.s.copper = true;

  const courses = K.courses(rows, {
    prefix: 'hs',
    thick: 2.6,
    skip: (s) => s.cut,
    extra: (s) => (s.copper ? K.copperSlate(s, col, { tuck: 0, thick: 2.6 }) : null),
  });

  const x0 = ROOF.x1 + 6;
  const layers = cuts.map(({ y, e }) => {
    const h = SLATE_H + 0.6;
    const raftEnd = e - RAFTER_BAND;
    const sheathStart = Math.max(x0, raftEnd);
    const feltStart = Math.max(x0, e - FELT_BAND);
    const out = [];
    if (raftEnd > x0) {
      out.push(rect(x0, y, raftEnd - x0, h, K.mix(col.felt, '#000000', 0.3)));
      for (let rx = x0 + 12; rx < raftEnd - 4; rx += 46) {
        const w = Math.min(13, raftEnd - rx);
        out.push(rect(rx, y, w, h, col.wood), rect(rx + w - 3, y, 3, h, col.woodDark));
      }
    }
    if (feltStart > sheathStart) {
      out.push(rect(sheathStart, y, feltStart - sheathStart, h, K.mix(col.wood, '#ffffff', 0.14)));
      out.push(rect(sheathStart, y + h * 0.5, feltStart - sheathStart, 1.4, col.woodDark, ' opacity="0.55"'));
      out.push(rect(sheathStart + (feltStart - sheathStart) * 0.6, y, 1.4, h * 0.5, col.woodDark, ' opacity="0.45"'));
    }
    out.push(rect(feltStart, y, e - feltStart, h, col.felt));
    out.push(rect(feltStart, y + h * 0.2, e - feltStart, 1.2, K.mix(col.felt, '#ffffff', 0.16)));
    out.push(rect(x0, y, e - x0, 5, col.shadow, ' opacity="0.35"'));
    out.push(rect(e - 2.5, y, 2.5, h, col.shadow, ' opacity="0.5"'));
    return out.join('');
  }).join('');

  // A leak: a dark stain on the sheathing with a drip trail down the rafter.
  const lc = cuts.find((c) => c.i === 4);
  const leak = { x: lc.e - (RAFTER_BAND + FELT_BAND) / 2, y: lc.y + SLATE_H * 0.5 };
  const water = K.mix(col.glass, '#ffffff', 0.45);
  const stain = `<ellipse cx="${f(leak.x)}" cy="${f(leak.y)}" rx="15" ry="9" fill="${col.woodDark}" opacity="0.55"/>` +
    rect(leak.x - 2, leak.y, 4, SLATE_H * 1.9, col.woodDark, ' opacity="0.35"') +
    `<path d="M${f(leak.x)} ${f(leak.y + SLATE_H * 2.1)}q-5 8 0 10q5 -2 0 -10Z" fill="${water}"/>`;

  return { svg: courses + layers + stain, copper: copper.s, leak, cuts };
}

/** Leader lines and labels for the cutaway layers (hidden on small screens). */
function drawLabels(labels, cuts, ink) {
  const at = (i) => cuts.find((c) => c.i === i);
  const mid = (c) => c.y + SLATE_H / 2;
  const points = [
    [at(1).e + 14, mid(at(1))],
    [at(2).e - FELT_BAND / 2, mid(at(2))],
    [at(3).e - FELT_BAND - 22, mid(at(3))],
    [ROOF.x1 + 24, mid(at(6))],
  ];
  return `<g class="svc-hs__labels">${labels.slice(0, 4).map((text, k) => {
    const ly = 236 + k * 50;
    const [px, py] = points[k];
    return `<path d="M146 ${ly - 6}H${f(ROOF.x1 - 12)}L${f(px)} ${f(py)}" fill="none" stroke="${ink}" stroke-width="1.2"/>` +
      `<circle cx="${f(px)}" cy="${f(py)}" r="3" fill="${ink}"/>` +
      `<text x="140" y="${ly}" text-anchor="end" fill="${ink}" class="svc-hs__label">${text}</text>`;
  }).join('')}</g>`;
}

function drawChimney(col) {
  const out = [
    poly([[818, 150], [856, 186], [856, 262], [818, 262]], col.shadow, ' opacity="0.18"'),
    R.stoneWall({ id: 'hs-chim', x: 742, y: 112, w: 76, h: 152, seed: 19, scale: 0.8 }, col),
    rect(733, 104, 94, 10, R.K.mix(col.stoneLight, '#000000', 0.12)),
    rect(738, 96, 84, 9, col.stoneLight),
    rect(736, 250, 88, 15, col.copper),
    rect(736, 250, 88, 3, R.K.mix(col.copper, '#ffffff', 0.35)),
  ];
  for (let k = 0; k < 5; k += 1) {
    const y = 236 - k * 24;
    out.push(rect(735, y, 8, 18, col.copper), rect(817, y, 8, 18, col.copper));
    out.push(rect(735, y, 8, 2.5, col.copperDark), rect(817, y, 8, 2.5, col.copperDark));
  }
  return out.join('');
}

function drawWalls(col) {
  const out = [
    R.stoneWall({ id: 'hs-wall', x: WALL.x1, y: WALL.y1, w: WALL.x2 - WALL.x1, h: GROUND - WALL.y1, seed: 7 }, col),
    R.quoins({ x: WALL.x1, y: WALL.y1, h: GROUND - WALL.y1, course: 24, long: 56, short: 34, side: 'left', seed: 3 }, col),
    R.quoins({ x: WALL.x2, y: WALL.y1, h: GROUND - WALL.y1, course: 24, long: 34, short: 56, side: 'right', seed: 4 }, col),
    rect(WALL.x1, WALL.y1 + 10, WALL.x2 - WALL.x1, 36, 'url(#hs-eave)'),
  ];
  [285, 410, 540, 670, 795].forEach((cx) => out.push(R.sash(cx - 30, 480, 60, 88, col)));
  [285, 410, 670, 795].forEach((cx) => out.push(R.sash(cx - 31, 610, 62, 100, col)));

  // Door with transom, panels, copper knob and stone steps.
  const dx = 506;
  out.push(rect(dx - 12, 570, 92, 14, R.K.mix(col.stoneLight, '#000000', 0.08)));
  out.push(rect(dx - 4, 584, 76, 170, col.trim));
  out.push(rect(dx + 3, 590, 62, 18, col.glass));
  [1, 2, 3].forEach((k) => out.push(rect(dx + 3 + k * 15.5, 590, 1.6, 18, col.trim)));
  out.push(rect(dx + 3, 612, 62, 142, col.door));
  [0, 1].forEach((c) => [0, 1, 2].forEach((rw) => out.push(rect(dx + 10 + c * 26, 620 + rw * 44, 20, 36, R.K.mix(col.door, '#000000', 0.22)))));
  out.push(`<circle cx="${dx + 56}" cy="690" r="3.2" fill="${col.copper}"/>`);
  out.push(rect(dx - 18, 750, 104, 8, col.stoneLight), rect(dx - 28, 756, 124, 8, R.K.mix(col.stoneLight, '#000000', 0.1)));
  return out.join('');
}

function drawWing(col) {
  const r = K.rng(77);
  const top = 520;
  const bottom = 598;
  const x1 = 880;
  const x2 = 1118;
  const shingles = [rect(x1, top, x2 - x1, bottom - top, K.mix(col.asphalt, '#000000', 0.35))];
  for (let y = top - 4, row = 0; y < bottom; y += 13, row += 1) {
    for (let x = x1 - (row % 2) * 16; x < x2; x += 32) {
      shingles.push(rect(x + 0.6, y, 30.8, 14, K.vary(col.asphalt, r, 0.22)));
    }
    shingles.push(rect(x1, y + 12.4, x2 - x1, 1.6, col.shadow, ' opacity="0.45"'));
  }
  const clapboard = [];
  for (let y = 612; y < GROUND; y += 10) {
    clapboard.push(rect(x1, y, 214, 1.6, col.sidingLine), rect(x1, y + 1.6, 214, 1, '#ffffff', ' opacity="0.3"'));
  }
  return [
    rect(x1, 606, 214, GROUND - 606, col.siding),
    clapboard.join(''),
    rect(1090, 606, 9, GROUND - 606, col.trim),
    rect(x1, 606, 214, 14, 'url(#hs-eave)'),
    R.sash(964, 640, 56, 82, col),
    `<clipPath id="hs-wing"><rect x="${x1}" y="${top}" width="${x2 - x1}" height="${bottom - top}"/></clipPath>`,
    `<g clip-path="url(#hs-wing)"><g filter="url(#hs-stone)">${shingles.join('')}</g></g>`,
    rect(x1 - 2, top - 6, x2 - x1 + 4, 6, col.copperDark),
    rect(x2 - 4, top - 2, 9, bottom - top + 8, col.trim),
    rect(x1 - 4, bottom, x2 - x1 + 10, 7, col.trim),
    R.gutter({ x1: x1 - 6, x2: x2 + 8, y: bottom + 5, d: 11, step: 56, fill: col.trim, dark: col.sidingLine }, col),
  ].join('');
}

function drawHouse(col, labels) {
  const roof = drawRoof(col);
  const svg = [
    `<svg class="svc-hs__svg" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" aria-hidden="true" focusable="false">`,
    R.defs('hs', col, 5, 0.7),
    rect(40, GROUND, 1120, 22, col.line, ' opacity="0.7"'),
    drawWalls(col),
    drawWing(col),
    `<clipPath id="hs-roof"><rect x="${ROOF.x1}" y="${ROOF.y1}" width="${ROOF.x2 - ROOF.x1}" height="${ROOF.y2 - ROOF.y1}"/></clipPath>`,
    `<g clip-path="url(#hs-roof)">${roof.svg}</g>`,
    drawChimney(col),
    rect(ROOF.x1 - 4, 196, ROOF.x2 - ROOF.x1 + 8, 12, col.patina),
    rect(ROOF.x1 - 4, 197, ROOF.x2 - ROOF.x1 + 8, 3, K.mix(col.patina, '#ffffff', 0.3)),
    rect(ROOF.x1 - 4, 205, ROOF.x2 - ROOF.x1 + 8, 3, col.shadow, ' opacity="0.3"'),
    rect(ROOF.x1 - 8, 198, 9, 246, col.trim),
    rect(ROOF.x2 - 1, 198, 9, 246, col.trim),
    rect(ROOF.x1 - 8, ROOF.y2 - 2, ROOF.x2 - ROOF.x1 + 16, 9, col.trim),
    R.gutter({ x1: ROOF.x1 - 12, x2: ROOF.x2 + 12, y: ROOF.y2 + 4, d: 16, step: 62, patina: true, seed: 9 }, col),
    R.downspout({ x: 852, y1: ROOF.y2 + 20, y2: GROUND - 20, w: 13, strap: 96, elbow: -1 }, col),
    rect(808, GROUND - 4, 44, 6, col.stoneLight),
    rect(40, GROUND, 1120, 2.5, col.ink),
    drawLabels(labels, roof.cuts, col.ink),
    '</svg>',
  ].join('');
  const c = roof.copper;
  const spots = {
    // Points sit beside what they mark, so the copper slate and the flashing stay visible.
    slate: { x: c.x + c.w + 30, y: c.y - 4 },
    chimney: { x: 862, y: 150 },
    gutter: { x: 400, y: ROOF.y2 + 12 },
    asphalt: { x: 1000, y: 558 },
    leak: { x: roof.leak.x + 6, y: roof.leak.y - 34 },
  };
  return { svg, spots };
}

module.exports = {
  fields: ['title', 'intro', 'figureLabel', 'layers', 'metaLabel', 'items'],
  render(c, ctx, section) {
    const { esc } = ctx;
    const id = section.id || 'services';
    const col = R.palette(ctx.brief);
    const { svg, spots } = drawHouse(col, c.layers.map(esc));
    const pct = (v, start, total) => `${f(((v - start) / total) * 1000) / 10}%`;

    const markers = c.items.map((item, i) => {
      const p = spots[item.spot];
      if (!p) throw new Error(`services/house-section: unknown spot "${item.spot}"`);
      return `<a class="svc-hs__spot" href="#svc-${esc(item.spot)}" data-spot="${esc(item.spot)}" style="--x:${pct(p.x, VB.x, VB.w)};--y:${pct(p.y, VB.y, VB.h)}" aria-label="${esc(item.title)}"><span aria-hidden="true">${i + 1}</span></a>`;
    }).join('\n        ');

    const items = c.items.map((item, i) => {
      const points = (item.points || []).map((pt) => `<li>${esc(pt)}</li>`).join('');
      return `
      <li class="svc-hs__item" id="svc-${esc(item.spot)}" data-spot="${esc(item.spot)}" tabindex="-1">
        <span class="svc-hs__num" aria-hidden="true">${i + 1}</span>
        <h3 class="t-h3 svc-hs__name">${esc(item.title)}</h3>
        <p class="svc-hs__text">${esc(item.text)}</p>
        ${points ? `<ul class="svc-hs__points">${points}</ul>` : ''}
        <p class="svc-hs__scope t-small"><span>${esc(c.metaLabel)}</span> ${esc(item.scope)}</p>
      </li>`;
    }).join('');

    return `<section class="svc-hs" id="${esc(id)}" aria-labelledby="${esc(id)}-title">
  <div class="wrap">
    <header class="svc-hs__head">
      <h2 class="t-h2" id="${esc(id)}-title">${esc(c.title)}</h2>
      <p class="t-lead svc-hs__intro">${esc(c.intro)}</p>
    </header>
    <div class="svc-hs__body">
      <figure class="svc-hs__figure">
        <div class="svc-hs__frame">
          <div class="svc-hs__canvas">
            ${svg}
            ${markers}
          </div>
        </div>
        <figcaption class="visually-hidden">${esc(c.figureLabel)}</figcaption>
      </figure>
      <ol class="svc-hs__list">${items}
      </ol>
    </div>
  </div>
</section>`;
  },
};
