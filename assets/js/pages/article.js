/* Research article: reading view, claim highlights, citation formats. Without this file the whole article is shown. */
(function () {
  'use strict';
  var root = document.querySelector('[data-article]');
  if (!root) return;
  var all = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };

  all('[data-js]').forEach(function (el) { el.hidden = false; });

  /* Paper or plain summary */
  var views = all('button[data-view]');
  var viewNote = root.querySelector('[data-view-note]');
  function showView(name) {
    views.forEach(function (b) {
      var on = b.dataset.view === name;
      b.setAttribute('aria-pressed', String(on));
      if (on) viewNote.textContent = b.dataset.note;
    });
    all('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    all('[data-paper-only]').forEach(function (el) { el.hidden = name !== 'paper'; });
  }
  /* A link into a view that is not showing opens that view first */
  function followHash() {
    var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    var panel = target && target.closest('[data-panel]');
    if (panel && panel.hidden) {
      showView(panel.dataset.panel);
      target.scrollIntoView();
    }
  }
  if (views.length) {
    views.forEach(function (b) { b.addEventListener('click', function () { showView(b.dataset.view); }); });
    showView('paper');
    followHash();
    window.addEventListener('hashchange', followHash);
  }

  /* The key becomes three toggles; choosing one highlights its claims and notes */
  var key = root.querySelector('[data-weights]');
  if (key) {
    key.setAttribute('aria-label', 'Highlight claims by weight');
    var weights = Array.prototype.map.call(key.querySelectorAll('[data-weight]'), function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = item.className;
      b.dataset.weight = item.dataset.weight;
      b.setAttribute('aria-pressed', 'false');
      while (item.firstChild) b.appendChild(item.firstChild);
      item.replaceWith(b);
      return b;
    });
    weights.forEach(function (b) {
      b.addEventListener('click', function () {
        var lit = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.weight;
        root.dataset.lit = lit;
        weights.forEach(function (o) { o.setAttribute('aria-pressed', String(o.dataset.weight === lit)); });
      });
    });
  }

  /* Citation format, and selecting the text to copy */
  var formats = all('button[data-format]');
  var boxes = all('[data-citation]');
  var selectNote = root.querySelector('[data-select-note]');
  function showFormat(id) {
    formats.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.format === id)); });
    boxes.forEach(function (box) { box.hidden = box.dataset.citation !== id; });
    selectNote.textContent = '';
  }
  function selectText() {
    var box = boxes.filter(function (b) { return !b.hidden; })[0];
    var text = box.querySelector('textarea');
    text.focus();
    text.select();
    selectNote.textContent = 'Selected. Press Ctrl+C or Cmd+C to copy.';
  }
  if (formats.length) {
    formats.forEach(function (b) { b.addEventListener('click', function () { showFormat(b.dataset.format); }); });
    boxes.forEach(function (box) { box.querySelector('textarea').addEventListener('click', selectText); });
    root.querySelector('[data-select]').addEventListener('click', selectText);
    showFormat(formats[0].dataset.format);
  }
})();
