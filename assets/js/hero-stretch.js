/* hero-stretch.js (Rollo 11.12.2026): Startseite, nur Desktop (ab 64 em).
   Verlängert das Hero-Bild unten künstlich: die unterste Bildzeile (Beinbereich der Männer) wird senkrecht gedehnt, bis das Bild den Bildschirm füllt;
   danach läuft es per Verlauf in das helle Grau aus. Ohne JavaScript bleibt alles wie vorher (kurzer Verlauf an der Hero-Unterkante).
   Das Hero wird von der Legacy-App gerendert, darum steht der Streifen ausserhalb als eigenes Element in #legacy-startseite (nicht im React-Wurzelknoten). */
(function () {
  var MQ = window.matchMedia('(min-width: 64em)');
  var root = document.documentElement;
  var strip = null;

  function remove() {
    root.classList.remove('hero-stretch-on');
    root.style.removeProperty('--hero-stretch');
    if (strip) { strip.hidden = true; }
  }

  function build() {
    var wrap = document.getElementById('legacy-startseite');
    var img = wrap && wrap.querySelector('section img[alt="Das Team von ScaleZ"]');
    var hub = document.querySelector('.start-fachbereiche'); /* erste Sektion unter dem Hero (15.12.2026: ersetzt den Branchen-Hub) */
    if (!MQ.matches || !img || !hub || !img.complete || !img.naturalWidth) { remove(); return; }

    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    var vh = window.innerHeight;
    var sy = window.pageYOffset;
    var r = img.getBoundingClientRect();
    var bw = r.width, bh = r.height;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var s = Math.max(bw / iw, bh / ih);                 /* object-fit: cover */
    var rw = iw * s, rh = ih * s;
    var ox = bw - rw;                                    /* object-position 100% 100% */
    var imgBottom = r.bottom + sy;

    /* Hub-Padding nicht mitzählen: Oberkante des Hubs = Unterkante Hero */
    root.style.setProperty('--hero-stretch', '0px');
    var hubTop = hub.getBoundingClientRect().top + sy;
    var E = Math.max(vh - hubTop, 0) + 4 * rem;          /* Streifenhöhe: füllt den Bildschirm, darunter 4 rem Auslauf (Verlauf nach Mud Green, 4 rem lang) */
    E = Math.max(E, 5 * rem);
    var band = 3 * rem;                                  /* gedehnt wird das unterste 3-rem-Band des Bildes */
    var k = E / band;

    root.style.setProperty('--hero-stretch', Math.round(E) + 'px');

    var wtop = wrap.getBoundingClientRect().top + sy;
    if (!strip) {
      strip = document.createElement('div');
      strip.className = 'hero-stretch';
      strip.setAttribute('aria-hidden', 'true');
      wrap.appendChild(strip);
    }
    strip.hidden = false;
    strip.style.top = Math.round(imgBottom - wtop - 1) + 'px';
    strip.style.height = Math.round(E + 1) + 'px';
    /* Korrektur: tatsächliche Lage messen (Eltern mit Abstand/Offset) und auf die Hero-Unterkante ziehen */
    var diff = (imgBottom - 1) - (strip.getBoundingClientRect().top + sy);
    if (Math.abs(diff) > 0.5) { strip.style.top = Math.round(parseFloat(strip.style.top) + diff) + 'px'; }

    /* Bildebene: gedehnte unterste Bildzeilen, senkrecht gespiegelt, damit die erste Zeile des Streifens genau
       die letzte Bildzeile fortsetzt (kein Sprung an der Naht). */
    var pic = strip.firstChild;
    if (!pic) { pic = document.createElement('div'); pic.className = 'hero-stretch__pic'; strip.appendChild(pic); }
    pic.style.backgroundImage = 'url("' + img.currentSrc + '")';
    pic.style.backgroundSize = rw.toFixed(1) + 'px ' + (rh * k).toFixed(1) + 'px';
    pic.style.backgroundPosition = ox.toFixed(1) + 'px ' + (E + 1 - rh * k).toFixed(1) + 'px';

    root.classList.add('hero-stretch-on');
  }

  var t = null;
  function later() { clearTimeout(t); t = setTimeout(build, 120); }

  window.addEventListener('load', function () { build(); setTimeout(build, 700); setTimeout(build, 2000); });
  window.addEventListener('resize', later);
  if (MQ.addEventListener) MQ.addEventListener('change', later);
  var img0 = null;
  document.addEventListener('DOMContentLoaded', function () {
    var i = setInterval(function () {
      var im = document.querySelector('#legacy-startseite section img[alt="Das Team von ScaleZ"]');
      if (im) { clearInterval(i); if (im.complete) build(); else im.addEventListener('load', build); }
    }, 150);
    setTimeout(function () { clearInterval(i); }, 8000);
  });
})();
