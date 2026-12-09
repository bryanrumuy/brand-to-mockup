'use strict';

const { rng, f } = require('../_base/slatekit');
const { arrow } = require('../_base/icons');

/**
 * hero/appointment-book — the practice's week, drawn as an open appointment book.
 * Left page: the headline and booking call. Right page: the week, with booked
 * times scribbled in pencil and open times left as links. One open time is
 * circled in ink. Below 760px the grid becomes a list of the next open times.
 * Everything is rendered here; appointment-book.client.js only marks the chosen time.
 */

/* A pencil scribble that reads as a handwritten name from a distance (viewBox 120×24). */
function scribble(r) {
  let x = 5 + r() * 8;
  const end = x + 46 + r() * 60;
  const base = 14 + (r() - 0.5) * 3;
  let d = `M${f(x)} ${f(base)}`;
  let up = true;
  while (x < end) {
    if (r() < 0.07 && x > 34 && end - x > 18) {
      x += 6 + r() * 4;
      d += ` M${f(x)} ${f(base + (r() - 0.5) * 2)}`;
      continue;
    }
    const step = 3 + r() * 4.5;
    const tall = up && r() < 0.24;
    const amp = (tall ? 8 + r() * 4 : 2.5 + r() * 4) * (up ? -1 : 1);
    d += ` Q${f(x + step / 2 - (tall ? 1.5 : 0.6))} ${f(base + amp)} ${f(x + step)} ${f(base + (r() - 0.5) * 1.6)}`;
    x += step;
    up = !up;
  }
  return d;
}

/* A loose ink ring that overshoots where it started, as if drawn by hand. */
const RING = 'M82 8 C64 1 22 2 9 13 C-2 23 14 38 46 40 C78 42 99 31 96 18 C94 9 80 4 60 5';
const ring = `<svg class="hero-ab__ring" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${RING}" pathLength="1"/></svg>`;

/** Each day × time becomes 'open', 'closed' or 'taken'. */
function weekState(book) {
  const open = new Map(book.open.map((o) => [`${o.day}|${o.time}`, o]));
  const late = book.lateOnly;
  return book.days.map((day) => book.times.map((time) => {
    const slot = open.get(`${day}|${time}`);
    if (slot) return { kind: 'open', slot };
    if (late && time === late.time && day !== late.day) return { kind: 'closed' };
    return { kind: 'taken' };
  }));
}

function slotLink(cls, slot, inner, first, esc) {
  return `<a class="${cls}${first ? ' is-first' : ''}" href="#book" data-slot="${esc(slot.label)}">${inner}</a>`;
}

function weekTable(book, state, esc, r) {
  const firstLabel = book.open[0].label;
  const head = book.days.map((d) => `<th scope="col">${esc(d)}</th>`).join('');
  const rows = book.times.map((time, ti) => {
    const cells = book.days.map((day, di) => {
      const cell = state[di][ti];
      if (cell.kind === 'closed') return `<td class="is-closed"><span class="visually-hidden">${esc(book.closedLabel)}</span></td>`;
      if (cell.kind === 'taken') {
        return `<td class="is-taken"><span class="visually-hidden">${esc(book.takenLabel)}</span><svg class="hero-ab__scribble" style="opacity:${f(0.6 + r() * 0.4)}" viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${scribble(r)}"/></svg></td>`;
      }
      const s = cell.slot;
      const inner = `<span class="visually-hidden">${esc(s.label)}</span> <span class="hero-ab__open">${esc(book.openWord)}${ring}</span>`;
      return `<td class="is-open">${slotLink('hero-ab__slot', s, inner, s.label === firstLabel, esc)}</td>`;
    }).join('');
    const row = `<tr><th scope="row">${esc(time)}</th>${cells}</tr>`;
    const lunch = time === book.lunchAfter
      ? `<tr class="hero-ab__lunch"><th scope="row" colspan="${book.days.length + 1}">${esc(book.lunchLabel)}</th></tr>` : '';
    return row + lunch;
  }).join('\n          ');

  return `<table class="hero-ab__week">
        <thead><tr><td></td>${head}</tr></thead>
        <tbody>
          ${rows}
        </tbody>
      </table>`;
}

function openList(book, state, esc) {
  const items = book.open.map((s, i) => {
    const di = book.days.indexOf(s.day);
    const strip = state[di].map((c) => `<i class="is-${c.kind}"></i>`).join('');
    const inner = `<span class="hero-ab__line-day">${esc(s.day)}</span>
            <span class="hero-ab__line-time">${esc(s.when)}</span>
            <span class="hero-ab__line-open"><span class="hero-ab__open">${esc(book.openWord)}${ring}</span>${arrow}</span>
            <span class="hero-ab__strip" aria-hidden="true">${strip}</span>`;
    return `<li>${slotLink('hero-ab__line', s, inner, i === 0, esc)}</li>`;
  }).join('\n        ');
  return `<ol class="hero-ab__list">
        ${items}
      </ol>`;
}

module.exports = {
  fields: [
    'headline', 'lead', 'cta.label', 'cta.href', 'phoneLabel',
    'book.title', 'book.mobileTitle', 'book.hours', 'book.note', 'book.days', 'book.times', 'book.open',
    'book.openWord', 'book.takenLabel', 'book.closedLabel', 'book.lunchLabel', 'book.picked',
  ],
  render(c, ctx) {
    const { esc, rich, business } = ctx;
    const book = c.book;
    const state = weekState(book);
    const r = rng(Number(c.seed) || 11);
    const address = (business.address || []).map((line) => `<span>${esc(line)}</span>`).join('');

    return `<section class="hero-ab" aria-labelledby="hero-title" data-book>
  <div class="wrap hero-ab__wrap">
    <div class="hero-ab__spread">
      <div class="hero-ab__page hero-ab__page--copy">
        <h1 class="t-display hero-ab__headline" id="hero-title">${rich(c.headline)}</h1>
        <p class="t-lead hero-ab__lead">${esc(c.lead)}</p>
        <div class="hero-ab__actions">
          <a class="btn hero-ab__cta" href="${esc(c.cta.href)}">${esc(c.cta.label)}${arrow}</a>
          ${business.phone ? `<a class="hero-ab__phone" href="${esc(business.phoneHref)}"><span>${esc(c.phoneLabel)}</span> <strong>${esc(business.phone)}</strong></a>` : ''}
        </div>
        <p class="hero-ab__foot t-small">${address}<span>${esc(business.hours)}</span></p>
      </div>
      <div class="hero-ab__page hero-ab__page--week">
        <span class="hero-ab__ribbon" aria-hidden="true"></span>
        <div class="hero-ab__head">
          <h2 class="hero-ab__title"><span class="hero-ab__title-week">${esc(book.title)}</span><span class="hero-ab__title-next">${esc(book.mobileTitle)}</span></h2>
          <p class="hero-ab__hours t-small">${esc(book.hours)}</p>
        </div>
      ${weekTable(book, state, esc, r)}
      ${openList(book, state, esc)}
        <p class="hero-ab__held t-small" role="status" data-picked="${esc(book.picked)}"></p>
        <p class="hero-ab__note t-small">${esc(book.note)}</p>
      </div>
    </div>
  </div>
</section>`;
  },
};
