// Community page: lights a row and a column of the needs table, and filters the directory.
(function () {
  'use strict';
  var root = document.querySelector('[data-community]');
  if (!root) return;

  function all(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }
  function one(sel, el) { return (el || root).querySelector(sel); }
  function press(list, name, value) {
    list.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute(name) === value ? 'true' : 'false'); });
  }

  all('[data-js]').forEach(function (el) { el.hidden = false; });
  all('[data-no-js]').forEach(function (el) { el.hidden = true; });
  needs();
  directory();

  /* Who needs whom */
  function needs() {
    var table = one('[data-needs]'), buttons = all('[data-who]');
    var cells = all('[data-row], [data-col]', table);
    var names = {};
    buttons.forEach(function (b) { names[b.getAttribute('data-who')] = b.textContent; });

    // The two lists shown on narrow screens repeat the lit cells, without the diagonal.
    function list(name, mine, other, word, who) {
      var ul = one('[data-read="' + name + '"]');
      ul.textContent = '';
      all('td', table).forEach(function (td) {
        var from = td.getAttribute(other);
        if (td.getAttribute(mine) !== who || from === who) return;
        var li = document.createElement('li'), span = document.createElement('span');
        li.textContent = td.textContent + ' ';
        span.textContent = word + ' ' + names[from].toLowerCase();
        li.appendChild(span);
        ul.appendChild(li);
      });
    }

    function choose(who) {
      press(buttons, 'data-who', who);
      table.setAttribute('data-lit', who);
      cells.forEach(function (c) {
        var row = c.getAttribute('data-row') === who, col = c.getAttribute('data-col') === who;
        if (row || col) c.setAttribute('data-lit', row && col ? 'both' : row ? 'row' : 'col');
        else c.removeAttribute('data-lit');
      });
      one('[data-read-name]').textContent = names[who];
      list('needs', 'data-row', 'data-col', 'from', who);
      list('gives', 'data-col', 'data-row', 'for', who);
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-who')); });
    });
    var first = buttons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || buttons[0];
    if (first) choose(first.getAttribute('data-who'));
  }

  /* Directory. With no real members it stays empty until the samples are switched on. */
  function directory() {
    var box = one('[data-directory]'), people = all('[data-person]', box);
    if (!people.length) return;
    var samples = box.hasAttribute('data-preview');
    var toggle = one('[data-switch]', box), search = one('#cm-q', box);
    var roles = all('[data-role]', box), fields = all('[data-field]', box);
    var state = { role: '', field: '', on: !samples };

    function has(p, name, value) { return !value || p.getAttribute(name).split('|').indexOf(value) > -1; }
    function text(p) { return all('[data-text]', p).map(function (e) { return e.textContent; }).join(' ').toLowerCase(); }

    function scope(term) {
      var role = roles.filter(function (b) { return b.getAttribute('data-role') === state.role; })[0];
      return (state.role ? role.textContent.toLowerCase() : 'people') +
        (state.field ? ' in ' + state.field.toLowerCase() : '') + (term ? ' matching “' + term + '”' : '');
    }

    function render() {
      var term = search.value.trim(), count = 0;
      people.forEach(function (p) {
        p.hidden = !(has(p, 'data-roles', state.role) && has(p, 'data-fields', state.field) && text(p).indexOf(term.toLowerCase()) > -1);
        if (!p.hidden) count += 1;
      });
      press(roles, 'data-role', state.role);
      press(fields, 'data-field', state.field);
      if (samples) {
        toggle.setAttribute('aria-checked', state.on ? 'true' : 'false');
        one('[data-empty]', box).hidden = state.on;
      }
      one('[data-none]', box).hidden = !state.on || count > 0;
      one('[data-people]', box).hidden = !state.on || !count;
      one('[data-status]', box).textContent = !state.on ? 'No ' + scope(term) + ' listed yet.' :
        samples ? 'Showing ' + count + ' of ' + people.length + ' sample profiles. None of them is a real person.' :
        'Showing ' + count + ' of ' + people.length + (people.length === 1 ? ' person' : ' people') + ' listed.';
    }

    roles.forEach(function (b) { b.addEventListener('click', function () { state.role = b.getAttribute('data-role'); render(); }); });
    fields.forEach(function (b) { b.addEventListener('click', function () { state.field = b.getAttribute('data-field'); render(); }); });
    search.addEventListener('input', render);
    if (toggle) toggle.addEventListener('click', function () { state.on = !state.on; render(); });
    one('[data-clear]', box).addEventListener('click', function () {
      state.role = state.field = search.value = '';
      render();
      search.focus();
    });
    render();
  }
})();
