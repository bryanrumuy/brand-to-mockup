'use strict';

/**
 * footer/columns — column groups (text lines or links), an optional oversized
 * wordmark, and a bottom line with legal text and the fictional-brand note.
 */
module.exports = {
  fields: ['groups', 'legal', 'note'],
  render(c, ctx) {
    const { esc } = ctx;
    const groups = c.groups.map((g) => {
      const lines = (g.links || []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`)
        .concat((g.lines || []).map((line) => `<li>${esc(line)}</li>`)).join('');
      return `<div class="ft-cols__group"><h2 class="t-label t-muted">${esc(g.title)}</h2><ul>${lines}</ul></div>`;
    }).join('\n      ');
    const inverse = c.style === 'inverse' ? ' is-inverse' : '';

    return `<footer class="ft-cols${inverse}">
  <div class="wrap">
    ${c.lead ? `<p class="ft-cols__lead">${esc(c.lead)}</p>` : ''}
    <div class="ft-cols__groups">
      ${groups}
    </div>
    ${c.wordmark ? `<p class="ft-cols__wordmark" aria-hidden="true">${esc(c.wordmark)}</p>` : ''}
    <div class="ft-cols__base t-small t-muted">
      <p>${esc(c.legal)}</p>
      <p>${esc(c.note)}</p>
    </div>
  </div>
</footer>`;
  },
};
