/* ==========================================================================
   font-switch.js – TEMPORÄR: Schriftvergleich Helvetica / Inter
   Schaltet über die Klasse .font-inter am <html> die CSS-Variable
   --font-family-base um. Die Wahl wird im Browser gemerkt (localStorage),
   damit sie auf allen Seiten gilt. Ohne JavaScript bleibt der Button versteckt.
   Zum Entfernen: siehe Kommentar „TEMPORÄR: Schriftvergleich“ in styles.css.
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "scalez-schrift";
  var INTER_CLASS = "font-inter";
  var FONT_NAMES = { helvetica: "Helvetica", inter: "Inter" };

  var button = document.querySelector("[data-font-switch]");
  if (!button) {
    return;
  }

  /* Gemerkte Schrift lesen (Standard: Helvetica laut Brand-Styleguide) */
  function getSavedFont() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "inter" ? "inter" : "helvetica";
    } catch (error) {
      return "helvetica";
    }
  }

  function saveFont(font) {
    try {
      window.localStorage.setItem(STORAGE_KEY, font);
    } catch (error) {
      // Speichern nicht möglich (z. B. privater Modus): Umschalten klappt trotzdem
    }
  }

  /* Schrift anwenden und Button-Beschriftung anpassen */
  function applyFont(font) {
    document.documentElement.classList.toggle(INTER_CLASS, font === "inter");
    button.textContent = "Schrift: " + FONT_NAMES[font];
    button.setAttribute("aria-pressed", font === "inter" ? "true" : "false");
  }

  /* Zwischen Helvetica und Inter wechseln */
  function switchFont() {
    var nextFont = document.documentElement.classList.contains(INTER_CLASS) ? "helvetica" : "inter";
    applyFont(nextFont);
    saveFont(nextFont);
  }

  applyFont(getSavedFont());
  button.hidden = false;
  button.addEventListener("click", switchFont);
})();
