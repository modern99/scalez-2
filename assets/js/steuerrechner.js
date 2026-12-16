/* steuerrechner.js: Netto-Rechner im Hero von /fachkraefte/steuerrechner/ (Rollo 10.12.2026).
   Rechenweg und Tarifdaten wie auf der Netlify-Vorlage (Quellensteuertarife der ESTV, Sozialabzüge).
   Daten unter assets/data/steuerrechner/, aktuell gehalten von tools/steuerdaten.py:
     <jahr>/<kanton>.json  Tarif, wird erst beim Wählen geladen
     stand.json            welche Kantone für welches Jahr schon da sind
     sozial.json           AHV, ALV, NBU, BVG je Jahr (von Hand gepflegt)
     kurse.json            Wechselkurse EUR und USD
   Gerechnet wird mit dem laufenden Jahr. Fehlt es noch, gilt das letzte vorhandene Jahr und im Hinweis steht es.
   Läuft nur im Browser, es wird nichts gespeichert oder gesendet. Ohne JavaScript bleibt das Formular leer.
   Startzustand (14.12.2026): Bruttolohn 0, Wohnort und Alter «Keine Angabe» (value="", abgeblendet); rechts steht der Starthinweis aus dem HTML (#strh-leer),
   solange der Lohn 0 ist oder Wohnort/Alter fehlen. Die Texte stehen im HTML, hier nur die Meldungen für fehlende Angaben.
   Beispielwerte (16.12.2026, Wunsch Max): leere Felder rechnen mit BEISPIEL (CHF 100'000, Zürich, 35 - 44 Jahre). Die Werte stehen grau
   als Platzhalter im Formular, das Ergebnis zeigt dann den Hinweis «Beispiel» (#strh-beispiel) und wird scharf, sobald alles eigene Werte sind. */
(function () {
  'use strict';

  var form = document.querySelector('[data-strh]');
  if (!form) return;

  var JAHR = new Date().getFullYear();
  var SOZIAL = null; /* kommt aus sozial.json, siehe grundlagen() */
  var ALTER_GUTSCHRIFT = { '18-24': 0, '25-34': 0.07, '35-44': 0.1, '45-54': 0.15, '55-64': 0.18, '65+': 0 };
  var MAX_KINDER = 5;
  var BEISPIEL = { lohn: 100000, kanton: 'ZH', alter: '35-44' };
  var KANTONE = {
    AG: 'Aargau', AI: 'Appenzell Innerrhoden', AR: 'Appenzell Ausserrhoden', BE: 'Bern', BL: 'Basel-Landschaft',
    BS: 'Basel-Stadt', FR: 'Freiburg', GE: 'Genf', GL: 'Glarus', GR: 'Graubünden', JU: 'Jura', LU: 'Luzern',
    NE: 'Neuenburg', NW: 'Nidwalden', OW: 'Obwalden', SG: 'St. Gallen', SH: 'Schaffhausen', SO: 'Solothurn',
    SZ: 'Schwyz', TG: 'Thurgau', TI: 'Tessin', UR: 'Uri', VD: 'Waadt', VS: 'Wallis', ZG: 'Zug', ZH: 'Zürich'
  };
  var datenPfad = form.getAttribute('data-daten') || '';
  var KIRCHE_HILFE = form.querySelector('#strh-kirche-hilfe').textContent;

  function $(id) { return form.querySelector('#' + id); }
  var el = {
    lohn: $('strh-lohn'), lohnFehler: $('strh-lohn-fehler'), kanton: $('strh-kanton'), zivil: $('strh-zivilstand'),
    kinder: $('strh-kinder'), alter: $('strh-alter'), kircheHilfe: $('strh-kirche-hilfe'),
    kirche: form.querySelectorAll('input[name="kirche"]'), partner: form.querySelectorAll('input[name="partner"]'),
    waehrung: $('strh-waehrung'), kurs: $('strh-kurs'), beispiel: $('strh-beispiel'), leer: $('strh-leer'), rows: $('strh-zeilen'), hinweis: $('strh-hinweis')
  };
  function f(name) { return form.querySelector('[data-f="' + name + '"]'); }
  var START_HINWEIS = el.leer.textContent; /* Starthinweis steht im HTML */

  /* ---------- Eingaben lesen ---------- */
  var MAX_BETRAG = 999999999; /* Lohnfeld: nur Ziffern, 0 bis 999999999 */
  function parseBetrag(text) {
    var z = String(text || '').replace(/\D/g, '').slice(0, 9);
    return z === '' ? null : Number(z);
  }
  function tausender(ziffern) { return ziffern.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); } /* 1.000, 1.000.000 */
  function lohnText(n) { return tausender(String(Math.min(Math.max(Math.round(n), 0), MAX_BETRAG))); }
  function fmt(n) {
    var a = Math.round(n);
    return (a < 0 ? '-' : '') + String(Math.abs(a)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  }
  function pct(basispunkte) { return (basispunkte / 100).toFixed(2).replace('.', ',') + ' %'; }
  function radio(list) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return null;
  }
  function setRadio(list, wert) {
    for (var i = 0; i < list.length; i++) list[i].checked = list[i].value === wert;
  }
  function sperren(list, aus) {
    for (var i = 0; i < list.length; i++) list[i].disabled = aus;
  }

  /* ---------- Sozialabzüge ---------- */
  function koordinierterLohn(lohn) {
    var b = SOZIAL.bvg;
    return lohn < b.eintritt ? 0 : Math.max(Math.min(lohn, b.obergrenze) - b.koordination, b.minKoordiniert);
  }
  function sozialabzuege(brutto, alter) {
    var lohn = Math.max(brutto, 0), rente = alter === '65+';
    var versichert = Math.min(lohn, SOZIAL.versichertMax);
    var ahv = (rente ? Math.max(lohn - SOZIAL.ahvFreibetragRente, 0) : lohn) * SOZIAL.ahvIvEo;
    var alv = rente ? 0 : versichert * SOZIAL.alv;
    var nbu = versichert * SOZIAL.nbu;
    var gutschrift = ALTER_GUTSCHRIFT[alter] || 0;
    var bvg = (gutschrift > 0 ? koordinierterLohn(lohn) : 0) * gutschrift * SOZIAL.bvg.anteil;
    return { ahv: ahv, alv: alv, nbu: nbu, bvg: bvg, gutschrift: gutschrift, total: ahv + alv + nbu + bvg };
  }

  /* ---------- Quellensteuertarif ---------- */
  function tarifCode(verheiratet, partnerArbeitet, kinder) {
    var k = Math.min(Math.max(Math.trunc(kinder), 0), MAX_KINDER);
    if (verheiratet) return (partnerArbeitet ? 'C' : 'B') + k;
    return k === 0 ? 'A0' : 'H' + k;
  }
  function tarifWaehlen(daten, code, mitKirche) {
    var wunsch = code + (mitKirche ? 'Y' : 'N'), ersatz = code + (mitKirche ? 'N' : 'Y');
    var gewaehlt = wunsch in daten.tariffs ? wunsch : ersatz;
    if (!(gewaehlt in daten.tariffs)) throw new Error('Tarif ' + code + ' fehlt');
    return { code: gewaehlt, mitKirche: gewaehlt.charAt(gewaehlt.length - 1) === 'Y' };
  }
  function tarifEntpacken(t) {
    var ab = [], rate = [], o = 0, u = 0, i;
    for (i = 0; i < t.a.length; i++) { o += t.a[i]; u += t.s[i]; ab.push(o); rate.push(u); }
    var min = Array.isArray(t.m) ? t.m : ab.map(function () { return typeof t.m === 'number' ? t.m : 0; });
    return { ab: ab, rate: rate, min: min };
  }
  function tarifStufe(t, monatslohn) {
    var r = Math.floor(monatslohn), i = 0, s = t.ab.length - 1;
    while (i < s) {
      var o = (i + s + 1) >> 1;
      if (t.ab[o] <= r) i = o; else s = o - 1;
    }
    return { rate: t.rate[i], min: t.min[i] };
  }
  function steuer(tarif, brutto) {
    if (!(brutto > 0)) return { steuer: 0, satz: 0 };
    var monat = brutto / 12, st = tarifStufe(tarif, monat);
    return { steuer: Math.max(monat * st.rate / 1e4, st.min / 100) * 12, satz: st.rate };
  }

  /* ---------- Tarifdaten laden ---------- */
  var cache = {};
  function holeJson(datei) {
    return fetch(datenPfad + datei).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  /* jüngstes Jahr bis und mit heute, für das es Daten gibt */
  function letztesJahr(jahre) {
    var da = jahre.map(Number).filter(function (j) { return j <= JAHR; });
    if (!da.length) throw new Error('Keine Daten bis ' + JAHR);
    return Math.max.apply(null, da);
  }
  var grundlagenAnfrage = null;
  function grundlagen() {
    if (!grundlagenAnfrage) {
      grundlagenAnfrage = Promise.all([holeJson('stand.json'), holeJson('sozial.json')]).then(function (d) {
        SOZIAL = d[1][letztesJahr(Object.keys(d[1]))];
        return d[0].tarife;
      });
      grundlagenAnfrage.catch(function () { grundlagenAnfrage = null; });
    }
    return grundlagenAnfrage;
  }
  function laden(kanton) {
    if (!cache[kanton]) {
      cache[kanton] = grundlagen().then(function (tarife) {
        var jahr = letztesJahr(Object.keys(tarife).filter(function (j) { return kanton in tarife[j]; }));
        return holeJson(jahr + '/' + kanton.toLowerCase() + '.json');
      });
      cache[kanton].catch(function () { delete cache[kanton]; });
    }
    return cache[kanton];
  }

  /* ---------- Anzeige ---------- */
  var zaehler = 0;
  /* Vorschau: ohne gültige Angaben steht das Ergebnis unscharf (Klasse is-vorschau, aria-hidden) hinter dem Hinweis; kein Layoutsprung, da die Zeilen immer im Fluss bleiben */
  function zeigeLeer(text) {
    if (el.beispiel) el.beispiel.hidden = true;
    el.rows.classList.remove('is-beispiel');
    el.rows.classList.add('is-vorschau');
    el.rows.setAttribute('aria-hidden', 'true');
    el.leer.hidden = false;
    el.leer.textContent = text;
  }
  function setze(name, text) { var n = f(name); if (n) n.textContent = text; }
  var faktor = 1; /* Einheiten der gewählten Währung pro 1 CHF, gerechnet wird immer in CHF */
  function minus(n) { return n > 0 ? '- ' + fmt(n * faktor) : '0'; }

  /* ---------- Währung (CHF/EUR/USD) ----------
     Der Kurs steht in kurse.json auf unserer Website (einmal am Tag von frankfurter.dev geholt, Referenzkurse der EZB).
     Der Browser ruft keine Dritten auf. Gerechnet wird in CHF, Eingabe und Anzeige in der gewählten Währung. */
  var kurse = null, kursDatum = '', kursAnfrage = null;
  var aktuelleWaehrung = 'CHF';
  function kursHolen() {
    if (!kursAnfrage) {
      kursAnfrage = holeJson('kurse.json').then(function (d) {
        if (!d || !(d.EUR > 0) || !(d.USD > 0)) throw new Error('Kurs unvollständig');
        kurse = { CHF: 1, EUR: d.EUR, USD: d.USD };
        kursDatum = d.datum || '';
        return kurse;
      });
      kursAnfrage.catch(function () { kursAnfrage = null; });
    }
    return kursAnfrage;
  }
  function kursVon(code) {
    if (code === 'CHF') return Promise.resolve(1);
    return kursHolen().then(function (k) { return k[code]; });
  }
  function datumDe(iso) {
    var t = String(iso).split('-');
    return t.length === 3 ? t[2] + '.' + t[1] + '.' + t[0] : iso;
  }
  function zeigeKurs(code) {
    var n = el.kurs;
    if (code === 'CHF' || !kurse) { n.hidden = true; n.textContent = ''; return; }
    n.textContent = '';
    n.appendChild(document.createTextNode('Tageskurs: 1 CHF = ' + kurse[code].toFixed(4).replace(/0+$/, '') + ' ' + code +
      (kursDatum ? ' (' + datumDe(kursDatum) + ', ' : ' (') ));
    var a = document.createElement('a');
    a.className = 'text-link';
    a.href = 'https://frankfurter.dev/';
    a.rel = 'noopener nofollow';
    a.textContent = 'frankfurter.dev';
    n.appendChild(a);
    n.appendChild(document.createTextNode('). Berechnet in CHF.'));
    n.hidden = false;
  }
  function waehrungWechseln() {
    var neu = el.waehrung.value, alt = aktuelleWaehrung;
    if (neu === alt) return;
    var feld = el.waehrung.parentNode;
    feld.classList.add('is-laedt');
    Promise.all([kursVon(alt), kursVon(neu)]).then(function (k) {
      feld.classList.remove('is-laedt');
      var b = parseBetrag(el.lohn.value);
      if (b && b > 0) el.lohn.value = lohnText(b / k[0] * k[1]);
      aktuelleWaehrung = neu;
      rechnen();
    }).catch(function () {
      feld.classList.remove('is-laedt');
      el.waehrung.value = alt;
      el.waehrung.dispatchEvent(new Event('change', { bubbles: true }));
      el.kurs.textContent = 'Der Kurs ist gerade nicht verfügbar. Die Rechnung bleibt in ' + alt + '.';
      el.kurs.hidden = false;
    });
  }

  function kircheSteuern(daten, kanton) {
    var nur = daten && daten.church !== 'both' ? daten.church : null;
    if (nur) {
      setRadio(el.kirche, nur === 'withOnly' ? 'ja' : 'nein');
      el.kircheHilfe.textContent = 'Kanton ' + KANTONE[kanton] + (nur === 'withOnly' ? ': Tarife immer mit Kirchensteuer.' : ': Tarife ohne Kirchensteuer.');
    } else {
      el.kircheHilfe.textContent = KIRCHE_HILFE;
    }
    sperren(el.kirche, !!nur);
  }

  function rechnen() {
    var nr = ++zaehler;
    var text = el.lohn.value, eingabe = parseBetrag(text);
    var bsp = [];
    if (text.trim() === '') { eingabe = BEISPIEL.lohn; bsp.push(el.waehrung.value + " 100'000"); }
    var ungueltig = text.trim() !== '' && eingabe === null;
    var cur = aktuelleWaehrung;
    el.lohn.setAttribute('aria-invalid', ungueltig ? 'true' : 'false');
    el.lohnFehler.hidden = !ungueltig;

    var kanton = el.kanton.value || BEISPIEL.kanton;
    if (!el.kanton.value) bsp.push(KANTONE[BEISPIEL.kanton]);
    var alter = el.alter.value || BEISPIEL.alter;
    if (!el.alter.value) bsp.push('35 - 44 Jahre');
    var verheiratet = el.zivil.value === 'married';
    sperren(el.partner, !verheiratet);

    Promise.all([kanton ? laden(kanton) : Promise.resolve(null), kursVon(cur)]).then(function (erg) {
      if (nr !== zaehler) return;
      var daten = erg[0];
      faktor = erg[1];
      var brutto = eingabe && eingabe > 0 ? eingabe / faktor : eingabe;
      zeigeKurs(cur);
      kircheSteuern(daten, kanton);
      if (daten) {
        setze('jahr', String(daten.year));
        setze('jahr-hinweis', daten.year < JAHR ? 'Der Tarif ' + JAHR + ' ist für ' + KANTONE[kanton] + ' noch nicht verfügbar, wir rechnen mit ' + daten.year + '. ' : '');
      }
      if (!(brutto && brutto > 0)) {
        zeigeLeer(ungueltig ? 'Bitte gib einen gültigen Betrag ein.' : START_HINWEIS);
        return;
      }
      var fehlt = [];
      if (!daten) fehlt.push('deinen Wohnort');
      if (!alter) fehlt.push('dein Alter');
      if (fehlt.length) {
        zeigeLeer('Wähle noch ' + fehlt.join(' und ') + ', um deine Steuern zu berechnen.');
        return;
      }
      var wahl = tarifWaehlen(daten, tarifCode(verheiratet, radio(el.partner) === 'ja', Number(el.kinder.value)), radio(el.kirche) === 'ja');
      var st = steuer(tarifEntpacken(daten.tariffs[wahl.code]), brutto);
      var soz = sozialabzuege(brutto, alter);
      var netto = brutto - soz.total - st.steuer;

      setze('brutto', cur + ' ' + fmt(brutto * faktor));
      setze('ahv', minus(soz.ahv));
      setze('alv', minus(soz.alv));
      setze('alv-satz', soz.alv > 0 ? pct(SOZIAL.alv * 1e4) : '');
      setze('nbu', minus(soz.nbu));
      setze('bvg', minus(soz.bvg));
      setze('bvg-satz', soz.gutschrift > 0 && soz.bvg > 0 ? 'Min. BVG' : '');
      setze('steuer-name', wahl.mitKirche ? 'Steuern inkl. Kirche' : 'Steuern');
      setze('steuer', minus(st.steuer));
      setze('steuer-satz', pct(st.satz));
      setze('netto', cur + ' ' + fmt(netto * faktor));
      el.leer.hidden = true;
      el.rows.classList.toggle('is-beispiel', bsp.length > 0);
      if (el.beispiel) {
        el.beispiel.textContent = bsp.length ? 'Beispiel mit ' + bsp.join(', ') + '. Trag deine Zahlen ein.' : '';
        el.beispiel.hidden = !bsp.length;
      }
      el.rows.classList.remove('is-vorschau');
      el.rows.removeAttribute('aria-hidden');
    }).catch(function () {
      if (nr !== zaehler) return;
      zeigeLeer('Die Daten konnten nicht geladen werden. Bitte lade die Seite neu.');
    });
  }

  /* ---------- Start ---------- */
  var params = new URLSearchParams(window.location.search);
  var startLohn = parseBetrag(params.get('lohn') || '');
  if (startLohn && startLohn > 0) el.lohn.value = lohnText(startLohn);
  var startKanton = (params.get('kanton') || '').toUpperCase();
  if (KANTONE[startKanton]) el.kanton.value = startKanton;

  /* ---------- Auswahllisten im Stil der Seite (Pillen, Hover wie im Menü) ----------
     Das echte <select> bleibt die Quelle der Werte (versteckt), Schaltfläche und Liste werden davor gesetzt. */
  var CHECK = '<svg class="strh-dd__check" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var offen = null;
  function schliessen(zurueck) {
    if (!offen) return;
    var o = offen; offen = null;
    o.panel.hidden = true;
    o.trigger.setAttribute('aria-expanded', 'false');
    o.wrap.classList.remove('is-open');
    if (zurueck) o.trigger.focus();
  }
  document.addEventListener('click', function (e) { if (offen && !offen.wrap.contains(e.target)) schliessen(false); });

  function auswahlListe(select) {
    var wrap = select.parentNode;
    var label = form.querySelector('label[for="' + select.id + '"]');
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = select.id + '-wahl';
    trigger.className = 'form-field__input strh__input strh-dd__trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    var listId = select.id + '-liste';
    trigger.setAttribute('aria-controls', listId);
    if (label) label.setAttribute('for', trigger.id);
    if (select.getAttribute('aria-label')) trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
    var text = document.createElement('span');
    trigger.appendChild(text);
    var panel = document.createElement('div');
    panel.className = 'strh-dd__panel';
    panel.hidden = true;
    var list = document.createElement('ul');
    list.className = 'strh-dd__list';
    list.id = listId;
    list.setAttribute('role', 'listbox');
    if (label) list.setAttribute('aria-labelledby', label.id || (label.id = select.id + '-label'));
    else if (select.getAttribute('aria-label')) list.setAttribute('aria-label', select.getAttribute('aria-label'));
    panel.appendChild(list);
    var items = [];
    Array.prototype.forEach.call(select.options, function (o) {
      var li = document.createElement('li');
      li.className = 'strh-dd__option';
      li.setAttribute('role', 'option');
      li.setAttribute('tabindex', '-1');
      li.dataset.value = o.value;
      var span = document.createElement('span');
      span.textContent = o.textContent;
      li.appendChild(span);
      li.insertAdjacentHTML('beforeend', CHECK);
      li.addEventListener('click', function () { waehlen(o.value); schliessen(true); });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehlen(o.value); schliessen(true); }
      });
      list.appendChild(li);
      items.push(li);
    });
    select.hidden = true;
    select.setAttribute('tabindex', '-1');
    wrap.insertBefore(trigger, select);
    wrap.appendChild(panel);

    function anzeigen() {
      var gewaehlt = select.options[select.selectedIndex];
      text.textContent = gewaehlt ? gewaehlt.textContent : '';
      trigger.classList.toggle('is-leer', select.value === ''); /* «Keine Angabe»: abgeblendet */
      items.forEach(function (li) {
        var an = li.dataset.value === select.value;
        li.setAttribute('aria-selected', an ? 'true' : 'false');
      });
    }
    function waehlen(wert) {
      if (select.value !== wert) {
        select.value = wert;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      anzeigen();
    }
    function oeffnen() {
      schliessen(false);
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-open');
      offen = { wrap: wrap, panel: panel, trigger: trigger };
      var an = items.filter(function (li) { return li.getAttribute('aria-selected') === 'true'; })[0];
      if (an) list.scrollTop = Math.max(0, an.offsetTop - list.clientHeight / 2 + an.offsetHeight / 2);
    }
    function fokus(schritt) {
      var i = items.indexOf(document.activeElement);
      var n = i < 0 ? (schritt > 0 ? 0 : items.length - 1) : (i + schritt + items.length) % items.length;
      items[n].focus();
    }
    trigger.addEventListener('click', function () { if (panel.hidden) oeffnen(); else schliessen(false); });
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (panel.hidden) oeffnen();
        var an = items.filter(function (li) { return li.getAttribute('aria-selected') === 'true'; })[0];
        (an || items[0]).focus();
      }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); fokus(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); fokus(-1); }
      else if (e.key === 'Escape') { e.preventDefault(); schliessen(true); }
      else if (e.key === 'Tab') schliessen(false);
    });
    select.addEventListener('change', anzeigen);
    anzeigen();
  }
  Array.prototype.forEach.call(form.querySelectorAll('.strh__select > select'), auswahlListe);

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', rechnen);
  form.addEventListener('change', function (e) {
    if (e.target === el.waehrung) { waehrungWechseln(); return; }
    rechnen();
  });
  /* Lohnfeld: nur Ziffern zulassen (auch beim Einfügen), höchstens 9 Stellen */
  el.lohn.addEventListener('beforeinput', function (e) {
    if (e.data && /\D/.test(e.data)) e.preventDefault();
  });
  el.lohn.addEventListener('input', function () {
    var roh = el.lohn.value, pos = el.lohn.selectionStart;
    var vorCursor = roh.slice(0, pos == null ? roh.length : pos).replace(/\D/g, '').length;
    var ziffern = roh.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
    var neu = tausender(ziffern);
    if (neu !== roh) {
      el.lohn.value = neu;
      var p = 0, gezaehlt = 0;
      while (p < neu.length && gezaehlt < Math.min(vorCursor, ziffern.length)) { if (/\d/.test(neu.charAt(p))) gezaehlt++; p++; }
      if (el.lohn.setSelectionRange && document.activeElement === el.lohn) el.lohn.setSelectionRange(p, p);
    }
  });
  el.lohn.addEventListener('focus', function () {
    if (el.lohn.value === '0') setTimeout(function () { el.lohn.select(); }, 0);
  });
  rechnen();
}());
