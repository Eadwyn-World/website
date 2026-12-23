// Header: section panels on wide screens, an accordion menu on narrow ones.
// Without this script the section links still work.
(function () {
  'use strict';
  var header = document.querySelector('[data-header]');
  if (!header) return;
  header.classList.add('js');
  var toggle = header.querySelector('.eh-toggle');
  var mores = Array.prototype.slice.call(header.querySelectorAll('.eh-more'));

  function openSection(btn) {
    mores.forEach(function (m) {
      var on = m === btn;
      m.setAttribute('aria-expanded', on ? 'true' : 'false');
      m.parentNode.classList.toggle('open', on);
    });
  }
  function menu(open) {
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.textContent = open ? 'Close' : 'Menu';
    if (!open) openSection(null);
  }

  toggle.addEventListener('click', function () { menu(!header.classList.contains('menu-open')); });
  mores.forEach(function (m) {
    m.addEventListener('click', function () {
      openSection(m.getAttribute('aria-expanded') === 'true' ? null : m);
    });
  });
  document.addEventListener('click', function (e) {
    if (!header.contains(e.target)) { openSection(null); return; }
    var link = e.target.closest && e.target.closest('a');
    if (link) menu(false);
  });
  header.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) openSection(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = mores.filter(function (m) { return m.getAttribute('aria-expanded') === 'true'; })[0];
    if (open) { openSection(null); open.focus(); }
    else if (header.classList.contains('menu-open')) { menu(false); toggle.focus(); }
  });
})();
