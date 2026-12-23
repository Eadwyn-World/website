/* Home: choosing a shared property dims the domains that do not have it. */
(function () {
  'use strict';

  var chips = Array.from(document.querySelectorAll('[data-property]'));
  var domains = Array.from(document.querySelectorAll('[data-properties]'));
  var result = document.querySelector('[data-hm-result]');

  function choose(chip) {
    var property = chip.dataset.property;
    var names = [];

    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
    domains.forEach(function (d) {
      var shares = !property || d.dataset.properties.split('|').includes(property);
      d.toggleAttribute('data-dim', !shares);
      if (shares) names.push(d.querySelector('h3').textContent);
    });
    result.textContent = property
      ? property + ', ' + names.length + ' of ' + domains.length + ' domains: ' + names.join(', ')
      : 'Showing all ' + domains.length + ' domains';
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { choose(chip); });
  });
  document.querySelectorAll('[data-hm-filter]').forEach(function (el) { el.hidden = false; });
}());
