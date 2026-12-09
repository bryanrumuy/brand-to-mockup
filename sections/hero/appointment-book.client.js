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
