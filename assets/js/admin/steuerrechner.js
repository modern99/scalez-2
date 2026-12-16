/* steuerrechner.js (Admin): Stand der Tarife und Abzüge je Jahr. Im Entwurf mit Beispielwerten. */
(function () {
  'use strict';
  var A = window.Admin, $ = function (id) { return document.getElementById(id); };
  /* Stand der Tarifdateien 2027 bei der ESTV am 16.12.2026 */
  var OFFEN = ['BL', 'SG', 'SZ', 'TG', 'ZH'];
  var ALLE = 'AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH'.split(' ');
  var WERTE = {
    2026: { ahv: 5.3, alv: 1.1, nbu: 1.2, max: 148200, eintritt: 22680, koordination: 26460, obergrenze: 90720, minimum: 3780 },
    2027: { ahv: 5.3, alv: 1.1, nbu: 1.2, max: 148200, eintritt: 23040, koordination: 26880, obergrenze: 92160, minimum: 3840 }
  };
  $('tarif-stand').textContent = 'Für 2027 sind ' + (ALLE.length - OFFEN.length) + ' von ' + ALLE.length + ' Kantonen veröffentlicht. Die neuen Tarife gelten ab 1. Januar. Wo noch keiner da ist, rechnet der Rechner mit 2026 weiter.';
  $('kantone').innerHTML = ALLE.map(function (k) {
    var offen = OFFEN.indexOf(k) >= 0;
    return '<li' + (offen ? ' class="ist-offen"' : '') + '><strong>' + k + '</strong> ' + (offen ? 'noch 2026' : '2027 bereit') + '</li>';
  }).join('');
  function zeigen() {
    var j = $('jahr').value;
    Object.keys(WERTE[j]).forEach(function (k) { $(k).value = WERTE[j][k]; });
    $('jahr-hinweis').textContent = j === '2026' ? 'Diese Werte sind gerade aktiv.' : 'Aktiv ab 1. Januar 2027. BVG-Werte laut AHV-Merkblatt 1.2027, die übrigen Sätze sind dort nicht als geändert aufgeführt.';
  }
  $('jahr').addEventListener('change', zeigen);
  $('abzuege').addEventListener('submit', function (ev) {
    ev.preventDefault();
    Object.keys(WERTE[$('jahr').value]).forEach(function (k) { WERTE[$('jahr').value][k] = Number($(k).value); });
    A.melde('Abzüge für ' + $('jahr').value + ' gespeichert.');
  });
  zeigen();
})();
