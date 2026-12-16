/* vorlage.js: gemeinsames Verhalten der Vorlagen für Stelle und Artikel
   (laden, Prüfliste, Vorschau, speichern, veröffentlichen, löschen). */
window.AdminVorlage = function (o) {
  'use strict';
  var A = window.Admin, form = document.getElementById('vorlage'), slug = A.param('slug');
  var original = slug ? A.Daten.finde(o.art, slug) : null;
  var versucht = false, geaendert = false, live = !!original && original.status === 'live';
  var $ = function (id) { return document.getElementById(id); };

  if (slug && !original) {
    $('inhalt').innerHTML = '<h1>Nicht gefunden</h1><p class="admin-lede">Diesen Eintrag gibt es nicht mehr. Vielleicht wurde er gelöscht.</p><a class="button button--secondary admin-knopf" href="../' + o.art + '/">Zur Übersicht</a>';
    return;
  }
  /* zu einer Live-Seite kann es gespeicherte, noch nicht veröffentlichte Änderungen geben (entwurf) */
  var eintrag = JSON.parse(JSON.stringify((original && original.entwurf) || original || o.leer()));
  delete eintrag.entwurf;
  if (original && original.entwurf && original.frist > eintrag.frist) eintrag.frist = original.frist; /* zwischenzeitlich verlängert */

  function kopfZeigen() {
    $('seitentitel').textContent = original ? o.wort + ' bearbeiten' : 'Neue' + (o.maennlich ? 'r ' : ' ') + o.wort;
    $('mehr').hidden = !original;
    $('veroeffentlichen').textContent = live ? 'Änderungen veröffentlichen' : 'Veröffentlichen';
    $('status').innerHTML = original ? A.statusPille(A.statusVon(original)) + (original.entwurf ? ' <button type="button" class="admin-leise" id="verwerfen">Änderungen verwerfen</button><p class="admin-klein">Du siehst deine gespeicherten Änderungen. Auf der Website steht noch die bisherige Fassung.</p>' : '') : '';
  }
  $('status').addEventListener('click', function (ev) {
    if (!ev.target.closest('#verwerfen')) return;
    A.dialog({ titel: 'Änderungen verwerfen?', ja: 'Verwerfen', gefahr: true, inhalt: '<p>Du siehst danach wieder die Fassung, die auf der Website steht.</p>' }).then(function (ja) {
      if (ja) A.Daten.aendern(o.art, [original.slug], function (e) { delete e.entwurf; }).then(function () { geaendert = false; location.reload(); });
    });
  });
  kopfZeigen();
  o.fuellen(eintrag, live);

  function lesen() {
    var e = o.lesen(Object.assign({}, eintrag));
    e.slug = live ? original.slug : A.slugAus(e.titel);
    return e;
  }
  function doppelt(e) { var d = A.Daten.finde(o.art, e.slug); return d && d !== original; }
  /* Titel und Beschreibung, wie sie bei Google stehen. Richtwerte aus dem GEO-Cheatsheet. */
  var TITEL_MAX = 60, TEXT_MIN = 120, TEXT_MAX = 160;
  function kuerzen(text, max) { return text.length <= max ? text : text.slice(0, max).replace(/[\s|,]+\S*$/, '').replace(/[\s|,]+$/, '') + ' ...'; }
  function googleZeigen(e) {
    var g = o.google(e);
    $('google-pfad').textContent = 'www.scale-z.ch › ' + o.pfad + (e.slug ? ' › ' + e.slug : '');
    $('google-titel').textContent = kuerzen((e.titel || 'Titel') + g.zusatz, TITEL_MAX);
    $('google-text').textContent = kuerzen(g.text || 'Hier steht die Beschreibung.', TEXT_MAX);
    $('titel-zahl').textContent = e.titel.length + ' Zeichen, ideal sind höchstens ' + TITEL_MAX + '.';
    $('text-zahl').textContent = (g.ersatz ? 'Er hat ' : '') + g.text.length + ' Zeichen, ideal sind ' + TEXT_MIN + ' bis ' + TEXT_MAX + '.';
  }
  function googlePruefen(e, p) {
    var g = o.google(e), n = g.text.length, lang = e.titel.length > TITEL_MAX;
    if (lang) p.push({ stufe: 'tipp', feld: 'f-titel', text: 'Der Titel ist lang. Google kürzt ihn wahrscheinlich' });
    if (n > TEXT_MAX) p.push({ stufe: 'tipp', feld: g.feld, text: g.ersatz ? 'Der Kurzbeschrieb ist für Google zu lang. Schreib eine Google-Beschreibung' : 'Die Beschreibung für Google ist lang. Google kürzt sie wahrscheinlich' });
    else if (n && n < TEXT_MIN) p.push({ stufe: 'tipp', feld: g.feld, text: 'Die Beschreibung für Google darf etwas länger sein' });
    else if (n && e.titel && !lang) p.push({ stufe: 'ok', text: 'Titel und Beschreibung passen für Google' });
  }
  function pruefen(e) {
    var p = o.pruefen(e, original);
    googlePruefen(e, p);
    if (e.titel && doppelt(e)) p.push({ stufe: 'fehlt', feld: 'f-titel', text: 'Diesen Titel gibt es schon. Ergänze zum Beispiel den Ort oder ein Stichwort.' });
    return p;
  }
  function auffrischen() {
    var e = lesen(), p = pruefen(e), offen = p.filter(function (x) { return x.stufe === 'fehlt'; });
    $('adresse').textContent = 'www.scale-z.ch/' + o.pfad + '/' + (e.slug || '...') + '/';
    googleZeigen(e);
    $('pruefung').innerHTML = p.map(function (x) {
      return '<li class="admin-pruef admin-pruef--' + x.stufe + '">' + A.icon(x.stufe === 'ok' ? 'haken' : x.stufe === 'tipp' ? 'info' : 'achtung') + (x.ebene ? '<span class="admin-ebene">' + x.ebene + '</span>' : '') + (x.feld && x.stufe !== 'ok' ? '<a href="#' + x.feld + '">' + A.esc(x.text) + '</a>' : '<span>' + A.esc(x.text) + '</span>') + '</li>';
    }).join('');
    $('pruef-stand').textContent = offen.length ? A.mehrzahl(offen.length, 'Angabe fehlt', 'Angaben fehlen') + ' noch' : 'Bereit zum Veröffentlichen';
    form.querySelectorAll('[aria-invalid]').forEach(function (n) { n.removeAttribute('aria-invalid'); });
    if (versucht) offen.forEach(function (x) { var n = x.feld && $(x.feld); if (n) n.setAttribute('aria-invalid', 'true'); });
    return offen;
  }
  function weg(text) { geaendert = false; A.meldeNachWechsel(text); location.href = '../' + o.art + '/' + (location.protocol === 'file:' ? 'index.html' : ''); }

  form.addEventListener('input', function () { geaendert = true; auffrischen(); });
  form.addEventListener('change', function () { geaendert = true; auffrischen(); });
  window.addEventListener('beforeunload', function (ev) { if (geaendert) ev.preventDefault(); });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });

  $('pruefung').addEventListener('click', function (ev) {
    var l = ev.target.closest('a');
    if (!l) return;
    ev.preventDefault();
    var n = $(l.getAttribute('href').slice(1));
    n.focus({ preventScroll: true });
    n.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('entwurf-speichern').addEventListener('click', function () {
    var e = lesen();
    if (!e.slug) { versucht = true; $('f-titel').setAttribute('aria-invalid', 'true'); $('f-titel').focus(); return A.melde('Ein Entwurf braucht mindestens einen Titel.'); }
    if (doppelt(e)) { $('f-titel').focus(); return A.melde('Diesen Titel gibt es schon. Bitte ändere ihn leicht.'); }
    /* nach dem Speichern bleibt man auf der Seite und kann weiterschreiben */
    function gespeichert(text) {
      original = A.Daten.finde(o.art, e.slug);
      geaendert = false;
      history.replaceState(null, '', '?slug=' + encodeURIComponent(e.slug));
      kopfZeigen();
      auffrischen();
      A.melde(text);
    }
    if (live) return A.Daten.aendern(o.art, [original.slug], function (x) { x.entwurf = e; }).then(function () { gespeichert('Änderungen als Entwurf gespeichert. Die Website bleibt vorerst gleich.'); });
    e.status = 'entwurf';
    A.Daten.speichern(o.art, e, original && original.slug).then(function () { gespeichert('Entwurf gespeichert. Er ist nur hier sichtbar.'); });
  });
  $('veroeffentlichen').addEventListener('click', function () {
    versucht = true;
    var offen = auffrischen();
    if (offen.length) {
      var n = $(offen[0].feld);
      if (n) n.focus();
      return A.melde(A.mehrzahl(offen.length, 'Angabe fehlt', 'Angaben fehlen') + ' noch. Sie sind in der Prüfliste aufgeführt.');
    }
    var e = lesen();
    e.status = 'live';
    if (o.vorVeroeffentlichen) o.vorVeroeffentlichen(e, original);
    e.publiziert = e.publiziert || A.isoHeute();
    A.Daten.speichern(o.art, e, original && original.slug).then(function () { weg('«' + e.titel + '» veröffentlicht. In einigen Minuten live.'); });
  });
  $('loeschen').addEventListener('click', function () {
    A.dialog({ titel: o.wort + ' löschen?', ja: 'Endgültig löschen', gefahr: true, inhalt: A.titelListe([original]) + (live ? '<p>Die Seite verschwindet von der Website' + (o.art === 'jobs' ? ' und aus Google Jobs' : '') + '.</p>' : '') })
      .then(function (ja) { if (ja) A.Daten.loeschen(o.art, [original.slug]).then(function () { weg('«' + original.titel + '» gelöscht.'); }); });
  });

  /* ---------- Vorschau: eigene Ansicht über der ganzen Seite, zeigt die echte Seite der Website mit den Eingaben ---------- */
  var vorschau = $('vorschau'), rahmen = $('vorschau-rahmen'), buehne = $('vorschau-buehne'), bereit = false;
  var ansichten = document.querySelectorAll('[data-ansicht]'), ansicht = window.innerWidth < 768 ? 'handy' : 'computer';
  function vorschauFuellen() { if (bereit) { o.vorschau(lesen(), rahmen.contentDocument); rahmen.contentWindow.dispatchEvent(new Event('resize')); } }
  /* Gerät um den Rahmen: MacBook oder iPhone, reine Dekoration (nur intern im Admin). Form und Masse stehen in admin.css. */
  var geraet = document.createElement('div');
  geraet.className = 'geraet';
  geraet.innerHTML = '<div class="geraet__gehaeuse"><div class="geraet__bildschirm">' +
    '<div class="geraet__menue" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg><strong>Safari</strong><span>Ablage</span><span>Bearbeiten</span><span>Darstellung</span></div>' +
    '<div class="geraet__status" aria-hidden="true"><span>9:41</span><svg viewBox="0 0 78 14" fill="currentColor"><rect x="0" y="9" width="3" height="4" rx="1"/><rect x="5" y="6.5" width="3" height="6.5" rx="1"/><rect x="10" y="3.5" width="3" height="9.5" rx="1"/><rect x="15" y="0.5" width="3" height="12.5" rx="1"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M25 5.2a10.5 10.5 0 0 1 15 0"/><path d="M28 8.4a6.3 6.3 0 0 1 9 0"/></g><circle cx="32.5" cy="11.6" r="1.5"/><rect x="48.5" y="1" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".5"/><rect x="50.5" y="3" width="20" height="8" rx="2.2"/><path d="M74.5 5v4c1-.3 1.6-1 1.6-2s-.6-1.7-1.6-2z" opacity=".5"/></svg></div>' +
    '<div class="geraet__browser" aria-hidden="true"><i></i><i></i><i></i><span class="geraet__adresse">www.scale-z.ch</span></div>' +
    '</div></div><div class="geraet__boden" aria-hidden="true"></div>';
  buehne.appendChild(geraet);
  geraet.querySelector('.geraet__bildschirm').appendChild(rahmen);
  /* das ganze Gerät so verkleinern, dass es auf die Bühne passt */
  function massstab() { geraet.style.setProperty('--faktor', Math.min(1, buehne.clientWidth / geraet.offsetWidth, buehne.clientHeight / geraet.offsetHeight)); }
  function ansichtZeigen(neu) {
    ansicht = neu;
    geraet.setAttribute('data-geraet', neu);
    ansichten.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ansicht') === neu); });
    massstab();
  }
  rahmen.addEventListener('load', function () {
    var d = null;
    try { d = rahmen.contentDocument; } catch (x) { /* Vorschau per Doppelklick (file://) */ }
    if (!d || !d.querySelector('main')) { geraet.hidden = location.protocol === 'file:'; $('vorschau-fehlt').hidden = !geraet.hidden; return; }
    bereit = true;
    /* Links, Knöpfe und Menüs sind in der Vorschau gesperrt; window + capture greift vor den Skripten der Seite */
    ['click', 'auxclick'].forEach(function (art) {
      rahmen.contentWindow.addEventListener(art, function (ev) {
        if (!ev.target.closest('a, button, summary, label, input, select')) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (art === 'click' || ev.button === 1) A.melde('In der Vorschau nicht verfügbar', null, 'info');
      }, true);
    });
    var stil = d.createElement('style'); /* wie auf Apple-Geräten: kein fester Scrollbalken */
    stil.textContent = 'html { scrollbar-width: none; }';
    d.head.appendChild(stil);
    d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') vorschau.close(); });
    vorschauFuellen();
  });
  $('vorschau-knopf').addEventListener('click', function () {
    vorschau.showModal();
    if (!rahmen.getAttribute('src')) rahmen.src = rahmen.getAttribute('data-src');
    ansichtZeigen(ansicht);
    vorschauFuellen();
    if (bereit) rahmen.contentWindow.scrollTo(0, 0);
  });
  $('vorschau-zu').addEventListener('click', function () { vorschau.close(); });
  ansichten.forEach(function (b) { b.addEventListener('click', function () { ansichtZeigen(b.getAttribute('data-ansicht')); }); });
  new ResizeObserver(function () { if (vorschau.open) massstab(); }).observe(buehne);

  auffrischen();
  return { auffrischen: function () { geaendert = true; auffrischen(); } };
};
