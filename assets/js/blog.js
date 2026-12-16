/* ==========================================================================
   blog.js - Suche und Filter auf /blog/ (11.12.2026, Thread BLOG)

   Progressive Enhancement (CLAUDE.md 4.5): Alle Beiträge stehen im HTML. Das Skript blendet
   Karten nur aus und ein, es erzeugt keine Inhalte ausser den Vorschlägen im Dropdown.
   - Suchfeld mit Bereich «Titel und Text», «Nur Titel», «Nur Text».
   - Vorschläge (Dropdown, max. 6) erst ab 3 Buchstaben. Auswahl öffnet den Beitrag (Artikelseite).
   - Textsuche: der Volltext kommt aus suche.json (neben der Seite), wird erst beim Laden der Seite nachgeladen.
     Ohne Volltext (Datei fehlt) sucht «Text» im Einleitungssatz der Karte. Alle Texte stehen unabhängig davon in den Artikelseiten.
   - Enter oder «Suchen» filtert die Karten, leeres Feld setzt zurück.
   - Pillar-Boxen und Chips filtern nach Kategorie. Parameter q, bereich, kategorie werden beim Laden gelesen.
   - Tastatur: Pfeiltasten, Enter, Esc. Screenreader: combobox/listbox, Treffer-Anzahl in role="status".
   - Seiten (16.12.2026, wie Jobs): 15 Beiträge pro Seite, Seitenwahl unter der Liste (gleiche Knöpfe .job-pager).
     Neuer Filter oder neue Suche springt auf Seite 1. Ohne JavaScript bleiben alle Beiträge sichtbar.
   Markup-Vertrag: siehe public/blog/index.html (data-blog-*).
   ========================================================================== */
(function () {
  "use strict";

  var MIN_ZEICHEN = 3;
  var MAX_VORSCHLAEGE = 6;

  var form = document.querySelector("[data-blog-search]");
  var grid = document.querySelector("[data-blog-grid]");
  if (!form || !grid) return;

  var input = form.querySelector("input[name='q']");
  var list = form.querySelector(".blog-search__list");
  var status = document.querySelector("[data-blog-status]");
  var empty = document.querySelector("[data-blog-empty]");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-blog-chip]"));
  var pillars = Array.prototype.slice.call(document.querySelectorAll("[data-blog-kategorie]"));
  var resetBtn = document.querySelector("[data-blog-reset]");
  var resetInline = document.querySelector("[data-blog-reset-inline]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Umlaute zählen als ae/oe/ue (Eingabe «kuendigung» findet «Kündigung»), Akzente und ß werden geglättet
  function normChar(ch) {
    var c = ch.toLowerCase();
    if (c === "ä") return "ae";
    if (c === "ö") return "oe";
    if (c === "ü") return "ue";
    if (c === "ß") return "ss";
    return c.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function norm(s) {
    var out = "";
    var str = String(s);
    for (var i = 0; i < str.length; i++) out += normChar(str.charAt(i));
    return out.replace(/\s+/g, " ").trim();
  }

  var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-blog-card]")).map(function (el) {
    var titelEl = el.querySelector("[data-blog-titel]");
    var textEl = el.querySelector("[data-blog-text]");
    var pillEl = el.querySelector(".blog-card__pill");
    var titel = titelEl ? titelEl.textContent.trim() : "";
    // data-volltext (später der ganze Artikeltext) hat Vorrang vor dem Einleitungssatz
    var text = el.getAttribute("data-volltext") || (textEl ? textEl.textContent.trim() : "");
    return {
      el: el,
      href: (el.querySelector("a[href]") || {}).href || "",
      id: el.getAttribute("data-id"),
      kat: el.getAttribute("data-kategorie"),
      katName: pillEl ? pillEl.textContent.trim() : "",
      titel: titel,
      nTitel: norm(titel),
      nText: norm(text)
    };
  });

  var state = { q: "", bereich: "beides", kat: "", id: "" };

  // ------------------------------------------------------------------------
  // Seiten (15 pro Seite)

  var PRO_SEITE = 15;
  var seite = 1;
  var pager = document.createElement("nav");
  pager.className = "job-pager blog-pager";
  pager.setAttribute("aria-label", "Seiten der Beiträge");
  pager.hidden = true;
  grid.parentNode.insertBefore(pager, grid.nextSibling);

  function pagerButton(label, target, opts) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "job-pager__btn" + (opts && opts.cls ? " " + opts.cls : "");
    b.innerHTML = label;
    if (opts && opts.aria) b.setAttribute("aria-label", opts.aria);
    if (opts && opts.current) b.setAttribute("aria-current", "page");
    if (opts && opts.disabled) b.disabled = true;
    b.addEventListener("click", function () {
      seite = target;
      apply(true, true);
    });
    return b;
  }

  function renderPager(seiten) {
    pager.innerHTML = "";
    pager.hidden = seiten <= 1;
    if (seiten <= 1) return;
    pager.appendChild(pagerButton('<span aria-hidden="true">←</span> Zurück', seite - 1, { cls: "job-pager__btn--pfeil", disabled: seite === 1, aria: "Vorherige Seite" }));
    var liste = document.createElement("span");
    liste.className = "job-pager__seiten";
    for (var i = 1; i <= seiten; i++) {
      liste.appendChild(pagerButton(String(i), i, { current: i === seite, aria: "Seite " + i }));
    }
    pager.appendChild(liste);
    pager.appendChild(pagerButton('Weiter <span aria-hidden="true">→</span>', seite + 1, { cls: "job-pager__btn--pfeil", disabled: seite === seiten, aria: "Nächste Seite" }));
  }

  function bereich() {
    var r = form.querySelector("input[name='bereich']:checked");
    return r ? r.value : "beides";
  }

  function trifft(card, q, b) {
    var n = norm(q);
    if (!n) return true;
    var inTitel = card.nTitel.indexOf(n) !== -1;
    var inText = card.nText.indexOf(n) !== -1;
    if (b === "titel") return inTitel;
    if (b === "text") return inText;
    return inTitel || inText;
  }

  // ------------------------------------------------------------------------
  // Liste filtern

  var BEREICH_NAME = { beides: "Titel und Text", titel: "Titel", text: "Text" };

  function apply(scroll, keepPage) {
    if (keepPage !== true) seite = 1;
    var sichtbar = 0;
    var treffer = [];
    cards.forEach(function (c) {
      var ok = (!state.kat || c.kat === state.kat) &&
               (!state.id || c.id === state.id) &&
               (state.id || trifft(c, state.q, state.bereich));
      c.el.hidden = !ok;
      if (ok) { sichtbar += 1; treffer.push(c); }
    });
    var seiten = Math.max(1, Math.ceil(sichtbar / PRO_SEITE));
    if (seite > seiten) seite = seiten;
    treffer.forEach(function (c, i) {
      if (i < (seite - 1) * PRO_SEITE || i >= seite * PRO_SEITE) c.el.hidden = true;
    });
    renderPager(seiten);
    if (empty) empty.hidden = sichtbar !== 0;
    grid.hidden = sichtbar === 0;

    chips.forEach(function (chip) {
      var aktiv = (chip.getAttribute("data-blog-chip") || "") === state.kat;
      chip.setAttribute("aria-pressed", aktiv ? "true" : "false");
    });

    if (status) {
      var teile = [];
      if (state.id) {
        teile.push("ausgewählt");
      } else if (state.q) {
        teile.push("für «" + state.q + "» in " + BEREICH_NAME[state.bereich]);
      }
      if (state.kat) {
        var chip = chips.filter(function (c) { return c.getAttribute("data-blog-chip") === state.kat; })[0];
        if (chip) teile.push("Kategorie «" + chip.textContent.trim() + "»");
      }
      var anzahl = sichtbar + (sichtbar === 1 ? " Beitrag" : " Beiträge");
      var text = teile.length ? anzahl + " " + teile.join(", ") : anzahl;
      if (seiten > 1) text += " · Seite " + seite + " von " + seiten;
      status.textContent = text;
    }
    if (resetInline) resetInline.hidden = !(state.q || state.kat || state.id);

    if (scroll) {
      var ziel = document.getElementById("beitraege");
      if (ziel) ziel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  function zuruecksetzen() {
    state = { q: "", bereich: state.bereich, kat: "", id: "" };
    input.value = "";
    schliesse();
    apply(false);
  }

  // ------------------------------------------------------------------------
  // Vorschläge (Dropdown)

  var vorschlaege = [];
  var aktiv = -1;

  function schliesse() {
    list.hidden = true;
    list.innerHTML = "";
    vorschlaege = [];
    aktiv = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }

  function markiere(text, q) {
    var n = norm(q);
    var frag = document.createDocumentFragment();
    // Normalisierte Fassung mit Zuordnung zurück auf die Zeichen des Originals, damit auch bei Umlauten richtig markiert wird
    var low = "";
    var map = [];
    for (var i = 0; i < text.length; i++) {
      var piece = normChar(text.charAt(i));
      for (var k = 0; k < piece.length; k++) { low += piece.charAt(k); map.push(i); }
    }
    var at = n ? low.indexOf(n) : -1;
    if (at === -1) {
      frag.appendChild(document.createTextNode(text));
      return frag;
    }
    var von = map[at];
    var bis = map[at + n.length - 1] + 1;
    frag.appendChild(document.createTextNode(text.slice(0, von)));
    var m = document.createElement("mark");
    m.textContent = text.slice(von, bis);
    frag.appendChild(m);
    frag.appendChild(document.createTextNode(text.slice(bis)));
    return frag;
  }

  function zeigeVorschlaege() {
    var q = input.value.trim();
    if (norm(q).length < MIN_ZEICHEN) {
      schliesse();
      return;
    }
    var b = bereich();
    var treffer = cards.filter(function (c) { return trifft(c, q, b); });
    // Titel-Treffer zuerst
    var n = norm(q);
    treffer.sort(function (a, c) {
      return (c.nTitel.indexOf(n) !== -1) - (a.nTitel.indexOf(n) !== -1);
    });
    vorschlaege = treffer.slice(0, MAX_VORSCHLAEGE);
    list.innerHTML = "";
    if (!vorschlaege.length) {
      var li = document.createElement("li");
      li.className = "blog-search__none";
      li.setAttribute("role", "presentation");
      li.textContent = "Kein passender Beitrag gefunden.";
      list.appendChild(li);
    } else {
      vorschlaege.forEach(function (c, idx) {
        var li = document.createElement("li");
        li.className = "blog-search__item";
        li.id = "blog-vorschlag-" + idx;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        var kat = document.createElement("span");
        kat.className = "blog-search__item-kat";
        kat.textContent = c.katName;
        var titel = document.createElement("span");
        titel.className = "blog-search__item-titel";
        titel.appendChild(markiere(c.titel, q));
        li.appendChild(kat);
        li.appendChild(titel);
        // mousedown statt click: das Feld soll den Fokus nicht verlieren, bevor gewählt ist
        li.addEventListener("mousedown", function (ev) {
          ev.preventDefault();
          waehle(idx);
        });
        list.appendChild(li);
      });
    }
    aktiv = -1;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function setzeAktiv(idx) {
    var items = list.querySelectorAll("[role='option']");
    if (!items.length) return;
    if (idx < 0) idx = items.length - 1;
    if (idx >= items.length) idx = 0;
    aktiv = idx;
    Array.prototype.forEach.call(items, function (el, i) {
      el.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
    input.setAttribute("aria-activedescendant", items[idx].id);
    items[idx].scrollIntoView({ block: "nearest" });
  }

  function waehle(idx) {
    var c = vorschlaege[idx];
    if (!c) return;
    input.value = c.titel;
    schliesse();
    // Auswahl öffnet den Beitrag; ohne Adresse (sollte nicht vorkommen) zeigt die Liste genau diese Karte
    if (c.href) {
      window.location.href = c.href;
      return;
    }
    state.q = "";
    state.kat = "";
    state.id = c.id;
    apply(true);
  }

  // ------------------------------------------------------------------------
  // Volltext nachladen (suche.json: Slug -> Artikeltext). Schlägt das fehl, bleibt es beim Einleitungssatz.

  try {
    fetch("suche.json", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (daten) {
        if (!daten) return;
        cards.forEach(function (c) {
          if (typeof daten[c.id] === "string") c.nText = norm(daten[c.id]);
        });
        if (input.value.trim() && !list.hidden) zeigeVorschlaege();
        if (state.q) apply(false);
      })
      .catch(function () { /* ohne Volltext weiter */ });
  } catch (err) { /* fetch nicht verfügbar */ }

  // ------------------------------------------------------------------------
  // Ereignisse

  input.addEventListener("input", function () {
    state.id = "";
    if (!input.value.trim()) {
      // Feld geleert: Liste zurücksetzen
      state.q = "";
      schliesse();
      apply(false);
      return;
    }
    zeigeVorschlaege();
  });

  input.addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowDown") {
      if (list.hidden) zeigeVorschlaege();
      if (!list.hidden) { ev.preventDefault(); setzeAktiv(aktiv + 1); }
    } else if (ev.key === "ArrowUp") {
      if (!list.hidden) { ev.preventDefault(); setzeAktiv(aktiv - 1); }
    } else if (ev.key === "Enter") {
      if (!list.hidden && aktiv > -1) {
        ev.preventDefault();
        waehle(aktiv);
      }
    } else if (ev.key === "Escape") {
      if (!list.hidden) { ev.preventDefault(); schliesse(); }
    }
  });

  input.addEventListener("blur", function () {
    // Kurz warten, damit ein Klick im Dropdown noch ankommt (mousedown behandelt ihn schon)
    setTimeout(schliesse, 120);
  });

  Array.prototype.forEach.call(form.querySelectorAll("input[name='bereich']"), function (r) {
    r.addEventListener("change", function () {
      state.bereich = bereich();
      if (input.value.trim()) zeigeVorschlaege();
    });
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    schliesse();
    state.q = input.value.trim();
    state.bereich = bereich();
    state.id = "";
    apply(!!state.q);
  });

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.kat = chip.getAttribute("data-blog-chip") || "";
      state.id = "";
      apply(false);
    });
  });

  pillars.forEach(function (p) {
    p.addEventListener("click", function (ev) {
      ev.preventDefault();
      state.kat = p.getAttribute("data-blog-kategorie") || "";
      state.id = "";
      apply(true);
    });
  });

  if (resetBtn) resetBtn.addEventListener("click", zuruecksetzen);
  if (resetInline) resetInline.addEventListener("click", zuruecksetzen);

  document.addEventListener("click", function (ev) {
    if (!form.contains(ev.target)) schliesse();
  });

  // Parameter aus der Adresse (z. B. Suche ohne JavaScript-Vorab-Filter): ?q=lohn&bereich=titel&kategorie=bewerbung
  try {
    var params = new URLSearchParams(window.location.search);
    var q = (params.get("q") || "").trim().slice(0, 80);
    var b = params.get("bereich");
    var k = params.get("kategorie");
    if (b === "titel" || b === "text" || b === "beides") {
      var radio = form.querySelector("input[name='bereich'][value='" + b + "']");
      if (radio) radio.checked = true;
      state.bereich = b;
    }
    if (k && cards.some(function (c) { return c.kat === k; })) state.kat = k;
    if (q) {
      input.value = q;
      state.q = q;
    }
  } catch (err) { /* ältere Browser: ohne Adressparameter */ }
  apply(false);
})();
