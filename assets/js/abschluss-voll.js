/* Abschluss-Block ganzer Bildschirm (Progressive Enhancement, Fachkräfte > Finance).
   Ohne dieses Skript ist der Block mindestens so hoch wie der Bildschirm (page-section--finale-voll).
   Mit Skript endet der Core-Black-Bereich genau über dem Seitenende: Höhe = Bildschirm minus Querlink-Zeile minus Footer,
   und der Inhalt sitzt in der Mitte zwischen Unterkante Header und Oberkante Querlink-Zeile.
   Das Skript schreibt nur zwei CSS-Variablen an den Block: --finale-unten und --finale-kopf. */
(function () {
  "use strict";

  var block = document.querySelector("[data-finale-bildschirm]");
  if (!block) {
    return;
  }

  function measureHeight(element) {
    return element ? element.getBoundingClientRect().height : 0;
  }

  function updateFinaleVariables() {
    var below = measureHeight(document.querySelector(".suggestion-row")) + measureHeight(document.querySelector(".site-footer"));
    var head = measureHeight(document.querySelector(".site-header"));
    block.style.setProperty("--finale-unten", below + "px");
    block.style.setProperty("--finale-kopf", head + "px");
  }

  updateFinaleVariables();
  window.addEventListener("resize", updateFinaleVariables);
  window.addEventListener("load", updateFinaleVariables);

  if ("ResizeObserver" in window) {
    var observer = new ResizeObserver(updateFinaleVariables);
    [".suggestion-row", ".site-footer", ".site-header"].forEach(function (selector) {
      var element = document.querySelector(selector);
      if (element) {
        observer.observe(element);
      }
    });
  }
})();
