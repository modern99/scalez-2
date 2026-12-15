/* ==========================================================================
   WORT-PASST (15.12.2026, Design «Alles Sand»)
   Wörter werden nie getrennt (design-sand.css: hyphens: none). Auf schmalen
   Bildschirmen kann ein langes Wort («Gebäudeautomation», «Markteinschätzung»)
   dann breiter sein als sein Platz. Dieses Skript verkleinert nur die
   betroffenen Überschriften schrittweise, bis das längste Wort hineinpasst.
   Alle anderen Überschriften bleiben unverändert.
   ========================================================================== */
(function () {
  var SELECTOR = 'main h1, main h2, main h3, main h4';
  var MIN_PX = 14;

  function passt(el) {
    return el.scrollWidth <= el.clientWidth + 1;
  }

  function anpassen() {
    var titel = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < titel.length; i++) {
      var el = titel[i];
      el.style.fontSize = '';                       // zuerst Originalgrösse
      if (!el.clientWidth || passt(el)) continue;
      var size = parseFloat(getComputedStyle(el).fontSize);
      while (size > MIN_PX && !passt(el)) {
        size -= 1;
        el.style.fontSize = size + 'px';
      }
    }
  }

  var timer;
  function spaeter() {
    clearTimeout(timer);
    timer = setTimeout(anpassen, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', anpassen);
  } else {
    anpassen();
  }
  window.addEventListener('load', anpassen);         // nach Schriften und Bildern
  window.addEventListener('resize', spaeter);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(anpassen);
})();
