/* stelle-vorauswahl.js (16.12.2026, Wunsch Max): Bewerben-Seite.
   Kommt man über «Jetzt bewerben» einer Stellenanzeige (Link .../bewerben/?stelle=<Titel>#bewerbung),
   steht der Stellentitel schon im Feld «Position» (#kf-position). Der Anker #bewerbung führt direkt zum Formular.
   Nur Text, höchstens 150 Zeichen; ein schon ausgefülltes Feld wird nicht überschrieben. */
(function () {
  'use strict';
  var feld = document.getElementById('kf-position');
  if (!feld || feld.value) return;
  var stelle = new URLSearchParams(window.location.search).get('stelle');
  if (!stelle) return;
  stelle = stelle.replace(/\s+/g, ' ').trim().slice(0, 150);
  if (!stelle) return;
  feld.value = stelle;
  var hinweis = document.getElementById('kf-position-hinweis');
  if (hinweis) hinweis.hidden = false;
}());
