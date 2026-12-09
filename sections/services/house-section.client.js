/* services/house-section — keeps a point on the drawing and its entry in the list in step. */
(function () {
  'use strict';

  var root = document.querySelector('.svc-hs');
  if (!root) return;
  var els = root.querySelectorAll('[data-spot]');

  function setActive(spot) {
    els.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-spot') === spot); });
  }

  els.forEach(function (el) {
    var spot = el.getAttribute('data-spot');
    el.addEventListener('mouseenter', function () { setActive(spot); });
    el.addEventListener('focusin', function () { setActive(spot); });
  });

  // Desktop: the drawing stays put while the list scrolls, so follow the entry in view.
  var wide = window.matchMedia('(min-width: 1024px)');
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    if (!wide.matches) return;
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setActive(entry.target.getAttribute('data-spot'));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  root.querySelectorAll('.svc-hs__item').forEach(function (item) { io.observe(item); });
})();
