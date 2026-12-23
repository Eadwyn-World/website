// Manifesto: choosing a part sets the title of the prefilled GitHub issue.
(function () {
  'use strict';
  var root = document.querySelector('[data-disagree]');
  if (!root) return;
  var send = root.querySelector('[data-send]');
  var title = root.querySelector('[data-title]');
  var chips = Array.prototype.slice.call(root.querySelectorAll('[data-issue]'));

  function choose(chip) {
    var text = 'Manifesto: ' + chip.getAttribute('data-issue');
    var url = new URL(send.href);
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
    title.textContent = text;
    send.href = url.origin + url.pathname + '?title=' + encodeURIComponent(text) + '&body=' + encodeURIComponent(url.searchParams.get('body'));
  }
  chips.forEach(function (chip) { chip.addEventListener('click', function () { choose(chip); }); });
  Array.prototype.forEach.call(root.querySelectorAll('[data-js]'), function (el) { el.hidden = false; });
  choose(chips[0]);
})();
