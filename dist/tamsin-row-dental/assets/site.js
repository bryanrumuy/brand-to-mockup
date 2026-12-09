/* Shared behaviour: mobile menu, demo forms, reveal on scroll, disclosure rows. No network calls. */
(function () {
  'use strict';

  // Mobile menu
  document.querySelectorAll('[data-menu-toggle]').forEach(function (button) {
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;
    var labelOpen = button.getAttribute('data-label-open');
    var labelClose = button.getAttribute('data-label-close');
    var text = button.querySelector('[data-menu-label]');

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      panel.toggleAttribute('data-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      if (text) text.textContent = open ? labelClose : labelOpen;
      if (open) {
        var first = panel.querySelector('a, button');
        if (first) first.focus();
      }
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });
    panel.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (mq) {
      if (mq.matches) setOpen(false);
    });
  });

  // Demo forms: never submit, always explain.
  document.querySelectorAll('form[data-demo-form]').forEach(function (form) {
    var result = form.querySelector('[data-form-result]');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (result) {
        result.hidden = false;
        result.focus();
      }
    });
  });

  // Reveal on scroll
  var items = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }
})();

/* hero/appointment-book: picking an open time circles it in ink and keeps it for the booking form. */
(function () {
  var book = document.querySelector('.hero-ab[data-book]');
  if (!book) return;
  var status = book.querySelector('.hero-ab__held');
  var slots = book.querySelectorAll('[data-slot]');

  function hold(label) {
    book.classList.add('has-held');
    slots.forEach(function (el) { el.classList.toggle('is-held', el.getAttribute('data-slot') === label); });
    if (status) status.textContent = status.getAttribute('data-picked') + ' ' + label;
    try { sessionStorage.setItem('tamsin-slot', label); } catch (e) { /* storage off: the form just starts empty */ }
    document.dispatchEvent(new CustomEvent('slot:held', { detail: { label: label } }));
  }

  slots.forEach(function (el) {
    el.addEventListener('click', function () { hold(el.getAttribute('data-slot')); });
  });
})();
