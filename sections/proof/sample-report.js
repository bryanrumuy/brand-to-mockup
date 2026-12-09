'use strict';

/**
 * proof/sample-report — the estimate process shown as one short inspection report.
 * Desktop: the four steps sit in a sticky rail on the left and light up as the matching
 * part of the report scrolls past. Mobile: no rail; each part of the report carries a
 * small "Step n of 4 · step name" label. The report is always printed in full; motion
 * only adds a highlight. Photo thumbnails fall back to drawings in the hero's slate.
 */
const R = require('../_base/roofparts');

const { K, f, rect } = R;

// ---------- drawn fallbacks for the three photo slots ----------

function drawHouse(col) {
  const p = 'rp-house';
  const rows = K.layout({ x0: 60, y0: 70, width: 280, height: 150, h: 15, seed: 31, colors: col });
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${R.defs(p, col, 3, 0.5)}
    ${rect(0, 0, 400, 300, col.surface)}
    ${R.stoneWall({ id: `${p}-wall`, x: 76, y: 148, w: 248, h: 122, seed: 12, scale: 0.6 }, col)}
    ${rect(76, 150, 248, 16, `url(#${p}-eave)`)}
    ${[110, 172, 228, 290].map((x) => R.sash(x - 13, 172, 26, 38, col)).join('')}
    ${rect(186, 218, 28, 52, col.door)}
    <clipPath id="${p}-roof"><rect x="62" y="70" width="276" height="76"/></clipPath>
    <g clip-path="url(#${p}-roof)">${K.courses(rows, { prefix: p, thick: 1.6 })}</g>
    ${R.stoneWall({ id: `${p}-chim`, x: 270, y: 36, w: 28, h: 62, seed: 4, scale: 0.5 }, col)}
    ${rect(266, 32, 36, 6, col.stoneLight)}
    ${rect(58, 66, 284, 5, col.patina)}
    ${R.gutter({ x1: 56, x2: 344, y: 146, d: 7, step: 40 }, col)}
    ${rect(20, 270, 360, 30, col.line)}${rect(20, 270, 360, 1.5, col.ink)}
  </svg>`;
}

function drawGutter(col) {
  const p = 'rp-gutter';
  const rows = K.layout({ x0: 0, y0: -20, width: 400, height: 150, h: 46, seed: 8, colors: col });
  const seamX = 236;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${R.defs(p, col, 6, 0.9)}
    ${R.stoneWall({ id: `${p}-wall`, x: 0, y: 150, w: 400, h: 150, seed: 21, scale: 1.4 }, col)}
    ${rect(0, 150, 400, 40, `url(#${p}-eave)`)}
    <clipPath id="${p}-roof"><rect x="0" y="0" width="400" height="140"/></clipPath>
    <g clip-path="url(#${p}-roof)">${K.courses(rows, { prefix: p, thick: 4 })}</g>
    ${rect(0, 132, 400, 14, col.trim)}
    ${R.gutter({ x1: -4, x2: 404, y: 144, d: 46, step: 120, patina: true, seed: 2 }, col)}
    ${rect(seamX - 1, 144, 4, 46, col.felt)}
    ${rect(seamX + 3, 144, 2, 46, K.mix(col.copper, '#ffffff', 0.4))}
    <path d="M${seamX} 190q-3 14 1 22q4 -8 -1 -22Z" fill="${K.mix(col.glass, '#ffffff', 0.45)}"/>
    ${rect(seamX - 6, 230, 14, 60, col.felt, ' opacity="0.25"')}
  </svg>`;
}

function drawLaying(col) {
  const p = 'rp-laying';
  const h = 120;
  const rows = K.layout({ x0: 0, y0: -60, width: 1000, height: 420, h, seed: 17, colors: col });
  // One slot open in the middle course: felt and the copper hook show, and the new slate
  // hangs low, about to be slid up into place.
  const row = rows[2];
  const slot = row.reduce((best, s) => (Math.abs(s.x + s.w / 2 - 520) < Math.abs(best.x + best.w / 2 - 520) ? s : best));
  const fresh = { ...slot, y: slot.y + slot.h * 0.34, color: K.mix(col.blue, '#ffffff', 0.16), rot: 1.5 };
  const hookX = slot.x + slot.w / 2;
  const hook = `<path d="M${f(hookX)} ${f(slot.y - 4)}V${f(slot.y + slot.h + 4)}q0 10 10 10" fill="none" stroke="${col.copper}" stroke-width="6" stroke-linecap="round"/>`;
  // The fresh slate is drawn last so it laps over the course below, as it does mid-install.
  return `<svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${R.defs(p, col, 11, 1.6)}
    ${K.courses(rows, {
    prefix: p,
    thick: 6,
    extra: (s) => (s === slot ? rect(s.x, s.y - 2, s.w, s.h + 4, col.felt) + hook : null),
  })}
    <g filter="url(#${p}-lift)">${K.slate(fresh, { thick: 6, headroom: 0 })}</g>
  </svg>`;
}

const DRAWINGS = { house: drawHouse, gutter: drawGutter, laying: drawLaying };

function thumb(slot, ctx, col) {
  const { esc } = ctx;
  const img = slot.image ? ctx.image(slot.image) : null;
  const media = img
    ? `<img src="${esc(img.src)}" alt="${esc(img.alt)}" width="${img.width}" height="${img.height}" loading="lazy">`
    : DRAWINGS[slot.drawing](col);
  return `<figure class="proof-sr__thumb">
              <div class="proof-sr__thumb-media">${media}</div>
              <figcaption>${esc(slot.caption)}</figcaption>
            </figure>`;
}

function rowsList(rows, esc) {
  return `<dl class="proof-sr__rows">${rows.map((r) => `
            <div><dt>${esc(r.term)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}
          </dl>`;
}

function findingsTable(t, esc) {
  const body = t.rows.map(([where, found, cond]) => `
              <tr><th scope="row">${esc(where)}</th><td>${esc(found)}</td><td><span class="proof-sr__cond proof-sr__cond--${esc(cond.toLowerCase())}">${esc(cond)}</span></td></tr>`).join('');
  return `<table class="proof-sr__table proof-sr__findings">
            <thead><tr>${t.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>${body}
            </tbody>
          </table>`;
}

function linesTable(t, esc) {
  const body = t.rows.map((r) => `
              <tr><th scope="row">${esc(r.item)}<span class="proof-sr__detail">${esc(r.detail)}</span></th><td class="proof-sr__amount">${esc(r.price)}</td></tr>`).join('');
  return `<table class="proof-sr__table proof-sr__lines">
            <thead><tr><th scope="col">${esc(t.columns[0])}</th><th scope="col" class="proof-sr__amount">${esc(t.columns[1])}</th></tr></thead>
            <tbody>${body}
            </tbody>
            <tfoot><tr><th scope="row">${esc(t.totalLabel)}</th><td class="proof-sr__amount">${esc(t.total)}</td></tr></tfoot>
          </table>
          ${t.note ? `<p class="proof-sr__terms">${esc(t.note)}</p>` : ''}`;
}

function stageBody(s, ctx, col) {
  const { esc } = ctx;
  const parts = [];
  if (s.rows) parts.push(rowsList(s.rows, esc));
  if (s.findings) parts.push(findingsTable(s.findings, esc));
  if (s.photos) parts.push(`<div class="proof-sr__thumbs">${s.photos.map((ph) => thumb(ph, ctx, col)).join('')}</div>`);
  if (s.lines) parts.push(linesTable(s.lines, esc));
  if (s.text) parts.push(`<p class="proof-sr__text">${esc(s.text)}</p>`);
  if (s.sign) {
    parts.push(`<div class="proof-sr__sign">${s.sign.map((label) => `<p><span class="proof-sr__line" aria-hidden="true"></span>${esc(label)}</p>`).join('')}</div>`);
  }
  return parts.join('\n          ');
}

module.exports = {
  fields: ['title', 'intro', 'stamp', 'letterhead.name', 'letterhead.line', 'meta', 'steps', 'stages'],
  render(c, ctx, section) {
    const { esc } = ctx;
    const id = section.id || 'process';
    const col = R.palette(ctx.brief);
    if (c.steps.length !== c.stages.length) throw new Error('proof/sample-report: steps and stages must match one to one');

    const steps = c.steps.map((st, i) => `
        <li class="proof-sr__step" data-step="${i}">
          <span class="proof-sr__num" aria-hidden="true">${i + 1}</span>
          <div><p class="proof-sr__step-title">${esc(st.title)}</p><p>${esc(st.text)}</p></div>
        </li>`).join('');

    const stages = c.stages.map((s, i) => `
        <section class="proof-sr__stage" data-stage="${i}" aria-labelledby="${esc(id)}-stage-${i}">
          <p class="proof-sr__kicker"><span>${esc(s.label)}</span><span aria-hidden="true"> · </span><span>${esc(c.steps[i].title)}</span></p>
          <h3 class="proof-sr__stage-title" id="${esc(id)}-stage-${i}"><span class="proof-sr__num" aria-hidden="true">${i + 1}</span>${esc(s.title)}</h3>
          ${stageBody(s, ctx, col)}
        </section>`).join('');

    return `<section class="proof-sr" id="${esc(id)}" aria-labelledby="${esc(id)}-title">
  <div class="wrap proof-sr__grid">
    <div class="proof-sr__rail">
      <h2 class="t-h2" id="${esc(id)}-title">${esc(c.title)}</h2>
      <p class="proof-sr__intro">${esc(c.intro)}</p>
      <ol class="proof-sr__steps">${steps}
      </ol>
    </div>
    <article class="proof-sr__sheet" data-report aria-label="${esc(c.stamp)}">
      <header class="proof-sr__letterhead">
        <div>
          <p class="proof-sr__firm">${esc(c.letterhead.name)}</p>
          <p class="proof-sr__address">${esc(c.letterhead.line)}</p>
        </div>
        <p class="proof-sr__stamp">${esc(c.stamp)}</p>
        <dl class="proof-sr__meta">${c.meta.map((m) => `<div><dt>${esc(m.term)}</dt><dd>${esc(m.value)}</dd></div>`).join('')}</dl>
      </header>${stages}
    </article>
  </div>
</section>`;
  },
};
