/* ==========================================================================
   job-search.js - Jobsuche (Stichwort, PLZ/Ort mit Umkreis, Branche)
   Port der Suche aus der früheren Version (Scalez1-1: JobsPage, HeroSearch,
   LocationSearch, FilterDropdown, placeSearch, jobFilter) in reines JavaScript.

   Progressive Enhancement (CLAUDE.md 4.5, vom Nutzer freigegeben am 06.12.2026):
   - Alle Stellen, Links und Texte stehen im HTML. Das Skript blendet auf /jobs/
     nur vorhandene Karten aus und ein, es erzeugt oder lädt keinen Inhalt.
   - Ohne JavaScript ist die Suchkarte ein normales GET-Formular mit nativen
     Auswahlfeldern (öffnet /jobs/ ohne Filter, alle Stellen sichtbar).
   - Ortsdaten (CH, DE, AT) liegen in /assets/data/ und werden erst beim ersten
     Tippen im Ortsfeld geladen. Es werden keine externen Dienste genutzt.
   - Tastatur: Pfeiltasten, Enter und Esc in Ortsvorschlägen und Auswahllisten.
   - Parameter q, branche, ort, umkreis (Ausnahme zu "keine URL-Parameter",
     nötig für die 1:1-Suche; Canonical der Seite bleibt ohne Parameter).

   Markup-Vertrag:
   <form class="job-search" data-job-search action="/jobs/" method="get"> mit
   Feldern name="q", name="ort", name="umkreis" (<select>) und optional name="branche" (<select>).
   Auf /jobs/: Karten mit data-job-card (Fachbereichs-Schlüssel) und data-job-ort,
   Gruppen mit data-job-group, Branchen-Chips mit data-job-chip, Anzahl in
   [data-job-status], Leerzustand in [data-job-empty].
   ========================================================================== */
(function () {
  "use strict";

  var DATA_PATH = "/assets/data/";  // wird zur Laufzeit relativ zur Seite aufgelöst (siehe dataUrl)
  var SVG_CHECK = '<svg class="job-search__check" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var SVG_CHEVRON = '<svg class="job-search__chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var SVG_PIN = '<svg class="job-search__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>';

  // ------------------------------------------------------------------------
  // Hilfen

  function normalize(value) {
    return String(value).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  }

  var uid = 0;
  function nextId(prefix) {
    uid += 1;
    return prefix + "-" + uid;
  }

  // Pfad zu den Ortsdaten: Das Skript-Tag liegt unter .../assets/js/, die Daten unter .../assets/data/
  function dataUrl(file) {
    var script = document.querySelector('script[src*="job-search.js"]');
    var base = script ? script.src.replace(/js\/job-search\.js.*$/, "data/") : DATA_PATH;
    return base + file;
  }

  // ------------------------------------------------------------------------
  // Ortssuche (Port von placeSearch.ts)

  var COUNTRY_ORDER = { CH: 0, DE: 1, AT: 2 };
  var PREFIX = { CH: "", DE: "D-", AT: "A-" };
  var PREFIX_TO_COUNTRY = { ch: "CH", d: "DE", de: "DE", a: "AT", at: "AT" };
  var SAME_PLACE_KM = 25;
  var countryCache = {};
  var indexCache = null;
  var indexRows = null;

  function loadCountry(country) {
    if (!countryCache[country]) {
      countryCache[country] = fetch(dataUrl("plz-" + country.toLowerCase() + ".json"))
        .then(function (res) {
          if (!res.ok) { throw new Error("HTTP " + res.status); }
          return res.json();
        })
        .then(function (rows) {
          return rows.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], country]; });
        })
        .catch(function (error) {
          delete countryCache[country];
          throw error;
        });
    }
    return countryCache[country];
  }

  function loadPlzData(countries) {
    return Promise.all(countries.map(loadCountry)).then(function (parts) {
      return parts.reduce(function (all, part) { return all.concat(part); }, []);
    });
  }

  function distanceKm(a, b) {
    var rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad;
    var dLon = (b.lon - a.lon) * rad;
    var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.pow(Math.sin(dLon / 2), 2);
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  // Gleichnamige Orte eindeutig benennen: «Winden» → «Winden (CH)» → «Neustadt (D-01844)»
  function assignLabels(group) {
    if (group.length === 1) { group[0].label = group[0].name; return; }
    var candidates = [
      function (p) { return p.name + " (" + p.country + ")"; },
      function (p) { return p.name + " (" + PREFIX[p.country] + p.firstPlz + ")"; }
    ];
    group.forEach(function (place) {
      var unique = null;
      for (var i = 0; i < candidates.length; i += 1) {
        var label = candidates[i];
        var same = group.filter(function (other) { return label(other) === label(place); }).length;
        if (same === 1) { unique = label; break; }
      }
      place.label = (unique || candidates[candidates.length - 1])(place);
    });
  }

  function getIndex(rows) {
    if (indexCache && indexRows === rows) { return indexCache; }
    var groups = {};
    rows.forEach(function (row) {
      var id = row[1] + "|" + row[5] + "|" + row[2];
      var clusters = groups[id] || (groups[id] = []);
      var cluster = null;
      for (var i = 0; i < clusters.length; i += 1) {
        var c = clusters[i];
        if (distanceKm({ lat: c.sumLat / c.plzCount, lon: c.sumLon / c.plzCount }, { lat: row[3], lon: row[4] }) <= SAME_PLACE_KM) { cluster = c; break; }
      }
      if (!cluster) {
        cluster = { name: row[1], region: row[2], country: row[5], key: normalize(row[1]), firstPlz: row[0], plzCount: 0, label: row[1], sumLat: 0, sumLon: 0 };
        clusters.push(cluster);
      }
      cluster.sumLat += row[3];
      cluster.sumLon += row[4];
      cluster.plzCount += 1;
    });
    var names = [];
    var byKey = {};
    Object.keys(groups).forEach(function (id) {
      groups[id].forEach(function (c) {
        var place = { name: c.name, region: c.region, country: c.country, key: c.key, firstPlz: c.firstPlz, plzCount: c.plzCount, label: c.label, lat: c.sumLat / c.plzCount, lon: c.sumLon / c.plzCount };
        names.push(place);
        (byKey[place.key] || (byKey[place.key] = [])).push(place);
      });
    });
    Object.keys(byKey).forEach(function (key) { assignLabels(byKey[key]); });
    indexCache = { names: names, byKey: byKey };
    indexRows = rows;
    return indexCache;
  }

  function namedToPlace(p) {
    return { label: p.label, detail: p.country, country: p.country, lat: p.lat, lon: p.lon };
  }

  function rowToPlace(row) {
    return { label: PREFIX[row[5]] + row[0] + " " + row[1], detail: row[5], country: row[5], lat: row[3], lon: row[4] };
  }

  function suggestPlaces(rows, input, limit) {
    limit = limit || 6;
    var query = normalize(input);
    if (!query) { return []; }
    var plz = query.match(/^(?:(ch|de?|at?)-)?(\d{1,5})\s*(.*)$/);
    if (plz) {
      var country = plz[1] ? PREFIX_TO_COUNTRY[plz[1]] : undefined;
      var digits = plz[2];
      var rest = plz[3];
      return rows
        .filter(function (r) {
          return (!country || r[5] === country) && r[0].indexOf(digits) === 0 && (!rest || normalize(r[1]).indexOf(rest) === 0);
        })
        .sort(function (a, b) { return COUNTRY_ORDER[a[5]] - COUNTRY_ORDER[b[5]] || a[0].localeCompare(b[0]); })
        .slice(0, limit)
        .map(rowToPlace);
    }
    var index = getIndex(rows);
    function rank(p) { return p.key === query ? 0 : p.key.indexOf(query) === 0 ? 1 : 2; }
    function weight(p) { return p.plzCount * (p.country === "CH" ? 2 : 1); }
    return index.names
      .filter(function (p) { return p.key.indexOf(query) !== -1; })
      .sort(function (a, b) {
        return rank(a) - rank(b) || weight(b) - weight(a) || COUNTRY_ORDER[a.country] - COUNTRY_ORDER[b.country] || a.name.localeCompare(b.name, "de");
      })
      .slice(0, limit)
      .map(namedToPlace);
  }

  function resolvePlace(rows, input, preferCountry) {
    preferCountry = preferCountry || "CH";
    var text = String(input).trim();
    if (!text) { return null; }
    function prefer(c) { return c === preferCountry ? -1 : COUNTRY_ORDER[c]; }

    var plz = text.match(/^(?:([A-Za-z]{1,2})-)?(\d{4,5})\b\s*(.*)$/);
    if (plz) {
      var country = plz[1] ? PREFIX_TO_COUNTRY[plz[1].toLowerCase()] : undefined;
      var name = normalize(plz[3]);
      var candidates = rows
        .filter(function (r) { return r[0] === plz[2] && (!country || r[5] === country); })
        .sort(function (a, b) { return prefer(a[5]) - prefer(b[5]); });
      var row = candidates.filter(function (r) { return normalize(r[1]) === name; })[0] || candidates[0];
      return row ? rowToPlace(row) : null;
    }

    var index = getIndex(rows);
    var query = normalize(text);
    var byLabel = index.names.filter(function (p) { return normalize(p.label) === query; })[0];
    if (byLabel) { return namedToPlace(byLabel); }

    function best(key) {
      return (index.byKey[key] || []).slice().sort(function (a, b) { return prefer(a.country) - prefer(b.country) || b.plzCount - a.plzCount; })[0];
    }
    var hit = best(query) || best(normalize(query.split(/[-/]/)[0]));
    if (hit) { return namedToPlace(hit); }
    var fallback = suggestPlaces(rows, text, 1)[0];
    return fallback || null;
  }

  // ------------------------------------------------------------------------
  // Ortsfeld mit Vorschlagsliste (Port von LocationSearch.tsx)

  function enhanceLocation(input) {
    var rows = null;
    var focused = false;
    var dismissed = false;
    var active = -1;
    var suggestions = [];
    var listId = nextId("job-search-orte");

    var wrap = document.createElement("div");
    wrap.className = "job-search__combo";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    var panel = document.createElement("div");
    panel.className = "job-search__panel";
    panel.hidden = true;
    var list = document.createElement("ul");
    list.id = listId;
    list.className = "job-search__options";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Vorschläge");
    panel.appendChild(list);
    wrap.appendChild(panel);

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", listId);
    input.autocomplete = "off";

    function ensureData() {
      if (rows) { return; }
      // Erst die Schweiz (klein, sofort Vorschläge), dann alle Länder im Hintergrund.
      loadPlzData(["CH"]).then(keepLarger, function () {});
      loadPlzData(["CH", "DE", "AT"]).then(keepLarger, function () {});
    }
    function keepLarger(next) {
      if (!rows || rows.length < next.length) { rows = next; render(); }
    }

    function optionId(i) { return listId + "-" + i; }

    function render() {
      suggestions = rows ? suggestPlaces(rows, input.value) : [];
      var settled = suggestions.length === 1 && suggestions[0].label === input.value;
      var open = focused && !dismissed && suggestions.length > 0 && !settled;
      list.innerHTML = "";
      suggestions.forEach(function (place, i) {
        var li = document.createElement("li");
        li.id = optionId(i);
        li.className = "job-search__option";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", i === active ? "true" : "false");
        var label = document.createElement("span");
        label.className = "job-search__option-label";
        label.innerHTML = SVG_PIN;
        var text = document.createElement("span");
        text.textContent = place.label;
        label.appendChild(text);
        var detail = document.createElement("span");
        detail.className = "job-search__option-detail";
        detail.textContent = place.detail;
        li.appendChild(label);
        li.appendChild(detail);
        // mousedown statt click: Fokus bleibt im Feld, Liste schliesst nicht vorher
        li.addEventListener("mousedown", function (event) { event.preventDefault(); choose(place); });
        li.addEventListener("mouseenter", function () { active = i; updateActive(); });
        list.appendChild(li);
      });
      panel.hidden = !open;
      input.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && active >= 0) { input.setAttribute("aria-activedescendant", optionId(active)); }
      else { input.removeAttribute("aria-activedescendant"); }
    }

    function updateActive() {
      Array.prototype.forEach.call(list.children, function (li, i) {
        li.setAttribute("aria-selected", i === active ? "true" : "false");
      });
      if (active >= 0) { input.setAttribute("aria-activedescendant", optionId(active)); }
      else { input.removeAttribute("aria-activedescendant"); }
    }

    function choose(place) {
      input.value = place.label;
      dismissed = true;
      active = -1;
      render();
      input.dispatchEvent(new CustomEvent("job-search:place", { bubbles: true, detail: place }));
    }

    input.addEventListener("focus", function () { focused = true; ensureData(); render(); });
    input.addEventListener("blur", function () { focused = false; render(); });
    input.addEventListener("input", function () { dismissed = false; active = -1; ensureData(); render(); });
    input.addEventListener("keydown", function (event) {
      var open = !panel.hidden;
      if (!open) {
        if (event.key === "ArrowDown" && suggestions.length > 0) { event.preventDefault(); dismissed = false; render(); }
        return;
      }
      if (event.key === "ArrowDown") { event.preventDefault(); active = (active + 1) % suggestions.length; updateActive(); }
      else if (event.key === "ArrowUp") { event.preventDefault(); active = active <= 0 ? suggestions.length - 1 : active - 1; updateActive(); }
      else if (event.key === "Enter") {
        // Ohne markierten Vorschlag wird das Formular normal abgeschickt
        if (active >= 0) { event.preventDefault(); choose(suggestions[active]); }
      } else if (event.key === "Escape") { event.preventDefault(); dismissed = true; render(); }
    });
  }

  // ------------------------------------------------------------------------
  // Auswahlliste statt <select> (Port von FilterDropdown.tsx), <select> bleibt als Wertspeicher

  function enhanceSelect(select, options) {
    options = options || {};
    var custom = options.custom;          // { label, unit, maxDigits } für «Eigener Wert»
    var labelEl = select.id ? document.querySelector('label[for="' + select.id + '"]') : null;
    var wrap = document.createElement("div");
    wrap.className = "job-search__dropdown";
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.hidden = true;
    select.setAttribute("tabindex", "-1");

    var triggerId = nextId("job-search-wahl");
    var listId = nextId("job-search-liste");
    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = triggerId;
    trigger.className = "job-search__trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", listId);
    if (labelEl) {
      if (!labelEl.id) { labelEl.id = nextId("job-search-label"); }
      trigger.setAttribute("aria-labelledby", labelEl.id + " " + triggerId);
    }
    var triggerText = document.createElement("span");
    triggerText.className = "job-search__trigger-text";
    trigger.appendChild(triggerText);
    trigger.insertAdjacentHTML("beforeend", SVG_CHEVRON);

    var panel = document.createElement("div");
    panel.className = "job-search__panel job-search__panel--select";
    panel.hidden = true;
    var list = document.createElement("ul");
    list.id = listId;
    list.className = "job-search__options";
    list.setAttribute("role", "listbox");
    if (labelEl) { list.setAttribute("aria-labelledby", labelEl.id); }
    panel.appendChild(list);

    var customInput = null;
    var customRow = null;
    var customCheck = null;
    if (custom) {
      customRow = document.createElement("label");
      customRow.className = "job-search__option job-search__option--custom";
      customInput = document.createElement("input");
      customInput.type = "text";
      customInput.inputMode = "numeric";
      customInput.pattern = "[0-9]*";
      customInput.autocomplete = "off";
      customInput.className = "job-search__custom-input";
      customInput.placeholder = custom.label;
      customInput.setAttribute("aria-label", custom.label + " in " + custom.unit);
      var unit = document.createElement("span");
      unit.className = "job-search__option-detail";
      unit.setAttribute("aria-hidden", "true");
      unit.textContent = custom.unit;
      customCheck = document.createElement("span");
      customCheck.innerHTML = SVG_CHECK;
      customCheck.hidden = true;
      customRow.appendChild(customInput);
      customRow.appendChild(unit);
      customRow.appendChild(customCheck);
      panel.appendChild(customRow);
    }
    wrap.appendChild(trigger);
    wrap.appendChild(panel);

    var items = Array.prototype.map.call(select.options, function (o) { return { value: o.value, label: o.textContent }; });
    var optionEls = [];
    var emptyValue = items.length && items[0].value === "" ? items[0] : null;
    // Auswahl im Dropdown: wie in der früheren Version ohne «Leer»-Eintrag beim Umkreis,
    // mit «Alle Branchen» als erstem Eintrag bei der Branche (options.keepEmpty)
    var shown = options.keepEmpty ? items : items.filter(function (i) { return i.value !== ""; });

    function setValue(value, fire) {
      var found = false;
      Array.prototype.forEach.call(select.options, function (o) { if (o.value === value) { found = true; } });
      if (!found && value !== "") {
        var extra = document.createElement("option");
        extra.value = value;
        extra.textContent = value + (custom ? " " + custom.unit : "");
        select.appendChild(extra);
      }
      select.value = value;
      refresh();
      if (fire) { select.dispatchEvent(new Event("change", { bubbles: true })); }
    }

    function refresh() {
      var value = select.value;
      var match = shown.filter(function (i) { return i.value === value; })[0];
      var isCustom = Boolean(custom) && value !== "" && !match;
      var text = match ? match.label : isCustom ? value + " " + custom.unit : (emptyValue ? emptyValue.label : "");
      triggerText.textContent = text;
      trigger.classList.toggle("job-search__trigger--empty", value === "" && !options.keepEmpty);
      optionEls.forEach(function (el, i) {
        var selected = shown[i].value === value;
        el.setAttribute("aria-selected", selected ? "true" : "false");
        el.classList.toggle("job-search__option--selected", selected);
        el.querySelector(".job-search__check-slot").hidden = !selected;
      });
      if (customCheck) {
        customCheck.hidden = !isCustom;
        customRow.classList.toggle("job-search__option--selected", isCustom);
        if (document.activeElement !== customInput) { customInput.value = isCustom ? value : ""; }
      }
    }

    shown.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "job-search__option";
      li.setAttribute("role", "option");
      li.setAttribute("tabindex", "-1");
      var span = document.createElement("span");
      span.textContent = item.label;
      var slot = document.createElement("span");
      slot.className = "job-search__check-slot";
      slot.innerHTML = SVG_CHECK;
      li.appendChild(span);
      li.appendChild(slot);
      li.addEventListener("click", function () { setValue(item.value, true); close(true); });
      li.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setValue(item.value, true); close(true); }
      });
      list.appendChild(li);
      optionEls.push(li);
    });

    function focusables() {
      var all = optionEls.slice();
      if (customInput) { all.push(customInput); }
      return all;
    }

    function open() {
      panel.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      wrap.classList.add("is-open");
    }
    function close(returnFocus) {
      panel.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      wrap.classList.remove("is-open");
      if (returnFocus) { trigger.focus(); }
    }
    function moveFocus(step) {
      var all = focusables();
      var idx = all.indexOf(document.activeElement);
      var next = idx < 0 ? (step > 0 ? 0 : all.length - 1) : (idx + step + all.length) % all.length;
      all[next].focus();
    }

    trigger.addEventListener("click", function () { if (panel.hidden) { open(); } else { close(false); } });
    trigger.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (panel.hidden) { open(); }
        var all = focusables();
        var selected = optionEls.filter(function (el) { return el.getAttribute("aria-selected") === "true"; })[0];
        (selected || all[0]).focus();
      }
    });
    panel.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") { event.preventDefault(); moveFocus(1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); moveFocus(-1); }
      else if (event.key === "Escape") { event.preventDefault(); close(true); }
      else if (event.key === "Tab") { close(false); }
    });
    document.addEventListener("click", function (event) { if (!wrap.contains(event.target)) { close(false); } });

    if (customInput) {
      customInput.addEventListener("input", function () {
        var digits = customInput.value.replace(/\D/g, "").slice(0, custom.maxDigits);
        customInput.value = digits;
        if (digits) { setValue(String(Number(digits)), true); } else { setValue("", true); }
      });
      customInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") { event.preventDefault(); close(true); }
      });
    }

    select.addEventListener("job-search:set", function (event) { setValue(event.detail, false); });
    refresh();
    return { setValue: setValue };
  }

  // ------------------------------------------------------------------------
  // Filter der Jobbörse (Port von jobFilter.ts und JobsPage.tsx)

  function enhanceJobsPage(form) {
    var section = document.getElementById("stellen");
    var cards = section ? Array.prototype.slice.call(section.querySelectorAll("[data-job-card]")) : [];
    if (!section || cards.length === 0) { return false; }

    var groups = Array.prototype.slice.call(section.querySelectorAll("[data-job-group]"));
    var chips = Array.prototype.slice.call(document.querySelectorAll("[data-job-chip]"));
    var status = document.querySelector("[data-job-status]");
    var empty = document.querySelector("[data-job-empty]");
    var qInput = form.elements.q;
    var ortInput = form.elements.ort;
    var radiusSelect = form.elements.umkreis;
    var state = { q: "", branche: "", ort: "", umkreis: "" };
    var rows = null;
    var center = null;
    var ortNotFound = false;
    var reset = document.querySelector("[data-job-reset]");
    var filterBar = document.querySelector("[data-job-filters]");
    if (filterBar) { filterBar.hidden = false; }

    // Seitenweise Anzeige (15.12.2026, Wunsch Nutzer): 15 Stellen pro Seite, Navigation unter der Liste.
    // Ohne JavaScript bleiben alle Stellen sichtbar. Neue Filter springen auf Seite 1; Seite steht als «seite» in der URL.
    var PRO_SEITE = 15;
    var seite = 1;
    var pager = document.createElement("nav");
    pager.className = "job-pager";
    pager.setAttribute("aria-label", "Seiten der Stellenliste");
    pager.hidden = true;
    var lastGroup = groups.length ? groups[groups.length - 1] : cards[cards.length - 1].parentNode;
    lastGroup.parentNode.insertBefore(pager, lastGroup.nextSibling);

    function pagerButton(label, target, opts) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "job-pager__btn" + (opts && opts.cls ? " " + opts.cls : "");
      b.innerHTML = label;
      if (opts && opts.aria) { b.setAttribute("aria-label", opts.aria); }
      if (opts && opts.current) { b.setAttribute("aria-current", "page"); }
      if (opts && opts.disabled) { b.disabled = true; }
      b.addEventListener("click", function () {
        seite = target;
        apply(true);
        var ziel = status || section;
        var top = ziel.getBoundingClientRect().top + window.pageYOffset - 120;
        window.scrollTo({ top: top, behavior: "smooth" });
      });
      return b;
    }

    function renderPager(seiten) {
      pager.innerHTML = "";
      pager.hidden = seiten <= 1;
      if (seiten <= 1) { return; }
      pager.appendChild(pagerButton('<span aria-hidden="true">←</span> Zurück', seite - 1, { cls: "job-pager__btn--pfeil", disabled: seite === 1, aria: "Vorherige Seite" }));
      var liste = document.createElement("span");
      liste.className = "job-pager__seiten";
      for (var i = 1; i <= seiten; i++) {
        liste.appendChild(pagerButton(String(i), i, { current: i === seite, aria: "Seite " + i }));
      }
      pager.appendChild(liste);
      pager.appendChild(pagerButton('Weiter <span aria-hidden="true">→</span>', seite + 1, { cls: "job-pager__btn--pfeil", disabled: seite === seiten, aria: "Nächste Seite" }));
    }

    var entries = cards.map(function (card) {
      return {
        card: card,
        branche: card.getAttribute("data-job-card"),
        ort: card.getAttribute("data-job-ort") || "",
        text: normalize(card.textContent || ""),
        place: null
      };
    });

    function matchesQuery(entry, query) {
      var terms = normalize(query).split(/\s+/).filter(Boolean);
      return terms.every(function (term) { return entry.text.indexOf(term) !== -1; });
    }

    function resolveJobPlaces() {
      entries.forEach(function (entry) { entry.place = entry.ort && rows ? resolvePlace(rows, entry.ort, "CH") : null; });
    }

    function radiusKm() {
      return /^\d{1,3}$/.test(state.umkreis) ? Number(state.umkreis) : Infinity;
    }

    function apply(keepPage) {
      if (keepPage !== true) { seite = 1; }
      var maxKm = radiusKm();
      var counts = {};
      var shown = 0;
      var treffer = [];
      entries.forEach(function (entry) {
        var inRadius = true;
        if (center && maxKm !== Infinity) {
          inRadius = Boolean(entry.place && distanceKm(center, entry.place) <= maxKm);
        }
        var ok = inRadius && matchesQuery(entry, state.q);
        if (ok) { counts[entry.branche] = (counts[entry.branche] || 0) + 1; }
        var visible = ok && (!state.branche || entry.branche === state.branche);
        entry.card.hidden = !visible;
        if (visible) { shown += 1; treffer.push(entry); }
      });
      var seiten = Math.max(1, Math.ceil(shown / PRO_SEITE));
      if (seite > seiten) { seite = seiten; }
      treffer.forEach(function (entry, i) {
        if (i < (seite - 1) * PRO_SEITE || i >= seite * PRO_SEITE) { entry.card.hidden = true; }
      });
      renderPager(seiten);
      groups.forEach(function (group) {
        group.hidden = group.querySelector("[data-job-card]:not([hidden])") === null;
      });
      var total = 0;
      Object.keys(counts).forEach(function (key) { total += counts[key]; });
      chips.forEach(function (chip) {
        var key = chip.getAttribute("data-job-chip");
        var count = chip.querySelector("[data-job-count]");
        if (count) { count.textContent = key === "" ? String(total) : String(counts[key] || 0); }
        chip.setAttribute("aria-pressed", key === state.branche ? "true" : "false");
      });
      var hasFilters = Boolean(state.q.trim() || state.branche || state.ort);
      if (status) {
        var text = shown + (shown === 1 ? " Stelle" : " Stellen");
        if (hasFilters) { text += " von " + entries.length; }
        if (center && maxKm !== Infinity) { text += " · bis " + state.umkreis + " km um " + center.label; }
        if (ortNotFound) { text += " · Ort «" + state.ort + "» nicht gefunden"; }
        if (seiten > 1) { text += " · Seite " + seite + " von " + seiten; }
        status.textContent = text;
      }
      if (reset) { reset.hidden = !hasFilters; }
      if (empty) { empty.hidden = shown !== 0; }
      writeUrl();
    }

    function writeUrl() {
      var params = new URLSearchParams();
      if (state.q.trim()) { params.set("q", state.q.trim()); }
      if (state.branche) { params.set("branche", state.branche); }
      if (state.ort) {
        params.set("ort", state.ort);
        if (state.umkreis) { params.set("umkreis", state.umkreis); }
      }
      if (seite > 1) { params.set("seite", String(seite)); }
      var query = params.toString();
      history.replaceState(null, "", location.pathname + (query ? "?" + query : "") + location.hash);
    }

    function resolveOrt() {
      center = null;
      ortNotFound = false;
      if (!state.ort) { apply(); return; }
      var wantAll = ["CH", "DE", "AT"];
      loadPlzData(wantAll).then(function (data) {
        rows = data;
        resolveJobPlaces();
        center = resolvePlace(rows, state.ort, "CH");
        ortNotFound = !center;
        apply();
      }, function () { apply(); });
    }

    function syncFields() {
      qInput.value = state.q;
      ortInput.value = state.ort;
      radiusSelect.dispatchEvent(new CustomEvent("job-search:set", { detail: state.umkreis }));
    }

    // Ältere Links (Unternehmen-Seiten) nennen Branchen der früheren Version, mehrere mit «|» getrennt.
    // Sie werden auf den Fachbereich abgebildet; liegen sie in verschiedenen Fachbereichen, gilt kein Filter.
    var BRANCHEN_ZU_FACHBEREICH = {
      "Bau & Infrastruktur": "bauwesen", "Architektur": "bauwesen", "Immobilien": "bauwesen",
      "Gebäudetechnik & HLK": "gebaeudetechnik", "Elektro & Automation": "gebaeudetechnik",
      "Industrie & Maschinenbau": "industrie-technik"
    };
    function brancheToFachbereich(value) {
      var keys = value.split("|").map(function (part) {
        var name = part.trim();
        return BRANCHEN_ZU_FACHBEREICH[name] || name;
      });
      return keys.every(function (key) { return key === keys[0]; }) ? keys[0] : "";
    }

    function readUrl() {
      var params = new URLSearchParams(location.search);
      state.q = params.get("q") || "";
      var branche = brancheToFachbereich(params.get("branche") || "");
      state.branche = chips.some(function (chip) { return chip.getAttribute("data-job-chip") === branche; }) ? branche : "";
      state.ort = params.get("ort") || "";
      var radius = params.get("umkreis");
      state.umkreis = radius && /^\d{1,3}$/.test(radius) ? String(Number(radius)) : "";
      var s = Number(params.get("seite"));
      seite = s >= 1 && s <= 99 ? Math.floor(s) : 1;
    }

    // Nach der Suche zu den Treffern scrollen (16.12.2026, Wunsch Max): Enter im Suchfeld oder «Jobs anzeigen»
    // schickt das Formular ab; die Seite gleitet zur Stellenliste, statt oben stehen zu bleiben. Ohne Bewegung bei «weniger Bewegung».
    function zuDenTreffern() {
      var kopf = document.querySelector(".site-header");
      var abstand = (kopf ? Math.max(0, kopf.getBoundingClientRect().bottom) : 0) + 16;
      var top = section.getBoundingClientRect().top + window.pageYOffset - abstand;
      var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: Math.max(0, top), behavior: ruhig ? "auto" : "smooth" });
    }

    function submit() {
      state.q = qInput.value;
      state.ort = ortInput.value.trim();
      state.umkreis = radiusSelect.value;
      resolveOrt();
      if (document.activeElement && form.contains(document.activeElement)) { document.activeElement.blur(); } // Handy: Tastatur schliessen
      zuDenTreffern();
    }

    qInput.addEventListener("input", function () { state.q = qInput.value; apply(); });
    form.addEventListener("submit", function (event) { event.preventDefault(); submit(); });
    ortInput.addEventListener("job-search:place", function () { submit(); });
    radiusSelect.addEventListener("change", function () { state.umkreis = radiusSelect.value; if (state.ort) { resolveOrt(); } else { apply(); } });
    chips.forEach(function (chip) {
      chip.addEventListener("click", function (event) {
        event.preventDefault();
        var key = chip.getAttribute("data-job-chip");
        state.branche = state.branche === key ? "" : key;
        apply();
      });
    });
    if (reset) {
      reset.addEventListener("click", function () {
        state = { q: "", branche: "", ort: "", umkreis: "" };
        center = null;
        ortNotFound = false;
        syncFields();
        apply();
        qInput.focus();
      });
    }

    readUrl();
    syncFields();
    if (state.ort) { resolveOrt(); } else { apply(true); }
    return true;
  }

  // ------------------------------------------------------------------------
  // Start

  function init() {
    var forms = Array.prototype.slice.call(document.querySelectorAll("form[data-job-search]"));
    forms.forEach(function (form) {
      var ort = form.elements.ort;
      var radius = form.elements.umkreis;
      var branche = form.elements.branche;
      if (ort) { enhanceLocation(ort); }
      if (radius) { enhanceSelect(radius, { custom: { label: "Eigener Wert", unit: "km", maxDigits: 3 } }); }
      if (branche) { enhanceSelect(branche, { keepEmpty: true }); }
      if (!enhanceJobsPage(form)) {
        // Startseite o. ä.: sauberes GET ohne leere Parameter
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var params = new URLSearchParams();
          ["q", "branche", "ort", "umkreis"].forEach(function (name) {
            var field = form.elements[name];
            var value = field ? String(field.value).trim() : "";
            if (name === "umkreis" && !form.elements.ort.value.trim()) { value = ""; }
            if (value) { params.set(name, value); }
          });
          var query = params.toString();
          window.location.href = form.getAttribute("action") + (query ? "?" + query : "");
        });
      }
    });
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); }
  else { init(); }
})();
