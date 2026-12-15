/* ==========================================================================
   contact-switch.js – Zusatz für den Umschalter auf /kontakt/
   Progressive Enhancement (CLAUDE.md 4.5): Der Umschalter funktioniert ohne
   JavaScript (Radio-Buttons + CSS). Dieses Skript wählt nur die passende
   Zielgruppe vor, wenn die Adresse mit #fachkraefte oder #unternehmen endet.
   ========================================================================== */
(function () {
  "use strict";

  var RADIO_BY_HASH = {
    "#fachkraefte": "zielgruppe-fachkraefte",
    "#unternehmen": "zielgruppe-unternehmen"
  };

  // Wählt die Zielgruppe passend zum Anker in der Adresse
  function selectAudienceFromHash() {
    var radioId = RADIO_BY_HASH[window.location.hash];
    var radio = radioId && document.getElementById(radioId);
    if (radio) {
      radio.checked = true;
    }
  }

  selectAudienceFromHash();
  window.addEventListener("hashchange", selectAudienceFromHash);
})();
