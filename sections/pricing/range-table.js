'use strict';

const { K, palette } = require('../_base/roofparts');

/**
 * pricing/range-table — sticky heading column on the left, a real <table> of
 * starting prices on the right. Mobile drops the table header and turns each row
 * into a two-line entry with the price aligned right. A row can carry
 * mark: "copper-slate", a small drawn slate that ties the row back to the hero.
 */
module.exports = {
  fields: ['title', 'intro', 'columns.item', 'columns.detail', 'columns.price', 'rows'],
  render(c, ctx, section) {
    const { esc } = ctx;
    const id = section.id || 'pricing';
    const col = ctx.brief.tokens.brand && ctx.brief.tokens.brand.copper ? palette(ctx.brief) : null;
    // A small cracked copper slate, the same marker as the hero's, beside the matching row.
    const copperMark = () => (col ? `<svg class="price-rt__mark" viewBox="0 0 20 28" aria-hidden="true" focusable="false">${K.copperSlate({ x: 1, y: 1, w: 17, h: 24, seed: 5 }, col, { tuck: 0, thick: 2.5 })}</svg>` : '');
    const rows = c.rows.map((r) => `
          <tr>
            <th scope="row">${r.mark === 'copper-slate' ? copperMark() : ''}${esc(r.item)}</th>
            <td class="price-rt__detail">${esc(r.detail)}</td>
            <td class="price-rt__price">${esc(r.price)}</td>
          </tr>`).join('');

    return `<section class="price-rt" id="${esc(id)}" aria-labelledby="${esc(id)}-title">
  <div class="wrap price-rt__inner">
    <header class="price-rt__head">
      ${c.number ? `<span class="t-label price-rt__sheet">${esc(c.number)}</span>` : ''}
      <h2 class="t-h2" id="${esc(id)}-title">${esc(c.title)}</h2>
      <p class="t-muted">${esc(c.intro)}</p>
    </header>
    <div class="price-rt__body">
      <table class="price-rt__table">
        <thead>
          <tr>
            <th scope="col" class="t-label">${esc(c.columns.item)}</th>
            <th scope="col" class="t-label">${esc(c.columns.detail)}</th>
            <th scope="col" class="t-label price-rt__price">${esc(c.columns.price)}</th>
          </tr>
        </thead>
        <tbody>${rows}
        </tbody>
      </table>
      ${c.note ? `<p class="t-small t-muted price-rt__note">${esc(c.note)}</p>` : ''}
    </div>
  </div>
</section>`;
  },
};
