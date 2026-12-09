'use strict';

/**
 * footer/eave — the page ends at the eave of a slate roof: the last courses, a fascia,
 * a copper half-round gutter and a downspout running down the side of the footer.
 * Office details and links sit on the light "wall" below. No dark block.
 */
const R = require('../_base/roofparts');

const { K } = R;

function drawCourses(col) {
  const h = 50;
  const rows = K.layout({ x0: 0, y0: 0, width: 1440, height: 150, h, seed: 88, colors: col });
  return `<svg class="ft-eave__svg" viewBox="0 0 1440 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    ${R.defs('ft', col, 21, 1)}
    ${K.courses(rows, { prefix: 'ft', thick: 3.2 })}
  </svg>`;
}

module.exports = {
  fields: ['groups', 'legal', 'note'],
  render(c, ctx) {
    const { esc } = ctx;
    const col = R.palette(ctx.brief);
    const groups = c.groups.map((g) => {
      const lines = (g.links || []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`)
        .concat((g.lines || []).map((line) => `<li>${esc(line)}</li>`)).join('');
      return `<div class="ft-eave__group"><h2 class="ft-eave__group-title">${esc(g.title)}</h2><ul>${lines}</ul></div>`;
    }).join('\n        ');

    return `<footer class="ft-eave">
  <div class="ft-eave__roof" aria-hidden="true">
    ${drawCourses(col)}
    <div class="ft-eave__fascia"></div>
    <div class="ft-eave__gutter"></div>
  </div>
  <div class="ft-eave__wall">
    <span class="ft-eave__spout" aria-hidden="true"></span>
    <div class="wrap ft-eave__inner">
      ${c.wordmark ? `<p class="ft-eave__mark">${esc(c.wordmark)}</p>` : ''}
      <div class="ft-eave__groups">
        ${groups}
      </div>
      <div class="ft-eave__base t-small">
        <p>${esc(c.legal)}</p>
        <p>${esc(c.note)}</p>
      </div>
    </div>
  </div>
</footer>`;
  },
};
