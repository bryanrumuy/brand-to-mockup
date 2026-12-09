'use strict';

/**
 * contact/unfinished-course — the section opens under a strip of roof that is still
 * being laid: full courses at the top, a ragged last course, bare battens and two
 * loose slates. The estimate form sits in that open patch, as the next job.
 * Phone, hours and area sit on the left; on mobile the call block comes first.
 */
const R = require('../_base/roofparts');
const { renderField, renderDemoFooter } = require('../_base/form');
const { arrow } = require('../_base/icons');

const { K, f, rect } = R;

const BAND = { w: 1440, h: 260, slate: 54 };

function drawBand(col) {
  const p = 'ct';
  const h = BAND.slate;
  const rows = K.layout({ x0: 0, y0: -24, width: BAND.w, height: BAND.h, h, seed: 61, colors: col });
  const r = K.rng(62);
  // Courses end raggedly: each lower course stops further to the left.
  const stops = [BAND.w + 99, BAND.w + 99, 1240, 760, 380, 120];
  rows.forEach((row, i) => {
    const stop = stops[i] == null ? -1 : stops[i] + (r() - 0.5) * 90;
    row.forEach((s) => { s.missing = s.x + s.w * 0.5 > stop; });
  });
  const battens = rows.map((row) => {
    const by = row[0].y + h * 0.18;
    const from = row.reduce((x, s) => (s.missing ? Math.min(x, s.x) : x), BAND.w);
    return from < BAND.w ? rect(from - 2, by, BAND.w - from + 4, 7, col.batten) + rect(from - 2, by + 7, BAND.w - from + 4, 2, col.shadow, ' opacity="0.12"') : '';
  }).join('');

  // Two loose slates resting on the battens, and a short stack waiting to go up.
  const loose = [
    { x: 905, y: rows[3][0].y - 2, w: h * 0.74, h, color: K.vary(col.blue, r, 0.15), rot: 0, seed: 5 },
    { x: 1060, y: rows[3][0].y - 14, w: h * 0.7, h, color: K.vary(col.plum, r, 0.15), rot: 0, seed: 6 },
  ];
  const looseSvg = loose.map((s, i) => `<g transform="rotate(${i ? 8 : -14} ${f(s.x + s.w / 2)} ${f(s.y + s.h / 2)})">${K.slate(s, { thick: 3, headroom: 0, prefix: p })}</g>`).join('');
  const stack = [0, 1, 2, 3].map((k) => {
    const s = { x: 1210 + k * 1.5, y: rows[3][0].y + 18 - k * 5, w: h * 1.25, h: h * 0.24, color: K.vary(col.blue, r, 0.12), rot: 0, seed: 40 + k };
    return rect(s.x, s.y + 3, s.w, s.h, K.mix(s.color, '#000000', 0.45)) + rect(s.x, s.y, s.w, s.h, s.color);
  }).join('');

  return `<svg class="ct-uc__svg" viewBox="0 0 ${BAND.w} ${BAND.h}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    ${R.defs(p, col, 13, 1)}
    ${battens}
    ${K.courses(rows, { prefix: p, thick: 3.2, skip: (s) => s.missing })}
    <g filter="url(#${p}-shadow)">${looseSvg}<g filter="url(#${p}-stone)">${stack}</g></g>
  </svg>`;
}

module.exports = {
  fields: ['title', 'phoneLead', 'hoursLabel', 'officeLabel', 'form.title', 'form.fields', 'form.submit', 'form.demoNotice', 'form.demoResult'],
  render(c, ctx, section) {
    const { esc, business } = ctx;
    const id = section.id || 'contact';
    const col = R.palette(ctx.brief);
    const fields = c.form.fields.map((fl) => renderField(fl, ctx, id)).join('\n          ');

    return `<section class="ct-uc" id="${esc(id)}" aria-labelledby="${esc(id)}-title">
  <div class="ct-uc__band">${drawBand(col)}</div>
  <div class="wrap ct-uc__grid">
    <div class="ct-uc__call">
      <h2 class="t-h2" id="${esc(id)}-title">${esc(c.title)}</h2>
      <div class="ct-uc__phone-block">
        <p class="ct-uc__lead">${esc(c.phoneLead)}</p>
        <a class="ct-uc__phone" href="${esc(business.phoneHref)}">${esc(business.phone)}</a>
        <dl class="ct-uc__facts">
          <div><dt>${esc(c.hoursLabel)}</dt><dd>${esc(business.hours)}</dd></div>
          <div><dt>${esc(c.officeLabel)}</dt><dd>${(business.address || []).map(esc).join('<br>')}</dd></div>
        </dl>
      </div>
      ${c.area ? `<p class="ct-uc__area">${esc(c.area)}</p>` : ''}
    </div>
    <div class="ct-uc__card">
      <h3 class="t-h3">${esc(c.form.title)}</h3>
      ${c.form.intro ? `<p class="ct-uc__intro">${esc(c.form.intro)}</p>` : ''}
      <form class="ct-uc__form" data-demo-form action="#" method="post">
          ${fields}
        <div class="ct-uc__submit field--wide">
          <button class="btn" type="submit">${esc(c.form.submit)}${arrow}</button>
          ${renderDemoFooter(c.form, ctx)}
        </div>
      </form>
    </div>
  </div>
</section>`;
  },
};
