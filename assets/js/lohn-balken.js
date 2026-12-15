/* ==========================================================================
   LOHN-BALKEN (15.12.2026, Design «Alles Sand»)
   Macht aus jeder Lohntabelle (.mb2-lohn-c .mb2-sheet) eine übersichtliche Liste:
   1. Gruppe «Mindestlohn …»: Zeilen mit Monatslohn oder Quelle GAV/LMV/Mindestlohn, ohne Balken.
   2. Gruppe «Jahreslohn …»: jede Zeile mit einem Balken auf einer gemeinsamen Skala
      (Spanne = Balken, Einzelwert = Punkt, Median = Strich im Balken), nach Lohn sortiert.
   Texte, Zahlen und Quellen werden 1:1 aus der Tabelle übernommen. Die Tabelle bleibt im HTML
   (Suchmaschinen, ohne JavaScript) und wird nur ausgeblendet, wenn die Liste steht.
   Zurücknehmen: Script-Einbindung auf den Fachbereich-Seiten entfernen.
   ========================================================================== */
(function () {
  function zahlen(text) {
    var t = text.replace(/\d+\s*%/g, '').replace(/['’]/g, '');
    return (t.match(/\d+/g) || []).map(Number);
  }

  function lesen(tr) {
    var name = tr.querySelector('th');
    var betrag = tr.querySelector('.mb2-sheet__amount');
    var quelle = tr.querySelector('.mb2-sheet__source');
    var text = betrag ? betrag.textContent.trim() : '';
    var n = zahlen(text);
    var z = { name: name ? name.innerHTML : '', text: text, quelle: quelle ? quelle.innerHTML : '',
              monat: /Monat/i.test(text), ab: /^\s*(ab|mindestens)\b/i.test(text) };
    z.mindest = z.monat || /Mindestlohn|LMV|GAV/i.test(quelle ? quelle.textContent : '');
    if (/\(/.test(text) && n.length >= 3) { z.median = n[0]; z.von = n[1]; z.bis = n[2]; }
    else if (n.length >= 2) { z.von = Math.min(n[0], n[1]); z.bis = Math.max(n[0], n[1]); }
    else if (n.length === 1) { z.von = n[0]; z.bis = z.ab ? null : n[0]; }
    return z;
  }

  function mitte(z) {
    if (z.median != null) return z.median;
    return z.bis == null ? (z.von || 0) : ((z.von || 0) + z.bis) / 2;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function fmt(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "'"); }

  function zeile(z, skala) {
    var li = el('li', 'lohnliste__zeile');
    var kopf = el('div', 'lohnliste__funktion');
    kopf.appendChild(el('span', 'lohnliste__name', z.name));
    if (z.quelle) kopf.appendChild(el('span', 'lohnliste__quelle', z.quelle));
    li.appendChild(kopf);

    if (skala && z.von != null) {
      var spur = el('div', 'lohnliste__spur');
      spur.setAttribute('aria-hidden', 'true');
      var pos = function (v) { return ((v - skala.min) / (skala.max - skala.min) * 100).toFixed(2) + '%'; };
      var bis = z.bis == null ? skala.max : z.bis;
      var balken = el('span', 'lohnliste__balken' + (z.bis == null ? ' lohnliste__balken--offen' : '') + (z.von === bis ? ' lohnliste__balken--punkt' : ''));
      balken.style.left = pos(z.von);
      balken.style.width = 'calc(' + pos(bis) + ' - ' + pos(z.von) + ')';
      spur.appendChild(balken);
      if (z.median != null) {
        var m = el('span', 'lohnliste__median');
        m.style.left = pos(z.median);
        spur.appendChild(m);
      }
      li.appendChild(spur);
    } else if (skala) {
      li.appendChild(el('div', 'lohnliste__spur lohnliste__spur--leer'));
    }

    li.appendChild(el('div', 'lohnliste__betrag', z.text));
    return li;
  }

  function skalaVon(zeilen) {
    var werte = [];
    zeilen.forEach(function (z) { [z.von, z.bis, z.median].forEach(function (v) { if (v != null) werte.push(v); }); });
    if (!werte.length) return null;
    var lo = Math.min.apply(null, werte), hi = Math.max.apply(null, werte);
    var schritt = [10000, 20000, 25000, 50000].filter(function (s) { return (hi - lo) / s <= 5; })[0] || 50000;
    var min = Math.floor(lo / schritt) * schritt, max = Math.ceil(hi / schritt) * schritt;
    if (max - hi < schritt * 0.15) max += schritt;          // Luft rechts für offene «ab»-Balken
    var ticks = [];
    for (var v = min; v <= max; v += schritt) ticks.push(v);
    return { min: min, max: max, ticks: ticks };
  }

  function gruppe(titel, zeilen, mitBalken) {
    var sec = el('div', 'lohnliste__gruppe' + (mitBalken ? ' lohnliste__gruppe--balken' : ''));
    var kopf = el('div', 'lohnliste__kopf');
    kopf.appendChild(el('p', 'lohnliste__titel', titel));
    var skala = mitBalken ? skalaVon(zeilen) : null;
    if (skala) {
      var achse = el('div', 'lohnliste__achse');
      achse.setAttribute('aria-hidden', 'true');
      skala.ticks.forEach(function (t) {
        var s = el('span', 'lohnliste__tick', fmt(t / 1000) + 'k');
        s.style.left = ((t - skala.min) / (skala.max - skala.min) * 100) + '%';
        achse.appendChild(s);
      });
      kopf.appendChild(achse);
      sec.style.setProperty('--ticks', skala.ticks.length - 1);
    }
    sec.appendChild(kopf);
    var ul = el('ul', 'lohnliste__liste');
    zeilen.forEach(function (z) { ul.appendChild(zeile(z, skala)); });
    sec.appendChild(ul);
    return sec;
  }

  function bauen(sheet) {
    var tabelle = sheet.querySelector('.mb2-sheet__table');
    if (!tabelle || tabelle.classList.contains('mb2-sheet__table--compare') || sheet.querySelector('.lohnliste')) return;
    var alle = [].map.call(tabelle.querySelectorAll('tbody tr'), lesen);
    var kopfLohn = (tabelle.querySelector('thead th:nth-child(2)') || {}).textContent || '';
    var mindest = alle.filter(function (z) { return z.mindest; });
    var markt = alle.filter(function (z) { return !z.mindest; })
      .sort(function (a, b) { return mitte(a) - mitte(b); });   // nach Median, sonst Mitte der Spanne

    var box = el('div', 'lohnliste');
    if (mindest.length) {
      var nurMindest = mindest.every(function (z) { return /Mindestlohn|LMV|GAV/i.test(z.quelle.replace(/<[^>]+>/g, '')) && !/Median/i.test(z.name); });
      box.appendChild(gruppe(nurMindest ? 'Mindestlohn nach Gesamtarbeitsvertrag' : 'Mindestlöhne und Monatslöhne', mindest, false));
    }
    if (markt.length) {
      var titel = /Median/i.test(kopfLohn) ? 'Jahreslohn brutto · Median und mittlere Spanne' : 'Jahreslohn brutto bei 100 %';
      box.appendChild(gruppe(titel, markt, true));
    }
    if (/Median/i.test(kopfLohn)) {
      box.appendChild(el('p', 'lohnliste__legende',
        '<span class="lohnliste__legende-balken" aria-hidden="true"></span> mittlere Spanne' +
        '<span class="lohnliste__legende-median" aria-hidden="true"></span> Median'));
    }

    var scroll = sheet.querySelector('.mb2-sheet__scroll');
    scroll.parentNode.insertBefore(box, scroll);
    scroll.hidden = true;
    sheet.classList.add('mb2-sheet--lohnliste');
  }

  function start() {
    [].forEach.call(document.querySelectorAll('.mb2-lohn-c .mb2-sheet'), bauen);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
