'use strict';

// Decorative glyphs only — always aria-hidden, never carry meaning on their own.
const arrow = '<svg class="btn__arrow" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true" focusable="false"><path d="M0 6h16M11 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const arrowDown = '<svg class="icon-arrow-down" width="12" height="16" viewBox="0 0 12 16" aria-hidden="true" focusable="false"><path d="M6 0v14M1 9l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const plus = '<svg class="icon-plus" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path class="icon-plus__v" d="M7 0v14" stroke="currentColor" stroke-width="1.5"/><path d="M0 7h14" stroke="currentColor" stroke-width="1.5"/></svg>';

module.exports = { arrow, arrowDown, plus };
