/* FAQ: Platz für die grösste Antwort reservieren, auf ALLEN FAQ-Abschnitten der Website (Q 14.12.2026, E171).
   Öffnet sich eine Antwort, schiebt sie sonst alles darunter nach unten und die Seite springt.
   Darum bekommt jeder Abschnitt (.page-section) mit aufklappbaren FAQ-Zeilen (details.mb2-faq__row, details.faq-item, details.faq-qa__row)
   eine feste Mindesthöhe: Abschnitt mit allen Fragen geschlossen + höchste Antwort. Der Inhalt bleibt oben ausgerichtet, Titel und Liste
   stehen beim Öffnen und Schliessen an derselben Stelle, unten bleibt Leerraum in der Hintergrundfarbe des Abschnitts (kein Zentrieren).
   Reserviert wird eine Antwort pro name-Gruppe bzw. pro Liste (alle FAQ-Listen sind Gruppen, es ist immer nur eine Antwort offen).
   Gemessen wird an unsichtbaren Kopien der Zeilen, damit nichts auf- und zuklappt und kein Ereignis ausgelöst wird.
   Neu berechnet beim Laden, nach dem Laden der Schrift und bei Grössenänderung des Fensters (Antworten brechen anders um).
   Zusatz (CLAUDE.md 4.5): Ohne JavaScript fehlt nur die Reserve, die Seite funktioniert. */
/* AUSGESCHALTET (14.12.2026, Rollo: grosser leerer Bereich unter FAQ-Abschnitten mit wenigen Fragen, «sofort fixen»).
   Die Reserve setzt keine Mindesthöhe mehr und entfernt eine früher gesetzte. Wieder einschalten: RESERVE_AKTIV = true.
   Sicherung der Fassung davor: docs/archiv/faq-platz-reserve-vor-aus.js. */
(function () {
  'use strict';
  var RESERVE_AKTIV = false;
  var ROWS = 'details.mb2-faq__row, details.faq-item, details.faq-qa__row';
  var ANSWER = '.mb2-faq__answer, .faq-item__answer, .faq-qa__answer';

  function childRows(list) {
    return Array.prototype.filter.call(list.children, function (el) {
      return el.matches(ROWS);
    });
  }

  function openAnswerHeight(list) {
    var sum = 0;
    childRows(list).forEach(function (row) {
      if (!row.open) return;
      var own = row.querySelector(':scope > ' + ANSWER.split(', ').join(', :scope > '));
      if (own) sum += own.getBoundingClientRect().height;
    });
    return sum;
  }

  function tallestAnswer(list) {
    var probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.setAttribute('inert', '');
    probe.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:' + list.getBoundingClientRect().width + 'px';
    childRows(list).forEach(function (row) {
      var copy = row.cloneNode(true);
      copy.removeAttribute('name');
      copy.setAttribute('open', '');
      probe.appendChild(copy);
    });
    list.parentNode.appendChild(probe);
    var tallest = 0;
    Array.prototype.forEach.call(probe.querySelectorAll(ANSWER), function (answer) {
      tallest = Math.max(tallest, answer.getBoundingClientRect().height);
    });
    list.parentNode.removeChild(probe);
    return tallest;
  }

  function update(section, lists) {
    section.style.minHeight = '';
    var open = 0;
    var reserve = 0;
    var groups = {};
    lists.forEach(function (list, i) {
      open += openAnswerHeight(list);
      // Listen mit gleicher name-Gruppe (z. B. zwei Spalten): es ist nur eine Antwort offen, also zählt die höchste, nicht die Summe
      var first = childRows(list)[0];
      var key = (first && first.getAttribute('name')) || 'liste-' + i;
      groups[key] = Math.max(groups[key] || 0, tallestAnswer(list));
    });
    Object.keys(groups).forEach(function (key) { reserve += groups[key]; });
    var closed = section.getBoundingClientRect().height - open;
    section.style.minHeight = Math.ceil(closed + reserve) + 'px';
  }

  function updateAll() {
    if (!RESERVE_AKTIV) {
      Array.prototype.forEach.call(document.querySelectorAll('.page-section'), function (el) {
        if (el.style.minHeight && el.querySelector('details.mb2-faq__row, details.faq-item, details.faq-qa__row')) el.style.minHeight = '';
      });
      return;
    }
    var sections = [];
    var listsOf = [];
    Array.prototype.forEach.call(document.querySelectorAll(ROWS), function (row) {
      var list = row.parentElement;
      var section = row.closest('.page-section');
      if (!list || !section) return;
      var i = sections.indexOf(section);
      if (i < 0) { sections.push(section); listsOf.push([list]); }
      else if (listsOf[i].indexOf(list) < 0) listsOf[i].push(list);
    });
    sections.forEach(function (section, i) { update(section, listsOf[i]); });
  }

  var frame = 0;
  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(function () {
      frame = 0;
      updateAll();
    });
  }

  function init() {
    updateAll();
    window.addEventListener('load', updateAll);
    window.addEventListener('resize', schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateAll);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
