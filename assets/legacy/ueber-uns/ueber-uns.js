/* Einblend-Effekt der Seite /ueber-uns/ (Nachbau von framer-motion fadeUp aus dem Original:
   opacity 0 -> 1, translateY 40px -> 0, 0.7 s, ease [0.22,1,0.36,1], einmalig beim Sichtbarwerden). */
(function () {
  var root = document.querySelector('.legacy-ueber-uns');
  if (!root) return;
  var els = Array.prototype.slice.call(root.querySelectorAll('[style*="opacity:0"]'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function delayFor(el) {
    var hdr = el.parentElement && el.parentElement.tagName === 'HEADER';
    if (hdr) { return el.tagName === 'H1' ? 0.1 : (el.tagName === 'P' && el.previousElementSibling ? 0.2 : 0); }
    if (el.tagName === 'LI') { return Array.prototype.indexOf.call(el.parentElement.children, el) * 0.08; }
    if (el.tagName === 'P' && el.parentElement && el.parentElement.className.indexOf('max-w-[60rem]') > -1) { return 0.3; }
    return 0;
  }
  function show(el) {
    el.style.transition = 'opacity .7s cubic-bezier(.22,1,.36,1) ' + delayFor(el) + 's, transform .7s cubic-bezier(.22,1,.36,1) ' + delayFor(el) + 's';
    el.style.opacity = '1';
    el.style.transform = 'none';
  }
  if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.style.opacity = '1'; el.style.transform = 'none'; }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  });
  els.forEach(function (el) { io.observe(el); });
})();
