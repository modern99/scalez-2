/* ==========================================================================
   navigation.js – Verhalten der Hauptnavigation
   Progressive Enhancement (CLAUDE.md 4.5): Die Menüs funktionieren auch ohne
   JavaScript über <details>/<summary>. Alle Texte und Links stehen im HTML.
   Dieses Skript ergänzt nur:
   - Auf- und Zuklappen des Menüfelds mit Animation (über CSS-Klassen)
   - Wechsel zwischen „Für Fachkräfte“ und „Für Unternehmen“:
     altes Menü schiebt sich seitlich weg, das neue wischt von der Gegenseite
     herein (Animation im CSS, hier nur die Klassen und Zeiten)
   - Schliessen per Klick daneben und mit der Esc-Taste
   Grundregel: Der neueste Klick gewinnt. Jede neue Aktion bricht geplante
   Schritte ab, damit nichts hängen bleibt.
   ========================================================================== */
(function () {
  "use strict";

  var DROPDOWN_SELECTOR = ".site-nav__dropdown";
  var PANEL_SELECTOR = ".mega-menu";
  var OPEN_CLASS = "is-open";             // Menü ist aufgeklappt (CSS steuert die Animation)
  var LEAVING_CLASS = "is-leaving";       // Menü verlässt die Bühne (Wechsel)
  var ENTERING_CLASS = "is-entering";     // Menü kommt herein (Wechsel)
  var SWITCH_DIRECTION_ATTRIBUTE = "data-switch"; // "forward" oder "backward"
  var ENHANCED_CLASS = "js-navigation";   // zeigt dem CSS: Skript läuft

  var dropdowns = Array.prototype.slice.call(document.querySelectorAll(DROPDOWN_SELECTOR));
  if (dropdowns.length === 0) {
    return;
  }

  var activeDropdown = null;              // Menü, das offen ist oder gerade aufklappen soll
  var closeTimers = new Map();            // geplantes Schliessen je Menü (nach der Zuklapp-Animation)
  var switchTimer = null;                 // geplantes Aufklappen beim Wechsel

  document.documentElement.classList.add(ENHANCED_CLASS);

  /* Mit JavaScript regeln wir das Schliessen selbst (für die Wechsel-Animation
     muss das alte Menü kurz offen bleiben). Ohne JavaScript bleibt name="hauptmenue" aktiv. */
  dropdowns.forEach(function (dropdown) {
    dropdown.removeAttribute("name");
  });

  /* Dauer der Zuklapp-Animation aus dem CSS lesen (in Millisekunden) */
  function getCloseDuration(dropdown) {
    var panel = dropdown.querySelector(PANEL_SELECTOR);
    var duration = getComputedStyle(panel).transitionDuration.split(",")[0];
    var value = parseFloat(duration) || 0;
    return duration.indexOf("ms") > -1 ? value : value * 1000;
  }

  /* Dauer der Wechsel-Animation aus --duration-menu-switch lesen (Millisekunden) */
  function getSwitchDuration() {
    var value = getComputedStyle(document.documentElement).getPropertyValue("--duration-menu-switch").trim();
    var number = parseFloat(value) || 0;
    return value.indexOf("ms") > -1 ? number : number * 1000;
  }

  function clearSwitchState(dropdown) {
    dropdown.classList.remove(LEAVING_CLASS, ENTERING_CLASS);
    dropdown.removeAttribute(SWITCH_DIRECTION_ATTRIBUTE);
  }

  function cancelCloseTimer(dropdown) {
    if (closeTimers.has(dropdown)) {
      window.clearTimeout(closeTimers.get(dropdown));
      closeTimers.delete(dropdown);
    }
  }

  function cancelSwitch() {
    window.clearTimeout(switchTimer);
    switchTimer = null;
  }

  /* Eingeklappte Untermenüs (z. B. «Fachbereiche») beim Schliessen des Menüs wieder zuklappen */
  function closeFolds(dropdown) {
    Array.prototype.forEach.call(dropdown.querySelectorAll(".mega-menu__fold[open]"), function (fold) {
      fold.open = false;
    });
  }

  function isOpen(dropdown) {
    return dropdown.classList.contains(OPEN_CLASS);
  }

  /* Menü aufklappen (schwingt von oben ein) */
  function openNavigationBar(dropdown) {
    cancelSwitch();
    cancelCloseTimer(dropdown);
    activeDropdown = dropdown;
    dropdown.open = true;
    // Zwei Frames warten, damit der Browser den Startzustand zeichnet und die Animation läuft
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (activeDropdown === dropdown && dropdown.open) {
          dropdown.classList.add(OPEN_CLASS);
        }
      });
    });
  }

  /* Menü nach oben zuklappen und danach schliessen */
  function closeNavigationBar(dropdown) {
    if (!dropdown.open) {
      return;
    }
    dropdown.classList.remove(OPEN_CLASS);
    clearSwitchState(dropdown);
    if (activeDropdown === dropdown) {
      activeDropdown = null;
    }
    cancelCloseTimer(dropdown);
    closeTimers.set(dropdown, window.setTimeout(function () {
      closeTimers.delete(dropdown);
      // Nur schliessen, wenn das Menü in der Zwischenzeit nicht wieder aufgeklappt wurde
      if (!isOpen(dropdown)) {
        dropdown.open = false;
        closeFolds(dropdown);
      }
    }, getCloseDuration(dropdown)));
  }

  /* Wechsel: altes Menü schiebt sich weg, neues wischt von der Gegenseite herein.
     Beide sind kurz gleichzeitig offen, das alte liegt unter dem neuen. */
  function switchNavigationBar(fromDropdown, toDropdown) {
    cancelSwitch();
    cancelCloseTimer(fromDropdown);
    cancelCloseTimer(toDropdown);
    var direction = dropdowns.indexOf(toDropdown) > dropdowns.indexOf(fromDropdown) ? "forward" : "backward";
    var duration = getSwitchDuration();

    activeDropdown = toDropdown;

    // Altes Menü: verlässt die Bühne, danach schliessen
    fromDropdown.classList.remove(OPEN_CLASS);
    clearSwitchState(fromDropdown);
    fromDropdown.setAttribute(SWITCH_DIRECTION_ATTRIBUTE, direction);
    fromDropdown.classList.add(LEAVING_CLASS);
    closeTimers.set(fromDropdown, window.setTimeout(function () {
      closeTimers.delete(fromDropdown);
      if (!isOpen(fromDropdown)) {
        clearSwitchState(fromDropdown);
        fromDropdown.open = false;
        closeFolds(fromDropdown);
      }
    }, duration));

    // Neues Menü: öffnen und hereinwischen
    clearSwitchState(toDropdown);
    toDropdown.setAttribute(SWITCH_DIRECTION_ATTRIBUTE, direction);
    toDropdown.open = true;
    requestAnimationFrame(function () {
      if (activeDropdown !== toDropdown || !toDropdown.open) {
        return;
      }
      toDropdown.classList.add(ENTERING_CLASS, OPEN_CLASS);
    });
    closeTimers.set(toDropdown, window.setTimeout(function () {
      closeTimers.delete(toDropdown);
      toDropdown.classList.remove(ENTERING_CLASS);
      toDropdown.removeAttribute(SWITCH_DIRECTION_ATTRIBUTE);
    }, duration * 1.5));
  }

  /* Klick auf einen Menüpunkt: aufklappen, zuklappen oder wechseln */
  function toggleNavigationBar(dropdown) {
    var otherOpenDropdown = dropdowns.filter(function (other) {
      return other !== dropdown && isOpen(other);
    })[0];

    if (otherOpenDropdown) {
      // Ein anderes Menü ist offen: erst zu, dann dieses auf
      switchNavigationBar(otherOpenDropdown, dropdown);
    } else if (switchTimer && activeDropdown === dropdown) {
      // Wechsel zu diesem Menü läuft noch und es wird erneut angeklickt: abbrechen
      cancelSwitch();
      activeDropdown = null;
    } else if (isOpen(dropdown)) {
      closeNavigationBar(dropdown);
    } else {
      openNavigationBar(dropdown);
    }
  }

  /* Alle Menüs zuklappen und geplante Wechsel abbrechen */
  function closeAllNavigationBars() {
    cancelSwitch();
    activeDropdown = null;
    dropdowns.forEach(closeNavigationBar);
  }

  /* Klick auf den Menüpunkt: eigene Animation statt sofortigem Auf- und Zuklappen */
  dropdowns.forEach(function (dropdown) {
    dropdown.querySelector("summary").addEventListener("click", function (event) {
      event.preventDefault();
      toggleNavigationBar(dropdown);
    });
  });

  /* Klick ausserhalb eines offenen Untermenüs («Fachbereiche») klappt es wieder zu */
  document.addEventListener("click", function (event) {
    Array.prototype.forEach.call(document.querySelectorAll(".mega-menu__fold[open]"), function (fold) {
      if (!fold.contains(event.target)) {
        fold.open = false;
      }
    });
  });

  /* Klick daneben schliesst alle Menüs */
  document.addEventListener("click", function (event) {
    var clickedInsideMenu = dropdowns.some(function (dropdown) {
      return dropdown.contains(event.target);
    });
    if (!clickedInsideMenu) {
      closeAllNavigationBars();
    }
  });

  /* Esc schliesst das offene Menü, der Fokus springt zurück auf den Menüpunkt */
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") {
      return;
    }
    var openDropdown = dropdowns.filter(isOpen)[0] || activeDropdown;
    closeAllNavigationBars();
    if (openDropdown) {
      openDropdown.querySelector("summary").focus();
    }
  });
})();
