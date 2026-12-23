/* Contributor note: writes the note from the form, and filters the sample ledger.
   Nothing is stored or sent. The visitor's words only ever reach the page through textContent. */
(function () {
  'use strict';

  function one(s, root) { return (root || document).querySelector(s); }
  function all(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function press(b, on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function pressed(b) { return b.getAttribute('aria-pressed') === 'true'; }
  function join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  all('[data-no-js]').forEach(function (e) { e.hidden = true; });
  all('[data-js]').forEach(function (e) { e.hidden = false; });
  noteForm();
  if (one('[data-kinds]')) ledger();

  function noteForm() {
    var form = one('[data-note-form]'), email = form.getAttribute('data-email');
    var nameIn = one('#pf-name'), ownIn = one('#pf-own'), skillsIn = one('#pf-expertise'), githubIn = one('#pf-github');
    var inputs = [nameIn, ownIn, skillsIn, githubIn];
    var roleBox = one('[data-choices="roles"]', form), ownChip = one('[data-own]', form);
    var send = one('[data-send]', form), status = one('[data-status]', form), plain = one('[data-plain]', form);
    var finished = false; // after a copy or an email, the preview drops the parts that were skipped
    var tried = false;    // after a first attempt, missing answers stay marked until they are given

    function text(input) {
      var v = input.value.replace(/\s+/g, ' ').trim();
      return v.toWellFormed ? v.toWellFormed() : v; // encodeURIComponent refuses half an emoji
    }
    function chosen(name) { return all('[data-choices="' + name + '"] .chip', form).filter(pressed); }
    function ownRole() { return text(ownIn).replace(/[.\s]+$/, ''); }
    function words(b) { return b.getAttribute('data-text'); }
    // "Animal Communication" reads "animal communication" in a sentence; "AI" stays as it is
    function lower(s) { return s.split(' ').map(function (w) { return w === w.toUpperCase() ? w : w.toLowerCase(); }).join(' '); }

    function read() {
      return {
        name: text(nameIn),
        roles: chosen('roles').map(function (b) { return b === ownChip ? ownRole() : words(b); }),
        skills: text(skillsIn).replace(/\.$/, '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        fields: chosen('fields').map(function (b) { return lower(words(b)); }),
        collaborations: chosen('collaborations').map(words),
        // Accepts a username, @username or the address of the profile
        github: text(githubIn).replace(/[?#].*$/, '').replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/\/$/, '')
      };
    }

    // The note as pieces: [words, true when they stand for something not filled in]
    function sentences(d, withBlanks) {
      var out = [];
      function part(before, list, blank, after) {
        if (!list.length && !withBlanks) return;
        out.push([before, false], list.length ? [join(list), false] : [blank, true]);
        if (after) out.push([after, false]);
      }
      part('is ', d.roles.map(function (r) { return r || '[YOUR OTHER ROLE]'; }), '[ONE OR MORE ROLES]', '');
      part(', with expertise in ', d.skills, '[AREAS OF EXPERTISE]', '');
      out.push(['.', false]);
      part(d.fields.length === 1 ? ' The main research interest is ' : ' Research interests are ', d.fields, '[FIELDS]', '.');
      part(' Open to ', d.collaborations, '[KINDS OF COLLABORATION]', '.');
      return out;
    }
    function plainNote(d) {
      return d.name + ' ' + sentences(d, false).map(function (p) { return p[0]; }).join('') +
        (d.github ? '\n\nGitHub: github.com/' + d.github : '');
    }

    function problems(d) {
      var list = [];
      if (!d.name) list.push({ need: 'a name', at: nameIn });
      if (!d.roles.length) list.push({ need: 'at least one role', at: roleBox });
      if (pressed(ownChip) && !ownRole()) list.push({ need: 'your other role in a few words', at: ownIn });
      if (d.github && !/^(?=.{1,39}$)[a-z\d](-?[a-z\d])*$/i.test(d.github)) list.push({ fix: 'The GitHub username can hold only letters, digits and single hyphens, 39 characters at most. Correct it or leave it empty.', at: githubIn });
      return list;
    }
    function mark(list) {
      var at = tried ? list.map(function (p) { return p.at; }) : [];
      [nameIn, ownIn, githubIn].forEach(function (i) {
        if (at.indexOf(i) < 0) i.removeAttribute('aria-invalid'); else i.setAttribute('aria-invalid', 'true');
      });
      roleBox.toggleAttribute('data-missing', at.indexOf(roleBox) >= 0);
      [nameIn, roleBox, ownIn, githubIn].forEach(function (e) { one('#' + e.id + '-error').hidden = at.indexOf(e) < 0; });
    }

    function render() {
      var d = read(), nameOut = one('[data-name]'), noteOut = one('[data-note]'), githubOut = one('[data-github]');
      nameOut.textContent = d.name || '[YOUR NAME]';
      nameOut.classList.toggle('pf-blank', !d.name);
      noteOut.textContent = '';
      sentences(d, !finished).forEach(function (p) {
        var span = document.createElement('span');
        span.textContent = p[0];
        if (p[1]) span.className = 'pf-blank';
        noteOut.appendChild(span);
      });
      githubOut.textContent = d.github || '[USERNAME]';
      githubOut.classList.toggle('pf-blank', !d.github);
      one('[data-github-row]').hidden = finished && !d.github;
      one('#pf-own-field').hidden = !pressed(ownChip);
      ownChip.setAttribute('aria-expanded', pressed(ownChip) ? 'true' : 'false');
      mark(problems(d));
      send.href = 'mailto:' + email +
        '?subject=' + encodeURIComponent('Please list me in the contributor directory' + (d.name ? ': ' + d.name : '')) +
        '&body=' + encodeURIComponent(plainNote(d).replace(/\n/g, '\r\n'));
    }
    function changed() {
      finished = false;
      status.textContent = '';
      plain.hidden = true;
      render();
    }

    // True when the note can go out. Otherwise says what is missing and moves there.
    function ready() {
      var list = problems(read());
      tried = true;
      finished = !list.length;
      plain.hidden = true;
      render();
      if (finished) return true;
      var needs = list.filter(function (p) { return p.need; }).map(function (p) { return p.need; });
      status.textContent = (needs.length ? 'Still needed: ' + join(needs) + '. ' : '') +
        list.map(function (p) { return p.fix || ''; }).join('');
      var at = list[0].at;
      (at === roleBox ? one('.chip', roleBox) : at).focus();
      return false;
    }

    function copyOldWay(value) {
      var box = document.createElement('textarea'), from = document.activeElement, done = false;
      box.value = value;
      box.setAttribute('readonly', '');
      box.className = 'pf-sr';
      document.body.appendChild(box);
      box.select();
      try { done = document.execCommand('copy'); } catch (e) { /* the note is shown instead */ }
      box.remove();
      if (from) from.focus({ preventScroll: true });
      return done;
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('input', changed);
    all('.chip', form).forEach(function (b) {
      b.addEventListener('click', function () { press(b, !pressed(b)); changed(); });
    });
    send.addEventListener('click', function (e) {
      if (!ready()) { e.preventDefault(); return; }
      status.textContent = 'Your email program should open with the note in it. Nothing goes out until you send it there. If nothing opened, copy the note and write to ' + email + '.';
    });
    one('[data-copy]', form).addEventListener('click', function () {
      if (!ready()) return;
      var value = plainNote(read());
      function said(ok) {
        plain.textContent = value;
        plain.hidden = ok;
        status.textContent = ok ? 'The note is copied. Paste it wherever you like.' : 'This browser did not allow copying. Select the text below and copy it.';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () { said(true); }, function () { said(copyOldWay(value)); });
      } else {
        said(copyOldWay(value));
      }
    });
    one('[data-clear]', form).addEventListener('click', function () {
      inputs.forEach(function (i) { i.value = ''; });
      all('.chip', form).forEach(function (b) { press(b, false); });
      tried = false;
      changed();
      status.textContent = 'Everything is cleared.';
    });
    // Some browsers put typed words back after a reload or the back button
    window.addEventListener('pageshow', render);
    render();
  }

  /* Sample ledger */
  function ledger() {
    var buttons = all('[data-kind]'), entries = all('[data-entry]'), count = one('[data-kind-count]');
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.getAttribute('data-kind'), n = 0;
        buttons.forEach(function (o) { press(o, o === b); });
        entries.forEach(function (e) {
          e.hidden = !!kind && e.getAttribute('data-entry') !== kind;
          if (!e.hidden) n += 1;
        });
        count.textContent = 'Showing ' + n + ' of ' + entries.length + ' entries.';
      });
    });
  }
})();
