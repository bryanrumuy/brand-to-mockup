'use strict';

/**
 * Top bar with wordmark, links, optional phone, CTA, a full-screen mobile menu
 * and an optional sticky mobile action bar (call + primary conversion).
 */
module.exports = {
  fields: ['wordmark.primary', 'links', 'cta.label', 'cta.href'],
  render(c, ctx) {
    const { esc, ui, business } = ctx;
    const links = c.links.map((l) => `<li><a class="nav__link" href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('');
    const panelLinks = c.links.map((l, i) => `<li><a href="${esc(l.href)}"><span class="nav__panel-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(l.label)}</a></li>`).join('');
    const phone = c.showPhone && business.phone
      ? `<a class="nav__phone" href="${esc(business.phoneHref)}"><span class="nav__phone-label">${esc(c.phoneLabel || '')}</span> ${esc(business.phone)}</a>`
      : '';
    const secondary = c.wordmark.secondary ? ` <span class="nav__brand-sub">${esc(c.wordmark.secondary)}</span>` : '';
    const actionBar = c.actionBar
      ? `<div class="actionbar" data-pin-bottom>
    <a class="actionbar__call" href="${esc(business.phoneHref)}"><span>${esc(c.actionBar.call)}</span> ${esc(business.phone)}</a>
    <a class="actionbar__cta" href="${esc(c.cta.href)}">${esc(c.actionBar.cta)}</a>
  </div>`
      : '';

    return `<header class="nav nav--${esc(c.style || 'plain')}${c.style === 'inverse' ? ' is-inverse' : ''}${c.sticky ? ' nav--sticky' : ''}" id="top">
  <div class="nav__inner wrap">
    <a class="nav__brand" href="#top"><span class="nav__brand-main">${esc(c.wordmark.primary)}</span>${secondary}</a>
    <nav class="nav__links" aria-label="${esc(ui.navLabel)}"><ul>${links}</ul></nav>
    <div class="nav__actions">
      ${phone}
      <a class="btn nav__cta" href="${esc(c.cta.href)}">${esc(c.cta.label)}</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-panel" data-menu-toggle data-label-open="${esc(ui.menuOpen)}" data-label-close="${esc(ui.menuClose)}">
      <span data-menu-label>${esc(ui.menuOpen)}</span><span class="nav__burger" aria-hidden="true"></span>
    </button>
  </div>
  <div class="nav__panel" id="nav-panel">
    <nav aria-label="${esc(ui.mobileNavLabel)}"><ul class="nav__panel-links">${panelLinks}</ul></nav>
    <div class="nav__panel-foot">
      ${business.phone ? `<a class="nav__panel-phone" href="${esc(business.phoneHref)}">${esc(business.phone)}</a>` : ''}
      <a class="btn" href="${esc(c.cta.href)}">${esc(c.cta.label)}</a>
    </div>
  </div>
</header>
${actionBar}`;
  },
};
