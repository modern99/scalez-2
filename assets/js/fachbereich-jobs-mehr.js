/* ==========================================================================
   fachbereich-jobs-mehr.js - «Weitere Jobs anzeigen» auf den Fachbereichsseiten (Unternehmen > Bauwesen, 11.12.2026)
   Progressive Enhancement (CLAUDE.md 4.5): Alle Jobcards stehen im HTML. Ohne JavaScript sind alle sichtbar und der Knopf
   bleibt versteckt. Mit JavaScript sind nur die Karten ohne Klasse fb-mandate__extra sichtbar; der Knopf [data-mandate-mehr]
   blendet die übrigen ein und verschwindet danach. Die Karten werden nicht erzeugt oder nachgeladen.
   ========================================================================== */
(function () {
  "use strict";
  function init() {
    var button = document.querySelector("[data-mandate-mehr]");
    if (!button) { return; }
    var list = document.getElementById(button.getAttribute("aria-controls"));
    if (!list) { return; }
    var extras = list.querySelectorAll(".fb-mandate__extra");
    if (!extras.length) { return; }
    extras.forEach(function (item) { item.hidden = true; });
    button.hidden = false;
    button.addEventListener("click", function () {
      extras.forEach(function (item) { item.hidden = false; });
      button.setAttribute("aria-expanded", "true");
      button.hidden = true;
      var link = extras[0].querySelector("a");
      if (link) { link.focus(); }
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
