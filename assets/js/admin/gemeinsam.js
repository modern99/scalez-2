/* gemeinsam.js: Gerüst für alle Seiten unter /admin/ (Kopfleiste, Icons, Daten, Meldungen, Dialoge).
   Der Admin-Bereich ist nicht öffentlich und braucht JavaScript (bewusste Ausnahme zu CLAUDE.md 4.5).
   ENTWURF: Daten kommen aus beispieldaten.js und bleiben im Browser (sessionStorage).
   Nur der Block «Daten» wird später durch Aufrufe an /api/admin/ ersetzt. */
window.Admin = (function () {
  'use strict';

  /* ---------- Icons (ein Strich-Stil, 24er Raster) ---------- */
  var ICONS = {
    auge: '<path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    stift: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    koffer: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    artikel: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    pfeil: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    zurueck: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    suche: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    kalender: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    wiederholen: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    haken: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    kreuz: '<path d="M6 6l12 12M18 6 6 18"/>',
    achtung: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17.2v.1"/>',
    papierkorb: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
    ort: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    extern: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    rechner: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8v3H8z"/><path d="M8 13h.1M12 13h.1M16 13h.1M8 17h.1M12 17h.1M16 17h.1"/>',
    liste: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.1M4 12h.1M4 18h.1"/>',
    nummern: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4v4M3.2 8h1.6M3 14h2.5L3 17.5h2.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200"/>',
    tabelle: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
    info: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 11v5M12 8v.1"/>',
    bild: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.800"/><path d="m21 16-5-5-9 9"/>'
  };
  function icon(name) {
    return '<svg class="admin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- Hilfen ---------- */
  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (z) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z];
    });
  }
  function isoHeute() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function plusTage(iso, tage) {
    var t = iso.split('-');
    var d = new Date(Date.UTC(+t[0], +t[1] - 1, +t[2] + tage));
    return d.toISOString().slice(0, 10);
  }
  function tageBis(iso) {
    return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(isoHeute() + 'T00:00:00Z')) / 864e5);
  }
  function datumDe(iso) {
    var t = String(iso || '').split('-');
    return t.length === 3 ? t[2] + '.' + t[1] + '.' + t[0] : '';
  }
  function slugAus(text) {
    return String(text).toLowerCase().replace(/\(m\/w\/d\)/g, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  }
  function chf(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "'"); }
  function mehrzahl(n, einzahl, viele) { return n + ' ' + (n === 1 ? einzahl : viele); }
  function param(name) { return new URLSearchParams(location.search).get(name) || ''; }

  /* ---------- Fachliches ---------- */
  var BRANCHEN = {
    'bau-infrastruktur': ['Bau & Infrastruktur', 'bauwesen'], 'architektur': ['Architektur', 'bauwesen'],
    'gebaeudetechnik-hlk': ['Gebäudetechnik & HLK', 'gebaeudetechnik'], 'elektro-automation': ['Elektro & Automation', 'gebaeudetechnik'],
    'industrie-maschinenbau': ['Industrie & Maschinenbau', 'industrie-technik'], 'finanzwesen': ['Finanzwesen', 'finanzwesen']
  };
  var FACHBEREICHE = { 'bauwesen': 'Bauwesen', 'gebaeudetechnik': 'Gebäudetechnik', 'industrie-technik': 'Industrie & Technik', 'finanzwesen': 'Finanzwesen' };
  var AUTOREN = { max: 'Max Schönpflug', kevin: 'Kevin Kigle' };
  var BALD_TAGE = 14;

  function statusVon(eintrag) {
    if (eintrag.status === 'entwurf') return 'entwurf';
    if (eintrag.frist) {
      var t = tageBis(eintrag.frist);
      if (t < 0) return 'abgelaufen';
      if (t <= BALD_TAGE) return 'bald';
    }
    return 'live';
  }
  var STATUS_NAME = { live: 'Live', bald: 'Läuft bald ab', abgelaufen: 'Abgelaufen', entwurf: 'Entwurf' };
  function statusPille(status) { return '<span class="admin-status admin-status--' + status + '">' + STATUS_NAME[status] + '</span>'; }
  function pensumText(j) { return j.pensumVon === j.pensumBis ? j.pensumBis + '%' : j.pensumVon + '-' + j.pensumBis + '%'; }
  function lohnText(j) {
    if (!j.lohnVon) return j.lohnZusatz || 'Nach Vereinbarung';
    return 'CHF ' + chf(j.lohnVon) + (j.lohnBis && j.lohnBis !== j.lohnVon ? ' - ' + chf(j.lohnBis) : '') + ' / ' + j.lohnEinheit;
  }

  /* ---------- Daten (ENTWURF: nur im Browser) ---------- */
  var SPEICHER = 'scalez-admin-entwurf-1';
  var daten = null;
  function alle() {
    if (daten) return daten;
    try { daten = JSON.parse(sessionStorage.getItem(SPEICHER)); } catch (e) { daten = null; }
    if (!daten) daten = JSON.parse(JSON.stringify(window.ADMIN_BEISPIELDATEN));
    return daten;
  }
  function sichern() { try { sessionStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch (e) { /* Entwurf: ohne Speicher gelten Änderungen nur auf dieser Seite */ } }
  var Daten = {
    liste: function (art) { return alle()[art]; },
    finde: function (art, slug) { return alle()[art].find(function (e) { return e.slug === slug; }); },
    kategorien: function () { return alle().kategorien; },
    speichern: function (art, eintrag, alterSlug) {
      var l = alle()[art], i = l.findIndex(function (e) { return e.slug === (alterSlug || eintrag.slug); });
      if (i >= 0) l[i] = eintrag; else l.unshift(eintrag);
      sichern();
      return Promise.resolve(eintrag);
    },
    aendern: function (art, slugs, fn) {
      alle()[art].forEach(function (e) { if (slugs.indexOf(e.slug) >= 0) fn(e); });
      sichern();
      return Promise.resolve();
    },
    loeschen: function (art, slugs) {
      alle()[art] = alle()[art].filter(function (e) { return slugs.indexOf(e.slug) < 0; });
      sichern();
      return Promise.resolve();
    },
    zuruecksetzen: function () { sessionStorage.removeItem(SPEICHER); location.reload(); }
  };
  var NUTZER = { name: 'Max', bild: 'max-telefon-icon-160.webp' }; /* später aus Cloudflare Access */

  /* ---------- Meldungen ---------- */
  var MELDUNG = 'scalez-admin-meldung';
  function melde(text, link, symbol) {
    var alt = document.querySelector('.admin-meldung');
    if (alt) alt.remove();
    var m = document.createElement('div');
    m.className = 'admin-meldung';
    m.setAttribute('role', 'status');
    m.innerHTML = icon(symbol || 'haken') + '<p>' + esc(text) + (link ? ' <a href="' + esc(link.href) + '">' + esc(link.text) + '</a>' : '') + '</p><button type="button" aria-label="Meldung schliessen">' + icon('kreuz') + '</button>';
    m.querySelector('button').addEventListener('click', function () { m.remove(); });
    (document.querySelector('.admin-vorschau[open]') || document.body).appendChild(m); /* sonst läge die Meldung unter der Vorschau */
    setTimeout(function () { if (!m.matches(':hover, :focus-within')) m.remove(); }, symbol ? 3000 : 8000); /* kurzer Hinweis in der Vorschau */
  }
  function meldeNachWechsel(text) { try { sessionStorage.setItem(MELDUNG, text); } catch (e) { /* ohne Speicher keine Meldung */ } }

  /* ---------- Dialog (natives <dialog>: Fokus und Esc regelt der Browser) ---------- */
  function dialog(o) {
    return new Promise(function (fertig) {
      var d = document.createElement('dialog');
      d.className = 'admin-dialog';
      d.setAttribute('aria-labelledby', 'admin-dialog-titel');
      d.innerHTML = '<form method="dialog"><h2 id="admin-dialog-titel">' + esc(o.titel) + '</h2>' + o.inhalt +
        '<div class="admin-dialog__knoepfe"><button class="button button--' + (o.gefahr ? 'secondary' : 'primary') + ' admin-knopf" value="ja">' + esc(o.ja) + '</button>' +
        '<button class="admin-leise" value="nein" formnovalidate>Abbrechen</button></div></form>';
      document.body.appendChild(d);
      if (o.bereit) o.bereit(d);
      d.addEventListener('close', function () {
        var ergebnis = d.returnValue === 'ja' ? (o.ergebnis ? o.ergebnis(d) : true) : false;
        d.remove();
        fertig(ergebnis);
      });
      d.showModal();
    });
  }
  function titelListe(eintraege) {
    return '<ul class="admin-dialog__liste">' + eintraege.map(function (e) { return '<li>' + esc(e.titel) + '</li>'; }).join('') + '</ul>';
  }

  /* ---------- Auswahlmenü im Stil der Felder ----------
     Das echte <select> bleibt (Wert, Beschriftung, Tastatur). Nur die aufgeklappte Liste zeichnen wir selbst.
     Am Handy öffnet weiterhin die gewohnte Auswahl des Geräts. */
  var menue = null;
  function menueZu(zurueck) {
    if (!menue) return;
    var m = menue; menue = null;
    m.liste.remove();
    m.feld.removeAttribute('data-offen');
    if (zurueck) m.feld.focus();
  }
  function menueAuf(feld) {
    menueZu();
    var l = document.createElement('ul'), r = feld.getBoundingClientRect();
    l.className = 'admin-menue';
    l.setAttribute('role', 'listbox');
    l.setAttribute('aria-label', feld.labels.length ? feld.labels[0].textContent : 'Auswahl');
    l.innerHTML = Array.prototype.map.call(feld.options, function (o, i) {
      return '<li role="option" tabindex="-1" data-nr="' + i + '" aria-selected="' + (i === feld.selectedIndex) + '"><span>' + esc(o.text) + '</span>' + icon('haken') + '</li>';
    }).join('');
    document.body.appendChild(l);
    var unten = window.innerHeight - r.bottom - 100, oben = r.top - 16, hoch = unten < Math.min(l.scrollHeight, 260) && oben > unten;
    l.style.setProperty('--platz', Math.max(160, Math.min(hoch ? oben : unten, 360)) + 'px');
    l.style.setProperty('--breite', r.width + 'px');
    l.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - l.offsetWidth - 8)) + window.scrollX + 'px';
    l.style.top = (hoch ? r.top - l.offsetHeight - 6 : r.bottom + 6) + window.scrollY + 'px';
    feld.setAttribute('data-offen', '');
    menue = { liste: l, feld: feld };
    (l.children[feld.selectedIndex] || l.firstElementChild).focus();
    function nimm(li) {
      var neu = Number(li.getAttribute('data-nr')), anders = neu !== feld.selectedIndex;
      feld.selectedIndex = neu;
      menueZu(true);
      if (anders) feld.dispatchEvent(new Event('change', { bubbles: true }));
    }
    l.addEventListener('click', function (ev) { var li = ev.target.closest('li'); if (li) nimm(li); });
    l.addEventListener('keydown', function (ev) {
      var alleLi = Array.prototype.slice.call(l.children), i = alleLi.indexOf(document.activeElement), k = ev.key;
      var ziel = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: alleLi.length - 1 }[k];
      if (k === 'Tab') return menueZu(true);
      if (k === 'Escape') menueZu(true);
      else if (k === 'Enter' || k === ' ') nimm(alleLi[i]);
      else if (ziel !== undefined) alleLi[Math.max(0, Math.min(ziel, alleLi.length - 1))].focus();
      else if (k.length === 1) { /* Anfangsbuchstabe springt zum nächsten Treffer */
        var t = alleLi.slice(i + 1).concat(alleLi.slice(0, i + 1)).find(function (li) { return li.textContent.toLowerCase().indexOf(k.toLowerCase()) === 0; });
        if (t) t.focus();
      } else return;
      ev.preventDefault();
    });
  }
  var finger = false;
  document.addEventListener('pointerdown', function (ev) {
    finger = ev.pointerType === 'touch';
    if (menue && !menue.liste.contains(ev.target) && ev.target !== menue.feld) menueZu();
  }, true);
  document.addEventListener('mousedown', function (ev) {
    var feld = ev.target.closest('select');
    if (!feld || finger || ev.button) return;
    ev.preventDefault();
    if (menue && menue.feld === feld) menueZu(true); else menueAuf(feld);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.target.nodeName === 'SELECT' && ['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].indexOf(ev.key) >= 0) { ev.preventDefault(); menueAuf(ev.target); }
  });
  window.addEventListener('resize', function () { menueZu(); });

  /* ---------- Rahmen ---------- */
  function rahmen() {
    var b = document.body, tiefe = b.getAttribute('data-wurzel'), aktiv = b.getAttribute('data-aktiv');
    var a = tiefe + 'admin/';
    function punkt(id, name, pfad) { return '<li><a href="' + a + pfad + '"' + (aktiv === id ? ' aria-current="page"' : '') + '>' + name + '</a></li>'; }
    var kopf = document.createElement('header');
    kopf.className = 'admin-kopf';
    kopf.innerHTML = '<a class="admin-sprung" href="#inhalt">Zum Inhalt</a><div class="admin-kopf__leiste">' +
      '<a class="admin-kopf__logo" href="' + a + '"><img src="' + tiefe + 'assets/logos/scalez-logo-weiss.svg" alt="ScaleZ Admin, zur Übersicht" width="126" height="28"></a>' +
      '<nav aria-label="Admin"><ul>' + punkt('start', 'Übersicht', '') + punkt('jobs', 'Jobs', 'jobs/') + punkt('blog', 'Blog', 'blog/') + punkt('steuer', 'Steuerrechner', 'steuerrechner/') + '</ul></nav>' +
      '<div class="admin-kopf__person"><img src="' + tiefe + 'assets/images/' + NUTZER.bild + '" alt="" width="36" height="36"><span>' + NUTZER.name + '</span><button type="button" data-abmelden>Abmelden</button></div></div>';
    b.insertBefore(kopf, b.firstChild);
    kopf.querySelector('[data-abmelden]').addEventListener('click', function () { melde('Im Entwurf gibt es noch keinen Login.'); });
    var fuss = document.createElement('p');
    fuss.className = 'admin-entwurf';
    fuss.innerHTML = 'Entwurf mit Beispieldaten: Änderungen bleiben in diesem Browserfenster. <button type="button" class="admin-leise">Beispieldaten zurücksetzen</button>';
    fuss.querySelector('button').addEventListener('click', Daten.zuruecksetzen);
    b.appendChild(fuss);
    document.querySelectorAll('[data-icon]').forEach(function (n) { n.innerHTML = icon(n.getAttribute('data-icon')); });
    var offen = null;
    try { offen = sessionStorage.getItem(MELDUNG); sessionStorage.removeItem(MELDUNG); } catch (e) { /* keine Meldung */ }
    if (offen) melde(offen);
    /* Vorschau per Doppelklick (file://): Ordnerlinks brauchen index.html */
    if (location.protocol === 'file:') document.addEventListener('click', function (ev) {
      var l = ev.target.closest('a[href]'), h = l && l.getAttribute('href');
      if (h && /(^|\/)(\?|#|$)/.test(h) && h.charAt(0) !== '#') { ev.preventDefault(); location.href = h.replace(/(^|\/)(?=\?|#|$)/, '$1index.html'); }
    });
  }
  rahmen();

  return { icon: icon, esc: esc, isoHeute: isoHeute, plusTage: plusTage, tageBis: tageBis, datumDe: datumDe, slugAus: slugAus, chf: chf, mehrzahl: mehrzahl, param: param,
    BRANCHEN: BRANCHEN, FACHBEREICHE: FACHBEREICHE, AUTOREN: AUTOREN, BALD_TAGE: BALD_TAGE, statusVon: statusVon, statusPille: statusPille, STATUS_NAME: STATUS_NAME,
    pensumText: pensumText, lohnText: lohnText, Daten: Daten, NUTZER: NUTZER, melde: melde, meldeNachWechsel: meldeNachWechsel, dialog: dialog, titelListe: titelListe };
})();
