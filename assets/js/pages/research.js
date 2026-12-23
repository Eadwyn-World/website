// Research page: the map and the library share one state, and the state is kept in the address,
// for example /research?field=Bioacoustics&type=Experiment&q=birdsong
// All content is already in the page. This script selects, filters, sorts and toggles it.
(function () {
  'use strict';
  var root = document.documentElement;
  var library = document.querySelector('[data-library]');
  if (!library) return;

  function one(sel, from) { return (from || document).querySelector(sel); }
  function all(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }

  var map = one('[data-map]');
  var picks = all('[data-pick]');
  var threads = all('[data-method]', map);
  var panels = all('[data-panel]');
  var methodsPanel = one('[data-methods]');
  var searches = all('[data-search]');
  var selects = all('[data-filter]');
  var realButtons = all('[data-real]');
  var peek = one('[data-peek]');
  var jump = one('[data-jump]');
  var clearSearch = one('[data-clear-search]');
  var list = one('[data-list]');
  var empty = one('[data-empty]');
  var count = one('[data-count]');
  var clearAll = one('.rs-bar2 [data-clear]');

  var entries = all('[data-entry]').map(function (el, i) {
    var d = el.dataset;
    return {
      el: el, i: i, id: el.id, type: d.type, field: d.field, date: d.date || '',
      real: d.provenance !== 'sample',
      title: one('[data-title]', el).textContent,
      // The methods a field uses count as words of its entries, so a search for a method finds them
      text: all('[data-text]', el).map(function (n) { return n.textContent; }).concat(d.uses).join(' ').toLowerCase()
    };
  });
  var samples = entries.filter(function (e) { return !e.real; }).length;

  // Methods of each field, read from its note beside the map
  var methodsOf = {};
  panels.forEach(function (p) {
    methodsOf[p.dataset.panel] = all('.rs-method', p).map(function (n) { return n.textContent; });
  });

  var state = { q: '', type: '', field: '', real: false, sort: 'new' };

  /* The address */

  function option(name, value) {
    // Accepts any letter case, and hyphens for spaces: ?field=fungal-networks
    var want = (value || '').toLowerCase().replace(/-/g, ' ');
    var select = one('[data-filter="' + name + '"]');
    var hit = all('option', select).filter(function (o) { return o.value.toLowerCase().replace(/-/g, ' ') === want; })[0];
    return hit ? hit.value : select.options[0].value;
  }
  function readAddress() {
    var p = new URLSearchParams(location.search);
    state.q = p.get('q') || '';
    state.type = option('type', p.get('type'));
    state.field = option('field', p.get('field'));
    state.sort = option('sort', p.get('sort'));
    state.real = samples > 0 && p.get('provenance') === 'repository';
  }
  function writeAddress() {
    var p = new URLSearchParams(location.search);
    function put(name, value) { if (value) p.set(name, value); else p.delete(name); }
    put('q', state.q.trim());
    put('type', state.type);
    put('field', state.field);
    put('provenance', state.real ? 'repository' : '');
    put('sort', state.sort === 'new' ? '' : state.sort);
    var query = p.toString();
    // Browsers may refuse very frequent updates; the next change catches up
    try { history.replaceState(history.state, '', location.pathname + (query ? '?' + query : '') + location.hash); } catch (e) { /* keep going */ }
  }

  /* Results */

  function byTitle(a, b) { return a.title.localeCompare(b.title, 'en'); }
  // Undated samples stay last. Equal dates keep the library's order, or fall back to title for "oldest first".
  var orders = {
    'new': function (a, b) { return b.real - a.real || b.date.localeCompare(a.date) || a.i - b.i; },
    old: function (a, b) { return b.real - a.real || a.date.localeCompare(b.date) || byTitle(a, b); },
    az: byTitle,
    za: function (a, b) { return byTitle(b, a); }
  };
  function find() {
    var words = state.q.trim().toLowerCase().split(/\s+/);
    return entries.filter(function (e) {
      return (!state.type || e.type === state.type) &&
        (!state.field || e.field === state.field) &&
        (!state.real || e.real) &&
        words.every(function (w) { return e.text.indexOf(w) !== -1; });
    }).sort(orders[state.sort]);
  }
  function plural(n) { return n + (n === 1 ? ' entry' : ' entries'); }
  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function drawMap() {
    var mine = methodsOf[state.field] || [];
    map.toggleAttribute('data-chosen', !!state.field);
    threads.forEach(function (t) { t.classList.toggle('is-on', mine.indexOf(t.dataset.method) !== -1); });
    picks.forEach(function (b) {
      var name = b.dataset.pick;
      b.setAttribute('aria-pressed', String(name === state.field));
      b.classList.toggle('is-near', name !== state.field && methodsOf[name].some(function (m) { return mine.indexOf(m) !== -1; }));
    });
    panels.forEach(function (p) { p.classList.toggle('is-shown', p.dataset.panel === state.field); });
    methodsPanel.hidden = !!state.field;
  }

  function drawPeek(found) {
    peek.hidden = state.q === '';
    peek.textContent = '';
    if (peek.hidden) return;
    found.slice(0, 3).forEach(function (e) {
      var a = document.createElement('a');
      var title = document.createElement('span');
      var kind = document.createElement('span');
      a.href = '#' + e.id;
      title.className = 'rs-peek-t';
      title.textContent = e.title;
      kind.className = 'rs-peek-k';
      kind.textContent = one('.tag', e.el).textContent + ', ' + e.type.toLowerCase();
      a.appendChild(title);
      a.appendChild(document.createTextNode(' '));
      a.appendChild(kind);
      peek.appendChild(a);
    });
  }

  function drawEmpty() {
    var total = entries.length;
    var onlyField = state.field && !state.q.trim() && !state.type;
    var filed = entries.some(function (e) { return e.field === state.field; });
    var share = samples * 2 === total ? 'half' : String(samples);
    setText(one('[data-empty-title]'), onlyField
      ? 'Nothing is filed under ' + state.field + (state.real && filed ? ' except samples.' : ' yet.')
      : 'No entry matches this search.');
    setText(one('[data-empty-body]'), onlyField
      ? 'The field has open questions on the map above. A review, a note or a proposal would be the first real entry here.'
      : 'Try a broader word, or remove a filter. The library is small: ' + plural(total) + (samples ? ', ' + share + ' of them samples.' : '.'));
  }

  function draw() {
    var found = find();
    var n = found.length;
    var dirty = !!(state.q.trim() || state.type || state.field || state.real);

    searches.forEach(function (i) { if (i.value !== state.q) i.value = state.q; });
    selects.forEach(function (s) { s.value = state[s.dataset.filter]; });
    realButtons.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.real === 'true') === state.real)); });
    clearSearch.hidden = state.q === '';

    entries.forEach(function (e) { e.el.hidden = found.indexOf(e) === -1; });
    found.forEach(function (e) { list.insertBefore(e.el, empty); });
    empty.hidden = n > 0;
    if (!n) drawEmpty();

    setText(count, (dirty ? n + ' of ' : '') + plural(entries.length) + (state.field ? ' in ' + state.field : ''));
    setText(jump, !dirty ? 'Browse all ' + plural(entries.length) : n ? 'Go to ' + plural(n) + ' in the library' : 'No entries match');
    clearAll.hidden = !dirty;
    drawMap();
    drawPeek(found);
  }

  function update(change) {
    Object.keys(change).forEach(function (k) { state[k] = change[k]; });
    draw();
    writeAddress();
  }

  /* Outlines: one open at a time */

  function openOutline(entry) {
    all('[data-toggle]').forEach(function (b) {
      var el = b.closest('[data-entry]');
      var open = el === entry;
      var label = open ? 'Hide the outline' : 'Show the outline';
      el.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', label + ': ' + one('[data-title]', el).textContent);
      b.textContent = label;
    });
  }

  /* A link to one entry (#e-...) must work even when a filter hides it */

  function showTarget() {
    var target = entries.filter(function (e) { return '#' + e.id === location.hash; })[0];
    if (!target || !target.el.hidden) return;
    update({ q: '', type: '', field: '', real: false });
    target.el.scrollIntoView();
  }

  /* Controls */

  searches.forEach(function (i) {
    i.addEventListener('input', function () { update({ q: i.value }); });
  });
  clearSearch.addEventListener('click', function () { update({ q: '' }); searches[0].focus(); });
  selects.forEach(function (s) {
    s.addEventListener('change', function () { var c = {}; c[s.dataset.filter] = s.value; update(c); });
  });
  realButtons.forEach(function (b) {
    b.addEventListener('click', function () { update({ real: b.dataset.real === 'true' }); });
  });
  picks.forEach(function (b) {
    b.addEventListener('click', function () { update({ field: state.field === b.dataset.pick ? '' : b.dataset.pick }); });
  });
  // These buttons disappear when used, so focus moves somewhere sensible
  all('[data-clear-field]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pick = one('[data-pick][aria-pressed="true"]');
      update({ field: '' });
      if (pick) pick.focus({ preventScroll: true });
    });
  });
  all('[data-clear]').forEach(function (b) {
    b.addEventListener('click', function () {
      update({ q: '', type: '', field: '', real: false });
      count.focus({ preventScroll: true });
    });
  });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toggle]');
    if (b) openOutline(b.getAttribute('aria-expanded') === 'true' ? null : b.closest('[data-entry]'));
  });
  window.addEventListener('popstate', function () { readAddress(); draw(); });
  window.addEventListener('hashchange', showTarget);

  readAddress();
  root.classList.add('rs-js');
  root.setAttribute('data-rs-ready', '');
  draw();
  showTarget();
})();
