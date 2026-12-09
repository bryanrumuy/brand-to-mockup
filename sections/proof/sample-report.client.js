/* proof/sample-report — lights up the step in the rail for the part of the report in view. */
(function () {
  'use strict';

  var root = document.querySelector('.proof-sr');
  if (!root || !('IntersectionObserver' in window)) return;
  var steps = root.querySelectorAll('[data-step]');
  var stages = root.querySelectorAll('[data-stage]');
  var wide = window.matchMedia('(min-width: 1024px)');

  function setActive(index) {
    steps.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-step') === index); });
    stages.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-stage') === index); });
  }

  // The part of the report crossing a line just above the middle of the screen is "current".
  var io = new IntersectionObserver(function (entries) {
    if (!wide.matches) return;
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setActive(entry.target.getAttribute('data-stage'));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  stages.forEach(function (stage) { io.observe(stage); });
  wide.addEventListener('change', function (mq) { if (!mq.matches) setActive(null); });
})();
