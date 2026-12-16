/* stelle.js: Vorlage «Stelle» mit Prüfliste für Google Jobs.
   Die Regeln in pruefen() kommen später aus lib/job-schema.mjs, damit Dashboard, Server und Build dasselbe prüfen. */
(function () {
  'use strict';
  var A = window.Admin, esc = A.esc, $ = function (id) { return document.getElementById(id); };
  var KANTONE = 'AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH'.split(' ');
  Object.keys(A.BRANCHEN).forEach(function (k) { $('f-branche').add(new Option(A.BRANCHEN[k][0], k)); });
  KANTONE.forEach(function (k) { $('f-kanton').add(new Option(k, k)); });

  var TEXTE = { 'f-aufgaben': 'aufgaben', 'f-anforderungen': 'anforderungen', 'f-benefits': 'benefits' };
  var FELDER = { 'f-titel': 'titel', 'f-branche': 'branche', 'f-ort': 'ort', 'f-kanton': 'kanton', 'f-region': 'region', 'f-start': 'start', 'f-einheit': 'lohnEinheit', 'f-zusatz': 'lohnZusatz', 'f-teaser': 'teaser', 'f-google': 'google', 'f-frist': 'frist' };
  var ZAHLEN = { 'f-pensum-von': 'pensumVon', 'f-pensum-bis': 'pensumBis', 'f-lohn-von': 'lohnVon', 'f-lohn-bis': 'lohnBis' };

  /* eine Zeile = ein Punkt; Aufzählungszeichen fallen weg, auch ohne Leerzeichen danach («-spielen»). Zahlen wie «-5 Grad» oder «1.5 Jahre» bleiben. */
  function zeilen(text) { return text.split('\n').map(function (z) { return z.replace(/^\s*(?:[•·▪‣*]+\s*|[-–—]+(?:\s+|(?!\d))|\d+[.)](?:\s+|(?=\p{L})))/u, '').trim(); }).filter(Boolean); }
  function gleich(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function inhaltGeaendert(e, alt) {
    return !!alt && ['ort', 'kanton', 'pensumVon', 'pensumBis', 'lohnVon', 'lohnBis', 'aufgaben', 'anforderungen'].some(function (k) { return !gleich(e[k], alt[k]); });
  }

  window.AdminVorlage({
    art: 'jobs', pfad: 'jobs', wort: 'Stelle',
    leer: function () {
      return { slug: '', titel: '', branche: '', fokus: '', ort: '', kanton: '', region: '', pensumVon: 80, pensumBis: 100, start: 'Nach Vereinbarung', lohnVon: null, lohnBis: null, lohnEinheit: 'Jahr', lohnZusatz: '', lohnBestaetigt: false,
        teaser: '', google: '', aufgaben: [], anforderungen: [], benefits: [], weiter: [], notiz: 'Diskrete Besetzung · Alle Angaben vertraulich', publiziert: '', frist: A.plusTage(A.isoHeute(), 60), autoVerlaengern: false, status: 'entwurf' };
    },
    fuellen: function (e, live) {
      Object.keys(FELDER).forEach(function (id) { $(id).value = e[FELDER[id]] || ''; });
      Object.keys(ZAHLEN).forEach(function (id) { $(id).value = e[ZAHLEN[id]] || ''; });
      Object.keys(TEXTE).forEach(function (id) { $(id).value = e[TEXTE[id]].join('\n'); });
      $('f-weiter').value = e.weiter.join('\n\n');
      $('f-lohn-ok').checked = e.lohnBestaetigt;
      $('f-auto').checked = e.autoVerlaengern;
      $('publiziert').textContent = e.publiziert ? A.datumDe(e.publiziert) : 'Wird beim Veröffentlichen gesetzt';
      $('neu-zeile').hidden = !live;
    },
    lesen: function (e) {
      Object.keys(FELDER).forEach(function (id) { e[FELDER[id]] = $(id).value.trim(); });
      Object.keys(ZAHLEN).forEach(function (id) { e[ZAHLEN[id]] = $(id).value ? Number($(id).value) : null; });
      Object.keys(TEXTE).forEach(function (id) { e[TEXTE[id]] = zeilen($(id).value); });
      e.weiter = $('f-weiter').value.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      e.lohnBestaetigt = $('f-lohn-ok').checked;
      e.autoVerlaengern = $('f-auto').checked;
      return e;
    },
    google: function (e) { return { zusatz: ' | ScaleZ Jobs', text: e.google || e.teaser, ersatz: !e.google, feld: 'f-google' }; },
    pruefen: function (e, alt) {
      var p = [];
      function regel(gut, feld, ja, nein, stufe, ebene) { p.push({ stufe: gut ? 'ok' : (stufe || 'fehlt'), feld: feld, text: gut ? ja : nein, ebene: ebene }); }
      regel(e.titel, 'f-titel', 'Jobtitel steht', 'Jobtitel fehlt', '', 'H1');
      if (e.titel) {
        var ortImTitel = e.ort && e.titel.toLowerCase().indexOf(e.ort.toLowerCase()) >= 0;
        if (/CHF|\d+\s*%|!/i.test(e.titel) || ortImTitel) p.push({ stufe: 'fehlt', feld: 'f-titel', text: 'Ort, Lohn, Pensum und Ausrufezeichen gehören nicht in den Titel' });
        else if (!/\(m\/w\/d\)/i.test(e.titel)) p.push({ stufe: 'tipp', feld: 'f-titel', text: 'Bei euch steht meist «(m/w/d)» am Ende des Titels' });
      }
      regel(e.branche, 'f-branche', 'Branche gewählt', 'Branche wählen');
      regel(e.ort && e.kanton, e.ort ? 'f-kanton' : 'f-ort', 'Arbeitsort und Kanton stehen', 'Arbeitsort und Kanton angeben');
      regel(e.pensumVon && e.pensumBis && e.pensumVon <= e.pensumBis && e.pensumBis <= 100, 'f-pensum-von', 'Pensum stimmt', 'Pensum prüfen');
      regel(e.teaser, 'f-teaser', 'Kurzbeschrieb steht', 'Kurzbeschrieb fehlt');
      regel(e.aufgaben.length >= 3, 'f-aufgaben', A.mehrzahl(e.aufgaben.length, 'Aufgabe', 'Aufgaben'), 'Mindestens 3 Aufgaben angeben', '', 'H2');
      regel(e.anforderungen.length >= 3, 'f-anforderungen', A.mehrzahl(e.anforderungen.length, 'Anforderung', 'Anforderungen'), 'Mindestens 3 Anforderungen angeben', '', 'H2');
      if (e.lohnVon && e.lohnBis && e.lohnVon > e.lohnBis) p.push({ stufe: 'fehlt', feld: 'f-lohn-von', text: 'Beim Lohn ist «von» höher als «bis»' });
      else if (!e.lohnVon) p.push({ stufe: 'tipp', feld: 'f-lohn-von', text: 'Ohne Lohn zeigt Google keinen Lohn an' });
      else regel(e.lohnBestaetigt, 'f-lohn-ok', 'Lohn wird an Google übergeben', 'Lohn nicht bestätigt: Er steht auf der Website, aber nicht bei Google', 'tipp');
      regel(e.frist && e.frist >= A.isoHeute(), 'f-frist', 'Frist bis ' + A.datumDe(e.frist), e.frist ? 'Die Frist ist abgelaufen' : 'Frist fehlt');
      var neu = $('f-neu'), darf = inhaltGeaendert(e, alt);
      neu.disabled = !darf;
      if (!darf) neu.checked = false;
      return p;
    },
    vorVeroeffentlichen: function (e) { if ($('f-neu').checked) e.publiziert = A.isoHeute(); e.bestaetigt = A.isoHeute(); },
    vorschau: function (e, d) {
      var q = function (x) { return d.querySelector(x); }, branche = A.BRANCHEN[e.branche], titel = e.titel || 'Jobtitel', lohn = A.lohnText(e) + (e.lohnVon && e.lohnZusatz ? ' ' + e.lohnZusatz : '');
      function nachIcon(n, text) { while (n.lastChild && n.lastChild.nodeName !== 'svg') n.removeChild(n.lastChild); n.append(' ' + text); }
      function karte(id, fuellen, leer) { var k = q('#' + id).closest('section'); k.hidden = leer; if (!leer) fuellen(k); }
      function liste(id, punkte) {
        karte(id, function (k) {
          var ul = k.querySelector('ul'), muster = ul.firstElementChild.cloneNode(true);
          ul.replaceChildren.apply(ul, punkte.map(function (p) { var li = muster.cloneNode(true); li.querySelector('span').textContent = p; return li; }));
        }, !punkte.length);
      }
      var suffix = titel.match(/^(.*?)\s*(\([^)]*\))$/);
      q('.breadcrumb [aria-current]').textContent = titel;
      q('.job-detail__branche').textContent = branche ? A.FACHBEREICHE[branche[1]] : 'Fachbereich';
      q('.job-detail__title').innerHTML = suffix ? esc(suffix[1]) + ' <span class="job-detail__suffix">' + esc(suffix[2]) + '</span>' : esc(titel);
      var chips = d.querySelectorAll('.job-detail__chip');
      [e.ort || 'Arbeitsort', A.pensumText(e), lohn].forEach(function (t, i) { nachIcon(chips[i], t); });
      q('.job-detail__teaser').textContent = e.teaser || 'Hier steht der Kurzbeschrieb.';
      liste('aufgaben-titel', e.aufgaben);
      liste('profil-titel', e.anforderungen);
      liste('bieten-titel', e.benefits);
      karte('weiter-titel', function (k) {
        k.querySelectorAll('p').forEach(function (p) { p.remove(); });
        e.weiter.forEach(function (t) { var p = d.createElement('p'); p.textContent = t; k.append(p); });
      }, !e.weiter.length);
      var fakten = { Arbeitsort: e.region || e.ort || 'offen', Anstellung: 'Festanstellung, ' + A.pensumText(e), Lohn: lohn, Start: e.start || 'Nach Vereinbarung', Publiziert: A.datumDe(e.publiziert || A.isoHeute()), Bewerbungsfrist: e.frist ? A.datumDe(e.frist) : 'offen' };
      d.querySelectorAll('.job-detail__fact').forEach(function (x) { var w = fakten[x.querySelector('dt').textContent.trim()]; if (w) x.querySelector('dd').textContent = w; });
    }
  });
})();
