/* liste.js: Übersichten /admin/jobs/ und /admin/blog/ (Karten, Suche, Filter, Mehrfachauswahl, Sammelaktionen) */
(function () {
  'use strict';
  var A = window.Admin, esc = A.esc, icon = A.icon;
  var wurzel = document.querySelector('[data-liste]'), art = wurzel.getAttribute('data-liste'), istJob = art === 'jobs';
  var vorlage = istJob ? '../jobs-vorlage/' : '../blog-vorlage/';
  var wort = istJob ? ['Stelle', 'Stellen'] : ['Artikel', 'Artikel'];
  var el = {
    suche: document.getElementById('suche'), chips: document.getElementById('status-filter'), gruppe: document.getElementById('gruppe'), folge: document.getElementById('folge'),
    karten: document.getElementById('karten'), stand: document.getElementById('stand'), leer: document.getElementById('leer'), alle: document.getElementById('alle-waehlen'), leiste: document.getElementById('auswahl')
  };
  var gewaehlt = {}, status = A.param('status'), sichtbar = [];
  var kategorien = {};
  A.Daten.kategorien().forEach(function (k) { kategorien[k.slug] = k.name; });

  /* ---------- Filter ---------- */
  var gruppen = istJob ? A.FACHBEREICHE : kategorien;
  Object.keys(gruppen).forEach(function (k) { el.gruppe.add(new Option(gruppen[k], k)); });
  function branche(e) { return A.BRANCHEN[e.branche] || ['Branche fehlt', '']; } /* Entwürfe dürfen unvollständig sein */
  function gruppeVon(e) { return istJob ? branche(e)[1] : e.kategorie; }
  var STATUS = istJob ? ['live', 'bald', 'abgelaufen', 'entwurf'] : ['live', 'entwurf'];

  function norm(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function suchtext(e) {
    return norm(istJob ? [e.titel, e.ort, e.kanton, e.region, e.fokus, branche(e)[0]].join(' ') : [e.titel, kategorien[e.kategorie], e.auszug, A.AUTOREN[e.autor]].join(' '));
  }
  function passtStatus(e, s) {
    var st = A.statusVon(e);
    return !s || st === s || (s === 'live' && st === 'bald') || (s === 'entwurf' && !!e.entwurf); /* was bald abläuft, ist noch live */
  }
  function chipsZeichnen(basis) {
    el.chips.innerHTML = [''].concat(STATUS).map(function (s) {
      var n = basis.filter(function (e) { return passtStatus(e, s); }).length;
      return '<button type="button" class="admin-chip" data-status="' + s + '" aria-pressed="' + (status === s) + '">' + (s ? (s === 'entwurf' ? 'Entwürfe' : A.STATUS_NAME[s]) : 'Alle') + ' <span>' + n + '</span></button>';
    }).join('');
  }

  /* ---------- Karten ---------- */
  function fristText(e) {
    if (!e.frist) return 'Keine Frist gesetzt';
    var t = A.tageBis(e.frist), d = A.datumDe(e.frist);
    if (t < 0) return 'Abgelaufen am ' + d;
    return 'Frist ' + d + (t === 0 ? ' (heute)' : t <= A.BALD_TAGE ? ' (noch ' + A.mehrzahl(t, 'Tag', 'Tage') + ')' : '');
  }
  function karte(e) {
    var st = A.statusVon(e), id = 'wahl-' + e.slug, ziel = vorlage + '?slug=' + encodeURIComponent(e.slug);
    var zeilen = istJob
      ? '<li>' + icon('ort') + esc(e.ort || 'Ort fehlt') + ' · ' + esc(A.pensumText(e)) + '</li><li>' + icon('kalender') + esc(fristText(e)) + '</li>' + (e.autoVerlaengern ? '<li>' + icon('wiederholen') + 'Wird alle 60 Tage neu veröffentlicht</li>' : '')
      : '<li>' + icon('kalender') + (e.publiziert ? 'Publiziert am ' + A.datumDe(e.publiziert) : 'Noch nicht publiziert') + '</li><li>' + icon('person') + esc(A.AUTOREN[e.autor]) + '</li>';
    return '<li class="admin-eintrag' + (gewaehlt[e.slug] ? ' ist-gewaehlt' : '') + '" data-slug="' + esc(e.slug) + '">' +
      '<div class="admin-eintrag__kopf"><h2>' + esc(e.titel) + '</h2><label class="admin-wahl" for="' + id + '"><input type="checkbox" id="' + id + '"' + (gewaehlt[e.slug] ? ' checked' : '') + '><span class="visually-hidden">' + esc(e.titel) + ' auswählen</span></label></div>' +
      '<p class="admin-eintrag__gruppe">' + esc(istJob ? branche(e)[0] : kategorien[e.kategorie] || 'Kategorie fehlt') + '</p>' +
      '<ul>' + zeilen + (e.entwurf ? '<li>' + icon('info') + 'Änderungen noch nicht veröffentlicht</li>' : '') + '</ul><div class="admin-eintrag__fuss"><a class="admin-eintrag__bearbeiten" href="' + ziel + '" aria-label="' + esc(e.titel) + ' bearbeiten">' + icon('stift') + 'Bearbeiten</a>' + A.statusPille(st) + '</div></li>';
  }
  function zeichnen() {
    var q = norm(el.suche.value.trim()).split(/\s+/).filter(Boolean), g = el.gruppe.value;
    var basis = A.Daten.liste(art).filter(function (e) {
      var t = suchtext(e);
      return (!g || gruppeVon(e) === g) && q.every(function (w) { return t.indexOf(w) >= 0; });
    });
    chipsZeichnen(basis);
    sichtbar = basis.filter(function (e) { return passtStatus(e, status); });
    var f = el.folge.value;
    sichtbar.sort(function (a, b) {
      if (f === 'titel') return a.titel.localeCompare(b.titel, 'de');
      if (f === 'frist') return (a.frist || '9999').localeCompare(b.frist || '9999');
      return (b.publiziert || '9999').localeCompare(a.publiziert || '9999'); /* neueste zuerst, Entwürfe oben */
    });
    el.karten.innerHTML = sichtbar.map(karte).join('');
    el.stand.textContent = A.mehrzahl(sichtbar.length, wort[0], wort[1]);
    el.leer.hidden = sichtbar.length > 0;
    auswahlZeichnen();
  }

  /* ---------- Auswahl ---------- */
  function slugs() { return Object.keys(gewaehlt); }
  function eintraege() { return A.Daten.liste(art).filter(function (e) { return gewaehlt[e.slug]; }); }
  function auswahlZeichnen() {
    var n = slugs().length, da = sichtbar.filter(function (e) { return gewaehlt[e.slug]; }).length;
    el.leiste.hidden = !n;
    document.body.classList.toggle('hat-auswahl', n > 0);
    el.alle.checked = sichtbar.length > 0 && da === sichtbar.length;
    el.alle.indeterminate = da > 0 && da < sichtbar.length;
    el.alle.disabled = !sichtbar.length;
    el.leiste.querySelector('[data-anzahl]').textContent = n + ' ausgewählt' + (n > da ? ' (' + (n - da) + ' gerade ausgeblendet)' : '');
    var liste = eintraege();
    el.leiste.querySelectorAll('[data-aktion]').forEach(function (b) {
      var a = b.getAttribute('data-aktion');
      if (a === 'auto') b.querySelector('span').textContent = n && liste.every(function (e) { return e.autoVerlaengern; }) ? 'Automatik ausschalten' : 'Automatisch verlängern';
      if (a === 'veroeffentlichen') b.disabled = !liste.some(function (e) { return e.status === 'entwurf'; });
    });
  }
  function aufheben() { gewaehlt = {}; zeichnen(); }
  function fertig(text) { aufheben(); A.melde(text); }

  /* ---------- Sammelaktionen ---------- */
  function ohneEntwuerfe() { return eintraege().filter(function (e) { return e.status !== 'entwurf'; }); }
  function nurEntwuerfe() { A.melde('Das geht nur bei veröffentlichten Stellen. Entwürfe haben noch keine Frist.'); }

  var AKTIONEN = {
    frist: function () {
      var l = ohneEntwuerfe();
      if (!l.length) return nurEntwuerfe();
      var min = A.plusTage(A.isoHeute(), 1);
      A.dialog({
        titel: 'Frist verlängern', ja: 'Noch offen, verlängern',
        inhalt: '<p>Verlängere nur Stellen, die wirklich noch offen sind. Abgelaufene Stellen erscheinen danach wieder auf der Website.</p>' + A.titelListe(l) +
          '<fieldset class="admin-wahlfeld"><legend>Neue Frist</legend><label><input type="radio" name="art" value="30" checked> 30 Tage länger</label>' +
          '<label><input type="radio" name="art" value="datum"> Eigenes Datum</label><input class="admin-feld__eingabe" type="date" name="datum" min="' + min + '" value="' + A.plusTage(A.isoHeute(), 30) + '" aria-label="Neue Frist" disabled></fieldset>' +
          '<p class="admin-klein">Das Publikationsdatum bleibt gleich. Google verbietet, es ohne Änderung am Inserat zu erneuern.</p>',
        bereit: function (d) {
          d.addEventListener('change', function () { var eigen = d.querySelector('[value="datum"]').checked, f = d.querySelector('[name="datum"]'); f.disabled = !eigen; f.required = eigen; });
        },
        ergebnis: function (d) { return d.querySelector('[value="datum"]').checked ? d.querySelector('[name="datum"]').value : 30; }
      }).then(function (wert) {
        if (!wert) return;
        var heute = A.isoHeute();
        A.Daten.aendern(art, l.map(function (e) { return e.slug; }), function (e) {
          e.frist = wert === 30 ? A.plusTage(e.frist && e.frist > heute ? e.frist : heute, 30) : wert;
          e.bestaetigt = heute;
        }).then(function () { fertig('Frist von ' + A.mehrzahl(l.length, 'Stelle', 'Stellen') + ' verlängert.'); });
      });
    },
    auto: function () {
      var l = ohneEntwuerfe();
      if (!l.length) return nurEntwuerfe();
      var an = !eintraege().every(function (e) { return e.autoVerlaengern; });
      var tun = function () {
        A.Daten.aendern(art, l.map(function (e) { return e.slug; }), function (e) { e.autoVerlaengern = an; if (an) e.bestaetigt = A.isoHeute(); })
          .then(function () { fertig('Automatische Verlängerung bei ' + A.mehrzahl(l.length, 'Stelle', 'Stellen') + (an ? ' eingeschaltet.' : ' ausgeschaltet.')); });
      };
      if (!an) return tun();
      A.dialog({
        titel: 'Automatisch verlängern', ja: 'Einschalten',
        inhalt: '<p>Alle 60 Tage wird die Stelle neu veröffentlicht: neues Datum, neue Frist von 60 Tagen, wieder oben in der Liste. Schalte die Automatik aus oder nimm die Stelle offline, sobald sie besetzt ist.</p>' + A.titelListe(l)
      }).then(function (ja) { if (ja) tun(); });
    },
    bestaetigen: function () {
      var l = ohneEntwuerfe();
      if (!l.length) return nurEntwuerfe();
      A.Daten.aendern(art, l.map(function (e) { return e.slug; }), function (e) { e.bestaetigt = A.isoHeute(); })
        .then(function () { fertig(A.mehrzahl(l.length, 'Stelle', 'Stellen') + ' als offen bestätigt. Die Fristen bleiben gleich.'); });
    },
    veroeffentlichen: function () {
      var l = eintraege().filter(function (e) { return e.status === 'entwurf'; });
      var bereit = l.filter(function (e) { return e.titel && e.auszug && e.einleitung; }), fehlt = l.length - bereit.length;
      if (!bereit.length) return A.melde('Bei ' + (fehlt === 1 ? 'diesem Entwurf' : 'diesen Entwürfen') + ' fehlen noch Angaben. Öffne ' + (fehlt === 1 ? 'ihn' : 'sie') + ' zum Ergänzen.');
      A.dialog({ titel: 'Artikel veröffentlichen', ja: 'Veröffentlichen', inhalt: A.titelListe(bereit) + (fehlt ? '<p>' + A.mehrzahl(fehlt, 'Entwurf bleibt', 'Entwürfe bleiben') + ' liegen, weil Angaben fehlen.</p>' : '') }).then(function (ja) {
        if (!ja) return;
        A.Daten.aendern(art, bereit.map(function (e) { return e.slug; }), function (e) { e.status = 'live'; e.publiziert = e.publiziert || A.isoHeute(); })
          .then(function () { fertig(A.mehrzahl(bereit.length, 'Artikel', 'Artikel') + ' veröffentlicht. In einigen Minuten live.'); });
      });
    },
    loeschen: function () {
      var l = eintraege();
      A.dialog({
        titel: A.mehrzahl(l.length, wort[0], wort[1]) + ' löschen?', ja: 'Endgültig löschen', gefahr: true,
        inhalt: A.titelListe(l) + '<p>' + (l.length === 1 ? 'Die Seite verschwindet' : 'Die Seiten verschwinden') + ' von der Website' + (istJob ? ' und aus Google Jobs' : '') + '.</p>'
      }).then(function (ja) {
        if (ja) A.Daten.loeschen(art, l.map(function (e) { return e.slug; })).then(function () { fertig(A.mehrzahl(l.length, wort[0], wort[1]) + ' gelöscht.'); });
      });
    }
  };

  /* ---------- Ereignisse ---------- */
  el.suche.addEventListener('input', zeichnen);
  el.gruppe.addEventListener('change', zeichnen);
  el.folge.addEventListener('change', zeichnen);
  el.chips.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-status]');
    if (!b) return;
    status = b.getAttribute('data-status');
    zeichnen();
    el.chips.querySelector('[data-status="' + status + '"]').focus();
  });
  el.karten.addEventListener('change', function (ev) {
    var li = ev.target.closest('[data-slug]'), s = li.getAttribute('data-slug');
    if (ev.target.checked) gewaehlt[s] = true; else delete gewaehlt[s];
    li.classList.toggle('ist-gewaehlt', ev.target.checked);
    auswahlZeichnen();
  });
  el.alle.addEventListener('change', function () {
    sichtbar.forEach(function (e) { if (el.alle.checked) gewaehlt[e.slug] = true; else delete gewaehlt[e.slug]; });
    zeichnen();
  });
  el.leiste.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-aufheben')) aufheben(); else AKTIONEN[b.getAttribute('data-aktion')]();
  });
  document.getElementById('filter-weg').addEventListener('click', function () { el.suche.value = ''; el.gruppe.value = ''; status = ''; zeichnen(); el.suche.focus(); });
  zeichnen();
})();
