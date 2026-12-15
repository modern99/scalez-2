/* Startseite (aus Scalez1-1 übernommen): Vorbereitung für das Original-Skript.
   Läuft vor startseite-app.js. Setzt den Basispfad, leitet Seitenwechsel auf normale
   Seitenaufrufe um, entfernt die vom Original zusätzlich gesetzten Kopfzeilen-Tags
   (Titel und Meta stehen schon im HTML) und macht die Seite auch ohne Skript lesbar. */
(function () {
  "use strict";
  var baseURI = document.baseURI;
  var isFile = location.protocol === "file:";
  window.__LEGACY_BASE__ = new URL("assets/legacy/startseite/", baseURI).href;

  // Interne Links des Originals ("/kontakt") als normale Seitenaufrufe öffnen, auch unter file://.
  var siteRoot = new URL("./", baseURI);
  var nativePush = history.pushState.bind(history);
  history.pushState = function (state, title, url) {
    if (typeof url === "string" && url.charAt(0) === "/") {
      var parts = url.match(/^([^?#]*)(.*)$/);
      var path = parts[1].replace(/^\/+/, "");
      // Seiten des Originals auf die Pfade dieser Website abbilden
      if (path === "kandidaten") {
        path = parts[2] === "#bewerbung" ? "fachkraefte/bewerben" : "fachkraefte";
        parts[2] = "";
      }
      var target = new URL(path, siteRoot).href;
      if (!/\.[a-z0-9]+$/i.test(path)) {
        if (target.slice(-1) !== "/") target += "/";
        if (isFile) target += "index.html";
      }
      location.assign(target + parts[2]);
      return;
    }
    nativePush(state, title, url);
  };

  // Original-Helmet-Tags (Meta, Canonical, JSON-LD) nicht doppelt zu unseren setzen.
  function cleanHead() {
    var nodes = document.head.querySelectorAll("[data-rh]");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].tagName !== "TITLE") nodes[i].parentNode.removeChild(nodes[i]);
    }
  }
  new MutationObserver(cleanHead).observe(document.head, { childList: true });

  // Ohne Skript (z. B. Doppelklick auf die Datei, Module laufen unter file:// nicht):
  // Einblend-Elemente sichtbar lassen.
  if (isFile) {
    var style = document.createElement("style");
    style.textContent = '#legacy-startseite [style*="opacity: 0"]{opacity:1!important;transform:none!important}';
    document.head.appendChild(style);
  }
})();
