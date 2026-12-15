/* Modulbibliothek 3 (intern): Hintergrund jedes Designs per Knopf wechseln. Ohne JavaScript bleiben die Knöpfe versteckt.
   Eigene Datei, weil module-demo-inline.js Neutral Grey nicht kennt. Keine Animation. */
(function () {
  var BACKGROUNDS = ['dark', 'paper', 'white', 'highlight', 'mud', 'light-orange', 'slate', 'neutral'];

  function setBackground(section, name) {
    BACKGROUNDS.forEach(function (b) { section.classList.remove('page-section--' + b); });
    section.classList.add('page-section--' + name);
  }

  function init() {
    document.querySelectorAll('[data-mb3]').forEach(function (section) {
      var group = section.querySelector('.mb3-switch');
      if (!group) return;
      var current = BACKGROUNDS.find(function (b) { return section.classList.contains('page-section--' + b); });
      group.hidden = false;
      group.querySelectorAll('button').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.bg === current));
        button.addEventListener('click', function () {
          setBackground(section, button.dataset.bg);
          group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
        });
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
