/* kontakt.js – Verhalten der Kontaktseite, nachgebaut aus dem Original (KontaktPage.tsx, framer-motion, sonner).
   - Einblenden beim Scrollen (opacity 0 -> 1, 40px nach oben, 0.7 s, gestaffelt wie im Original)
   - Formular vorausfüllen über ?branche=... und absenden an /api/contact (wie im Original)
   Hinweis: Das Backend /api/contact gibt es in ScaleZ 2.0 noch nicht (Brevo folgt). */
(function () {
  'use strict';
  var root = document.querySelector('.legacy-kontakt');
  if (!root) return;

  var BRANCHEN = ['Bau & Infrastruktur', 'Architektur', 'Gebäudetechnik & HLK', 'Elektro & Automation', 'Industrie & Maschinenbau', 'Immobilien'];
  // Verzögerungen wie im Original: Kopf 0 / 0.1 / 0.2, "Direkt" 0.3, Formular 0.4
  var DELAYS = { P: 0, H1: 0.1, SECTION: 0.3, FORM: 0.4 };

  function fadeInOnScroll() {
    var items = root.querySelectorAll('[style*="opacity:0"]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function reveal(el) {
      el.style.opacity = '1';
      el.style.transform = 'none';
    }
    if (reduce || !('IntersectionObserver' in window) || !el0().animate) {
      items.forEach(reveal);
      return;
    }
    function el0() { return document.documentElement; }
    var delay = function (el) {
      if (el.tagName === 'P') return el.className.indexOf('mt-4') !== -1 ? 0.2 : DELAYS.P;
      return DELAYS[el.tagName] || 0;
    };
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        var anim = el.animate(
          [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }],
          { duration: 700, delay: delay(el) * 1000, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
        );
        anim.onfinish = function () { anim.cancel(); reveal(el); };
      });
    }, { rootMargin: '0px', threshold: 0 });
    items.forEach(function (el) { observer.observe(el); });
  }

  // Meldung unten rechts (ersetzt die Toast-Anzeige des Originals)
  function showToast(text, isError) {
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.className = 'fixed bottom-4 right-4 z-[100] max-w-[420px] rounded-md border border-border bg-background p-4 text-sm text-foreground shadow-lg';
    if (isError) box.style.borderColor = 'hsl(var(--destructive))';
    box.textContent = text;
    root.appendChild(box);
    setTimeout(function () { box.remove(); }, 4000);
  }

  function setupForm() {
    var form = root.querySelector('form');
    if (!form) return;
    var button = form.querySelector('button[type="submit"]');

    // Vorbelegung über ?branche=
    var branche = new URLSearchParams(window.location.search).get('branche');
    if (BRANCHEN.indexOf(branche) !== -1) {
      var name = branche.replace(' & ', ' und ');
      form.elements.namedItem('subject').value = name + ' - Fachkraft gesucht';
      form.elements.namedItem('message').value = 'Hallo, ich suche nach einer Fachkraft in der ' + name + '-Branche, die folgendes Skillset besitzen soll: ';
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      button.disabled = true;
      button.textContent = 'Wird gesendet...';
      var data = new FormData(form);
      data.set('submissionType', 'contact');
      fetch('/api/contact', {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json', 'X-Requested-With': 'fetch' }
      }).then(function (response) {
        return response.json().catch(function () { return null; }).then(function (payload) {
          if (!response.ok) throw new Error((payload && payload.error) || 'Das Formular konnte gerade nicht gesendet werden.');
          showToast('Nachricht gesendet. Wir melden uns!', false);
          form.reset();
        });
      }).catch(function (error) {
        showToast(error && error.message ? error.message : 'Das Formular konnte nicht gesendet werden.', true);
      }).then(function () {
        button.disabled = false;
        button.textContent = 'Absenden';
      });
    });
  }

  fadeInOnScroll();
  setupForm();
})();
