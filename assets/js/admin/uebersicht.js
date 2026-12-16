/* uebersicht.js: Startseite des Admin-Bereichs (vier Karten, Begrüssung, Hinweise) */
(function () {
  'use strict';
  var A = window.Admin, jobs = A.Daten.liste('jobs'), blog = A.Daten.liste('blog');
  var h = new Date().getHours();
  document.getElementById('gruss').textContent = (h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend') + ', ' + A.NUTZER.name + '.';

  function zaehle(liste, status) { return liste.filter(function (e) { return A.statusVon(e) === status; }).length; }
  var bald = zaehle(jobs, 'bald'), ab = zaehle(jobs, 'abgelaufen'), jobsLive = zaehle(jobs, 'live') + bald;
  function teile(t) { return t.filter(Boolean).join(' · '); }
  function wenn(n, text) { return n ? n + ' ' + text : ''; }
  document.getElementById('jobs-stand').textContent = teile([jobsLive + ' live', wenn(ab, 'abgelaufen'), wenn(zaehle(jobs, 'entwurf'), zaehle(jobs, 'entwurf') === 1 ? 'Entwurf' : 'Entwürfe')]);
  document.getElementById('blog-stand').textContent = teile([zaehle(blog, 'live') + ' live', wenn(zaehle(blog, 'entwurf'), zaehle(blog, 'entwurf') === 1 ? 'Entwurf' : 'Entwürfe')]);

  var hinweise = [];
  if (bald) hinweise.push(['kalender', A.mehrzahl(bald, 'Stelle läuft', 'Stellen laufen') + ' in den nächsten ' + A.BALD_TAGE + ' Tagen ab', 'jobs/?status=bald', 'Fristen ansehen']);
  if (ab) hinweise.push(['achtung', A.mehrzahl(ab, 'Stelle ist', 'Stellen sind') + ' abgelaufen und nicht mehr auf der Website', 'jobs/?status=abgelaufen', 'Prüfen']);
  var box = document.getElementById('hinweise');
  box.hidden = !hinweise.length;
  box.querySelector('ul').innerHTML = hinweise.map(function (x) {
    return '<li>' + A.icon(x[0]) + '<span>' + x[1] + '</span><a href="' + x[2] + '">' + x[3] + '</a></li>';
  }).join('');
})();
