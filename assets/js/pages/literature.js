/* The map of Veymara: turns the region links into toggle buttons and shows one text at a time. */
(function () {
  'use strict';

  var map = document.querySelector('[data-regions]');
  if (!map) return;

  var regions = Array.from(map.querySelectorAll('a.lt-region')).map(function (link) {
    var id = link.hash.slice(1);
    var button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.textContent = link.textContent;
    button.setAttribute('aria-controls', id);
    link.replaceWith(button);
    return {
      button: button,
      panel: document.getElementById(id),
      mark: map.querySelector('[data-mark="' + id.replace('region-', '') + '"]')
    };
  });

  function show(current) {
    regions.forEach(function (region) {
      var on = region === current;
      region.button.setAttribute('aria-pressed', String(on));
      region.panel.hidden = !on;
      region.mark.classList.toggle('is-on', on);
    });
  }

  regions.forEach(function (region) {
    region.button.addEventListener('click', function () { show(region); });
  });

  // A link such as /literature#region-pods opens on that place.
  show(regions.find(function (region) { return '#' + region.panel.id === location.hash; }) || regions[0]);
})();
