'use strict';

const { arrow } = require('../_base/icons');

/**
 * hero/slate-field — a full-screen slate roof drawn in the browser
 * (slate-field.client.js). Slates around the copy are missing, so the headline sits
 * in the gap. One cracked copper slate is a button: it lifts and opens an
 * inspection note. All copy is rendered here, so the hero reads fine without JS.
 */
module.exports = {
  clientDeps: ['_base/slatekit.js'],
  fields: [
    'headline', 'lead', 'cta.label', 'cta.href', 'phoneLabel', 'hint', 'slateLabel',
    'note.title', 'note.rows', 'note.priceLabel', 'note.price', 'note.close',
  ],
  render(c, ctx) {
    const { esc, rich, business } = ctx;
    const rows = c.note.rows.map((r) => `
          <div><dt>${esc(r.term)}</dt><dd>${esc(r.value)}</dd></div>`).join('');

    return `<section class="hero-sf" aria-labelledby="hero-title" data-building data-seed="${Number(c.seed) || 7}">
  <div class="hero-sf__roof" aria-hidden="true"></div>
  <div class="wrap hero-sf__wrap">
    <div class="hero-sf__content" data-hole>
      <h1 class="t-display hero-sf__title" id="hero-title">${rich(c.headline)}</h1>
      <p class="t-lead hero-sf__lead">${esc(c.lead)}</p>
      <div class="hero-sf__actions">
        <a class="btn hero-sf__cta" href="${esc(c.cta.href)}">${esc(c.cta.label)}${arrow}</a>
        ${business.phone ? `<a class="hero-sf__phone" href="${esc(business.phoneHref)}"><span>${esc(c.phoneLabel)}</span> <strong>${esc(business.phone)}</strong></a>` : ''}
      </div>
      <p class="hero-sf__hint" hidden><span class="hero-sf__swatch" aria-hidden="true"></span>${esc(c.hint)}</p>
    </div>
  </div>
  <button class="hero-sf__slate" type="button" aria-expanded="false" aria-controls="hero-note" hidden>
    <span class="visually-hidden">${esc(c.slateLabel)}</span>
  </button>
  <div class="hero-sf__note" id="hero-note" role="region" aria-labelledby="hero-note-title" tabindex="-1" hidden>
    <p class="hero-sf__note-title" id="hero-note-title">${esc(c.note.title)}</p>
    <dl class="hero-sf__note-rows">${rows}
    </dl>
    <p class="hero-sf__note-price"><span>${esc(c.note.priceLabel)}</span> <strong>${esc(c.note.price)}</strong></p>
    <button class="hero-sf__note-close" type="button">${esc(c.note.close)}</button>
  </div>
</section>`;
  },
};
