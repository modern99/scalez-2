/* artikel.js: Vorlage «Blogartikel» mit einfachem Texteditor.
   Erlaubte Elemente stehen in ERLAUBT. Der Server filtert später noch einmal nach derselben Liste. */
(function () {
  'use strict';
  var A = window.Admin, esc = A.esc, $ = function (id) { return document.getElementById(id); };
  var text = $('f-text'), vorlage;
  A.Daten.kategorien().forEach(function (k) { $('f-kategorie').add(new Option(k.name, k.slug)); });

  /* ---------- HTML säubern ---------- */
  var ERLAUBT = { P: [], H2: [], H3: [], H4: [], UL: [], OL: [], LI: [], STRONG: [], EM: [], BR: [], A: ['href'], FIGURE: [], TABLE: [], CAPTION: [], THEAD: [], TBODY: [], TR: [], TH: ['scope', 'colspan'], TD: ['colspan'], DIV: ['class'], IMG: ['src', 'alt', 'width', 'height'], FIGCAPTION: [] };
  var BILD_QUELLE = /^(data:image\/(webp|jpeg|png);base64,|\/assets\/images\/blog\/)/i;
  var ERSATZ = { B: 'STRONG', I: 'EM', H1: 'H2', H5: 'H4', H6: 'H4' };
  function saeubern(html) {
    var quelle = new DOMParser().parseFromString(html, 'text/html').body, ziel = document.createElement('div');
    (function kopieren(von, nach) {
      von.childNodes.forEach(function (n) {
        if (n.nodeType === 3) { nach.appendChild(document.createTextNode(n.nodeValue.replace(/[\u2013\u2014]/g, '-').replace(/ß/g, 'ss'))); return; }
        if (n.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(n.nodeName)) return;
        var name = ERSATZ[n.nodeName] || n.nodeName;
        if (name === 'P' && n.className === 'artikel-box__kicker') { var k = document.createElement('p'); k.className = 'artikel-box__kicker'; nach.appendChild(k); return kopieren(n, k); }
        if (!ERLAUBT[name] || (name === 'DIV' && n.className !== 'artikel-box')) return kopieren(n, nach);
        var e = document.createElement(name);
        ERLAUBT[name].forEach(function (a) { if (n.hasAttribute(a)) e.setAttribute(a, n.getAttribute(a)); });
        if (name === 'A' && !/^(https?:\/\/|\/|mailto:|tel:|#|\.\.?\/)/i.test(e.getAttribute('href') || '')) return kopieren(n, nach);
        if (name === 'IMG' && !BILD_QUELLE.test(e.getAttribute('src') || '')) return; /* nur hochgeladene Bilder oder Bilder aus /assets/images/blog/ */
        nach.appendChild(e);
        kopieren(n, e);
      });
    })(quelle, ziel);
    return ziel.innerHTML;
  }

  /* ---------- Bilder (16.12.2026, Wunsch Max) ----------
     Das Bild wird im Browser verkleinert (höchstens 1600 Pixel breit) und als WebP gespeichert.
     ENTWURF: Es bleibt als data-Adresse im Eintrag. Beim echten Speichern (/api/admin/) legt der Server es als Datei
     unter assets/images/blog/ ab und ersetzt die Adresse durch /assets/images/blog/<datei>.webp (Feld «bild» bzw. src im Text). */
  var BILD_BREITE = 1600, BILD_MAX_MB = 15;
  function bildLesen(datei) {
    return new Promise(function (fertig, fehler) {
      if (!datei) return fertig(null);
      if (!/^image\/(jpeg|png|webp)$/.test(datei.type)) return fehler('Bitte ein JPG, PNG oder WebP wählen.');
      if (datei.size > BILD_MAX_MB * 1048576) return fehler('Das Bild ist grösser als ' + BILD_MAX_MB + ' MB. Bitte ein kleineres wählen.');
      var url = URL.createObjectURL(datei), bild = new Image();
      bild.onload = function () {
        var faktor = Math.min(1, BILD_BREITE / bild.naturalWidth), c = document.createElement('canvas');
        c.width = Math.round(bild.naturalWidth * faktor); c.height = Math.round(bild.naturalHeight * faktor);
        c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var daten = c.toDataURL('image/webp', 0.8);
        if (daten.indexOf('data:image/webp') !== 0) daten = c.toDataURL('image/jpeg', 0.82); /* Safari ohne WebP-Ausgabe */
        fertig({ src: daten, breite: c.width, hoehe: c.height, klein: bild.naturalWidth < 1200 });
      };
      bild.onerror = function () { URL.revokeObjectURL(url); fehler('Das Bild liess sich nicht öffnen.'); };
      bild.src = url;
    });
  }
  var titelbild = { src: '', breite: 0, hoehe: 0 };
  function titelbildZeigen() {
    var da = !!titelbild.src, v = $('titelbild-vorschau');
    v.hidden = !da; if (da) v.src = titelbild.src; else v.removeAttribute('src');
    $('titelbild-hinweis').hidden = da;
    $('titelbild-weg').hidden = !da;
    $('titelbild-alt-feld').hidden = !da;
    document.querySelector('.admin-bild__waehlen').textContent = da ? 'Anderes Bild wählen' : 'Bild hochladen';
  }
  $('f-titelbild').addEventListener('change', function (ev) {
    var feld = ev.target;
    bildLesen(feld.files[0]).then(function (b) {
      feld.value = '';
      if (!b) return;
      titelbild = b;
      titelbildZeigen();
      if (b.klein) A.melde('Das Bild ist eher klein. Auf grossen Bildschirmen kann es unscharf wirken.');
      $('f-titelbild-alt').focus();
      text.dispatchEvent(new Event('input', { bubbles: true }));
    }, function (f) { feld.value = ''; A.melde(f, null, 'achtung'); });
  });
  $('titelbild-weg').addEventListener('click', function () {
    titelbild = { src: '', breite: 0, hoehe: 0 }; $('f-titelbild-alt').value = '';
    titelbildZeigen(); text.dispatchEvent(new Event('input', { bubbles: true }));
  });
  function bildImText() {
    var auswahl = getSelection(), bereich = auswahl.rangeCount && text.contains(auswahl.anchorNode) ? auswahl.getRangeAt(0).cloneRange() : null;
    var feld = document.createElement('input');
    feld.type = 'file'; feld.accept = 'image/jpeg,image/png,image/webp';
    feld.addEventListener('change', function () {
      bildLesen(feld.files[0]).then(function (b) {
        if (!b) return;
        return A.dialog({
          titel: 'Bild einfügen', ja: 'Einfügen',
          inhalt: '<img class="admin-dialog__bild" src="' + b.src + '" alt=""><label class="admin-feld__name" for="bild-alt">Was ist auf dem Bild zu sehen?</label><input class="admin-feld__eingabe" id="bild-alt" type="text" required maxlength="160">' +
            '<label class="admin-feld__name" for="bild-text">Bildunterschrift <span class="admin-klein">(freiwillig)</span></label><input class="admin-feld__eingabe" id="bild-text" type="text" maxlength="200">',
          ergebnis: function (d) { return { alt: d.querySelector('#bild-alt').value.trim(), text: d.querySelector('#bild-text').value.trim() }; }
        }).then(function (r) {
          if (!r) return;
          /* als eigener Block nach dem Absatz, in dem der Cursor stand (insertHTML würde das Bild mitten in den Satz setzen) */
          var fig = document.createElement('figure'), img = document.createElement('img');
          img.src = b.src; img.alt = r.alt; img.width = b.breite; img.height = b.hoehe;
          fig.appendChild(img);
          if (r.text) { var cap = document.createElement('figcaption'); cap.textContent = r.text; fig.appendChild(cap); }
          var block = bereich ? bereich.endContainer : null;
          while (block && block.parentNode !== text) block = block.parentNode;
          if (block) block.after(fig); else text.appendChild(fig);
          if (!fig.nextElementSibling) { var p = document.createElement('p'); p.appendChild(document.createElement('br')); fig.after(p); }
          fig.scrollIntoView({ block: 'nearest' });
          text.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }, function (f) { A.melde(f, null, 'achtung'); });
    });
    feld.click();
  }

  /* ---------- Editor ---------- */
  function befehl(name, wert) { text.focus(); document.execCommand(name, false, wert); }
  function block(tag) {
    var jetzt = String(document.queryCommandValue('formatBlock')).toLowerCase();
    befehl('formatBlock', jetzt === tag ? 'p' : tag);
  }
  function linkSetzen() {
    var auswahl = getSelection(), bereich = auswahl.rangeCount && text.contains(auswahl.anchorNode) ? auswahl.getRangeAt(0).cloneRange() : null;
    if (!bereich || bereich.collapsed) return A.melde('Markiere zuerst den Text, der zum Link werden soll.');
    A.dialog({
      titel: 'Link einfügen', ja: 'Einfügen',
      inhalt: '<label class="admin-feld__name" for="link-ziel">Adresse</label><input class="admin-feld__eingabe" id="link-ziel" type="text" required placeholder="https://... oder /jobs/" pattern="(https?://|/|mailto:|tel:).+" title="Beginnt mit https:// oder mit /">',
      ergebnis: function (d) { return d.querySelector('input').value.trim(); }
    }).then(function (ziel) {
      if (!ziel) return;
      text.focus();
      auswahl.removeAllRanges();
      auswahl.addRange(bereich);
      document.execCommand('createLink', false, ziel);
    });
  }
  var WERKZEUG = {
    h2: function () { block('h2'); }, h3: function () { block('h3'); }, fett: function () { befehl('bold'); },
    liste: function () { befehl('insertUnorderedList'); }, nummern: function () { befehl('insertOrderedList'); }, link: linkSetzen,
    tabelle: function () {
      befehl('insertHTML', '<figure><table><caption>Titel der Tabelle</caption><thead><tr><th scope="col">Spalte 1</th><th scope="col">Spalte 2</th></tr></thead><tbody><tr><td>Wert</td><td>Wert</td></tr><tr><td>Wert</td><td>Wert</td></tr></tbody></table></figure><p><br></p>');
    },
    bild: bildImText,
    box: function () { befehl('insertHTML', '<div class="artikel-box"><h3>Titel der Infobox</h3><p>Text der Infobox</p></div><p><br></p>'); }
  };
  var leiste = document.querySelector('.admin-werkzeug');
  leiste.addEventListener('mousedown', function (ev) { ev.preventDefault(); }); /* Auswahl im Text behalten */
  leiste.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-werkzeug]');
    if (b) { WERKZEUG[b.getAttribute('data-werkzeug')](); text.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  function leisteZeigen() {
    if (!text.contains(getSelection().anchorNode)) return;
    var fb = String(document.queryCommandValue('formatBlock')).toLowerCase();
    var an = { h2: fb === 'h2', h3: fb === 'h3', fett: document.queryCommandState('bold'), liste: document.queryCommandState('insertUnorderedList'), nummern: document.queryCommandState('insertOrderedList') };
    Object.keys(an).forEach(function (k) { leiste.querySelector('[data-werkzeug="' + k + '"]').setAttribute('aria-pressed', an[k]); });
  }
  document.addEventListener('selectionchange', leisteZeigen);
  text.addEventListener('paste', function (ev) {
    ev.preventDefault();
    var h = ev.clipboardData.getData('text/html'), t = ev.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, h ? saeubern(h) : t.split(/\n\s*\n/).map(function (x) { return '<p>' + esc(x.trim()).replace(/\n/g, '<br>') + '</p>'; }).join(''));
  });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* ältere Browser */ }

  function klartext(html) { var d = new DOMParser().parseFromString(html.replace(/<\/(p|h\d|li|td|th|caption)>/g, ' </$1>'), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); }
  /* zählt H2 und H3 im Text, auch Titel von Infoboxen (H3); eine Infobox darf vor dem ersten H2 stehen */
  function ueberschriften(html) {
    var r = { h2: 0, h3: 0, zuFrueh: '', leer: false };
    new DOMParser().parseFromString(html, 'text/html').querySelectorAll('h2, h3, h4').forEach(function (h) {
      var t = h.textContent.trim(), art = h.nodeName.toLowerCase();
      if (!t) { r.leer = true; return; }
      if (art === 'h4') return;
      r[art] += 1;
      if (art === 'h3' && !r.h2 && !r.zuFrueh && !h.closest('.artikel-box')) r.zuFrueh = t;
    });
    return r;
  }
  /* Links auf scale-z.ch und fremde Seiten (Quellen); Anker, Mail und Telefon zählen nicht */
  function linksZaehlen(html) {
    var r = { eigene: 0, quellen: 0 };
    new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^(#|mailto:|tel:)/i.test(h)) return;
      r[/^https?:\/\//i.test(h) && !/^https?:\/\/(www\.)?scale-z\.ch(\/|$)/i.test(h) ? 'quellen' : 'eigene'] += 1;
    });
    return r;
  }
  function minuten(html) { return Math.max(1, Math.round(klartext(html).split(' ').length / 200)); }

  vorlage = window.AdminVorlage({
    art: 'blog', pfad: 'blog', wort: 'Artikel', maennlich: true,
    leer: function () { return { slug: '', titel: '', kategorie: '', autor: A.NUTZER.name.toLowerCase(), fachbereiche: [], auszug: '', einleitung: '', html: '', bild: '', bildAlt: '', publiziert: '', status: 'entwurf' }; },
    fuellen: function (e) {
      $('f-titel').value = e.titel;
      $('f-kategorie').value = e.kategorie;
      $('f-auszug').value = e.auszug;
      $('f-einleitung').value = e.einleitung;
      document.querySelector('[name="autor"][value="' + e.autor + '"]').checked = true;
      text.innerHTML = saeubern(e.html);
      titelbild = { src: e.bild ? (/^data:/.test(e.bild) ? e.bild : '../../' + e.bild) : '', breite: e.bildBreite || 0, hoehe: e.bildHoehe || 0 };
      $('f-titelbild-alt').value = e.bildAlt || '';
      titelbildZeigen();
      $('publiziert').textContent = e.publiziert ? A.datumDe(e.publiziert) : 'Wird beim Veröffentlichen gesetzt';
    },
    lesen: function (e) {
      e.titel = $('f-titel').value.trim();
      e.kategorie = $('f-kategorie').value;
      e.auszug = $('f-auszug').value.trim();
      e.einleitung = $('f-einleitung').value.trim();
      e.autor = document.querySelector('[name="autor"]:checked').value;
      e.html = saeubern(text.innerHTML);
      e.bild = titelbild.src.replace(/^\.\.\/\.\.\//, '');
      e.bildAlt = e.bild ? $('f-titelbild-alt').value.trim() : '';
      if (titelbild.breite) { e.bildBreite = titelbild.breite; e.bildHoehe = titelbild.hoehe; }
      return e;
    },
    google: function (e) { return { zusatz: ' | ScaleZ Blog', text: e.auszug, feld: 'f-auszug' }; },
    pruefen: function (e) {
      var p = [], links = linksZaehlen(e.html), zahlen = /\d\s*(?:%|Prozent)|CHF|Franken/.test(klartext(e.html)), worte = klartext(e.html).split(' ').filter(Boolean).length, titel = ueberschriften(e.html);
      $('lesezeit').textContent = A.mehrzahl(minuten(e.html), 'Minute', 'Minuten');
      function regel(gut, feld, ja, nein, stufe, ebene) { p.push({ stufe: gut ? 'ok' : (stufe || 'fehlt'), feld: feld, text: gut ? ja : nein, ebene: ebene }); }
      regel(e.titel, 'f-titel', 'Titel steht', 'Titel fehlt', '', 'H1');
      regel(e.kategorie, 'f-kategorie', 'Kategorie gewählt', 'Kategorie wählen');
      regel(e.auszug, 'f-auszug', 'Kurztext steht', 'Kurztext für Google und die Übersicht fehlt');
      regel(e.einleitung, 'f-einleitung', 'Einleitung steht', 'Einleitung fehlt');
      regel(worte >= 20, 'f-text', A.mehrzahl(worte, 'Wort', 'Wörter') + ' Text', 'Text fehlt');
      if (worte >= 20) {
        regel(titel.h2 >= 2, 'f-text', titel.h2 + ' Zwischentitel', 'Mindestens 2 Zwischentitel setzen', 'tipp', 'H2');
        regel(true, '', titel.h3 ? titel.h3 + ' Untertitel' : 'Keine Untertitel, sie sind freiwillig', '', '', 'H3');
      }
      if (titel.zuFrueh) p.push({ stufe: 'tipp', feld: 'f-text', ebene: 'H3', text: '«' + titel.zuFrueh + '» steht vor dem ersten H2. Setze zuerst einen Zwischentitel' });
      if (titel.leer) p.push({ stufe: 'tipp', feld: 'f-text', text: 'Eine Überschrift im Text ist leer' });
      if (e.bild) regel(e.bildAlt, 'f-titelbild-alt', 'Titelbild ist beschrieben', 'Beschreibe kurz, was auf dem Titelbild zu sehen ist', 'tipp');
      var ohneAlt = new DOMParser().parseFromString(e.html, 'text/html').querySelectorAll('img:not([alt]), img[alt=""]').length;
      if (ohneAlt) p.push({ stufe: 'tipp', feld: 'f-text', text: A.mehrzahl(ohneAlt, 'Bild', 'Bilder') + ' im Text ohne Beschreibung' });
      if (worte >= 20) {
        regel(links.eigene, 'f-text', A.mehrzahl(links.eigene, 'Link', 'Links') + ' auf eigene Seiten', 'Verlinke eine passende Seite oder Stelle', 'tipp');
        if (links.quellen || zahlen) regel(links.quellen, 'f-text', A.mehrzahl(links.quellen, 'Quelle', 'Quellen') + ' verlinkt', 'Im Text stehen Zahlen ohne Quelle. Verlinke, woher sie stammen', 'tipp');
      }
      return p;
    },
    vorschau: function (e, d) {
      var q = function (x) { return d.querySelector(x); }, titel = e.titel || 'Titel des Artikels', tag = e.publiziert || A.isoHeute();
      var person = e.autor === 'kevin' ? ['../../assets/images/kevin-kigle-portrait-gross-450.webp', 'Managing Director bei ScaleZ'] : ['../../assets/images/max-schoenpflug-portrait-450.webp', 'Managing Partner bei ScaleZ'];
      var kategorie = A.Daten.kategorien().find(function (k) { return k.slug === e.kategorie; });
      q('.breadcrumb [aria-current]').textContent = titel;
      q('.blog-artikel__pill').textContent = kategorie ? kategorie.name : 'Kategorie';
      q('.blog-artikel__fach').hidden = !e.fachbereiche.length;
      q('.blog-artikel__fach').textContent = e.fachbereiche.map(function (x) { return (A.BRANCHEN[x] || [A.FACHBEREICHE[x] || x])[0]; }).join(', ');
      q('#seitentitel').textContent = titel;
      q('.blog-artikel-hero__lede').textContent = e.einleitung || 'Hier steht die Einleitung.';
      d.querySelectorAll('.blog-artikel__autor-bild').forEach(function (b) { if (b.getAttribute('src') !== person[0]) b.src = person[0]; });
      q('.blog-artikel__meta-text').innerHTML = '<span class="blog-artikel__autor">' + esc(A.AUTOREN[e.autor]) + '</span>, ' + person[1] + '<br>' + A.datumDe(tag) + ' · ' + A.mehrzahl(minuten(e.html), 'Minute', 'Minuten') + ' Lesezeit';
      q('.page-autorenzeile__bild').src = '../../assets/images/autor-' + (e.autor === 'kevin' ? 'kevin' : 'max') + '-160.webp';
      q('.page-autorenzeile__name').innerHTML = 'Autor: <a class="text-link" href="#">' + esc(A.AUTOREN[e.autor]) + '</a>, ' + (e.autor === 'kevin' ? 'Managing Director' : 'Managing Partner') + ' bei ScaleZ';
      q('.page-autorenzeile__datum').textContent = 'Zuletzt aktualisiert ' + A.datumDe(tag);
      var feld = q('.blog-artikel__text');
      var oben = e.bild ? '<figure class="blog-artikel__titelbild"><img src="' + esc(/^data:/.test(e.bild) ? e.bild : '../../' + e.bild) + '" alt="' + esc(e.bildAlt) + '"></figure>' : '';
      feld.innerHTML = oben + ((e.html || '<p>Hier steht der Text.</p>').replace(/src="\/assets\//g, 'src="../../assets/')); /* e.html ist gefiltert, siehe saeubern() */
      var inhalt = Array.prototype.map.call(feld.querySelectorAll('h2'), function (h) { return '<li><a href="#">' + esc(h.textContent) + '</a></li>'; });
      q('.blog-toc').hidden = !inhalt.length;
      q('.blog-toc__list').innerHTML = inhalt.join('');
    }
  });
})();
