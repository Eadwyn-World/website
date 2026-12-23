// Contribute page: task filters, the proposal steps and the data checklist.
// Nothing is sent from here. Each part only builds the address of a new GitHub issue.
(function () {
  'use strict';
  var root = document.querySelector('[data-contribute]');
  if (!root) return;

  // GitHub refuses very long addresses. Above this length only the title travels.
  var MAX_URL = 7500;

  function all(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }
  function one(sel, el) { return (el || root).querySelector(sel); }
  function press(btn, on) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function encode(s) {
    // Half an emoji cannot be encoded: drop it rather than fail.
    try { return encodeURIComponent(s); } catch (e) { return encodeURIComponent(s.replace(/[\uD800-\uDFFF]/g, '')); }
  }
  function issue(title, body) {
    return root.getAttribute('data-new-issue') + '?title=' + encode(title) + '&body=' + encode(body);
  }

  all('[data-js]').forEach(function (el) { el.hidden = false; });
  all('[data-no-js]').forEach(function (el) { el.hidden = true; });

  board();
  proposal();
  checklist();

  /* Open work */
  function board() {
    var tasks = all('[data-task]');
    var profiles = all('[data-profile]'), kinds = all('[data-kind]'), sources = all('[data-source]');
    var first = one('[data-group="first"]'), rest = one('[data-group="rest"]');
    var line = one('[data-profile-line]'), hint = line.textContent;
    var none = one('[data-none]');
    var state = { profile: '', kind: '', source: '' };

    function value(name, list) {
      var asked = (new URLSearchParams(location.search).get(name) || '').toLowerCase();
      return list.some(function (b) { return b.getAttribute('data-' + name) === asked; }) ? asked : '';
    }
    function ofKind(t, k) { return !k || t.getAttribute('data-kind-of') === k; }
    function ofSource(t, s) { return !s || t.getAttribute('data-from') === s; }
    function suits(t) { return t.getAttribute('data-who').split(' ').indexOf(state.profile) > -1; }
    function count(n) { return n + (n === 1 ? ' task' : ' tasks'); }

    function profileLine(shown, fit) {
      if (!state.profile) return hint;
      if (!shown) return 'No task matches these filters.';
      if (!fit) return 'None of the tasks shown is marked for this profile. All of it is open to you.';
      if (fit === shown) return (shown === 1 ? 'The one task shown suits' : 'All ' + shown + ' tasks shown suit') + ' this profile.';
      return fit + ' of the ' + shown + ' tasks shown ' + (fit === 1 ? 'suits' : 'suit') + ' this profile and ' +
        (fit === 1 ? 'comes' : 'come') + ' first. The rest follow, and all of it is open to you.';
    }
    function options(list, name, matches) {
      list.forEach(function (b) {
        var v = b.getAttribute('data-' + name);
        press(b, v === state[name]);
        one('[data-n]', b).textContent = tasks.filter(function (t) { return matches(t, v); }).length;
      });
    }
    // Move only what is out of place, so an open task or a focused control is left alone.
    function fill(group, list) {
      var box = one('.ct-tasks', group);
      list.forEach(function (t, i) { if (box.children[i] !== t) box.insertBefore(t, box.children[i] || null); });
    }

    function render() {
      var shown = 0, fits = [], others = [], heading = 'Open work';
      tasks.forEach(function (t) {
        t.hidden = !(ofKind(t, state.kind) && ofSource(t, state.source));
        if (!t.hidden) shown += 1;
        (!state.profile || suits(t) ? fits : others).push(t);
      });
      fill(first, fits);
      fill(rest, others);
      profiles.forEach(function (b) {
        var on = b.getAttribute('data-profile') === state.profile;
        press(b, on);
        if (on) heading = b.getAttribute('data-heading');
      });
      one('h3', first).textContent = heading;

      var visible = function (t) { return !t.hidden; };
      var fit = fits.filter(visible).length;
      first.hidden = !fit;
      rest.hidden = !others.some(visible);
      none.hidden = shown > 0;
      all('[data-none-for]').forEach(function (p) {
        p.hidden = p.getAttribute('data-none-for') !== (state.source || 'repository');
      });

      options(kinds, 'kind', function (t, k) { return ofKind(t, k) && ofSource(t, state.source); });
      options(sources, 'source', function (t, s) { return ofSource(t, s) && ofKind(t, state.kind); });
      line.textContent = profileLine(shown, fit);
    }

    function update(change) {
      Object.keys(change).forEach(function (k) { state[k] = change[k]; });
      render();
      one('[data-count]').textContent = count(tasks.filter(function (t) { return !t.hidden; }).length) + ' shown';
      var query = new URLSearchParams(location.search);
      Object.keys(state).forEach(function (k) { if (state[k]) query.set(k, state[k]); else query.delete(k); });
      query = query.toString();
      history.replaceState(history.state, '', location.pathname + (query ? '?' + query : '') + location.hash);
    }

    // A link to a task clears any filter that hides it, and opens its details.
    function reveal(id) {
      var task = tasks.filter(function (t) { return t.id === id; })[0];
      if (!task) return;
      if (task.hidden) update({ kind: '', source: '' });
      open(one('details', task));
      task.scrollIntoView();
    }
    // One task open at a time, also where <details name> is not supported.
    function open(d) {
      d.open = true;
      all('.ct-task details').forEach(function (o) { if (o !== d) o.open = false; });
    }
    all('.ct-task summary').forEach(function (s) {
      s.addEventListener('click', function (e) {
        var d = s.parentNode, top = s.getBoundingClientRect().top;
        e.preventDefault();
        if (d.open) d.open = false; else open(d);
        // Closing a task above must not move this one under the pointer.
        scrollBy({ top: s.getBoundingClientRect().top - top, behavior: 'instant' });
      });
    });

    profiles.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-profile');
        update({ profile: v === state.profile ? '' : v });
      });
    });
    kinds.forEach(function (b) {
      b.addEventListener('click', function () { update({ kind: b.getAttribute('data-kind') }); });
    });
    sources.forEach(function (b) {
      b.addEventListener('click', function () { update({ source: b.getAttribute('data-source') }); });
    });
    one('[data-clear]').addEventListener('click', function () {
      update({ kind: '', source: '' });
      kinds[0].focus({ preventScroll: true });
    });
    all('a[href^="#task-"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        history.pushState(null, '', a.getAttribute('href'));
        update({ kind: '', source: '' });
        reveal(location.hash.slice(1));
        // Keyboard users continue from the task they asked for.
        one('summary', document.getElementById(location.hash.slice(1))).focus({ preventScroll: true });
      });
    });
    window.addEventListener('hashchange', function () { reveal(location.hash.slice(1)); });

    function readAddress() {
      state.profile = value('profile', profiles);
      state.kind = value('kind', kinds);
      state.source = value('source', sources);
      render();
    }
    window.addEventListener('popstate', readAddress);
    readAddress();
    if (location.hash) reveal(location.hash.slice(1));
  }

  /* Proposal form */
  function proposal() {
    var form = one('[data-proposal]');
    var steps = all('[data-step]', form), tabs = all('[data-go]', form), last = steps.length - 1;
    var fields = all('[data-field]', form);
    var involves = one('[data-involves]', form), choices = all('.chip', involves);
    var next = one('[data-next]', form), back = one('[data-back]', form);
    var plain = one('[data-plain]', form), plainToggle = one('[data-plain-toggle]', form);
    var send = one('[data-send]', form), sent = one('[data-sent]', form);
    var step = 0, tried = [];

    function involved() {
      var on = choices.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })[0];
      return on ? on.textContent : '';
    }
    function bad(f) {
      // The first choice is existing data only: consent and permits are then optional.
      if (f.hasAttribute('data-only-if-involved') && (!involved() || involved() === choices[0].textContent)) return false;
      return f.value.trim().length < Number(f.getAttribute('data-min'));
    }
    function inStep(n) { return fields.filter(function (f) { return steps[n].contains(f); }); }
    function unanswered(n) { return steps[n].contains(involves) && !involved(); }

    function showErrors() {
      steps.forEach(function (s, n) {
        inStep(n).forEach(function (f) {
          var wrong = !!tried[n] && bad(f);
          f.setAttribute('aria-invalid', wrong ? 'true' : 'false');
          document.getElementById(f.id + '-error').hidden = !wrong;
        });
        if (s.contains(involves)) one('.ct-error', involves).hidden = !(tried[n] && unanswered(n));
      });
    }
    function show(n) {
      step = n;
      steps.forEach(function (s, i) { s.hidden = i !== n; });
      tabs.forEach(function (t, i) { if (i === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
      next.hidden = n === last;
      next.textContent = n === last - 1 ? 'Review the proposal' : 'Continue';
      back.hidden = n === 0;
      sent.textContent = '';
      showErrors();
      if (n === last) review();
    }
    // Going forward stops at the first step that still needs an answer.
    function goTo(n) {
      for (var i = 0; i < n; i += 1) {
        var wrong = inStep(i).filter(bad)[0];
        if (unanswered(i)) wrong = choices[0];
        if (wrong) {
          tried[i] = true;
          show(i);
          wrong.focus();
          return;
        }
      }
      show(n);
      one('h3', steps[n]).focus();
    }

    function review() {
      var title = '', rows = [];
      fields.forEach(function (f) {
        var v = f.value.trim();
        if (f.getAttribute('data-field') === 'title') { v = v.replace(/\s+/g, ' '); title = v; }
        if (f === fields.filter(function (x) { return steps[last - 1].contains(x); })[0]) rows.push(['Involves', involved()]);
        rows.push([f.getAttribute('data-label'), v || 'Not applicable: existing data only']);
      });

      var list = one('[data-summary]', form);
      list.textContent = '';
      rows.forEach(function (r) {
        var div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = r[0];
        dd.textContent = r[1];
        div.appendChild(dt);
        div.appendChild(dd);
        list.appendChild(div);
      });
      plain.textContent = rows.map(function (r) { return r[0] + '\n' + r[1]; }).join('\n\n');

      var body = rows.slice(1).map(function (r) { return '## ' + r[0] + '\n' + r[1]; }).join('\n\n') +
        '\n\nWritten with the proposal form on the Contribute page.';
      var url = issue('Research proposal: ' + title, body);
      var tooLong = url.length > MAX_URL;
      if (tooLong) url = issue('Research proposal: ' + title.slice(0, 200), 'Paste the text of the proposal here.');
      send.href = url;
      one('[data-too-long]', form).hidden = !tooLong;
      if (tooLong) showPlain(true);
    }
    function showPlain(on) {
      plain.hidden = !on;
      plainToggle.setAttribute('aria-expanded', on ? 'true' : 'false');
      plainToggle.textContent = on ? 'Hide the plain text' : 'Show as plain text';
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); if (step < last) goTo(step + 1); });
    form.addEventListener('input', showErrors);
    back.addEventListener('click', function () { show(step - 1); one('h3', steps[step]).focus(); });
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { goTo(i); }); });
    choices.forEach(function (c) {
      c.addEventListener('click', function () {
        choices.forEach(function (o) { press(o, o === c); });
        showErrors();
      });
    });
    plainToggle.addEventListener('click', function () { showPlain(plain.hidden); });
    send.addEventListener('click', function () {
      sent.textContent = 'GitHub has your draft in a new tab. The proposal is filed once you submit it there, and this page keeps your answers until you close it.';
    });
  }

  /* Data checklist */
  function checklist() {
    var box = one('[data-checklist]'), checks = all('input', box);
    var body = box.getAttribute('data-body'), link = one('[data-data-link]', box);

    function render() {
      var missing = checks.filter(function (c) { return !c.checked; });
      var ready = !missing.length, n = 0;
      one('[data-verdict]', box).toggleAttribute('data-ready', ready);
      one('[data-done]', box).textContent = checks.length - missing.length;
      one('[data-result]', box).textContent = ready ? 'Ready to submit'
        : 'Missing: ' + missing.map(function (c) { return c.getAttribute('data-missing'); }).join(', ') + '.';
      one('[data-result-note]', box).textContent = ready
        ? 'Describe the dataset in the issue. A reviewer would still check each answer.'
        : 'You can ask for help with a gap. An honest “unknown” is more useful than a guess.';
      link.textContent = ready ? 'Describe the dataset' : 'Ask about the gaps';
      link.href = issue(ready ? 'Dataset submission: [NAME]' : 'Dataset question: [NAME]',
        body.replace(/^- \[ \]/gm, function () { return checks[n++].checked ? '- [x]' : '- [ ]'; }));
    }
    box.addEventListener('change', render);
    render();
  }
})();
