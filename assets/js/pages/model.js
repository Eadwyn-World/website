// Model page: the architecture diagram, the sample release, changelogs, documentation topics and copy buttons.
// Everything is in the HTML already; this script only shows, hides and copies.
(function () {
  'use strict';

  function all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  // Shows one panel at a time. Buttons and panels come in the same order.
  function choose(buttons, panels, index) {
    buttons.forEach(function (button, i) {
      button.setAttribute('aria-pressed', i === index ? 'true' : 'false');
      panels[i].hidden = i !== index;
    });
  }

  // Architecture: pick a layer by click, Enter or Space. Up, Down, Home and End move between layers.
  var arch = document.querySelector('[data-arch]');
  if (arch) {
    var bands = all('[data-band]', arch);
    var panels = all('[data-panel]', arch);
    choose(bands, panels, Math.max(0, panels.findIndex(function (p) { return p.hasAttribute('data-first'); })));
    arch.setAttribute('data-ready', '');
    arch.setAttribute('aria-live', 'polite');
    bands.forEach(function (band, i) {
      band.disabled = false;
      band.addEventListener('click', function () {
        // On narrow screens a description above this band may close: keep the band where it was.
        var before = band.getBoundingClientRect().top;
        choose(bands, panels, i);
        window.scrollBy({ top: band.getBoundingClientRect().top - before, behavior: 'instant' });
      });
      band.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        var to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: bands.length - 1 }[e.key];
        if (to === undefined || !bands[to]) return;
        e.preventDefault();
        bands[to].focus();
      });
    });
  }

  // Changelogs, opened from their row in the release table
  var logs = all('[data-log]').map(function (button) {
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    var word = button.querySelector('[data-log-word]');
    var link = button.parentNode.querySelector('[data-log-link]');
    function set(open) {
      panel.hidden = !open;
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      word.textContent = open ? 'Hide changelog' : 'Read changelog';
    }
    button.addEventListener('click', function () { set(panel.hidden); });
    button.hidden = false;
    if (link) link.hidden = true;
    set(location.hash === '#' + panel.id && !panel.classList.contains('md-log-sample'));
    return set;
  });

  // Preview of the release table with the sample entry
  var preview = document.querySelector('[data-preview]');
  if (preview) {
    var labelOff = preview.textContent;
    preview.hidden = false;
    preview.addEventListener('click', function () {
      var on = !preview.hasAttribute('data-on');
      preview.toggleAttribute('data-on', on);
      preview.textContent = on ? preview.getAttribute('data-label-on') : labelOff;
      all('[data-sample]').forEach(function (el) { el.hidden = !on; });
      all('[data-empty]').forEach(function (el) { el.hidden = on; });
      logs.forEach(function (set) { set(false); });
    });
  }

  // Documentation: one topic at a time
  var topics = document.querySelector('[data-topics]');
  var guides = document.querySelector('[data-guides]');
  if (topics && guides) {
    var tabs = all('button', topics);
    var pages = all('.md-guide', guides);
    all('[data-guide-name]', guides).forEach(function (name) { name.hidden = true; });
    choose(tabs, pages, 0);
    topics.hidden = false;
    guides.setAttribute('data-ready', '');
    guides.setAttribute('aria-live', 'polite');
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        choose(tabs, pages, i);
        resetCopy();
      });
    });
  }

  // Copy buttons. If the browser refuses, the command is selected so it can be copied by hand.
  var copies = all('[data-copy]');
  function label(button, text) {
    button.textContent = text;
    button.setAttribute('aria-label', text + ': ' + button.getAttribute('data-copy'));
  }
  function resetCopy() {
    copies.forEach(function (button) { label(button, 'Copy'); });
  }
  copies.forEach(function (button) {
    var code = button.parentNode.parentNode.querySelector('code');
    function done(ok) {
      resetCopy();
      label(button, ok ? 'Copied' : 'Select to copy');
      if (!ok) window.getSelection().selectAllChildren(code);
    }
    button.hidden = false;
    button.addEventListener('click', function () {
      if (!navigator.clipboard) { done(false); return; }
      navigator.clipboard.writeText(code.textContent).then(function () { done(true); }, function () { done(false); });
    });
  });
})();
