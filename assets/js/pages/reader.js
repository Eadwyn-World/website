/* The reader: progress, page edges, text size and page colour.
   The layout has already shown the bar and applied what was remembered. */
(function () {
  'use strict';
  var KEY = 'eadwyn-reader';
  var MAX_SIZE = 4;
  var WORDS_PER_MINUTE = 200; // the same rate as _layouts/post.html
  var root = document.querySelector('[data-reader]');
  if (!root) return;
  var find = function (sel) { return root.querySelector(sel); };
  var all = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };

  /* Progress through the chapter, and through the book */
  var text = find('[data-text]');
  var bar = find('[data-progress]');
  var before = Number(root.dataset.before);
  var words = Number(root.dataset.words);
  var total = Number(root.dataset.total);
  var shown = -1;
  function progress() {
    var box = text.getBoundingClientRect();
    var span = Math.max(1, box.height - (window.innerHeight - 160));
    var p = Math.round(Math.min(1, Math.max(0, (90 - box.top) / span)) * 100);
    if (p === shown) return;
    shown = p;
    var done = (before + words * p / 100) / total * 4;
    find('[data-percent]').textContent = p;
    find('[data-left]').textContent = p === 100 ? 'End of the chapter' : 'About ' + Math.ceil(words * (1 - p / 100) / WORDS_PER_MINUTE) + ' min left';
    bar.setAttribute('aria-valuenow', p);
    bar.style.setProperty('--done', p + '%');
    find('[data-edge="left"]').style.setProperty('--w', (0.4 + done).toFixed(2) + '%');
    find('[data-edge="right"]').style.setProperty('--w', (4.4 - done).toFixed(2) + '%');
  }
  window.addEventListener('scroll', progress, { passive: true });
  window.addEventListener('resize', progress);

  /* Settings. Only these two choices are remembered, and only once the reader changes one. */
  var size = Number(root.dataset.size || 2);
  var page = root.dataset.page || 'parchment';
  var steps = all('[data-step]');
  var pages = all('button[data-page]');
  function show() {
    root.dataset.size = size;
    root.dataset.page = page;
    steps.forEach(function (b) {
      b.setAttribute('aria-disabled', String(size === (b.dataset.step === '1' ? MAX_SIZE : 0)));
    });
    pages.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.page === page)); });
    progress();
  }
  function change() {
    show();
    try { localStorage.setItem(KEY, JSON.stringify({ size: size, page: page })); } catch (e) { /* not remembered */ }
  }
  steps.forEach(function (b) {
    b.addEventListener('click', function () {
      var next = Math.min(MAX_SIZE, Math.max(0, size + Number(b.dataset.step)));
      if (next === size) return;
      size = next;
      // Keep the passage under the bar in place while the text reflows
      var place = all('.rd-prose > *').filter(function (el) { return el.getBoundingClientRect().bottom > 90; })[0];
      var was = place && place.getBoundingClientRect();
      change();
      if (!was || was.top > window.innerHeight) return;
      var now = place.getBoundingClientRect();
      var part = Math.max(0, (90 - was.top) / was.height);
      window.scrollBy(0, now.top - was.top + part * (now.height - was.height));
    });
  });
  pages.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.page === page) return;
      page = b.dataset.page;
      change();
    });
  });
  // Another tab, or this page kept by the Back button, may hold an older choice
  function recall() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (!saved) return;
      if (/^[0-4]$/.test(saved.size)) size = Number(saved.size);
      page = saved.page === 'bark' ? 'bark' : 'parchment';
      show();
    } catch (e) { /* nothing remembered */ }
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) recall(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) recall(); });
  show();
})();
